/**
 * Shared storefront product sizing, price calculation, and breakdown utilities.
 */

export const referenceName = (val) => {
  if (!val) return '';
  if (typeof val === 'object') return val.name || val.title || '';
  const str = String(val).trim();
  return /^[a-f0-9]{24}$/i.test(str) ? '' : str;
};

export const normQuality = (s) =>
  String(s || '')
    .toLowerCase()
    .replace(/\s*·\s*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export const formatBreakdownCurrency = (val) => {
  if (val === undefined || val === null || val === '' || Number.isNaN(Number(val))) return null;
  const num = Number(val);
  if (num === 0) return null;
  return `₹${num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

export const formatBreakdownValue = (val) => formatBreakdownCurrency(val) || '-';

export const formatBreakdownRate = (val, unit = 'g') => {
  const formatted = formatBreakdownCurrency(val);
  return formatted ? `${formatted}/${unit}` : '-';
};

export const formatBreakdownWeight = (val, unit = 'g') => {
  if (!val || Number.isNaN(Number(val)) || Number(val) === 0) return '-';
  return `${Number(val).toLocaleString('en-IN', { maximumFractionDigits: 3 })} ${unit}`;
};

export const extractSizingConfig = (category) => {
  if (!category) return null;
  if (category.categoryIds || category.category) {
    return extractSizingConfig(category.categoryIds) || extractSizingConfig(category.category);
  }
  if (Array.isArray(category)) {
    const matched = category.find((item) => item && typeof item === 'object' && item.sizingConfig);
    return matched?.sizingConfig || null;
  }
  return typeof category === 'object' && category?.sizingConfig ? category.sizingConfig : null;
};

export const getCategorySizeLabel = (category) => {
  const sizingConfig = extractSizingConfig(category);
  return sizingConfig?.sizeLabel || 'Size';
};

export const sortSizesNumerically = (sizes = []) => {
  if (!Array.isArray(sizes)) return [];
  return [...sizes].sort((a, b) => {
    const strA = typeof a === 'object' ? a?.name || '' : String(a || '');
    const strB = typeof b === 'object' ? b?.name || '' : String(b || '');
    const numA = parseFloat(strA.match(/\d+(\.\d+)?/)?.[0] || 0);
    const numB = parseFloat(strB.match(/\d+(\.\d+)?/)?.[0] || 0);
    if (numA !== numB) return numA - numB;
    return strA.localeCompare(strB, undefined, { numeric: true });
  });
};

export const calculateSizeAdjustedMetalWeight = ({
  baseMetalWeight = 0,
  selectedSize = '',
  sizeList = [],
  category = null,
}) => {
  const baseWeightNum = Number(baseMetalWeight) || 0;
  if (baseWeightNum <= 0 || !selectedSize) return baseWeightNum;

  const sizing = extractSizingConfig(category);
  if (!sizing?.isScalable) return baseWeightNum;

  let sizeNameStr = '';
  if (typeof selectedSize === 'object' && selectedSize?.name) {
    sizeNameStr = selectedSize.name;
  } else if (Array.isArray(sizeList) && sizeList.length > 0) {
    const matched = sizeList.find(
      (s) => String(s?._id || s?.id || s?.name || s) === String(selectedSize)
    );
    sizeNameStr = matched ? matched.name || String(matched) : String(selectedSize);
  } else {
    sizeNameStr = String(selectedSize);
  }

  const match = String(sizeNameStr || '').match(/(\d+(?:\.\d+)?)/);
  const sizeNum = match ? parseFloat(match[1]) : parseFloat(sizeNameStr);
  const baseSize = Number(sizing.baseSize);
  const stepSize = Number(sizing.stepSize) || 1;
  const pctPerStep = Number(sizing.percentPerStep) || 0;
  if (!Number.isFinite(sizeNum) || !Number.isFinite(baseSize) || pctPerStep <= 0) {
    return baseWeightNum;
  }

  const stepsDiff = (sizeNum - baseSize) / stepSize;
  const factor = Math.max(0.4, 1 + (stepsDiff * pctPerStep) / 100);
  return Math.round(baseWeightNum * factor * 1000) / 1000;
};

/**
 * Computes itemized product price and tax breakup identically across frontends.
 */
export function computeProductPriceBreakup({
  product,
  selectedVariant = null,
  selectedSize = null,
  sizeList = [],
  selectedPurity = '',
  selectedQuality = '',
  selectedCarat = null,
  metalName = '',
  isColorStone = false,
  hasSideColorStone = false,
}) {
  const v = selectedVariant || {};
  const baseFinal =
    Number(v.price) || Number(product?.pricing?.salePrice) || Number(product?.pricing?.mrp) || 0;
  if (!baseFinal || baseFinal <= 0) return null;

  const gstPercentage = Number(product?.pricing?.gstPercentage ?? 3);
  const gstPct = gstPercentage / 100;
  const baseSubtotal = Math.round((baseFinal / (1 + gstPct)) * 100) / 100;
  const rawMetalWeight = Number(v.metalWeight || product?.specifications?.metalWeight || 0);
  const adjMetalWeight = calculateSizeAdjustedMetalWeight({
    baseMetalWeight: rawMetalWeight,
    selectedSize,
    sizeList,
    category: product,
  });
  const weightMult = rawMetalWeight > 0 ? adjMetalWeight / rawMetalWeight : 1;

  const baseLabour = Number(v.labourCharge || product?.pricing?.baseLabourCharge || 0);
  const labourCharge = Math.round(baseLabour * weightMult * 100) / 100;
  const certificateCharge = Number(product?.pricing?.certificateCharge || 0);

  const sideRows = Array.isArray(product?.sideDiamondRows) ? product.sideDiamondRows : [];
  const vColId = String(v.diamondColorId?._id || v.diamondColorId || '');
  const vClaId = String(v.diamondClarityId?._id || v.diamondClarityId || '');
  const vQ =
    selectedQuality ||
    [referenceName(v.diamondColor || v.diamondColorId), referenceName(v.diamondClarity || v.diamondClarityId)]
      .filter(Boolean)
      .join(' · ');

  const matchedSideRow =
    sideRows.find((r) => {
      const colId = String(r?.diamondColorId?._id || r?.diamondColorId || '');
      const claId = String(r?.diamondClarityId?._id || r?.diamondClarityId || '');
      if (vColId && vClaId && colId === vColId && claId === vClaId) return true;
      const col = referenceName(r?.diamondColor || r?.diamondColorId) || '';
      const cla = referenceName(r?.diamondClarity || r?.diamondClarityId) || '';
      const rowQ = [col, cla].filter(Boolean).join(' · ');
      return Boolean(vQ && rowQ && normQuality(rowQ) === normQuality(vQ));
    }) ||
    sideRows[0] ||
    null;

  const csRows = Array.isArray(product?.colorStoneRows) ? product.colorStoneRows : [];
  const matchedColorStoneRow =
    csRows.find(
      (r) => Number(r?.caratWeight || 0) === Number(selectedCarat || v.colorStoneWeight || 0)
    ) ||
    csRows[0] ||
    null;

  const hasSplitDiamondCosts =
    v.centerDiamondCost !== undefined || v.sideDiamondCost !== undefined;
  let diamondCost = isColorStone
    ? Number(v.sideDiamondCost || 0)
    : Number(
        (hasSplitDiamondCosts
          ? Number(v.centerDiamondCost || 0) + Number(v.sideDiamondCost || 0)
          : v.diamondCost) ||
          v.sideDiamondCost ||
          v.centerDiamondCost ||
          0
      );

  const diamondCarat = isColorStone
    ? Number(v.sideDiamondWeight || matchedSideRow?.caratWeight || 0)
    : Number(
        Number(v.centerDiamondWeight || 0) + Number(v.sideDiamondWeight || 0) ||
          v.caratWeight ||
          selectedCarat ||
          matchedSideRow?.caratWeight ||
          0
      );

  if (!isColorStone && !diamondCost && matchedSideRow) {
    const rate = Number(matchedSideRow.priceINR || 0);
    const wt = Number(matchedSideRow.caratWeight || diamondCarat || 0);
    if (rate > 0 && wt > 0) {
      diamondCost = Math.round(rate * wt * 100) / 100;
    }
  }

  const colorStoneCost = Number(v.colorStoneCost || 0);
  const sideColorStoneCost = Number(v.sideColorStoneCost || 0);
  const totalStoneCost = isColorStone
    ? diamondCost + colorStoneCost + sideColorStoneCost
    : diamondCost + sideColorStoneCost;

  const metalRate = Number(v.metalRate || product?.pricing?.metalRate || 0);
  const baseMetalCost = Math.max(0, baseSubtotal - (totalStoneCost + baseLabour + certificateCharge));
  const effectiveRate =
    metalRate > 0 ? metalRate : rawMetalWeight > 0 ? baseMetalCost / rawMetalWeight : 0;
  const metalCost =
    adjMetalWeight !== rawMetalWeight && effectiveRate > 0
      ? Math.round(adjMetalWeight * effectiveRate * 100) / 100
      : Math.round((Number(v.metalCost || product?.ornate?.goldAmt) || baseMetalCost) * 100) / 100;

  const subtotal = Math.round((metalCost + totalStoneCost + labourCharge + certificateCharge) * 100) / 100;
  const gstAmount = Math.round(subtotal * gstPct * 100) / 100;
  const finalPrice = Math.round((subtotal + gstAmount) * 100) / 100;

  const colorStoneWeight = Number(
    v.colorStoneWeight ||
      (isColorStone ? v.caratWeight || selectedCarat || matchedColorStoneRow?.caratWeight || 0 : 0)
  );
  const colorStoneRate = Number(v.colorStoneRate || matchedColorStoneRow?.pricePerCarat || 0);
  const colorStoneShape = referenceName(
    matchedColorStoneRow?.diamondShapeId || matchedColorStoneRow?.diamondShape
  );

  const sideColorStoneWeight = Number(
    v.sideColorStoneWeight || product?.sideColorStoneRows?.[0]?.caratWeight || 0
  );
  const sideColorStoneRate = Number(
    v.sideColorStoneRate || product?.sideColorStoneRows?.[0]?.pricePerCarat || 0
  );
  const sideDiamondPieces = Number(matchedSideRow?.pieces || 0);
  const sideDiamondShape = referenceName(
    matchedSideRow?.diamondShapeId || matchedSideRow?.diamondShape
  );
  const sideDiamondQuality = [
    referenceName(matchedSideRow?.diamondColor || matchedSideRow?.diamondColorId),
    referenceName(matchedSideRow?.diamondClarity || matchedSideRow?.diamondClarityId),
  ]
    .filter(Boolean)
    .join(' · ');

  const rawDiamondQ = (isColorStone ? sideDiamondQuality : selectedQuality || vQ)
    .replace(/\s*·\s*/g, ' / ')
    .trim();
  const diamondLabel = rawDiamondQ
    ? `Diamond (${rawDiamondQ})`
    : isColorStone
    ? 'Side Diamond'
    : 'Diamond';

  return {
    metalName: metalName || selectedPurity || '',
    metalWeight: adjMetalWeight,
    metalRate: effectiveRate,
    metalCost,
    diamondLabel,
    diamondCarat,
    diamondCost,
    hasDiamond: Boolean(diamondCost > 0 || diamondCarat > 0),
    sideDiamondPieces,
    sideDiamondShape,
    sideDiamondQuality,
    hasColorStone: Boolean(isColorStone || colorStoneCost > 0 || colorStoneWeight > 0),
    colorStoneWeight,
    colorStoneRate,
    colorStoneShape,
    colorStoneCost,
    hasSideColorStone: Boolean(
      hasSideColorStone || sideColorStoneCost > 0 || sideColorStoneWeight > 0
    ),
    sideColorStoneWeight,
    sideColorStoneRate,
    sideColorStoneCost,
    labourCharge,
    certificateCharge,
    subtotal,
    gstPercentage,
    gstAmount,
    finalPrice: finalPrice > 0 ? finalPrice : baseFinal,
  };
}
