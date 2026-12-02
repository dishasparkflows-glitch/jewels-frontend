import { useRef } from 'react';
import PropTypes from 'prop-types';

/**
 * Interactive Virtual Try-On (VTO) gallery card with skin-tone background crossfade slider
 * and calibrated product overlay positioning.
 */
export default function VtoGalleryCard({
  vtoData,
  skinTone = 0,
  onSkinToneChange,
  onClick,
  showSlider = true,
  className = '',
  compact = false,
}) {
  const trackRef = useRef(null);

  if (!vtoData?.vtoImageUrl || !vtoData?.lightImageUrl) return null;

  const { lightImageUrl, darkImageUrl, vtoImageUrl, vtoConfig = {}, categoryLabel = 'Try-On' } = vtoData;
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
    window.addEventListener('mouseup', () => window.removeEventListener('mousemove', onMove), { once: true });
  };

  const handleTouchStart = (e) => {
    e.stopPropagation();
    if (e.touches?.[0]) updateFromClientY(e.touches[0].clientY);
    const onTouchMove = (moveEvt) => {
      if (moveEvt.touches?.[0]) updateFromClientY(moveEvt.touches[0].clientY);
      if (moveEvt.cancelable) moveEvt.preventDefault();
    };
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', () => window.removeEventListener('touchmove', onTouchMove), { once: true });
  };

  const hasDarkVariant = Boolean(darkImageUrl);

  return (
    <div
      onClick={onClick}
      className={`group relative aspect-square bg-white rounded-sm overflow-hidden border border-stone-100 select-none ${
        onClick ? 'cursor-pointer' : ''
      } ${className}`}
    >
      {/* Background VTO environment: light & dark skin-tone layers */}
      <img
        src={lightImageUrl}
        alt={`Virtual Try-On (${categoryLabel})`}
        className="absolute inset-0 w-full h-full object-contain pointer-events-none"
      />
      {hasDarkVariant && (
        <img
          src={darkImageUrl}
          alt={`Virtual Try-On Dark Tone (${categoryLabel})`}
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
          clipPath: `inset(0 0 ${clipBottom}% 0)`,
        }}
      >
        <img
          src={vtoImageUrl}
          alt="Product Virtual Try-On Overlay"
          className="w-full h-auto object-contain drop-shadow-2xl"
          style={{
            mixBlendMode: 'multiply',
            perspective: '1000px',
            transform: `rotateZ(${rotation}deg)`,
            transformStyle: 'preserve-3d',
          }}
        />
      </div>

      {/* Vertical Skin Tone Slider */}
      {showSlider && hasDarkVariant && onSkinToneChange && (
        <div
          className={`absolute ${compact ? 'right-3' : 'right-4 sm:right-6'} top-1/2 -translate-y-1/2 flex flex-col items-center z-30`}
          onClick={(e) => e.stopPropagation()}
        >
          <div
            className={`${
              compact ? 'w-[34px] h-[160px] py-4' : 'w-[36px] sm:w-[42px] h-[180px] sm:h-[240px] py-5 sm:py-6'
            } bg-white rounded-full shadow-[0_8px_30px_rgb(0,0,0,0.08)] border border-stone-100 flex flex-col items-center relative select-none`}
          >
            <div
              ref={trackRef}
              onMouseDown={handleMouseDown}
              onTouchStart={handleTouchStart}
              className="w-1.5 h-full rounded-full relative cursor-pointer"
              style={{ background: 'linear-gradient(to bottom, #f3d4c1 0%, #d49c7a 50%, #2a1510 100%)' }}
              aria-label="Adjust skin tone"
              role="slider"
              aria-valuemin={0}
              aria-valuemax={1}
              aria-valuenow={Number(skinTone.toFixed(2))}
            >
              <div
                className="absolute left-1/2 -translate-x-1/2 w-5 h-5 sm:w-6 sm:h-6 bg-white border-2 border-[#C8923C] rounded-full shadow-[0_2px_8px_rgba(0,0,0,0.2)] z-40 cursor-grab active:cursor-grabbing hover:scale-110 transition-transform duration-150 flex items-center justify-center"
                style={{ top: `${skinTone * 100}%`, marginTop: '-10px' }}
              >
                <div className="w-1 h-1 bg-[#C8923C] rounded-full opacity-40" />
              </div>
            </div>
          </div>
        </div>
      )}

      {onClick && !compact && (
        <div className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity bg-black/60 text-white text-[10px] px-2 py-0.5 rounded-full pointer-events-none z-20">
          Click to expand
        </div>
      )}
    </div>
  );
}

VtoGalleryCard.propTypes = {
  vtoData: PropTypes.shape({
    lightImageUrl: PropTypes.string,
    darkImageUrl: PropTypes.string,
    vtoImageUrl: PropTypes.string,
    vtoConfig: PropTypes.object,
    categoryLabel: PropTypes.string,
  }),
  skinTone: PropTypes.number,
  onSkinToneChange: PropTypes.func,
  onClick: PropTypes.func,
  showSlider: PropTypes.bool,
  className: PropTypes.string,
  compact: PropTypes.bool,
};
