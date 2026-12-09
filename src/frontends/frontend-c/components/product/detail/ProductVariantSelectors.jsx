import PropTypes from 'prop-types';
import {
  getCategorySizeLabel,
  normQuality,
} from '../../../../../shared/utils/productPricing';

const normPurity = (s) =>
  String(s || '')
    .toLowerCase()
    .replace(/kt\b/gi, 'k')
    .replace(/\s*gold/gi, '')
    .trim();

const buildColorSwatchGradient = (c) => {
  if (c.colorCode && c.colorCodeEnd) {
    return `linear-gradient(135deg, ${c.colorCode} 0%, ${c.colorCodeEnd} 100%)`;
  }
  const lower = String(c.name || '').toLowerCase();
  if (lower.includes('yellow')) return 'linear-gradient(135deg, #F5D382 0%, #B38B34 100%)';
  if (lower.includes('rose') || lower.includes('pink')) {
    return 'linear-gradient(135deg, #F4C4B1 0%, #B76E79 100%)';
  }
  if (lower.includes('white') || lower.includes('silver')) {
    return 'linear-gradient(135deg, #FFFFFF 0%, #CBD5E1 100%)';
  }
  return c.colorCode || '#e2e8f0';
};

/**
 * Unified variant selector card for Metal Tone, Gold Purity, Center Carat / Gemstone Weight,
 * Diamond / Side Diamond Quality, and Size with Size Guide trigger.
 */
