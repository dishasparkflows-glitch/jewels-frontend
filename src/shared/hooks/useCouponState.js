import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { checkoutAPI } from '../api/services';
import { COUPON_STORAGE_KEY } from '../utils/cartSpecs';
import {
  buildCouponCartSignature,
  computeAppliedCouponSummary,
  hasCouponScope,
} from '../utils/coupon';

const unwrapResponse = (response) => response?.data?.data ?? response?.data;

function readStoredCoupon() {
  if (typeof window === 'undefined') return null;
  try {
    const saved = window.sessionStorage.getItem(COUPON_STORAGE_KEY);
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
}

function writeStoredCoupon(data) {
  if (typeof window === 'undefined') return;
  try {
    if (data) {
      window.sessionStorage.setItem(COUPON_STORAGE_KEY, JSON.stringify(data));
    } else {
      window.sessionStorage.removeItem(COUPON_STORAGE_KEY);
    }
  } catch {
    // Ignore storage access errors
  }
}

function defaultFormatCurrency(value) {
  return `₹${Number(value || 0).toLocaleString('en-IN')}`;
}

/**
 * Shared coupon state, calculation, and cart-change synchronization for Cart and Checkout pages.
 */
export function useCouponState({
  items = [],
  subtotal = 0,
  cartLoaded = true,
  formatCurrency = defaultFormatCurrency,
}) {
  const [couponCode, setCouponCode] = useState(
    () => readStoredCoupon()?.coupon?.code || ''
  );
  const [appliedCoupon, setAppliedCoupon] = useState(() => readStoredCoupon());
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState('');

  const itemsRef = useRef(items);
  itemsRef.current = items;
  const subtotalRef = useRef(subtotal);
  subtotalRef.current = subtotal;
  const revalidatingKeyRef = useRef('');

  const cartSignature = useMemo(() => buildCouponCartSignature(items), [items]);
  const cartSignatureRef = useRef(cartSignature);
  cartSignatureRef.current = cartSignature;

  const couponSummary = useMemo(
    () => computeAppliedCouponSummary(appliedCoupon, items, subtotal),
    [appliedCoupon, items, subtotal]
  );

  const clearCouponState = useCallback((resetCode = false) => {
    setAppliedCoupon(null);
    writeStoredCoupon(null);
    revalidatingKeyRef.current = '';
    if (resetCode) {
      setCouponCode('');
      setCouponError('');
    }
  }, []);

  const applyCoupon = useCallback(async (event) => {
    if (event?.preventDefault) event.preventDefault();
    const code = couponCode.trim();
    if (!code) {
      setCouponError('Please enter a coupon code.');
      toast.error('Enter a coupon code first.');
      return;
    }

    const requestItems = itemsRef.current;
    const requestSubtotal = subtotalRef.current;
    const requestSig = buildCouponCartSignature(requestItems);

    setCouponError('');
    setCouponLoading(true);
    try {
      const data = unwrapResponse(
        await checkoutAPI.validateCoupon(code, requestSubtotal, requestItems)
      );
      const nextCoupon = {
        ...data,
        validatedCartSignature: requestSig,
      };
      setAppliedCoupon(nextCoupon);
      setCouponCode(data?.coupon?.code || code.toUpperCase());
      setCouponError('');
      writeStoredCoupon(nextCoupon);
      toast.success('Coupon applied successfully.');
    } catch (err) {
      clearCouponState(false);
      const msg = err?.response?.data?.message || 'Invalid coupon code';
      setCouponError(msg);
      toast.error(msg);
    } finally {
      setCouponLoading(false);
    }
  }, [couponCode, clearCouponState]);

  const removeCoupon = useCallback(() => {
    clearCouponState(true);
    toast.success('Coupon removed');
  }, [clearCouponState]);

  // Keep applied coupon synced whenever bag items or quantities change (including scoped/min-order checks).
  useEffect(() => {
    if (!appliedCoupon || !cartLoaded) return undefined;

    if (items.length === 0) {
      clearCouponState(true);
      return undefined;
    }

    const code = appliedCoupon.coupon?.code || '';
    if (!code) return undefined;

    const scoped = hasCouponScope(appliedCoupon);
    const hasValidatedCurrentFormat = Boolean(appliedCoupon.validatedCartSignature);

    if (hasValidatedCurrentFormat || scoped) {
      if (!couponSummary.hasEligibleItems) {
        clearCouponState(true);
        toast.error(
          couponSummary.scopeLabel
            ? `Coupon "${code}" removed: only valid on ${couponSummary.scopeLabel} items`
            : `Coupon "${code}" removed: no eligible items in your bag`
        );
        return undefined;
      }

      if (!couponSummary.isValidMinimum) {
        const minOrder = Number(appliedCoupon.discount?.minimumOrderAmount || 0);
        clearCouponState(true);
        toast.error(
          couponSummary.scopeLabel
            ? `Coupon removed: minimum order of ${formatCurrency(minOrder)} on ${couponSummary.scopeLabel} items required`
            : `Coupon removed: minimum order of ${formatCurrency(minOrder)} required`
        );
        return undefined;
      }
    }

    if (appliedCoupon.validatedCartSignature === cartSignature) {
      return undefined;
    }

    const validationKey = `${code}:${cartSignature}`;
    if (revalidatingKeyRef.current === validationKey) {
      return undefined;
    }
    revalidatingKeyRef.current = validationKey;

    let cancelled = false;
    checkoutAPI
      .validateCoupon(code, subtotal, items)
      .then((res) => {
        if (cancelled) return;
        const data = unwrapResponse(res);
        // Only apply result if cart still matches what we validated; otherwise next effect cycle catches it.
        if (cartSignatureRef.current !== cartSignature) return;
        const updated = {
          ...data,
          validatedCartSignature: cartSignature,
        };
        setAppliedCoupon(updated);
        writeStoredCoupon(updated);
      })
      .catch((err) => {
        if (cancelled) return;
        const msg =
          err?.response?.data?.message ||
          `Coupon "${code}" is no longer valid for your bag`;
        clearCouponState(true);
        toast.error(msg);
      });

    return () => {
      cancelled = true;
    };
  }, [
    appliedCoupon,
    cartLoaded,
    cartSignature,
    clearCouponState,
    couponSummary.hasEligibleItems,
    couponSummary.isValidMinimum,
    couponSummary.scopeLabel,
    formatCurrency,
    items,
    subtotal,
  ]);

  return {
    couponCode,
    setCouponCode,
    appliedCoupon,
    couponLoading,
    couponError,
    setCouponError,
    couponSummary,
    discountAmount: couponSummary.discountAmount,
    applyCoupon,
    removeCoupon,
    clearCouponState,
  };
}
