import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  HiOutlineLocationMarker,
  HiOutlineSearch,
  HiOutlineHeart,
  HiOutlineUser,
  HiOutlineShoppingBag,
  HiOutlineMenu,
  HiOutlineX,
  HiOutlineSparkles,
} from 'react-icons/hi';
import { categoriesAPI } from '../../../shared/api/services';

const PINCODE_STORAGE_KEY = 'neirah_fb_pincode_v1';

export default function Header({ storeSettings }) {
  const navigate = useNavigate();
  const [navCategories, setNavCategories] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [pincodeModalOpen, setPincodeModalOpen] = useState(false);
  const [pincode, setPincode] = useState(() => {
    try {
      return localStorage.getItem(PINCODE_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [pincodeInput, setPincodeInput] = useState(pincode);

  useEffect(() => {
    let active = true;
    categoriesAPI
      .getNavigation()
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res?.data?.data) ? res.data.data : [];
        if (list.length > 0) {
          setNavCategories(list);
        } else {
          return categoriesAPI.getLookup({ status: 'active' }).then((lookupRes) => {
            if (!active) return;
            const fallback = Array.isArray(lookupRes?.data?.data) ? lookupRes.data.data : [];
            setNavCategories(fallback);
          });
        }
      })
      .catch(() => {
        categoriesAPI
          .getLookup({ status: 'active' })
          .then((lookupRes) => {
            if (!active) return;
            const fallback = Array.isArray(lookupRes?.data?.data) ? lookupRes.data.data : [];
            setNavCategories(fallback);
          })
          .catch(() => {});
      });

    return () => {
      active = false;
    };
  }, []);

  const brandName = (storeSettings?.businessDetails?.companyName || 'NEIRAH').toUpperCase();

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/shop?search=${encodeURIComponent(q)}` : '/shop');
  };

  const handleSavePincode = (e) => {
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
    setPincodeModalOpen(false);
  };

  // Top navigation items from backend categories + static luxury links
  const categoryLinks = navCategories.slice(0, 7).map((cat, idx) => ({
    id: cat._id || cat.slug || idx,
    label: String(cat.name || '').toUpperCase(),
    to: `/shop?category=${encodeURIComponent(cat.slug || cat._id)}`,
    isNew: idx === 0,
    children: Array.isArray(cat.children) ? cat.children : [],
  }));

  const staticSuffixLinks = [
    { id: 'all-jewellery', label: 'ALL JEWELLERY', to: '/shop' },
    { id: 'collections', label: 'COLLECTIONS', to: '/shop?view=collections' },
    { id: 'gifts', label: 'GIFTS', to: '/shop?tag=gifts' },
    { id: 'locate-store', label: 'LOCATE OUR STORE', to: '/stores' },
  ];

  const allNavItems = [...categoryLinks, ...staticSuffixLinks];

  return (
    <header className="sticky top-0 z-40 w-full shadow-2xs">
      {/* ─── Row 1: Lavender Brand & Utility Header ─── */}
      <div className="bg-[#eae8ff] text-[#241b52]">
        <div className="mx-auto flex h-14 sm:h-[62px] max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-10">
          {/* Left: Enter Pincode + Mobile Menu Trigger */}
          <div className="flex items-center gap-2.5 min-w-0">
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
            className="fb-brand-font shrink-0 text-xl sm:text-[28px] font-medium tracking-[0.22em] text-[#241b52] select-none"
          >
            {brandName}
          </Link>

          {/* Right: Search Pill + Action Icons */}
          <div className="flex items-center gap-3 sm:gap-4">
            <form
              onSubmit={handleSearchSubmit}
              className="hidden md:flex items-center h-9 w-56 lg:w-64 rounded-full bg-white px-3.5 border border-[#dcd8fa] focus-within:border-[#241b52]/40 shadow-2xs transition"
            >
              <HiOutlineSearch className="h-4 w-4 text-[#5a527a] shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search jewellery..."
                className="w-full bg-transparent px-2.5 text-xs text-[#241b52] placeholder:text-[#8d86aa] focus:outline-none"
              />
              <button
                type="submit"
                className="text-[#5a527a] hover:text-[#241b52] transition cursor-pointer shrink-0"
                title="Search"
                aria-label="Search"
              >
                <HiOutlineSparkles className="h-4 w-4" />
              </button>
            </form>

            <Link
              to="/shop"
              className="md:hidden p-1 text-[#241b52] hover:opacity-75 transition"
              aria-label="Search"
            >
              <HiOutlineSearch className="h-5 w-5" />
            </Link>

            <Link
              to="/shop?view=wishlist"
              className="p-1 text-[#241b52] hover:opacity-75 transition"
              title="Wishlist"
              aria-label="Wishlist"
            >
              <HiOutlineHeart className="h-[20px] w-[20px]" />
            </Link>

            <Link
              to="/shop?view=account"
              className="p-1 text-[#241b52] hover:opacity-75 transition"
              title="Account"
              aria-label="Account"
            >
              <HiOutlineUser className="h-[20px] w-[20px]" />
            </Link>

            <Link
              to="/shop?view=cart"
              className="p-1 text-[#241b52] hover:opacity-75 transition"
              title="Shopping Bag"
              aria-label="Shopping Bag"
            >
              <HiOutlineShoppingBag className="h-[20px] w-[20px]" />
            </Link>
          </div>
        </div>
      </div>

      {/* ─── Row 2: Crisp White Horizontal Category Navigation Bar ─── */}
      <nav className="hidden lg:block bg-white border-b border-[#eceaf6]">
        <div className="mx-auto flex max-w-[1440px] items-center justify-center gap-5 xl:gap-7 px-6 py-2.5 overflow-x-auto no-scrollbar">
          {allNavItems.map((item) => (
            <div key={item.id} className="group relative shrink-0">
              <Link
                to={item.to}
                className="inline-flex items-center gap-1.5 py-0.5 text-[11.5px] font-medium tracking-[0.06em] text-[#241b52] hover:text-[#6f57d2] transition whitespace-nowrap"
              >
                {item.isNew && (
                  <span className="rounded bg-[#f0b429] px-1.5 py-0.5 text-[9px] font-bold leading-none tracking-wider text-white">
                    NEW
                  </span>
                )}
                <span>{item.label}</span>
              </Link>

              {item.children?.length > 0 && (
                <div className="pointer-events-none opacity-0 group-hover:pointer-events-auto group-hover:opacity-100 absolute left-0 top-full pt-2 z-50 transition duration-150">
                  <div className="min-w-[190px] rounded-xl border border-[#eceaf6] bg-white p-2 shadow-lg">
                    {item.children.map((sub) => (
                      <Link
                        key={sub._id || sub.slug || sub.name}
                        to={`/shop?category=${encodeURIComponent(sub.slug || sub._id)}`}
                        className="block rounded-lg px-3 py-1.5 text-xs font-medium text-[#241b52] hover:bg-[#f4f2ff] transition"
                      >
                        {sub.name}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </nav>

      {/* ─── Mobile Slide-Down Drawer ─── */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-b border-[#eceaf6] bg-white px-4 py-3 space-y-3">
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

          <div className="grid grid-cols-2 gap-1.5">
            {allNavItems.map((item) => (
              <Link
                key={item.id}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-[11px] font-medium tracking-wider text-[#241b52] hover:bg-[#f4f2ff]"
              >
                {item.isNew && (
                  <span className="rounded bg-[#f0b429] px-1 py-0.5 text-[8px] font-bold text-white">
                    NEW
                  </span>
                )}
                <span className="truncate">{item.label}</span>
              </Link>
            ))}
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
              <h3 className="text-sm font-semibold text-[#241b52]">Enter Delivery Pincode</h3>
              <button
                type="button"
                onClick={() => setPincodeModalOpen(false)}
                className="rounded-lg p-1 text-stone-400 hover:bg-stone-100 cursor-pointer"
              >
                <HiOutlineX className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-[#5a527a] mb-3">
              Check delivery availability and nearby store options for your area.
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
                Apply
              </button>
            </form>
          </div>
        </div>
      )}
    </header>
  );
}
