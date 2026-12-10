import { useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useCurrency } from '../../contexts/CurrencyContext';
import {
  formatInr,
  getProductDetailPath,
  getProductPrice,
  getProductTitle,
} from '../../../../shared/utils/media';
import ProductCardMedia from '../ProductCardMedia';

const AUTO_SCROLL_PX_PER_SEC = 28;

export default function OurosArtOfCustomJewelry({
  products = [],
  loading = false,
}) {
  useCurrency();
  const trackRef = useRef(null);
  const scrollPosRef = useRef(0);
  const isPausedRef = useRef(false);
  const manualPauseUntilRef = useRef(0);
  const resumeSyncTimerRef = useRef(null);

  const items = useMemo(
    () => (Array.isArray(products) ? products.filter(Boolean) : []),
    [products]
  );

  // Repeat items across two matching halves so the horizontal track can loop seamlessly
  const loopItems = useMemo(() => {
    if (items.length <= 1) return items;
    const base = [...items];
    while (base.length < 6) {
      base.push(...items);
    }
    return [...base, ...base];
  }, [items]);

  const canAutoScroll = !loading && items.length > 1;

  useEffect(() => {
    if (!canAutoScroll) return undefined;
    const el = trackRef.current;
    if (!el) return undefined;

    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
    ) {
      return undefined;
    }

    scrollPosRef.current = el.scrollLeft || 0;
    let lastTime = 0;
    let rafId = 0;

    const tick = (now) => {
      const dt = lastTime ? Math.min(now - lastTime, 64) : 16;
      lastTime = now;

      if (!isPausedRef.current && Date.now() >= manualPauseUntilRef.current) {
        const halfWidth = el.scrollWidth / 2;
        if (halfWidth > el.clientWidth) {
          // Re-sync if user manually dragged or scrolled via trackpad
          if (Math.abs(el.scrollLeft - scrollPosRef.current) > 2.5) {
            scrollPosRef.current = el.scrollLeft;
          }

          scrollPosRef.current += (AUTO_SCROLL_PX_PER_SEC * dt) / 1000;
          if (scrollPosRef.current >= halfWidth) {
            scrollPosRef.current -= halfWidth;
          }
          el.scrollLeft = scrollPosRef.current;
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      if (resumeSyncTimerRef.current) {
        window.clearTimeout(resumeSyncTimerRef.current);
      }
    };
  }, [canAutoScroll, loopItems.length]);

  const scrollTrack = (dir) => {
    const el = trackRef.current;
    if (!el) return;

    manualPauseUntilRef.current = Date.now() + 2600;
    const halfWidth = el.scrollWidth / 2;
    const firstCard = el.querySelector('li');
    const step = firstCard
      ? firstCard.getBoundingClientRect().width + 24
      : Math.max(240, el.clientWidth * 0.32);

    if (items.length > 1 && halfWidth > 0) {
      if (dir < 0 && el.scrollLeft < step) {
        el.scrollLeft += halfWidth;
        scrollPosRef.current = el.scrollLeft;
      } else if (dir > 0 && el.scrollLeft >= halfWidth) {
        el.scrollLeft -= halfWidth;
        scrollPosRef.current = el.scrollLeft;
      }
    }

    el.scrollBy({ left: dir * step, behavior: 'smooth' });

    if (resumeSyncTimerRef.current) {
      window.clearTimeout(resumeSyncTimerRef.current);
    }
    resumeSyncTimerRef.current = window.setTimeout(() => {
      if (!trackRef.current) return;
      const hw = trackRef.current.scrollWidth / 2;
      let nextPos = trackRef.current.scrollLeft;
      if (items.length > 1 && hw > 0 && nextPos >= hw) {
        nextPos -= hw;
        trackRef.current.scrollLeft = nextPos;
      }
      scrollPosRef.current = nextPos;
    }, 550);
  };

  if (!loading && items.length === 0) {
    return null;
  }

  return (
    <section className="w-full bg-white py-[30px] lg:py-[60px]">
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(228px,620px)_1fr] items-start gap-5 lg:gap-0">
        {/* Left Heading Column */}
        <div className="flex flex-col gap-3.5 px-5 lg:pl-[clamp(20px,5vw,70px)] lg:pr-6 pt-2.5 text-center lg:text-left items-center lg:items-start">
          <h2 className="fc-tenor text-[24px] sm:text-[30px] lg:text-[37px] leading-[1.35] lg:leading-[52px] text-[#0A0A0A] uppercase font-normal tracking-[0.01em]">
            The Art of Custom Jewelry
          </h2>
          <Link
            to="/shop?category=collection"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="hidden lg:inline-block text-[20px] tracking-[0.03em] underline underline-offset-4 text-[#0A0A0A] hover:text-[#2c2c54] transition-colors"
          >
            Explore Now
          </Link>
        </div>

        {/* Right Auto-Scrolling Carousel Column */}
        <div
          className="relative min-w-0 px-4 lg:px-0 lg:pr-[48px]"
          onMouseEnter={() => {
            isPausedRef.current = true;
          }}
          onMouseLeave={() => {
            if (trackRef.current) {
              scrollPosRef.current = trackRef.current.scrollLeft;
            }
            isPausedRef.current = false;
          }}
          onTouchStart={() => {
            isPausedRef.current = true;
          }}
          onTouchEnd={() => {
            manualPauseUntilRef.current = Date.now() + 2000;
            if (trackRef.current) {
              scrollPosRef.current = trackRef.current.scrollLeft;
            }
            isPausedRef.current = false;
          }}
        >
          <div className="relative overflow-hidden">
            <ul
              ref={trackRef}
              className="flex gap-4 lg:gap-[clamp(18px,2vw,28px)] overflow-x-auto no-scrollbar m-0 p-0 list-none"
            >
              {loading
                ? Array.from({ length: 4 }).map((_, idx) => (
                    <li
                      key={`skeleton-${idx}`}
                      className="shrink-0 w-[62%] sm:w-[31%] lg:w-[calc((100%-3*clamp(18px,2vw,28px))/3.65)] animate-pulse"
                    >
                      <div className="aspect-square w-full bg-stone-100" />
                      <div className="mt-3.5 h-4 w-4/5 mx-auto bg-stone-100 rounded" />
                      <div className="mt-2 h-4 w-1/3 mx-auto bg-stone-100 rounded" />
                    </li>
                  ))
                : loopItems.map((item, idx) => {
                    const title = getProductTitle(item);
                    const price = getProductPrice(item);
                    return (
                      <li
                        key={`${item._id || item.id || title}-${idx}`}
                        className="shrink-0 w-[62%] sm:w-[31%] lg:w-[calc((100%-3*clamp(18px,2vw,28px))/3.65)]"
                      >
                        <Link
                          to={getProductDetailPath(item)}
                          state={{ previewProduct: item }}
                          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                          className="group flex flex-col items-center text-center gap-2.5 text-[#0A0A0A]"
                        >
                          <span className="relative block aspect-square w-full overflow-hidden bg-white">
                            <ProductCardMedia item={item} title={title} />
                          </span>
                          <span className="text-[13.5px] sm:text-[14.5px] leading-[1.4] text-[#4A5565] line-clamp-2 group-hover:text-[#0A0A0A] transition-colors px-1">
                            {title}
                          </span>
                          {price !== undefined && price !== null && Number(price) > 0 && (
                            <span className="text-[14px] sm:text-[15px] font-semibold text-[#1E1E2F]">
                              From {formatInr(price)}
                            </span>
                          )}
                        </Link>
                      </li>
                    );
                  })}
            </ul>

            {/* Navigation Arrows (Solid Dark Navy Circles matching Reference) */}
            {!loading && items.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => scrollTrack(-1)}
                  aria-label="Previous custom jewelry"
                  className="flex absolute left-2 top-[38%] -translate-y-1/2 z-10 h-9 w-9 items-center justify-center rounded-full bg-[#2c2c54] text-white shadow-md hover:bg-[#1f1f40] active:scale-95 transition cursor-pointer"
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
                  onClick={() => scrollTrack(1)}
                  aria-label="Next custom jewelry"
                  className="flex absolute right-2 top-[38%] -translate-y-1/2 z-10 h-9 w-9 items-center justify-center rounded-full bg-[#2c2c54] text-white shadow-md hover:bg-[#1f1f40] active:scale-95 transition cursor-pointer"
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
              </>
            )}
          </div>

          {/* Mobile / Tablet Explore Now CTA */}
          <div className="lg:hidden flex justify-center mt-6">
            <Link
              to="/shop?category=collection"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="inline-block bg-[#2c2c54] text-white px-[53px] py-[16px] text-[14px] font-normal"
            >
              Explore Now
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
