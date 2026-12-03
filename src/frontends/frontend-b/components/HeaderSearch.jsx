import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import PropTypes from 'prop-types';
import {
  HiOutlineArrowRight,
  HiOutlineChevronRight,
  HiOutlineSearch,
  HiOutlineSparkles,
  HiOutlineX,
} from 'react-icons/hi';
import { productsAPI } from '../../../shared/api/services';
import {
  formatInr,
  getProductDetailPath,
  getProductPrimaryImage,
  getProductPrice,
  getProductTitle,
} from '../utils/media';

const CURATED_SEARCH_TERMS = [
  'Solitaire Ring',
  'Diamond Studs',
  'Halo Pendant',
  'Tennis Bracelet',
  'Eternity Band',
  'Drop Earrings',
];

let cachedCuratedProducts = null;

function SearchMiniCard({ item, onSelect }) {
  const title = getProductTitle(item);
  const img = getProductPrimaryImage(item);
  const price = getProductPrice(item);
  const metaParts = [
    item?.specifications?.metalPurity || item?.metalPurity,
    item?.categoryId?.name || item?.category?.name,
  ].filter(Boolean);

  return (
    <Link
      to={getProductDetailPath(item)}
      state={{ previewProduct: item }}
      onClick={onSelect}
      className="group flex flex-col text-left rounded-2xl border border-[#eceaf6] bg-white p-2.5 hover:border-[#6f57d2]/45 hover:shadow-md transition-all duration-200"
    >
      <div className="aspect-square w-full overflow-hidden rounded-xl border border-[#f2effa] bg-[#fdfcff] p-2">
        {img ? (
          <img
            src={img}
            alt={title}
            loading="lazy"
            className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-xs text-[#8b84a8]">
            No Image
          </div>
        )}
      </div>

      <div className="pt-2.5 px-0.5 flex-1 flex flex-col justify-between gap-1.5">
        <div className="space-y-1">
          {metaParts.length > 0 && (
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7a68d8] truncate">
              {metaParts.slice(0, 2).join(' · ')}
            </p>
          )}
          <p className="line-clamp-2 text-xs font-medium leading-snug text-[#241b52] group-hover:text-[#6f57d2] transition-colors">
            {title}
          </p>
        </div>
        {price !== undefined && (
          <p className="text-xs font-semibold text-[#241b52]">
            {formatInr(price)}
          </p>
        )}
      </div>
    </Link>
  );
}

SearchMiniCard.propTypes = {
  item: PropTypes.object.isRequired,
  onSelect: PropTypes.func.isRequired,
};

/**
 * Full-width luxury boutique desktop search trigger + architectural command drawer.
 */
