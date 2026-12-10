import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { HiOutlineChevronLeft, HiOutlineChevronRight } from 'react-icons/hi';
import { buildCollectionTileLink } from '../../../shared/utils/bannerLinks';

function getShortestSignedDiff(index, activeIndex, total) {
  let diff = index - activeIndex;
  if (diff > total / 2) diff -= total;
  if (diff < -total / 2) diff += total;
  return diff;
}

function getSlotAttribute(diff) {
  if (diff === 0) return '0';
  if (diff === -1) return '-1';
  if (diff === 1) return '1';
  if (diff === -2) return '-2';
  if (diff === 2) return '2';
  return diff < 0 ? 'hidden-left' : 'hidden-right';
}

function SlideMedia({ src, alt, isCenter, onError }) {
  return (
    <img
      src={src}
      alt={alt}
      draggable={false}
      onError={onError}
      className={`h-full w-full object-cover select-none transition-transform duration-700 ${
        isCenter ? 'group-hover/card:scale-[1.03]' : ''
      }`}
    />
  );
}

export default function OurCollectionsCoverflow({ banners = [] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [brokenUrls, setBrokenUrls] = useState({});
  const dragRef = useRef({ active: false, startX: 0, moved: false });
  const touchStartXRef = useRef(null);
  const manualPauseUntilRef = useRef(0);

  const baseSlides = useMemo(() => {
    const items = [];
    const seenUrls = new Set();

    const pushSlide = (entry) => {
      const cleanUrl = String(entry?.image || '').trim();
      if (!cleanUrl || brokenUrls[cleanUrl] || seenUrls.has(cleanUrl)) return;
      seenUrls.add(cleanUrl);
      items.push({
        id: entry.id || `${items.length}-${cleanUrl}`,
        title: String(entry.title || '').trim(),
        image: cleanUrl,
        link: entry.link || '/shop',
      });
    };

    const allCollectionBanners = Array.isArray(banners)
      ? banners.filter((b) => b?.type === 'collectionbanner')
      : [];

    if (allCollectionBanners.length < 2) return [];

    const targetBanner =
      allCollectionBanners.find((b) => Number(b?.display?.order) === 2) ||
      allCollectionBanners[1];

    if (!targetBanner) return [];

    if (Array.isArray(targetBanner.collectionImages) && targetBanner.collectionImages.length > 0) {
      targetBanner.collectionImages.forEach((tile, idx) => {
        const cat = tile?.categoryId || targetBanner?.display?.categoryId;
        pushSlide({
          id: `col-${targetBanner._id}-${tile?._id || idx}`,
          title: tile?.title || cat?.name || targetBanner?.content?.title || '',
          image: tile?.url,
          link: buildCollectionTileLink(tile, targetBanner),
        });
      });
    } else if (targetBanner.image?.url) {
      const cat = targetBanner?.display?.categoryId;
      const catKey = cat?.slug || cat?._id || '';
      pushSlide({
        id: `col-${targetBanner._id}`,
        title: cat?.name || targetBanner?.content?.title || '',
        image: targetBanner.image.url,
        link: catKey ? `/shop?category=${encodeURIComponent(catKey)}` : '/shop',
      });
    }

    return items;
  }, [banners, brokenUrls]);

  // Repeat smaller lists cleanly so offscreen wrap slots stay hidden while looping smoothly
  const renderSlides = useMemo(() => {
    if (baseSlides.length <= 1) {
      return baseSlides.map((s) => ({ ...s, renderKey: s.id, dotIndex: 0 }));
    }
    const targetMin = baseSlides.length <= 6 ? Math.max(8, baseSlides.length * 2) : baseSlides.length;
    const copies = Math.ceil(targetMin / baseSlides.length);
    const expanded = [];
    for (let copy = 0; copy < copies; copy += 1) {
      baseSlides.forEach((slide, idx) => {
        expanded.push({
          ...slide,
          renderKey: `${slide.id}-copy-${copy}`,
          dotIndex: idx,
        });
      });
    }
    return expanded;
  }, [baseSlides]);

  const totalRender = renderSlides.length;

  useEffect(() => {
    if (totalRender > 0 && activeIndex >= totalRender) {
      setActiveIndex(0);
    }
  }, [totalRender, activeIndex]);

  useEffect(() => {
    if (totalRender <= 1 || paused) return undefined;
    const timer = window.setInterval(() => {
      if (Date.now() < manualPauseUntilRef.current) return;
      setActiveIndex((prev) => (prev + 1) % totalRender);
    }, 2600);
    return () => window.clearInterval(timer);
  }, [totalRender, paused]);

  const goStep = useCallback(
    (delta) => {
      if (totalRender <= 1) return;
      manualPauseUntilRef.current = Date.now() + 3500;
      setActiveIndex((prev) => ((prev + delta) % totalRender + totalRender) % totalRender);
    },
    [totalRender]
  );

  const goToDot = useCallback(
    (dotIdx) => {
      if (totalRender <= 1 || baseSlides.length === 0) return;
      manualPauseUntilRef.current = Date.now() + 3500;
      // Pick the closest copy along the shortest circular path for smooth rotation
      let bestTarget = dotIdx;
      let bestDistance = Infinity;
      renderSlides.forEach((slide, rIdx) => {
        if (slide.dotIndex !== dotIdx) return;
        const dist = Math.abs(getShortestSignedDiff(rIdx, activeIndex, totalRender));
        if (dist < bestDistance) {
          bestDistance = dist;
          bestTarget = rIdx;
        }
      });
      setActiveIndex(bestTarget);
    },
    [activeIndex, baseSlides.length, renderSlides, totalRender]
  );

  const handleMouseDown = (e) => {
    if (totalRender <= 1 || e.button !== 0) return;
    setPaused(true);
    dragRef.current = { active: true, startX: e.clientX, moved: false };
  };

  const handleMouseMove = (e) => {
    if (!dragRef.current.active) return;
    if (Math.abs(e.clientX - dragRef.current.startX) > 10) {
      dragRef.current.moved = true;
    }
  };

  const handleMouseUp = (e) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    dragRef.current.active = false;
    setPaused(false);
    if (Math.abs(dx) > 42) {
      goStep(dx < 0 ? 1 : -1);
    }
    window.setTimeout(() => {
      dragRef.current.moved = false;
    }, 0);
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
    if (startX === null || totalRender <= 1 || !e.changedTouches.length) return;
    const dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 40) {
      goStep(dx < 0 ? 1 : -1);
    }
  };

  if (baseSlides.length === 0) return null;

  const activeSlide = renderSlides[activeIndex] || baseSlides[0];
  const activeDotIndex =
    activeSlide?.dotIndex ?? (activeIndex % baseSlides.length);

  return (
    <section
      className="mx-auto max-w-[1440px] px-3 sm:px-6 lg:px-10 py-6 sm:py-10"
      onMouseLeave={() => {
        setPaused(false);
        dragRef.current.active = false;
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') goStep(-1);
        if (e.key === 'ArrowRight') goStep(1);
      }}
    >
      {/* Editorial Section Heading */}
      <div className="text-center mb-5 sm:mb-7 space-y-1">
        <h2 className="fb-brand-font text-2xl sm:text-3xl font-medium text-[#2c2c54]">
          Our Collections
        </h2>
        <p className="text-xs sm:text-sm text-[#5a527a] max-w-xl mx-auto">
          Explore curated signature collections crafted for every timeless chapter
        </p>
      </div>

      {/* 3D Stacked Coverflow Deck */}
      <div
        className="relative mx-auto h-[230px] sm:h-[315px] md:h-[365px] lg:h-[405px] w-full overflow-hidden select-none"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {renderSlides.map((slide, idx) => {
          const diff =
            totalRender === 1
              ? 0
              : getShortestSignedDiff(idx, activeIndex, totalRender);
          const slot = getSlotAttribute(diff);
          const isCenter = slot === '0';

          const cardContent = (
            <div
              className={`relative h-full w-full overflow-hidden rounded-2xl bg-[#f4f1fc] ${
                isCenter ? 'fb-shine-card' : ''
              }`}
            >
              <SlideMedia
                src={slide.image}
                alt={slide.title || 'Collection Spotlight'}
                isCenter={isCenter}
                onError={() =>
                  setBrokenUrls((prev) => ({ ...prev, [slide.image]: true }))
                }
              />
            </div>
          );

          const sharedClassName = `fb-coverflow-card group/card text-left w-[76%] sm:w-[60%] md:w-[52%] lg:w-[46%] max-w-[660px] h-[205px] sm:h-[285px] md:h-[335px] lg:h-[370px] rounded-2xl border overflow-hidden transition-shadow ${
            isCenter
              ? 'border-[#dcd6f6] shadow-[0_24px_60px_-18px_rgba(36,27,82,0.34)] cursor-pointer'
              : 'border-white/75 shadow-[0_14px_34px_-14px_rgba(36,27,82,0.22)] cursor-pointer'
          }`;

          if (isCenter) {
            return (
              <Link
                key={slide.renderKey}
                to={slide.link}
                data-slot={slot}
                draggable={false}
                onClick={(e) => {
                  if (dragRef.current.moved) {
                    e.preventDefault();
                  }
                }}
                className={sharedClassName}
              >
                {cardContent}
              </Link>
            );
          }

          return (
            <button
              key={slide.renderKey}
              type="button"
              data-slot={slot}
              aria-label={`View ${slide.title || 'collection'}`}
              onClick={() => {
                if (!dragRef.current.moved && slot !== 'hidden-left' && slot !== 'hidden-right') {
                  goStep(diff);
                }
              }}
              className={sharedClassName}
            >
              {cardContent}
            </button>
          );
        })}

        {/* Left & Right Navigation Arrows */}
        {totalRender > 1 && (
          <>
            <button
              type="button"
              onClick={() => goStep(-1)}
              aria-label="Previous collection"
              className="absolute left-2 sm:left-5 top-1/2 -translate-y-1/2 z-40 flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-[#f2f0fa] bg-white/90 text-[#2c2c54] shadow-md backdrop-blur-sm hover:bg-white hover:border-[#2c2c54] hover:text-[#2c2c54] hover:scale-105 active:scale-95 transition-all duration-200 cursor-pointer"
            >
              <HiOutlineChevronLeft className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>
            <button
              type="button"
              onClick={() => goStep(1)}
              aria-label="Next collection"
              className="absolute right-2 sm:right-5 top-1/2 -translate-y-1/2 z-40 flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-[#f2f0fa] bg-white/90 text-[#2c2c54] shadow-md backdrop-blur-sm hover:bg-white hover:border-[#2c2c54] hover:text-[#2c2c54] hover:scale-105 active:scale-95 transition-all duration-200 cursor-pointer"
            >
              <HiOutlineChevronRight className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>
          </>
        )}
      </div>

      {/* Active Collection Pill & Centered Pagination Dots */}
      {activeSlide?.title && (
        <div className="mt-3.5 flex justify-center">
          <Link
            to={activeSlide.link}
            className="group inline-flex items-center gap-1.5 rounded-full border border-[#e7e3f7] bg-[#faf9ff] px-4 py-1 text-xs font-medium text-[#2c2c54] hover:border-[#2c2c54]/50 hover:text-[#2c2c54] transition-all duration-300"
          >
            <span>{activeSlide.title}</span>
            <HiOutlineChevronRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
          </Link>
        </div>
      )}

      {baseSlides.length > 1 && (
        <div
          className="mt-3 sm:mt-3.5 flex items-center justify-center gap-2"
          role="tablist"
          aria-label="Our Collections slides"
        >
          {baseSlides.map((slide, dotIdx) => {
            const isActive = dotIdx === activeDotIndex;
            return (
              <button
                key={slide.id}
                type="button"
                onClick={() => goToDot(dotIdx)}
                aria-label={`Show ${slide.title || `collection ${dotIdx + 1}`}`}
                aria-selected={isActive}
                className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                  isActive
                    ? 'w-6 bg-[#2c2c54]'
                    : 'w-2 bg-[#d8d3f2] hover:bg-[#9b8ee0] hover:w-3'
                }`}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}
