import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

const OUROS_HERO_SLIDES = [
  {
    id: 'best-sellers-xmas',
    to: '/shop?sort=trending',
    alt: 'Best Sellers Fine Jewelry Collection',
    desktop:
      'https://www.ourosjewels.com/cdn/shop/files/Best_Sellers_Revised_Xmas_Desktop.webp?v=1796624096&width=2400',
    tablet:
      'https://www.ourosjewels.com/cdn/shop/files/Best_Sellers_Revised_Xmas_iPad.webp?v=1796624097&width=1800',
    mobile:
      'https://www.ourosjewels.com/cdn/shop/files/Best_Sellers_Revised_Xmas_iPhone.webp?v=1796624096&width=1400',
  },
  {
    id: 'rts-xmas',
    to: '/shop',
    alt: 'Ready To Ship Diamond Jewelry',
    desktop:
      'https://www.ourosjewels.com/cdn/shop/files/RTS_Xmas_Desktop.webp?v=1796624177&width=2400',
    tablet:
      'https://www.ourosjewels.com/cdn/shop/files/RTS_Xmas_iPad.webp?v=1796624178&width=1800',
    mobile:
      'https://www.ourosjewels.com/cdn/shop/files/RTS_Xmas_iPhone.webp?v=1796624178&width=1400',
  },
  {
    id: 'old-cut-xmas',
    to: '/shop?search=old%20cut',
    alt: 'Antique Old Cut Diamond Jewelry',
    desktop:
      'https://www.ourosjewels.com/cdn/shop/files/Old_Cut_jewelry_Xmas2_Desktop.webp?v=1796624274&width=2400',
    tablet:
      'https://www.ourosjewels.com/cdn/shop/files/Old_Cut_jewelry_Xmas2_iPad.webp?v=1796624275&width=1800',
    mobile:
      'https://www.ourosjewels.com/cdn/shop/files/Old_Cut_jewelry_Xmas2_iPhone.webp?v=1796624275&width=1400',
  },
];

export default function OurosHeroBanner() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartXRef = useRef(null);

  const count = OUROS_HERO_SLIDES.length;

  useEffect(() => {
    if (count <= 1 || paused) return undefined;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % count);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [count, paused]);

  const goPrev = () => setActiveIndex((prev) => (prev - 1 + count) % count);
  const goNext = () => setActiveIndex((prev) => (prev + 1) % count);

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
    if (startX === null || !e.changedTouches.length) return;
    const dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 45) {
      if (dx < 0) goNext();
      else goPrev();
    }
  };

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
        {OUROS_HERO_SLIDES.map((slide, idx) => (
          <div key={slide.id} className="w-full shrink-0">
            <Link
              to={slide.to}
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="block w-full"
            >
              <picture className="block w-full">
                <source media="(max-width: 768px)" srcSet={slide.mobile} />
                <source
                  media="(min-width: 769px) and (max-width: 1180px)"
                  srcSet={slide.tablet}
                />
                <img
                  src={slide.desktop}
                  alt={slide.alt}
                  loading={idx === 0 ? 'eager' : 'lazy'}
                  fetchPriority={idx === 0 ? 'high' : 'auto'}
                  className="block w-full h-auto object-contain"
                />
              </picture>
            </Link>
          </div>
        ))}
      </div>

      {/* Desktop Slider Arrows */}
      <button
        type="button"
        onClick={goPrev}
        aria-label="Previous slide"
        className="hidden md:flex absolute left-[10px] top-1/2 -translate-y-1/2 z-10 h-10 w-10 items-center justify-center text-white text-2xl drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)] hover:scale-110 transition cursor-pointer bg-transparent border-0"
      >
        ❮
      </button>
      <button
        type="button"
        onClick={goNext}
        aria-label="Next slide"
        className="hidden md:flex absolute right-[10px] top-1/2 -translate-y-1/2 z-10 h-10 w-10 items-center justify-center text-white text-2xl drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)] hover:scale-110 transition cursor-pointer bg-transparent border-0"
      >
        ❯
      </button>
    </section>
  );
}
