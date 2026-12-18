import { useCallback, useEffect, useRef } from 'react';
import PropTypes from 'prop-types';
import {
  HiOutlineChevronLeft,
  HiOutlineChevronRight,
  HiOutlinePlay,
  HiOutlineX,
} from 'react-icons/hi';
import VtoGalleryCard from '../../VtoGalleryCard';

/**
 * Fullscreen lightbox viewer supporting keyboard, mouse-wheel, and touch-swipe
 * navigation across studio photos, videos, and live Virtual Try-On slides.
 */
export default function ProductImageLightboxModal({
  isOpen = false,
  onClose,
  activeMedia = null,
  activeMediaIdx = 0,
  onSelectMedia,
  lightboxSlides = [],
  title = '',
  skinTone = 0,
  onSkinToneChange,
}) {
  const lightboxStageRef = useRef(null);
  const lastLightboxWheelTimeRef = useRef(0);
  const lightboxTouchStartXRef = useRef(null);

  const stepLightbox = useCallback(
    (delta) => {
      if (lightboxSlides.length <= 1) return;
      const pos = lightboxSlides.findIndex((s) => s.mediaIdx === activeMediaIdx);
      const safePos = pos >= 0 ? pos : 0;
      const nextPos = (safePos + delta + lightboxSlides.length) % lightboxSlides.length;
      onSelectMedia?.(lightboxSlides[nextPos].mediaIdx);
    },
    [lightboxSlides, activeMediaIdx, onSelectMedia]
  );

  useEffect(() => {
    if (!isOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose?.();
      } else if ((e.key === 'ArrowRight' || e.key === 'ArrowDown') && lightboxSlides.length > 1) {
        e.preventDefault();
        stepLightbox(1);
      } else if ((e.key === 'ArrowLeft' || e.key === 'ArrowUp') && lightboxSlides.length > 1) {
        e.preventDefault();
        stepLightbox(-1);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, lightboxSlides.length, stepLightbox, onClose]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const stageEl = lightboxStageRef.current;
    if (!stageEl) return undefined;

    const handleWheel = (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (lightboxSlides.length <= 1) return;

      const now = Date.now();
      if (now - lastLightboxWheelTimeRef.current < 220) return;

      const primaryDelta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      if (Math.abs(primaryDelta) < 12) return;

      stepLightbox(primaryDelta > 0 ? 1 : -1);
      lastLightboxWheelTimeRef.current = now;
    };

    stageEl.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      stageEl.removeEventListener('wheel', handleWheel);
    };
  }, [isOpen, lightboxSlides.length, stepLightbox]);

  if (!isOpen || !activeMedia) return null;

  return (
    <div
      ref={lightboxStageRef}
      role="dialog"
      aria-modal="true"
      aria-label="Product media viewer"
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#0f0b24]/85 p-3 sm:p-6 backdrop-blur-sm select-none"
      onClick={onClose}
      onTouchStart={(e) => {
        lightboxTouchStartXRef.current = e.touches?.[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        const startX = lightboxTouchStartXRef.current;
        const endX = e.changedTouches?.[0]?.clientX ?? null;
        lightboxTouchStartXRef.current = null;
        if (startX === null || endX === null) return;
        const diff = startX - endX;
        if (Math.abs(diff) > 40) {
          stepLightbox(diff > 0 ? 1 : -1);
        }
      }}
    >
      {/* Top-right counter & close */}
      <div
        className="absolute right-4 top-4 sm:right-6 sm:top-5 z-20 flex items-center gap-2.5"
        onClick={(e) => e.stopPropagation()}
      >
        {lightboxSlides.length > 1 && (
          <span className="rounded-full bg-white/15 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-xs border border-white/20">
            {Math.max(1, lightboxSlides.findIndex((s) => s.mediaIdx === activeMediaIdx) + 1)} /{' '}
            {lightboxSlides.length}
          </span>
        )}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close image viewer"
          title="Close (Esc)"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#2c2c54] shadow-lg hover:bg-[#f2f0fa] transition cursor-pointer"
        >
          <HiOutlineX className="h-5 w-5" />
        </button>
      </div>

      {/* Stage: Prev / Image / Next */}
      <div className="relative flex w-full max-w-4xl flex-1 items-center justify-center min-h-0">
        {lightboxSlides.length > 1 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              stepLightbox(-1);
            }}
            aria-label="Previous image"
            className="absolute left-1 sm:-left-4 z-20 flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full bg-white/90 text-[#2c2c54] shadow-lg hover:bg-white hover:scale-105 transition cursor-pointer"
          >
            <HiOutlineChevronLeft className="h-5 w-5" />
          </button>
        )}

        <div
          onClick={(e) => e.stopPropagation()}
          className="relative flex max-h-[76vh] max-w-[94vw] sm:max-w-[78vw] items-center justify-center overflow-hidden rounded-2xl bg-white p-2 sm:p-4 shadow-2xl"
        >
          {activeMedia.mediaType === 'vto' ? (
            <div className="w-[min(68vh,84vw)] aspect-square overflow-hidden rounded-xl">
              <VtoGalleryCard
                vtoData={activeMedia.vtoData}
                skinTone={skinTone}
                onSkinToneChange={onSkinToneChange}
                sliderClassName={
                  lightboxSlides.length > 1 ? 'right-12 sm:right-5' : 'right-3 sm:right-5'
                }
                className="h-full w-full !border-0"
              />
            </div>
          ) : activeMedia.mediaType === 'video' ? (
            <video
              key={activeMedia.url}
              src={activeMedia.url}
              autoPlay
              loop
              muted
              playsInline
              controls
              className="max-h-[72vh] max-w-full rounded-xl object-contain"
            />
          ) : (
            <img
              key={activeMedia.url}
              src={activeMedia.url}
              alt={title}
              className="max-h-[72vh] max-w-full rounded-xl object-contain"
            />
          )}
        </div>

        {lightboxSlides.length > 1 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              stepLightbox(1);
            }}
            aria-label="Next image"
            className="absolute right-1 sm:-right-4 z-20 flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full bg-white/90 text-[#2c2c54] shadow-lg hover:bg-white hover:scale-105 transition cursor-pointer"
          >
            <HiOutlineChevronRight className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Bottom Thumbnail Strip + Scroll Hint */}
      {lightboxSlides.length > 1 && (
        <div
          className="mt-3 flex flex-col items-center gap-2 z-20 max-w-full"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar rounded-2xl bg-white/10 p-1.5 backdrop-blur-xs border border-white/15 max-w-[92vw]">
            {lightboxSlides.map((slide) => {
              const isActive = slide.mediaIdx === activeMediaIdx;
              return (
                <button
                  key={slide.key}
                  type="button"
                  onClick={() => onSelectMedia?.(slide.mediaIdx)}
                  aria-label={
                    slide.mediaType === 'vto'
                      ? 'Virtual Try-On view'
                      : `View media ${slide.mediaIdx + 1}`
                  }
                  className={`relative h-12 w-12 sm:h-14 sm:w-14 shrink-0 overflow-hidden rounded-xl border-2 bg-white transition cursor-pointer ${
                    isActive
                      ? 'border-[#f2f0fa] ring-2 ring-[#2c2c54] scale-105'
                      : 'border-transparent opacity-65 hover:opacity-100'
                  }`}
                >
                  {slide.mediaType === 'vto' ? (
                    <VtoGalleryCard
                      vtoData={slide.vtoData}
                      skinTone={skinTone}
                      showSlider={false}
                      compact
                      className="h-full w-full !border-0"
                    />
                  ) : slide.mediaType === 'video' ? (
                    <div className="relative h-full w-full">
                      <video
                        src={`${slide.url}#t=0.1`}
                        muted
                        playsInline
                        preload="metadata"
                        className="h-full w-full object-cover pointer-events-none"
                      />
                      <span className="absolute inset-0 flex items-center justify-center bg-black/20">
                        <HiOutlinePlay className="h-4 w-4 text-white" />
                      </span>
                    </div>
                  ) : (
                    <img src={slide.url} alt="" className="h-full w-full object-cover" />
                  )}
                </button>
              );
            })}
          </div>
          <p className="hidden sm:block text-[11px] tracking-wide text-white/70">
            Scroll or use arrow keys to browse images
          </p>
        </div>
      )}
    </div>
  );
}

ProductImageLightboxModal.propTypes = {
  isOpen: PropTypes.bool,
  onClose: PropTypes.func,
  activeMedia: PropTypes.object,
  activeMediaIdx: PropTypes.number,
  onSelectMedia: PropTypes.func,
  lightboxSlides: PropTypes.arrayOf(PropTypes.object),
  title: PropTypes.string,
  skinTone: PropTypes.number,
  onSkinToneChange: PropTypes.func,
};
