/**
 * Resolves category-specific filter visibility, custom titles, and option counts
 * in memory from a single preloaded `/filters?includeAllCategories=true` bundle,
 * avoiding repeated `/filters` API calls when switching categories or filters.
 */
export function resolveStorefrontFiltersForCategory(bundle, categoryId = '', categorySlug = '') {
  const baseFilters = Array.isArray(bundle?.filters) ? bundle.filters : [];
  if (baseFilters.length === 0) return [];

  if (bundle?.isScopedResponse) {
    return baseFilters;
  }

  const rawId = String(categoryId || '').trim();
  const rawSlug = String(categorySlug || '').trim().toLowerCase();
  if (!rawId && !rawSlug) {
    return baseFilters;
  }

  const categoryCountsMap = bundle?.categoryCounts || null;
  let resolvedCatId = rawId;

  if (!resolvedCatId && rawSlug) {
    const catFilter = baseFilters.find(
      (f) => f.key === 'category' || f.filterId === 'jewellery-types'
    );
    const matchedOpt = (catFilter?.options || []).find(
      (opt) =>
        String(opt.slug || '').toLowerCase() === rawSlug ||
        String(opt.value || '').toLowerCase() === rawSlug ||
        String(opt.name || '').toLowerCase() === rawSlug
    );
    if (matchedOpt?._id) {
      resolvedCatId = String(matchedOpt._id);
    }
  }

  const scopedCounts = resolvedCatId && categoryCountsMap ? categoryCountsMap[resolvedCatId] : null;

  return baseFilters
    .reduce((acc, f) => {
      const isCategoryFilter = f.key === 'category' || f.filterId === 'jewellery-types';
      const isPriceFilter =
        f.filterId === 'price-range' || f.key === 'price' || f.type === 'range';

      const configs = Array.isArray(f.categoryConfigs) ? f.categoryConfigs : [];
      const config = configs.find(
        (c) =>
          (resolvedCatId && String(c.categoryId) === resolvedCatId) ||
          (rawSlug && c.categorySlug && String(c.categorySlug).toLowerCase() === rawSlug)
      );

      if (!isCategoryFilter && config && config.enabled === false) {
        return acc;
      }

      let title = f.title;
      if (config?.customTitle) {
        if (isPriceFilter && !/price|budget|range|cost/i.test(config.customTitle)) {
          title = f.title || 'Price Range';
        } else {
          title = config.customTitle;
        }
      }

      const filterId = f.filterId || f.id || f.key;
      const options =
        !isCategoryFilter && scopedCounts
          ? (f.options || []).map((opt, oIdx) => {
              const optKey = `${filterId}::${String(opt._id ?? opt.value ?? opt.name ?? oIdx)}`;
              const nextCount = scopedCounts[optKey];
              return nextCount !== undefined ? { ...opt, count: nextCount } : opt;
            })
          : f.options;

      acc.push({
        ...f,
        title,
        options,
      });
      return acc;
    }, [])
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

/**
 * Extracts normalized `{ filters, categoryCounts, isScopedResponse }` from an `/filters` API response.
 */
export function extractFilterBundle(res, isScopedResponse = false) {
  const data = res?.data?.data;
  const filters = Array.isArray(data) ? data : data?.filters || [];
  return {
    filters: Array.isArray(filters) ? filters : [],
    categoryCounts: !Array.isArray(data) && data?.categoryCounts ? data.categoryCounts : null,
    isScopedResponse,
  };
}
