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

export const roundWeight = (val) => {
  const num = Number(val);
  if (!Number.isFinite(num) || num === 0) return 0;
  return Math.round((num + Number.EPSILON) * 1000) / 1000;
};

export const formatBreakdownWeight = (val, unit = 'g') => {
  if (!val || Number.isNaN(Number(val)) || Number(val) === 0) return '-';
  return `${Number(val).toLocaleString('en-IN', { maximumFractionDigits: 3 })} ${unit}`;
};

const collectSizingRules = (source) => {
  if (!source || typeof source !== 'object') return [];
  if (Array.isArray(source)) return source.flatMap(collectSizingRules);
  if (source.categoryIds || source.category) {
    return [
      ...collectSizingRules(source.categoryIds),
      ...collectSizingRules(source.category),
    ];
  }
  if (source.sizingConfig !== undefined) {
    if (Array.isArray(source.sizingConfig)) {
      return source.sizingConfig.filter((r) => r && typeof r === 'object');
    }
    if (source.sizingConfig && typeof source.sizingConfig === 'object') {
      return [source.sizingConfig];
    }
    return [];
  }
  if (source.isScalable !== undefined || source.baseSize !== undefined) {
    return [source];
  }
  return [];
};

const resolveTargetSizeType = (source, selectedSize = null, sizeList = []) => {
  if (selectedSize && typeof selectedSize === 'object' && selectedSize.sizeType) {
    return String(selectedSize.sizeType).trim();
  }

  const candidates = [
    ...(Array.isArray(sizeList) ? sizeList : []),
    ...(Array.isArray(source?.sizes) ? source.sizes : []),
    ...(Array.isArray(source?.sizeIds) ? source.sizeIds : []),
  ];

  if (selectedSize) {
    const targetKey = String(
      typeof selectedSize === 'object'
        ? selectedSize._id || selectedSize.id || selectedSize.name || ''
        : selectedSize
    );
    const matched = candidates.find(
      (s) => s && typeof s === 'object' && String(s._id || s.id || s.name || '') === targetKey
    );
    if (matched?.sizeType) return String(matched.sizeType).trim();
  }

  const firstTyped = candidates.find((s) => s && typeof s === 'object' && s.sizeType);
  return firstTyped?.sizeType ? String(firstTyped.sizeType).trim() : '';
};

export const extractSizingConfig = (category, selectedSize = null, sizeList = []) => {
  const rules = collectSizingRules(category);
  if (rules.length === 0) return null;

  const targetType = resolveTargetSizeType(category, selectedSize, sizeList).toLowerCase();
  if (targetType) {
    const matched = rules.find(
      (r) => String(r?.sizeType || '').trim().toLowerCase() === targetType
    );
    if (matched) return matched;
  }

  return rules.find((r) => Boolean(r?.isScalable)) || rules[0];
};

export const getCategorySizeLabel = (category, selectedSize = null, sizeList = []) => {
  const sizingConfig = extractSizingConfig(category, selectedSize, sizeList);
  return sizingConfig?.sizeLabel || 'Size';
};

/**
 * Extracts a numeric size from labels such as "7 In", "2.4 (57.00 mm)", or "2-8 (63.5 mm)".
 */
const parseSizeNumericValue = (rawSize) => {
  const str = String(rawSize || '').trim();
  if (!str) return NaN;
  const hyphenDecimalMatch = str.match(/^(\d)-(\d)(?!\d)/);
  if (hyphenDecimalMatch) {
    return parseFloat(`${hyphenDecimalMatch[1]}.${hyphenDecimalMatch[2]}`);
  }
  const match = str.match(/(\d+(?:\.\d+)?)/);
  return match ? parseFloat(match[1]) : parseFloat(str);
};

export const sortSizesNumerically = (sizes = []) => {
  if (!Array.isArray(sizes)) return [];
  return [...sizes].sort((a, b) => {
    const strA = typeof a === 'object' ? a?.name || '' : String(a || '');
    const strB = typeof b === 'object' ? b?.name || '' : String(b || '');
    const parsedA = parseSizeNumericValue(strA);
    const parsedB = parseSizeNumericValue(strB);
    const numA = Number.isFinite(parsedA) ? parsedA : 0;
    const numB = Number.isFinite(parsedB) ? parsedB : 0;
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

  const sizing = extractSizingConfig(category, selectedSize, sizeList);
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

  const sizeNum = parseSizeNumericValue(sizeNameStr);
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
  const adjMetalWeight = roundWeight(
    calculateSizeAdjustedMetalWeight({
      baseMetalWeight: rawMetalWeight,
      selectedSize,
      sizeList,
      category: product,
    })
  );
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

  const diamondCarat = roundWeight(
    isColorStone
      ? Number(v.sideDiamondWeight || matchedSideRow?.caratWeight || 0)
      : Number(
          Number(v.centerDiamondWeight || 0) + Number(v.sideDiamondWeight || 0) ||
            v.caratWeight ||
            selectedCarat ||
            matchedSideRow?.caratWeight ||
            0
        )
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

  const colorStoneWeight = roundWeight(
    Number(
      v.colorStoneWeight ||
        (isColorStone ? v.caratWeight || selectedCarat || matchedColorStoneRow?.caratWeight || 0 : 0)
    )
  );
  const colorStoneRate = Number(v.colorStoneRate || matchedColorStoneRow?.pricePerCarat || 0);
  const colorStoneShape = referenceName(
    matchedColorStoneRow?.diamondShapeId || matchedColorStoneRow?.diamondShape
  );

  const sideColorStoneWeight = roundWeight(
    Number(v.sideColorStoneWeight || product?.sideColorStoneRows?.[0]?.caratWeight || 0)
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
