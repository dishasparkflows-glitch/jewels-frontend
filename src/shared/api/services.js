import api, { getOnce, getActivePreviewTenantId } from './axios';

// ─── Auth ─────────────────────────────────────────
export const authAPI = {
  checkAvailability: (data) => api.post('/auth/check-availability', data),
  login: (data) => api.post('/auth/login', data),
  googleLogin: (credential) => api.post('/auth/google', { credential }),
  requestPasswordReset: (data) => api.post('/auth/forgot-password', data),
  resetPassword: (data) => api.post('/auth/reset-password', data),
  register: (data) => api.post('/auth/register', data),
  getMe: () => getOnce('/auth/me'),
  changePassword: (data) => api.post('/auth/change-password', data),
};

// ─── Users ────────────────────────────────────────
export const usersAPI = {
  getById: (id) => getOnce(`/users/${id}`),
  update: (id, data) => api.put(`/users/${id}`, data),
  getMe: () => getOnce('/users/me'),
  updateMe: (data) => api.put('/users/me', data),
};

// ─── Appointments ─────────────────────────────────
export const appointmentsAPI = {
  create: (data) => api.post('/appointments', data),
};

// ─── Custom Inquiries ────────────────────────────
export const customInquiryAPI = {
  create: (data) => api.post('/custom-inquiries', data),
};

// ─── Banners ──────────────────────────────────────
export const bannersAPI = {
  getAll: (params) => getOnce('/banners', { params }),
  getActive: (params = {}) => {
    const platform = ['web', 'mobile'].includes(params.platform) ? params.platform : 'web';
    return getOnce('/banners/lookup', { params: { platform } });
  },
  getCategoryDisplay: (params = {}) => getOnce('/banners/category-display', { params }),
};

// ─── Store settings ───────────────────────────────
let storeSettingsRequest;
let commonSettingsRequest;
export const settingsAPI = {
  getCommonSettings: (options = {}) => {
    if (options?.fresh) {
      return api.get('/settings/common');
    }
    if (!commonSettingsRequest) {
      commonSettingsRequest = getOnce('/settings/common').catch((error) => {
        commonSettingsRequest = null;
        throw error;
      });
    }
    return commonSettingsRequest;
  },
  getStoreSettings: (options = {}) => {
    if (options?.fresh) {
      return api.get('/settings');
    }
    if (!storeSettingsRequest) {
      storeSettingsRequest = getOnce('/settings').catch((error) => {
        storeSettingsRequest = null;
        throw error;
      });
    }
    return storeSettingsRequest;
  },
};

// ─── Common Storefront Bootstrap (Navigation, Settings, Announcement, WebsiteConfig) ───
const BOOTSTRAP_CACHE_STORAGE_KEY = 'bootstrap_cache_v2';
let bootstrapRequest = null;

function getScopedBootstrapCacheKey() {
  const previewTenantId = getActivePreviewTenantId();
  return previewTenantId
    ? `${BOOTSTRAP_CACHE_STORAGE_KEY}_${previewTenantId}`
    : BOOTSTRAP_CACHE_STORAGE_KEY;
}

function readCachedBootstrap() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(getScopedBootstrapCacheKey());
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      typeof parsed.revision !== 'number' ||
      !parsed.settings ||
      !Array.isArray(parsed.categories) ||
      !Array.isArray(parsed.currencies) ||
      !Array.isArray(parsed.stores)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writeCachedBootstrap(data) {
  if (typeof window === 'undefined' || !data || typeof data !== 'object') return;
  try {
    window.localStorage.setItem(getScopedBootstrapCacheKey(), JSON.stringify(data));
  } catch {
    // Ignore quota or storage errors
  }
}

export const commonAPI = {
  getCachedBootstrap: readCachedBootstrap,
  getBootstrap: (options = {}) => {
    if (options?.fresh) {
      bootstrapRequest = null;
      categoryRequestCache.delete('navigation');
      categoryRequestCache.delete('lookup:{"status":"active"}');
      categoryRequestCache.delete('lookup:{}');
      storesLookupCache.delete('{}');
    } else if (!bootstrapRequest) {
      const cached = readCachedBootstrap();
      if (cached) {
        bootstrapRequest = Promise.resolve({
          data: { success: true, data: cached },
        });
        return bootstrapRequest;
      }
    }

    if (!bootstrapRequest) {
      const req = (options?.fresh ? api.get('/common/bootstrap') : getOnce('/common/bootstrap'))
        .then((res) => {
          const data = res?.data?.data;
          if (data) writeCachedBootstrap(data);
          return res;
        })
        .catch((error) => {
          if (bootstrapRequest === req) {
            bootstrapRequest = null;
          }
          throw error;
        });
      bootstrapRequest = req;
    }
    return bootstrapRequest;
  },
  getRevision: () => api.get('/common/revision'),
};