export default function ProductVariantSelectors({
  product,
  colors = [],
  selectedColor = '',
  onSelectColor,
  isGold = true,
  purities = [],
  selectedPurity = '',
  onSelectPurity,
  isCenterDriven = false,
  isColorStone = false,
  carats = [],
  selectedCarat = null,
  onSelectCarat,
  qualities = [],
  sideDiamondQualities = [],
  selectedQuality = '',
  onSelectQuality,
  diamondType = '',
  priceBreakup = null,
  sortedSizes = [],
  selectedSize = '',
  onSelectSize,
  onOpenSizeChart,
}) {
  const activeQualityList = !isColorStone ? qualities : sideDiamondQualities;
  const hasSelectors =
    colors.length > 0 ||
    (isGold && purities.length > 0) ||
    activeQualityList.length > 0 ||
    (isCenterDriven && carats.length > 0) ||
    sortedSizes.length > 0;

  if (!hasSelectors) return null;

  const sideDetails = isColorStone
    ? [
        priceBreakup?.diamondCarat > 0 ? `${priceBreakup.diamondCarat} Ct` : '',
        priceBreakup?.sideDiamondPieces > 0 ? `${priceBreakup.sideDiamondPieces} Pcs` : '',
        priceBreakup?.sideDiamondShape || '',
      ].filter(Boolean)
    : [];

  return (
    <div className="rounded-2xl border border-[#eceaf6] bg-[#fcfbfe] px-4 sm:px-5 divide-y divide-[#efedf7]">
      {colors.length > 0 && (
        <div className="py-3.5">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6b638d]">
              Metal Tone
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {colors.map((c) => {
              const active = selectedColor?.toLowerCase() === c.name.toLowerCase();
              return (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => onSelectColor?.(c.name)}
                  className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs transition cursor-pointer ${
                    active
                      ? 'border-[#2c2c54] bg-[#f3f0fc] font-semibold text-[#2c2c54] ring-1 ring-[#2c2c54]/15'
                      : 'border-[#e3e0ef] bg-white font-medium text-[#564e77] hover:border-[#b7afe0]'
                  }`}
                >
                  <span
                    className="h-3.5 w-3.5 rounded-full border border-stone-300 shrink-0"
                    style={{ background: buildColorSwatchGradient(c) }}
                  />
                  <span>{c.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {isGold && purities.length > 0 && (
        <div className="py-3.5">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6b638d]">
              Gold Purity
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {purities.map((p) => {
              const active = normPurity(selectedPurity) === normPurity(p);
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => onSelectPurity?.(p)}
                  className={`rounded-lg border px-3.5 py-1.5 text-xs transition cursor-pointer ${
                    active
                      ? 'border-[#2c2c54] bg-[#f3f0fc] font-semibold text-[#2c2c54] ring-1 ring-[#2c2c54]/15'
                      : 'border-[#e3e0ef] bg-white font-medium text-[#564e77] hover:border-[#b7afe0]'
                  }`}
                >
                  {p}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {isCenterDriven && carats.length > 0 && (
        <div className="py-3.5">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6b638d]">
              {isColorStone ? 'Center Gemstone Weight' : 'Center Carat Weight'}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {carats.map((ct) => {
              const active = Number(selectedCarat) === Number(ct);
              return (
                <button
                  key={ct}
                  type="button"
                  onClick={() => onSelectCarat?.(ct)}
                  className={`rounded-lg border px-3.5 py-1.5 text-xs transition cursor-pointer ${
                    active
                      ? 'border-[#2c2c54] bg-[#f3f0fc] font-semibold text-[#2c2c54] ring-1 ring-[#2c2c54]/15'
                      : 'border-[#e3e0ef] bg-white font-medium text-[#564e77] hover:border-[#b7afe0]'
                  }`}
                >
                  {ct} Ct
                </button>
              );
            })}
          </div>
        </div>
      )}

      {activeQualityList.length > 0 && (
        <div className="py-3.5">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6b638d]">
              {isColorStone ? 'Side Diamond Quality' : `${diamondType || 'Diamond'} Quality`}
            </span>
            {sideDetails.length > 0 && (
              <span className="text-[11px] font-medium text-[#6d658f]">
                {sideDetails.join(' · ')}
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {activeQualityList.map((q) => {
              const active = normQuality(selectedQuality) === normQuality(q);
              const label = isColorStone ? q.replace(' · ', ' ') : q;
              return (
                <button
                  key={q}
                  type="button"
                  onClick={() => onSelectQuality?.(q)}
                  className={`rounded-lg border px-3 py-1.5 text-[11.5px] transition cursor-pointer ${
                    active
                      ? 'border-[#2c2c54] bg-[#f3f0fc] font-semibold text-[#2c2c54] ring-1 ring-[#2c2c54]/15'
                      : 'border-[#e3e0ef] bg-white font-medium text-[#564e77] hover:border-[#b7afe0]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {sortedSizes.length > 0 && (
        <div className="py-3.5">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6b638d]">
              {getCategorySizeLabel(product, selectedSize, sortedSizes)}
            </span>
            {product?.sizeChart?.url && (
              <button
                type="button"
                onClick={onOpenSizeChart}
                className="text-[11px] font-semibold text-[#5a527a] hover:text-[#2c2c54] underline underline-offset-2 decoration-[#cfc8eb] cursor-pointer"
              >
                Size Guide
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {sortedSizes.map((s) => {
              const val = String(s._id || s.id || s.name || s);
              const label = s.name || String(s);
              const active = String(selectedSize) === val;
              return (
                <button
                  key={val}
                  type="button"
                  onClick={() => onSelectSize?.(val)}
                  className={`min-w-[40px] rounded-lg border px-3 py-1.5 text-xs transition cursor-pointer ${
                    active
                      ? 'border-[#2c2c54] bg-[#f3f0fc] font-semibold text-[#2c2c54] ring-1 ring-[#2c2c54]/15'
                      : 'border-[#e3e0ef] bg-white font-medium text-[#564e77] hover:border-[#b7afe0]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

ProductVariantSelectors.propTypes = {
  product: PropTypes.object,
  colors: PropTypes.arrayOf(PropTypes.object),
  selectedColor: PropTypes.string,
  onSelectColor: PropTypes.func,
  isGold: PropTypes.bool,
  purities: PropTypes.arrayOf(PropTypes.string),
  selectedPurity: PropTypes.string,
  onSelectPurity: PropTypes.func,
  isCenterDriven: PropTypes.bool,
  isColorStone: PropTypes.bool,
  carats: PropTypes.arrayOf(PropTypes.oneOfType([PropTypes.string, PropTypes.number])),
  selectedCarat: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  onSelectCarat: PropTypes.func,
  qualities: PropTypes.arrayOf(PropTypes.string),
  sideDiamondQualities: PropTypes.arrayOf(PropTypes.string),
  selectedQuality: PropTypes.string,
  onSelectQuality: PropTypes.func,
  diamondType: PropTypes.string,
  priceBreakup: PropTypes.object,
  sortedSizes: PropTypes.arrayOf(PropTypes.any),
  selectedSize: PropTypes.string,
  onSelectSize: PropTypes.func,
  onOpenSizeChart: PropTypes.func,
};
