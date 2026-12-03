import { useState } from 'react';
import PropTypes from 'prop-types';

function renderEditorialContent(text) {
  const lines = String(text || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return null;

  const blocks = [];
  let bullets = [];
  const flushBullets = () => {
    if (bullets.length > 0) {
      blocks.push(
        <ul key={`ul-${blocks.length}`} className="space-y-1.5 text-xs sm:text-[13px] leading-relaxed text-[#4c446b]">
          {bullets.map((b, i) => (
            <li key={i} className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#6f57d2]" />
              <span>{b}</span>
            </li>
          ))}
        </ul>
      );
      bullets = [];
    }
  };

  lines.forEach((line) => {
    const m = line.match(/^[•\-*]\s*(.+)$/);
    if (m) {
      bullets.push(m[1]);
    } else {
      flushBullets();
      blocks.push(
        <p key={`p-${blocks.length}`} className="text-xs sm:text-[13px] leading-relaxed text-[#4c446b]">
          {line}
        </p>
      );
    }
  });
  flushBullets();
  return <div className="space-y-2.5">{blocks}</div>;
}

/**
 * Collapsible Accordion Drawer Stack for Product Description, Specifications,
 * Dynamic Care/Story Sections, and Manufacturer & Origin details.
 */
export default function ProductAccordions({
  product = {},
  specsList = [],
  storeSettings = null,
  onOpenCertificate,
}) {
  const [openAccordions, setOpenAccordions] = useState({});
  const toggleAccordion = (key) => {
    setOpenAccordions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const descriptionText = (product.basicInfo?.description || '').trim();
  const dynamicSections = (product.descriptionSections || []).filter(
    (sec) =>
      sec &&
      sec.showOnProductPage !== false &&
      Boolean((sec.header || '').trim()) &&
      Boolean((sec.description || '').trim())
  );
  const manufacturer = (storeSettings?.businessDetails?.manufacturer || '').trim();
  const countryOfOrigin = (storeSettings?.businessDetails?.countryOfOrigin || '').trim();
  const hasOrigin = Boolean(manufacturer || countryOfOrigin);

  if (!descriptionText && specsList.length === 0 && dynamicSections.length === 0 && !hasOrigin) {
    return null;
  }

  return (
    <div className="rounded-2xl border border-[#eceaf6] divide-y divide-[#eceaf6] bg-white overflow-hidden shadow-2xs">
      {/* Product Description */}
      {descriptionText && (
        <div>
          <button
            type="button"
            onClick={() => toggleAccordion('desc')}
            aria-expanded={Boolean(openAccordions.desc)}
            className="w-full flex items-center justify-between px-5 py-3.5 text-left bg-[#faf9ff] hover:bg-[#f3f1ff]/80 transition-colors cursor-pointer"
          >
            <span className="text-[13px] font-medium text-[#241b52]">Product Description</span>
            <span className="text-lg font-light text-[#5a527a] leading-none select-none">
              {openAccordions.desc ? '−' : '+'}
            </span>
          </button>
          {openAccordions.desc && (
            <div className="px-5 py-4 bg-white border-t border-[#f0eef9]">
              {renderEditorialContent(descriptionText)}
            </div>
          )}
        </div>
      )}

      {/* Specifications */}
      {specsList.length > 0 && (
        <div>
          <button
            type="button"
            onClick={() => toggleAccordion('specs')}
            aria-expanded={Boolean(openAccordions.specs)}
            className="w-full flex items-center justify-between px-5 py-3.5 text-left bg-[#faf9ff] hover:bg-[#f3f1ff]/80 transition-colors cursor-pointer"
          >
            <span className="text-[13px] font-medium text-[#241b52]">Specification</span>
            <span className="text-lg font-light text-[#5a527a] leading-none select-none">
              {openAccordions.specs ? '−' : '+'}
            </span>
          </button>
          {openAccordions.specs && (
            <div className="px-5 py-4 bg-white border-t border-[#f0eef9] space-y-3">
              <div className="divide-y divide-[#f2effa]">
                {specsList.map((row) => (
                  <div
                    key={row.key}
                    className="flex items-center justify-between gap-4 py-2 first:pt-0 last:pb-0 text-xs"
                  >
                    <span className="font-medium text-[#6c648e]">{row.key}</span>
                    <span className="font-semibold text-[#241b52] text-right">{row.value}</span>
                  </div>
                ))}
              </div>
              {product?.certificateImage?.url && (
                <button
                  type="button"
                  onClick={onOpenCertificate}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6f57d2] hover:underline underline-offset-2 cursor-pointer"
                >
                  View Sample Certificate →
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Dynamic Care / Story Sections */}
      {dynamicSections.map((sec, idx) => {
        const secKey = `dyn_${sec._id || idx}`;
        const secTitle = sec.header;
        const secContent = sec.description;
        const isOpen = Boolean(openAccordions[secKey]);

        return (
          <div key={secKey}>
            <button
              type="button"
              onClick={() => toggleAccordion(secKey)}
              aria-expanded={isOpen}
              className="w-full flex items-center justify-between px-5 py-3.5 text-left bg-[#faf9ff] hover:bg-[#f3f1ff]/80 transition-colors cursor-pointer"
            >
              <span className="text-[13px] font-medium text-[#241b52]">{secTitle}</span>
              <span className="text-lg font-light text-[#5a527a] leading-none select-none">
                {isOpen ? '−' : '+'}
              </span>
            </button>
            {isOpen && (
              <div className="px-5 py-4 bg-white border-t border-[#f0eef9]">
                {renderEditorialContent(secContent)}
              </div>
            )}
          </div>
        );
      })}

      {/* Manufacturer & Origin */}
      {hasOrigin && (
        <div>
          <button
            type="button"
            onClick={() => toggleAccordion('origin')}
            aria-expanded={Boolean(openAccordions.origin)}
            className="w-full flex items-center justify-between px-5 py-3.5 text-left bg-[#faf9ff] hover:bg-[#f3f1ff]/80 transition-colors cursor-pointer"
          >
            <span className="text-[13px] font-medium text-[#241b52]">Manufacturer &amp; Origin</span>
            <span className="text-lg font-light text-[#5a527a] leading-none select-none">
              {openAccordions.origin ? '−' : '+'}
            </span>
          </button>
          {openAccordions.origin && (
            <div className="px-5 py-4 bg-white border-t border-[#f0eef9] divide-y divide-[#f2effa] text-xs">
              {manufacturer && (
                <div className="flex items-center justify-between gap-4 py-2 first:pt-0">
                  <span className="font-medium text-[#6c648e]">Manufacturer</span>
                  <span className="font-semibold text-[#241b52] text-right">{manufacturer}</span>
                </div>
              )}
              {countryOfOrigin && (
                <div className="flex items-center justify-between gap-4 py-2 last:pb-0">
                  <span className="font-medium text-[#6c648e]">Country of Origin</span>
                  <span className="font-semibold text-[#241b52] text-right">{countryOfOrigin}</span>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

ProductAccordions.propTypes = {
  product: PropTypes.object,
  specsList: PropTypes.arrayOf(
    PropTypes.shape({
      key: PropTypes.string.isRequired,
      value: PropTypes.node.isRequired,
    })
  ),
  storeSettings: PropTypes.object,
  onOpenCertificate: PropTypes.func,
};
