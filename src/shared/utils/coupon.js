import { getRefId } from './cartSpecs';

function normalizeIdList(list) {
  if (!Array.isArray(list)) return [];
  return list
    .map((entry) => String(entry?._id || entry?.id || entry || '').trim())
    .filter(Boolean);
}

export function getCouponCategoryId(coupon) {
  if (!coupon) return '';
  return String(coupon.categoryId?._id || coupon.categoryId || '').trim();
}

export function getCouponMenuItemIds(coupon) {
  return normalizeIdList(coupon?.menuItemIds);
}

export function hasCouponScope(coupon) {
  if (!coupon) return false;
  return Boolean(
    coupon.isScoped ||
      getCouponCategoryId(coupon) ||
      getCouponMenuItemIds(coupon).length > 0 ||
      Array.isArray(coupon.eligibleProductIds)
  );
}

export function formatCouponScopeLabel(coupon) {
  if (!coupon) return '';
  const categoryName = String(
    coupon.categoryName || coupon.categoryId?.name || ''
  ).trim();
  const menuNames = Array.isArray(coupon.menuItemNames)
    ? coupon.menuItemNames.map((n) => String(n || '').trim()).filter(Boolean)
    : Array.isArray(coupon.menuItems)
      ? coupon.menuItems.map((m) => String(m?.title || m?.name || '').trim()).filter(Boolean)
      : [];
  const parts = [];
  if (categoryName) parts.push(categoryName);
  if (menuNames.length > 0) parts.push(menuNames.join(', '));
  return parts.join(' · ');
}

/**
 * Deterministic signature representing product IDs and quantities in the cart.
 */
export function buildCouponCartSignature(items) {
  if (!Array.isArray(items) || items.length === 0) return '';
  return items
    .map((item) => {
      const refId = getRefId(item);
      if (!refId) return '';
      const qty = Math.max(1, Number(item?.quantity) || 1);
      const unitPrice = Math.round((Number(item?.price) || 0) * 100);
      return `${refId}:${qty}:${unitPrice}`;
    })
    .filter(Boolean)
    .sort()
    .join('|');
}

/**
 * Checks whether a storefront product matches a coupon's category/menu-item restrictions.
 */
export function isCouponApplicableToProduct(coupon, product) {
  if (!coupon) return false;
  const targetCatId = getCouponCategoryId(coupon);
  const targetMenuIds = getCouponMenuItemIds(coupon);
  if (!targetCatId && targetMenuIds.length === 0) return true;
  if (!product) return false;

  const prodCatIds = [
    ...normalizeIdList(product.categoryIds),
    ...(product.categoryId ? [String(product.categoryId?._id || product.categoryId)] : []),
  ];
  const prodMenuIds = normalizeIdList(product.menuItemIds);

  const catMatches = !targetCatId || prodCatIds.includes(targetCatId);
  const menuMatches =
    targetMenuIds.length === 0 || prodMenuIds.some((id) => targetMenuIds.includes(id));

  return catMatches && menuMatches;
}

/**
 * Checks whether a coupon should be surfaced while browsing a given Shop category/menu filter.
 */
export function isCouponApplicableToShopContext(coupon, { categoryId = '', menuItem = '' } = {}) {
  if (!coupon) return false;
  const targetCatId = getCouponCategoryId(coupon);
  const targetMenuIds = getCouponMenuItemIds(coupon);

  if (categoryId && targetCatId && targetCatId !== String(categoryId).trim()) {
    return false;
  }
  if (menuItem && targetMenuIds.length > 0 && !targetMenuIds.includes(String(menuItem).trim())) {
    return false;
  }
  return true;
}

/**
 * Checks whether a bag item is eligible for an applied coupon.
 */
