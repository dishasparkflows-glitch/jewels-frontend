import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import PropTypes from 'prop-types';
import { HiOutlineChevronLeft, HiOutlineChevronRight } from 'react-icons/hi';
import { getMediaUrl } from '../../frontends/frontend-a/utils/imageUrl';
import { isVideoUrl } from '../utils/media';
import BannerMedia from './BannerMedia';
import {
  DEFAULT_CUSTOM_LAYOUT_CONFIG,
  resolveShapePresentation,
} from '../utils/collectionShapeStyles';

function SignatureSpotlightSlider({ tiles = [], collectionTitle = '' }) {
  const [activeIdx, setActiveIdx] = useState(0);
  const count = tiles.length;
  if (count === 0) return null;

  const safeIdx = activeIdx % count;
  const activeSlide = tiles[safeIdx];
  const nextSlide = tiles[(safeIdx + 1) % count];
  const hasMultiple = count > 1;

  const handlePrev = () => setActiveIdx((prev) => (prev - 1 + count) % count);
  const handleNext = () => setActiveIdx((prev) => (prev + 1) % count);

  const renderSlideCaption = (slide, isSide = false) => (
    <div
      className={`${
        isSide ? 'hidden sm:block left-5 lg:left-[42px] right-5' : 'left-5 sm:left-[44px] right-6'
      } absolute bottom-6 sm:bottom-[42px] z-10`}
    >
      {slide.categoryName && (
        <h3
          className={`font-serif ${
            isSide ? 'text-[20px] lg:text-[28px] truncate' : 'text-[20px] sm:text-[28px]'
          } font-normal leading-[1.15] text-white mb-2`}
        >
          {slide.categoryName}
        </h3>
      )}
      <span
        className={`relative inline-block ${
          isSide ? 'text-[15px] lg:text-[17px]' : 'text-[14px] sm:text-[17px]'
        } font-normal text-white pb-1.5 after:content-[''] after:absolute after:left-0 after:bottom-0 after:w-full after:h-px after:bg-white after:origin-left after:scale-x-0 after:transition-transform after:duration-500 group-hover:after:scale-x-100`}
      >
        Shop Now
      </span>
    </div>
  );

  return (
    <div className="w-full overflow-hidden">
      {collectionTitle && (
        <div className="w-full text-center px-4 pb-5 sm:pb-7">
          <h2 className="font-serif text-[22px] sm:text-[28px] font-normal uppercase tracking-[0.08em] leading-[1.2] text-[#111]">
            {collectionTitle}
          </h2>
        </div>
      )}

      <div className="relative w-full sm:px-[48px]">
        {hasMultiple && (
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous collection"
            className="hidden sm:flex absolute left-0.5 top-1/2 -translate-y-1/2 z-10 w-[40px] h-[40px] items-center justify-center bg-transparent border-0 cursor-pointer hover:opacity-60 transition"
          >
            <svg width="32" height="8" viewBox="0 0 34 8" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path
                d="M0 4L6 0.5V7.5L0 4ZM34 4V4.7H5.2V4V3.3H34V4Z"
                fill="#0A0A0A"
              />
            </svg>
          </button>
        )}

        <div className="flex w-full gap-[10px] sm:gap-[14px]">
          <Link
            to={activeSlide.link}
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="group relative flex-1 min-w-0 h-[300px] sm:h-[420px] lg:h-[590px] overflow-hidden block text-white bg-stone-100"
          >
            <BannerMedia
              key={`${activeSlide.url}-${safeIdx}`}
              src={getMediaUrl(activeSlide.url)}
              alt={activeSlide.categoryName || collectionTitle || 'Collection Spotlight'}
              loading="eager"
              className="signature-slide-fade absolute inset-0 w-full h-full object-cover object-center transition-transform duration-600 ease-out group-hover:scale-[1.06]"
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/40 to-transparent" />
            {renderSlideCaption(activeSlide, false)}
          </Link>

          {hasMultiple && (
            <button
              type="button"
              onClick={handleNext}
              aria-label={`Next collection${nextSlide.categoryName ? `: ${nextSlide.categoryName}` : ''}`}
              className="group relative w-[25%] sm:w-[240px] lg:w-[370px] xl:w-[440px] shrink-0 h-[300px] sm:h-[420px] lg:h-[590px] overflow-hidden block text-white text-left border-0 p-0 cursor-pointer bg-stone-100"
            >
              <BannerMedia
                key={`${nextSlide.url}-${(safeIdx + 1) % count}-side`}
                src={getMediaUrl(nextSlide.url)}
                alt={nextSlide.categoryName || collectionTitle || 'Next Collection'}
                loading="lazy"
                className="signature-slide-fade absolute inset-0 w-full h-full object-cover object-center transition-transform duration-600 ease-out group-hover:scale-[1.06]"
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/40 to-transparent" />
              {renderSlideCaption(nextSlide, true)}
            </button>
          )}
        </div>

        {hasMultiple && (
          <button
            type="button"
            onClick={handleNext}
            aria-label="Next collection"
            className="hidden sm:flex absolute right-0.5 top-1/2 -translate-y-1/2 z-10 w-[40px] h-[40px] items-center justify-center bg-transparent border-0 cursor-pointer hover:opacity-60 transition"
          >
            <svg width="32" height="8" viewBox="0 0 34 8" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path
                d="M34 4L28 0.5V7.5L34 4ZM0 4V4.7H28.8V4V3.3H0V4Z"
                fill="#0A0A0A"
              />
            </svg>
          </button>
        )}
      </div>

      {hasMultiple && (
        <div className="flex sm:hidden items-center justify-center gap-2 pt-3">
          {tiles.map((tile, idx) => (
            <button
              key={`dot-${idx}`}
              type="button"
              onClick={() => setActiveIdx(idx)}
              aria-label={`View slide ${idx + 1}${tile.categoryName ? `: ${tile.categoryName}` : ''}`}
              className={`h-1.5 rounded-full transition-all cursor-pointer border-0 p-0 ${
                idx === safeIdx ? 'w-6 bg-stone-900' : 'w-1.5 bg-stone-300'
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

SignatureSpotlightSlider.propTypes = {
  tiles: PropTypes.array,
  collectionTitle: PropTypes.string,
};

function getCoverflowSignedDiff(index, activeIndex, total) {
  let diff = index - activeIndex;
  if (diff > total / 2) diff -= total;
  if (diff < -total / 2) diff += total;
  return diff;
}

function getCoverflowSlot(diff) {
  if (diff === 0) return '0';
  if (diff === -1) return '-1';
  if (diff === 1) return '1';
  if (diff === -2) return '-2';
  if (diff === 2) return '2';
  return diff < 0 ? 'hidden-left' : 'hidden-right';
}

function CoverflowCarouselSlider({ tiles = [], collectionTitle = '', idPrefix = 'col' }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const dragRef = useRef({ active: false, startX: 0, moved: false });
  const touchStartXRef = useRef(null);
  const manualPauseUntilRef = useRef(0);

  const baseSlides = useMemo(
    () =>
      (Array.isArray(tiles) ? tiles : [])
        .filter((t) => t?.url)
        .map((tile, idx) => ({
          id: tile.id || `${idPrefix}-cf-${idx}`,
          title: String(tile.categoryName || '').trim(),
          url: getMediaUrl(tile.url),
          link: tile.link || '/shop',
        })),
    [tiles, idPrefix]
  );

  // Repeat shorter lists cleanly so stepped left/right offscreen cards wrap seamlessly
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
    }, 2800);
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
      let bestTarget = dotIdx;
      let bestDistance = Infinity;
      renderSlides.forEach((slide, rIdx) => {
        if (slide.dotIndex !== dotIdx) return;
        const dist = Math.abs(getCoverflowSignedDiff(rIdx, activeIndex, totalRender));
        if (dist < bestDistance) {
          bestDistance = dist;
          bestTarget = rIdx;
        }
      });
      setActiveIndex(bestTarget);
    },
    [activeIndex, baseSlides.length, renderSlides, totalRender]
  );

  if (baseSlides.length === 0) return null;

  const activeSlide = renderSlides[activeIndex] || baseSlides[0];
  const activeDotIndex = activeSlide?.dotIndex ?? (activeIndex % baseSlides.length);

  return (
    <div
      className="w-full"
      onMouseLeave={() => {
        setPaused(false);
        dragRef.current.active = false;
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') goStep(-1);
        if (e.key === 'ArrowRight') goStep(1);
      }}
    >
      {collectionTitle && (
        <div className="w-full text-center px-4 pb-5 sm:pb-7">
          <h2 className="font-serif text-[22px] sm:text-[28px] font-normal uppercase tracking-[0.08em] leading-[1.2] text-[#111]">
            {collectionTitle}
          </h2>
        </div>
      )}

      <div
        className="relative mx-auto h-[230px] sm:h-[315px] md:h-[365px] lg:h-[420px] w-full overflow-hidden select-none"
        onMouseDown={(e) => {
          if (totalRender <= 1 || e.button !== 0) return;
          setPaused(true);
          dragRef.current = { active: true, startX: e.clientX, moved: false };
        }}
        onMouseMove={(e) => {
          if (!dragRef.current.active) return;
          if (Math.abs(e.clientX - dragRef.current.startX) > 10) {
            dragRef.current.moved = true;
          }
        }}
        onMouseUp={(e) => {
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
        }}
        onTouchStart={(e) => {
          if (e.touches.length === 1) {
            touchStartXRef.current = e.touches[0].clientX;
            setPaused(true);
          }
        }}
        onTouchEnd={(e) => {
          const startX = touchStartXRef.current;
          touchStartXRef.current = null;
          setPaused(false);
          if (startX === null || totalRender <= 1 || !e.changedTouches.length) return;
          const dx = e.changedTouches[0].clientX - startX;
          if (Math.abs(dx) > 40) {
            goStep(dx < 0 ? 1 : -1);
          }
        }}
      >
        {renderSlides.map((slide, idx) => {
          const diff =
            totalRender === 1 ? 0 : getCoverflowSignedDiff(idx, activeIndex, totalRender);
          const slot = getCoverflowSlot(diff);
          const isCenter = slot === '0';

          const cardBody = (
            <div className="relative h-full w-full overflow-hidden rounded-2xl bg-stone-100">
              <BannerMedia
                src={getMediaUrl(slide.url)}
                alt={slide.title || collectionTitle || 'Collection Spotlight'}
                draggable={false}
                className={`h-full w-full object-cover select-none transition-transform duration-700 ${
                  isCenter ? 'group-hover/card:scale-[1.03]' : ''
                }`}
              />
            </div>
          );

          const sharedClass = `collection-coverflow-card group/card text-left w-[76%] sm:w-[60%] md:w-[52%] lg:w-[46%] max-w-[660px] h-[205px] sm:h-[285px] md:h-[335px] lg:h-[385px] rounded-2xl border overflow-hidden transition-shadow ${
            isCenter
              ? 'border-stone-200/90 shadow-[0_24px_60px_-18px_rgba(0,0,0,0.28)] cursor-pointer'
              : 'border-white/75 shadow-[0_14px_34px_-14px_rgba(0,0,0,0.18)] cursor-pointer'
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
                  } else {
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }
                }}
                className={sharedClass}
              >
                {cardBody}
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
              className={sharedClass}
            >
              {cardBody}
            </button>
          );
        })}

        {totalRender > 1 && (
          <>
            <button
              type="button"
              onClick={() => goStep(-1)}
              aria-label="Previous collection"
              className="absolute left-2 sm:left-5 top-1/2 -translate-y-1/2 z-40 flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-stone-200/90 bg-white/95 text-stone-800 shadow-md backdrop-blur-sm hover:bg-white hover:scale-105 active:scale-95 transition-all duration-200 cursor-pointer"
            >
              <HiOutlineChevronLeft className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>
            <button
              type="button"
              onClick={() => goStep(1)}
              aria-label="Next collection"
              className="absolute right-2 sm:right-5 top-1/2 -translate-y-1/2 z-40 flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-stone-200/90 bg-white/95 text-stone-800 shadow-md backdrop-blur-sm hover:bg-white hover:scale-105 active:scale-95 transition-all duration-200 cursor-pointer"
            >
              <HiOutlineChevronRight className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>
          </>
        )}
      </div>

      {activeSlide?.title && (
        <div className="mt-3.5 flex justify-center">
          <Link
            to={activeSlide.link}
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="group inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-4 py-1 text-xs font-medium text-stone-800 hover:border-stone-400 hover:text-stone-950 transition-all duration-300 shadow-2xs"
          >
            <span>{activeSlide.title}</span>
            <HiOutlineChevronRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
          </Link>
        </div>
      )}

      {baseSlides.length > 1 && (
        <div className="mt-3 sm:mt-3.5 flex items-center justify-center gap-2" role="tablist" aria-label="Collection slides">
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
                  isActive ? 'w-6 bg-stone-900' : 'w-2 bg-stone-300 hover:bg-stone-500 hover:w-3'
                }`}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

CoverflowCarouselSlider.propTypes = {
  tiles: PropTypes.array,
  collectionTitle: PropTypes.string,
  idPrefix: PropTypes.string,
};

const SHAPED_GRID_PRESETS = {
  diamond_tiles: 'diamond',
  octagon_facets: 'octagon',
  hexagon_facets: 'hexagon',
  heart_lockets: 'heart',
  teardrop_pear: 'teardrop',
  marquise_eyes: 'marquise',
  cushion_squircles: 'cushion',
  shield_crests: 'shield',
  starburst_gems: 'star',
  scallop_florals: 'scallop',
  ticket_notches: 'ticket',
  pentagon_gems: 'pentagon',
};

const ASPECT_RATIO_CLASS = {
  '1/1': 'aspect-square',
  '3/4': 'aspect-[3/4]',
  '4/3': 'aspect-[4/3]',
  '5/4': 'aspect-[5/4]',
  '16/10': 'aspect-[16/10]',
  '2/3': 'aspect-[2/3]',
};

const GAP_CLASS = {
  compact: 'gap-2.5 sm:gap-3',
  normal: 'gap-4 sm:gap-5',
  airy: 'gap-6 sm:gap-8',
};

function ShapedMediaFrame({
  shape = 'rounded',
  config = DEFAULT_CUSTOM_LAYOUT_CONFIG,
  clipId,
  aspectClass = 'aspect-square',
  img,
  alt,
  cover = false,
  frameStyle = 'clean',
  labelStyle = 'below',
  className = '',
}) {
  const { style, svgPath } = resolveShapePresentation(shape, config, clipId);
  const isGeometricClip = Boolean(
    svgPath ||
      ['diamond', 'pentagon', 'hexagon', 'octagon', 'star', 'ticket', 'ngon', 'custom_clip'].includes(shape)
  );

  const wrapperFrameClass =
    frameStyle === 'matted'
      ? 'rounded-2xl border border-stone-200/80 bg-white p-2.5 sm:p-3 shadow-xs group-hover:shadow-md transition-all duration-300'
      : frameStyle === 'bordered' && !isGeometricClip
      ? 'border border-stone-200/90 bg-white p-1.5 shadow-xs group-hover:shadow-md transition-all duration-300'
      : '';

  const innerFrameStyle = frameStyle === 'bordered' && !isGeometricClip ? style : undefined;

  return (
    <Link to={img.link} className={`group relative flex flex-col items-center text-center ${wrapperFrameClass} ${className}`}>
      {svgPath && (
        <svg className="pointer-events-none absolute h-0 w-0 overflow-hidden" aria-hidden="true">
          <defs>
            <clipPath id={clipId} clipPathUnits="objectBoundingBox">
              <path d={svgPath} />
            </clipPath>
          </defs>
        </svg>
      )}

      <div
        className={`relative w-full overflow-hidden bg-stone-100 shadow-xs group-hover:shadow-md transition-all duration-300 ${aspectClass}`}
        style={frameStyle === 'bordered' && !isGeometricClip ? innerFrameStyle : style}
      >
        <div className="h-full w-full overflow-hidden" style={frameStyle === 'bordered' && !isGeometricClip ? style : undefined}>
          <TileMedia src={img.url} alt={alt} cover={cover} />
        </div>

        {labelStyle === 'gradient' && img.categoryName && !isGeometricClip && (
          <div className="absolute inset-x-0 bottom-0 z-20 p-3 bg-gradient-to-t from-black/65 via-black/20 to-transparent text-left">
            <span className="text-xs sm:text-sm font-medium tracking-wide text-white">{img.categoryName}</span>
          </div>
        )}
      </div>

      {(labelStyle === 'pill' || (labelStyle === 'gradient' && isGeometricClip)) && img.categoryName && (
        <div className="pointer-events-none absolute inset-x-0 bottom-3 z-20 flex justify-center px-2">
          <span className="px-3 py-1 rounded-full bg-white/90 backdrop-blur-md text-[11px] font-semibold uppercase tracking-wider text-stone-900 shadow-sm truncate max-w-[90%]">
            {img.categoryName}
          </span>
        </div>
      )}

      {labelStyle === 'below' && img.categoryName && (
        <span className="mt-2.5 text-xs sm:text-sm font-medium tracking-wide text-stone-800">{img.categoryName}</span>
      )}
    </Link>
  );
}

ShapedMediaFrame.propTypes = {
  shape: PropTypes.string,
  config: PropTypes.object,
  clipId: PropTypes.string.isRequired,
  aspectClass: PropTypes.string,
  img: PropTypes.object.isRequired,
  alt: PropTypes.string,
  cover: PropTypes.bool,
  frameStyle: PropTypes.string,
  labelStyle: PropTypes.string,
  className: PropTypes.string,
};

/**
 * Renders full uncropped image (object-contain) over an ambient blurred copy
 * of the same image so any aspect ratio fits any frame/shape without cutting text.
 */
function TileMedia({ src, alt, imgClassName = '', cover = false }) {
  const resolved = getMediaUrl(src);
  if (cover || isVideoUrl(resolved)) {
    return (
      <BannerMedia
        src={resolved}
        alt={alt}
        loading="lazy"
        className={`h-full w-full ${cover ? 'object-cover' : 'object-contain bg-stone-900'} transition-transform duration-700 group-hover:scale-[1.03] ${imgClassName}`}
      />
    );
  }
  return (
    <div className="relative h-full w-full overflow-hidden">
      <img
        src={resolved}
        alt=""
        aria-hidden="true"
        loading="lazy"
        className="absolute inset-0 h-full w-full object-cover scale-110 blur-xl opacity-75 pointer-events-none"
      />
      <img
        src={resolved}
        alt={alt}
        loading="lazy"
        className={`relative z-10 h-full w-full object-contain transition-transform duration-700 group-hover:scale-[1.03] ${imgClassName}`}
      />
    </div>
  );
}

TileMedia.propTypes = {
  src: PropTypes.string,
  alt: PropTypes.string,
  imgClassName: PropTypes.string,
  cover: PropTypes.bool,
};

export default function CollectionBannerLayout({
  layout = 'bento_collage',
  layoutConfig = null,
  tiles = [],
  collectionTitle = '',
  idPrefix = 'col',
}) {
  const uniqueClipUid = useId().replace(/:/g, '');
  if (!Array.isArray(tiles) || tiles.length === 0) return null;

  const tileClass =
    'group relative block overflow-hidden rounded-2xl sm:rounded-[22px] bg-stone-100 shadow-2xs hover:shadow-md transition-shadow duration-300';

  if (layout === 'signature_spotlight') {
    return <SignatureSpotlightSlider tiles={tiles} collectionTitle={collectionTitle} />;
  }

  if (layout === 'coverflow_carousel') {
    return (
      <CoverflowCarouselSlider
        tiles={tiles}
        collectionTitle={collectionTitle}
        idPrefix={idPrefix}
      />
    );
  }

  if (layout === 'twin_split_hero') {
    const visibleTiles = tiles.slice(0, 4);
    const splitCols = visibleTiles.length === 1 ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2';
    return (
      <div className="w-full overflow-hidden">
        {collectionTitle && (
          <div className="w-full text-center px-4 pb-5 sm:pb-7">
            <h2 className="font-serif text-[22px] sm:text-[28px] font-normal uppercase tracking-[0.08em] leading-[1.2] text-[#111]">
              {collectionTitle}
            </h2>
          </div>
        )}
        <div className={`grid ${splitCols} gap-0 w-full`}>
          {visibleTiles.map((img, idx) => (
            <Link
              key={`${idPrefix}-twin-${idx}`}
              to={img.link}
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="group relative block w-full h-[360px] sm:h-[460px] lg:h-[580px] overflow-hidden bg-stone-100 text-white"
            >
              <BannerMedia
                src={getMediaUrl(img.url)}
                alt={img.categoryName || collectionTitle || `Collection ${idx + 1}`}
                loading={idx < 2 ? 'eager' : 'lazy'}
                className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.04]"
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[44%] bg-gradient-to-t from-black/65 via-black/25 to-transparent" />
              <div className="relative z-10 flex h-full flex-col items-center justify-end px-6 pb-8 sm:pb-10 lg:pb-12 text-center">
                {img.categoryName && (
                  <h3 className="font-serif text-[18px] sm:text-[22px] lg:text-[25px] font-normal tracking-[0.02em] text-white mb-3.5 drop-shadow-[0_1px_6px_rgba(0,0,0,0.35)]">
                    {img.categoryName}
                  </h3>
                )}
                <span className="inline-flex items-center justify-center min-w-[200px] sm:min-w-[240px] px-7 py-2.5 border border-white/85 text-[12px] sm:text-[13px] font-normal tracking-[0.06em] text-white bg-black/10 backdrop-blur-[2px] transition-all duration-300 group-hover:bg-white group-hover:text-stone-900 group-hover:border-white">
                  {img.ctaLabel || 'Shop Now'}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    );
  }

  if (layout === 'custom') {
    const cfg = { ...DEFAULT_CUSTOM_LAYOUT_CONFIG, ...(layoutConfig || {}) };
    const shape = cfg.shape || 'rounded';
    const gapCls = GAP_CLASS[cfg.gap] || GAP_CLASS.normal;
    const aspectCls = ASPECT_RATIO_CLASS[cfg.aspectRatio] || ASPECT_RATIO_CLASS['4/3'];
    const labelStyle = cfg.labelStyle || 'gradient';
    const frameStyle = cfg.frameStyle || 'clean';
    const gridStyle = cfg.gridStyle || 'grid_4';

    const renderTile = (img, idx, extraClass = '', overrideAspect = null, cover = false) => (
      <ShapedMediaFrame
        key={`${idPrefix}-custom-${idx}`}
        shape={shape}
        config={cfg}
        clipId={`${uniqueClipUid}-custom-${idx}`}
        aspectClass={overrideAspect || aspectCls}
        img={img}
        alt={img.categoryName || `${collectionTitle} ${idx + 1}`}
        cover={cover}
        frameStyle={frameStyle}
        labelStyle={labelStyle}
        className={extraClass}
      />
    );

    if (gridStyle === 'grid_2x2') {
      return (
        <div className={`grid grid-cols-1 md:grid-cols-2 ${gapCls}`}>
          {tiles.slice(0, 4).map((img, idx) => renderTile(img, idx))}
        </div>
      );
    }

    if (gridStyle === 'grid_3') {
      return (
        <div className={`grid grid-cols-1 sm:grid-cols-3 ${gapCls}`}>
          {tiles.slice(0, 3).map((img, idx) => renderTile(img, idx))}
        </div>
      );
    }

    if (gridStyle === 'bento' && tiles.length >= 4) {
      const [t1, t2, t3, t4] = tiles;
      return (
        <div className={`grid grid-cols-1 lg:grid-cols-2 ${gapCls}`}>
          <div className={`grid grid-cols-2 ${gapCls}`}>
            {renderTile(t1, 0, '', 'aspect-square', true)}
            {renderTile(t2, 1, '', 'aspect-square', true)}
            {renderTile(t3, 2, 'col-span-2', 'aspect-[2/1]', true)}
          </div>
          {renderTile(t4, 3, 'h-full', 'aspect-[2/1] lg:aspect-auto lg:h-full', true)}
        </div>
      );
    }

    if (gridStyle === 'bento_reverse' && tiles.length >= 4) {
      const [t1, t2, t3, t4] = tiles;
      return (
        <div className={`grid grid-cols-1 lg:grid-cols-2 ${gapCls}`}>
          {renderTile(t1, 0, 'h-full', 'aspect-[2/1] lg:aspect-auto lg:h-full', true)}
          <div className={`grid grid-cols-2 ${gapCls}`}>
            {renderTile(t2, 1, '', 'aspect-square', true)}
            {renderTile(t3, 2, '', 'aspect-square', true)}
            {renderTile(t4, 3, 'col-span-2', 'aspect-[2/1]', true)}
          </div>
        </div>
      );
    }

    if (gridStyle === 'hero_left') {
      const [hero, ...rest] = tiles;
      return (
        <div className={`grid grid-cols-1 lg:grid-cols-3 ${gapCls}`}>
          {renderTile(hero, 0, 'lg:col-span-2', 'aspect-[16/10] lg:h-full')}
          <div className={`grid grid-cols-3 lg:grid-cols-1 lg:grid-rows-3 ${gapCls}`}>
            {rest.slice(0, 3).map((img, idx) => renderTile(img, idx + 1, '', 'aspect-[4/3] lg:h-full'))}
          </div>
        </div>
      );
    }

    if (gridStyle === 'hero_top') {
      const [top, ...rest] = tiles;
      return (
        <div className="space-y-4 sm:space-y-5">
          {renderTile(top, 0, '', 'aspect-[21/9]')}
          <div className={`grid grid-cols-1 sm:grid-cols-3 ${gapCls}`}>
            {rest.slice(0, 3).map((img, idx) => renderTile(img, idx + 1))}
          </div>
        </div>
      );
    }

    if (gridStyle === 'center_spotlight' && tiles.length >= 4) {
      const [t1, t2, t3, t4] = tiles;
      return (
        <div className={`grid grid-cols-2 lg:grid-cols-12 items-stretch ${gapCls}`}>
          <div className={`col-span-2 lg:col-span-3 grid grid-cols-2 lg:grid-cols-1 ${gapCls}`}>
            {renderTile(t1, 0, '', 'aspect-[4/3]')}
            {renderTile(t2, 1, '', 'aspect-[4/3]')}
          </div>
          <div className="col-span-1 lg:col-span-6">
            {renderTile(t3, 2, 'h-full', 'aspect-[4/3] lg:aspect-auto lg:h-full')}
          </div>
          <div className="col-span-1 lg:col-span-3">
            {renderTile(t4, 3, 'h-full', 'aspect-[4/3] lg:aspect-auto lg:h-full')}
          </div>
        </div>
      );
    }

    if (gridStyle === 'staggered') {
      return (
        <div className={`grid grid-cols-2 lg:grid-cols-4 pb-4 ${gapCls}`}>
          {tiles.slice(0, 4).map((img, idx) =>
            renderTile(img, idx, idx % 2 === 1 ? 'lg:translate-y-5' : '')
          )}
        </div>
      );
    }

    if (gridStyle === 'filmstrip') {
      return (
        <div className={`flex overflow-x-auto pb-2 snap-x snap-mandatory no-scrollbar ${gapCls}`}>
          {tiles.map((img, idx) =>
            renderTile(img, idx, 'w-[76%] sm:w-[46%] lg:w-[32%] shrink-0 snap-center')
          )}
        </div>
      );
    }

    if (gridStyle === 'stack') {
      return (
        <div className="space-y-4 sm:space-y-5">
          {tiles.map((img, idx) => renderTile(img, idx, '', 'aspect-[21/7]'))}
        </div>
      );
    }

    return (
      <div className={`grid grid-cols-2 lg:grid-cols-4 ${gapCls}`}>
        {tiles.slice(0, 4).map((img, idx) => renderTile(img, idx))}
      </div>
    );
  }

  if (layout === 'bento_collage_reverse') {
    const [t1, t2, t3, t4] = tiles;
    if (!t1 || !t2 || !t3 || !t4) return null;
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-5 lg:aspect-[2/1]">
        <Link to={t1.link} className={`${tileClass} aspect-[2/1] lg:aspect-auto lg:h-full`}>
          <TileMedia src={t1.url} alt={t1.categoryName || `${collectionTitle} 1`} cover />
        </Link>
        <div className="grid grid-cols-2 grid-rows-[1fr_auto] gap-4 lg:gap-5 h-full">
          <Link to={t2.link} className={`${tileClass} aspect-square`}>
            <TileMedia src={t2.url} alt={t2.categoryName || `${collectionTitle} 2`} cover />
          </Link>
          <Link to={t3.link} className={`${tileClass} aspect-square`}>
            <TileMedia src={t3.url} alt={t3.categoryName || `${collectionTitle} 3`} cover />
          </Link>
          <Link to={t4.link} className={`${tileClass} col-span-2 aspect-[2/1]`}>
            <TileMedia src={t4.url} alt={t4.categoryName || `${collectionTitle} 4`} cover />
          </Link>
        </div>
      </div>
    );
  }

  if (layout === 'curated_grid_2x2') {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 lg:gap-6">
        {tiles.slice(0, 4).map((img, idx) => (
          <Link
            key={`${idPrefix}-${idx}`}
            to={img.link}
            className="group block rounded-2xl border border-stone-200/80 bg-white p-3.5 sm:p-4 shadow-2xs hover:shadow-md transition-all duration-300"
          >
            <div className="flex items-center justify-between gap-2 pb-3 px-0.5">
              <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.14em] text-stone-700 truncate">
                {img.categoryName || collectionTitle || 'CURATED COLLECTION'}
              </span>
              <span
                className="text-[10.5px] font-bold uppercase tracking-wider shrink-0 inline-flex items-center gap-0.5 group-hover:translate-x-0.5 transition-transform"
                style={{ color: 'var(--btn-primary-bg, #6f57d2)' }}
              >
                EXPLORE &rsaquo;
              </span>
            </div>
            <div className="aspect-[16/8.5] w-full overflow-hidden rounded-xl bg-stone-100">
              <TileMedia src={img.url} alt={img.categoryName || `${collectionTitle} ${idx + 1}`} />
            </div>
          </Link>
        ))}
      </div>
    );
  }

  if (layout === 'four_column_portrait') {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {tiles.slice(0, 4).map((img, idx) => (
          <Link key={`${idPrefix}-${idx}`} to={img.link} className={`${tileClass} aspect-[4/3]`}>
            <TileMedia src={img.url} alt={img.categoryName || `${collectionTitle} ${idx + 1}`} />
            {img.categoryName && (
              <div className="absolute inset-x-0 bottom-0 z-20 p-3 bg-gradient-to-t from-black/65 via-black/20 to-transparent">
                <span className="text-xs sm:text-sm font-medium tracking-wide text-white">{img.categoryName}</span>
              </div>
            )}
          </Link>
        ))}
      </div>
    );
  }

  if (layout === 'editorial_split') {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        {tiles.slice(0, 4).map((img, idx) => (
          <Link key={`${idPrefix}-${idx}`} to={img.link} className={`${tileClass} aspect-[16/10]`}>
            <TileMedia src={img.url} alt={img.categoryName || `${collectionTitle} ${idx + 1}`} />
          </Link>
        ))}
      </div>
    );
  }

  if (layout === 'arch_showcase') {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {tiles.slice(0, 4).map((img, idx) => (
          <Link key={`${idPrefix}-${idx}`} to={img.link} className="group flex flex-col items-center text-center">
            <div className="w-full aspect-square rounded-t-full rounded-b-2xl overflow-hidden border border-stone-200/80 bg-white p-1.5 shadow-xs group-hover:shadow-md transition-all duration-300">
              <div className="h-full w-full overflow-hidden rounded-t-full rounded-b-xl">
                <TileMedia src={img.url} alt={img.categoryName || `${collectionTitle} ${idx + 1}`} />
              </div>
            </div>
            {img.categoryName && (
              <span className="mt-2.5 text-xs sm:text-sm font-medium tracking-wide text-stone-800">{img.categoryName}</span>
            )}
          </Link>
        ))}
      </div>
    );
  }

  if (layout === 'circle_medallions') {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-7">
        {tiles.slice(0, 4).map((img, idx) => (
          <Link key={`${idPrefix}-${idx}`} to={img.link} className="group flex flex-col items-center text-center">
            <div className="w-full aspect-square rounded-full overflow-hidden border border-stone-200/80 bg-white p-2 shadow-xs group-hover:shadow-md transition-all duration-300">
              <div className="h-full w-full overflow-hidden rounded-full">
                <TileMedia src={img.url} alt={img.categoryName || `${collectionTitle} ${idx + 1}`} />
              </div>
            </div>
            {img.categoryName && (
              <span className="mt-3 text-xs sm:text-sm font-medium tracking-wide text-stone-800">{img.categoryName}</span>
            )}
          </Link>
        ))}
      </div>
    );
  }

  if (layout === 'oval_cameo') {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {tiles.slice(0, 4).map((img, idx) => (
          <Link key={`${idPrefix}-${idx}`} to={img.link} className="group flex flex-col items-center text-center">
            <div className="w-full aspect-[4/3] rounded-[50%] overflow-hidden border border-stone-200/80 bg-white p-1.5 shadow-xs group-hover:shadow-md transition-all duration-300">
              <div className="h-full w-full overflow-hidden rounded-[50%]">
                <TileMedia src={img.url} alt={img.categoryName || `${collectionTitle} ${idx + 1}`} />
              </div>
            </div>
            {img.categoryName && (
              <span className="mt-2.5 text-xs sm:text-sm font-medium tracking-wide text-stone-800">{img.categoryName}</span>
            )}
          </Link>
        ))}
      </div>
    );
  }

  if (layout === 'pill_capsules') {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {tiles.slice(0, 4).map((img, idx) => (
          <Link key={`${idPrefix}-${idx}`} to={img.link} className="group flex flex-col items-center text-center">
            <div className="w-full aspect-[5/4] rounded-full overflow-hidden border border-stone-200/80 bg-stone-100 shadow-xs group-hover:shadow-md transition-all duration-300">
              <TileMedia src={img.url} alt={img.categoryName || `${collectionTitle} ${idx + 1}`} />
            </div>
            {img.categoryName && (
              <span className="mt-2.5 text-xs sm:text-sm font-medium tracking-wide text-stone-800">{img.categoryName}</span>
            )}
          </Link>
        ))}
      </div>
    );
  }

  if (SHAPED_GRID_PRESETS[layout]) {
    const presetShape = SHAPED_GRID_PRESETS[layout];
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {tiles.slice(0, 4).map((img, idx) => (
          <ShapedMediaFrame
            key={`${idPrefix}-${idx}`}
            shape={presetShape}
            clipId={`${uniqueClipUid}-preset-${idx}`}
            aspectClass="aspect-square"
            img={img}
            alt={img.categoryName || `${collectionTitle} ${idx + 1}`}
            frameStyle="clean"
            labelStyle="below"
          />
        ))}
      </div>
    );
  }

  if (layout === 'center_spotlight' && tiles.length >= 4) {
    const [t1, t2, t3, t4] = tiles;
    return (
      <div className="grid grid-cols-2 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch">
        <div className="col-span-2 lg:col-span-3 grid grid-cols-2 lg:grid-cols-1 gap-4 sm:gap-5">
          <Link to={t1.link} className={`${tileClass} aspect-[4/3]`}>
            <TileMedia src={t1.url} alt={t1.categoryName || `${collectionTitle} 1`} />
          </Link>
          <Link to={t2.link} className={`${tileClass} aspect-[4/3]`}>
            <TileMedia src={t2.url} alt={t2.categoryName || `${collectionTitle} 2`} />
          </Link>
        </div>
        <Link to={t3.link} className={`${tileClass} col-span-1 lg:col-span-6 aspect-[4/3] lg:aspect-auto lg:h-full`}>
          <TileMedia src={t3.url} alt={t3.categoryName || `${collectionTitle} 3`} />
          {t3.categoryName && (
            <div className="absolute inset-x-0 bottom-0 z-20 p-4 bg-gradient-to-t from-black/65 via-black/20 to-transparent">
              <span className="text-sm sm:text-base font-medium tracking-wide text-white">{t3.categoryName}</span>
            </div>
          )}
        </Link>
        <Link to={t4.link} className={`${tileClass} col-span-1 lg:col-span-3 aspect-[4/3] lg:aspect-auto lg:h-full`}>
          <TileMedia src={t4.url} alt={t4.categoryName || `${collectionTitle} 4`} />
        </Link>
      </div>
    );
  }

  if (layout === 'tiered_arch_trio') {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 py-4">
        {tiles.slice(0, 4).map((img, idx) => (
          <Link
            key={`${idPrefix}-${idx}`}
            to={img.link}
            className={`group flex flex-col items-center text-center transition-transform duration-300 ${
              idx % 2 === 1 ? 'lg:-translate-y-4' : 'lg:translate-y-2'
            }`}
          >
            <div className="w-full aspect-[3/4] rounded-t-full rounded-b-2xl overflow-hidden border border-stone-200/90 bg-white p-1.5 shadow-xs group-hover:shadow-md transition-all duration-300">
              <div className="h-full w-full overflow-hidden rounded-t-full rounded-b-xl">
                <TileMedia src={img.url} alt={img.categoryName || `${collectionTitle} ${idx + 1}`} />
              </div>
            </div>
            {img.categoryName && (
              <span className="mt-2.5 text-xs sm:text-sm font-medium tracking-wide text-stone-800">{img.categoryName}</span>
            )}
          </Link>
        ))}
      </div>
    );
  }

  if (layout === 'diamond_mosaic') {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {tiles.slice(0, 4).map((img, idx) => (
          <ShapedMediaFrame
            key={`${idPrefix}-${idx}`}
            shape={idx % 2 === 0 ? 'diamond' : 'octagon'}
            clipId={`${uniqueClipUid}-mosaic-${idx}`}
            aspectClass="aspect-square"
            img={img}
            alt={img.categoryName || `${collectionTitle} ${idx + 1}`}
            frameStyle="clean"
            labelStyle="below"
          />
        ))}
      </div>
    );
  }

  if (layout === 'featured_left_strip') {
    const [hero, ...rest] = tiles;
    return (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-5">
        <Link to={hero.link} className={`${tileClass} lg:col-span-2 aspect-[16/10] lg:aspect-auto lg:min-h-[420px]`}>
          <TileMedia src={hero.url} alt={hero.categoryName || `${collectionTitle} 1`} />
        </Link>
        <div className="grid grid-cols-3 lg:grid-cols-1 lg:grid-rows-3 gap-3 lg:gap-4">
          {rest.slice(0, 3).map((img, idx) => (
            <Link key={`${idPrefix}-${idx}`} to={img.link} className={`${tileClass} aspect-[4/3] lg:aspect-auto`}>
              <TileMedia src={img.url} alt={img.categoryName || `${collectionTitle} ${idx + 2}`} />
            </Link>
          ))}
        </div>
      </div>
    );
  }

  if (layout === 'featured_top_strip') {
    const [top, ...rest] = tiles;
    return (
      <div className="space-y-4 sm:space-y-5">
        <Link to={top.link} className={`${tileClass} aspect-[21/9]`}>
          <TileMedia src={top.url} alt={top.categoryName || `${collectionTitle} 1`} />
        </Link>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
          {rest.slice(0, 3).map((img, idx) => (
            <Link key={`${idPrefix}-${idx}`} to={img.link} className={`${tileClass} aspect-[4/3]`}>
              <TileMedia src={img.url} alt={img.categoryName || `${collectionTitle} ${idx + 2}`} />
            </Link>
          ))}
        </div>
      </div>
    );
  }

  if (layout === 'staggered_masonry') {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 pb-4">
        {tiles.slice(0, 4).map((img, idx) => (
          <Link
            key={`${idPrefix}-${idx}`}
            to={img.link}
            className={`${tileClass} aspect-[4/3] ${idx % 2 === 1 ? 'lg:translate-y-5' : ''}`}
          >
            <TileMedia src={img.url} alt={img.categoryName || `${collectionTitle} ${idx + 1}`} />
          </Link>
        ))}
      </div>
    );
  }

  if (layout === 'polaroid_frames') {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {tiles.slice(0, 4).map((img, idx) => (
          <Link
            key={`${idPrefix}-${idx}`}
            to={img.link}
            className="group rounded-2xl border border-stone-200/80 bg-white p-2.5 sm:p-3 shadow-xs hover:shadow-md transition-all duration-300"
          >
            <div className="aspect-[4/3] w-full overflow-hidden rounded-xl bg-stone-100">
              <TileMedia src={img.url} alt={img.categoryName || `${collectionTitle} ${idx + 1}`} />
            </div>
            <div className="pt-2.5 pb-1 text-center">
              <span className="text-xs sm:text-sm font-medium text-stone-800 tracking-wide">
                {img.categoryName || collectionTitle || `Collection ${idx + 1}`}
              </span>
            </div>
          </Link>
        ))}
      </div>
    );
  }

  if (layout === 'magazine_lookbook') {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {tiles.slice(0, 4).map((img, idx) => (
          <Link key={`${idPrefix}-${idx}`} to={img.link} className={`${tileClass} aspect-[4/3]`}>
            <TileMedia src={img.url} alt={img.categoryName || `${collectionTitle} ${idx + 1}`} />
            <div className="absolute inset-0 z-20 flex items-end justify-center p-3">
              <span className="px-3.5 py-1.5 rounded-full bg-white/90 backdrop-blur-md text-[11px] font-semibold uppercase tracking-wider text-stone-900 shadow-sm">
                {img.categoryName || 'Explore'}
              </span>
            </div>
          </Link>
        ))}
      </div>
    );
  }

  if (layout === 'horizontal_filmstrip') {
    return (
      <div className="flex gap-4 sm:gap-5 overflow-x-auto pb-2 snap-x snap-mandatory no-scrollbar">
        {tiles.map((img, idx) => (
          <Link
            key={`${idPrefix}-${idx}`}
            to={img.link}
            className={`${tileClass} w-[76%] sm:w-[46%] lg:w-[32%] shrink-0 snap-center aspect-[4/3]`}
          >
            <TileMedia src={img.url} alt={img.categoryName || `${collectionTitle} ${idx + 1}`} />
          </Link>
        ))}
      </div>
    );
  }

  if (layout === 'panoramic_stack') {
    return (
      <div className="space-y-4 sm:space-y-5">
        {tiles.map((img, idx) => (
          <Link key={`${idPrefix}-${idx}`} to={img.link} className={`${tileClass} aspect-[21/7]`}>
            <TileMedia src={img.url} alt={img.categoryName || `${collectionTitle} ${idx + 1}`} />
          </Link>
        ))}
      </div>
    );
  }

  if (layout === 'leaf_petal') {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {tiles.slice(0, 4).map((img, idx) => (
          <Link
            key={`${idPrefix}-${idx}`}
            to={img.link}
            className="group relative block aspect-[4/3] overflow-hidden rounded-tl-[48px] rounded-br-[48px] rounded-tr-xl rounded-bl-xl bg-stone-100 shadow-2xs hover:shadow-md transition-all duration-300"
          >
            <TileMedia src={img.url} alt={img.categoryName || `${collectionTitle} ${idx + 1}`} />
            {img.categoryName && (
              <div className="absolute inset-x-0 bottom-0 z-20 p-3 bg-gradient-to-t from-black/60 via-black/15 to-transparent">
                <span className="text-xs sm:text-sm font-medium tracking-wide text-white">{img.categoryName}</span>
              </div>
            )}
          </Link>
        ))}
      </div>
    );
  }

  // Default: 'bento_collage'
  const [image1, image2, image3, image4] = tiles;
  if (!image1 || !image2 || !image3 || !image4) return null;
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-5 lg:aspect-[2/1]">
      <div className="grid grid-cols-2 grid-rows-[1fr_auto] gap-4 lg:gap-5 h-full">
        <Link to={image1.link} className={`${tileClass} aspect-square`}>
          <TileMedia src={image1.url} alt={image1.categoryName || `${collectionTitle} 1`} cover />
        </Link>
        <Link to={image2.link} className={`${tileClass} aspect-square`}>
          <TileMedia src={image2.url} alt={image2.categoryName || `${collectionTitle} 2`} cover />
        </Link>
        <Link to={image3.link} className={`${tileClass} col-span-2 aspect-[2/1]`}>
          <TileMedia src={image3.url} alt={image3.categoryName || `${collectionTitle} 3`} cover />
        </Link>
      </div>
      <Link to={image4.link} className={`${tileClass} aspect-[2/1] lg:aspect-auto lg:h-full`}>
        <TileMedia src={image4.url} alt={image4.categoryName || `${collectionTitle} 4`} cover />
      </Link>
    </div>
  );
}

CollectionBannerLayout.propTypes = {
  layout: PropTypes.string,
  layoutConfig: PropTypes.object,
  tiles: PropTypes.array,
  collectionTitle: PropTypes.string,
  idPrefix: PropTypes.string,
};
