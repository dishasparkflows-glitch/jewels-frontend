import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  HiOutlineSearch,
  HiOutlineHeart,
  HiOutlineUser,
  HiOutlineShoppingBag,
  HiOutlineMenu,
  HiOutlineX,
  HiOutlineChevronDown,
  HiOutlineChevronLeft,
  HiOutlineChevronRight,
  HiOutlineCheck,
  HiOutlineCube,
  HiOutlineLogout,
  HiOutlineTrendingUp,
  HiOutlineVideoCamera,
  HiOutlineLocationMarker,
} from 'react-icons/hi';
import { HiOutlineBuildingStorefront } from 'react-icons/hi2';
import { cartAPI, categoriesAPI, productsAPI, storesAPI } from '../../../shared/api/services';
import HeaderSearch from './HeaderSearch';
import VirtualAppointmentModal from './VirtualAppointmentModal';
import { joinUserSocketRooms, onCartCountUpdate, onWishlistCountUpdate } from '../../../shared/services/socket';
import { formatInr, getProductDetailPath, getProductPrimaryImage, getProductPrice, getProductTitle } from '../../../shared/utils/media';
import { useAuth } from '../contexts/AuthContext';
import { useBootstrapData } from '../contexts/BootstrapContext';
import { useCurrency } from '../contexts/CurrencyContext';
import {
  prefetchCart,
  prefetchWishlist,
  readCachedCart,
  readCachedWishlist,
} from '../../../shared/utils/storefrontCache';

const EMPTY_ARRAY = [];
const NAV_CATEGORIES_CACHE_KEY = 'neirah_fc_nav_categories_v1';
const LOOKUP_CATEGORIES_CACHE_KEY = 'neirah_fc_lookup_categories_v1';
const HAS_STORES_CACHE_KEY = 'neirah_fc_has_stores_v1';

let cachedHasStores = null;
let cachedNavCategories = null;
let cachedLookupCategories = null;

function readJsonCache(key) {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : null;
  } catch {
    return null;
  }
}

function writeJsonCache(key, value) {
  if (typeof window === 'undefined' || !Array.isArray(value) || value.length === 0) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage errors
  }
}

function readBooleanCache(key) {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === 'true') return true;
    if (raw === 'false') return false;
    return null;
  } catch {
    return null;
  }
}

function writeBooleanCache(key, value) {
  if (typeof window === 'undefined' || typeof value !== 'boolean') return;
  try {
    window.localStorage.setItem(key, String(value));
  } catch {
    // ignore storage errors
  }
}

