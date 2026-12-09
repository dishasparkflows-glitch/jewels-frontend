import { getProductPrimaryImage } from './media';
import { formatPriceWithDecimals } from './currency';

export const COUPON_STORAGE_KEY = 'neirah_applied_coupon';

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

export function getRefId(item) {
  if (!item) return '';
  if (typeof item === 'string') return item.trim();
  return String(item.refId?._id || item.refId || item._id || item.id || '').trim();
}

export function formatCategoryLabel(cat) {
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

export function computeCartTotals(items) {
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

export function formatInrExact(value) {
  return formatPriceWithDecimals(value, formatPriceWithDecimals(0, '₹0.00'));
}

export function extractCartItemSpecs(item) {
  const refId = getRefId(item);
  const isSilver = item?.productType === 'silver' || Boolean(item?.isOrnate);
  const attrs = item?.selectedAttributes || {};

  const diamondType = isSilver
    ? ''
    : cleanAttr(attrs.diamondType) || cleanAttr(item?.diamondType);

  const rawSelectedMetal = cleanAttr(item?.selectedMetal);
  let metalPurity = cleanAttr(attrs.metalPurity) || (isSilver ? 'Silver' : '');
  let metalColor = isSilver ? '' : cleanAttr(attrs.metalColor) || '';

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

  const title = item?.basicInfo?.title || item?.title || item?.name || '';
  const slugOrCode = item?.basicInfo?.slug || item?.slug || item?.sku || refId;
  const productLink = slugOrCode ? `/product/${encodeURIComponent(slugOrCode)}` : '/shop';
  const image = item?.image || getProductPrimaryImage(item) || '';
  const categoryLabel = formatCategoryLabel(item?.category);

  return {
    refId,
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
    sku: item?.selectedVariantSku || item?.sku || '',
  };
}
