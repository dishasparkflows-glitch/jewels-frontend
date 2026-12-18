import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { HiOutlineChevronLeft, HiOutlineChevronRight } from 'react-icons/hi';
import BannerMedia from '../../../../shared/components/BannerMedia';
import { buildCollectionTileLink } from '../../../../shared/utils/bannerLinks';
import { getMediaUrl } from '../../../frontend-a/utils/imageUrl';

export default function HeroBanner({ banners = [], loading = false }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartXRef = useRef(null);

  const slides = useMemo(() => {
    return (Array.isArray(banners) ? banners : [])
      .filter((b) => b && b.image?.url)
      .map((b, idx) => ({
        id: b._id || `hero-${idx}`,
        to: buildCollectionTileLink(null, b),
        alt: b.content?.title || 'Hero Banner',
        desktop: getMediaUrl(b.image.url),
        mobile: getMediaUrl(b.mobileImage?.url || b.image.url),
      }));
  }, [banners]);

  const count = slides.length;

  useEffect(() => {
    if (activeIndex >= count && count > 0) {
      setActiveIndex(0);
    }
  }, [count, activeIndex]);

  useEffect(() => {
    if (count <= 1 || paused) return undefined;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % count);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [count, paused]);

  const goPrev = () => {
    if (count <= 1) return;
    setActiveIndex((prev) => (prev - 1 + count) % count);
  };

  const goNext = () => {
    if (count <= 1) return;
    setActiveIndex((prev) => (prev + 1) % count);
  };

  const handleTouchStart = (e) => {
    if (e.touches.length === 1) {
      touchStartXRef.current = e.touches[0].clientX;
      setPaused(true);
    }
  };

  const handleTouchEnd = (e) => {
    const startX = touchStartXRef.current;
    touchStartXRef.current = null;
    setPaused(false);
    if (startX === null || count <= 1 || !e.changedTouches.length) return;
    const dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 45) {
      if (dx < 0) goNext();
      else goPrev();
    }
  };

  if (loading) {
    return (
      <section aria-label="Hero Showcase" className="w-full bg-[#f5f4f2] animate-pulse">
        <div className="w-full h-[260px] sm:h-[400px] lg:h-[540px]" />
      </section>
    );
  }

  if (count === 0) {
    return null;
  }

  return (
    <section
      aria-label="Hero Showcase"
      className="relative w-full overflow-hidden bg-[#f0f0f0]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div
        className="flex transition-transform duration-700 ease-out"
        style={{ transform: `translate3d(-${activeIndex * 100}%, 0, 0)` }}
      >
        {slides.map((slide) => (
          <div key={slide.id} className="w-full shrink-0">
            <Link
              to={slide.to}
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="block w-full"
            >
              <BannerMedia
                src={slide.desktop}
                mobileSrc={slide.mobile}
                alt={slide.alt}
                className="block w-full h-auto object-cover"
              />
            </Link>
          </div>
        ))}
      </div>

      {count > 1 && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              goPrev();
            }}
            aria-label="Previous slide"
            className="flex absolute left-2 sm:left-3.5 top-1/2 -translate-y-1/2 z-10 h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-black/15 hover:bg-black/35 text-white/90 hover:text-white backdrop-blur-[1px] drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)] transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer border-0"
          >
            <HiOutlineChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              goNext();
            }}
            aria-label="Next slide"
            className="flex absolute right-2 sm:right-3.5 top-1/2 -translate-y-1/2 z-10 h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-black/15 hover:bg-black/35 text-white/90 hover:text-white backdrop-blur-[1px] drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)] transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer border-0"
          >
            <HiOutlineChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>
        </>
      )}
    </section>
  );
}
