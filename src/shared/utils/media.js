import { formatPrice } from './currency';

const VIDEO_REGEX = /\.(mp4|webm|mov|m4v|ogg)(?:[?#]|$)/i;

export function isVideoUrl(url) {
  return typeof url === 'string' && VIDEO_REGEX.test(url.trim());
}

/**
 * Extracts all non-video image URLs from any product payload shape
 * (/products/storefront returns `images: string[]`).
 */
export function getProductImages(item) {
  const urls = [];
  const push = (val) => {
    const url = typeof val === 'string' ? val.trim() : val?.url?.trim?.() || '';
    if (url && !isVideoUrl(url) && !urls.includes(url)) {
      urls.push(url);
    }
  };

  push(item?.image);

  if (Array.isArray(item?.images)) {
    item.images.forEach(push);
  }

  if (Array.isArray(item?.colorImages)) {
    item.colorImages.forEach((ci) => {
      if (!ci || ci.status === 'inactive') return;
      if (ci.firstPhoto) push(ci.firstPhoto);
      if (Array.isArray(ci.images)) ci.images.forEach(push);
    });
  }

  return urls;
}

/**
 * Extracts ordered media items (images and videos) for detail galleries.
 */
export function getProductMediaList(item, preferredColor = '') {
  const list = [];
  const seen = new Set();

  const pushEntry = (entry) => {
    const url = typeof entry === 'string' ? entry.trim() : entry?.url?.trim?.() || '';
    if (!url || seen.has(url)) return;
    seen.add(url);
    const isVideo = entry?.mediaType === 'video' || isVideoUrl(url);
    list.push({ url, mediaType: isVideo ? 'video' : 'image' });
  };

  const colorName =
    typeof preferredColor === 'string'
      ? preferredColor.trim()
      : String(preferredColor?.name || preferredColor?.title || '').trim();
  const colorId =
    typeof preferredColor === 'object' && preferredColor?._id
      ? String(preferredColor._id)
      : '';

  if ((colorName || colorId) && Array.isArray(item?.colorImages)) {
    const targetLower = colorName.toLowerCase();
    const matched = item.colorImages.find((ci) => {
      if (!ci || ci.status === 'inactive') return false;
      const ciId = String(ci.metalColorId?._id || ci.metalColorId || '');
      if (colorId && ciId && ciId === colorId) return true;
      if (!targetLower) return false;
      const cName = String(ci.metalColorId?.name || '').toLowerCase();
      return cName && (cName === targetLower || cName.includes(targetLower) || targetLower.includes(cName));
    });
    if (matched) {
      if (matched.firstPhoto) pushEntry(matched.firstPhoto);
      if (Array.isArray(matched.images)) matched.images.forEach(pushEntry);
    }
  }

  if (list.length === 0 && Array.isArray(item?.colorImages)) {
    const firstActive = item.colorImages.find(
      (ci) =>
        ci &&
        ci.status !== 'inactive' &&
        (ci.firstPhoto || (Array.isArray(ci.images) && ci.images.length > 0))
    );
    if (firstActive) {
      if (firstActive.firstPhoto) pushEntry(firstActive.firstPhoto);
      if (Array.isArray(firstActive.images)) firstActive.images.forEach(pushEntry);
    }
  }

  if (list.length === 0) {
    if (Array.isArray(item?.images)) item.images.forEach(pushEntry);
    pushEntry(item?.image);
  }

  return list;
}

/**
 * Extracts card image, hover image, and optional product video for product listing tiles.
 * Never mixes images across different metal colors so hovering keeps the active color.
 */
export function getProductCardMedia(item) {
  const activeColorGroups = Array.isArray(item?.colorImages)
    ? item.colorImages.filter(
        (ci) =>
          ci &&
          ci.status !== 'inactive' &&
          (ci.firstPhoto || (Array.isArray(ci.images) && ci.images.length > 0))
      )
    : [];

  if (activeColorGroups.length > 0) {
    const refUrl = (item?.image?.url || item?.image || '').toString().trim();

    let preferredColor = item?.selectedAttributes?.metalColor || '';
    if (!preferredColor && refUrl) {
      const refGroup = activeColorGroups.find((ci) => {
        if (ci.firstPhoto && ci.firstPhoto.trim() === refUrl) return true;
        return Array.isArray(ci.images) && ci.images.some((img) => {
          const u = typeof img === 'string' ? img.trim() : img?.url?.trim?.() || '';
          return u === refUrl;
        });
      });
      if (refGroup) {
        preferredColor = refGroup.metalColorId || '';
      }
    }

    const singleColorMedia = getProductMediaList(item, preferredColor);
    const sameColorImgs = singleColorMedia
      .filter((m) => m.mediaType !== 'video')
      .map((m) => m.url);
    const firstVideo = singleColorMedia.find((m) => m.mediaType === 'video')?.url || '';
    if (sameColorImgs.length > 0 || firstVideo) {
      return {
        primaryImage: sameColorImgs[0] || getProductImages(item)[0] || '',
        hoverImage: sameColorImgs[1] || '',
        videoUrl: firstVideo,
      };
    }
  }

  const imgs = getProductImages(item);
  return {
    primaryImage: imgs[0] || '',
    hoverImage: '',
    videoUrl: '',
  };
}

export function getProductPrimaryImage(item) {
  return getProductImages(item)[0] || '';
}

export function getProductTitle(item) {
  return item?.basicInfo?.title || item?.title || '';
}

export function getProductPrice(item) {
  return item?.pricing?.salePrice || item?.pricing?.mrp || item?.price;
}

export function getProductDetailPath(item) {
  const code =
    item?.basicInfo?.slug ||
    item?.basicInfo?.sku ||
    item?.sku ||
    item?._id ||
    item?.id ||
    '';
  return code ? `/product/${encodeURIComponent(code)}` : '/shop';
}

/**
 * Resolves the storefront product detail path for an order line item.
 */
export function getOrderItemProductPath(item) {
  if (!item) return null;
  const refDoc = item.refId && typeof item.refId === 'object' ? item.refId : null;
  const target =
    refDoc?.basicInfo?.slug ||
    refDoc?.basicInfo?.sku ||
    item.sku ||
    refDoc?._id ||
    (typeof item.refId === 'string' ? item.refId : null) ||
    item.id;
  return target ? `/product/${encodeURIComponent(target)}` : null;
}

/**
 * Merges a return line item with its matching order line item and populated productId
 * so return cards render identical thumbnail, product link, SKU, Qty, and variant specs.
 */
export function resolveReturnDisplayItem(retItem = {}, orderItems = []) {
  const prodDoc =
    retItem?.productId && typeof retItem.productId === 'object' ? retItem.productId : null;
  const prodId = String(
    prodDoc?._id || retItem?.productId || retItem?.refId?._id || retItem?.refId || ''
  ).trim();
  const matchedOrderItem =
    (Array.isArray(orderItems) ? orderItems : []).find((oi) => {
      const oiProdId = String(
        oi?.refId?._id || oi?.refId || oi?.productId?._id || oi?.productId || ''
      ).trim();
      if (prodId && oiProdId && oiProdId === prodId) return true;
      return Boolean(retItem?.sku && oi?.sku && String(oi.sku).trim() === String(retItem.sku).trim());
    }) || null;

  const refDoc =
    prodDoc ||
    (matchedOrderItem?.refId && typeof matchedOrderItem.refId === 'object'
      ? matchedOrderItem.refId
      : null);

  const merged = {
    ...(matchedOrderItem || {}),
    ...retItem,
    refId: refDoc || retItem?.refId || matchedOrderItem?.refId,
    title:
      retItem?.title ||
      matchedOrderItem?.title ||
      refDoc?.basicInfo?.title ||
      'Jewellery Item',
    sku: retItem?.sku || matchedOrderItem?.sku || refDoc?.basicInfo?.sku || '',
    quantity: retItem?.quantity || 1,
    totalItemPrice:
      Number(retItem?.price || 0) * Number(retItem?.quantity || 1) ||
      Number(matchedOrderItem?.totalItemPrice || 0),
  };

  return {
    merged,
    refDoc,
    productLink: getOrderItemProductPath(merged),
    imageUrl: getProductPrimaryImage(refDoc) || merged.image || merged.thumbnail || '',
  };
}

export function formatInr(value) {
  return formatPrice(value, 0, 2, formatPrice(0, 0, 0, '₹0'));
}

export function resolveWhatsAppNumber(storeSettings) {
  const configuredWa = storeSettings?.socialMedia?.whatsapp;
  if (configuredWa) {
    const digits = String(configuredWa).replace(/\D/g, '');
    if (digits.length >= 10) {
      return digits;
    }
  }
  const mobile = storeSettings?.businessDetails?.mobileNumber;
  if (mobile) {
    const digits = String(mobile).replace(/\D/g, '');
    if (digits.length >= 10) {
      return digits.startsWith('91') ? digits : `91${digits}`;
    }
  }
  return '';
}

/**
 * Extracts and normalizes an optional review image URL; returns '' when absent.
 */
export function getReviewImageUrl(rev) {
  const raw = rev?.image?.url || '';
  const trimmed = String(raw).trim();
  if (!trimmed || isVideoUrl(trimmed)) return '';
  if (/^(https?:\/\/|blob:|data:)/i.test(trimmed)) return trimmed;
  const backendBase = (import.meta.env.VITE_API_URL).replace(
    /\/api\/?$/,
    ''
  );
  return `${backendBase}${trimmed.startsWith('/') ? '' : '/'}${trimmed}`;
}
