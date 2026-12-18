import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import {
  HiOutlineAdjustments,
  HiOutlineCheck,
  HiOutlineChevronDown,
  HiOutlineX
} from 'react-icons/hi';
import {
  categoriesAPI,
  filtersAPI,
  productsAPI
} from '../../../shared/api/services';
import {
  extractFilterBundle,
  resolveStorefrontFiltersForCategory
} from '../../../shared/utils/storefrontFilters';
import { useCurrency } from '../contexts/CurrencyContext';
import { useBootstrapData } from '../contexts/BootstrapContext';
import {
  formatCurrencyAmountFromInr,
  formatPriceTokenLabel
} from '../../../shared/utils/priceFilterCurrency';
import {
  formatInr,
  getProductDetailPath,
  getProductPrice,
  getProductTitle
} from '../../../shared/utils/media';
import Header from '../components/Header';
import Footer from '../components/Footer';
import SEO from '../../../shared/components/SEO';
import { buildShopSeoProps } from '../../../shared/utils/seo';
import WishlistHeartButton from '../components/WishlistHeartButton';
import ProductCardMedia from '../components/ProductCardMedia';
import ShopFilterSidebar from '../components/ShopFilterSidebar';
import ShopCatalogLoader, {
  ShopRefetchOverlay
} from '../../../shared/components/ShopCatalogLoader';
import ProfilePaginationBar from '../../../shared/components/ProfilePaginationBar';

const SHOP_LIMIT_OPTIONS = [
  { value: 20, label: '20' },
  { value: 30, label: '30' },
  { value: 50, label: '50' }
];
const VALID_SHOP_LIMITS = SHOP_LIMIT_OPTIONS.map((o) => o.value);

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest' },
  { value: 'price-low', label: 'Price: Low to High' },
  { value: 'price-high', label: 'Price: High to Low' }
];

const MULTI_FILTER_KEYS = [
  'birthMonth',
  'shopFor',
  'diamondType',
  'diamondShape',
  'shape',
  'diamondColor',
  'color',
  'diamondClarity',
  'clarity',
  'carat',
  'collection',
  'metal',
  'stockStatus',
  'gemstone',
  'gemstoneShape'
];