export function isCartItemEligibleForCoupon(item, appliedCoupon) {
  if (!item || !appliedCoupon) return false;
  if (!hasCouponScope(appliedCoupon)) return true;

  const targetCatId = getCouponCategoryId(appliedCoupon);
  const targetMenuIds = getCouponMenuItemIds(appliedCoupon);

  if (targetCatId || targetMenuIds.length > 0) {
    const itemCatIds = normalizeIdList(item.categoryIds);
    const itemMenuIds = normalizeIdList(item.menuItemIds);
    const canVerifyCategory = !targetCatId || itemCatIds.length > 0;
    const canVerifyMenu = targetMenuIds.length === 0 || itemMenuIds.length > 0;

    if (canVerifyCategory && canVerifyMenu) {
      const catMatches = !targetCatId || itemCatIds.includes(targetCatId);
      const menuMatches =
        targetMenuIds.length === 0 || itemMenuIds.some((id) => targetMenuIds.includes(id));
      return catMatches && menuMatches;
    }
  }

  if (Array.isArray(appliedCoupon.eligibleProductIds)) {
    const refId = getRefId(item);
    return Boolean(refId && appliedCoupon.eligibleProductIds.map(String).includes(refId));
  }

  return false;
}

/**
 * Computes eligible subtotal, authoritative discount, and validity state from bag items + coupon.
 */
export function computeAppliedCouponSummary(appliedCoupon, items, subtotal = 0) {
  const safeSubtotal = Math.max(0, Number(subtotal) || 0);
  if (!appliedCoupon) {
    return {
      eligibleAmount: 0,
      discountAmount: 0,
      eligibleCount: 0,
      hasScope: false,
      scopeLabel: '',
      hasEligibleItems: false,
      isValidMinimum: true,
    };
  }

  const safeItems = Array.isArray(items) ? items : [];
  const scoped = hasCouponScope(appliedCoupon);
  const scopeLabel = formatCouponScopeLabel(appliedCoupon);
  const minOrder = Number(appliedCoupon.discount?.minimumOrderAmount || 0);

  // Legacy sessionStorage objects created before scope metadata was added can still carry
  // an authoritative server-computed discountAmount; preserve it until re-validation completes.
  if (
    !scoped &&
    appliedCoupon.eligibleAmount != null &&
    appliedCoupon.discountAmount != null &&
    !appliedCoupon.validatedCartSignature &&
    Math.abs(Number(appliedCoupon.eligibleAmount) - safeSubtotal) > 0.01
  ) {
    const serverEligible = Math.min(safeSubtotal, Math.max(0, Number(appliedCoupon.eligibleAmount) || 0));
    const serverDiscount = Math.min(safeSubtotal, Math.max(0, Number(appliedCoupon.discountAmount) || 0));
    return {
      eligibleAmount: serverEligible,
      discountAmount: Math.round(serverDiscount * 100) / 100,
      eligibleCount: safeItems.length,
      hasScope: serverEligible < safeSubtotal,
      scopeLabel,
      hasEligibleItems: serverEligible > 0,
      isValidMinimum: minOrder <= 0 || serverEligible >= minOrder,
    };
  }

  let eligibleAmount = safeSubtotal;
  let eligibleCount = safeItems.length;

  if (scoped) {
    const eligibleItems = safeItems.filter((item) =>
      isCartItemEligibleForCoupon(item, appliedCoupon)
    );
    eligibleCount = eligibleItems.length;
    const rawEligible = eligibleItems.reduce((sum, item) => {
      const unitPrice = Number(item?.price) || 0;
      const qty = Math.max(1, Number(item?.quantity) || 1);
      return sum + unitPrice * qty;
    }, 0);
    eligibleAmount = Math.round(rawEligible * 100) / 100;
  }

  const discountType = appliedCoupon.discount?.type || 'Percentage';
  const discountValue = Number(appliedCoupon.discount?.value || 0);
  const rawDiscount =
    discountType === 'Percentage'
      ? (eligibleAmount * discountValue) / 100
      : Math.min(discountValue, eligibleAmount);

  const discountAmount = Math.max(
    0,
    Math.min(safeSubtotal, Math.round(rawDiscount * 100) / 100)
  );
  const hasEligibleItems = !scoped || eligibleCount > 0;
  const isValidMinimum = hasEligibleItems && (minOrder <= 0 || eligibleAmount >= minOrder);

  return {
    eligibleAmount,
    discountAmount,
    eligibleCount,
    hasScope: scoped,
    scopeLabel,
    hasEligibleItems,
    isValidMinimum,
  };
}
