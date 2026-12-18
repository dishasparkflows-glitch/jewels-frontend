import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  HiOutlineCalendar,
  HiOutlineChevronRight,
  HiOutlineClock,
  HiOutlineExternalLink,
  HiOutlineHome,
  HiOutlineLocationMarker,
  HiOutlineMail,
  HiOutlinePhone
} from 'react-icons/hi';
import { storesAPI } from '../../../shared/api/services';
import Header from '../components/Header';
import Footer from '../components/Footer';
import SEO from '../../../shared/components/SEO';
import { normalizeSeoKeywords } from '../../../shared/utils/seo';

function StateLandmarkIcon({ variant = 0 }) {
  const idx = variant % 4;
  if (idx === 0) {
    return (
      <svg
        className="w-10 h-10 mx-auto"
        viewBox="0 0 48 48"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M8 40h32" />
        <path d="M12 40V22l12-8 12 8v18" />
        <path d="M20 40V29a4 4 0 0 1 8 0v11" />
        <path d="M16 14v-3a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3" />
        <circle cx="24" cy="20" r="1.5" />
      </svg>
    );
  }
  if (idx === 1) {
    return (
      <svg
        className="w-10 h-10 mx-auto"
        viewBox="0 0 48 48"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M6 40h36" />
        <path d="M10 40V20h28v20" />
        <path d="M18 40V28a6 6 0 0 1 12 0v12" />
        <path d="M13 20c0-4 2-6 2-8M35 20c0-4-2-6-2-8M24 20v-7" />
        <circle cx="24" cy="11" r="2" />
      </svg>
    );
  }
  if (idx === 2) {
    return (
      <svg
        className="w-10 h-10 mx-auto"
        viewBox="0 0 48 48"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M7 40h34" />
        <path d="M11 40V18l4-4 4 4v22M29 40V18l4-4 4 4v22" />
        <path d="M19 26h10M19 40V26h10v14" />
        <path d="M22 26v-5a2 2 0 0 1 4 0v5" />
      </svg>
    );
  }
  return (
    <svg
      className="w-10 h-10 mx-auto"
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M8 40h32" />
      <path d="M14 40V16l10-8 10 8v24" />
      <path d="M10 40V25h4M34 25h4v15" />
      <path d="M21 40v-9a3 3 0 0 1 6 0v9" />
      <path d="M24 8V5" />
    </svg>
  );
}

const formatProperText = (value) => {
  const str = String(value || '')
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/\s+[-–—]{1,2}\s+/g, ' — ');
  if (!str) return '';
  return str
    .split(' ')
    .map((word) => {
      if (!word || /^[—–-]+$/.test(word)) return word;
      if (/^([a-zA-Z]\.){2,}$/.test(word)) return word.toUpperCase();
      if (/^[A-Z0-9]{2,4}$/.test(word)) return word;
      if (word === word.toUpperCase() || /^[a-z]/.test(word)) {
        return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
      }
      return word;
    })
    .join(' ');
};

const formatStoreAddress = (loc = {}) => {
  const addr = loc.address || {};
  const rawParts = [
    addr.line1,
    addr.line2,
    addr.landmark,
    loc.area,
    loc.city,
    loc.state
  ];
  const seenTokens = new Set();
  const dedupedParts = [];

  rawParts.forEach((raw) => {
    const cleaned = formatProperText(raw);
    if (!cleaned) return;
    const subTokens = cleaned
      .split(',')
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);

    if (subTokens.length > 0 && subTokens.every((t) => seenTokens.has(t))) {
      return;
    }
    subTokens.forEach((t) => seenTokens.add(t));
    dedupedParts.push(cleaned);
  });

  const baseAddress = dedupedParts.join(', ');
  const pin = String(addr.pincode || '').trim();
  return pin ? `${baseAddress} - ${pin}` : baseAddress;
};

const formatBrandDisplay = (value) => {
  const cleaned = String(value || '')
    .trim()
    .replace(/\s+/g, ' ');
  if (!cleaned) return 'Neirah';
  return cleaned
    .split(' ')
    .map((w) =>
      w === w.toUpperCase()
        ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()
        : formatProperText(w)
    )
    .join(' ');
};