export default function Header({ storeSettings, categories = EMPTY_ARRAY }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated, logout } = useAuth();
  const bootstrapData = useBootstrapData();
  const bootstrapCategories = Array.isArray(bootstrapData?.categories)
    ? bootstrapData.categories
    : EMPTY_ARRAY;
  const [navCategories, setNavCategories] = useState(
    () =>
      cachedNavCategories ||
      (bootstrapCategories.length > 0 ? bootstrapCategories : null) ||
      (categories.length > 0 ? categories : null) ||
      readJsonCache(NAV_CATEGORIES_CACHE_KEY) ||
      EMPTY_ARRAY
  );
  const [lookupCategories, setLookupCategories] = useState(
    () => cachedLookupCategories || readJsonCache(LOOKUP_CATEGORIES_CACHE_KEY) || EMPTY_ARRAY
  );
  const [activeNavId, setActiveNavId] = useState(null);
  const [expandedMobileNavId, setExpandedMobileNavId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searchTotal, setSearchTotal] = useState(0);
  const [searchLoading, setSearchLoading] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [appointmentModalOpen, setAppointmentModalOpen] = useState(false);
  const [currencyDropdownOpen, setCurrencyDropdownOpen] = useState(false);
  const {
    currencies,
    selectedCurrency,
    selectCurrency,
    showOnStorefront: showCurrencyOnStorefront,
  } = useCurrency();
  const [hasStores, setHasStores] = useState(
    () => (cachedHasStores ?? readBooleanCache(HAS_STORES_CACHE_KEY)) === true
  );
  const isStoresEnabled = storeSettings?.featureFlags?.showStoreLocator !== false;
  const showStoresOnStorefront = isStoresEnabled && hasStores;
  const [announcementIdx, setAnnouncementIdx] = useState(0);
  const [announcementPaused, setAnnouncementPaused] = useState(false);
  const navCloseTimerRef = useRef(null);
  const currencyDropdownRef = useRef(null);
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
    setCurrencyDropdownOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!currencyDropdownOpen) return undefined;
    const onPointerDown = (e) => {
      if (currencyDropdownRef.current && !currencyDropdownRef.current.contains(e.target)) {
        setCurrencyDropdownOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setCurrencyDropdownOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [currencyDropdownOpen]);

  useEffect(() => {
    const handleOpen = () => setAppointmentModalOpen(true);
    window.addEventListener('open-virtual-appointment', handleOpen);
    return () => window.removeEventListener('open-virtual-appointment', handleOpen);
  }, []);

  useEffect(() => {
    if (!isStoresEnabled) {
      setHasStores(false);
      return undefined;
    }
    if (cachedHasStores !== null) {
      setHasStores(cachedHasStores);
      return undefined;
    }
    let active = true;
    storesAPI
      .getLookup()
      .then((res) => {
        if (!active) return;
        const list = res?.data?.data;
        const found = Array.isArray(list) && list.length > 0;
        cachedHasStores = found;
        writeBooleanCache(HAS_STORES_CACHE_KEY, found);
        setHasStores(found);
      })
      .catch(() => {
        if (active && cachedHasStores === null) {
          const fallbackStored = readBooleanCache(HAS_STORES_CACHE_KEY);
          if (fallbackStored !== null) {
            cachedHasStores = fallbackStored;
            setHasStores(fallbackStored);
          } else {
            cachedHasStores = false;
            setHasStores(false);
          }
        }
      });
    return () => {
      active = false;
    };
  }, [isStoresEnabled]);

  // Top Announcement Bar rotation
  const announcements = useMemo(() => {
    const ann = storeSettings?.topAnnouncement;
    if (!ann?.isEnabled || !Array.isArray(ann.items)) return [];
    return ann.items
      .map((item) => {
        if (typeof item === 'string') {
          const message = item.trim();
          return message ? { id: message, message, link: '' } : null;
        }
        const message = String(item?.message || item?.text || item?.title || '').trim();
        if (!message) return null;
        return {
          id: item?._id || message,
          message,
          link: String(item?.link || '').trim(),
        };
      })
      .filter(Boolean);
  }, [storeSettings?.topAnnouncement]);

  useEffect(() => {
    if (announcements.length <= 1 || announcementPaused) return undefined;
    const ms = Number(storeSettings?.topAnnouncement?.autoplayInterval) || 4000;
    const timer = window.setInterval(() => {
      setAnnouncementIdx((prev) => (prev + 1) % announcements.length);
    }, Math.max(2500, ms));
    return () => window.clearInterval(timer);
  }, [announcements.length, announcementPaused, storeSettings?.topAnnouncement?.autoplayInterval]);

  const activeAnnouncementIdx = announcements.length > 0 ? announcementIdx % announcements.length : 0;
  const activeAnnouncement = announcements[activeAnnouncementIdx] || null;
  const isVerticalAnnouncement = storeSettings?.topAnnouncement?.displayDirection === 'vertical';

  useEffect(() => {
    if (bootstrapCategories.length > 0) {
      cachedNavCategories = bootstrapCategories;
      writeJsonCache(NAV_CATEGORIES_CACHE_KEY, bootstrapCategories);
      setNavCategories((prev) => (prev.length > 0 ? prev : bootstrapCategories));
    }
  }, [bootstrapCategories]);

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
      const resolvedNav =
        navList.length > 0
          ? navList
          : lookupList;
      if (resolvedNav.length > 0) {
        cachedNavCategories = resolvedNav;
        writeJsonCache(NAV_CATEGORIES_CACHE_KEY, resolvedNav);
        setNavCategories(resolvedNav);
      }
      if (lookupList.length > 0) {
        cachedLookupCategories = lookupList;
        writeJsonCache(LOOKUP_CATEGORIES_CACHE_KEY, lookupList);
        setLookupCategories(lookupList);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  // Debounced live search suggestions
  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setSearchResults([]);
      setSearchTotal(0);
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
          const resData = res?.data?.data;
          const items = Array.isArray(resData) ? resData : resData?.items || [];
          const pg = res?.data?.pagination || resData?.pagination || {};
          const total =
            pg.totalDocs ??
            pg.totalItems ??
            pg.total ??
            (Array.isArray(items) ? items.length : 0);
          setSearchResults(Array.isArray(items) ? items.slice(0, 6) : []);
          setSearchTotal(total);
        })
        .catch(() => {
          if (active) {
            setSearchResults([]);
            setSearchTotal(0);
          }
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
    const q = searchQuery.trim();
    navigate(q ? `/shop?search=${encodeURIComponent(q)}` : '/shop');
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
    const source =
      navCategories.length > 0
        ? navCategories
        : bootstrapCategories.length > 0
          ? bootstrapCategories
          : categories;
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
      ).filter((b) => b?.image?.url);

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
  }, [navCategories, bootstrapCategories, categories, lookupById]);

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
      {/* ─── Optional Top Announcement Strip ─── */}
      {activeAnnouncement && (
        <div
          style={{
            backgroundColor: 'var(--fc-topbar-bg, #2c2c54)',
            color: 'var(--fc-topbar-text, #f2f0fa)',
          }}
          className="border-b border-black/15 transition-colors"
          onMouseEnter={() => setAnnouncementPaused(true)}
          onMouseLeave={() => setAnnouncementPaused(false)}
        >
          <div className="mx-auto flex h-8 sm:h-9 max-w-[1820px] items-center justify-between gap-2 px-3 sm:px-6 lg:px-8">
            <div className="flex w-7 shrink-0 items-center justify-start">
              {announcements.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setAnnouncementIdx((prev) => (prev - 1 + announcements.length) % announcements.length)
                  }
                  aria-label="Previous announcement"
                  className="inline-flex h-6 w-6 items-center justify-center rounded-full text-[#f2f0fa]/70 hover:bg-white/10 hover:text-white transition cursor-pointer"
                >
                  <HiOutlineChevronLeft className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="min-w-0 flex-1 overflow-hidden text-center">
              <div
                key={`${activeAnnouncement.id}-${activeAnnouncementIdx}-${isVerticalAnnouncement ? 'v' : 'h'}`}
                className={`inline-flex max-w-full items-center justify-center text-[11px] sm:text-xs font-medium tracking-[0.06em] ${
                  isVerticalAnnouncement ? 'fb-announcement-vertical' : 'fb-announcement-horizontal'
                }`}
              >
                {activeAnnouncement.link ? (
                  /^https?:\/\//i.test(activeAnnouncement.link) ? (
                    <a
                      href={activeAnnouncement.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={activeAnnouncement.message}
                      className="inline-block max-w-full truncate hover:text-white hover:underline underline-offset-4 decoration-[#c89216]/80 transition-colors"
                    >
                      {activeAnnouncement.message}
                    </a>
                  ) : (
                    <Link
                      to={activeAnnouncement.link}
                      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                      title={activeAnnouncement.message}
                      className="inline-block max-w-full truncate hover:text-white hover:underline underline-offset-4 decoration-[#c89216]/80 transition-colors"
                    >
                      {activeAnnouncement.message}
                    </Link>
                  )
                ) : (
                  <span className="inline-block max-w-full truncate" title={activeAnnouncement.message}>
                    {activeAnnouncement.message}
                  </span>
                )}
              </div>
            </div>

            <div className="flex w-7 shrink-0 items-center justify-end">
              {announcements.length > 1 && (
                <button
                  type="button"
                  onClick={() => setAnnouncementIdx((prev) => (prev + 1) % announcements.length)}
                  aria-label="Next announcement"
                  className="inline-flex h-6 w-6 items-center justify-center rounded-full text-[#f2f0fa]/70 hover:bg-white/10 hover:text-white transition cursor-pointer"
                >
                  <HiOutlineChevronRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ─── Row 1: Crisp Editorial Header ─── */}
      <div
        style={{
          backgroundColor: 'var(--fc-header-bg, #ffffff)',
          color: 'var(--fc-header-text, #2c2c54)',
        }}
        className="border-b border-black/10 transition-colors"
      >
        <div className="mx-auto grid h-14 sm:h-[68px] max-w-[1820px] grid-cols-[auto_1fr_auto] lg:grid-cols-[1fr_auto_1fr] items-center gap-1.5 sm:gap-3 px-2.5 sm:px-6 lg:px-8">
          {/* Left: Mobile Menu Trigger + Virtual Appointment + Stores */}
          <div className="flex items-center gap-1 sm:gap-2.5 lg:gap-4 min-w-0 justify-self-start">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="lg:hidden rounded-lg p-1.5 text-current hover:opacity-75 transition cursor-pointer shrink-0"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <HiOutlineX className="h-5 w-5" /> : <HiOutlineMenu className="h-5 w-5" />}
            </button>

            <button
              type="button"
              onClick={() => setAppointmentModalOpen(true)}
              title="Book Virtual Appointment"
              className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-medium tracking-[0.04em] text-current hover:opacity-75 transition cursor-pointer p-1 sm:p-0 shrink-0 whitespace-nowrap"
            >
              <HiOutlineVideoCamera className="h-4 w-4 shrink-0" />
              <span className="hidden lg:inline">Virtual Appointment</span>
            </button>

            {showStoresOnStorefront && (
              <>
                <span className="hidden lg:inline-block h-3.5 w-px bg-current/20" aria-hidden="true" />
                <Link
                  to="/stores"
                  onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                  className="hidden sm:inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-medium tracking-[0.04em] text-current hover:opacity-75 transition p-1 sm:p-0 shrink-0 whitespace-nowrap"
                  title="Our Stores"
                  aria-label="Our Stores"
                >
                  <HiOutlineBuildingStorefront className="h-4 w-4 shrink-0" />
                  <span className="hidden lg:inline">Stores</span>
                </Link>
              </>
            )}
          </div>

          {/* Center: Luxury Brand Wordmark */}
          <Link
            to="/"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="fb-brand-font shrink-0 justify-self-center text-[15px] sm:text-2xl lg:text-[28px] font-medium tracking-[0.14em] sm:tracking-[0.22em] text-current select-none"
          >
            {brandName}
          </Link>

          {/* Right: Pill Search (with Live Suggestions) + Action Icons */}
          <div className="flex items-center justify-end justify-self-end gap-1 sm:gap-2.5 lg:gap-4 shrink-0">
            <HeaderSearch
              searchQuery={searchQuery}
              onSearchQueryChange={setSearchQuery}
              searchResults={searchResults}
              searchTotal={searchTotal}
              searchLoading={searchLoading}
              allNavItems={allNavItems}
              searchCategoryPills={searchCategoryPills}
              onSubmit={handleSearchSubmit}
            />

            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-1 text-[#2c2c54] hover:opacity-75 transition cursor-pointer"
              aria-label="Search"
            >
              <HiOutlineSearch className="h-[19px] w-[19px]" />
            </button>

            {/* Currency Switcher */}
            {showCurrencyOnStorefront && currencies.length > 0 && (
              <div ref={currencyDropdownRef} className="relative">
                <button
                  type="button"
                  onClick={() => setCurrencyDropdownOpen((prev) => !prev)}
                  aria-label="Select currency"
                  aria-expanded={currencyDropdownOpen}
                  title="Select currency"
                  className={`inline-flex items-center gap-1 sm:gap-1.5 h-8 sm:h-9 px-2 sm:px-3 rounded-full border text-xs font-medium transition-all cursor-pointer shrink-0 ${
                    currencyDropdownOpen
                      ? 'border-[#2c2c54] bg-white text-[#2c2c54] shadow-xs'
                      : 'border-[#e4e0ef] bg-[#faf9f9] text-[#2c2c54] hover:border-[#2c2c54]/50 hover:bg-white'
                  }`}
                >
                  <span className="font-semibold text-[#2c2c54]">{selectedCurrency?.symbol || '₹'}</span>
                  <span className="hidden sm:inline tracking-wide font-semibold">
                    {selectedCurrency?.code || 'INR'}
                  </span>
                  <HiOutlineChevronDown
                    className={`h-3.5 w-3.5 text-[#5a527a] transition-transform duration-200 ${
                      currencyDropdownOpen ? 'rotate-180 text-[#2c2c54]' : ''
                    }`}
                  />
                </button>

                {currencyDropdownOpen && (
                  <div className="absolute right-0 top-full mt-2.5 w-60 rounded-2xl border border-[#eceaf6] bg-white p-1.5 shadow-2xl z-50">
                    <div className="absolute -top-[7px] right-4 h-3.5 w-3.5 rotate-45 rounded-tl-[2px] border-t border-l border-[#eceaf6] bg-white" />
                    <div className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#8b84a8]">
                      Select Currency
                    </div>
                    <div className="max-h-64 overflow-y-auto space-y-0.5 pr-0.5">
                      {currencies.map((cur) => {
                        const isSelected = cur.code === selectedCurrency?.code;
                        return (
                          <button
                            key={cur._id || cur.code}
                            type="button"
                            onClick={() => {
                              selectCurrency(cur);
                              setCurrencyDropdownOpen(false);
                            }}
                            className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-[#f4f2ff] text-[#2c2c54] font-semibold'
                                : 'text-[#5a527a] hover:bg-[#faf9ff] hover:text-[#2c2c54]'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="min-w-[40px] h-7 px-2 rounded-full bg-[#f2f0fa] text-[#2c2c54] text-[11px] font-bold leading-none whitespace-nowrap flex items-center justify-center shrink-0">
                                {cur.symbol}
                              </span>
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-[#2c2c54] leading-tight">
                                  {cur.code}
                                </div>
                                <div className="text-[10.5px] text-[#7c749d] truncate">
                                  {cur.name}
                                </div>
                              </div>
                            </div>
                            {isSelected && (
                              <HiOutlineCheck className="w-4 h-4 shrink-0 text-[#2c2c54]" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            <Link
              to="/wishlist"
              onMouseEnter={() => {
                if (isAuthenticated) prefetchWishlist();
              }}
              onFocus={() => {
                if (isAuthenticated) prefetchWishlist();
              }}
              className="relative inline-flex items-center justify-center p-1 text-current hover:opacity-75 transition"
              title="Wishlist"
              aria-label={`Wishlist, ${counts.wishlistCount} items`}
            >
              <HiOutlineHeart className="h-[20px] w-[20px]" />
              {counts.wishlistCount > 0 && (
                <span className="absolute -top-1 -right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#e11d48] text-white text-[9px] font-bold leading-none flex items-center justify-center shadow-xs ring-2 ring-white">
                  {counts.wishlistCount > 99 ? '99+' : counts.wishlistCount}
                </span>
              )}
            </Link>

            <Link
              to="/cart"
              onMouseEnter={() => {
                if (isAuthenticated) prefetchCart();
              }}
              onFocus={() => {
                if (isAuthenticated) prefetchCart();
              }}
              className="relative inline-flex items-center justify-center p-1 text-current hover:opacity-75 transition"
              title="Shopping Bag"
              aria-label={`Shopping Bag, ${counts.cartCount} items`}
            >
              <HiOutlineShoppingBag className="h-[20px] w-[20px]" />
              <span
                style={{
                  backgroundColor: 'var(--fc-accent, #2c2c54)',
                  color: 'var(--fc-accent-text, #ffffff)',
                }}
                className="absolute -top-1 -right-1.5 min-w-[16px] h-4 px-1 rounded-full text-[9px] font-bold leading-none flex items-center justify-center shadow-xs ring-2 ring-white"
              >
                {counts.cartCount > 99 ? '99+' : counts.cartCount}
              </span>
            </Link>

            <div className="group relative">
              <Link
                to={isAuthenticated ? '/profile' : '/login'}
                className="flex items-center gap-1.5 p-1 text-current hover:opacity-75 transition"
                title={isAuthenticated ? user?.profile?.firstName || 'Account' : 'Sign In'}
                aria-label="Account"
              >
                {isAuthenticated ? (
                  <span
                    style={{
                      backgroundColor: 'var(--fc-accent, #2c2c54)',
                      color: 'var(--fc-accent-text, #ffffff)',
                    }}
                    className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full text-[11px] sm:text-xs font-bold uppercase shadow-xs"
                  >
                    {(user?.profile?.firstName || user?.auth?.email || 'U').charAt(0)}
                  </span>
                ) : (
                  <HiOutlineUser className="h-[20px] w-[20px]" />
                )}
              </Link>

              <div className="hidden md:block pointer-events-none opacity-0 group-hover:pointer-events-auto group-hover:opacity-100 absolute right-0 top-full pt-2.5 z-50 transition duration-150">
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
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#dcd7f3] bg-[#f4f2ff] text-lg font-bold text-[#2c2c54] uppercase shadow-2xs">
                          {(user?.profile?.firstName || user?.auth?.email || 'U').charAt(0)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold tracking-tight text-[#2c2c54]">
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
                          className="group/item flex items-center justify-between rounded-xl px-3 py-2.5 text-[#2c2c54] hover:bg-[#f7f5ff] transition-colors"
                        >
                          <div className="flex items-center gap-3">
                            <HiOutlineUser className="h-[18px] w-[18px] text-[#5a527a] group-hover/item:text-[#2c2c54] transition-colors" />
                            <span className="text-[13px] font-medium">My Account &amp; Orders</span>
                          </div>
                          <HiOutlineChevronRight className="h-3.5 w-3.5 text-[#8d86aa] group-hover/item:text-[#2c2c54] group-hover/item:translate-x-0.5 transition-all" />
                        </Link>

                        <Link
                          to="/profile?tab=orders"
                          className="group/item flex items-center justify-between rounded-xl px-3 py-2.5 text-[#2c2c54] hover:bg-[#f7f5ff] transition-colors"
                        >
                          <div className="flex items-center gap-3">
                            <HiOutlineCube className="h-[18px] w-[18px] text-[#5a527a] group-hover/item:text-[#2c2c54] transition-colors" />
                            <span className="text-[13px] font-medium">Orders</span>
                          </div>
                          <HiOutlineChevronRight className="h-3.5 w-3.5 text-[#8d86aa] group-hover/item:text-[#2c2c54] group-hover/item:translate-x-0.5 transition-all" />
                        </Link>

                        <Link
                          to="/profile?tab=addresses"
                          className="group/item flex items-center justify-between rounded-xl px-3 py-2.5 text-[#2c2c54] hover:bg-[#f7f5ff] transition-colors"
                        >
                          <div className="flex items-center gap-3">
                            <HiOutlineLocationMarker className="h-[18px] w-[18px] text-[#5a527a] group-hover/item:text-[#2c2c54] transition-colors" />
                            <span className="text-[13px] font-medium">Addresses</span>
                          </div>
                          <HiOutlineChevronRight className="h-3.5 w-3.5 text-[#8d86aa] group-hover/item:text-[#2c2c54] group-hover/item:translate-x-0.5 transition-all" />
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
                        className="block rounded-lg px-3 py-2 font-semibold text-[#2c2c54] hover:bg-[#f4f2ff]"
                      >
                        Sign In
                      </Link>
                      <Link
                        to="/register"
                        className="block rounded-lg px-3 py-2 font-medium text-[#2c2c54] hover:bg-[#f4f2ff]"
                      >
                        Create Account
                      </Link>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ─── Row 2: Alabaster Horizontal Category Navigation Bar + Mega Menu ─── */}
      {allNavItems.length > 0 && (
        <nav
          style={{
            backgroundColor: 'var(--fc-nav-bg, #faf9f9)',
            color: 'var(--fc-nav-text, #3a3650)',
          }}
          className="hidden lg:block relative border-b border-black/10 transition-colors"
          onMouseLeave={scheduleMegaClose}
        >
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-center gap-x-5 gap-y-1.5 xl:gap-x-8 px-6 py-2.5">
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
                  className={`relative inline-flex items-center gap-1.5 py-1 text-[11px] font-medium uppercase tracking-[0.11em] transition whitespace-nowrap text-current ${
                    isActive ? 'opacity-100 font-semibold' : 'opacity-85 hover:opacity-100'
                  }`}
                >
                  <span>{item.label}</span>
                  {hasMegaMenu && (
                    <HiOutlineChevronDown
                      className={`h-3 w-3 transition-transform duration-200 ${
                        isActive ? 'rotate-180 opacity-100' : 'opacity-60'
                      }`}
                    />
                  )}
                  {isActive && hasMegaMenu && (
                    <span
                      style={{ backgroundColor: 'var(--fc-accent, #2c2c54)' }}
                      className="absolute -bottom-2.5 left-0 right-0 h-[2px] rounded-full"
                    />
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
            style={{
              backgroundColor: 'var(--fc-megamenu-bg, #ffffff)',
              color: 'var(--fc-megamenu-text, #2c2c54)',
            }}
            className="absolute left-0 right-0 top-full z-50 border-b border-black/10 shadow-[0_24px_48px_-12px_rgba(36,27,82,0.16)] transition-colors"
          >
            <div className="mx-auto flex max-h-[calc(100vh-190px)] max-w-[1360px] items-start justify-between gap-10 overflow-y-auto px-8 py-7">
              {/* Left Columns: Menu Sections & Items */}
              <div className="flex-1 grid grid-cols-2 xl:grid-cols-3 gap-8 divide-x divide-current/15">
                {activeMegaItem.menuSections.length > 0 ? (
                  activeMegaItem.menuSections.map((section, secIdx) => (
                    <div
                      key={section._id || secIdx}
                      className={`space-y-3.5 ${secIdx > 0 ? 'pl-8' : ''}`}
                    >
                      <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] text-current">
                        {section.name}
                      </h3>
                      <ul className="space-y-2.5">
                        {section.menuItems.map((sub) => {
                          const iconUrl = sub.icon?.url || '';
                          return (
                            <li key={sub._id || sub.name}>
                              <Link
                                to={`${activeMegaItem.to}&menuItem=${encodeURIComponent(sub._id || sub.name)}`}
                                onClick={handleNavLinkClick}
                                className="group/sub flex items-center gap-2.5 text-[13px] font-normal text-current opacity-85 hover:opacity-100 transition"
                              >
                                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-current/10">
                                  {iconUrl ? (
                                    <img
                                      src={iconUrl}
                                      alt=""
                                      className="h-3.5 w-3.5 object-contain"
                                    />
                                  ) : (
                                    <span className="text-[10px] text-current">✦</span>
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
                        className="inline-block pt-1 text-[10.5px] font-bold uppercase tracking-[0.16em] text-current border-b border-current/50 pb-0.5 hover:border-current transition"
                      >
                        Explore All →
                      </Link>
                    </div>
                  ))
                ) : (
                  <div className="col-span-2 py-2 space-y-3">
                    <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-current">
                      {activeMegaItem.rawName || activeMegaItem.label}
                    </h3>
                    <p className="text-xs text-current opacity-75 max-w-md">
                      Discover handcrafted {String(activeMegaItem.rawName || activeMegaItem.label).toLowerCase()} curated with certified stones and hallmarked metals.
                    </p>
                    <Link
                      to={activeMegaItem.to}
                      onClick={handleNavLinkClick}
                      className="inline-block text-[11px] font-bold uppercase tracking-[0.16em] text-current border-b border-current/50 pb-0.5 transition"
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
                    const imgUrl = promo.image?.url || '';
                    const promoLink = `${activeMegaItem.to}&promoBanner=${encodeURIComponent(promo._id || pIdx)}`;
                    return (
                      <Link
                        key={promo._id || pIdx}
                        to={promoLink}
                        onClick={handleNavLinkClick}
                        className="group/card flex h-[225px] w-[195px] xl:h-[245px] xl:w-[215px] flex-col overflow-hidden rounded-2xl border border-[#eceaf6] bg-white shadow-xs hover:shadow-lg transition-all duration-300 hover:-translate-y-0.5"
                      >
                        <div className="relative flex-1 min-h-0 overflow-hidden bg-[#faf9f9]">
                          {imgUrl && (
                            <img
                              src={imgUrl}
                              alt={promo.title || activeMegaItem.label}
                              loading="lazy"
                              className="h-full w-full object-cover transition-transform duration-500 group-hover/card:scale-105"
                            />
                          )}
                        </div>
                        <div className="flex items-center justify-between gap-2 border-t border-[#eceaf6] bg-white px-3.5 py-2.5">
                          <span className="line-clamp-1 text-xs font-medium tracking-wide text-[#2c2c54]">
                            {promo.title || activeMegaItem.rawName || activeMegaItem.label}
                          </span>
                          <span className="text-xs text-[#2c2c54]/75 transition-transform duration-300 group-hover/card:translate-x-0.5">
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
        <div className="lg:hidden border-b border-[#eceaf6] bg-white px-4 py-3.5 space-y-3 max-h-[calc(100dvh-4rem)] overflow-y-auto shadow-lg">
          <form
            onSubmit={(e) => {
              setMobileMenuOpen(false);
              handleSearchSubmit(e);
            }}
            className="flex items-center h-10 rounded-full bg-[#f5f4fc] px-3.5 border border-[#dcd8fa]"
          >
            <HiOutlineSearch className="h-4 w-4 text-[#5a527a] shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search jewellery..."
              className="w-full bg-transparent px-2.5 text-sm sm:text-xs text-[#2c2c54] focus:outline-none"
            />
          </form>

          {displayedCategoryPills.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pb-1">
              {displayedCategoryPills.map((cat) => (
                <Link
                  key={`mob-search-${cat.id}`}
                  to={cat.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex items-center gap-1 rounded-full border border-[#e3dff7] bg-white px-3 py-1 text-[11px] font-medium text-[#2c2c54] hover:border-[#2c2c54] transition"
                >
                  <HiOutlineTrendingUp className="h-3 w-3 text-[#2c2c54] shrink-0" />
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
                      <p className="truncate text-xs font-medium text-[#2c2c54]">{title}</p>
                      {price !== undefined && (
                        <p className="text-[11px] font-semibold text-[#2c2c54]">
                          {formatInr(price)}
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
                      className="flex flex-1 items-center gap-1.5 px-2.5 py-2 text-[11.5px] font-medium tracking-wider text-[#2c2c54]"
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
                            isExpanded ? 'rotate-180 text-[#2c2c54]' : ''
                          }`}
                        />
                      </button>
                    )}
                  </div>

                  {hasSections && isExpanded && (
                    <div className="space-y-3 px-3 pb-3 pt-1 border-t border-[#eceaf6] bg-[#faf9ff]/60 rounded-b-lg">
                      {item.menuSections.map((sec, sIdx) => (
                        <div key={sec._id || sIdx} className="space-y-1.5">
                          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#2c2c54]">
                            {sec.name}
                          </p>
                          <div className="grid grid-cols-2 gap-1.5">
                            {sec.menuItems.map((sub) => (
                              <Link
                                key={sub._id || sub.name}
                                to={`${item.to}&menuItem=${encodeURIComponent(sub._id || sub.slug || sub.name)}`}
                                onClick={handleNavLinkClick}
                                className="truncate text-xs text-[#2c2c54]/85 hover:text-[#2c2c54] py-0.5"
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

          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              setAppointmentModalOpen(true);
            }}
            className="flex w-full items-center justify-between rounded-lg border border-[#eceaf6] bg-[#faf9ff] px-3 py-2 text-xs font-semibold uppercase tracking-wider text-[#2c2c54] hover:border-[#2c2c54]/40 transition cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <HiOutlineVideoCamera className="w-4 h-4 text-[#2c2c54]" />
              <span>Book Virtual Appointment</span>
            </span>
            <HiOutlineChevronRight className="h-3.5 w-3.5 text-[#5a527a]" />
          </button>

          {showStoresOnStorefront && (
            <Link
              to="/stores"
              onClick={handleNavLinkClick}
              className="flex items-center justify-between rounded-lg border border-[#eceaf6] bg-[#faf9ff] px-3 py-2 text-xs font-semibold uppercase tracking-wider text-[#2c2c54] hover:border-[#2c2c54]/40 transition"
            >
              <span className="flex items-center gap-2">
                <HiOutlineBuildingStorefront className="w-4 h-4 text-[#2c2c54]" />
                <span>Stores</span>
              </span>
              <HiOutlineChevronRight className="h-3.5 w-3.5 text-[#5a527a]" />
            </Link>
          )}

          <div className="flex items-center gap-2 border-t border-[#eceaf6] pt-3">
            {isAuthenticated ? (
              <>
                <Link
                  to="/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1 rounded-full bg-[#2c2c54] py-2 text-center text-xs font-semibold text-white"
                >
                  My Account
                </Link>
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
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1 rounded-full bg-[#2c2c54] py-2 text-center text-xs font-semibold text-white"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1 rounded-full border border-[#dcd7f3] bg-[#faf9ff] py-2 text-center text-xs font-semibold text-[#2c2c54]"
                >
                  Create Account
                </Link>
              </>
            )}
          </div>
        </div>
      )}

      {/* ─── Virtual Appointment Modal ─── */}
      <VirtualAppointmentModal
        isOpen={appointmentModalOpen}
        onClose={() => setAppointmentModalOpen(false)}
      />
    </header>
  );
}
