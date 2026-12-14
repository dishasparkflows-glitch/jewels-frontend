import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { productsAPI } from '../../../../shared/api/services';
import { useCurrency } from '../../contexts/CurrencyContext';
import {
  formatInr,
  getProductDetailPath,
  getProductPrice,
  getProductTitle,
} from '../../../../shared/utils/media';
import ProductCardMedia from '../ProductCardMedia';

const FEATURE_IMAGE =
  'https://www.ourosjewels.com/cdn/shop/files/Gemstone_Jewelry-01.webp?v=1791552453&width=900';

export default function GemstoneShowcase({ gemstoneTypes = [] }) {
  useCurrency();
  const [activeIdx, setActiveIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [productsByTab, setProductsByTab] = useState({});
  const [loadingTabKey, setLoadingTabKey] = useState('');
  const [tabScroll, setTabScroll] = useState({ hasOverflow: false, canLeft: false, canRight: false });
  const fetchedTabsRef = useRef(new Set());
  const trackRef = useRef(null);
  const tabListRef = useRef(null);

  const tabs = useMemo(() => {
    const list = Array.isArray(gemstoneTypes)
      ? gemstoneTypes.filter((gt) => gt && gt.name && Number(gt.productCount) > 0)
      : [];
    return list.map((gt) => {
      const slug = gt.slug || gt.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      return {
        key: String(gt._id || slug || gt.name),
        label: gt.name,
        slug,
        iconUrl: gt.image?.url || gt.swatchImage?.url || '',
        href: `/shop?gemstone=${encodeURIComponent(slug || gt.name)}`,
        productCount: Number(gt.productCount),
      };
    });
  }, [gemstoneTypes]);

  useEffect(() => {
    setActiveIdx(0);
    fetchedTabsRef.current = new Set();
    setProductsByTab({});
  }, [tabs.length]);

  const safeIdx = activeIdx < tabs.length ? activeIdx : 0;
  const activeTab = tabs[safeIdx] || null;

  useEffect(() => {
    if (paused || tabs.length <= 1) return undefined;
    const timer = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % tabs.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [paused, tabs.length]);

  useEffect(() => {
    if (trackRef.current) {
      trackRef.current.scrollLeft = 0;
    }
  }, [safeIdx]);

  useEffect(() => {
    const tabKey = activeTab?.key;
    const gemstoneQuery = activeTab?.slug || activeTab?.label;
    if (!tabKey || !gemstoneQuery) return undefined;
    if (fetchedTabsRef.current.has(tabKey)) return undefined;

    fetchedTabsRef.current.add(tabKey);
    let active = true;
    setLoadingTabKey(tabKey);
    productsAPI
      .getAll({ gemstone: gemstoneQuery, limit: 4 })
      .then((res) => {
        if (!active) return;
        const payload = res?.data?.data ?? res?.data;
        const list = Array.isArray(payload)
          ? payload
          : Array.isArray(payload?.items)
          ? payload.items
          : Array.isArray(payload?.products)
          ? payload.products
          : [];
        setProductsByTab((prev) => ({ ...prev, [tabKey]: list.slice(0, 4) }));
      })
      .catch(() => {
        if (active) {
          setProductsByTab((prev) => ({ ...prev, [tabKey]: [] }));
        }
      })
      .finally(() => {
        if (active) {
          setLoadingTabKey((prev) => (prev === tabKey ? '' : prev));
        }
      });

    return () => {
      active = false;
    };
  }, [activeTab?.key, activeTab?.slug, activeTab?.label]);

  useEffect(() => {
    const updateTabScroll = () => {
      const el = tabListRef.current;
      if (!el) {
        setTabScroll({ hasOverflow: false, canLeft: false, canRight: false });
        return;
      }
      const maxScroll = el.scrollWidth - el.clientWidth;
      setTabScroll({
        hasOverflow: maxScroll > 4,
        canLeft: el.scrollLeft > 4,
        canRight: maxScroll > 4 && el.scrollLeft < maxScroll - 4,
      });
    };

    const raf = window.requestAnimationFrame(updateTabScroll);
    const el = tabListRef.current;
    el?.addEventListener('scroll', updateTabScroll, { passive: true });
    window.addEventListener('resize', updateTabScroll);
    return () => {
      window.cancelAnimationFrame(raf);
      el?.removeEventListener('scroll', updateTabScroll);
      window.removeEventListener('resize', updateTabScroll);
    };
  }, [tabs.length]);

  if (tabs.length === 0) {
    return null;
  }

  const scrollTabs = (dir) => {
    const el = tabListRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * 240, behavior: 'smooth' });
  };

  const scrollCards = (dir) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.72, behavior: 'smooth' });
  };

  const liveItems = productsByTab[activeTab.key];
  const isLoadingTab =
    loadingTabKey === activeTab.key || liveItems === undefined;
  const displayItems = Array.isArray(liveItems) ? liveItems : [];

  return (
    <section
      className="bg-white mx-auto max-w-[1800px] px-4 sm:px-5 lg:px-[60px] pt-[30px] sm:pt-[40px] lg:pt-[60px] pb-[15px] lg:pb-0 text-[#1c1c22]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-7">
        <h2 className="fc-tenor text-[22px] sm:text-[30px] font-normal uppercase tracking-[0.08em] text-[#0A0A0A] shrink-0">
          Gemstone Collection
        </h2>

        <div className="relative flex items-center gap-1.5 min-w-0 max-w-full lg:max-w-[66%]">
          {tabScroll.hasOverflow && (
            <button
              type="button"
              disabled={!tabScroll.canLeft}
              onClick={() => scrollTabs(-1)}
              aria-label="Scroll gemstone types left"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-stone-200 bg-white text-[#2C2C54] hover:border-[#2C2C54] disabled:opacity-30 disabled:cursor-default transition-colors cursor-pointer"
            >
              <svg viewBox="0 0 24 24" fill="none" className="h-3.5 w-3.5">
                <path d="M15 18L9 12L15 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          )}

          <div
            ref={tabListRef}
            className="flex items-center gap-5 sm:gap-7 lg:gap-8 overflow-x-auto no-scrollbar scroll-smooth"
            role="tablist"
            aria-label="Gemstone types"
          >
            {tabs.map((tab, idx) => {
              const isActive = idx === safeIdx;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => {
                    setActiveIdx(idx);
                    setPaused(true);
                  }}
                  className={`relative shrink-0 inline-flex items-center gap-2 bg-transparent border-0 pt-1 pb-2.5 text-[14px] sm:text-[17px] font-normal uppercase tracking-[0.11em] whitespace-nowrap cursor-pointer transition-colors after:content-[''] after:absolute after:bottom-0 after:left-0 after:h-[2px] after:bg-[#2c2c54] after:transition-all after:duration-400 ${
                    isActive
                      ? 'text-[#1c1c22] after:w-full'
                      : 'text-[#2C2C54] hover:text-[#1c1c22] after:w-0'
                  }`}
                >
                  {tab.iconUrl && (
                    <img
                      src={tab.iconUrl}
                      alt=""
                      loading="lazy"
                      className="w-4 h-4 object-contain shrink-0"
                    />
                  )}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {tabScroll.hasOverflow && (
            <button
              type="button"
              disabled={!tabScroll.canRight}
              onClick={() => scrollTabs(1)}
              aria-label="Scroll gemstone types right"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-stone-200 bg-white text-[#2C2C54] hover:border-[#2C2C54] disabled:opacity-30 disabled:cursor-default transition-colors cursor-pointer"
            >
              <svg viewBox="0 0 24 24" fill="none" className="h-3.5 w-3.5">
                <path d="M9 6L15 12L9 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Body Grid: Left Sticky Feature Banner + Right Dynamic Product Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-[minmax(156px,260px)_minmax(0,1fr)] lg:grid-cols-[minmax(240px,320px)_minmax(0,1fr)] gap-6 xl:gap-[30px] items-stretch">
        {/* Sticky Left Feature Image (Hidden < 640px; shown as first slide on mobile) */}
        <div className="hidden sm:block relative rounded-[2px] overflow-hidden min-h-[220px] lg:min-h-[400px] bg-[#111]">
          <img
            src={FEATURE_IMAGE}
            alt="Gemstone Collection"
            loading="lazy"
            className="absolute inset-0 w-full h-full object-cover block"
          />
          <Link
            to={activeTab.href}
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="absolute top-[83%] left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white text-[#2C2C54] text-[15px] lg:text-[16px] font-medium px-[32px] lg:px-[41px] py-[10px] whitespace-nowrap z-10 overflow-hidden transition-colors duration-400 hover:text-white before:content-[''] before:absolute before:inset-0 before:bg-[#2C2C45] before:-translate-x-full before:transition-transform before:duration-400 hover:before:translate-x-0 before:-z-10"
          >
            View Products
          </Link>
        </div>

        {/* Right Product Cards Track */}
        <div className="relative min-w-0 overflow-hidden">
          <button
            type="button"
            onClick={() => scrollCards(-1)}
            aria-label="Previous gemstone products"
            className="lg:hidden absolute left-1.5 top-[38%] -translate-y-1/2 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-[#2C2C54] text-white cursor-pointer shadow-md"
          >
            <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4">
              <path
                d="M15 18L9 12L15 6"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => scrollCards(1)}
            aria-label="Next gemstone products"
            className="lg:hidden absolute right-1.5 top-[38%] -translate-y-1/2 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-[#2C2C54] text-white cursor-pointer shadow-md"
          >
            <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4">
              <path
                d="M9 6L15 12L9 18"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>

          <div
            key={activeTab.key}
            ref={trackRef}
            className="fc-tab-grid-enter flex lg:grid lg:grid-cols-4 gap-3 sm:gap-[22px] lg:gap-[27px] xl:gap-[30px] overflow-x-auto lg:overflow-visible snap-x snap-mandatory no-scrollbar pb-1"
          >
            {/* Mobile-only First Slide Banner */}
            <div className="sm:hidden relative shrink-0 w-[calc((100%-12px)/2)] aspect-[4/5] bg-[#111] overflow-hidden snap-start">
              <img
                src={FEATURE_IMAGE}
                alt={activeTab.label}
                loading="lazy"
                className="w-full h-full object-cover block"
              />
              <Link
                to={activeTab.href}
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[calc(100%-16px)] bg-white text-[#2C2C54] text-[11px] font-medium py-2 px-1.5 text-center"
              >
                View Products
              </Link>
            </div>

            {isLoadingTab
              ? Array.from({ length: 4 }).map((_, idx) => (
                  <div
                    key={`skeleton-${idx}`}
                    className="shrink-0 w-[calc((100%-12px)/2)] sm:w-[210px] lg:w-auto snap-start flex flex-col gap-2.5 sm:gap-3 animate-pulse"
                  >
                    <div className="w-full aspect-square bg-[#f5f4f2]" />
                    <div className="h-4 w-4/5 bg-stone-100 rounded" />
                    <div className="h-4 w-1/3 bg-stone-100 rounded" />
                  </div>
                ))
              : displayItems.length > 0
              ? displayItems.map((item, idx) => {
                  const title = getProductTitle(item);
                  const price = getProductPrice(item);
                  return (
                    <Link
                      key={item._id || item.id || `${title}-${idx}`}
                      to={getProductDetailPath(item)}
                      state={{ previewProduct: item }}
                      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                      className="group shrink-0 w-[calc((100%-12px)/2)] sm:w-[210px] lg:w-auto snap-start flex flex-col gap-2 sm:gap-3 text-[#1c1c22]"
                    >
                      <span className="relative block w-full aspect-square bg-[#f5f4f2] overflow-hidden">
                        <ProductCardMedia item={item} title={title} />
                      </span>
                      <span className="text-[13px] sm:text-[16px] leading-[1.38] text-[#4A5565] font-normal line-clamp-2">
                        {title}
                      </span>
                      {price !== undefined && price !== null && Number(price) > 0 && (
                        <span className="text-[13.5px] sm:text-[18px] font-semibold text-[#4A5565]">
                          {formatInr(price)}
                        </span>
                      )}
                    </Link>
                  );
                })
              : (
                <div className="col-span-4 w-full min-h-[240px] flex flex-col items-center justify-center border border-stone-200/80 bg-[#faf9f7] px-6 py-10 text-center">
                  <p className="text-sm sm:text-base text-stone-600">
                    No products available for <span className="font-medium text-stone-900">{activeTab.label}</span> yet.
                  </p>
                  <Link
                    to="/shop"
                    onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                    className="mt-4 inline-block border border-[#2C2C54] px-6 py-2 text-xs uppercase tracking-[0.14em] text-[#2C2C54] hover:bg-[#2C2C54] hover:text-white transition-colors"
                  >
                    Browse All Jewelry
                  </Link>
                </div>
              )}
          </div>
        </div>
      </div>
    </section>
  );
}
