import { cartAPI, wishlistAPI } from '../../../shared/api/services';

const SWR_TTL_MS = 15_000;

let wishlistMemoryItems = null;
let wishlistLastFetchedAt = 0;
let wishlistInFlight = null;

let cartMemoryData = null;
let cartLastFetchedAt = 0;
let cartInFlight = null;

function hasAuthToken() {
  try {
    return Boolean(localStorage.getItem('token'));
  } catch {
    return false;
  }
}

export function readCachedWishlist() {
  if (!hasAuthToken()) return [];
  if (Array.isArray(wishlistMemoryItems)) return wishlistMemoryItems;
  try {
    const raw = JSON.parse(localStorage.getItem('jewels_wishlist') || '[]');
    if (!Array.isArray(raw)) return [];
    const valid = raw.filter(
      (item) => item && typeof item === 'object' && (item.basicInfo?.title || item.title || item.image)
    );
    wishlistMemoryItems = valid;
    return valid;
  } catch {
    return [];
  }
}

export function writeWishlistCache(items) {
  const safe = Array.isArray(items) ? items : [];
  wishlistMemoryItems = safe;
  wishlistLastFetchedAt = Date.now();
  try {
    localStorage.setItem('jewels_wishlist', JSON.stringify(safe));
  } catch {
    /* ignore storage errors */
  }
}

export function invalidateWishlistCache() {
  wishlistLastFetchedAt = 0;
}

export async function fetchWishlistSWR({ force = false } = {}) {
  if (!hasAuthToken()) return [];

  const now = Date.now();
  if (!force && wishlistLastFetchedAt && now - wishlistLastFetchedAt < SWR_TTL_MS) {
    if (wishlistInFlight) return wishlistInFlight;
    if (Array.isArray(wishlistMemoryItems)) return wishlistMemoryItems;
  }

  if (wishlistInFlight) return wishlistInFlight;

  wishlistInFlight = wishlistAPI
    .get()
    .then((res) => {
      const raw = res?.data?.data?.items || res?.data?.items || [];
      const normalized = Array.isArray(raw) ? raw : [];
      writeWishlistCache(normalized);
      return normalized;
    })
    .finally(() => {
      wishlistInFlight = null;
    });

  return wishlistInFlight;
}

export function prefetchWishlist({ force = false } = {}) {
  if (!hasAuthToken()) return;
  fetchWishlistSWR({ force }).catch(() => {
    /* ignore background prefetch errors */
  });
}

export function readCachedCart() {
  if (!hasAuthToken()) return null;
  if (cartMemoryData && Array.isArray(cartMemoryData.items)) return cartMemoryData;
  try {
    const raw = JSON.parse(localStorage.getItem('jewels_cart') || '[]');
    if (!Array.isArray(raw) || raw.length === 0) return null;
    return { items: raw };
  } catch {
    return null;
  }
}

export function writeCartCache(data) {
  const safeItems = Array.isArray(data?.items) ? data.items : [];
  cartMemoryData = {
    items: safeItems,
    totalItems: data?.totalItems ?? safeItems.length,
    subtotal: data?.subtotal,
    shipping: data?.shipping,
    tax: data?.tax,
    total: data?.total,
  };
  cartLastFetchedAt = Date.now();
  try {
    localStorage.setItem('jewels_cart', JSON.stringify(safeItems));
  } catch {
    /* ignore storage errors */
  }
}

export function invalidateCartCache() {
  cartLastFetchedAt = 0;
}

export async function fetchCartSWR({ force = false } = {}) {
  if (!hasAuthToken()) return { items: [], totalItems: 0, subtotal: 0, shipping: 0, tax: 0, total: 0 };

  const now = Date.now();
  if (!force && cartLastFetchedAt && now - cartLastFetchedAt < SWR_TTL_MS) {
    if (cartInFlight) return cartInFlight;
    if (cartMemoryData) return cartMemoryData;
  }

  if (cartInFlight) return cartInFlight;

  cartInFlight = cartAPI
    .get()
    .then((res) => {
      const data = res?.data?.data || res?.data || {};
      const payload = {
        items: Array.isArray(data?.items) ? data.items : [],
        totalItems: data?.totalItems ?? (Array.isArray(data?.items) ? data.items.length : 0),
        subtotal: data?.subtotal,
        shipping: data?.shipping,
        tax: data?.tax,
        total: data?.total,
      };
      writeCartCache(payload);
      return payload;
    })
    .finally(() => {
      cartInFlight = null;
    });

  return cartInFlight;
}

export function prefetchCart({ force = false } = {}) {
  if (!hasAuthToken()) return;
  fetchCartSWR({ force }).catch(() => {
    /* ignore background prefetch errors */
  });
}

export function clearStorefrontCaches() {
  wishlistMemoryItems = null;
  wishlistLastFetchedAt = 0;
  cartMemoryData = null;
  cartLastFetchedAt = 0;
}
