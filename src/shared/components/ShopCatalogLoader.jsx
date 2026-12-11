/**
 * Editorial rotating orbital diamond loader badge for luxury storefront catalogs.
 */
function LuxuryDiamondEmblem({ accentColor = '#2c2c54', title = 'Curating Collection', subtitle = 'Please wait a moment' }) {
  return (
    <div
      className="flex flex-col items-center gap-3 rounded-2xl border bg-white/95 backdrop-blur-md px-7 py-5 shadow-[0_20px_50px_rgba(20,18,40,0.09)]"
      style={{ borderColor: 'rgba(15, 23, 42, 0.08)' }}
    >
      <div className="relative h-11 w-11 flex items-center justify-center" aria-hidden="true">
        {/* Outer slow orbital arc */}
        <svg className="absolute inset-0 h-11 w-11 animate-spin" style={{ animationDuration: '1.8s' }} viewBox="0 0 44 44" fill="none">
          <circle cx="22" cy="22" r="19" stroke="currentColor" className="text-stone-200/80" strokeWidth="1.5" />
          <path
            d="M22 3 A19 19 0 0 1 41 22"
            stroke={accentColor}
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>

        {/* Inner counter-rotating subtle arc */}
        <svg
          className="absolute inset-1.5 h-8 w-8 animate-spin"
          style={{ animationDuration: '2.4s', animationDirection: 'reverse' }}
          viewBox="0 0 32 32"
          fill="none"
        >
          <path
            d="M16 3 A13 13 0 0 0 3 16"
            stroke={accentColor}
            strokeOpacity="0.45"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>

        {/* Center Faceted Diamond Icon */}
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke={accentColor} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 3h12l4 6-10 12L2 9l4-6z" />
          <path d="M2 9h20" />
          <path d="M12 21L8 9l4-6 4 6-4 12z" />
        </svg>
      </div>

      <div className="text-center space-y-0.5">
        <p
          className="text-[11px] font-semibold uppercase tracking-[0.22em]"
          style={{ color: accentColor }}
        >
          {title}
        </p>
        <p className="text-[11px] text-stone-500 font-normal">
          {subtitle}
        </p>
      </div>
    </div>
  );
}

/**
 * Overlaid progress ribbon & centered frosted diamond emblem when filtering, sorting, or paging.
 */
export function ShopRefetchOverlay({
  accentColor = '#2c2c54',
  title = 'Refining Selection',
  subtitle = 'Updating fine jewellery...',
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="absolute inset-0 z-20 flex flex-col items-center pointer-events-none"
    >
      {/* Top Indeterminate Progress Bar */}
      <div className="w-full h-[2.5px] overflow-hidden rounded-full bg-stone-200/60">
        <div
          className="h-full w-2/5 rounded-full shop-progress-bar"
          style={{
            background: `linear-gradient(90deg, transparent, ${accentColor}, transparent)`,
          }}
        />
      </div>

      {/* Centered Frosted Emblem Sticky Within Visible Viewport */}
      <div className="sticky top-44 mt-20 sm:mt-28">
        <LuxuryDiamondEmblem
          accentColor={accentColor}
          title={title}
          subtitle={subtitle}
        />
      </div>
    </div>
  );
}

/**
 * Initial catalog skeleton grid with top progress ribbon, shimmer cards, and centered emblem.
 */
export default function ShopCatalogLoader({
  count = 8,
  gridClassName = 'grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5',
  accentColor = '#2c2c54',
  surfaceColor = '#f4f2fa',
  borderColor = '#eceaf6',
  title = 'Curating Collection',
  subtitle = 'Loading handcrafted pieces...',
  showSwatches = false,
}) {
  return (
    <div role="status" aria-live="polite" className="relative">
      {/* Slim Top Indeterminate Ribbon */}
      <div className="w-full h-[2.5px] overflow-hidden rounded-full bg-stone-200/60 mb-4">
        <div
          className="h-full w-2/5 rounded-full shop-progress-bar"
          style={{
            background: `linear-gradient(90deg, transparent, ${accentColor}, transparent)`,
          }}
        />
      </div>

      {/* Centered Floating Luxury Emblem */}
      <div className="pointer-events-none absolute inset-0 z-10 flex items-start justify-center pt-28 sm:pt-36">
        <LuxuryDiamondEmblem
          accentColor={accentColor}
          title={title}
          subtitle={subtitle}
        />
      </div>

      {/* Clean Minimalist Shimmer Cards */}
      <div className={gridClassName}>
        {Array.from({ length: count }).map((_, idx) => (
          <div
            key={idx}
            className="overflow-hidden rounded-2xl border bg-white"
            style={{ borderColor }}
          >
            <div
              className="shop-shimmer aspect-square"
              style={{ backgroundColor: surfaceColor }}
            />
            <div className="p-3.5 space-y-2.5">
              {showSwatches && (
                <div className="flex items-center justify-center gap-1.5 pt-0.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-stone-200/70" />
                  <span className="h-2.5 w-2.5 rounded-full bg-stone-200/70" />
                  <span className="h-2.5 w-2.5 rounded-full bg-stone-200/70" />
                </div>
              )}
              <div
                className="shop-shimmer h-3.5 w-4/5 rounded-md"
                style={{ backgroundColor: surfaceColor }}
              />
              <div className="flex items-center justify-between pt-0.5">
                <div
                  className="shop-shimmer h-3.5 w-20 rounded-md"
                  style={{ backgroundColor: surfaceColor }}
                />
                <div
                  className="shop-shimmer h-3 w-10 rounded-md"
                  style={{ backgroundColor: surfaceColor }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