// Public, revisioned storefront presentation configuration.
export const websiteAPI = {
  getConfig: () => api.get('/website/config'),
};

// ─── Categories ───────────────────────────────────
const categoryRequestCache = new Map();

function getCachedCategoryRequest(cacheKey, fetcher, options = {}) {
  if (options?.fresh) {
    categoryRequestCache.delete(cacheKey);
  }
  const cached = categoryRequestCache.get(cacheKey);
  if (cached) {
    return cached;
  }
  const promise = fetcher().catch((error) => {
    if (categoryRequestCache.get(cacheKey) === promise) {
      categoryRequestCache.delete(cacheKey);
    }
    throw error;
  });
  categoryRequestCache.set(cacheKey, promise);
  return promise;
}

export const categoriesAPI = {
  getNavigation: (options = {}) =>
    getCachedCategoryRequest(
      'navigation',
      () => {
        if (options?.fresh) {
          return api.get('/categories/navigation');
        }
        return commonAPI
          .getBootstrap()
          .then((res) => {
            const cats = res?.data?.data?.categories;
            if (Array.isArray(cats) && cats.length > 0) {
              return { ...res, data: { ...res.data, data: cats } };
            }
            return getOnce('/categories/navigation');
          })
          .catch(() => getOnce('/categories/navigation'));
      },
      options
    ),
  getAll: (params) => getOnce('/categories', { params }),
  getLookup: (params = {}, options = {}) => {
    const normalizedKeys = Object.keys(params || {}).filter(
      (k) => params[k] !== undefined && params[k] !== ''
    );
    const canUseBootstrap =
      !options?.fresh &&
      (normalizedKeys.length === 0 ||
        (normalizedKeys.length === 1 && normalizedKeys[0] === 'status' && params.status === 'active'));
    return getCachedCategoryRequest(
      `lookup:${JSON.stringify(params || {})}`,
      () => {
        if (canUseBootstrap) {
          return commonAPI
            .getBootstrap()
            .then((res) => {
              const cats = res?.data?.data?.categories;
              if (Array.isArray(cats) && cats.length > 0) {
                return { ...res, data: { ...res.data, data: cats } };
              }
              return getOnce('/categories/lookup', { params });
            })
            .catch(() => getOnce('/categories/lookup', { params }));
        }
        return getOnce('/categories/lookup', { params });
      },
      options
    );
  },
};

// ─── Storefront Filters ───────────────────────────
const STOREFRONT_FILTERS_TTL_MS = 15_000;
const storefrontFiltersCache = new Map();

export const filtersAPI = {
  getStorefront: (params = {}, options = {}) => {
    const category = params?.category ? String(params.category) : '';
    const menuItem = params?.menuItem ? String(params.menuItem) : '';
    const isAllCategoriesBundle = !category && !menuItem;
    const cacheKey = isAllCategoriesBundle
      ? 'all-categories'
      : JSON.stringify({ category, menuItem });
    const requestParams = isAllCategoriesBundle
      ? { includeAllCategories: true }
      : {
          ...(category ? { category } : {}),
          ...(menuItem ? { menuItem } : {}),
        };

    const cached = storefrontFiltersCache.get(cacheKey);
    if (options?.fresh || (cached && Date.now() >= cached.expiresAt)) {
      storefrontFiltersCache.delete(cacheKey);
    }
    if (!storefrontFiltersCache.has(cacheKey)) {
      const request = getOnce('/filters', { params: requestParams }).catch((error) => {
        storefrontFiltersCache.delete(cacheKey);
        throw error;
      });
      storefrontFiltersCache.set(cacheKey, {
        expiresAt: Date.now() + STOREFRONT_FILTERS_TTL_MS,
        request,
      });
    }
    return storefrontFiltersCache.get(cacheKey).request;
  },
  clearCache: () => {
    storefrontFiltersCache.clear();
  },
};

