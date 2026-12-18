import { useRef } from 'react';

/**
 * Interactive Virtual Try-On (VTO) gallery card with skin-tone background crossfade slider
 * and calibrated product overlay positioning, styled for frontend-c.
 */
export default function VtoGalleryCard({
  vtoData,
  skinTone = 0,
  onSkinToneChange,
  onClick,
  showSlider = true,
  className = '',
  sliderClassName = '',
  compact = false
}) {
  const trackRef = useRef(null);

  if (!vtoData?.vtoImageUrl || !vtoData?.lightImageUrl) return null;

  const {
    lightImageUrl,
    darkImageUrl,
    vtoImageUrl,
    vtoConfig = {},
    categoryLabel = 'Try-On'
  } = vtoData;
  const top = vtoConfig.top ?? 50;
  const left = vtoConfig.left ?? 50;
  const scale = vtoConfig.scale ?? 100;
  const clipBottom = vtoConfig.clipBottom ?? 0;
  const rotation = vtoConfig.rotation ?? 0;

  const updateFromClientY = (clientY) => {
    if (!trackRef.current || !onSkinToneChange) return;
    const rect = trackRef.current.getBoundingClientRect();
    if (!rect.height) return;
    const next = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    onSkinToneChange(next);
  };

  const handleMouseDown = (e) => {
    e.stopPropagation();
    e.preventDefault();
    updateFromClientY(e.clientY);
    const onMove = (moveEvt) => updateFromClientY(moveEvt.clientY);
    window.addEventListener('mousemove', onMove);
    window.addEventListener(
      'mouseup',
      () => window.removeEventListener('mousemove', onMove),
      { once: true }
    );
  };

  const handleTouchStart = (e) => {
    e.stopPropagation();
    if (e.touches?.[0]) updateFromClientY(e.touches[0].clientY);
    const onTouchMove = (moveEvt) => {
      if (moveEvt.touches?.[0]) updateFromClientY(moveEvt.touches[0].clientY);
      if (moveEvt.cancelable) moveEvt.preventDefault();
    };
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener(
      'touchend',
      () => window.removeEventListener('touchmove', onTouchMove),
      { once: true }
    );
  };

  const hasDarkVariant = Boolean(darkImageUrl);

  return (
    <div
      onClick={onClick}
      className={`group relative aspect-square bg-white overflow-hidden select-none ${
        onClick ? 'cursor-pointer' : ''
      } ${className}`}
    >
      {/* Background VTO environment: light & dark skin-tone layers */}
      <img
        src={lightImageUrl}
        alt={`Virtual Try-On (${categoryLabel})`}
        draggable={false}
        className="absolute inset-0 w-full h-full object-contain pointer-events-none"
      />
      {hasDarkVariant && (
        <img
          src={darkImageUrl}
          alt={`Virtual Try-On Dark Tone (${categoryLabel})`}
          draggable={false}
          className="absolute inset-0 w-full h-full object-contain pointer-events-none"
          style={{ opacity: skinTone, willChange: 'opacity' }}
        />
      )}

      {/* Calibrated Product VTO Overlay */}
      <div
        className="absolute z-10 pointer-events-none transition-all duration-150 ease-out"
        style={{
          top: `${top}%`,
          left: `${left}%`,
          width: `${scale}%`,
          transform: 'translate(-50%, -50%)',
          clipPath: `inset(0 0 ${clipBottom}% 0)`
        }}
      >
        <img
          src={vtoImageUrl}
          alt="Product Virtual Try-On Overlay"
          draggable={false}
          className="w-full h-auto object-contain drop-shadow-2xl"
          style={{
            mixBlendMode: 'multiply',
            perspective: '1000px',
            transform: `rotateZ(${rotation}deg)`,
            transformStyle: 'preserve-3d'
          }}
        />
      </div>

      {/* Vertical Skin Tone Slider */}
      {showSlider && hasDarkVariant && onSkinToneChange && (
        <div
          className={`absolute ${
            sliderClassName || (compact ? 'right-3' : 'right-3 sm:right-5')
          } top-1/2 -translate-y-1/2 flex flex-col items-center z-30`}
          onClick={(e) => e.stopPropagation()}
        >
          <div
            className={`${
              compact
                ? 'w-[30px] h-[140px] py-3.5'
                : 'w-[30px] sm:w-[38px] h-[148px] sm:h-[210px] py-3.5 sm:py-5'
            } bg-white/95 backdrop-blur-xs rounded-full shadow-[0_8px_28px_rgba(36,27,82,0.14)] border border-[#eceaf6] flex flex-col items-center relative select-none`}
          >
            <div
              ref={trackRef}
              onMouseDown={handleMouseDown}
              onTouchStart={handleTouchStart}
              className="w-1.5 h-full rounded-full relative cursor-pointer"
              style={{
                background:
                  'linear-gradient(to bottom, #f3d4c1 0%, #d49c7a 50%, #2a1510 100%)'
              }}
              aria-label="Adjust skin tone"
              role="slider"
              aria-valuemin={0}
              aria-valuemax={1}
              aria-valuenow={Number(skinTone.toFixed(2))}
            >
              <div
                className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 w-[18px] h-[18px] sm:w-[22px] sm:h-[22px] bg-white border-2 border-[#2c2c54] rounded-full shadow-[0_2px_8px_rgba(36,27,82,0.22)] z-40 cursor-grab active:cursor-grabbing hover:scale-110 transition-transform duration-150 flex items-center justify-center"
                style={{ top: `${skinTone * 100}%` }}
              >
                <div className="w-1.5 h-1.5 bg-[#2c2c54] rounded-full opacity-60" />
              </div>
            </div>
          </div>
        </div>
      )}

      {onClick && !compact && (
        <div className="hidden sm:block absolute bottom-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity bg-black/55 text-white text-[10px] font-medium px-2.5 py-0.5 rounded-full pointer-events-none z-20">
          Click to expand
        </div>
      )}
    </div>
  );
}
