import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { HiOutlineChevronLeft, HiOutlineChevronRight } from 'react-icons/hi';

function resolveCategoryImage(cat) {
  return (
    cat?.icon?.url ||
    cat?.banner?.url ||
    cat?.promoBanners?.[0]?.image?.url ||
    ''
  );
}

export default function CategoryQuickStrip({ categories = [], loading = false }) {
  const [brokenIds, setBrokenIds] = useState({});
  const [isDragging, setIsDragging] = useState(false);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const scrollRef = useRef(null);
  const dragStateRef = useRef({
    isDown: false,
    startX: 0,
    scrollLeft: 0,
    hasMoved: false,
  });

  const tiles = useMemo(() => {
    if (!Array.isArray(categories) || categories.length === 0) return [];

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

  const updateScrollEdges = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft < maxScroll - 4);
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el || loading || tiles.length === 0) return undefined;

    updateScrollEdges();
    const rafId = window.requestAnimationFrame(updateScrollEdges);
    window.addEventListener('resize', updateScrollEdges);

    let observer;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(updateScrollEdges);
      observer.observe(el);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', updateScrollEdges);
      observer?.disconnect();
    };
  }, [loading, tiles.length, updateScrollEdges]);

  const scrollByDirection = useCallback((direction) => {
    const el = scrollRef.current;
    if (!el) return;
    const step = Math.max(280, Math.round(el.clientWidth * 0.6));
    el.scrollBy({ left: direction * step, behavior: 'smooth' });
  }, []);

  const handleMouseDown = (e) => {
    const el = scrollRef.current;
    if (!el || e.button !== 0 || (!canScrollLeft && !canScrollRight)) return;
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
        <div className="flex items-center justify-center gap-5 sm:gap-7 overflow-hidden py-2">
          {Array.from({ length: 7 }).map((_, idx) => (
            <div key={idx} className="flex flex-col items-center gap-2.5 shrink-0">
              <div className="h-24 w-24 sm:h-[108px] sm:w-[108px] lg:h-[116px] lg:w-[116px] rounded-full bg-[#f2f0fa]/60 animate-pulse" />
              <div className="h-3.5 w-20 rounded bg-[#f2f0fa]/60 animate-pulse" />
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (tiles.length === 0) return null;

  const isScrollable = canScrollLeft || canScrollRight;

  return (
    <section className="mx-auto max-w-[1440px] px-3 sm:px-6 lg:px-8 pt-10 pb-5">
      <div className="text-center mb-6">
        <h2 className="fb-brand-font text-xl sm:text-2xl font-medium text-[#2c2c54]">
          Shop By Category
        </h2>
      </div>

      <div className="relative flex items-start gap-2 sm:gap-3">
        {isScrollable && (
          <button
            type="button"
            onClick={() => scrollByDirection(-1)}
            disabled={!canScrollLeft}
            aria-label="Scroll categories left"
            className={`mt-[42px] sm:mt-[48px] lg:mt-[52px] shrink-0 flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border bg-white shadow-sm transition-all duration-200 ${
              canScrollLeft
                ? 'border-[#e4e0f7] text-[#2c2c54] hover:border-[#2c2c54] hover:text-[#2c2c54] hover:shadow-md cursor-pointer active:scale-95'
                : 'border-[#f1effa] text-[#c7c2de] opacity-55 cursor-default'
            }`}
          >
            <HiOutlineChevronLeft className="h-4 w-4 sm:h-5 sm:w-5" />
          </button>
        )}

        <div className="min-w-0 flex-1">
          <div
            ref={scrollRef}
            onScroll={updateScrollEdges}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={endMouseDrag}
            onMouseLeave={endMouseDrag}
            onClickCapture={handleClickCapture}
            className={`flex items-start gap-5 sm:gap-6 lg:gap-7 overflow-x-auto no-scrollbar pt-3 pb-4 px-2 select-none ${
              isScrollable
                ? isDragging
                  ? 'cursor-grabbing'
                  : 'cursor-grab'
                : 'justify-center'
            }`}
          >
            {tiles.map((tile) => {
              const isBroken = Boolean(brokenIds[tile.id]) || !tile.image;
              const monogram = String(tile.name || 'N').trim().charAt(0).toUpperCase();

              return (
                <Link
                  key={tile.id}
                  to={tile.link}
                  draggable={false}
                  className="group flex flex-col items-center gap-2.5 shrink-0 w-[96px] sm:w-[112px] lg:w-[120px] text-center hover:-translate-y-1.5 transition-transform duration-300"
                >
                  <div className="fb-shine-card relative h-24 w-24 sm:h-[108px] sm:w-[108px] lg:h-[116px] lg:w-[116px] overflow-hidden rounded-full bg-gradient-to-b from-white to-[#f6f3ff] p-1.5 ring-1 ring-[#e2dcf6] shadow-[0_8px_22px_-12px_rgba(36,27,82,0.2)] group-hover:ring-[#2c2c54]/60 group-hover:shadow-[0_14px_28px_-12px_rgba(111,87,210,0.34)] transition-all duration-300">
                    <div className="h-full w-full overflow-hidden rounded-full bg-white flex items-center justify-center">
                      {isBroken ? (
                        <div className="flex h-full w-full items-center justify-center rounded-full bg-gradient-to-br from-[#faf8ff] via-[#eee9fc] to-[#e1d9fa] border border-[#dcd4f5]/70">
                          <span className="fb-brand-font text-2xl sm:text-3xl font-medium tracking-tight text-[#4c3c94] group-hover:scale-110 transition-transform duration-300">
                            {monogram}
                          </span>
                        </div>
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
                  <span className="text-xs sm:text-[13px] font-medium text-[#2c2c54] group-hover:text-[#2c2c54] transition-colors line-clamp-2 leading-snug">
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
            disabled={!canScrollRight}
            aria-label="Scroll categories right"
            className={`mt-[42px] sm:mt-[48px] lg:mt-[52px] shrink-0 flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border bg-white shadow-sm transition-all duration-200 ${
              canScrollRight
                ? 'border-[#e4e0f7] text-[#2c2c54] hover:border-[#2c2c54] hover:text-[#2c2c54] hover:shadow-md cursor-pointer active:scale-95'
                : 'border-[#f1effa] text-[#c7c2de] opacity-55 cursor-default'
            }`}
          >
            <HiOutlineChevronRight className="h-4 w-4 sm:h-5 sm:w-5" />
          </button>
        )}
      </div>
    </section>
  );
}
