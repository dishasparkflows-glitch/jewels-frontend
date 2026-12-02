import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  HiOutlineChevronLeft,
  HiOutlineChevronRight,
  HiOutlineSparkles,
} from 'react-icons/hi';

function resolveCategoryImage(cat) {
  return (
    cat?.icon?.url ||
    cat?.banner?.url ||
    cat?.promoBanners?.[0]?.image?.url ||
    cat?.image?.url ||
    ''
  );
}

export default function CategoryQuickStrip({ categories = [], loading = false }) {
  const [brokenIds, setBrokenIds] = useState({});
  const [isDragging, setIsDragging] = useState(false);
  const [scrollState, setScrollState] = useState({
    canScrollLeft: false,
    canScrollRight: false,
  });

  const scrollRef = useRef(null);
  const dragStateRef = useRef({
    isDown: false,
    startX: 0,
    scrollLeft: 0,
    hasMoved: false,
  });

  const tiles = useMemo(() => {
    if (!Array.isArray(categories) || categories.length === 0) return [];

    // Build quick-discovery items from categories + any category promoBanners
    const items = [];
    const seen = new Set();

    categories.forEach((cat) => {
      const key = String(cat._id || cat.slug || '');
      if (!key || seen.has(key)) return;
      seen.add(key);

      items.push({
        id: key,
        name: cat.name,
        image: resolveCategoryImage(cat),
        link: `/shop?category=${encodeURIComponent(cat.slug || cat._id)}`,
      });

      if (Array.isArray(cat.promoBanners)) {
        cat.promoBanners.forEach((promo, idx) => {
          const promoTitle = promo?.title?.trim();
          const promoImg = promo?.image?.url;
          if (!promoTitle || !promoImg) return;
          const promoId = `${key}-promo-${promo._id || idx}`;
          if (seen.has(promoTitle.toLowerCase())) return;
          seen.add(promoTitle.toLowerCase());
          items.push({
            id: promoId,
            name: promoTitle,
            image: promoImg,
            link: `/shop?category=${encodeURIComponent(cat.slug || cat._id)}&search=${encodeURIComponent(promoTitle)}`,
          });
        });
      }
    });

    return items;
  }, [categories]);

  const updateScrollState = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const canScrollLeft = el.scrollLeft > 4;
    const canScrollRight = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setScrollState((prev) =>
      prev.canScrollLeft === canScrollLeft && prev.canScrollRight === canScrollRight
        ? prev
        : { canScrollLeft, canScrollRight }
    );
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el || loading || tiles.length === 0) return undefined;

    updateScrollState();
    const rafId = window.requestAnimationFrame(updateScrollState);
    el.addEventListener('scroll', updateScrollState, { passive: true });
    window.addEventListener('resize', updateScrollState);

    let observer;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(updateScrollState);
      observer.observe(el);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      el.removeEventListener('scroll', updateScrollState);
      window.removeEventListener('resize', updateScrollState);
      observer?.disconnect();
    };
  }, [loading, tiles.length, updateScrollState]);

  const scrollByDirection = useCallback((direction) => {
    const el = scrollRef.current;
    if (!el) return;
    const step = Math.max(260, Math.round(el.clientWidth * 0.65));
    el.scrollBy({ left: direction * step, behavior: 'smooth' });
  }, []);

  const handleMouseDown = (e) => {
    const el = scrollRef.current;
    if (!el || e.button !== 0) return;
    dragStateRef.current = {
      isDown: true,
      startX: e.clientX,
      scrollLeft: el.scrollLeft,
      hasMoved: false,
    };
    setIsDragging(true);
  };

  const handleMouseMove = (e) => {
    const el = scrollRef.current;
    if (!el || !dragStateRef.current.isDown) return;
    const delta = e.clientX - dragStateRef.current.startX;
    if (Math.abs(delta) > 5) {
      dragStateRef.current.hasMoved = true;
    }
    if (dragStateRef.current.hasMoved) {
      e.preventDefault();
      el.scrollLeft = dragStateRef.current.scrollLeft - delta;
    }
  };

  const endMouseDrag = () => {
    if (!dragStateRef.current.isDown) return;
    dragStateRef.current.isDown = false;
    setIsDragging(false);
    window.setTimeout(() => {
      dragStateRef.current.hasMoved = false;
    }, 0);
  };

  const handleClickCapture = (e) => {
    if (dragStateRef.current.hasMoved) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  if (loading) {
    return (
      <section className="mx-auto max-w-[1440px] px-3 sm:px-6 lg:px-8 pt-10 pb-4">
        <div className="flex items-center justify-start gap-5 sm:gap-6 overflow-x-auto no-scrollbar py-2 mx-auto w-fit max-w-full">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="flex flex-col items-center gap-2.5 shrink-0">
              <div className="h-24 w-24 sm:h-[110px] sm:w-[110px] lg:h-[116px] lg:w-[116px] rounded-full bg-[#eae8ff]/60 animate-pulse" />
              <div className="h-3.5 w-20 rounded bg-[#eae8ff]/60 animate-pulse" />
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (tiles.length === 0) return null;

  const isScrollable = scrollState.canScrollLeft || scrollState.canScrollRight;

  return (
    <section className="mx-auto max-w-[1440px] px-3 sm:px-6 lg:px-8 pt-10 pb-4">
      <div className="text-center mb-6">
        <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#6f57d2]">
          Explore Fine Jewellery
        </p>
        <h2 className="fb-brand-font text-xl sm:text-2xl font-medium text-[#241b52] mt-0.5">
          Shop By Category
        </h2>
      </div>

      <div className="flex items-start gap-2 sm:gap-3">
        {isScrollable && (
          <button
            type="button"
            onClick={() => scrollByDirection(-1)}
            disabled={!scrollState.canScrollLeft}
            aria-label="Scroll categories left"
            className={`mt-[42px] sm:mt-[49px] lg:mt-[52px] shrink-0 flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-[#eae8ff] bg-white text-[#241b52] shadow-sm transition ${
              scrollState.canScrollLeft
                ? 'hover:border-[#6f57d2] hover:text-[#6f57d2] hover:shadow-md cursor-pointer'
                : 'opacity-35 cursor-not-allowed'
            }`}
          >
            <HiOutlineChevronLeft className="h-4 w-4 sm:h-5 sm:w-5" />
          </button>
        )}

        <div className="min-w-0 flex-1">
          <div
            ref={scrollRef}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={endMouseDrag}
            onMouseLeave={endMouseDrag}
            onClickCapture={handleClickCapture}
            className={`flex items-start justify-start gap-5 sm:gap-6 overflow-x-auto no-scrollbar pt-3 pb-4 px-2 mx-auto w-fit max-w-full select-none ${
              isScrollable ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : ''
            }`}
          >
            {tiles.map((tile) => {
              const isBroken = Boolean(brokenIds[tile.id]) || !tile.image;
              return (
                <Link
                  key={tile.id}
                  to={tile.link}
                  draggable={false}
                  className="group flex flex-col items-center gap-2.5 shrink-0 w-[96px] sm:w-[112px] lg:w-[118px] text-center hover:-translate-y-1 transition-transform duration-300"
                >
                  <div className="fb-shine-card relative h-24 w-24 sm:h-[110px] sm:w-[110px] lg:h-[116px] lg:w-[116px] overflow-hidden rounded-full border-2 border-[#eae8ff] bg-[#f7f6fd] p-1 group-hover:border-[#6f57d2] group-hover:shadow-lg transition-all duration-300">
                    <div className="h-full w-full overflow-hidden rounded-full bg-white flex items-center justify-center">
                      {isBroken ? (
                        <HiOutlineSparkles className="h-7 w-7 text-[#6f57d2]" />
                      ) : (
                        <img
                          src={tile.image}
                          alt={tile.name}
                          draggable={false}
                          onError={() => setBrokenIds((prev) => ({ ...prev, [tile.id]: true }))}
                          className="h-full w-full object-cover group-hover:scale-105 transition duration-500"
                        />
                      )}
                    </div>
                  </div>
                  <span className="text-xs sm:text-[13px] font-medium text-[#241b52] group-hover:text-[#6f57d2] transition line-clamp-2 leading-snug">
                    {tile.name}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>

        {isScrollable && (
          <button
            type="button"
            onClick={() => scrollByDirection(1)}
            disabled={!scrollState.canScrollRight}
            aria-label="Scroll categories right"
            className={`mt-[42px] sm:mt-[49px] lg:mt-[52px] shrink-0 flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-[#eae8ff] bg-white text-[#241b52] shadow-sm transition ${
              scrollState.canScrollRight
                ? 'hover:border-[#6f57d2] hover:text-[#6f57d2] hover:shadow-md cursor-pointer'
                : 'opacity-35 cursor-not-allowed'
            }`}
          >
            <HiOutlineChevronRight className="h-4 w-4 sm:h-5 sm:w-5" />
          </button>
        )}
      </div>
    </section>
  );
}