function slugify(val = '') {
  return String(val)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export default function Shop({ storeSettings }) {
  const { selectedCurrency } = useCurrency();
  const bootstrapData = useBootstrapData();
  const [params, setParams] = useSearchParams();
  const view = params.get('view') || '';

  const [categories, setCategories] = useState([]);
  const [navigationReady, setNavigationReady] = useState(false);
  const [filterBundle, setFilterBundle] = useState({
    filters: [],
    categoryCounts: null,
    isScopedResponse: false
  });
  const [loadingFilters, setLoadingFilters] = useState(false);

  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ totalDocs: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const sortRef = useRef(null);

  const categoryParam = params.get('category') || '';
  const menuItem = params.get('menuItem') || '';
  const promoBanner = params.get('promoBanner') || '';
  const featuredParam = params.get('featured') || '';
  const titleParam = params.get('title') || '';
  const search = params.get('search') || '';
  const minPrice = params.get('minPrice') || '';
  const maxPrice = params.get('maxPrice') || '';
  const selectedPriceRanges = params.get('priceRanges') || '';
  const shopFor = params.get('shopFor') || '';
  const selectedDiamondType = params.get('diamondType') || '';
  const selectedDiamondShape =
    params.get('diamondShape') || params.get('shape') || '';
  const selectedDiamondColor =
    params.get('diamondColor') || params.get('color') || '';
  const selectedClarity =
    params.get('clarity') || params.get('diamondClarity') || '';
  const selectedCarat = params.get('carat') || '';
  const selectedCollection = params.get('collection') || '';
  const selectedMetal = params.get('metal') || '';
  const selectedStockStatus = params.get('stockStatus') || '';
  const selectedGemstone =
    params.get('gemstone') || params.get('stone_names') || '';
  const selectedGemstoneShape =
    params.get('gemstoneShape') || params.get('stone_shapes') || '';
  const selectedBirthMonth = params.get('birthMonth') || '';
  const sort =
    params.get('sort') || (minPrice || maxPrice ? 'price-low' : 'newest');
  const page = Math.max(1, Number(params.get('page')) || 1);
  const rawLimit = Number(params.get('limit'));
  const limit = VALID_SHOP_LIMITS.includes(rawLimit) ? rawLimit : 20;

  const category = useMemo(
    () =>
      categories.find(
        (entry) =>
          String(entry._id) === categoryParam ||
          slugify(entry.slug || entry.name) === slugify(categoryParam)
      ) || null,
    [categories, categoryParam]
  );
  const categoryId =
    category?._id ||
    (/^[a-f0-9]{24}$/i.test(categoryParam) ? categoryParam : '');

  const menuItemLabel = useMemo(() => {
    if (!menuItem) return '';
    const trimmed = String(menuItem).trim();
    const targetSlug = slugify(trimmed);
    const searchSources = [
      ...(category ? [category] : []),
      ...categories,
      ...(Array.isArray(bootstrapData?.categories)
        ? bootstrapData.categories
        : [])
    ];

    for (const cat of searchSources) {
      const sections = Array.isArray(cat?.menuSections) ? cat.menuSections : [];
      for (const sec of sections) {
        const items = Array.isArray(sec?.menuItems) ? sec.menuItems : [];
        const matched = items.find(
          (sub) =>
            String(sub?._id || '') === trimmed ||
            slugify(sub?.slug || sub?.name || sub?.title || '') === targetSlug
        );
        if (matched) {
          return matched.name || matched.title || '';
        }
      }
    }

    return /^[a-f0-9]{24}$/i.test(trimmed) ? '' : trimmed.replace(/-/g, ' ');
  }, [menuItem, category, categories, bootstrapData]);

  // Close Sort dropdown on outside click
  useEffect(() => {
    const onDocClick = (e) => {
      if (sortRef.current && !sortRef.current.contains(e.target)) {
        setSortOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  // 1. Fetch navigation categories to resolve category IDs and menu item labels
  useEffect(() => {
    if (['custom', 'account', 'wishlist', 'cart'].includes(view))
      return undefined;
    let active = true;
    categoriesAPI
      .getNavigation()
      .then((res) => {
        if (!active) return;
        const list = res?.data?.data || res?.data || [];
        setCategories(Array.isArray(list) ? list : []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setNavigationReady(true);
      });
    return () => {
      active = false;
    };
  }, [view]);

  const scopedFilterCategoryId = menuItem ? categoryId : '';

  // 2. Fetch storefront filters once (all categories bundled & cached; scoped only for menuItem)
  useEffect(() => {
    if (
      !navigationReady ||
      ['custom', 'account', 'wishlist', 'cart'].includes(view)
    ) {
      return undefined;
    }
    let active = true;
    setLoadingFilters(true);
    const isScoped = Boolean(menuItem);
    const filterParams = isScoped
      ? {
          ...(scopedFilterCategoryId
            ? { category: scopedFilterCategoryId }
            : {}),
          menuItem
        }
      : {};

    filtersAPI
      .getStorefront(filterParams)
      .then((res) => {
        if (!active) return;
        setFilterBundle(extractFilterBundle(res, isScoped));
      })
      .catch(() => {
        if (active)
          setFilterBundle({
            filters: [],
            categoryCounts: null,
            isScopedResponse: false
          });
      })
      .finally(() => {
        if (active) setLoadingFilters(false);
      });

    return () => {
      active = false;
    };
  }, [navigationReady, scopedFilterCategoryId, menuItem, view]);

  const dynamicFilters = useMemo(
    () =>
      resolveStorefrontFiltersForCategory(
        filterBundle,
        categoryId,
        category?.slug || categoryParam
      ),
    [filterBundle, categoryId, category?.slug, categoryParam]
  );

  // Prune incompatible filter keys from URL params when category changes
  useEffect(() => {
    if (!categoryId || dynamicFilters.length === 0) return;
    const validKeys = new Set([
      'featured',
      'title',
      'category',
      'menuItem',
      'promoBanner',
      'search',
      'sort',
      'page',
      'limit',
      'minPrice',
      'maxPrice',
      'priceRanges',
      'birthMonth',
      ...dynamicFilters.map((f) => f.key)
    ]);
    const next = new URLSearchParams(params);
    let changed = false;
    for (const key of Array.from(next.keys())) {
      if (!validKeys.has(key)) {
        next.delete(key);
        changed = true;
      }
    }
    if (changed) setParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categoryId, dynamicFilters]);

  // 3. Fetch filtered & sorted products
  useEffect(() => {
    if (
      !navigationReady ||
      ['custom', 'account', 'wishlist', 'cart'].includes(view)
    ) {
      return undefined;
    }
    let active = true;
    setLoading(true);

    const query = {
      status: 'approved',
      forweb: true,
      page,
      limit,
      sort,
      includeGroups: true
    };
    if (featuredParam) query.featured = featuredParam;
    if (categoryId || categoryParam)
      query.category = categoryId || categoryParam;
    if (promoBanner) query.promoBanner = promoBanner;
    if (menuItem) query.menuItem = menuItem;
    if (shopFor) query.shopFor = shopFor;
    if (search) query.search = search;
    if (minPrice) query.minPrice = minPrice;
    if (maxPrice) query.maxPrice = maxPrice;
    if (selectedPriceRanges) query.priceRanges = selectedPriceRanges;
    if (selectedDiamondType) query.diamondType = selectedDiamondType;
    if (selectedDiamondShape) query.diamondShape = selectedDiamondShape;
    if (selectedDiamondColor) query.diamondColor = selectedDiamondColor;
    if (selectedClarity) query.clarity = selectedClarity;
    if (selectedCarat) query.carat = selectedCarat;
    if (selectedCollection) query.collection = selectedCollection;
    if (selectedMetal) query.metal = selectedMetal;
    if (selectedStockStatus) query.stockStatus = selectedStockStatus;
    if (selectedGemstone) query.gemstone = selectedGemstone;
    if (selectedGemstoneShape) query.gemstoneShape = selectedGemstoneShape;
    if (selectedBirthMonth) {
      query.birthMonth = selectedBirthMonth
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    }

    productsAPI
      .getAll(query)
      .then((res) => {
        if (!active) return;
        const list = res?.data?.data?.items || res?.data?.data || [];
        setProducts(Array.isArray(list) ? list : []);
        const pg = res?.data?.pagination || res?.data?.data?.pagination || {};
        setPagination({
          totalDocs: Number(
            pg.totalDocs ??
              pg.totalItems ??
              (Array.isArray(list) ? list.length : 0)
          ),
          totalPages: Math.max(1, Number(pg.totalPages ?? 1))
        });
      })
      .catch(() => {
        if (active) {
          setProducts([]);
          setPagination({ totalDocs: 0, totalPages: 1 });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [
    navigationReady,
    view,
    featuredParam,
    categoryId,
    categoryParam,
    promoBanner,
    menuItem,
    shopFor,
    search,
    minPrice,
    maxPrice,
    selectedPriceRanges,
    selectedDiamondType,
    selectedDiamondShape,
    selectedDiamondColor,
    selectedClarity,
    selectedCarat,
    selectedCollection,
    selectedMetal,
    selectedStockStatus,
    selectedGemstone,
    selectedGemstoneShape,
    selectedBirthMonth,
    sort,
    page,
    limit
  ]);

  if (view === 'custom') return <Navigate to="/custom-design" replace />;
  if (view === 'account') return <Navigate to="/profile" replace />;
  if (view === 'wishlist') return <Navigate to="/wishlist" replace />;
  if (view === 'cart') return <Navigate to="/cart" replace />;

  const updateFilters = (changes) => {
    const next = new URLSearchParams(params);
    next.delete('page');
    Object.entries(changes).forEach(([key, value]) => {
      if (value) next.set(key, value);
      else next.delete(key);
    });
    setParams(next);
  };

  const goToPage = (nextPage) => {
    if (nextPage < 1 || nextPage > pagination.totalPages) return;
    const next = new URLSearchParams(params);
    if (nextPage <= 1) next.delete('page');
    else next.set('page', String(nextPage));
    setParams(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLimitChange = (nextLimit) => {
    if (!VALID_SHOP_LIMITS.includes(nextLimit)) return;
    const next = new URLSearchParams(params);
    next.delete('page');
    next.set('limit', String(nextLimit));
    setParams(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const filtersActive = Boolean(
    featuredParam ||
    categoryParam ||
    promoBanner ||
    menuItem ||
    search ||
    minPrice ||
    maxPrice ||
    selectedPriceRanges ||
    shopFor ||
    selectedDiamondType ||
    selectedDiamondShape ||
    selectedDiamondColor ||
    selectedClarity ||
    selectedCarat ||
    selectedCollection ||
    selectedMetal ||
    selectedStockStatus ||
    selectedGemstone ||
    selectedGemstoneShape ||
    selectedBirthMonth
  );

  // Build active filter chips
  const activeChips = [];
  if (category?.name) {
    activeChips.push({
      label: category.name,
      onRemove: () =>
        updateFilters({
          category: '',
          menuItem: '',
          promoBanner: '',
          title: ''
        })
    });
  }
  if (menuItemLabel) {
    activeChips.push({
      label: menuItemLabel,
      onRemove: () => updateFilters({ menuItem: '', title: '' })
    });
  }
  if (search) {
    activeChips.push({
      label: `Search: ${search}`,
      onRemove: () => updateFilters({ search: '' })
    });
  }
  if (minPrice || maxPrice) {
    activeChips.push({
      label: `${formatCurrencyAmountFromInr(minPrice || 0, selectedCurrency)} – ${maxPrice ? formatCurrencyAmountFromInr(maxPrice, selectedCurrency) : 'Any'}`,
      onRemove: () =>
        updateFilters({
          minPrice: '',
          maxPrice: '',
          ...(params.get('sort') === 'price-low' ? { sort: 'newest' } : {})
        })
    });
  }
  if (selectedPriceRanges) {
    const rangeFilter = dynamicFilters.find(
      (f) => f.type === 'range' || f.key === 'price'
    );
    const rangeOpts = rangeFilter?.options || [];
    const tokens = selectedPriceRanges
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    tokens.forEach((token) => {
      const label = formatPriceTokenLabel(token, rangeOpts, selectedCurrency);
      activeChips.push({
        label,
        onRemove: () =>
          updateFilters({
            priceRanges: tokens.filter((t) => t !== token).join(',')
          })
      });
    });
  }

  MULTI_FILTER_KEYS.forEach((key) => {
    const raw = params.get(key) || '';
    if (!raw) return;
    const filterGroup = dynamicFilters.find((f) => f.key === key);
    const groupOptions = Array.isArray(filterGroup?.options)
      ? filterGroup.options
      : [];
    const extraOptions =
      key === 'gemstoneShape' && Array.isArray(bootstrapData?.gemstoneShapes)
        ? bootstrapData.gemstoneShapes
        : key === 'gemstone' && Array.isArray(bootstrapData?.gemstoneTypes)
          ? bootstrapData.gemstoneTypes
          : [];
    const allOptions = [...groupOptions, ...extraOptions];
    const parts = raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    parts.forEach((val) => {
      const lowerVal = val.toLowerCase();
      const matchedOpt = allOptions.find(
        (opt) =>
          String(opt._id || '').toLowerCase() === lowerVal ||
          String(opt.value || '').toLowerCase() === lowerVal ||
          String(opt.code || '').toLowerCase() === lowerVal ||
          String(opt.name || '').toLowerCase() === lowerVal
      );
      const displayVal = matchedOpt?.name || matchedOpt?.title || val;
      activeChips.push({
        label: key === 'birthMonth' ? `Birthstone: ${displayVal}` : displayVal,
        onRemove: () =>
          updateFilters({ [key]: parts.filter((p) => p !== val).join(',') })
      });
    });
  });

  const selectedSortLabel =
    SORT_OPTIONS.find((opt) => opt.value === sort)?.label || 'Newest';
  const totalCount = pagination.totalDocs || products.length;
  const pageTitle =
    titleParam ||
    (search
      ? `Search: "${search}"`
      : category?.name ||
        (categoryParam ? categoryParam.replace(/-/g, ' ') : 'All Jewellery'));
  const shopSeoProps = buildShopSeoProps({
    storeSettings,
    pageTitle,
    category,
    search
  });

  return (
    <div className="frontend-c flex min-h-screen flex-col">
      <SEO {...shopSeoProps} />
      <Header storeSettings={storeSettings} />

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-3 sm:px-6 lg:px-10 py-6 sm:py-8">
        {/* Top Catalog Header & Sort Toolbar */}
        <div className="mb-5 sm:mb-6 flex flex-wrap items-end justify-between gap-3 sm:gap-4 border-b border-[#eceaf6] pb-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-2 mt-0.5">
              <h1 className="fb-brand-font text-xl sm:text-2xl font-medium text-[#2c2c54] capitalize">
                {pageTitle}
              </h1>
              <span className="text-xs font-medium text-[#7c749d]">
                ({totalCount} {totalCount === 1 ? 'item' : 'items'})
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-2 sm:gap-2.5 w-full sm:w-auto sm:ml-auto">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#dcd8fa] bg-white px-3.5 py-2 text-xs font-semibold text-[#2c2c54] hover:bg-[#f4f2ff] lg:hidden cursor-pointer shrink-0"
            >
              <HiOutlineAdjustments className="h-4 w-4 text-[#2c2c54]" />
              <span>Filters</span>
              {activeChips.length > 0 && (
                <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#2c2c54] px-1 text-[10px] text-white">
                  {activeChips.length}
                </span>
              )}
            </button>

            <span className="hidden sm:inline-block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7c749d]">
              Sort By:
            </span>
            <div ref={sortRef} className="relative ml-auto sm:ml-0">
              <button
                type="button"
                onClick={() => setSortOpen((prev) => !prev)}
                aria-expanded={sortOpen}
                className="inline-flex h-9 min-w-[140px] sm:min-w-[190px] items-center justify-between gap-2 rounded-full border border-[#dcd8fa] bg-white px-3.5 sm:px-4 text-xs font-semibold text-[#2c2c54] shadow-2xs hover:border-[#2c2c54] transition cursor-pointer"
              >
                <span className="truncate">{selectedSortLabel}</span>
                <HiOutlineChevronDown
                  className={`h-3.5 w-3.5 text-[#2c2c54] transition-transform ${
                    sortOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {sortOpen && (
                <div className="absolute right-0 top-full mt-2 w-52 rounded-2xl border border-[#eceaf6] bg-white p-1.5 shadow-xl z-30">
                  {SORT_OPTIONS.map((opt) => {
                    const active = sort === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          updateFilters({ sort: opt.value });
                          setSortOpen(false);
                        }}
                        className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition cursor-pointer ${
                          active
                            ? 'bg-[#f4f2ff] font-semibold text-[#2c2c54]'
                            : 'text-[#433a6b] hover:bg-[#faf9ff]'
                        }`}
                      >
                        <span>{opt.label}</span>
                        {active && (
                          <HiOutlineCheck className="h-3.5 w-3.5 text-[#2c2c54]" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Main 2-Column Grid: Filter Sidebar + Product Catalogue */}
        <div className="grid items-start gap-6 lg:gap-8 lg:grid-cols-[260px_minmax(0,1fr)]">
          <aside className="hidden lg:block lg:sticky lg:top-24">
            <ShopFilterSidebar
              filters={dynamicFilters}
              loading={loadingFilters}
              params={params}
              onFilterChange={(key, value, isCategory) => {
                if (isCategory) {
                  updateFilters({
                    category: value,
                    menuItem: '',
                    promoBanner: ''
                  });
                } else {
                  updateFilters({ [key]: value });
                }
              }}
              onPriceChange={(min, max) => {
                if (min || max) {
                  updateFilters({
                    minPrice: min,
                    maxPrice: max,
                    sort: 'price-low'
                  });
                } else {
                  updateFilters({
                    minPrice: '',
                    maxPrice: '',
                    ...(params.get('sort') === 'price-low'
                      ? { sort: 'newest' }
                      : {})
                  });
                }
              }}
              onClearAll={() => setParams({})}
              filtersActive={filtersActive}
              currentCategoryParam={categoryParam}
            />
          </aside>

          {/* Mobile & Tablet Slide-Over Filter Drawer */}
          {mobileFiltersOpen && (
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Filter jewellery"
              className="fixed inset-0 z-50 flex lg:hidden bg-[#140e33]/45 backdrop-blur-xs"
              onClick={() => setMobileFiltersOpen(false)}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="flex h-full w-full max-w-[330px] flex-col bg-white shadow-2xl"
              >
                <div className="flex items-center justify-between border-b border-[#eceaf6] px-4 py-3.5">
                  <div className="flex items-center gap-2">
                    <HiOutlineAdjustments className="h-4 w-4 text-[#2c2c54]" />
                    <span className="text-sm font-semibold text-[#2c2c54]">
                      Filters
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileFiltersOpen(false)}
                    aria-label="Close filters"
                    className="rounded-full p-1.5 text-[#5a527a] hover:bg-[#f4f2ff] cursor-pointer"
                  >
                    <HiOutlineX className="h-5 w-5" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto px-4 py-3">
                  <ShopFilterSidebar
                    filters={dynamicFilters}
                    loading={loadingFilters}
                    params={params}
                    onFilterChange={(key, value, isCategory) => {
                      if (isCategory) {
                        updateFilters({
                          category: value,
                          menuItem: '',
                          promoBanner: ''
                        });
                      } else {
                        updateFilters({ [key]: value });
                      }
                    }}
                    onPriceChange={(min, max) => {
                      if (min || max) {
                        updateFilters({
                          minPrice: min,
                          maxPrice: max,
                          sort: 'price-low'
                        });
                      } else {
                        updateFilters({
                          minPrice: '',
                          maxPrice: '',
                          ...(params.get('sort') === 'price-low'
                            ? { sort: 'newest' }
                            : {})
                        });
                      }
                    }}
                    onClearAll={() => setParams({})}
                    filtersActive={filtersActive}
                    currentCategoryParam={categoryParam}
                  />
                </div>

                <div className="flex items-center gap-2 border-t border-[#eceaf6] p-3.5 bg-[#faf9ff]">
                  {filtersActive && (
                    <button
                      type="button"
                      onClick={() => {
                        setParams({});
                        setMobileFiltersOpen(false);
                      }}
                      className="rounded-full border border-[#dcd8fa] bg-white px-4 py-2 text-xs font-semibold text-[#2c2c54] cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setMobileFiltersOpen(false)}
                    className="flex-1 rounded-full bg-[#2c2c54] py-2.5 text-xs font-semibold uppercase tracking-wider text-white cursor-pointer"
                  >
                    Show {totalCount} {totalCount === 1 ? 'Result' : 'Results'}
                  </button>
                </div>
              </div>
            </div>
          )}

          <section aria-label="Jewellery catalog" className="min-w-0 space-y-5">
            {activeChips.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                {activeChips.map(({ label, onRemove }) => (
                  <button
                    key={label}
                    type="button"
                    onClick={onRemove}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#dcd7f3] bg-[#faf9ff] px-3 py-1 text-xs font-medium text-[#2c2c54] hover:border-[#2c2c54] transition cursor-pointer"
                  >
                    <span>{label}</span>
                    <HiOutlineX className="h-3.5 w-3.5 text-[#2c2c54]" />
                  </button>
                ))}
              </div>
            )}

            {loading && products.length === 0 ? (
              <ShopCatalogLoader
                count={8}
                accentColor="#2c2c54"
                surfaceColor="#f4f2fa"
                borderColor="#eceaf6"
              />
            ) : products.length === 0 ? (
              <div className="rounded-2xl border border-[#eceaf6] bg-[#faf9ff] py-16 text-center space-y-3 px-4">
                <p className="text-sm text-[#5a527a]">
                  No jewellery items found for this selection.
                </p>
                {filtersActive && (
                  <button
                    type="button"
                    onClick={() => setParams({})}
                    className="rounded-full bg-[#2c2c54] px-5 py-2 text-xs font-semibold text-white hover:bg-[#3a2e78] transition cursor-pointer"
                  >
                    Reset Filters
                  </button>
                )}
              </div>
            ) : (
              <div className="relative">
                {loading && <ShopRefetchOverlay accentColor="#2c2c54" />}
                <div
                  className={`grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5 transition-all duration-200 ${
                    loading
                      ? 'opacity-45 blur-[1px] pointer-events-none'
                      : 'opacity-100'
                  }`}
                >
                  {products.map((item) => {
                    const title = getProductTitle(item);
                    const price = getProductPrice(item);

                    return (
                      <Link
                        key={item._id}
                        to={getProductDetailPath(item)}
                        state={{ previewProduct: item }}
                        className="fb-shine-card group block overflow-hidden rounded-2xl border border-[#eceaf6] bg-white hover:border-[#2c2c54]/40 hover:-translate-y-1 hover:shadow-lg transition-all duration-300"
                      >
                        <div className="relative aspect-square bg-white overflow-hidden">
                          <WishlistHeartButton product={item} />
                          <ProductCardMedia item={item} title={title} />
                        </div>
                        <div className="p-3.5">
                          <h2 className="truncate text-xs sm:text-sm font-medium text-[#2c2c54]">
                            {title}
                          </h2>
                          {price !== undefined && (
                            <p className="mt-1 text-xs font-semibold text-[#2c2c54]">
                              {formatInr(price)}
                            </p>
                          )}
                        </div>
                      </Link>
                    );
                  })}
                </div>

                {pagination.totalDocs > 0 && (
                  <div className="pt-4">
                    <ProfilePaginationBar
                      currentPage={page}
                      totalPages={pagination.totalPages}
                      totalDocs={pagination.totalDocs}
                      limit={limit}
                      limitOptions={SHOP_LIMIT_OPTIONS}
                      itemLabel="products"
                      ariaLabel="Shop pagination"
                      loading={loading}
                      variant="navy"
                      onPageChange={goToPage}
                      onLimitChange={handleLimitChange}
                    />
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      </main>

      <Footer storeSettings={storeSettings} />
    </div>
  );
}
