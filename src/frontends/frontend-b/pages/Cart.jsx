import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  HiOutlineArrowNarrowLeft,
  HiOutlineCheck,
  HiOutlineExclamationCircle,
  HiOutlineLockClosed,
  HiOutlineShoppingBag,
  HiOutlineTag,
  HiOutlineTrash,
  HiSparkles,
  HiX,
} from 'react-icons/hi';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { useAuth } from '../contexts/AuthContext';
import { cartAPI, checkoutAPI } from '../../../shared/api/services';
import { formatInr, getProductPrimaryImage } from '../utils/media';
import {
  fetchCartSWR,
  invalidateCartCache,
  readCachedCart,
  writeCartCache,
} from '../utils/storefrontCache';

const COUPON_STORAGE_KEY = 'neirah_applied_coupon';

const isRawObjectId = (val) =>
  typeof val === 'string' && /^[a-f0-9]{24}$/i.test(val.trim());

function cleanAttr(val) {
  if (!val) return '';
  if (typeof val === 'object' && val?.name) {
    return cleanAttr(val.name);
  }
  const str = String(val).trim();
  return isRawObjectId(str) ? '' : str;
}

function getRefId(item) {
  if (!item) return '';
  if (typeof item === 'string') return item.trim();
  return String(item.refId?._id || item.refId || item._id || item.id || '').trim();
}