/**
 * Showrooms & Store Locator page for frontend-c displaying active states, cities, and stores.
 */
export default function Stores({ storeSettings }) {
  const brandName = formatBrandDisplay(
    storeSettings?.businessDetails?.companyName || 'NEIRAH'
  );
  const showStoresOnStorefront =
    storeSettings?.featureFlags?.showStoreLocator !== false;
  const [searchParams, setSearchParams] = useSearchParams();

  const [statesSummary, setStatesSummary] = useState({
    totalStores: 0,
    totalStates: 0,
    states: []
  });
  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedState, setSelectedState] = useState(
    searchParams.get('state') || ''
  );
  const [selectedCity, setSelectedCity] = useState(
    searchParams.get('city') || ''
  );
  const [selectedArea, setSelectedArea] = useState(
    searchParams.get('area') || ''
  );

  useEffect(() => {
    if (!showStoresOnStorefront) {
      setLoading(false);
      return undefined;
    }
    let mounted = true;
    const loadData = async () => {
      try {
        setLoading(true);
        const [statesRes, storesRes] = await Promise.all([
          storesAPI.getStates(),
          storesAPI.getLookup()
        ]);
        if (!mounted) return;
        const summaryData = statesRes.data?.data || {
          totalStores: 0,
          totalStates: 0,
          states: []
        };
        const storesList = Array.isArray(storesRes.data?.data)
          ? storesRes.data.data
          : [];
        setStatesSummary(summaryData);
        setStores(storesList);
      } catch {
        if (mounted) {
          setStatesSummary({ totalStores: 0, totalStates: 0, states: [] });
          setStores([]);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };
    loadData();
    return () => {
      mounted = false;
    };
  }, [showStoresOnStorefront]);

  useEffect(() => {
    const next = new URLSearchParams();
    if (selectedState) next.set('state', selectedState);
    if (selectedCity) next.set('city', selectedCity);
    if (selectedArea) next.set('area', selectedArea);
    setSearchParams(next, { replace: true });
  }, [selectedState, selectedCity, selectedArea, setSearchParams]);

  const activeStateSummary = useMemo(() => {
    if (!selectedState) return null;
    return statesSummary.states.find(
      (s) => s.state.toLowerCase() === selectedState.toLowerCase()
    );
  }, [statesSummary.states, selectedState]);

  const stateCities = useMemo(() => {
    if (!selectedState) return [];
    if (activeStateSummary?.cities?.length > 0) {
      return activeStateSummary.cities;
    }
    const map = new Map();
    stores
      .filter(
        (s) =>
          String(s.location?.state || '').toLowerCase() ===
          selectedState.toLowerCase()
      )
      .forEach((s) => {
        if (!s.location?.city) return;
        const key = s.location.city.toLowerCase();
        if (!map.has(key)) map.set(key, { city: s.location.city, count: 0 });
        map.get(key).count += 1;
      });
    return Array.from(map.values()).sort((a, b) =>
      a.city.localeCompare(b.city)
    );
  }, [selectedState, activeStateSummary, stores]);

  const stateStoreCount = useMemo(() => {
    if (!selectedState) return 0;
    if (activeStateSummary?.count) return activeStateSummary.count;
    return stores.filter(
      (s) =>
        String(s.location?.state || '').toLowerCase() ===
        selectedState.toLowerCase()
    ).length;
  }, [selectedState, activeStateSummary, stores]);

  const filteredStores = useMemo(() => {
    return stores.filter((s) => {
      if (
        selectedState &&
        String(s.location?.state || '').toLowerCase() !==
          selectedState.toLowerCase()
      ) {
        return false;
      }
      if (
        selectedCity &&
        String(s.location?.city || '').toLowerCase() !==
          selectedCity.toLowerCase()
      ) {
        return false;
      }
      if (
        selectedArea &&
        String(s.location?.area || '').toLowerCase() !==
          selectedArea.toLowerCase()
      ) {
        return false;
      }
      return true;
    });
  }, [stores, selectedState, selectedCity, selectedArea]);

  const handleStateCardClick = (stateName) => {
    if (selectedState.toLowerCase() === stateName.toLowerCase()) {
      setSelectedState('');
      setSelectedCity('');
      setSelectedArea('');
    } else {
      setSelectedState(stateName);
      setSelectedCity('');
      setSelectedArea('');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleCityCardClick = (cityName) => {
    if (selectedCity.toLowerCase() === cityName.toLowerCase()) {
      setSelectedCity('');
      setSelectedArea('');
    } else {
      setSelectedCity(cityName);
      setSelectedArea('');
    }
  };

  const handleBackToAllStates = () => {
    setSelectedState('');
    setSelectedCity('');
    setSelectedArea('');
  };

  const hasActiveFilter = Boolean(
    selectedState || selectedCity || selectedArea
  );
  const totalCount = statesSummary.totalStores || stores.length;
  const countryLabel = useMemo(() => {
    const countries = Array.from(
      new Set(stores.map((s) => s.location?.country).filter(Boolean))
    );
    return countries.length === 1 ? countries[0] : 'India';
  }, [stores]);

  return (
    <div className="frontend-c flex flex-col min-h-screen">
      <SEO
        storeSettings={storeSettings}
        title="Our Showrooms"
        description="Visit our fine jewellery showrooms across India for personalized diamond consultations and store appointments."
        keywords={
          normalizeSeoKeywords(
            storeSettings?.seo?.keywords || storeSettings?.seo?.metaKeywords
          ) ||
          'jewellery stores, diamond showroom, store locator, fine jewellery showrooms'
        }
      />
      <Header storeSettings={storeSettings} />

      <main className="flex-1 bg-white pb-16">
        {!showStoresOnStorefront ? (
          <div className="mx-auto max-w-md px-4 py-20 text-center">
            <div className="rounded-3xl border border-[#eceaf6] bg-[#faf9ff] p-8 shadow-sm space-y-3">
              <HiOutlineLocationMarker className="mx-auto h-10 w-10 text-[#2c2c54]" />
              <h1 className="fb-brand-font text-2xl font-medium text-[#2c2c54]">
                Store Locator Unavailable
              </h1>
              <p className="text-sm text-[#5a527a]">
                Our store directory is currently hidden from the storefront.
              </p>
              <Link
                to="/"
                className="mt-2 inline-flex items-center justify-center rounded-full bg-[#2c2c54] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#342874] transition"
              >
                Back to Home
              </Link>
            </div>
          </div>
        ) : (
          <>
            {/* Compact Top Banner & Controls */}
            <section className="border-b border-[#eceaf6] bg-[#faf9ff]">
              <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-4 sm:py-5">
                {selectedState ? (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2.5">
                      <nav
                        aria-label="Breadcrumb"
                        className="flex items-center gap-1.5 text-xs text-[#5a527a]"
                      >
                        <button
                          type="button"
                          onClick={handleBackToAllStates}
                          className="inline-flex items-center gap-1 text-[#2c2c54] hover:underline transition cursor-pointer"
                        >
                          <HiOutlineHome className="w-3.5 h-3.5 text-[#2c2c54]" />
                          <span>{countryLabel}</span>
                        </button>
                        <HiOutlineChevronRight className="w-3.5 h-3.5 text-[#8d86aa]" />
                        {selectedCity ? (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedCity('');
                              setSelectedArea('');
                            }}
                            className="font-medium text-[#5a527a] hover:text-[#2c2c54] hover:underline cursor-pointer"
                          >
                            {formatProperText(selectedState)}
                          </button>
                        ) : (
                          <span className="font-semibold text-[#2c2c54]">
                            {formatProperText(selectedState)}
                          </span>
                        )}
                        {selectedCity && (
                          <>
                            <HiOutlineChevronRight className="w-3.5 h-3.5 text-[#8d86aa]" />
                            <span className="font-semibold text-[#2c2c54]">
                              {formatProperText(selectedCity)}
                            </span>
                          </>
                        )}
                      </nav>

                      <button
                        type="button"
                        onClick={handleBackToAllStates}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#dcd7f3] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#2c2c54] hover:border-[#2c2c54] transition cursor-pointer"
                      >
                        <HiOutlineLocationMarker className="w-3.5 h-3.5 text-[#2c2c54]" />
                        <span>All States</span>
                      </button>
                    </div>

                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h1
                            style={{
                              fontVariantNumeric: 'lining-nums',
                              fontFeatureSettings: '"lnum" 1'
                            }}
                            className="fb-brand-font text-2xl sm:text-[28px] font-medium tracking-[0.01em] text-[#2c2c54] leading-tight"
                          >
                            {selectedCity
                              ? `${formatProperText(selectedCity)} Showrooms`
                              : `${formatProperText(selectedState)} Showrooms`}
                          </h1>
                          <span className="inline-flex items-center rounded-full bg-[#efeaf8] px-2.5 py-0.5 text-[11px] font-semibold text-[#2c2c54]">
                            {filteredStores.length}{' '}
                            {filteredStores.length === 1 ? 'Store' : 'Stores'}
                          </span>
                        </div>
                        <p className="text-xs text-[#5a527a] mt-1">
                          Select a city filter or connect directly with our
                          showroom team for private consultations.
                        </p>
                      </div>

                      {stateCities.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          {stateCities.length > 1 && (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedCity('');
                                setSelectedArea('');
                              }}
                              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                                !selectedCity
                                  ? 'border-[#2c2c54] bg-[#2c2c54] text-white'
                                  : 'border-[#dcd7f3] bg-white text-[#2c2c54] hover:border-[#2c2c54]'
                              }`}
                            >
                              All Cities ({stateStoreCount})
                            </button>
                          )}
                          {stateCities.map((c) => {
                            const isSelected =
                              selectedCity.toLowerCase() ===
                                c.city.toLowerCase() ||
                              (stateCities.length === 1 && !selectedCity);
                            return (
                              <button
                                key={c.city}
                                type="button"
                                onClick={() => handleCityCardClick(c.city)}
                                className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                                  isSelected
                                    ? 'border-[#2c2c54] bg-[#2c2c54] text-white'
                                    : 'border-[#dcd7f3] bg-white text-[#2c2c54] hover:border-[#2c2c54]'
                                }`}
                              >
                                {formatProperText(c.city)} ({c.count})
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-2 sm:py-3 space-y-1.5">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#2c2c54]">
                      Showrooms
                    </p>
                    <h1
                      style={{
                        fontVariantNumeric: 'lining-nums',
                        fontFeatureSettings: '"lnum" 1'
                      }}
                      className="fb-brand-font text-2xl sm:text-[32px] font-medium tracking-[0.01em] text-[#2c2c54] leading-tight"
                    >
                      Explore Our {totalCount} {brandName}{' '}
                      {totalCount === 1 ? 'Store' : 'Stores'} Across{' '}
                      {countryLabel}
                    </h1>
                    <p className="mx-auto max-w-xl text-xs sm:text-[13px] text-[#5a527a]">
                      Select a state below to view showroom addresses, hours,
                      and private consultation options.
                    </p>
                  </div>
                )}
              </div>
            </section>

            {/* States Grid (Only when no state filter active) */}
            {!selectedState && (
              <section className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 pt-6 pb-4">
                {loading ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5 sm:gap-4">
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <div
                        key={idx}
                        className="h-[154px] rounded-2xl border border-[#eceaf6] bg-[#faf9ff] animate-pulse"
                      />
                    ))}
                  </div>
                ) : statesSummary.states.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5 sm:gap-4">
                    {statesSummary.states.map((st, idx) => {
                      const iconUrl =
                        st.stateIcon?.url ||
                        (typeof st.stateIcon === 'string' ? st.stateIcon : '');
                      return (
                        <button
                          key={st.state}
                          type="button"
                          onClick={() => handleStateCardClick(st.state)}
                          className="group h-[154px] p-4 rounded-2xl border border-[#eceaf6] bg-white hover:border-[#2c2c54]/60 shadow-2xs hover:shadow-md flex flex-col items-center justify-between text-center transition-all hover:-translate-y-0.5 cursor-pointer"
                        >
                          <div className="w-14 h-14 rounded-xl border border-[#eceaf6] bg-[#faf9ff] text-[#2c2c54] flex items-center justify-center shrink-0 transition-transform group-hover:scale-105">
                            {iconUrl ? (
                              <img
                                src={iconUrl}
                                alt={st.state}
                                className="w-10 h-10 object-contain mx-auto"
                              />
                            ) : (
                              <StateLandmarkIcon variant={idx} />
                            )}
                          </div>
                          <div className="w-full pt-1">
                            <h2 className="text-xs sm:text-[13px] font-semibold text-[#2c2c54] truncate">
                              {formatProperText(st.state)}
                            </h2>
                            <p className="text-[11px] text-[#5a527a] mt-0.5 font-medium">
                              {st.count} {st.count === 1 ? 'Store' : 'Stores'}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="mx-auto max-w-md py-14 text-center rounded-3xl border border-[#eceaf6] bg-[#faf9ff] p-8 space-y-3">
                    <HiOutlineLocationMarker className="w-10 h-10 mx-auto text-[#2c2c54]/70" />
                    <h2 className="fb-brand-font text-xl font-medium text-[#2c2c54]">
                      No Stores Found
                    </h2>
                    <p className="text-sm text-[#5a527a]">
                      Explore our curated jewellery collection online.
                    </p>
                    <Link
                      to="/shop"
                      className="inline-flex items-center justify-center rounded-full bg-[#2c2c54] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#342874] transition"
                    >
                      Explore Jewellery
                    </Link>
                  </div>
                )}
              </section>
            )}

            {/* Showrooms 2-Column Grid */}
            {hasActiveFilter && (
              <section
                id="fb-stores-listing"
                className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 pt-5 sm:pt-6"
              >
                {loading ? (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
                    {Array.from({ length: 4 }).map((_, i) => (
                      <div
                        key={i}
                        className="h-56 rounded-2xl border border-[#eceaf6] bg-[#faf9ff] animate-pulse"
                      />
                    ))}
                  </div>
                ) : filteredStores.length === 0 ? (
                  <div className="py-12 text-center space-y-3 rounded-2xl border border-[#eceaf6] bg-[#faf9ff] p-8">
                    <HiOutlineLocationMarker className="w-10 h-10 mx-auto text-[#2c2c54]/60" />
                    <h3 className="fb-brand-font text-xl font-medium text-[#2c2c54]">
                      No stores found
                    </h3>
                    <p className="text-xs sm:text-sm text-[#5a527a]">
                      No showrooms matched your current selection.
                    </p>
                    <button
                      type="button"
                      onClick={handleBackToAllStates}
                      className="rounded-full border border-[#dcd7f3] bg-white px-5 py-2 text-xs font-semibold text-[#2c2c54] hover:border-[#2c2c54] transition cursor-pointer"
                    >
                      View All States
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
                    {filteredStores.map((store) => {
                      const loc = store.location || {};
                      const addr = loc.address || {};
                      const contact = store.contact || {};
                      const displayName = formatProperText(store.name);
                      const displayArea = formatProperText(loc.area);
                      const displayCity = formatProperText(loc.city);
                      const fullAddress = formatStoreAddress(loc);
                      const imgSrc = store.image?.url || '';
                      const directionsHref =
                        loc.mapUrl ||
                        `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                          [
                            displayName,
                            addr.line1,
                            addr.line2,
                            loc.area,
                            loc.city,
                            loc.state,
                            addr.pincode
                          ]
                            .filter(Boolean)
                            .join(', ')
                        )}`;

                      return (
                        <article
                          key={store._id}
                          className="flex flex-col justify-between rounded-2xl border border-[#eceaf6] bg-white shadow-2xs hover:shadow-md hover:border-[#d5ceee] transition-all p-4 sm:p-5 gap-4"
                        >
                          <div className="space-y-3.5">
                            {/* Card Header: Photo thumbnail or refined monogram + Location Pill & Store Name */}
                            <div className="flex items-start gap-3.5">
                              {imgSrc ? (
                                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden border border-[#eceaf6] shrink-0 bg-[#faf9ff]">
                                  <img
                                    src={imgSrc}
                                    alt={displayName}
                                    className="w-full h-full object-cover"
                                    loading="lazy"
                                  />
                                </div>
                              ) : (
                                <div className="w-12 h-12 rounded-xl border border-[#eceaf6] bg-[#faf9ff] text-[#2c2c54] flex items-center justify-center shrink-0">
                                  <HiOutlineLocationMarker className="w-5 h-5" />
                                </div>
                              )}

                              <div className="min-w-0 flex-1 space-y-1">
                                {(displayArea || displayCity) && (
                                  <span className="inline-block rounded-full bg-[#f2f0fa] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest text-[#2c2c54]">
                                    {[displayArea, displayCity]
                                      .filter(Boolean)
                                      .join(' • ')}
                                  </span>
                                )}
                                <h2 className="fb-editorial-font text-[17px] sm:text-[18.5px] font-semibold tracking-[-0.01em] text-[#2c2c54] leading-snug">
                                  {displayName}
                                </h2>
                              </div>
                            </div>

                            {/* Store Metadata */}
                            <div className="space-y-2 text-xs sm:text-[13px] text-[#5a527a] leading-relaxed">
                              {fullAddress && (
                                <div className="flex items-start gap-2">
                                  <HiOutlineLocationMarker className="w-4 h-4 shrink-0 mt-0.5 text-[#2c2c54]" />
                                  <span>{fullAddress}</span>
                                </div>
                              )}
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-0.5">
                                {store.timings && (
                                  <div className="flex items-center gap-2 sm:col-span-2">
                                    <HiOutlineClock className="w-4 h-4 shrink-0 text-[#2c2c54]" />
                                    <span>{store.timings}</span>
                                  </div>
                                )}
                                {contact.phone && (
                                  <div className="flex items-center gap-2">
                                    <HiOutlinePhone className="w-4 h-4 shrink-0 text-[#2c2c54]" />
                                    <a
                                      href={`tel:${contact.phone.replace(/[^+\d]/g, '')}`}
                                      className="font-semibold text-[#2c2c54] hover:underline"
                                    >
                                      {contact.phone}
                                    </a>
                                  </div>
                                )}
                                {contact.email && (
                                  <div className="flex items-center gap-2 min-w-0">
                                    <HiOutlineMail className="w-4 h-4 shrink-0 text-[#2c2c54]" />
                                    <a
                                      href={`mailto:${contact.email.toLowerCase()}`}
                                      className="font-medium text-[#2c2c54] hover:underline truncate"
                                    >
                                      {contact.email.toLowerCase()}
                                    </a>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Card Footer Actions */}
                          <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2.5 pt-3 border-t border-[#f0eef9]">
                            <a
                              href={directionsHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="min-h-[38px] py-2 px-3 inline-flex items-center justify-center gap-1.5 rounded-full bg-[#2c2c54] text-white text-xs font-semibold hover:bg-[#342874] transition whitespace-nowrap"
                            >
                              <HiOutlineExternalLink className="w-3.5 h-3.5 shrink-0" />
                              <span>Get Directions</span>
                            </a>

                            <button
                              type="button"
                              onClick={() =>
                                window.dispatchEvent(
                                  new CustomEvent('open-virtual-appointment')
                                )
                              }
                              className="min-h-[38px] py-2 px-3 inline-flex items-center justify-center gap-1.5 rounded-full border border-[#dcd7f3] bg-white text-[#2c2c54] text-xs font-semibold hover:bg-[#faf9ff] hover:border-[#2c2c54] transition whitespace-nowrap cursor-pointer"
                            >
                              <HiOutlineCalendar className="w-3.5 h-3.5 shrink-0 text-[#2c2c54]" />
                              <span>Book Visit</span>
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            )}
          </>
        )}
      </main>

      <Footer storeSettings={storeSettings} />
    </div>
  );
}
