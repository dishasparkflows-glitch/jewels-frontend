import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  HiOutlineLocationMarker,
  HiOutlineSearch,
  HiOutlineHeart,
  HiOutlineUser,
  HiOutlineShoppingBag,
  HiOutlineMenu,
  HiOutlineX,
  HiOutlineSparkles,
  HiOutlineChevronDown,
  HiOutlineChevronRight,
  HiOutlineCube,
  HiOutlineLogout,
  HiOutlineTrendingUp,
} from 'react-icons/hi';
import { cartAPI, categoriesAPI, productsAPI, shiprocketAPI } from '../../../shared/api/services';
import { joinUserSocketRooms, onCartCountUpdate, onWishlistCountUpdate } from '../../../shared/services/socket';
import { getProductDetailPath, getProductPrimaryImage, getProductPrice, getProductTitle } from '../utils/media';
import { useAuth } from '../contexts/AuthContext';
import {
  prefetchCart,
  prefetchWishlist,
  readCachedCart,
  readCachedWishlist,
} from '../utils/storefrontCache';

const PINCODE_STORAGE_KEY = 'neirah_fb_pincode_v1';
const EMPTY_ARRAY = [];

export default function Header({ storeSettings, categories = EMPTY_ARRAY }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated, logout } = useAuth();
  const [navCategories, setNavCategories] = useState([]);
  const [lookupCategories, setLookupCategories] = useState([]);
  const [activeNavId, setActiveNavId] = useState(null);
  const [expandedMobileNavId, setExpandedMobileNavId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [pincodeModalOpen, setPincodeModalOpen] = useState(false);
  const [pincodeStatus, setPincodeStatus] = useState('');
  const [announcementIdx, setAnnouncementIdx] = useState(0);
  const searchBoxRef = useRef(null);
  const navCloseTimerRef = useRef(null);
  const isFetchingCountsRef = useRef(false);
  const [counts, setCounts] = useState(() => ({
    cartCount: isAuthenticated ? readCachedCart()?.items?.length || 0 : 0,
    wishlistCount: isAuthenticated ? readCachedWishlist().length || 0 : 0,
  }));

  const fetchCounts = useCallback(async () => {
    const activeToken = typeof localStorage !== 'undefined' ? localStorage.getItem('token') : null;
    if (!activeToken && !isAuthenticated) {
      setCounts({
        cartCount: 0,
        wishlistCount: 0,
      });
      return;
    }
    if (isFetchingCountsRef.current) return;
    isFetchingCountsRef.current = true;
    try {
      const res = await cartAPI.getCounts();
      const data = res?.data?.data || res?.data || {};
      const nextCartCount = Number(data.cartCount ?? data.totalItems ?? 0);
      const nextWishlistCount = Number(data.wishlistCount || 0);
      setCounts({
        cartCount: nextCartCount,
        wishlistCount: nextWishlistCount,
      });
      if (nextWishlistCount > 0) {
        prefetchWishlist();
      }
      if (nextCartCount > 0) {
        prefetchCart();
      }
    } catch {
      // ignore count fetch error
    } finally {
      isFetchingCountsRef.current = false;
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchCounts();
  }, [fetchCounts, user?._id, location.pathname]);

  useEffect(() => {
    joinUserSocketRooms({ userId: user?._id || user?.id });
    const unsubCart = onCartCountUpdate((data) => {
      const count = Number(data?.cartCount ?? data?.totalItems ?? 0);
      setCounts((prev) => ({ ...prev, cartCount: count }));
    });
    const unsubWishlist = onWishlistCountUpdate((data) => {
      if (data?.wishlistCount !== undefined) {
        setCounts((prev) => ({ ...prev, wishlistCount: Number(data.wishlistCount) || 0 }));
      }
    });
    return () => {
      unsubCart();
      unsubWishlist();
    };
  }, [user?._id, user?.id]);

  useEffect(() => {
    const handleCartUpdated = (e) => {
      const nextTotal = e?.detail?.totalItems;
      if (typeof nextTotal === 'number') {
        setCounts((prev) => ({ ...prev, cartCount: nextTotal }));
      } else {
        fetchCounts();
      }
    };
    const handleWishlistUpdated = (e) => {
      const nextCount = e?.detail?.wishlistCount;
      if (typeof nextCount === 'number') {
        setCounts((prev) => ({ ...prev, wishlistCount: nextCount }));
      } else {
        fetchCounts();
      }
    };
    const handleAuthMerged = () => fetchCounts();
    const handleStorage = (e) => {
      if (e.key === 'jewels_cart' || e.key === 'jewels_wishlist' || e.key === 'token') {
        fetchCounts();
      }
    };
    window.addEventListener('cart:updated', handleCartUpdated);
    window.addEventListener('wishlist:updated', handleWishlistUpdated);
    window.addEventListener('auth:merged', handleAuthMerged);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('cart:updated', handleCartUpdated);
      window.removeEventListener('wishlist:updated', handleWishlistUpdated);
      window.removeEventListener('auth:merged', handleAuthMerged);
      window.removeEventListener('storage', handleStorage);
    };
  }, [fetchCounts]);

  useEffect(() => {
    setActiveNavId(null);
    setMobileMenuOpen(false);
  }, [location.pathname, location.search]);

  const [pincode, setPincode] = useState(() => {
    try {
      return localStorage.getItem(PINCODE_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [pincodeInput, setPincodeInput] = useState(pincode);

  // Top Announcement Bar rotation
  const announcements = useMemo(() => {
    const ann = storeSettings?.topAnnouncement;
    if (!ann?.isEnabled || !Array.isArray(ann.items)) return [];
    return ann.items
      .map((item) => (typeof item === 'string' ? item : item?.text || item?.title || ''))
      .filter(Boolean);
  }, [storeSettings?.topAnnouncement]);

  useEffect(() => {
    if (announcements.length <= 1) return undefined;
    const ms = Number(storeSettings?.topAnnouncement?.autoplayInterval) || 4000;
    const timer = window.setInterval(() => {
      setAnnouncementIdx((prev) => (prev + 1) % announcements.length);
    }, Math.max(2500, ms));
    return () => window.clearInterval(timer);
  }, [announcements.length, storeSettings?.topAnnouncement?.autoplayInterval]);

  // Fetch navigation & lookup categories (for mega-menu promo banners)
  useEffect(() => {
    let active = true;
    Promise.allSettled([
      categoriesAPI.getNavigation(),
      categoriesAPI.getLookup({ status: 'active' }),
    ]).then(([navRes, lookupRes]) => {
      if (!active) return;
      const navList = navRes.status === 'fulfilled' && Array.isArray(navRes.value?.data?.data)
        ? navRes.value.data.data
        : [];
      const lookupList = lookupRes.status === 'fulfilled' && Array.isArray(lookupRes.value?.data?.data)
        ? lookupRes.value.data.data
        : [];
      setNavCategories(navList.length > 0 ? navList : lookupList);
      setLookupCategories(lookupList);
    });

    return () => {
      active = false;
    };
  }, []);

  // Close search dropdown on outside click
  useEffect(() => {
    const onDocClick = (e) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  // Debounced live search suggestions
  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setSearchResults([]);
      setSearchLoading(false);
      return undefined;
    }
    let active = true;
    setSearchLoading(true);
    const timer = window.setTimeout(() => {
      productsAPI
        .getSearchStorefront({ search: q, limit: 6 })
        .then((res) => {
          if (!active) return;
          const items = res?.data?.data?.items || res?.data?.data || [];
          setSearchResults(Array.isArray(items) ? items.slice(0, 6) : []);
          setSearchOpen(true);
        })
        .catch(() => {
          if (active) setSearchResults([]);
        })
        .finally(() => {
          if (active) setSearchLoading(false);
        });
    }, 240);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [searchQuery]);

  const searchCategoryPills = useMemo(() => {
    const source =
      lookupCategories.length > 0
        ? lookupCategories
        : navCategories.length > 0
          ? navCategories
          : categories;
    const seen = new Set();
    const list = [];
    source.forEach((cat, idx) => {
      const label = String(cat?.name || '').trim();
      const slugOrId = String(cat?.slug || cat?._id || '').trim();
      if (!label || !slugOrId) return;
      const key = label.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      list.push({
        id: String(cat._id || slugOrId || idx),
        label,
        to: `/shop?category=${encodeURIComponent(slugOrId)}`,
      });
    });
    return list;
  }, [lookupCategories, navCategories, categories]);

  const displayedCategoryPills = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return searchCategoryPills;
    const matched = searchCategoryPills.filter((c) => c.label.toLowerCase().includes(q));
    return matched.length > 0 ? matched : searchCategoryPills;
  }, [searchCategoryPills, searchQuery]);

  const brandName = (storeSettings?.businessDetails?.companyName || 'NEIRAH').toUpperCase();

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setSearchOpen(false);
    const q = searchQuery.trim();
    navigate(q ? `/shop?search=${encodeURIComponent(q)}` : '/shop');
  };

  const handleSavePincode = async (e) => {
    e.preventDefault();
    const cleaned = pincodeInput.replace(/\D/g, '').slice(0, 6);
    setPincode(cleaned);
    setPincodeInput(cleaned);
    try {
      if (cleaned) localStorage.setItem(PINCODE_STORAGE_KEY, cleaned);
      else localStorage.removeItem(PINCODE_STORAGE_KEY);
    } catch {
      // Ignore storage error
    }

    if (cleaned.length === 6) {
      try {
        const res = await shiprocketAPI.checkServiceability({ delivery_postcode: cleaned });
        const serviceable = res?.data?.data?.serviceable !== false;
        setPincodeStatus(serviceable ? `Insured delivery available to ${cleaned}` : `Saved pincode ${cleaned}`);
      } catch {
        setPincodeStatus(`Delivery pincode set to ${cleaned}`);
      }
    } else {
      setPincodeStatus('');
      setPincodeModalOpen(false);
    }
  };

  // Merge lookup promoBanners onto nav categories & avoid duplicate "Collection / Collections"
  const lookupById = useMemo(() => {
    const map = new Map();
    (lookupCategories.length > 0 ? lookupCategories : categories).forEach((cat) => {
      map.set(String(cat._id), cat);
    });
    return map;
  }, [lookupCategories, categories]);

  const allNavItems = useMemo(() => {
    const source = navCategories.length > 0 ? navCategories : categories;
    const seenLabels = new Set();
    const dynamicItems = [];

    source.forEach((cat, idx) => {
      const label = String(cat.name || '').trim().toUpperCase();
      if (!label || seenLabels.has(label)) return;
      seenLabels.add(label);

      const fullCat = lookupById.get(String(cat._id)) || cat;
      const menuSections = (Array.isArray(cat.menuSections) ? cat.menuSections : [])
        .filter((sec) => Array.isArray(sec?.menuItems) && sec.menuItems.length > 0);
      const promoBanners = (
        Array.isArray(cat.promoBanners) && cat.promoBanners.length > 0
          ? cat.promoBanners
          : Array.isArray(fullCat?.promoBanners)
            ? fullCat.promoBanners
            : []
      ).filter((b) => b?.image?.url || b?.media?.url);

      dynamicItems.push({
        id: String(cat._id || cat.slug || idx),
        rawName: cat.name,
        slug: cat.slug || cat._id,
        label,
        to: `/shop?category=${encodeURIComponent(cat.slug || cat._id)}`,
        menuSections,
        promoBanners,
      });
    });

    return dynamicItems;
  }, [navCategories, categories, lookupById]);

  const activeMegaItem = useMemo(
    () =>
      allNavItems.find(
        (item) =>
          item.id === activeNavId &&
          ((item.menuSections?.length || 0) > 0 || (item.promoBanners?.length || 0) > 0)
      ) || null,
    [allNavItems, activeNavId]
  );

  const openMegaMenu = (id) => {
    if (navCloseTimerRef.current) {
      window.clearTimeout(navCloseTimerRef.current);
      navCloseTimerRef.current = null;
    }
    setActiveNavId(id);
  };

  const scheduleMegaClose = () => {
    if (navCloseTimerRef.current) window.clearTimeout(navCloseTimerRef.current);
    navCloseTimerRef.current = window.setTimeout(() => {
      setActiveNavId(null);
    }, 120);
  };

  const handleNavLinkClick = () => {
    setActiveNavId(null);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-40 w-full shadow-2xs">
      {/* ─── Optional Top Announcement Strip (CaratLane / EloraLab style) ─── */}
      {announcements.length > 0 && (
        <div className="bg-[#241b52] px-4 py-1.5 text-center text-[11px] font-medium tracking-[0.08em] text-[#eae8ff]">
          <span className="inline-block truncate max-w-full">
            {announcements[announcementIdx % announcements.length]}
          </span>
        </div>
      )}

      {/* ─── Row 1: Lavender Brand & Utility Header ─── */}
      <div className="bg-[#eae8ff] text-[#241b52]">
        <div className="mx-auto grid h-14 sm:h-[62px] max-w-[1640px] grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 sm:px-6 lg:px-6">
          {/* Left: Enter Pincode + Mobile Menu Trigger */}
          <div className="flex items-center gap-2.5 min-w-0 justify-self-start">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="lg:hidden rounded-lg p-1.5 text-[#241b52] hover:bg-[#dad6f6]/70 transition cursor-pointer"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <HiOutlineX className="h-5 w-5" /> : <HiOutlineMenu className="h-5 w-5" />}
            </button>

            <button
              type="button"
              onClick={() => {
                setPincodeInput(pincode);
                setPincodeStatus('');
                setPincodeModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-medium tracking-[0.06em] text-[#241b52] hover:opacity-75 transition cursor-pointer"
            >
              <HiOutlineLocationMarker className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline uppercase">
                {pincode ? `PIN: ${pincode}` : 'ENTER PINCODE'}
              </span>
            </button>
          </div>

          {/* Center: Luxury Brand Wordmark */}
          <Link
            to="/"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="fb-brand-font shrink-0 justify-self-center text-xl sm:text-[28px] font-medium tracking-[0.22em] text-[#241b52] select-none"
          >
            {brandName}
          </Link>

          {/* Right: Pill Search (with Live Suggestions) + Action Icons */}
          <div className="flex items-center justify-end justify-self-end gap-3 sm:gap-4">
            <div ref={searchBoxRef} className="relative hidden md:block">
              <form
                onSubmit={handleSearchSubmit}
                className="flex items-center h-9 w-56 lg:w-64 rounded-full bg-white px-3.5 border border-[#dcd8fa] focus-within:border-[#6f57d2]/60 shadow-2xs transition"
              >
                <HiOutlineSearch className="h-4 w-4 text-[#5a527a] shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onFocus={() => setSearchOpen(true)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchOpen(true);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') setSearchOpen(false);
                  }}
                  placeholder="Search jewellery..."
                  className="w-full bg-transparent px-2.5 text-xs text-[#241b52] placeholder:text-[#8d86aa] focus:outline-none"
                />
                {searchQuery ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSearchResults([]);
                    }}
                    className="text-[#8d86aa] hover:text-[#241b52] transition cursor-pointer shrink-0 mr-1"
                    title="Clear search"
                    aria-label="Clear search"
                  >
                    <HiOutlineX className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    className="text-[#5a527a] hover:text-[#241b52] transition cursor-pointer shrink-0"
                    title="Search"
                    aria-label="Search"
                  >
                    <HiOutlineSparkles className="h-4 w-4" />
                  </button>
                )}
              </form>

              {searchOpen && (displayedCategoryPills.length > 0 || searchQuery.trim().length >= 2) && (
                <div className="absolute right-0 top-full mt-2.5 w-[440px] lg:w-[540px] max-w-[calc(100vw-2rem)] rounded-2xl border border-[#eceaf6] bg-white p-4 shadow-xl z-50 space-y-4">
                  {/* Category Quick-Search Pills */}
                  {displayedCategoryPills.length > 0 && (
                    <div>
                      <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#6f57d2] mb-2.5">
                        {searchQuery.trim() ? 'Explore Matching Categories' : 'Trending Categories'}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {displayedCategoryPills.map((cat) => (
                          <Link
                            key={cat.id}
                            to={cat.to}
                            onClick={() => {
                              setSearchOpen(false);
                              setSearchQuery('');
                            }}
                            className="inline-flex items-center gap-1.5 rounded-full border border-[#e3dff7] bg-white px-3.5 py-1.5 text-xs font-medium text-[#241b52] shadow-2xs hover:border-[#6f57d2] hover:bg-[#f7f5ff] hover:text-[#6f57d2] transition"
                          >
                            <HiOutlineTrendingUp className="h-3.5 w-3.5 text-[#241b52] shrink-0" />
                            <span>{cat.label}</span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Live Product Search Results */}
                  {searchQuery.trim().length >= 2 && (
                    <div className="border-t border-[#eceaf6] pt-3">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5a527a]">
                          Products ({searchResults.length})
                        </span>
                        <Link
                          to={`/shop?search=${encodeURIComponent(searchQuery.trim())}`}
                          onClick={() => setSearchOpen(false)}
                          className="text-[11px] font-semibold text-[#6f57d2] hover:text-[#241b52] hover:underline"
                        >
                          View all →
                        </Link>
                      </div>

                      {searchLoading ? (
                        <div className="py-5 text-center text-xs text-[#6f6794]">
                          Searching jewellery...
                        </div>
                      ) : searchResults.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-64 overflow-y-auto pr-0.5">
                          {searchResults.map((item) => {
                            const title = getProductTitle(item);
                            const img = getProductPrimaryImage(item);
                            const price = getProductPrice(item);
                            return (
                              <Link
                                key={item._id}
                                to={getProductDetailPath(item)}
                                state={{ previewProduct: item }}
                                onClick={() => setSearchOpen(false)}
                                className="flex items-center gap-2.5 rounded-xl p-2 hover:bg-[#f4f2ff] transition"
                              >
                                <div className="h-11 w-11 rounded-lg bg-[#f7f6fd] overflow-hidden shrink-0 border border-[#eceaf6]">
                                  {img && <img src={img} alt={title} className="h-full w-full object-cover" />}
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-xs font-medium text-[#241b52]">{title}</p>
                                  {price !== undefined && (
                                    <p className="text-[11px] font-semibold text-[#6f57d2]">
                                      ₹{Number(price).toLocaleString('en-IN')}
                                    </p>
                                  )}
                                </div>
                              </Link>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="py-3 text-center text-xs text-[#6f6794]">
                          No jewellery matched &ldquo;{searchQuery.trim()}&rdquo;.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-1 text-[#241b52] hover:opacity-75 transition cursor-pointer"
              aria-label="Search"
            >
              <HiOutlineSearch className="h-5 w-5" />
            </button>

            <Link
              to="/wishlist"
              onMouseEnter={() => {
                if (isAuthenticated) prefetchWishlist();
              }}
              onFocus={() => {
                if (isAuthenticated) prefetchWishlist();
              }}
              className="relative inline-flex items-center justify-center p-1 text-[#241b52] hover:opacity-75 transition"
              title="Wishlist"
              aria-label={`Wishlist, ${counts.wishlistCount} items`}
            >
              <HiOutlineHeart className="h-[20px] w-[20px]" />
              {counts.wishlistCount > 0 && (
                <span className="absolute -top-1 -right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#e11d48] text-white text-[9px] font-bold leading-none flex items-center justify-center shadow-xs ring-2 ring-[#eae8ff]">
                  {counts.wishlistCount > 99 ? '99+' : counts.wishlistCount}
                </span>
              )}
            </Link>

            <div className="group relative">
              <Link
                to={isAuthenticated ? '/profile' : '/login'}
                className="flex items-center gap-1.5 p-1 text-[#241b52] hover:opacity-75 transition"
                title={isAuthenticated ? user?.profile?.firstName || 'Account' : 'Sign In'}
                aria-label="Account"
              >
                {isAuthenticated ? (
                  <span className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full bg-[#241b52] text-[11px] sm:text-xs font-bold text-white uppercase shadow-xs">
                    {(user?.profile?.firstName || user?.auth?.email || 'U').charAt(0)}
                  </span>
                ) : (
                  <HiOutlineUser className="h-[20px] w-[20px]" />
                )}
              </Link>

              <div className="pointer-events-none opacity-0 group-hover:pointer-events-auto group-hover:opacity-100 absolute right-0 top-full pt-2.5 z-50 transition duration-150">
                <div
                  className={`relative rounded-2xl border border-[#eceaf6] bg-white shadow-xl ${
                    isAuthenticated
                      ? 'w-72 sm:w-80 max-w-[calc(100vw-2rem)] p-3'
                      : 'w-48 p-2 space-y-1 text-xs'
                  }`}
                >
                  {/* Speech bubble pointer arrow */}
                  <div className="absolute -top-[7px] right-3.5 h-3.5 w-3.5 rotate-45 rounded-tl-[2px] border-t border-l border-[#eceaf6] bg-white" />

                  {isAuthenticated ? (
                    <>
                      {/* User Header */}
                      <div className="flex items-center gap-3 p-1 pb-3 border-b border-[#eceaf6] select-none">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#dcd7f3] bg-[#f4f2ff] text-lg font-bold text-[#241b52] uppercase shadow-2xs">
                          {(user?.profile?.firstName || user?.auth?.email || 'U').charAt(0)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold tracking-tight text-[#241b52]">
                            {[user?.profile?.firstName, user?.profile?.lastName]
                              .filter(Boolean)
                              .join(' ') || 'Valued Customer'}
                          </p>
                          {user?.auth?.email && (
                            <p className="mt-0.5 truncate text-xs font-normal text-[#5a527a]">
                              {user.auth.email}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Menu List */}
                      <div className="py-1.5 space-y-0.5">
                        <Link
                          to="/profile"
                          className="group/item flex items-center justify-between rounded-xl px-3 py-2.5 text-[#241b52] hover:bg-[#f7f5ff] transition-colors"
                        >
                          <div className="flex items-center gap-3">
                            <HiOutlineUser className="h-[18px] w-[18px] text-[#5a527a] group-hover/item:text-[#6f57d2] transition-colors" />
                            <span className="text-[13px] font-medium">My Account &amp; Orders</span>
                          </div>
                          <HiOutlineChevronRight className="h-3.5 w-3.5 text-[#8d86aa] group-hover/item:text-[#241b52] group-hover/item:translate-x-0.5 transition-all" />
                        </Link>

                        <Link
                          to="/profile?tab=orders"
                          className="group/item flex items-center justify-between rounded-xl px-3 py-2.5 text-[#241b52] hover:bg-[#f7f5ff] transition-colors"
                        >
                          <div className="flex items-center gap-3">
                            <HiOutlineCube className="h-[18px] w-[18px] text-[#5a527a] group-hover/item:text-[#6f57d2] transition-colors" />
                            <span className="text-[13px] font-medium">Orders</span>
                          </div>
                          <HiOutlineChevronRight className="h-3.5 w-3.5 text-[#8d86aa] group-hover/item:text-[#241b52] group-hover/item:translate-x-0.5 transition-all" />
                        </Link>

                        <Link
                          to="/profile?tab=addresses"
                          className="group/item flex items-center justify-between rounded-xl px-3 py-2.5 text-[#241b52] hover:bg-[#f7f5ff] transition-colors"
                        >
                          <div className="flex items-center gap-3">
                            <HiOutlineLocationMarker className="h-[18px] w-[18px] text-[#5a527a] group-hover/item:text-[#6f57d2] transition-colors" />
                            <span className="text-[13px] font-medium">Addresses</span>
                          </div>
                          <HiOutlineChevronRight className="h-3.5 w-3.5 text-[#8d86aa] group-hover/item:text-[#241b52] group-hover/item:translate-x-0.5 transition-all" />
                        </Link>
                      </div>

                      {/* Sign Out Button */}
                      <div className="pt-1.5 border-t border-[#eceaf6]">
                        <button
                          type="button"
                          onClick={() => {
                            logout();
                            navigate('/');
                          }}
                          className="w-full flex items-center gap-2.5 rounded-xl border border-[#f7d6d3] bg-[#fdf2f1] px-3.5 py-2.5 text-[13px] font-semibold text-[#c2413a] hover:bg-[#fae6e4] transition-colors cursor-pointer"
                        >
                          <HiOutlineLogout className="h-[18px] w-[18px] shrink-0" />
                          <span>Sign Out</span>
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <Link
                        to="/login"
                        className="block rounded-lg px-3 py-2 font-semibold text-[#241b52] hover:bg-[#f4f2ff]"
                      >
                        Sign In
                      </Link>
                      <Link
                        to="/register"
                        className="block rounded-lg px-3 py-2 font-medium text-[#6f57d2] hover:bg-[#f4f2ff]"
                      >
                        Create Account
                      </Link>
                    </>
                  )}
                </div>
              </div>
            </div>

            <Link
              to="/cart"
              onMouseEnter={() => {
                if (isAuthenticated) prefetchCart();
              }}
              onFocus={() => {
                if (isAuthenticated) prefetchCart();
              }}
              className="relative inline-flex items-center justify-center p-1 text-[#241b52] hover:opacity-75 transition"
              title="Shopping Bag"
              aria-label={`Shopping Bag, ${counts.cartCount} items`}
            >
              <HiOutlineShoppingBag className="h-[20px] w-[20px]" />
              <span className="absolute -top-1 -right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#241b52] text-white text-[9px] font-bold leading-none flex items-center justify-center shadow-xs ring-2 ring-[#eae8ff]">
                {counts.cartCount > 99 ? '99+' : counts.cartCount}
              </span>
            </Link>
          </div>
        </div>
      </div>

      {/* ─── Row 2: Crisp White Horizontal Category Navigation Bar + Full-Width Mega Menu ─── */}
      {allNavItems.length > 0 && (
        <nav
          className="hidden lg:block relative bg-white border-b border-[#eceaf6]"
          onMouseLeave={scheduleMegaClose}
        >
        <div className="mx-auto flex max-w-[1440px] items-center justify-center gap-5 xl:gap-7 px-6 py-2.5">
          {allNavItems.map((item) => {
            const hasMegaMenu =
              (item.menuSections?.length || 0) > 0 || (item.promoBanners?.length || 0) > 0;
            const isActive = activeNavId === item.id;
            return (
              <div
                key={item.id}
                className="relative shrink-0"
                onMouseEnter={() =>
                  hasMegaMenu ? openMegaMenu(item.id) : setActiveNavId(null)
                }
              >
                <Link
                  to={item.to}
                  onClick={handleNavLinkClick}
                  className={`relative inline-flex items-center gap-1.5 py-1 text-[11.5px] font-medium tracking-[0.06em] transition whitespace-nowrap ${
                    isActive ? 'text-[#6f57d2]' : 'text-[#241b52] hover:text-[#6f57d2]'
                  }`}
                >
                  <span>{item.label}</span>
                  {hasMegaMenu && (
                    <HiOutlineChevronDown
                      className={`h-3 w-3 transition-transform duration-200 ${
                        isActive ? 'rotate-180 text-[#6f57d2]' : 'opacity-60'
                      }`}
                    />
                  )}
                  {isActive && hasMegaMenu && (
                    <span className="absolute -bottom-2.5 left-0 right-0 h-[2px] rounded-full bg-[#6f57d2]" />
                  )}
                </Link>
              </div>
            );
          })}
        </div>

        {/* Full-Width Luxury Mega Menu Drawer (Kisna / CaratLane / Eloralab inspired) */}
        {activeMegaItem && (
          <div
            onMouseEnter={() => openMegaMenu(activeMegaItem.id)}
            className="absolute left-0 right-0 top-full z-50 border-b border-[#eceaf6] bg-white shadow-[0_24px_48px_-12px_rgba(36,27,82,0.16)]"
          >
            <div className="mx-auto flex max-h-[calc(100vh-190px)] max-w-[1360px] items-start justify-between gap-10 overflow-y-auto px-8 py-7">
              {/* Left Columns: Menu Sections & Items */}
              <div className="flex-1 grid grid-cols-2 xl:grid-cols-3 gap-8 divide-x divide-[#eceaf6]">
                {activeMegaItem.menuSections.length > 0 ? (
                  activeMegaItem.menuSections.map((section, secIdx) => (
                    <div
                      key={section._id || secIdx}
                      className={`space-y-3.5 ${secIdx > 0 ? 'pl-8' : ''}`}
                    >
                      <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#6f57d2]">
                        {section.name}
                      </h3>
                      <ul className="space-y-2.5">
                        {section.menuItems.map((sub) => {
                          const iconUrl = sub.icon?.url || (typeof sub.icon === 'string' ? sub.icon : '');
                          return (
                            <li key={sub._id || sub.name}>
                              <Link
                                to={`${activeMegaItem.to}&menuItem=${encodeURIComponent(sub._id || sub.slug || sub.name)}`}
                                onClick={handleNavLinkClick}
                                className="group/sub flex items-center gap-2.5 text-[13px] font-normal text-[#241b52]/85 hover:text-[#6f57d2] transition"
                              >
                                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#f5f3ff]">
                                  {iconUrl ? (
                                    <img
                                      src={iconUrl}
                                      alt=""
                                      className="h-3.5 w-3.5 object-contain"
                                    />
                                  ) : (
                                    <span className="text-[10px] text-[#6f57d2]">✦</span>
                                  )}
                                </span>
                                <span className="group-hover/sub:translate-x-0.5 transition-transform">
                                  {sub.name}
                                </span>
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                      <Link
                        to={activeMegaItem.to}
                        onClick={handleNavLinkClick}
                        className="inline-block pt-1 text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#6f57d2] border-b border-[#6f57d2]/50 pb-0.5 hover:text-[#241b52] hover:border-[#241b52] transition"
                      >
                        Explore All →
                      </Link>
                    </div>
                  ))
                ) : (
                  <div className="col-span-2 py-2 space-y-3">
                    <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-[#6f57d2]">
                      {activeMegaItem.rawName || activeMegaItem.label}
                    </h3>
                    <p className="text-xs text-[#5a527a] max-w-md">
                      Discover handcrafted {String(activeMegaItem.rawName || activeMegaItem.label).toLowerCase()} curated with certified stones and hallmarked metals.
                    </p>
                    <Link
                      to={activeMegaItem.to}
                      onClick={handleNavLinkClick}
                      className="inline-block text-[11px] font-bold uppercase tracking-[0.16em] text-[#6f57d2] border-b border-[#6f57d2]/50 pb-0.5 hover:text-[#241b52] transition"
                    >
                      Explore All →
                    </Link>
                  </div>
                )}
              </div>

              {/* Right Showcase: Category Promo Cards */}
              {activeMegaItem.promoBanners?.length > 0 && (
                <aside className="flex items-center gap-4 shrink-0 pl-2">
                  {activeMegaItem.promoBanners.slice(0, 2).map((promo, pIdx) => {
                    const imgUrl = promo.image?.url || promo.media?.url;
                    const promoLink =
                      promo.link && /^(https?:\/\/|\/(?!\/))/i.test(promo.link)
                        ? promo.link
                        : `${activeMegaItem.to}&promoBanner=${encodeURIComponent(promo._id || promo.id || pIdx)}`;
                    return (
                      <Link
                        key={promo._id || pIdx}
                        to={promoLink}
                        onClick={handleNavLinkClick}
                        className="group/card relative block h-[215px] w-[195px] xl:h-[230px] xl:w-[215px] overflow-hidden rounded-2xl border border-[#eceaf6] bg-[#faf9ff] shadow-xs hover:shadow-lg transition-all duration-300 hover:-translate-y-0.5"
                      >
                        {imgUrl && (
                          <img
                            src={imgUrl}
                            alt={promo.title || activeMegaItem.label}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-500 group-hover/card:scale-105"
                          />
                        )}
                        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-gradient-to-t from-[#160f36]/80 via-[#160f36]/25 to-transparent px-3.5 pb-3 pt-10">
                          <span className="line-clamp-1 text-xs font-medium tracking-wide text-white">
                            {promo.title || activeMegaItem.rawName || activeMegaItem.label}
                          </span>
                          <span className="text-xs text-white/90 transition-transform duration-300 group-hover/card:translate-x-0.5">
                            →
                          </span>
                        </div>
                      </Link>
                    );
                  })}
                </aside>
              )}
            </div>
          </div>
        )}
        </nav>
      )}

      {/* ─── Mobile Slide-Down Drawer ─── */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-b border-[#eceaf6] bg-white px-4 py-3 space-y-3 max-h-[75vh] overflow-y-auto">
          <form
            onSubmit={(e) => {
              setMobileMenuOpen(false);
              handleSearchSubmit(e);
            }}
            className="flex items-center h-9 rounded-full bg-[#f5f4fc] px-3.5 border border-[#dcd8fa]"
          >
            <HiOutlineSearch className="h-4 w-4 text-[#5a527a] shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search jewellery..."
              className="w-full bg-transparent px-2.5 text-xs text-[#241b52] focus:outline-none"
            />
          </form>

          {displayedCategoryPills.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pb-1">
              {displayedCategoryPills.map((cat) => (
                <Link
                  key={`mob-search-${cat.id}`}
                  to={cat.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex items-center gap-1 rounded-full border border-[#e3dff7] bg-white px-3 py-1 text-[11px] font-medium text-[#241b52] hover:border-[#6f57d2] transition"
                >
                  <HiOutlineTrendingUp className="h-3 w-3 text-[#241b52] shrink-0" />
                  <span>{cat.label}</span>
                </Link>
              ))}
            </div>
          )}

          {searchQuery.trim().length >= 2 && searchResults.length > 0 && (
            <div className="rounded-xl border border-[#eceaf6] bg-[#faf9ff] p-2 space-y-1">
              {searchResults.slice(0, 4).map((item) => {
                const title = getProductTitle(item);
                const img = getProductPrimaryImage(item);
                const price = getProductPrice(item);
                return (
                  <Link
                    key={`mob-res-${item._id}`}
                    to={getProductDetailPath(item)}
                    state={{ previewProduct: item }}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-lg p-1.5 hover:bg-white transition"
                  >
                    <div className="h-9 w-9 rounded-md bg-white overflow-hidden shrink-0">
                      {img && <img src={img} alt={title} className="h-full w-full object-cover" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium text-[#241b52]">{title}</p>
                      {price !== undefined && (
                        <p className="text-[11px] font-semibold text-[#6f57d2]">
                          ₹{Number(price).toLocaleString('en-IN')}
                        </p>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          )}

          <div className="space-y-1">
            {allNavItems.map((item) => {
              const hasSections = (item.menuSections?.length || 0) > 0;
              const isExpanded = expandedMobileNavId === item.id;
              return (
                <div key={item.id} className="rounded-lg border border-transparent hover:border-[#eceaf6]">
                  <div className="flex items-center justify-between">
                    <Link
                      to={item.to}
                      onClick={handleNavLinkClick}
                      className="flex flex-1 items-center gap-1.5 px-2.5 py-2 text-[11.5px] font-medium tracking-wider text-[#241b52]"
                    >
                      <span className="truncate">{item.label}</span>
                    </Link>
                    {hasSections && (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedMobileNavId(isExpanded ? null : item.id)
                        }
                        aria-label={`Toggle ${item.label} menu`}
                        className="p-2 text-[#5a527a]"
                      >
                        <HiOutlineChevronDown
                          className={`h-4 w-4 transition-transform ${
                            isExpanded ? 'rotate-180 text-[#6f57d2]' : ''
                          }`}
                        />
                      </button>
                    )}
                  </div>

                  {hasSections && isExpanded && (
                    <div className="space-y-3 px-3 pb-3 pt-1 border-t border-[#eceaf6] bg-[#faf9ff]/60 rounded-b-lg">
                      {item.menuSections.map((sec, sIdx) => (
                        <div key={sec._id || sIdx} className="space-y-1.5">
                          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#6f57d2]">
                            {sec.name}
                          </p>
                          <div className="grid grid-cols-2 gap-1.5">
                            {sec.menuItems.map((sub) => (
                              <Link
                                key={sub._id || sub.name}
                                to={`${item.to}&menuItem=${encodeURIComponent(sub._id || sub.slug || sub.name)}`}
                                onClick={handleNavLinkClick}
                                className="truncate text-xs text-[#241b52]/85 hover:text-[#6f57d2] py-0.5"
                              >
                                {sub.name}
                              </Link>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex items-center gap-2 border-t border-[#eceaf6] pt-3">
            {isAuthenticated ? (
              <button
                type="button"
                onClick={() => {
                  logout();
                  setMobileMenuOpen(false);
                  navigate('/');
                }}
                className="flex-1 rounded-full border border-rose-200 bg-rose-50 py-2 text-center text-xs font-semibold text-rose-600 cursor-pointer"
              >
                Sign Out
              </button>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1 rounded-full bg-[#241b52] py-2 text-center text-xs font-semibold text-white"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1 rounded-full border border-[#dcd7f3] bg-[#faf9ff] py-2 text-center text-xs font-semibold text-[#241b52]"
                >
                  Create Account
                </Link>
              </>
            )}
          </div>
        </div>
      )}

      {/* ─── Pincode Modal ─── */}
      {pincodeModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs"
          onClick={() => setPincodeModalOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-[#eceaf6] bg-white p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-[#241b52]">Check Delivery Pincode</h3>
              <button
                type="button"
                onClick={() => setPincodeModalOpen(false)}
                className="rounded-lg p-1 text-stone-400 hover:bg-stone-100 cursor-pointer"
              >
                <HiOutlineX className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-[#5a527a] mb-3">
              Enter your 6-digit pincode to check insured delivery timelines and nearby stores.
            </p>
            <form onSubmit={handleSavePincode} className="flex gap-2">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={pincodeInput}
                onChange={(e) => setPincodeInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="e.g. 400001"
                className="flex-1 h-10 rounded-xl border border-[#dcd8fa] px-3 text-sm text-[#241b52] focus:border-[#241b52] focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-xl bg-[#241b52] px-4 text-xs font-semibold text-white hover:bg-[#352a75] transition cursor-pointer"
              >
                Check
              </button>
            </form>
            {pincodeStatus && (
              <p className="mt-2.5 text-xs font-medium text-emerald-700">{pincodeStatus}</p>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
