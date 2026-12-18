import { useCallback, useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import {
  HiOutlineArrowsExpand,
  HiOutlineChevronLeft,
  HiOutlineChevronRight,
  HiOutlineMinus,
  HiOutlinePlay,
  HiOutlinePlus,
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
  const dragStartRef = useRef({ x: 0, y: 0 });
  const lastLightboxWheelTimeRef = useRef(0);
  const lightboxTouchStartXRef = useRef(null);

  const [lightboxZoom, setLightboxZoom] = useState(1);
  const [lightboxPan, setLightboxPan] = useState({ x: 0, y: 0 });
  const [isLightboxDragging, setIsLightboxDragging] = useState(false);
  const [isLightboxFullscreen, setIsLightboxFullscreen] = useState(false);

  useEffect(() => {
    setLightboxZoom(1);
    setLightboxPan({ x: 0, y: 0 });
  }, [activeMediaIdx, isOpen]);

  useEffect(() => {
    if (!isOpen) setIsLightboxFullscreen(false);
  }, [isOpen]);

  const handleLightboxMouseDown = (e) => {
    if (lightboxZoom <= 1) return;
    e.preventDefault();
    setIsLightboxDragging(true);
    dragStartRef.current = {
      x: e.clientX - lightboxPan.x,
      y: e.clientY - lightboxPan.y,
    };
  };

  const handleLightboxMouseMove = (e) => {
    if (!isLightboxDragging || lightboxZoom <= 1) return;
    const maxPan = (lightboxZoom - 1) * 250;
    const newX = Math.max(-maxPan, Math.min(maxPan, e.clientX - dragStartRef.current.x));
    const newY = Math.max(-maxPan, Math.min(maxPan, e.clientY - dragStartRef.current.y));
    setLightboxPan({ x: newX, y: newY });
  };

  const handleLightboxMouseUp = () => {
    setIsLightboxDragging(false);
  };

  const handleLightboxDoubleClick = () => {
    if (activeMedia?.mediaType === 'video') return;
    if (lightboxZoom > 1) {
      setLightboxZoom(1);
      setLightboxPan({ x: 0, y: 0 });
    } else {
      setLightboxZoom(2);
    }
  };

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

  const currentSlidePos = Math.max(
    1,
    lightboxSlides.findIndex((s) => s.mediaIdx === activeMediaIdx) + 1
  );

  return (
    <div
      ref={lightboxStageRef}
      role="dialog"
      aria-modal="true"
      aria-label="Product media viewer"
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-stone-950/65 backdrop-blur-sm select-none ${
        isLightboxFullscreen ? 'p-0 sm:p-2' : 'p-3 sm:p-6'
      }`}
      onClick={onClose}
      onTouchStart={(e) => {
        if (lightboxZoom > 1) return;
        lightboxTouchStartXRef.current = e.touches?.[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        if (lightboxZoom > 1) return;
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
      {/* Stage: Prev / Image / Next */}
      <div
        className={`relative flex w-full flex-1 items-center justify-center min-h-0 ${
          isLightboxFullscreen ? 'max-w-full px-2 sm:px-6' : 'max-w-4xl'
        }`}
      >
        {lightboxSlides.length > 1 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              stepLightbox(-1);
            }}
            aria-label="Previous image"
            className="absolute left-1 sm:left-2 z-20 flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full bg-white/95 text-stone-700 shadow-lg hover:bg-white hover:text-stone-950 hover:scale-105 transition cursor-pointer"
          >
            <HiOutlineChevronLeft className="h-5 w-5" />
          </button>
        )}

        <div
          onClick={(e) => e.stopPropagation()}
          onMouseDown={handleLightboxMouseDown}
          onMouseMove={handleLightboxMouseMove}
          onMouseUp={handleLightboxMouseUp}
          onMouseLeave={handleLightboxMouseUp}
          onDoubleClick={handleLightboxDoubleClick}
          className={`relative flex items-center justify-center overflow-hidden bg-white shadow-2xl transition-all duration-200 ${
            isLightboxFullscreen
              ? 'h-[86vh] w-[96vw] sm:w-[88vw] rounded-2xl p-3 sm:p-6 pb-16'
              : 'max-h-[76vh] max-w-[94vw] sm:max-w-[78vw] rounded-2xl p-3 sm:p-6 pb-14'
          } ${
            lightboxZoom > 1 ? (isLightboxDragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-default'
          }`}
        >
          {/* Card top-right close */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onClose?.();
            }}
            onMouseDown={(e) => e.stopPropagation()}
            onDoubleClick={(e) => e.stopPropagation()}
            aria-label="Close image viewer"
            title="Close (Esc)"
            className="absolute right-3 top-3 sm:right-4 sm:top-4 z-30 flex h-9 w-9 items-center justify-center rounded-full border border-stone-200/80 bg-white/95 text-stone-700 shadow-sm hover:bg-stone-50 hover:text-stone-950 transition cursor-pointer"
          >
            <HiOutlineX className="h-5 w-5" />
          </button>
          {activeMedia.mediaType === 'vto' ? (
            <div
              style={{
                transform: `translate(${lightboxPan.x}px, ${lightboxPan.y}px) scale(${lightboxZoom})`,
                transition: isLightboxDragging ? 'none' : 'transform 0.2s cubic-bezier(0.2, 0, 0.2, 1)',
              }}
              className="w-[min(64vh,82vw)] aspect-square overflow-hidden rounded-xl origin-center"
            >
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
              className="max-h-[70vh] max-w-full rounded-xl object-contain"
            />
          ) : (
            <div
              style={{
                transform: `translate(${lightboxPan.x}px, ${lightboxPan.y}px) scale(${lightboxZoom})`,
                transition: isLightboxDragging ? 'none' : 'transform 0.2s cubic-bezier(0.2, 0, 0.2, 1)',
              }}
              className="flex items-center justify-center origin-center pointer-events-none"
            >
              <img
                key={activeMedia.url}
                src={activeMedia.url}
                alt={title}
                draggable={false}
                className={`${
                  isLightboxFullscreen ? 'max-h-[76vh]' : 'max-h-[64vh]'
                } max-w-full rounded-xl object-contain`}
              />
            </div>
          )}

          {/* Floating Bottom Pill Toolbar (Zoom, Fullscreen & Slide Counter) */}
          {activeMedia.mediaType !== 'video' && (
            <div
              onClick={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.stopPropagation()}
              onDoubleClick={(e) => e.stopPropagation()}
              className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 bg-white/95 backdrop-blur-md px-3.5 py-1.5 rounded-full shadow-md border border-stone-200/80 flex items-center gap-2 text-stone-700 select-none text-xs cursor-default"
            >
              <button
                type="button"
                onClick={() => setLightboxZoom((z) => Math.min(3, +(z + 0.25).toFixed(2)))}
                className="p-1 text-stone-700 hover:text-stone-950 hover:scale-110 active:scale-95 transition-all cursor-pointer"
                title="Zoom in"
                aria-label="Zoom in"
              >
                <HiOutlinePlus className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setLightboxZoom(1);
                  setLightboxPan({ x: 0, y: 0 });
                }}
                className="text-[11px] font-semibold tracking-wider text-stone-800 min-w-[36px] text-center hover:text-[#2c2c54] cursor-pointer tabular-nums"
                title="Click to reset zoom"
              >
                {Math.round(lightboxZoom * 100)}%
              </button>

              <button
                type="button"
                onClick={() => {
                  setLightboxZoom((z) => {
                    const next = Math.max(1, +(z - 0.25).toFixed(2));
                    if (next === 1) setLightboxPan({ x: 0, y: 0 });
                    return next;
                  });
                }}
                className="p-1 text-stone-700 hover:text-stone-950 hover:scale-110 active:scale-95 transition-all cursor-pointer"
                title="Zoom out"
                aria-label="Zoom out"
              >
                <HiOutlineMinus className="w-3.5 h-3.5" />
              </button>

              <div className="h-3 w-px bg-stone-300" />

              <button
                type="button"
                onClick={() => setIsLightboxFullscreen((f) => !f)}
                className="p-1 text-stone-700 hover:text-stone-950 hover:scale-110 active:scale-95 transition-all cursor-pointer"
                title={isLightboxFullscreen ? 'Exit expanded view' : 'Expand view'}
                aria-label="Toggle expanded view"
              >
                <HiOutlineArrowsExpand className="w-3.5 h-3.5" />
              </button>

              <div className="h-3 w-px bg-stone-300" />

              <span
                className="text-[11px] text-stone-500 font-mono px-0.5 tabular-nums"
                title="Image count (Scroll or use arrow keys to navigate)"
              >
                {currentSlidePos}/{Math.max(1, lightboxSlides.length)}
              </span>
            </div>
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
            className="absolute right-1 sm:right-2 z-20 flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full bg-white/95 text-stone-700 shadow-lg hover:bg-white hover:text-stone-950 hover:scale-105 transition cursor-pointer"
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
                      ? 'border-white ring-2 ring-stone-700 scale-105'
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