export const sizesAPI = {
  getLookup: (params) => getOnce('/sizes/lookup', { params }),
};

// ─── Currencies ───────────────────────────────────
export const currenciesAPI = {
  getLookup: (params, options = {}) => {
    const hasParams = params && Object.keys(params).length > 0;
    if (!hasParams && !options?.fresh) {
      return commonAPI
        .getBootstrap()
        .then((res) => {
          const currencies = res?.data?.data?.currencies;
          if (Array.isArray(currencies) && currencies.length > 0) {
            return {
              ...res,
              data: {
                ...res.data,
                data: currencies,
                defaultCurrency: res?.data?.data?.defaultCurrency,
              },
            };
          }
          return getOnce('/currencies/lookup', { params });
        })
        .catch(() => getOnce('/currencies/lookup', { params }));
    }
    return getOnce('/currencies/lookup', { params });
  },
};

// ─── Coupons ───────────────────────────────────────
const serializeCouponItems = (items) => {
  if (!Array.isArray(items)) return [];
  return items
    .map((item) => {
      if (!item || typeof item !== 'object') return null;
      const refId =
        item.refId?._id ||
        item.refId ||
        item.productId?._id ||
        item.productId ||
        item._id ||
        item.id;
      if (!refId) return null;
      const quantity = Math.max(1, Number(item.quantity) || 1);
      const price = Number(item.price) || 0;
      const totalItemPrice =
        item.totalItemPrice !== undefined && item.totalItemPrice !== null
          ? Number(item.totalItemPrice) || 0
          : price * quantity;
      return {
        refId: String(refId),
        price,
        quantity,
        totalItemPrice,
      };
    })
    .filter(Boolean);
};

export const couponsAPI = {
  getLookup: (params) => getOnce('/coupons/lookup', { params }),
  validate: (code, cartAmount, items = []) =>
    api.post('/coupons/validate', {
      code,
      cartAmount,
      items: serializeCouponItems(items),
    }),
};

// ─── Addresses ─────────────────────────────────────
export const addressesAPI = {
  getAll: () => api.get('/addresses'),
  getById: (id) => getOnce(`/addresses/${id}`),
  create: (data) => api.post('/addresses', data),
  update: (id, data) => api.put(`/addresses/${id}`, data),
  delete: (id) => api.delete(`/addresses/${id}`),
  setDefault: (id, type = 'both') => api.patch(`/addresses/${id}/default`, { type }),
};

// ─── Checkout ──────────────────────────────────────
export const checkoutAPI = {
  validateCoupon: (code, cartAmount, items = []) =>
    couponsAPI.validate(code, cartAmount, items),
  calculateCodFee: (amount) => getOnce('/cod-sequences/calculate', { params: { amount } }),
  getAddresses: () => addressesAPI.getAll(),
  getPaymentConfig: () => paymentsAPI.getConfig(),
  createOrder: (orderData) => ordersAPI.create(orderData),
  verifyRazorpay: (data) => paymentsAPI.verifyRazorpay(data),
  sendOtp: (phone, purpose, countryCode = '+91') =>
    otpAPI.send(typeof phone === 'object' ? phone : { phone, purpose, countryCode }),
  verifyOtp: (phone, otp, purpose, countryCode = '+91') =>
    otpAPI.verify(typeof phone === 'object' ? phone : { phone, otp, purpose, countryCode }),
};

// ─── OTP (Mobile Verification) ─────────────────────────
export const otpAPI = {
  send: (data) => api.post('/otp/send', data),
  verify: (data) => api.post('/otp/verify', data),
};

// ─── Orders ─────────────────────────────────────────
export const ordersAPI = {
  create: (orderData) => api.post('/orders', orderData),
  getMyOrders: (params) => api.get('/orders/my-orders', { params }),
  getById: (id, token = null) => api.get(`/orders/${id}`, token ? { params: { token } } : undefined),
  getByNumber: (orderNumber, token = null) =>
    api.get(`/orders/lookup/${encodeURIComponent(orderNumber)}`, token ? { params: { token } } : undefined),
  downloadInvoice: (id, token = null) =>
    api.get(`/orders/${id}/invoice`, {
      responseType: 'blob',
      ...(token ? { params: { token } } : {}),
    }),
  cancel: (id, reason, token = null) =>
    api.post(`/orders/${id}/cancel`, { reason, ...(token ? { orderToken: token } : {}) }),
};

