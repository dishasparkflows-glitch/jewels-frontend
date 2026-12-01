/* eslint-disable react/prop-types */

/**
 * Reusable luxury specification grid and diamond badge component.
 * Used across CartDrawer, Cart, Checkout, and Profile order items.
 */
export default function ItemSpecsDisplay({ specs, className = '', showDivider = true, layout = 'columns' }) {
  if (!specs) return null;

  const {
    isSilver,
    diamondType,
    metalDisplay,
    metalColor,
    clarityDisplay,
    diamondShape,
    caratWeight,
    sizeDisplay,
    hasRightCol,
    hasSpecs,
  } = specs;

  if (!diamondType && !hasSpecs) return null;

  const horizontalItems = layout === 'horizontal'
    ? [
        metalDisplay ? { label: 'METAL', value: isSilver ? 'SILVER' : metalDisplay } : null,
        metalColor ? { label: 'COLOR', value: metalColor } : null,
        caratWeight != null ? { label: 'CARAT', value: caratWeight } : null,
        clarityDisplay ? { label: 'CLARITY', value: clarityDisplay } : null,
        diamondShape ? { label: 'SHAPE', value: diamondShape } : null,
        sizeDisplay ? { label: 'SIZE', value: sizeDisplay } : null,
      ].filter(Boolean)
    : [];

  return (
    <div className={className}>
      {/* Diamond Type Pill Badge */}
      {diamondType && (
        <div className="mt-1.5">
          <span
            style={{
              backgroundColor: 'color-mix(in srgb, var(--btn-primary-bg, #8b6f4e) 10%, white)',
              color: 'var(--btn-primary-bg, #8b6f4e)',
              borderColor: 'color-mix(in srgb, var(--btn-primary-bg, #8b6f4e) 25%, white)',
            }}
            className="inline-block px-2.5 py-0.5 rounded-full text-[9px] sm:text-[10px] font-bold tracking-wider uppercase border"
          >
            {diamondType}
          </span>
        </div>
      )}

      {/* Horizontal Label-over-Value Row */}
      {layout === 'horizontal' && horizontalItems.length > 0 && (
        <div className="mt-2.5 flex flex-wrap items-start gap-x-8 sm:gap-x-12 gap-y-2">
          {horizontalItems.map((spec) => (
            <div key={spec.label} className="leading-tight">
              <span className="block text-[10px] font-medium uppercase tracking-wider text-stone-400">
                {spec.label}
              </span>
              <span className="block text-xs font-bold uppercase text-stone-900 mt-0.5">
                {spec.value}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Attributes Grid */}
      {layout !== 'horizontal' && hasSpecs && (
        <div
          className={`mt-2 ${hasRightCol ? 'grid grid-cols-2' : 'flex'} text-[9px] sm:text-[10px] tracking-wide uppercase font-sans ${
            showDivider ? 'border-b border-stone-200/70 pb-2' : ''
          }`}
        >
          {/* Left Column */}
          <div className={`${hasRightCol ? 'border-r border-stone-200/70 pr-2' : ''} space-y-1`}>
            {metalDisplay && (
              <p className="text-stone-600 font-semibold">
                METAL: <span className="text-stone-900 font-bold">{isSilver ? 'SILVER' : metalDisplay}</span>
              </p>
            )}
            {clarityDisplay && (
              <p className="text-stone-600 font-semibold">
                CLARITY: <span className="text-stone-900 font-bold">{clarityDisplay}</span>
              </p>
            )}
            {diamondShape && (
              <p className="text-stone-600 font-semibold">
                DIAMOND SHAPE: <span className="text-stone-900 font-bold">{diamondShape}</span>
              </p>
            )}
            {!metalDisplay && sizeDisplay && (
              <p className="text-stone-600 font-semibold">
                SIZE: <span className="text-stone-900 font-bold">{sizeDisplay}</span>
              </p>
            )}
          </div>

          {/* Right Column */}
          {hasRightCol && (
            <div className="pl-2.5 space-y-1">
              {metalColor && (
                <p className="text-stone-600 font-semibold">
                  COLOR: <span className="text-stone-900 font-bold">{metalColor}</span>
                </p>
              )}
              {caratWeight != null && (
                <p className="text-stone-600 font-semibold">
                  CARAT: <span className="text-stone-900 font-bold">{caratWeight}</span>
                </p>
              )}
              {metalDisplay && sizeDisplay && (
                <p className="text-stone-600 font-semibold">
                  SIZE: <span className="text-stone-900 font-bold">{sizeDisplay}</span>
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