export default function HeaderSearch({
  searchQuery,
  onSearchQueryChange,
  searchResults = [],
  searchTotal = 0,
  searchLoading = false,
  allNavItems = [],
  searchCategoryPills = [],
  onSubmit,
}) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [curatedProducts, setCuratedProducts] = useState(() => cachedCuratedProducts || []);
  const overlayInputRef = useRef(null);

  // Focus input when drawer opens + close on Escape + toggle with Cmd/Ctrl+K
  useEffect(() => {
    if (searchOpen) {
      const raf = window.requestAnimationFrame(() => {
        overlayInputRef.current?.focus();
      });
      return () => window.cancelAnimationFrame(raf);
    }
    return undefined;
  }, [searchOpen]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      } else if (e.key === 'Escape' && searchOpen) {
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [searchOpen]);

  // Lazy-fetch curated pieces once when search drawer first opens
  useEffect(() => {
    if (!searchOpen || cachedCuratedProducts !== null) return undefined;
    let active = true;
    productsAPI
      .getAll({ limit: 8 })
      .then((res) => {
        if (!active) return;
        const items = res?.data?.data?.items || res?.data?.data || [];
        const list = Array.isArray(items) ? items.slice(0, 8) : [];
        cachedCuratedProducts = list;
        setCuratedProducts(list);
      })
      .catch(() => {
        if (active) {
          cachedCuratedProducts = [];
          setCuratedProducts([]);
        }
      });
    return () => {
      active = false;
    };
  }, [searchOpen]);

  // Balanced round-robin collection styles across all top-level nav categories
  const quickStyleLinks = useMemo(() => {
    const seen = new Set();
    const perCategory = allNavItems.map((navItem) => {
      const items = [];
      (navItem.menuSections || []).forEach((sec) => {
        (sec.menuItems || []).forEach((sub) => {
          const name = String(sub?.name || '').trim();
          const key = name.toLowerCase();
          if (!name || seen.has(key)) return;
          seen.add(key);
          items.push({
            id: String(sub._id || sub.slug || key),
            label: name,
            to: `${navItem.to}&menuItem=${encodeURIComponent(sub._id || sub.slug || name)}`,
          });
        });
      });
      return items;
    });

    const balanced = [];
    let layer = 0;
    while (balanced.length < 8) {
      let added = false;
      for (let i = 0; i < perCategory.length && balanced.length < 8; i += 1) {
        if (perCategory[i][layer]) {
          balanced.push(perCategory[i][layer]);
          added = true;
        }
      }
      if (!added) break;
      layer += 1;
    }
    return balanced;
  }, [allNavItems]);

  const trimmedQuery = searchQuery.trim();
  const hasActiveQuery = trimmedQuery.length >= 2;

  const matchingCategories = useMemo(() => {
    if (!hasActiveQuery) return [];
    const qLower = trimmedQuery.toLowerCase();
    return searchCategoryPills
      .filter((cat) => cat.label.toLowerCase().includes(qLower))
      .slice(0, 6);
  }, [hasActiveQuery, trimmedQuery, searchCategoryPills]);

  const totalCount = searchTotal || searchResults.length;
  const displayedProducts = (hasActiveQuery ? searchResults : curatedProducts).slice(0, 4);

  const handleFormSubmit = (e) => {
    setSearchOpen(false);
    onSubmit(e);
  };

  return (
    <div className="relative hidden md:block">
      {/* Compact Header Trigger Pill */}
      <div
        className={`flex items-center justify-between gap-2 h-9 w-48 lg:w-60 xl:w-[270px] rounded-full bg-white/95 px-3.5 border shadow-2xs transition-all ${
          searchOpen
            ? 'border-[#6f57d2] bg-white ring-2 ring-[#6f57d2]/15'
            : 'border-[#dcd8fa] hover:border-[#b7adeb]'
        }`}
      >
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          aria-label="Search fine jewellery"
          className="flex flex-1 items-center gap-2 min-w-0 text-left cursor-text focus:outline-none"
        >
          <HiOutlineSearch className="h-4 w-4 shrink-0 text-[#5a527a]" />
          <span
            className={`truncate text-xs ${
              trimmedQuery ? 'font-medium text-[#241b52]' : 'text-[#8d86aa]'
            }`}
          >
            {trimmedQuery || 'Search rings, diamonds...'}
          </span>
        </button>
        {trimmedQuery ? (
          <button
            type="button"
            aria-label="Clear search query"
            onClick={() => onSearchQueryChange('')}
            className="rounded-full p-0.5 text-[#8d86aa] hover:bg-[#f4f2ff] hover:text-[#241b52] transition cursor-pointer shrink-0"
          >
            <HiOutlineX className="h-3.5 w-3.5" />
          </button>
        ) : (
          <kbd className="hidden xl:inline-flex items-center rounded border border-[#e7e4f5] bg-[#faf9ff] px-1.5 py-0.5 text-[9px] font-semibold tracking-wider text-[#7e75a3] shrink-0 pointer-events-none">
            Ctrl K
          </kbd>
        )}
      </div>

      {/* Full-Width Boutique Search Panel Portal */}
      {searchOpen &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Search Fine Jewellery"
            className="fixed inset-0 z-[120] bg-[#161033]/40 backdrop-blur-[2px] animate-fadeIn"
            onClick={() => setSearchOpen(false)}
          >
            <div
              className="w-full bg-white border-b border-[#e6e1f4] shadow-[0_24px_60px_-12px_rgba(26,19,61,0.22)]"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Top Command Input Bar */}
              <div className="border-b border-[#f0edf9] bg-[#fcfbfe]">
                <div className="mx-auto flex max-w-[1320px] items-center gap-4 px-5 sm:px-8 py-4">
                  <span className="hidden lg:inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#6f57d2] shrink-0">
                    <HiOutlineSparkles className="h-4 w-4" />
                    <span>Concierge Search</span>
                  </span>

                  <form
                    onSubmit={handleFormSubmit}
                    className="flex-1 max-w-2xl mx-auto flex items-center h-11 rounded-full border border-[#d4cdf5] bg-white px-4 shadow-2xs focus-within:border-[#6f57d2] focus-within:ring-2 focus-within:ring-[#6f57d2]/15 transition-all"
                  >
                    <HiOutlineSearch className="h-5 w-5 shrink-0 text-[#6f57d2]" />
                    <input
                      ref={overlayInputRef}
                      type="text"
                      value={searchQuery}
                      onChange={(e) => onSearchQueryChange(e.target.value)}
                      placeholder="Search by solitaire, metal purity, ring size, or style..."
                      className="w-full bg-transparent px-3 text-sm text-[#241b52] placeholder:text-[#8d86aa] focus:outline-none"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => {
                          onSearchQueryChange('');
                          overlayInputRef.current?.focus();
                        }}
                        className="rounded-full p-1 text-[#8d86aa] hover:bg-[#f4f2ff] hover:text-[#241b52] transition cursor-pointer shrink-0 mr-1"
                        aria-label="Clear search text"
                      >
                        <HiOutlineX className="h-4 w-4" />
                      </button>
                    )}
                    <button
                      type="submit"
                      className="rounded-full bg-[#241b52] px-4 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-white hover:bg-[#3a2e78] transition cursor-pointer shrink-0"
                    >
                      Search
                    </button>
                  </form>

                  <button
                    type="button"
                    onClick={() => setSearchOpen(false)}
                    aria-label="Close search panel"
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#e3dff7] bg-white px-3 py-1.5 text-xs font-medium text-[#5a527a] hover:border-[#6f57d2] hover:text-[#241b52] transition cursor-pointer shrink-0"
                  >
                    <HiOutlineX className="h-4 w-4" />
                    <span className="hidden sm:inline">Close</span>
                  </button>
                </div>
              </div>

              {/* Discovery / Results Body */}
              <div className="mx-auto max-w-[1320px] px-5 sm:px-8 py-6 max-h-[calc(100vh-120px)] overflow-y-auto">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
                  {/* Left Sidebar: Popular Styles OR Matching Categories */}
                  <div className="lg:col-span-3 lg:border-r lg:border-[#f0edf9] lg:pr-6 space-y-5">
                    {hasActiveQuery ? (
                      <>
                        <div className="space-y-2.5">
                          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6f57d2]">
                            Matching Collections
                          </p>
                          {matchingCategories.length > 0 ? (
                            <div className="space-y-1">
                              {matchingCategories.map((cat) => (
                                <Link
                                  key={cat.id}
                                  to={cat.to}
                                  onClick={() => {
                                    setSearchOpen(false);
                                    onSearchQueryChange('');
                                  }}
                                  className="flex items-center justify-between rounded-xl px-3 py-2 text-xs font-medium text-[#241b52] hover:bg-[#f6f4ff] hover:text-[#6f57d2] transition"
                                >
                                  <span className="truncate">{cat.label}</span>
                                  <HiOutlineChevronRight className="h-3.5 w-3.5 shrink-0 opacity-60" />
                                </Link>
                              ))}
                            </div>
                          ) : (
                            <p className="text-xs text-[#6e6592]">
                              Showing jewellery pieces matching &ldquo;{trimmedQuery}&rdquo;.
                            </p>
                          )}
                        </div>

                        <Link
                          to={`/shop?search=${encodeURIComponent(trimmedQuery)}`}
                          onClick={() => setSearchOpen(false)}
                          className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#241b52] bg-[#faf9ff] px-4 py-2 text-xs font-semibold text-[#241b52] hover:bg-[#241b52] hover:text-white transition"
                        >
                          <span>View All {totalCount} Results</span>
                          <HiOutlineArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </>
                    ) : (
                      <>
                        {quickStyleLinks.length > 0 && (
                          <div className="space-y-2.5">
                            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6f57d2]">
                              Popular Styles
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              {quickStyleLinks.map((style) => (
                                <Link
                                  key={style.id}
                                  to={style.to}
                                  onClick={() => {
                                    setSearchOpen(false);
                                    onSearchQueryChange('');
                                  }}
                                  className="rounded-full border border-[#e7e4f5] bg-white px-3 py-1.5 text-xs font-medium text-[#241b52] hover:border-[#6f57d2] hover:bg-[#faf9ff] hover:text-[#6f57d2] transition"
                                >
                                  {style.label}
                                </Link>
                              ))}
                            </div>
                          </div>
                        )}

                        <div className="space-y-2.5">
                          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6f57d2]">
                            Trending Searches
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {CURATED_SEARCH_TERMS.map((term) => (
                              <button
                                key={term}
                                type="button"
                                onClick={() => {
                                  onSearchQueryChange(term);
                                  overlayInputRef.current?.focus();
                                }}
                                className="inline-flex items-center gap-1 rounded-full border border-[#eceaf6] bg-[#faf9ff] px-3 py-1 text-[11px] font-medium text-[#5a527a] hover:border-[#6f57d2] hover:text-[#6f57d2] transition cursor-pointer"
                              >
                                <HiOutlineSearch className="h-3 w-3 opacity-60" />
                                <span>{term}</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      </>
                    )}
                  </div>

                  {/* Right Product Grid Showcase */}
                  <div className="lg:col-span-9 space-y-3.5">
                    <div className="flex items-center justify-between">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6f57d2]">
                        {hasActiveQuery
                          ? `Matching Creations (${totalCount})`
                          : 'Curated Pieces'}
                      </p>
                      <Link
                        to={hasActiveQuery ? `/shop?search=${encodeURIComponent(trimmedQuery)}` : '/shop'}
                        onClick={() => setSearchOpen(false)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#241b52] hover:text-[#6f57d2] transition"
                      >
                        <span>{hasActiveQuery ? 'View All Results' : 'Browse Full Collection'}</span>
                        <HiOutlineArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>

                    {searchLoading && hasActiveQuery ? (
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {Array.from({ length: 4 }).map((_, idx) => (
                          <div key={idx} className="rounded-2xl border border-[#f0edf9] p-2.5 space-y-2.5">
                            <div className="aspect-square rounded-xl bg-[#f5f3fc] animate-pulse" />
                            <div className="h-3 w-4/5 rounded bg-[#f5f3fc] animate-pulse" />
                            <div className="h-3 w-2/5 rounded bg-[#f5f3fc] animate-pulse" />
                          </div>
                        ))}
                      </div>
                    ) : displayedProducts.length > 0 ? (
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {displayedProducts.map((item) => (
                          <SearchMiniCard
                            key={item._id}
                            item={item}
                            onSelect={() => setSearchOpen(false)}
                          />
                        ))}
                      </div>
                    ) : hasActiveQuery ? (
                      <div className="rounded-2xl border border-[#eceaf6] bg-[#fcfbfe] py-10 px-4 text-center space-y-2">
                        <p className="text-sm text-[#5a527a]">
                          No jewellery matched &ldquo;
                          <span className="font-semibold text-[#241b52]">{trimmedQuery}</span>
                          &rdquo;.
                        </p>
                        <Link
                          to="/shop"
                          onClick={() => setSearchOpen(false)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6f57d2] hover:text-[#241b52] hover:underline"
                        >
                          <span>Explore Full Collection</span>
                          <HiOutlineArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}

HeaderSearch.propTypes = {
  searchQuery: PropTypes.string.isRequired,
  onSearchQueryChange: PropTypes.func.isRequired,
  searchResults: PropTypes.array,
  searchTotal: PropTypes.number,
  searchLoading: PropTypes.bool,
  allNavItems: PropTypes.array,
  searchCategoryPills: PropTypes.array,
  onSubmit: PropTypes.func.isRequired,
};
