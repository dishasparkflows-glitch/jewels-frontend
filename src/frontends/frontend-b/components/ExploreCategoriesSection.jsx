import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  HiOutlineChevronLeft,
  HiOutlineChevronRight,
  HiOutlineSparkles,
} from 'react-icons/hi';
import { categoriesAPI } from '../../../shared/api/services';

function resolveCategoryImage(cat) {
  return (
    cat?.icon?.url ||
    cat?.banner?.url ||
    cat?.promoBanners?.[0]?.image?.url ||
    cat?.image?.url ||
    ''
  );
}

export default function ExploreCategoriesSection({
  title = 'Explore More Timeless Designs',
  eyebrow = 'Curated Categories',
}) {
  const [categories, setCategories] = useState([]);
  const [brokenIds, setBrokenIds] = useState({});
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const scrollRef = useRef(null);

  useEffect(() => {
    let active = true;
    categoriesAPI
      .getLookup({ status: 'active' })
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res?.data?.data)
          ? res.data.data
          : Array.isArray(res?.data)
            ? res.data
            : [];
        setCategories(list);
      })
      .catch(() => {
        if (active) setCategories([]);
      });
    return () => {
      active = false;
    };
  }, []);

  const items = useMemo(() => {
    const seen = new Set();
    return categories
      .map((cat) => {
        const key = String(cat?._id || cat?.slug || '');
        const name = String(cat?.name || '').trim();
        const image = resolveCategoryImage(cat);
        if (!key || !name || seen.has(name.toLowerCase())) return null;
        seen.add(name.toLowerCase());
        return {
          id: key,
          name,
          image,
          link: `/shop?category=${encodeURIComponent(cat.slug || cat._id)}`,
        };
      })
      .filter((item) => item && item.image);
  }, [categories]);

  const updateScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  };

  useEffect(() => {
    const el = scrollRef.current;
    if (!el || items.length === 0) return undefined;
    updateScroll();
    const raf = window.requestAnimationFrame(updateScroll);
    el.addEventListener('scroll', updateScroll, { passive: true });
    window.addEventListener('resize', updateScroll);
    return () => {
      window.cancelAnimationFrame(raf);
      el.removeEventListener('scroll', updateScroll);
      window.removeEventListener('resize', updateScroll);
    };
  }, [items.length]);

  const scrollBy = (dir) => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollBy({
      left: dir * Math.max(240, Math.round(el.clientWidth * 0.7)),
      behavior: 'smooth',
    });
  };

  if (items.length === 0) return null;

  const isScrollable = canScrollLeft || canScrollRight;

  return (
    <section className="border-t border-[#eceaf6] bg-[#faf9ff] py-10 sm:py-12">
      <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-10">
        <div className="text-center mb-7">
          {eyebrow && (
            <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#6f57d2]">
              {eyebrow}
            </p>
          )}
          <h2 className="fb-brand-font text-xl sm:text-2xl font-medium text-[#241b52] mt-0.5">
            {title}
          </h2>
        </div>

        <div className="relative flex items-center gap-2">
          {isScrollable && (
            <button
              type="button"
              onClick={() => scrollBy(-1)}
              disabled={!canScrollLeft}
              aria-label="Scroll categories left"
              className={`hidden sm:flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#dcd7f3] bg-white text-[#241b52] shadow-xs transition ${
                canScrollLeft
                  ? 'hover:border-[#6f57d2] hover:text-[#6f57d2] cursor-pointer'
                  : 'opacity-35 cursor-not-allowed'
              }`}
            >
              <HiOutlineChevronLeft className="h-4 w-4" />
            </button>
          )}

          <div className="min-w-0 flex-1">
            <div
              ref={scrollRef}
              className="flex items-stretch gap-4 sm:gap-5 overflow-x-auto no-scrollbar pb-5 pt-1 px-1 mx-auto w-fit max-w-full"
            >
              {items.map((cat) => {
                const broken = Boolean(brokenIds[cat.id]) || !cat.image;
                return (
                  <Link
                    key={cat.id}
                    to={cat.link}
                    className="group relative shrink-0 w-[148px] sm:w-[172px] lg:w-[190px] block"
                  >
                    <div className="aspect-square w-full overflow-hidden rounded-2xl border border-[#eceaf6] bg-white shadow-2xs group-hover:border-[#6f57d2]/45 group-hover:shadow-md transition-all duration-300">
                      {broken ? (
                        <div className="flex h-full w-full items-center justify-center bg-[#f7f6fd]">
                          <HiOutlineSparkles className="h-8 w-8 text-[#6f57d2]" />
                        </div>
                      ) : (
                        <img
                          src={cat.image}
                          alt={cat.name}
                          onError={() =>
                            setBrokenIds((prev) => ({ ...prev, [cat.id]: true }))
                          }
                          className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      )}
                    </div>
                    <span className="absolute -bottom-3.5 left-1/2 -translate-x-1/2 z-10 w-[76%] truncate rounded-full bg-[#241b52] px-3 py-1.5 text-center text-[11px] font-semibold tracking-wide text-white shadow-sm group-hover:bg-[#6f57d2] transition-colors">
                      {cat.name}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>

          {isScrollable && (
            <button
              type="button"
              onClick={() => scrollBy(1)}
              disabled={!canScrollRight}
              aria-label="Scroll categories right"
              className={`hidden sm:flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#dcd7f3] bg-white text-[#241b52] shadow-xs transition ${
                canScrollRight
                  ? 'hover:border-[#6f57d2] hover:text-[#6f57d2] cursor-pointer'
                  : 'opacity-35 cursor-not-allowed'
              }`}
            >
              <HiOutlineChevronRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
