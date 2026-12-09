import { formatPrice } from './currency';

const VIDEO_REGEX = /\.(mp4|webm|mov|m4v|ogg)(?:[?#]|$)/i;

export function isVideoUrl(url) {
  return typeof url === 'string' && VIDEO_REGEX.test(url.trim());
}

/**
 * Extracts all non-video image URLs from any product payload shape
 * (/products/storefront returns `images: string[]`, while /products/home may return `media.thumbnail`).
 */
export function getProductImages(item) {
  const urls = [];
  const push = (val) => {
    const url = typeof val === 'string' ? val.trim() : val?.url?.trim?.() || '';
    if (url && !isVideoUrl(url) && !urls.includes(url)) {
      urls.push(url);
    }
  };

  push(item?.media?.thumbnail);
  push(item?.thumbnail);
  push(item?.image);

  if (Array.isArray(item?.images)) {
    item.images.forEach(push);
  }
  if (Array.isArray(item?.media?.images)) {
    item.media.images.forEach(push);
  }
  if (Array.isArray(item?.variants)) {
    item.variants.forEach((v) => {
      push(v?.image);
      if (Array.isArray(v?.images)) v.images.forEach(push);
    });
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
      const cName = String(ci.metalColorId?.name || ci.colorName || ci.name || '').toLowerCase();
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

  if (list.length === 0 && Array.isArray(item?.variants)) {
    item.variants.forEach((v) => {
      if (Array.isArray(v?.images)) v.images.forEach(pushEntry);
    });
  }

  if (list.length === 0) {
    if (Array.isArray(item?.images)) item.images.forEach(pushEntry);
    if (Array.isArray(item?.media?.images)) item.media.images.forEach(pushEntry);
    pushEntry(item?.media?.thumbnail);
    pushEntry(item?.thumbnail);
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
    const refUrl = (
      item?.media?.thumbnail?.url ||
      item?.media?.thumbnail ||
      item?.thumbnail?.url ||
      item?.thumbnail ||
      item?.image?.url ||
      item?.image ||
      ''
    )
      .toString()
      .trim();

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
        preferredColor = refGroup.metalColorId || refGroup.colorName || refGroup.name || '';
      }
    }
    if (!preferredColor) {
      preferredColor = item?.defaultColor || '';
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
  return item?.basicInfo?.title || item?.title || item?.name || '';
}

export function getProductPrice(item) {
  return item?.pricing?.salePrice || item?.pricing?.mrp || item?.price;
}

export function getProductDetailPath(item) {
  const code =
    item?.basicInfo?.slug ||
    item?.basicInfo?.sku ||
    item?.slug ||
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
    refDoc?.sku ||
    item.sku ||
    item.slug ||
    refDoc?._id ||
    (typeof item.refId === 'string' ? item.refId : null) ||
    item.id;
  return target ? `/product/${encodeURIComponent(target)}` : null;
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
  const raw =
    rev?.image?.url ||
    rev?.image?.src ||
    (typeof rev?.image === 'string' ? rev.image : '') ||
    rev?.review?.image?.url ||
    (typeof rev?.review?.image === 'string' ? rev.review.image : '') ||
    '';
  const trimmed = String(raw).trim();
  if (!trimmed || isVideoUrl(trimmed)) return '';
  if (/^(https?:\/\/|blob:|data:)/i.test(trimmed)) return trimmed;
  const backendBase = (import.meta.env.VITE_API_URL).replace(
    /\/api\/?$/,
    ''
  );
  return `${backendBase}${trimmed.startsWith('/') ? '' : '/'}${trimmed}`;
}