// ─── Returns ───────────────────────────────────────
export const returnsAPI = {
  create: (data) => api.post('/returns', data),
  getMy: (params) => api.get('/returns/my', { params }),
  getById: (id) => api.get(`/returns/${id}`),
  cancel: (id) => api.patch(`/returns/${id}/cancel`),
};

// ─── Customer Media Upload (R2 Presigned URL) ─────
export const uploadAPI = {
  getPresignedUrls: (files, module = 'returns') =>
    api.post('/upload/presigned-url', {
      module,
      files: files.map((file) => ({
        name: file.name,
        contentType: file.type || 'image/jpeg',
      })),
    }),
  deleteFile: (key) => api.delete('/upload', { data: { key } }),
  uploadImages: async (fileList, module = 'returns') => {
    const files = Array.from(fileList || []).filter(Boolean);
    if (!files.length) return [];

    const presignRes = await uploadAPI.getPresignedUrls(files, module);
    const entries = presignRes?.data?.data;
    if (!Array.isArray(entries) || entries.length !== files.length) {
      throw new Error('Failed to generate upload URLs');
    }

    const uploaded = await Promise.all(
      files.map(async (file, idx) => {
        const entry = entries[idx];
        const putRes = await fetch(entry.uploadUrl, {
          method: 'PUT',
          headers: {
            'Content-Type': entry.contentType || file.type || 'image/jpeg',
          },
          body: file,
        });
        if (!putRes.ok) {
          throw new Error(`Upload failed for ${file.name}`);
        }
        return {
          url: entry.url,
          key: entry.key,
        };
      })
    );

    return uploaded;
  },
};

// ─── Payments ───────────────────────────────────────
export const paymentsAPI = {
  getConfig: () => getOnce('/payments/config'),
  initiate: (data) => api.post('/payments/initiate', data),
  verifyRazorpay: (data) => api.post('/payments/razorpay/verify', data),
};

// ─── Featured / Celebrate / Gifts ─────────────────
export const featuredAPI = {
  getAll: (params) => getOnce('/featured', { params }),
  getLookup: (params) => getOnce('/featured/lookup', { params }),
  getCelebrate: () => getOnce('/featured/lookup?type=Celebrate&status=active'),
  getGifts: () => getOnce('/featured/lookup?type=Gifts&status=active'),
};

// ─── Products ─────────────────────────────────────
const PRODUCT_DETAIL_CACHE_TTL_MS = 60_000;
const productDetailCache = new Map();
const inFlightProductDetail = new Map();

export function getCachedProductBySku(code) {
  const key = String(code || '').trim();
  if (!key) return null;
  const entry = productDetailCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.at > PRODUCT_DETAIL_CACHE_TTL_MS) {
    productDetailCache.delete(key);
    return null;
  }
  return entry.data;
}

function fetchProductBySkuCached(code) {
  const key = String(code || '').trim();
  if (!key) return Promise.reject(new Error('Missing product code'));

  const cached = getCachedProductBySku(key);
  if (cached) {
    return Promise.resolve({ data: { success: true, data: cached } });
  }

  if (inFlightProductDetail.has(key)) {
    return inFlightProductDetail.get(key);
  }

  const req = getOnce(`/products/sku/${encodeURIComponent(key)}`)
    .then((res) => {
      const prodData = res?.data?.data || res?.data;
      if (prodData && typeof prodData === 'object') {
        if (productDetailCache.size >= 60) {
          const oldest = productDetailCache.keys().next().value;
          if (oldest !== undefined) productDetailCache.delete(oldest);
        }
        const entry = { data: prodData, at: Date.now() };
        productDetailCache.set(key, entry);
        if (prodData.basicInfo?.slug) {
          productDetailCache.set(String(prodData.basicInfo.slug), entry);
        }
      }
      return res;
    })
    .finally(() => {
      inFlightProductDetail.delete(key);
    });

  inFlightProductDetail.set(key, req);
  return req;
}