function formatCategoryLabel(cat) {
  if (!cat) return '';
  const val = typeof cat === 'object' ? cat.name || '' : cat;
  const str = String(val).trim();
  if (!str || isRawObjectId(str)) return '';
  return str
    .replace(/[_-]+/g, ' ')
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function computeTotals(items) {
  const safeItems = Array.isArray(items) ? items : [];
  const totalItems = safeItems.length;
  const subtotal = safeItems.reduce(
    (sum, item) => sum + (Number(item?.price) || 0) * (Number(item?.quantity) || 1),
    0
  );
  const shipping = subtotal > 5000 || subtotal === 0 ? 0 : 250;
  const tax = Math.round(subtotal * 0.03);
  const total = subtotal + shipping + tax;
  return { totalItems, subtotal, shipping, tax, total };
}

function extractCartItemSpecs(item) {
  const refId = getRefId(item);
  const isDiamond = Boolean(
    item?.itemType === 'diamond' || item?.productType === 'diamond'
  );
  const prod = item?.product && typeof item.product === 'object' ? item.product : null;
  const isSilver =
    !isDiamond &&
    (item?.productType === 'silver' ||
      prod?.productType === 'silver' ||
      Boolean(item?.isOrnate || prod?.isOrnate));
  const attrs = item?.selectedAttributes || {};

  const diamondType = isSilver
    ? ''
    : cleanAttr(attrs.diamondType) ||
      cleanAttr(item?.diamondType) ||
      cleanAttr(prod?.dynamicOptions?.diamondTypes?.[0]) ||
      cleanAttr(prod?.variantOptions?.diamondType) ||
      (!isDiamond && !isSilver ? 'Lab Grown Diamond' : '');

  const rawSelectedMetal = cleanAttr(item?.selectedMetal);
  let metalPurity = cleanAttr(attrs.metalPurity) || (isSilver ? 'Silver' : '');
  let metalColor = isSilver
    ? ''
    : cleanAttr(attrs.metalColor) || '';

  if (!metalColor && rawSelectedMetal && !isSilver) {
    const colorMatch = rawSelectedMetal.match(
      /(yellow\s*gold|white\s*gold|rose\s*gold|platinum|silver)/i
    );
    if (colorMatch) metalColor = colorMatch[1];
  }
  if (!metalPurity && rawSelectedMetal && !isSilver) {
    const purityMatch = rawSelectedMetal.match(/\b(9KT|10KT|14KT|18KT|22KT|24KT|9K|10K|14K|18K|22K)\b/i);
    if (purityMatch) metalPurity = purityMatch[1].toUpperCase();
  }

  const cleanPurity = metalPurity.replace(/\s*gold$/i, '').trim();
  const metalDisplay = isSilver
    ? 'Silver'
    : rawSelectedMetal ||
      (cleanPurity && metalColor
        ? `${cleanPurity} ${metalColor}`
        : [metalPurity, metalColor].filter(Boolean).join(' '));

  const diamondColor = isSilver ? '' : cleanAttr(attrs.diamondColor);
  const diamondClarity = isSilver ? '' : cleanAttr(attrs.diamondClarity);
  const fallbackQuality = isSilver ? '' : cleanAttr(item?.selectedQuality);
  const clarityDisplay =
    diamondColor && diamondClarity
      ? `${diamondColor} · ${diamondClarity}`
      : diamondClarity || diamondColor || fallbackQuality;

  const rawCarat =
    attrs.caratWeight != null && attrs.caratWeight !== ''
      ? attrs.caratWeight
      : item?.carat != null
        ? item.carat
        : item?.selectedCarat
          ? String(item.selectedCarat).replace(/\s*ct$/i, '').trim()
          : null;
  const caratDisplay =
    !isSilver && rawCarat !== null && rawCarat !== '' && Number(rawCarat) > 0
      ? String(rawCarat)
      : '';

  const diamondShape = isSilver ? '' : cleanAttr(attrs.diamondShape || item?.shape);
  const sizeDisplay = cleanAttr(attrs.size || attrs.sizeRange || item?.selectedSize);

  const title =
    item?.basicInfo?.title ||
    prod?.basicInfo?.title ||
    item?.title ||
    item?.name ||
    (isDiamond ? 'Certified Diamond' : 'Fine Jewellery');

  const slugOrCode =
    item?.basicInfo?.slug ||
    prod?.basicInfo?.slug ||
    item?.slug ||
    item?.sku ||
    prod?.basicInfo?.sku ||
    refId;

  const productLink = isDiamond
    ? `/diamond/${encodeURIComponent(slugOrCode || refId)}`
    : slugOrCode
      ? `/product/${encodeURIComponent(slugOrCode)}`
      : '/shop';

  const image =
    item?.image ||
    getProductPrimaryImage(prod || item) ||
    '';

  const categoryLabel =
    formatCategoryLabel(item?.category) ||
    formatCategoryLabel(prod?.categoryIds?.[0]);

  return {
    refId,
    isDiamond,
    isSilver,
    title,
    productLink,
    image,
    categoryLabel,
    diamondType,
    metalDisplay,
    metalColor,
    clarityDisplay,
    caratDisplay,
    diamondShape,
    sizeDisplay,
    sku: item?.selectedVariantSku || item?.sku || prod?.basicInfo?.sku || '',
  };
}

export default function Cart({ storeSettings }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  const initialCached = isAuthenticated ? readCachedCart() : null;
  const initialFallbackTotals = computeTotals(initialCached?.items || []);
  const [items, setItems] = useState(() => initialCached?.items || []);
  const [totals, setTotals] = useState(() => ({
    totalItems: initialCached?.totalItems ?? initialFallbackTotals.totalItems,
    subtotal: initialCached?.subtotal ?? initialFallbackTotals.subtotal,
    shipping: initialCached?.shipping ?? initialFallbackTotals.shipping,
    tax: initialCached?.tax ?? initialFallbackTotals.tax,
    total: initialCached?.total ?? initialFallbackTotals.total,
  }));
  const [loading, setLoading] = useState(
    () => isAuthenticated && !(initialCached?.items?.length > 0)
  );
  const [busyId, setBusyId] = useState('');
  const [clearing, setClearing] = useState(false);

  const [couponCode, setCouponCode] = useState(() => {
    try {
      const saved = sessionStorage.getItem(COUPON_STORAGE_KEY);
      return saved ? JSON.parse(saved)?.coupon?.code || '' : '';
    } catch {
      return '';
    }
  });
  const [appliedCoupon, setAppliedCoupon] = useState(() => {
    try {
      const saved = sessionStorage.getItem(COUPON_STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState('');

  const syncCartState = useCallback((nextItems, serverTotals = null) => {
    const safeList = Array.isArray(nextItems) ? nextItems : [];
    const fallbackTotals = computeTotals(safeList);
    const resolvedTotals = {
      totalItems: serverTotals?.totalItems ?? fallbackTotals.totalItems,
      subtotal: serverTotals?.subtotal ?? fallbackTotals.subtotal,
      shipping: serverTotals?.shipping ?? fallbackTotals.shipping,
      tax: serverTotals?.tax ?? fallbackTotals.tax,
      total: serverTotals?.total ?? fallbackTotals.total,
    };
    setItems(safeList);
    setTotals(resolvedTotals);
    writeCartCache({ items: safeList, ...resolvedTotals });
    window.dispatchEvent(
      new CustomEvent('cart:updated', {
        detail: { totalItems: resolvedTotals.totalItems },
      })
    );
  }, []);

  const loadCart = useCallback(async () => {
    if (!isAuthenticated) {
      setItems([]);
      setTotals({ totalItems: 0, subtotal: 0, shipping: 0, tax: 0, total: 0 });
      setLoading(false);
      return;
    }
    const cached = readCachedCart();
    if (cached?.items?.length > 0) {
      setLoading(false);
    } else {
      setLoading(true);
    }
    try {
      const data = await fetchCartSWR();
      const serverItems = Array.isArray(data?.items) ? data.items : [];
      syncCartState(serverItems, {
        totalItems: data?.totalItems ?? serverItems.length,
        subtotal: data?.subtotal,
        shipping: data?.shipping,
        tax: data?.tax,
        total: data?.total,
      });
    } catch {
      if (!(cached?.items?.length > 0)) {
        toast.error('Could not load shopping bag');
        syncCartState([]);
      }
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, syncCartState]);

  useEffect(() => {
    loadCart();
  }, [loadCart]);

  const handleUpdateQuantity = async (item, nextQty) => {
    const refId = getRefId(item);
    if (!isAuthenticated || !refId || busyId === refId) return;

    if (nextQty <= 0) {
      await handleRemove(item);
      return;
    }

    const prevItems = items;
    const optimistic = prevItems.map((it) => {
      if (getRefId(it) !== refId) return it;
      const unitPrice = Number(it.price) || 0;
      return {
        ...it,
        quantity: nextQty,
        totalItemPrice: unitPrice * nextQty,
      };
    });
    syncCartState(optimistic);

    setBusyId(refId);
    try {
      await cartAPI.updateQuantity(refId, nextQty);
      invalidateCartCache();
      const data = await fetchCartSWR({ force: true });
      if (Array.isArray(data?.items)) {
        syncCartState(data.items, {
          totalItems: data?.totalItems ?? data.items.length,
          subtotal: data?.subtotal,
          shipping: data?.shipping,
          tax: data?.tax,
          total: data?.total,
        });
      }
    } catch {
      syncCartState(prevItems);
      toast.error('Could not update quantity');
    } finally {
      setBusyId('');
    }
  };

  const handleRemove = async (item) => {
    const refId = getRefId(item);
    if (!isAuthenticated || !refId || busyId === refId) return;

    const prevItems = items;
    const nextItems = prevItems.filter((it) => getRefId(it) !== refId);
    syncCartState(nextItems);

    setBusyId(refId);
    try {
      const res = await cartAPI.remove(refId);
      const data = res?.data?.data || res?.data;
      if (data && Array.isArray(data.items)) {
        syncCartState(data.items, {
          totalItems: data.totalItems ?? data.items.length,
          subtotal: data.subtotal,
          shipping: data.shipping,
          tax: data.tax,
          total: data.total,
        });
      }
      toast.success('Item removed from shopping bag');
    } catch {
      syncCartState(prevItems);
      toast.error('Could not remove item from shopping bag');
    } finally {
      setBusyId('');
    }
  };

  const handleClearBag = async () => {
    if (!isAuthenticated || items.length === 0 || clearing) return;
    const prevItems = items;
    setClearing(true);
    syncCartState([]);

    try {
      await cartAPI.clear();
      toast.success('Shopping bag cleared');
    } catch {
      syncCartState(prevItems);
      toast.error('Could not clear shopping bag');
    } finally {
      setClearing(false);
    }
  };

  const handleApplyCoupon = async (e) => {
    if (e?.preventDefault) e.preventDefault();
    const code = couponCode.trim();
    if (!code) {
      setCouponError('Please enter a coupon code.');
      return;
    }
    setCouponError('');
    setCouponLoading(true);
    try {
      const res = await checkoutAPI.validateCoupon(code, totals.subtotal);
      const data = res?.data?.data ?? res?.data;
      setAppliedCoupon(data);
      setCouponCode(data?.coupon?.code || code.toUpperCase());
      try {
        sessionStorage.setItem(COUPON_STORAGE_KEY, JSON.stringify(data));
      } catch {
        /* ignore */
      }
      toast.success('Coupon applied successfully.');
    } catch (err) {
      setAppliedCoupon(null);
      try {
        sessionStorage.removeItem(COUPON_STORAGE_KEY);
      } catch {
        /* ignore */
      }
      const msg = err?.response?.data?.message || 'Invalid coupon code';
      setCouponError(msg);
      toast.error(msg);
    } finally {
      setCouponLoading(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponCode('');
    setCouponError('');
    try {
      sessionStorage.removeItem(COUPON_STORAGE_KEY);
    } catch {
      /* ignore */
    }
    toast.success('Coupon removed');
  };

  const discountAmount = useMemo(() => {
    if (!appliedCoupon) return 0;
    const type = appliedCoupon.discount?.type || 'Percentage';
    const val = Number(appliedCoupon.discount?.value || 0);
    if (type === 'Percentage') {
      return Math.round((totals.subtotal * val) / 100);
    }
    return Math.min(val, totals.subtotal);
  }, [appliedCoupon, totals.subtotal]);

  useEffect(() => {
    if (
      appliedCoupon?.discount?.minimumOrderAmount &&
      totals.subtotal > 0 &&
      totals.subtotal < appliedCoupon.discount.minimumOrderAmount
    ) {
      setAppliedCoupon(null);
      try {
        sessionStorage.removeItem(COUPON_STORAGE_KEY);
      } catch {
        /* ignore */
      }
      toast.error(
        `Coupon removed: minimum order of ${formatInr(appliedCoupon.discount.minimumOrderAmount)} required`
      );
    }
  }, [totals.subtotal, appliedCoupon]);

  const finalTotal = Math.max(0, totals.total - discountAmount);

  const handleCheckoutClick = () => {
    toast.success('Your bag is ready — please contact our concierge for assisted checkout.', {
      icon: '🛍️',
    });
    navigate('/contact-us');
  };

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return (
    <div className="frontend-b flex min-h-screen flex-col">
      <Header storeSettings={storeSettings} />

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 sm:px-6 lg:px-10 py-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#eceaf6] pb-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#6f57d2]">
              Your Selection
            </p>
            <h1 className="fb-brand-font text-2xl font-medium text-[#241b52]">
              Shopping Bag <span className="text-lg text-[#7c749d]">({items.length})</span>
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            {items.length > 0 && (
              <button
                type="button"
                onClick={handleClearBag}
                disabled={clearing}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#f2cfd6] bg-white px-4 py-1.5 text-xs font-medium text-[#b91c1c] hover:bg-[#fff1f2] transition cursor-pointer disabled:opacity-50"
              >
                <HiOutlineTrash className="h-3.5 w-3.5" />
                Clear Bag
              </button>
            )}
            <Link
              to="/shop"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#dcd8fa] px-4 py-1.5 text-xs font-medium text-[#241b52] hover:bg-[#eae8ff] transition"
            >
              <HiOutlineArrowNarrowLeft className="h-3.5 w-3.5" />
              Continue Exploring
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
            <div className="lg:col-span-2 space-y-4">
              {Array.from({ length: 2 }).map((_, idx) => (
                <div key={idx} className="h-36 animate-pulse rounded-2xl bg-[#eae8ff]/50" />
              ))}
            </div>
            <div className="h-80 animate-pulse rounded-2xl bg-[#eae8ff]/50" />
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-[#eceaf6] bg-[#faf9ff] px-6 py-20 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#eae8ff] text-[#6f57d2]">
              <HiOutlineShoppingBag className="h-8 w-8" />
            </div>
            <h2 className="text-lg sm:text-xl font-semibold tracking-tight text-[#241b52]">
              Your shopping bag is empty
            </h2>
            <p className="mx-auto mt-2 max-w-md text-xs sm:text-sm leading-relaxed text-[#5a527a]">
              Explore our certified diamond rings, earrings, pendants, and fine jewellery collections to add pieces to your bag.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/shop"
                className="inline-flex items-center justify-center rounded-full bg-[#241b52] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#6f57d2] transition"
              >
                Explore Jewellery
              </Link>
              <Link
                to="/wishlist"
                className="inline-flex items-center justify-center rounded-full border border-[#dcd8fa] bg-white px-5 py-2.5 text-xs font-semibold text-[#241b52] hover:bg-[#eae8ff] transition"
              >
                View Wishlist
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8 items-start">
            {/* Cart Items List */}
            <div className="lg:col-span-2 rounded-2xl border border-[#eceaf6] bg-white p-4 sm:p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-[#f0eef9] pb-3">
                <h2 className="fb-brand-font text-lg font-medium text-[#241b52]">
                  Items in Your Bag{' '}
                  <span className="text-xs font-normal text-[#8d86aa]">
                    ({items.length} {items.length === 1 ? 'item' : 'items'})
                  </span>
                </h2>
              </div>

              <div className="divide-y divide-[#f0eef9]">
                {items.map((item, idx) => {
                  const specs = extractCartItemSpecs(item);
                  const qty = Math.max(1, Number(item?.quantity) || 1);
                  const unitPrice = Number(item?.price) || 0;
                  const originalPrice = Number(item?.originalPrice) || 0;
                  const lineTotal = Number(item?.totalItemPrice) || unitPrice * qty;
                  const isBusy = busyId === specs.refId;
                  const rowKey = `${specs.refId || idx}-${item?.selectedMetal || ''}-${item?.selectedSize || ''}`;

                  return (
                    <div key={rowKey} className="py-5 first:pt-2 last:pb-1">
                      <div className="flex gap-4 sm:gap-5 items-start">
                        <Link
                          to={specs.productLink}
                          className="h-24 w-24 sm:h-28 sm:w-28 shrink-0 overflow-hidden rounded-2xl border border-[#eceaf6] bg-[#f7f6fd] flex items-center justify-center p-1.5 hover:opacity-90 transition"
                          title={`View ${specs.title}`}
                        >
                          {specs.image ? (
                            <img
                              src={specs.image}
                              alt={specs.title}
                              className="h-full w-full object-contain"
                            />
                          ) : (
                            <HiOutlineShoppingBag className="h-8 w-8 text-[#b4add2]" />
                          )}
                        </Link>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5 mb-1">
                            {specs.categoryLabel && (
                              <span className="inline-flex items-center rounded-full bg-[#f3f1ff] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#6f57d2]">
                                {specs.categoryLabel}
                              </span>
                            )}
                            {specs.diamondType && (
                              <span className="inline-flex items-center rounded-full border border-[#e3e0f2] bg-[#faf9ff] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#241b52]">
                                {specs.diamondType}
                              </span>
                            )}
                          </div>

                          <Link
                            to={specs.productLink}
                            className="block text-sm sm:text-base font-semibold text-[#241b52] hover:text-[#6f57d2] transition leading-snug line-clamp-2"
                          >
                            {specs.title}
                          </Link>

                          {/* Structured Jewellery Specifications */}
                          {(specs.metalDisplay ||
                            specs.metalColor ||
                            specs.clarityDisplay ||
                            specs.caratDisplay ||
                            specs.diamondShape ||
                            specs.sizeDisplay) && (
                            <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 text-[11px] sm:text-xs text-[#5a527a] border-b border-[#f5f3fb] pb-2.5">
                              {specs.metalDisplay && (
                                <p>
                                  <span className="font-semibold uppercase text-[#7c749d]">
                                    Metal:{' '}
                                  </span>
                                  <span className="font-semibold uppercase text-[#241b52]">
                                    {specs.metalDisplay}
                                  </span>
                                </p>
                              )}
                              {specs.metalColor && (
                                <p>
                                  <span className="font-semibold uppercase text-[#7c749d]">
                                    Color:{' '}
                                  </span>
                                  <span className="font-semibold uppercase text-[#241b52]">
                                    {specs.metalColor}
                                  </span>
                                </p>
                              )}
                              {specs.clarityDisplay && (
                                <p>
                                  <span className="font-semibold uppercase text-[#7c749d]">
                                    Clarity:{' '}
                                  </span>
                                  <span className="font-semibold uppercase text-[#241b52]">
                                    {specs.clarityDisplay}
                                  </span>
                                </p>
                              )}
                              {specs.caratDisplay && (
                                <p>
                                  <span className="font-semibold uppercase text-[#7c749d]">
                                    Carat:{' '}
                                  </span>
                                  <span className="font-semibold uppercase text-[#241b52]">
                                    {specs.caratDisplay}
                                  </span>
                                </p>
                              )}
                              {specs.diamondShape && (
                                <p>
                                  <span className="font-semibold uppercase text-[#7c749d]">
                                    Diamond Shape:{' '}
                                  </span>
                                  <span className="font-semibold uppercase text-[#241b52]">
                                    {specs.diamondShape}
                                  </span>
                                </p>
                              )}
                              {specs.sizeDisplay && (
                                <p>
                                  <span className="font-semibold uppercase text-[#7c749d]">
                                    Size:{' '}
                                  </span>
                                  <span className="font-semibold uppercase text-[#241b52]">
                                    {specs.sizeDisplay}
                                  </span>
                                </p>
                              )}
                            </div>
                          )}

                          {/* Price Row */}
                          <div className="mt-2.5 flex flex-wrap items-baseline gap-2.5">
                            <span className="text-base sm:text-lg font-bold text-[#241b52]">
                              {formatInr(lineTotal)}
                            </span>
                            {originalPrice > unitPrice && (
                              <span className="text-xs text-[#9b95b5] line-through">
                                {formatInr(originalPrice * qty)}
                              </span>
                            )}
                            {qty > 1 && (
                              <span className="text-[11px] text-[#7c749d]">
                                ({formatInr(unitPrice)} each)
                              </span>
                            )}
                          </div>

                          {/* Quantity Stepper & Remove Row */}
                          <div className="mt-3 flex items-center justify-between gap-3">
                            <div className="inline-flex items-center rounded-full border border-[#dcd8fa] bg-[#faf9ff] px-1.5 py-0.5 text-[#241b52]">
                              <button
                                type="button"
                                onClick={() => handleUpdateQuantity(item, qty - 1)}
                                disabled={isBusy}
                                aria-label="Decrease quantity"
                                className="flex h-7 w-7 items-center justify-center rounded-full text-sm font-semibold text-[#5a527a] hover:bg-[#eae8ff] hover:text-[#241b52] transition cursor-pointer disabled:opacity-50"
                              >
                                −
                              </button>
                              <span className="w-7 text-center text-xs font-bold">{qty}</span>
                              <button
                                type="button"
                                onClick={() => handleUpdateQuantity(item, qty + 1)}
                                disabled={isBusy}
                                aria-label="Increase quantity"
                                className="flex h-7 w-7 items-center justify-center rounded-full text-sm font-semibold text-[#5a527a] hover:bg-[#eae8ff] hover:text-[#241b52] transition cursor-pointer disabled:opacity-50"
                              >
                                +
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleRemove(item)}
                              disabled={isBusy}
                              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#dc2626] hover:bg-[#fff1f2] transition cursor-pointer disabled:opacity-50"
                            >
                              <HiOutlineTrash className="h-3.5 w-3.5" />
                              Remove
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Order Summary Card */}
            <aside className="rounded-2xl border border-[#eceaf6] bg-white p-5 sm:p-6 shadow-xs space-y-5 lg:sticky lg:top-8">
              <h3 className="fb-brand-font text-xl font-medium text-[#241b52] border-b border-[#f0eef9] pb-3.5">
                Order Summary
              </h3>

              <div className="space-y-3 text-xs sm:text-sm">
                <div className="flex justify-between text-[#5a527a]">
                  <span>Subtotal</span>
                  <span className="font-semibold text-[#241b52]">
                    {formatInr(totals.subtotal)}
                  </span>
                </div>
                <div className="flex justify-between text-[#5a527a]">
                  <span>Insured Courier Shipping</span>
                  <span className="font-semibold text-[#15803d]">
                    {totals.shipping === 0 ? 'Complimentary' : formatInr(totals.shipping)}
                  </span>
                </div>
                <div className="flex justify-between text-[#5a527a]">
                  <span>Estimated GST (3%)</span>
                  <span className="font-semibold text-[#241b52]">{formatInr(totals.tax)}</span>
                </div>

                {appliedCoupon && (
                  <div className="flex justify-between text-[#15803d] font-medium">
                    <span className="flex items-center gap-1.5 flex-wrap">
                      <HiOutlineTag className="h-3.5 w-3.5" />
                      <span>Coupon ({appliedCoupon.coupon?.code || couponCode})</span>
                    </span>
                    <span className="font-bold">−{formatInr(discountAmount)}</span>
                  </div>
                )}

                <div className="border-t border-[#eceaf6] pt-3 flex items-baseline justify-between">
                  <span className="text-sm sm:text-base font-bold text-[#241b52]">Total</span>
                  <span className="text-xl font-bold text-[#6f57d2] tabular-nums">
                    {formatInr(finalTotal)}
                  </span>
                </div>
              </div>

              {/* Coupon Section */}
              <div className="border-t border-[#f0eef9] pt-4">
                {appliedCoupon ? (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2 min-w-0">
                      <HiSparkles className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="rounded border border-dashed border-emerald-400 bg-white px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-800">
                            {appliedCoupon.coupon?.code || couponCode}
                          </span>
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-emerald-800">
                            <HiOutlineCheck className="h-3 w-3" /> Applied
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-emerald-900">
                          You save <span className="font-bold">{formatInr(discountAmount)}</span>
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleRemoveCoupon}
                      className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-white px-2 py-1 text-[11px] font-semibold text-[#5a527a] hover:text-[#dc2626] cursor-pointer shrink-0"
                    >
                      <span>Remove</span>
                      <HiX className="h-3 w-3" />
                    </button>
                  </div>
                ) : (
                  <div>
                    <label className="mb-2 flex items-center gap-1.5 text-xs font-bold text-[#241b52]">
                      <HiOutlineTag className="h-4 w-4 text-[#6f57d2]" />
                      <span>Apply Coupon Code</span>
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={couponCode}
                        onChange={(e) => {
                          setCouponCode(e.target.value);
                          if (couponError) setCouponError('');
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleApplyCoupon(e);
                          }
                        }}
                        placeholder="Enter coupon code"
                        className={`h-10 min-w-0 flex-1 rounded-xl border bg-white px-3 text-xs text-[#241b52] outline-none transition ${
                          couponError
                            ? 'border-red-400 focus:border-red-500'
                            : 'border-[#dcd8fa] focus:border-[#6f57d2]'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={handleApplyCoupon}
                        disabled={couponLoading || !couponCode.trim()}
                        className="h-10 shrink-0 rounded-xl border border-[#dcd8fa] bg-[#f4f2ff] px-4 text-xs font-bold text-[#6f57d2] hover:bg-[#eae8ff] transition cursor-pointer disabled:opacity-50"
                      >
                        {couponLoading ? 'Applying...' : 'Apply'}
                      </button>
                    </div>
                    {couponError && (
                      <p className="mt-1.5 flex items-center gap-1 text-[11px] font-medium text-red-600">
                        <HiOutlineExclamationCircle className="h-3.5 w-3.5 shrink-0" />
                        <span>{couponError}</span>
                      </p>
                    )}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleCheckoutClick}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#241b52] py-3.5 text-xs sm:text-sm font-semibold uppercase tracking-wider text-white hover:bg-[#6f57d2] transition cursor-pointer shadow-sm"
              >
                <HiOutlineLockClosed className="h-4 w-4" />
                <span>Proceed to Checkout</span>
              </button>
            </aside>
          </div>
        )}
      </main>

      <Footer storeSettings={storeSettings} />
    </div>
  );
}
