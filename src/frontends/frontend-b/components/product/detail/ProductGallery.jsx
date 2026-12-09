import { useCallback, useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import {
  HiHeart,
  HiOutlineArrowsExpand,
  HiOutlineChevronLeft,
  HiOutlineChevronRight,
  HiOutlineHeart,
  HiOutlinePlay,
  HiOutlineShare,
} from 'react-icons/hi';
import VtoGalleryCard from '../../VtoGalleryCard';

const LENS_SIZE = 160;
const ZOOM_FACTOR = 2.6;

/**
 * Studio gallery viewer with floating magnifier loupe, VTO/video support,
 * wishlist/share/expand controls, and thumbnail strip.
 */
export default function ProductGallery({
  gallerySlides = [],
  activeMediaIdx = 0,
  onSelectMedia,
  activeMedia = null,
  title = '',
  skinTone = 0,
  onSkinToneChange,
  wishlisted = false,
  onToggleWishlist,
  onShare,
  onOpenLightbox,
}) {
  const zoomContainerRef = useRef(null);
  const thumbsContainerRef = useRef(null);
  const thumbBtnRefs = useRef([]);
  const [lensHovered, setLensHovered] = useState(false);
  const [lensCoords, setLensCoords] = useState({ x: 0, y: 0, width: 0, height: 0 });
  const [thumbScroll, setThumbScroll] = useState({ canLeft: false, canRight: false });

  const updateThumbScroll = useCallback(() => {
    const el = thumbsContainerRef.current;
    if (!el) {
      setThumbScroll({ canLeft: false, canRight: false });
      return;
    }
    const maxScroll = el.scrollWidth - el.clientWidth;
    setThumbScroll({
      canLeft: el.scrollLeft > 4,
      canRight: maxScroll > 4 && el.scrollLeft < maxScroll - 4,
    });
  }, []);

  useEffect(() => {
    const raf = window.requestAnimationFrame(updateThumbScroll);
    window.addEventListener('resize', updateThumbScroll);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', updateThumbScroll);
    };
  }, [gallerySlides.length, updateThumbScroll]);

  useEffect(() => {
    const activeEl = thumbBtnRefs.current[activeMediaIdx];
    if (activeEl && typeof activeEl.scrollIntoView === 'function') {
      activeEl.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
    const timer = window.setTimeout(updateThumbScroll, 220);
    return () => window.clearTimeout(timer);
  }, [activeMediaIdx, gallerySlides.length, updateThumbScroll]);

  const scrollThumbStrip = (direction) => {
    const el = thumbsContainerRef.current;
    if (!el) return;
    const step = Math.max(200, el.clientWidth * 0.65);
    el.scrollBy({ left: direction * step, behavior: 'smooth' });
  };

  const isImageActive = Boolean(
    activeMedia && activeMedia.mediaType !== 'video' && activeMedia.mediaType !== 'vto'
  );

  const updateLensCoords = (e) => {
    if (!isImageActive || !zoomContainerRef.current) return;
    const rect = zoomContainerRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
    const y = Math.max(0, Math.min(e.clientY - rect.top, rect.height));
    setLensCoords({ x, y, width: rect.width, height: rect.height });
  };

  const lensLeft =
    lensCoords.width > 0
      ? Math.max(0, Math.min(lensCoords.x - LENS_SIZE / 2, lensCoords.width - LENS_SIZE))
      : 0;
  const lensTop =
    lensCoords.height > 0
      ? Math.max(0, Math.min(lensCoords.y - LENS_SIZE / 2, lensCoords.height - LENS_SIZE))
      : 0;

  return (
    <div className="lg:col-span-6 w-full max-w-[560px] mx-auto space-y-4 lg:sticky lg:top-28">
      <div
        ref={zoomContainerRef}
        onMouseEnter={(e) => {
          if (!isImageActive) return;
          updateLensCoords(e);
          setLensHovered(true);
        }}
        onMouseMove={updateLensCoords}
        onMouseLeave={() => setLensHovered(false)}
        onTouchStart={() => setLensHovered(false)}
        className={`group relative aspect-square overflow-hidden rounded-3xl border border-[#eceaf6] bg-[#faf9ff] select-none ${
          isImageActive ? 'cursor-crosshair' : ''
        }`}
      >
        {activeMedia ? (
          activeMedia.mediaType === 'vto' ? (
            <VtoGalleryCard
              vtoData={activeMedia.vtoData}
              skinTone={skinTone}
              onSkinToneChange={onSkinToneChange}
              onClick={onOpenLightbox}
              sliderClassName={gallerySlides.length > 1 ? 'right-14 sm:right-16' : 'right-3 sm:right-5'}
              className="h-full w-full !border-0"
            />
          ) : activeMedia.mediaType === 'video' ? (
            <video
              key={activeMedia.url}
              src={activeMedia.url}
              autoPlay
              loop
              muted
              playsInline
              controls
              className="h-full w-full object-cover"
            />
          ) : (
            <img
              src={activeMedia.url}
              alt={title}
              onClick={onOpenLightbox}
              draggable={false}
              className="h-full w-full object-cover"
            />
          )
        ) : (
          <div className="flex h-full items-center justify-center text-xs text-[#8b84a8]">
            No studio image available
          </div>
        )}

        {/* Floating Magnifier Loupe Lens (Desktop Hover on Images) */}
        {isImageActive && lensHovered && lensCoords.width > 0 && (
          <div
            className="hidden sm:block absolute pointer-events-none z-20 border border-white/90 rounded-sm overflow-hidden bg-white"
            style={{
              width: `${LENS_SIZE}px`,
              height: `${LENS_SIZE}px`,
              left: `${lensLeft}px`,
              top: `${lensTop}px`,
              boxShadow:
                '0 16px 36px -4px rgba(0, 0, 0, 0.35), 0 6px 14px -2px rgba(0, 0, 0, 0.25), inset 0 0 0 1px rgba(255, 255, 255, 0.7)',
            }}
          >
            <div
              style={{
                position: 'absolute',
                width: `${lensCoords.width}px`,
                height: `${lensCoords.height}px`,
                left: `${-lensLeft}px`,
                top: `${-lensTop}px`,
                transformOrigin: `${lensCoords.x}px ${lensCoords.y}px`,
                transform: `scale(${ZOOM_FACTOR})`,
              }}
              className="bg-white"
            >
              <img
                src={activeMedia.url}
                alt=""
                draggable={false}
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        )}

        {gallerySlides.length > 1 && (
          <div className="absolute bottom-3 left-3 z-20 rounded-full bg-black/55 backdrop-blur-xs px-2.5 py-0.5 text-[10px] font-semibold text-white tabular-nums pointer-events-none">
            {activeMediaIdx + 1} / {gallerySlides.length}
          </div>
        )}

        {isImageActive && (
          <div className="hidden sm:block absolute bottom-3 right-3 z-10 rounded-full bg-black/55 px-2.5 py-0.5 text-[10px] font-medium text-white opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
            Click to expand
          </div>
        )}

        {/* Floating Controls */}
        <div
          onMouseEnter={() => setLensHovered(false)}
          className="absolute right-2.5 top-2.5 sm:right-4 sm:top-4 z-30 flex flex-col gap-1.5 sm:gap-2"
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleWishlist?.();
            }}
            aria-label="Toggle wishlist"
            className="flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-[#eceaf6] bg-white/95 text-[#241b52] shadow-sm hover:scale-105 transition cursor-pointer"
          >
            {wishlisted ? (
              <HiHeart className="h-4 w-4 sm:h-5 sm:w-5 text-rose-500" />
            ) : (
              <HiOutlineHeart className="h-4 w-4 sm:h-5 sm:w-5" />
            )}
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onShare?.();
            }}
            aria-label="Share product"
            className="flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-[#eceaf6] bg-white/95 text-[#241b52] shadow-sm hover:scale-105 transition cursor-pointer"
          >
            <HiOutlineShare className="h-4 w-4 sm:h-5 sm:w-5" />
          </button>
          {activeMedia && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenLightbox?.();
              }}
              aria-label="Expand media"
              className="flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-[#eceaf6] bg-white/95 text-[#241b52] shadow-sm hover:scale-105 transition cursor-pointer"
            >
              <HiOutlineArrowsExpand className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>
          )}
        </div>

        {gallerySlides.length > 1 && (
          <>
            <button
              type="button"
              onMouseEnter={() => setLensHovered(false)}
              onClick={(e) => {
                e.stopPropagation();
                setLensHovered(false);
                onSelectMedia?.((activeMediaIdx - 1 + gallerySlides.length) % gallerySlides.length);
              }}
              aria-label="Previous image"
              className="absolute left-3 top-1/2 -translate-y-1/2 z-30 flex h-9 w-9 items-center justify-center rounded-full bg-white/85 text-[#241b52] shadow hover:bg-white transition cursor-pointer"
            >
              <HiOutlineChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onMouseEnter={() => setLensHovered(false)}
              onClick={(e) => {
                e.stopPropagation();
                setLensHovered(false);
                onSelectMedia?.((activeMediaIdx + 1) % gallerySlides.length);
              }}
              aria-label="Next image"
              className="absolute right-3 top-1/2 -translate-y-1/2 z-30 flex h-9 w-9 items-center justify-center rounded-full bg-white/85 text-[#241b52] shadow hover:bg-white transition cursor-pointer"
            >
              <HiOutlineChevronRight className="h-5 w-5" />
            </button>
          </>
        )}
      </div>

      {/* Thumbnail Strip with Responsive Scroll Arrows & Edge Fades */}
      {gallerySlides.length > 1 && (
        <div className="relative">
          {thumbScroll.canLeft && (
            <div className="pointer-events-none absolute inset-y-0 left-0 z-20 flex items-center pl-1 pr-5 bg-gradient-to-r from-white via-white/90 to-transparent">
              <button
                type="button"
                onClick={() => scrollThumbStrip(-1)}
                aria-label="Scroll thumbnails left"
                className="pointer-events-auto flex h-8 w-8 items-center justify-center rounded-full border border-[#eceaf6] bg-white text-[#241b52] shadow-md hover:scale-105 hover:border-[#6f57d2]/40 transition cursor-pointer"
              >
                <HiOutlineChevronLeft className="h-4 w-4" />
              </button>
            </div>
          )}

          <div
            ref={thumbsContainerRef}
            onScroll={updateThumbScroll}
            className="flex items-center gap-2.5 overflow-x-auto no-scrollbar scroll-smooth py-1 px-0.5"
          >
            {gallerySlides.map((m, idx) => {
              const isSelected = idx === activeMediaIdx;
              return (
                <button
                  key={m.key}
                  ref={(node) => {
                    thumbBtnRefs.current[idx] = node;
                  }}
                  type="button"
                  onClick={() => {
                    setLensHovered(false);
                    onSelectMedia?.(idx);
                  }}
                  aria-label={
                    m.mediaType === 'vto' ? 'Virtual Try-On view' : `Product view ${idx + 1}`
                  }
                  className={`relative h-16 w-16 sm:h-20 sm:w-20 shrink-0 overflow-hidden rounded-2xl border-2 bg-[#faf9ff] transition cursor-pointer ${
                    isSelected
                      ? 'border-[#6f57d2] ring-2 ring-[#6f57d2]/20'
                      : 'border-[#eceaf6] hover:border-[#c8bef2]'
                  }`}
                >
                  {m.mediaType === 'vto' ? (
                    <div className="relative h-full w-full bg-white">
                      <VtoGalleryCard
                        vtoData={m.vtoData}
                        skinTone={skinTone}
                        showSlider={false}
                        compact
                        className="h-full w-full !border-0"
                      />
                      <span className="absolute bottom-1 left-1/2 -translate-x-1/2 z-20 rounded-full bg-[#241b52]/85 px-1.5 py-[1px] text-[8px] font-bold uppercase tracking-wider text-white whitespace-nowrap">
                        Try On
                      </span>
                    </div>
                  ) : m.mediaType === 'video' ? (
                    <div className="relative h-full w-full bg-white">
                      <video
                        src={`${m.url}#t=0.1`}
                        muted
                        playsInline
                        preload="metadata"
                        className="h-full w-full object-cover pointer-events-none"
                      />
                      <span className="absolute inset-0 flex items-center justify-center bg-black/15">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-[#241b52] shadow-sm">
                          <HiOutlinePlay className="h-3.5 w-3.5 translate-x-[0.5px]" />
                        </span>
                      </span>
                    </div>
                  ) : (
                    <img src={m.url} alt="" className="h-full w-full object-cover" />
                  )}
                </button>
              );
            })}
          </div>

          {thumbScroll.canRight && (
            <div className="pointer-events-none absolute inset-y-0 right-0 z-20 flex items-center pr-1 pl-5 bg-gradient-to-l from-white via-white/90 to-transparent">
              <button
                type="button"
                onClick={() => scrollThumbStrip(1)}
                aria-label="Scroll thumbnails right"
                className="pointer-events-auto flex h-8 w-8 items-center justify-center rounded-full border border-[#eceaf6] bg-white text-[#241b52] shadow-md hover:scale-105 hover:border-[#6f57d2]/40 transition cursor-pointer"
              >
                <HiOutlineChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

ProductGallery.propTypes = {
  gallerySlides: PropTypes.arrayOf(PropTypes.object),
  activeMediaIdx: PropTypes.number,
  onSelectMedia: PropTypes.func,
  activeMedia: PropTypes.object,
  title: PropTypes.string,
  skinTone: PropTypes.number,
  onSkinToneChange: PropTypes.func,
  wishlisted: PropTypes.bool,
  onToggleWishlist: PropTypes.func,
  onShare: PropTypes.func,
  onOpenLightbox: PropTypes.func,
};