export function prefetchProductBySku(code) {
  const key = String(code || '').trim();
  if (!key || getCachedProductBySku(key) || inFlightProductDetail.has(key)) return;
  fetchProductBySkuCached(key).catch(() => {
    // Ignore background prefetch errors
  });
}

export const productsAPI = {
  getAll: (params) => getOnce('/products/storefront', { params: { forweb: true, ...params } }),
  getStorefront: (params) => productsAPI.getAll(params),
  getSearchStorefront: (params) => api.get('/products/search/storefront', { params: { forweb: true, ...params } }),
  getHomeProducts: (params) => getOnce('/products/home', { params: { forweb: true, ...params } }),
  getHomeStorefront: (params) => productsAPI.getHomeProducts(params),
  getHomeSections: (params) => getOnce('/products/home-sections', { params: { forweb: true, ...params } }),
  getMostLiked: (params) => api.get('/products/most-liked', { params: { forweb: true, ...params } }),
  getById: (id) => getOnce(`/products/${id}`),
  getBySku: (code, params = {}) => {
    if (params && Object.keys(params).length > 0) {
      return api.get(`/products/sku/${encodeURIComponent(String(code || '').trim())}`, { params });
    }
    return fetchProductBySkuCached(code);
  },
  getVariant: (idOrCode, selectedAttributes = {}) =>
    api.post(`/products/${encodeURIComponent(String(idOrCode || '').trim())}/variant`, {
      selectedAttributes: selectedAttributes || {},
    }),
  getSimilar: (id, params) => api.get(`/products/${id}/similar`, { params: { forweb: true, ...params } }),
};

// ─── Diamonds ─────────────────────────────────────
export const diamondsAPI = {
  getAll: (params) => getOnce('/diamonds', { params: { forweb: true, status: 'active', ...params } }),
  getAttributes: () => getOnce('/diamonds/attributes'),
  getMasters: () => getOnce('/diamonds/masters'),
  getLookup: (params) => getOnce('/diamonds/lookup', { params }),
  getById: (id) => getOnce(`/diamonds/${encodeURIComponent(id)}`),
  getBySku: (sku) => getOnce(`/diamonds/sku/${encodeURIComponent(sku)}`),
};

// ─── Reviews ──────────────────────────────────────
export const reviewsAPI = {
  getAll: (params) => api.get('/reviews', { params }),
  getApproved: (params = {}) => api.get('/reviews', { params: { ...params, status: 'approved' } }),
  create: (data) => api.post('/reviews', data),
};

// ─── Instagram Posts ──────────────────────────────
export const instagramAPI = {
  getAll: (params) => getOnce('/instagram-posts', { params }),
  getLookup: (params) => getOnce('/instagram-posts/lookup', { params }),
};

// ─── Footer Settings ──────────────────────────────
export const footerAPI = {
  get: () => getOnce('/footer-settings'),
};

// ─── Wishlist ─────────────────────────────────────
export const wishlistAPI = {
  get: () => getOnce('/wishlist'),
  getCounts: () => getOnce('/cart/counts'),
  merge: (items) => api.post('/wishlist/merge', { items }),
  toggle: ({ refId }) => api.post('/wishlist/toggle', { refId, itemType: 'product' }),
  add: ({ refId }) => api.post('/wishlist/add', { refId, itemType: 'product' }),
  remove: (refId) => api.delete(`/wishlist/${refId}`),
  clear: () => api.delete('/wishlist'),
};

// ─── Cart ─────────────────────────────────────────
export const cartAPI = {
  get: () => getOnce('/cart'),
  getCounts: () => getOnce('/cart/counts'),
  merge: (items) => api.post('/cart/merge', { items }),
  add: (payload) =>
    api.post('/cart/add', {
      refId: payload?.refId,
      itemType: 'product',
      quantity: Number(payload?.quantity) || 1,
      price: Number(payload?.price) || 0,
      totalItemPrice: Number(payload?.totalItemPrice) || Number(payload?.price) || 0,
      ...(payload?.selectedMetal ? { selectedMetal: payload.selectedMetal } : {}),
      ...(payload?.selectedSize ? { selectedSize: payload.selectedSize } : {}),
      ...(payload?.selectedAttributes ? { selectedAttributes: payload.selectedAttributes } : {}),
      ...(payload?.userId ? { userId: payload.userId } : {}),
    }),
  updateQuantity: (refId, quantity) =>
    api.put('/cart/quantity', { refId, quantity }),
  remove: (refId) => api.delete(`/cart/${refId}`),
  clear: () => api.delete('/cart'),
};

