import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { HiOutlineClock, HiOutlineSearch, HiOutlineX } from 'react-icons/hi';
import { productsAPI } from '../../../shared/api/services';
import {
  formatInr,
  getProductDetailPath,
  getProductPrimaryImage,
  getProductPrice,
  getProductTitle,
} from '../utils/media';

const RECENT_SEARCH_KEY = 'fb_recent_searches';
const CURATED_FALLBACK_TERMS = [
  'Solitaire Ring',
  'Diamond Studs',
  'Halo Pendant',
  'Tennis Bracelet',
  'Eternity Band',
  'Drop Earrings',
];

let cachedCuratedProducts = null;

const readRecentSearches = () => {
  try {
    const raw = localStorage.getItem(RECENT_SEARCH_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.slice(0, 4) : [];
  } catch {
    return [];
  }
};

const writeRecentSearches = (list) => {
  try {
    localStorage.setItem(RECENT_SEARCH_KEY, JSON.stringify(list.slice(0, 4)));
  } catch {
    // ignore storage errors
  }
};

function SearchMiniCard({ item, onSelect }) {
  const title = getProductTitle(item);
  const img = getProductPrimaryImage(item);
  const price = getProductPrice(item);

  return (
    <Link
      to={getProductDetailPath(item)}
      state={{ previewProduct: item }}
      onClick={onSelect}
      className="group flex flex-col text-left rounded-xl p-1.5 hover:bg-[#faf9ff] transition"
    >
      <div className="aspect-square w-full overflow-hidden rounded-xl border border-[#eceaf6] bg-[#faf9ff]">
        {img ? (
          <img
            src={img}
            alt={title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-xs text-[#8b84a8]">
            No Image
          </div>
        )}
      </div>
      <p className="mt-2 truncate text-xs font-medium text-[#241b52] group-hover:text-[#6f57d2] transition-colors">
        {title}
      </p>
      {price !== undefined && (
        <p className="mt-0.5 text-xs font-semibold text-[#6f57d2]">
          {formatInr(price)}
        </p>
      )}
    </Link>
  );
}

/**
 * Refined desktop header search bar with instant product previews, curated styles, and recent searches.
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
  const [recentSearches, setRecentSearches] = useState(() => readRecentSearches());
  const containerRef = useRef(null);
  const inputRef = useRef(null);

  const saveRecentSearch = (term) => {
    const clean = String(term || '').trim();
    if (clean.length < 2) return;
    const next = [clean, ...recentSearches.filter((t) => t.toLowerCase() !== clean.toLowerCase())].slice(0, 4);
    setRecentSearches(next);
    writeRecentSearches(next);
  };

  const clearRecentSearches = () => {
    setRecentSearches([]);
    writeRecentSearches([]);
  };

  // Close on outside click or page scroll outside the search popup
  useEffect(() => {
    const onDocPointerDown = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setSearchOpen(false);
      }
    };
    const onScrollOutside = (e) => {
      if (!searchOpen) return;
      const target = e.target;
      const isInsideSearch =
        target instanceof Node && containerRef.current?.contains(target);
      if (!isInsideSearch) {
        setSearchOpen(false);
        inputRef.current?.blur();
      }
    };
    document.addEventListener('mousedown', onDocPointerDown);
    window.addEventListener('scroll', onScrollOutside, { capture: true, passive: true });
    return () => {
      document.removeEventListener('mousedown', onDocPointerDown);
      window.removeEventListener('scroll', onScrollOutside, { capture: true });
    };
  }, [searchOpen]);

  // Support Cmd+K / Ctrl+K shortcut to open search
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        setSearchOpen(true);
      } else if (e.key === 'Escape' && searchOpen) {
        setSearchOpen(false);
        inputRef.current?.blur();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [searchOpen]);

  // Lazy-fetch curated pieces once when dropdown first opens
  useEffect(() => {
    if (!searchOpen || cachedCuratedProducts !== null) return undefined;
    let active = true;
    productsAPI
      .getAll({ limit: 4 })
      .then((res) => {
        if (!active) return;
        const items = res?.data?.data?.items || res?.data?.data || [];
        const list = Array.isArray(items) ? items.slice(0, 4) : [];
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

  // Extract specific sub-collection styles from mega-menu items (distinct from top-level navbar links)
  const quickStyleLinks = useMemo(() => {
    const seen = new Set();
    const collected = [];
    allNavItems.forEach((navItem) => {
      (navItem.menuSections || []).forEach((sec) => {
        (sec.menuItems || []).forEach((sub) => {
          const name = String(sub?.name || '').trim();
          const key = name.toLowerCase();
          if (!name || seen.has(key)) return;
          seen.add(key);
          collected.push({
            id: String(sub._id || sub.slug || key),
            label: name,
            to: `${navItem.to}&menuItem=${encodeURIComponent(sub._id || sub.slug || name)}`,
          });
        });
      });
    });
    return collected.slice(0, 6);
  }, [allNavItems]);

  const trimmedQuery = searchQuery.trim();
  const hasActiveQuery = trimmedQuery.length >= 2;

  const matchingCategories = useMemo(() => {
    if (!hasActiveQuery) return [];
    const qLower = trimmedQuery.toLowerCase();
    return searchCategoryPills
      .filter((cat) => cat.label.toLowerCase().includes(qLower))
      .slice(0, 4);
  }, [hasActiveQuery, trimmedQuery, searchCategoryPills]);

  const totalCount = searchTotal || searchResults.length;

  const handleFormSubmit = (e) => {
    if (trimmedQuery) {
      saveRecentSearch(trimmedQuery);
    }
    setSearchOpen(false);
    onSubmit(e);
  };

  return (
    <div ref={containerRef} className="relative hidden md:block">
      <form
        onSubmit={handleFormSubmit}
        className={`flex items-center h-9 w-48 lg:w-60 xl:w-[270px] rounded-full bg-white/95 px-3.5 border shadow-2xs transition-all ${
          searchOpen
            ? 'border-[#6f57d2] bg-white ring-2 ring-[#6f57d2]/12'
            : 'border-[#dcd8fa] hover:border-[#b7adeb]'
        }`}
      >
        <HiOutlineSearch
          className={`h-4 w-4 shrink-0 transition-colors ${
            searchOpen || trimmedQuery ? 'text-[#6f57d2]' : 'text-[#5a527a]'
          }`}
        />
        <input
          ref={inputRef}
          type="text"
          value={searchQuery}
          onFocus={() => setSearchOpen(true)}
          onChange={(e) => {
            onSearchQueryChange(e.target.value);
            setSearchOpen(true);
          }}
          placeholder="Search rings, diamonds..."
          className="w-full bg-transparent px-2.5 text-xs text-[#241b52] placeholder:text-[#8d86aa] focus:outline-none"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => {
              onSearchQueryChange('');
              inputRef.current?.focus();
            }}
            className="rounded-full p-1 text-[#8d86aa] hover:bg-[#f4f2ff] hover:text-[#241b52] transition cursor-pointer shrink-0"
            title="Clear search"
            aria-label="Clear search"
          >
            <HiOutlineX className="h-3.5 w-3.5" />
          </button>
        )}
      </form>

      {searchOpen && (
        <div className="absolute right-0 top-full mt-2.5 w-[540px] lg:w-[640px] max-w-[calc(100vw-2rem)] rounded-2xl border border-[#e7e4f5] bg-white shadow-[0_20px_54px_rgba(36,27,82,0.14)] overflow-hidden z-50 text-left">
          {hasActiveQuery ? (
            <>
              {/* Active Search Header */}
              <div className="flex items-center justify-between gap-3 border-b border-[#f0edf9] px-5 pt-3.5 pb-2.5">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="border-b-2 border-[#6f57d2] pb-1 text-xs font-semibold text-[#241b52]">
                    Products ({totalCount})
                  </span>
                  {matchingCategories.length > 0 && (
                    <div className="hidden sm:flex items-center gap-1.5 overflow-hidden">
                      {matchingCategories.map((cat) => (
                        <Link
                          key={cat.id}
                          to={cat.to}
                          onClick={() => {
                            setSearchOpen(false);
                            onSearchQueryChange('');
                          }}
                          className="truncate rounded-full border border-[#eceaf6] bg-[#faf9ff] px-2.5 py-0.5 text-[11px] font-medium text-[#5a527a] hover:border-[#6f57d2] hover:text-[#6f57d2] transition"
                        >
                          {cat.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>

                <Link
                  to={`/shop?search=${encodeURIComponent(trimmedQuery)}`}
                  onClick={() => {
                    saveRecentSearch(trimmedQuery);
                    setSearchOpen(false);
                  }}
                  className="shrink-0 text-xs font-semibold text-[#6f57d2] hover:text-[#241b52] transition"
                >
                  View all →
                </Link>
              </div>

              {/* Active Search Body */}
              <div className="p-4 sm:p-5">
                {searchLoading ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                    {Array.from({ length: 6 }).map((_, idx) => (
                      <div key={idx} className="space-y-2 p-1.5">
                        <div className="aspect-square rounded-xl bg-[#f5f3fc] animate-pulse" />
                        <div className="h-3 w-4/5 rounded bg-[#f5f3fc] animate-pulse" />
                        <div className="h-3 w-2/5 rounded bg-[#f5f3fc] animate-pulse" />
                      </div>
                    ))}
                  </div>
                ) : searchResults.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[380px] overflow-y-auto pr-0.5">
                    {searchResults.slice(0, 6).map((item) => (
                      <SearchMiniCard
                        key={item._id}
                        item={item}
                        onSelect={() => {
                          saveRecentSearch(trimmedQuery);
                          setSearchOpen(false);
                        }}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="py-8 text-center space-y-2">
                    <p className="text-xs text-[#5a527a]">
                      No jewellery matched &ldquo;
                      <span className="font-semibold text-[#241b52]">{trimmedQuery}</span>
                      &rdquo;.
                    </p>
                    <Link
                      to="/shop"
                      onClick={() => setSearchOpen(false)}
                      className="inline-block text-xs font-semibold text-[#6f57d2] hover:text-[#241b52] hover:underline"
                    >
                      Explore Full Collection →
                    </Link>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              {/* Top Discovery Controls: Recent & Popular Styles */}
              <div className="px-5 pt-4 pb-3.5 space-y-3.5">
                {recentSearches.length > 0 && (
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#8b84a8]">
                        Recent Searches
                      </span>
                      <button
                        type="button"
                        onClick={clearRecentSearches}
                        className="text-[11px] font-medium text-[#6f57d2] hover:text-[#241b52] cursor-pointer"
                      >
                        Clear
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {recentSearches.map((term) => (
                        <button
                          key={term}
                          type="button"
                          onClick={() => {
                            onSearchQueryChange(term);
                            inputRef.current?.focus();
                          }}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#eceaf6] bg-[#faf9ff] px-3 py-1 text-xs font-medium text-[#241b52] hover:border-[#6f57d2] hover:text-[#6f57d2] transition cursor-pointer"
                        >
                          <HiOutlineClock className="h-3.5 w-3.5 text-[#8b84a8]" />
                          <span>{term}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#6f57d2] mb-2">
                    {quickStyleLinks.length > 0 ? 'Popular Styles' : 'Popular Searches'}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {quickStyleLinks.length > 0
                      ? quickStyleLinks.map((style) => (
                          <Link
                            key={style.id}
                            to={style.to}
                            onClick={() => {
                              setSearchOpen(false);
                              onSearchQueryChange('');
                            }}
                            className="rounded-full border border-[#e7e4f5] bg-white px-3 py-1 text-xs font-medium text-[#241b52] hover:border-[#6f57d2] hover:bg-[#faf9ff] hover:text-[#6f57d2] transition"
                          >
                            {style.label}
                          </Link>
                        ))
                      : CURATED_FALLBACK_TERMS.map((term) => (
                          <button
                            key={term}
                            type="button"
                            onClick={() => {
                              onSearchQueryChange(term);
                              inputRef.current?.focus();
                            }}
                            className="rounded-full border border-[#e7e4f5] bg-white px-3 py-1 text-xs font-medium text-[#241b52] hover:border-[#6f57d2] hover:bg-[#faf9ff] hover:text-[#6f57d2] transition cursor-pointer"
                          >
                            {term}
                          </button>
                        ))}
                  </div>
                </div>
              </div>

              {/* Bottom Curated Pieces Preview */}
              {curatedProducts.length > 0 && (
                <div className="border-t border-[#f0edf9] bg-[#fcfbfe] px-5 py-4">
                  <div className="flex items-center justify-between mb-2.5">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#6f57d2]">
                      Curated Pieces
                    </span>
                    <Link
                      to="/shop"
                      onClick={() => setSearchOpen(false)}
                      className="text-[11px] font-semibold text-[#5a527a] hover:text-[#6f57d2] transition"
                    >
                      Browse Shop →
                    </Link>
                  </div>
                  <div className="grid grid-cols-4 gap-3">
                    {curatedProducts.map((item) => (
                      <SearchMiniCard
                        key={item._id}
                        item={item}
                        onSelect={() => setSearchOpen(false)}
                      />
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
