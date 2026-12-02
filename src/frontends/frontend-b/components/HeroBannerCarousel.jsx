import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { HiOutlineChevronLeft, HiOutlineChevronRight } from 'react-icons/hi';

function getBannerLink(banner) {
  if (banner?.link) return banner.link;
  const cat = banner?.display?.categoryId;
  const catKey = cat?.slug || cat?._id || '';
  return catKey ? `/shop?category=${encodeURIComponent(catKey)}` : '/shop';
}

function isVideoMedia(url = '', mediaType = '') {
  return mediaType === 'video' || /\.(mp4|webm|mov|m4v)(?:[?#]|$)/i.test(url);
}

const SLIDE_FALLBACK_GRADIENTS = [
  'from-[#7f424e] via-[#a96773] to-[#d69fa8]',
  'from-[#241b52] via-[#3c2d7a] to-[#6a58b8]',
  'from-[#6e5233] via-[#9c784d] to-[#cbb08a]',
];

export default function HeroBannerCarousel({ banners = [], loading = false }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [brokenMap, setBrokenMap] = useState({});

  const count = banners.length;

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

  if (loading) {
    return (
      <section className="mx-auto w-full max-w-[1860px] px-3 sm:px-6 lg:px-8 pt-2.5 sm:pt-3.5">
        <div className="h-[250px] sm:h-[400px] md:h-[480px] lg:h-[540px] xl:h-[600px] 2xl:h-[650px] w-full animate-pulse rounded-2xl sm:rounded-[24px] bg-[#eae8ff]/60" />
        <div className="mt-3.5 flex items-center justify-center gap-2">
          <span className="h-1 w-7 rounded-full bg-[#241b52]" />
          <span className="h-1 w-4 rounded-full bg-[#dad6f6]" />
        </div>
      </section>
    );
  }

  if (count === 0) {
    return (
      <section className="mx-auto w-full max-w-[1860px] px-3 sm:px-6 lg:px-8 pt-2.5 sm:pt-3.5">
        <div className="relative flex h-[260px] sm:h-[400px] md:h-[480px] lg:h-[540px] xl:h-[600px] 2xl:h-[650px] w-full items-center overflow-hidden rounded-2xl sm:rounded-[24px] bg-gradient-to-r from-[#8f4c58] via-[#b7747f] to-[#d9a6ae] px-8 sm:px-16 lg:px-24 text-white">
          <div className="max-w-lg space-y-3">
            <p className="fb-editorial-font text-xl sm:text-3xl font-light tracking-wide uppercase">
              A NEW WAY TO <br />
              <span className="font-semibold italic">WEAR YOUR SHINE</span>
            </p>
            <Link
              to="/shop"
              className="inline-flex items-center gap-1.5 border-b border-white/80 pb-1 text-xs font-medium tracking-[0.18em] uppercase hover:opacity-80 transition"
            >
              EXPLORE NEW ARRIVAL <HiOutlineChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const current = banners[activeIndex] || banners[0];
  const slideKey = String(current?._id || activeIndex);
  const desktopUrl = current?.image?.url || '';
  const mobileUrl = current?.mobileImage?.url || desktopUrl;
  const video = isVideoMedia(desktopUrl, current?.image?.mediaType);
  const isImageBroken = Boolean(brokenMap[slideKey]) || !desktopUrl;
  const title = current?.content?.title || '';
  const description = current?.content?.description || '';
  const targetLink = getBannerLink(current);
  const fallbackGradient = SLIDE_FALLBACK_GRADIENTS[activeIndex % SLIDE_FALLBACK_GRADIENTS.length];

  return (
    <section
      className="mx-auto w-full max-w-[1860px] px-3 sm:px-6 lg:px-8 pt-2.5 sm:pt-3.5"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Rounded Hero Frame */}
      <div className="relative h-[250px] sm:h-[400px] md:h-[480px] lg:h-[540px] xl:h-[600px] 2xl:h-[650px] w-full overflow-hidden rounded-2xl sm:rounded-[24px] bg-[#f4f2fc] shadow-sm">
        <Link to={targetLink} className="block h-full w-full">
          {isImageBroken ? (
            <div
              key={slideKey}
              className={`fb-fade-up flex h-full w-full items-center bg-gradient-to-r ${fallbackGradient} px-12 sm:px-20 lg:px-24 text-white`}
            >
              <div className="max-w-lg space-y-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-white/80">
                  Signature Collection
                </p>
                <h1 className="fb-editorial-font text-xl sm:text-3xl lg:text-4xl font-light uppercase tracking-wide leading-tight">
                  {title || 'A NEW WAY TO '}
                  {!title && <span className="font-semibold italic">WEAR YOUR SHINE</span>}
                </h1>
                {description && (
                  <p className="hidden sm:block text-xs sm:text-sm text-white/85 leading-relaxed line-clamp-2">
                    {description}
                  </p>
                )}
                <span className="inline-flex items-center gap-1 border-b border-white/80 pb-1 text-xs font-medium uppercase tracking-[0.18em]">
                  Explore New Arrival <HiOutlineChevronRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </div>
          ) : video ? (
            <video
              key={slideKey}
              src={desktopUrl}
              autoPlay
              muted
              loop
              playsInline
              onError={() => setBrokenMap((prev) => ({ ...prev, [slideKey]: true }))}
              className="h-full w-full object-cover"
            />
          ) : (
            <picture key={slideKey} className="block h-full w-full overflow-hidden">
              {mobileUrl && mobileUrl !== desktopUrl && (
                <source media="(max-width: 639px)" srcSet={mobileUrl} />
              )}
              <img
                src={desktopUrl}
                alt={title || 'Featured Jewellery Banner'}
                onError={() => setBrokenMap((prev) => ({ ...prev, [slideKey]: true }))}
                className="fb-hero-kenburns h-full w-full object-cover"
              />
            </picture>
          )}

          {/* Optional Editorial Overlay when valid image has Title/Description */}
          {!isImageBroken && (title || description) && (
            <div className="pointer-events-none absolute inset-0 flex items-center bg-gradient-to-r from-black/45 via-black/15 to-transparent px-12 sm:px-20 lg:px-24">
              <div className="max-w-md space-y-2.5 text-white drop-shadow-sm">
                {title && (
                  <h1 className="fb-editorial-font text-lg sm:text-3xl lg:text-4xl font-light uppercase tracking-wide leading-tight">
                    {title}
                  </h1>
                )}
                {description && (
                  <p className="hidden sm:block text-xs sm:text-sm text-white/90 leading-relaxed line-clamp-2">
                    {description}
                  </p>
                )}
                <span className="inline-flex items-center gap-1 border-b border-white/80 pb-0.5 text-[11px] sm:text-xs font-medium uppercase tracking-[0.18em]">
                  Explore Collection <HiOutlineChevronRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </div>
          )}
        </Link>

        {/* Left & Right Translucent Circular Carousel Controls */}
        {count > 1 && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous banner"
              className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 z-10 flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-white/80 text-[#241b52] shadow-md backdrop-blur-sm hover:bg-white transition cursor-pointer"
            >
              <HiOutlineChevronLeft className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>

            <button
              type="button"
              onClick={goNext}
              aria-label="Next banner"
              className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 z-10 flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-white/80 text-[#241b52] shadow-md backdrop-blur-sm hover:bg-white transition cursor-pointer"
            >
              <HiOutlineChevronRight className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>
          </>
        )}
      </div>

      {/* Centered Pill Pagination Bars Below Hero */}
      {count > 1 && (
        <div className="mt-3.5 flex items-center justify-center gap-2" role="tablist" aria-label="Hero slides">
          {banners.map((banner, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={banner._id || idx}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`Go to slide ${idx + 1}`}
                aria-selected={isActive}
                className={`h-1 rounded-full transition-all duration-300 cursor-pointer ${
                  isActive ? 'w-7 bg-[#241b52]' : 'w-4 bg-[#dad6f6] hover:bg-[#b8b0ec]'
                }`}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}