// ─── Blogs & Categories ───────────────────────────
export const blogCategoriesAPI = {
  getAll: (params) => getOnce('/blog-categories', { params }),
  getLookup: () => getOnce('/blog-categories/lookup'),
  getBySlug: (slug) => getOnce(`/blog-categories/slug/${slug}`),
};

export const blogsAPI = {
  getAll: (params, config = {}) => getOnce('/blogs', { params, ...config }),
  getBySlug: (slug, config = {}) => getOnce(`/blogs/slug/${slug}`, config),
  getRecent: (limit = 4, config = {}) => getOnce(`/blogs/recent?limit=${limit}`, config),
};

// ─── Static Pages ─────────────────────────────────
export const staticPagesAPI = {
  getAll: (params) => getOnce('/content-pages', { params }),
  getBySlug: (slug) => getOnce(`/content-pages/slug/${slug}`),
};

// ─── Stores ───────────────────────────────────────
const storesLookupCache = new Map();
const storesStatesCache = new Map();

export const storesAPI = {
  getAll: (params) => getOnce('/stores', { params }),
  getLookup: (params = {}, options = {}) => {
    const normalizedKeys = Object.keys(params || {}).filter(
      (k) => params[k] !== undefined && params[k] !== ''
    );
    const canUseBootstrap = !options?.fresh && normalizedKeys.length === 0;
    const key = JSON.stringify(params || {});
    if (options?.fresh) {
      storesLookupCache.delete(key);
    }
    if (!storesLookupCache.has(key)) {
      const fetcher = canUseBootstrap
        ? () =>
            commonAPI
              .getBootstrap()
              .then((res) => {
                const stores = res?.data?.data?.stores;
                if (Array.isArray(stores)) {
                  return { ...res, data: { ...res.data, data: stores } };
                }
                return getOnce('/stores/lookup', { params });
              })
              .catch(() => getOnce('/stores/lookup', { params }))
        : () => getOnce('/stores/lookup', { params });
      const req = fetcher().catch((error) => {
        storesLookupCache.delete(key);
        throw error;
      });
      storesLookupCache.set(key, req);
    }
    return storesLookupCache.get(key);
  },
  getStates: (params = {}, options = {}) => {
    const key = JSON.stringify(params || {});
    if (options?.fresh) {
      storesStatesCache.delete(key);
    }
    if (!storesStatesCache.has(key)) {
      const req = getOnce('/stores/states', { params }).catch((error) => {
        storesStatesCache.delete(key);
        throw error;
      });
      storesStatesCache.set(key, req);
    }
    return storesStatesCache.get(key);
  },
  getBySlug: (slug) => getOnce(`/stores/slug/${slug}`),
};

// ─── Logistics (Shiprocket) ───────────────────────
export const shiprocketAPI = {
  checkServiceability: (params) => api.get('/logistics/serviceability', { params }),
  trackByAwb: (awb) => api.get(`/logistics/track/awb/${awb}`),
  trackByOrderId: (orderId) => api.get(`/logistics/track/order/${orderId}`),
};

// ─── Newsletter ─────────────────────────────────────
export const newsletterAPI = {
  subscribe: (data) => api.post('/newsletter/subscribe', data),
  unsubscribe: (data) => api.post('/newsletter/unsubscribe', data),
};

// ─── Featured In (Press / Publication Logos) ──────
export const featuredInAPI = {
  getLookup: (params) => getOnce('/featured-in/lookup', { params }),
};

// ─── Happy Clients (Client Photo Gallery) ─────────
export const happyClientsAPI = {
  getLookup: (params) => getOnce('/happy-clients/lookup', { params }),
};

// ─── Gemstone Types ────────────────────────────────
export const gemstoneTypesAPI = {
  getLookup: (params) => getOnce('/gemstone-types/lookup', { params }),
};

// ─── Gemstone Shapes ───────────────────────────────
export const gemstoneShapesAPI = {
  getLookup: (params) => getOnce('/gemstone-shapes/lookup', { params }),
};



