const isObjectId = (val) => /^[a-f0-9]{24}$/i.test(String(val || '').trim());

const normP = (s) =>
  String(s || '')
    .toLowerCase()
    .replace(/kt\b/gi, 'k')
    .replace(/\s*gold/gi, '')
    .trim();

const extractRefId = (item) => {
  if (!item) return null;
  if (typeof item === 'object') {
    const id = item._id || item.id;
    return id ? String(id) : null;
  }
  return isObjectId(item) ? String(item) : null;
};

const extractRefName = (item) => {
  if (!item) return '';
  if (typeof item === 'object') return String(item.name || item.label || '').trim();
  return isObjectId(item) ? '' : String(item).trim();
};

/**
 * Resolves storefront label selections (metalPurity, metalColor, caratWeight, diamondQuality, etc.)
 * into exact backend ObjectId references for GET /products/:id/variant.
 */
export function buildVariantAttributeIdsPayload({
  product,
  selectedPurity = '',
  selectedColor = '',
  selectedCarat = '',
  selectedQuality = '',
  selectedSizeObj = null,
}) {
  if (!product) return {};

  const dyn = product.dynamicOptions || {};
  const variants = Array.isArray(product.variants) ? product.variants : [];
  const centerRows = Array.isArray(product.centerDiamondRows) ? product.centerDiamondRows : [];
  const colorStoneRows = Array.isArray(product.colorStoneRows) ? product.colorStoneRows : [];
  const sideDiamondRows = Array.isArray(product.sideDiamondRows) ? product.sideDiamondRows : [];

  // 1. Metal Purity ID
  let metalPurityId = null;
  if (selectedPurity) {
    const puritySources = [
      ...(Array.isArray(dyn.metalPurities) ? dyn.metalPurities : []),
      ...(Array.isArray(product.metalPurityIds) ? product.metalPurityIds : []),
    ];
    for (const src of puritySources) {
      const name = extractRefName(src);
      if (name && normP(name) === normP(selectedPurity)) {
        metalPurityId = extractRefId(src);
        if (metalPurityId) break;
      }
    }
    if (!metalPurityId) {
      const vMatch = variants.find(
        (v) => normP(v?.metalPurity || v?.purity || '') === normP(selectedPurity)
      );
      if (vMatch?.metalPurityId) metalPurityId = extractRefId(vMatch.metalPurityId);
    }
  }

  // 2. Metal Color ID
  let metalColorId = null;
  if (selectedColor) {
    const cTarget = String(selectedColor).toLowerCase().trim();
    const colorSources = [
      ...(Array.isArray(dyn.metalColors) ? dyn.metalColors : []),
      ...(Array.isArray(product.metalColors) ? product.metalColors : []),
      ...(Array.isArray(product.metalColorIds) ? product.metalColorIds : []),
      ...(Array.isArray(product.colorImages) ? product.colorImages.map((ci) => ci?.metalColorId) : []),
    ];
    for (const src of colorSources) {
      const name = extractRefName(src);
      if (name && name.toLowerCase() === cTarget) {
        metalColorId = extractRefId(src);
        if (metalColorId) break;
      }
    }
    if (!metalColorId) {
      const vMatch = variants.find((v) => {
        const name = extractRefName(v?.metalColor) || String(v?.color || '').trim();
        return name && name.toLowerCase() === cTarget;
      });
      if (vMatch?.metalColorId) metalColorId = extractRefId(vMatch.metalColorId);
    }
  }

  // 3. Diamond Color & Clarity IDs
  let diamondColorId = null;
  let diamondClarityId = null;
  if (selectedQuality) {
    const [rawCol = '', rawCla = ''] = String(selectedQuality)
      .split(/\s*·\s*/)
      .map((t) => t.trim());
    const colLower = rawCol.toLowerCase();
    const claLower = rawCla.toLowerCase();

    const combined = Array.isArray(dyn.combinedQualities) ? dyn.combinedQualities : [];
    for (const entry of combined) {
      const cName = extractRefName(entry?.diamondColor).toLowerCase();
      const clName = extractRefName(entry?.diamondClarity).toLowerCase();
      if ((!colLower || cName === colLower) && (!claLower || clName === claLower)) {
        diamondColorId = diamondColorId || extractRefId(entry?.diamondColor);
        diamondClarityId = diamondClarityId || extractRefId(entry?.diamondClarity);
      }
    }

    if (!diamondColorId && colLower) {
      const matchCol = (dyn.diamondColors || []).find(
        (c) => extractRefName(c).toLowerCase() === colLower
      );
      diamondColorId = extractRefId(matchCol);
    }
    if (!diamondClarityId && claLower) {
      const matchCla = (dyn.diamondClarities || []).find(
        (c) => extractRefName(c).toLowerCase() === claLower
      );
      diamondClarityId = extractRefId(matchCla);
    }

    for (const row of [...centerRows, ...sideDiamondRows, ...variants]) {
      const cName = extractRefName(row?.diamondColorId || row?.diamondColor).toLowerCase();
      const clName = extractRefName(row?.diamondClarityId || row?.diamondClarity).toLowerCase();
      if (!diamondColorId && colLower && cName === colLower) {
        diamondColorId = extractRefId(row?.diamondColorId || row?.diamondColor);
      }
      if (!diamondClarityId && claLower && clName === claLower) {
        diamondClarityId = extractRefId(row?.diamondClarityId || row?.diamondClarity);
      }
    }
  }

  // 4. Diamond Type & Shape IDs
  const diamondTypeId =
    extractRefId(dyn.diamondTypes?.[0]) ||
    extractRefId(colorStoneRows[0]?.diamondTypeId || colorStoneRows[0]?.diamondType) ||
    extractRefId(centerRows[0]?.diamondTypeId || centerRows[0]?.diamondType) ||
    extractRefId(sideDiamondRows[0]?.diamondTypeId || sideDiamondRows[0]?.diamondType) ||
    extractRefId(variants[0]?.diamondTypeId) ||
    null;

  const diamondShapeId =
    extractRefId(colorStoneRows[0]?.diamondShapeId || colorStoneRows[0]?.diamondShape) ||
    extractRefId(centerRows[0]?.diamondShapeId || centerRows[0]?.diamondShape) ||
    extractRefId(sideDiamondRows[0]?.diamondShapeId || sideDiamondRows[0]?.diamondShape) ||
    extractRefId(dyn.diamondShapes?.[0]) ||
    extractRefId(variants[0]?.diamondShapeId) ||
    null;

  // 5. Optional Size Range ID
  let sizeRange = null;
  if (selectedSizeObj && Array.isArray(dyn.sizeRanges) && dyn.sizeRanges.length > 0) {
    const sizeNum = parseFloat(String(selectedSizeObj.name || selectedSizeObj).replace(/[^0-9.]/g, ''));
    if (!Number.isNaN(sizeNum)) {
      const matchedRange = dyn.sizeRanges.find(
        (sr) => sizeNum >= Number(sr.sizeFrom) && sizeNum <= Number(sr.sizeTo)
      );
      if (matchedRange?._id) sizeRange = String(matchedRange._id);
    }
  }

  const payload = {};
  if (selectedCarat !== '' && selectedCarat !== null && selectedCarat !== undefined) {
    payload.caratWeight = String(selectedCarat);
  }
  if (diamondClarityId) payload.diamondClarity = diamondClarityId;
  if (diamondColorId) payload.diamondColor = diamondColorId;
  if (diamondShapeId) payload.diamondShape = diamondShapeId;
  if (diamondTypeId) payload.diamondType = diamondTypeId;
  if (metalColorId || selectedColor) payload.metalColor = metalColorId || selectedColor;
  if (metalPurityId || selectedPurity) payload.metalPurity = metalPurityId || selectedPurity;
  payload.sizeRange = sizeRange;

  return payload;
}
