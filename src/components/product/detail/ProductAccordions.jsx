import { useState } from 'react';
import PropTypes from 'prop-types';
import { HiOutlineStar } from 'react-icons/hi';
import { useStoreSettings } from '../../../contexts/StoreSettingsContext';
import FormattedContent from './FormattedContent';

const formatBreakdownCurrency = (val) => {
  if (val === undefined || val === null || val === '' || isNaN(val)) return null;
  const num = Number(val);
  if (num === 0) return null;
  return `₹${num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

const formatBreakdownValue = (val) => formatBreakdownCurrency(val) || '-';

const formatBreakdownRate = (val, unit = 'g') => {
  const formatted = formatBreakdownCurrency(val);
  return formatted ? `${formatted}/${unit}` : '-';
};

const formatBreakdownWeight = (val, unit = 'g') => {
  if (!val || isNaN(val) || Number(val) === 0) return '-';
  const num = Number(val);
  return `${num.toLocaleString('en-IN', { maximumFractionDigits: 3 })} ${unit}`;
};

/**
 * Collapsible Accordions for Product Description, Specifications, Price Break Up, and Dynamic Care/Maintenance Guides
 */
export default function ProductAccordions({
  product = {},
  productSpecs = [],
  isGold = false,
  breakdown = null,
}) {
  const { settings } = useStoreSettings();
  const manufacturer = (settings?.businessDetails?.manufacturer || '').trim();
  const countryOfOrigin = (settings?.businessDetails?.countryOfOrigin || '').trim();

  const [openAccordions, setOpenAccordions] = useState({
    desc: false,
    specs: false,
    price: false,
    origin: false,
  });

  const toggleAccordion = (key) => {
    setOpenAccordions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div
      className="border border-[var(--acc-border)] divide-y divide-[var(--acc-border)] rounded-none sm:rounded-sm overflow-hidden text-xs bg-white"
      style={{
        '--acc-border': 'color-mix(in srgb, var(--btn-primary-bg, #8b6f4e) 18%, #ffffff)',
        '--acc-bg': 'color-mix(in srgb, var(--btn-primary-bg, #8b6f4e) 5%, #ffffff)',
        '--acc-hover-bg': 'color-mix(in srgb, var(--btn-primary-bg, #8b6f4e) 10%, #ffffff)',
      }}
    >
      {/* Accordion 1: Product Description */}
      {Boolean((product.basicInfo?.description || '').trim()) && (
        <div>
          <button
            type="button"
            onClick={() => toggleAccordion('desc')}
            className="w-full flex items-center justify-between px-5 py-3.5 sm:py-4 text-left cursor-pointer transition-colors bg-[var(--acc-bg)] hover:bg-[var(--acc-hover-bg)]"
          >
            <span className="text-xs sm:text-[13px] font-medium text-stone-900 tracking-normal">
              Product Description
            </span>
            <span className="text-stone-600 text-lg sm:text-xl font-light select-none leading-none flex items-center justify-center w-6 h-6">
              {openAccordions.desc ? '−' : '+'}
            </span>
          </button>
          <div className={`accordion-collapse ${openAccordions.desc ? 'open' : ''}`}>
            <div className="accordion-collapse-inner">
              <div className="px-5 pb-5 pt-3 bg-white border-t border-[var(--acc-border)]">
                <FormattedContent content={product.basicInfo?.description} />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Accordion: Product Specifications */}
      {productSpecs.length > 0 && (
        <div>
          <button
            type="button"
            onClick={() => toggleAccordion('specs')}
            className="w-full flex items-center justify-between px-5 py-3.5 sm:py-4 text-left cursor-pointer transition-colors bg-[var(--acc-bg)] hover:bg-[var(--acc-hover-bg)]"
          >
            <span className="text-xs sm:text-[13px] font-medium text-stone-900 tracking-normal">
              Product Specifications
            </span>
            <span className="text-stone-600 text-lg sm:text-xl font-light select-none leading-none flex items-center justify-center w-6 h-6">
              {openAccordions.specs ? '−' : '+'}
            </span>
          </button>
          <div className={`accordion-collapse ${openAccordions.specs ? 'open' : ''}`}>
            <div className="accordion-collapse-inner">
              <div className="px-5 pb-5 pt-3 bg-white border-t border-[var(--acc-border)]">
                <div className="border border-stone-200 rounded bg-stone-50/50 p-3.5 sm:p-4">
                  <div
                    className={`grid gap-2.5 ${
                      productSpecs.length === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'
                    }`}
                  >
                    {productSpecs.map((spec, idx) => (
                      <div
                        key={spec.id || idx}
                        className="flex items-center justify-between px-3.5 py-2.5 bg-white border border-stone-200 rounded shadow-2xs text-xs"
                      >
                        <span className="font-medium text-stone-500 capitalize">{spec.key}</span>
                        <div className="flex items-center gap-1.5 font-semibold text-stone-900 text-right">
                          <span className="text-stone-400 font-normal">:</span>
                          <span>{spec.value}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Accordion 2: PRICE BREAK UP (Only for Gold items) */}
      {isGold && (
        <div>
          <button
            type="button"
            onClick={() => toggleAccordion('price')}
            className="w-full flex items-center justify-between px-5 py-3.5 sm:py-4 text-left cursor-pointer transition-colors bg-[var(--acc-bg)] hover:bg-[var(--acc-hover-bg)]"
          >
            <span className="text-[11.5px] sm:text-xs font-semibold tracking-wider uppercase text-stone-900">
              PRICE BREAK UP
            </span>
            <span className="text-stone-600 text-lg sm:text-xl font-light select-none leading-none flex items-center justify-center w-6 h-6">
              {openAccordions.price ? '−' : '+'}
            </span>
          </button>
          <div className={`accordion-collapse ${openAccordions.price ? 'open' : ''}`}>
            <div className="accordion-collapse-inner">
              {breakdown && (
                <div className="px-4 sm:px-6 pb-5 pt-3.5 bg-white border-t border-[var(--acc-border)] text-[13px] sm:text-sm">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse lining-nums tabular-nums">
                      <thead>
                        <tr className="border-b border-stone-200 text-[10.5px] sm:text-[11px] font-medium text-stone-400 uppercase tracking-wider">
                          <th className="pb-3 px-1.5 font-medium text-stone-400 text-left">COMPONENT</th>
                          <th className="pb-3 px-1.5 font-medium text-stone-400 text-center">RATE</th>
                          <th className="pb-3 px-1.5 font-medium text-stone-400 text-center">WEIGHT</th>
                          <th className="pb-3 px-1.5 font-medium text-stone-400 text-right">VALUE</th>
                        </tr>
                      </thead>
                      <tbody className="text-[13px] sm:text-sm">
                        {/* METALS */}
                        <tr>
                          <td colSpan={4} className="pt-4 pb-1.5 px-1.5 text-[11px] font-bold tracking-wider text-stone-900 uppercase">
                            METALS
                          </td>
                        </tr>
                        <tr>
                          <td className="py-2 px-1.5 font-normal text-stone-800">{breakdown.metalName}</td>
                          <td className="py-2 px-1.5 text-center font-normal text-stone-700 whitespace-nowrap">{formatBreakdownRate(breakdown.metalRate)}</td>
                          <td className="py-2 px-1.5 text-center font-normal text-stone-700 whitespace-nowrap">{formatBreakdownWeight(breakdown.metalWeight, 'g')}</td>
                          <td className="py-2 px-1.5 text-right font-normal text-stone-900 whitespace-nowrap">{formatBreakdownValue(breakdown.metalCost)}</td>
                        </tr>

                        {/* GEMSTONES (Center & Side Colorstone) */}
                        {(breakdown.hasColorStone || breakdown.hasSideColorStone) && (
                          <>
                            <tr>
                              <td colSpan={4} className="pt-4 pb-1.5 px-1.5 text-[11px] font-bold tracking-wider text-stone-900 uppercase">
                                GEMSTONES
                              </td>
                            </tr>
                            {breakdown.hasColorStone && (
                              <tr>
                                <td className="py-2 px-1.5 font-normal text-stone-800">
                                  {breakdown.hasSideColorStone ? 'Center Labgrown Gemstone' : 'Labgrown Gemstone'}
                                </td>
                                <td className="py-2 px-1.5 text-center font-normal text-stone-700 whitespace-nowrap">
                                  {formatBreakdownRate(breakdown.colorStoneRate, 'ct')}
                                </td>
                                <td className="py-2 px-1.5 text-center font-normal text-stone-700 whitespace-nowrap">
                                  {formatBreakdownWeight(breakdown.colorStoneWeight, 'cts')}
                                </td>
                                <td className="py-2 px-1.5 text-right font-normal text-stone-900 whitespace-nowrap">
                                  {formatBreakdownValue(breakdown.colorStoneCost)}
                                </td>
                              </tr>
                            )}
                            {breakdown.hasSideColorStone && (
                              <tr>
                                <td className="py-2 px-1.5 font-normal text-stone-800">
                                  Side Labgrown Gemstone
                                </td>
                                <td className="py-2 px-1.5 text-center font-normal text-stone-700 whitespace-nowrap">
                                  {formatBreakdownRate(breakdown.sideColorStoneRate, 'ct')}
                                </td>
                                <td className="py-2 px-1.5 text-center font-normal text-stone-700 whitespace-nowrap">
                                  {formatBreakdownWeight(breakdown.sideColorStoneWeight, 'cts')}
                                </td>
                                <td className="py-2 px-1.5 text-right font-normal text-stone-900 whitespace-nowrap">
                                  {formatBreakdownValue(breakdown.sideColorStoneCost)}
                                </td>
                              </tr>
                            )}
                          </>
                        )}

                        {/* DIAMONDS */}
                        {(!breakdown.hasColorStone || breakdown.hasDiamond || Number(breakdown.diamondCost) > 0) && (
                          <>
                            <tr>
                              <td colSpan={4} className="pt-4 pb-1.5 px-1.5 text-[11px] font-bold tracking-wider text-stone-900 uppercase">
                                DIAMONDS
                              </td>
                            </tr>
                            <tr>
                              <td className="py-2 px-1.5 font-normal text-stone-800">{breakdown.diamondLabel}</td>
                              <td className="py-2 px-1.5 text-center text-stone-400">-</td>
                              <td className="py-2 px-1.5 text-center font-normal text-stone-700 whitespace-nowrap">{formatBreakdownWeight(breakdown.diamondCarat, 'cts')}</td>
                              <td className="py-2 px-1.5 text-right font-normal text-stone-900 whitespace-nowrap">{formatBreakdownValue(breakdown.diamondCost)}</td>
                            </tr>
                          </>
                        )}

                        {/* MAKING CHARGES */}
                        <tr>
                          <td colSpan={4} className="pt-4 pb-1.5 px-1.5 text-[11px] font-bold tracking-wider text-stone-900 uppercase">
                            MAKING CHARGES
                          </td>
                        </tr>
                        <tr>
                          <td className="py-2 px-1.5 font-normal text-stone-800">Making Charge</td>
                          <td className="py-2 px-1.5 text-center text-stone-400">-</td>
                          <td className="py-2 px-1.5 text-center text-stone-400">-</td>
                          <td className="py-2 px-1.5 text-right font-normal text-stone-900 whitespace-nowrap">{formatBreakdownValue(breakdown.labourCharge)}</td>
                        </tr>

                        {/* OTHER CHARGES */}
                        <tr>
                          <td colSpan={4} className="pt-4 pb-1.5 px-1.5 text-[11px] font-bold tracking-wider text-stone-900 uppercase">
                            OTHER CHARGES
                          </td>
                        </tr>
                        <tr>
                          <td className="py-2 px-1.5 font-normal text-stone-800">Certificate Charge</td>
                          <td className="py-2 px-1.5 text-center text-stone-400">-</td>
                          <td className="py-2 px-1.5 text-center text-stone-400">-</td>
                          <td className="py-2 px-1.5 text-right font-normal text-stone-900 whitespace-nowrap">{formatBreakdownValue(breakdown.certificateCharge)}</td>
                        </tr>

                        {/* SUMMARY */}
                        <tr>
                          <td colSpan={4} className="pt-4 pb-1.5 px-1.5 text-[11px] font-bold tracking-wider text-stone-900 uppercase">
                            SUMMARY
                          </td>
                        </tr>
                        <tr>
                          <td className="py-2 px-1.5 font-normal text-stone-800">Subtotal</td>
                          <td className="py-2 px-1.5 text-center text-stone-400">-</td>
                          <td className="py-2 px-1.5 text-center text-stone-400">-</td>
                          <td className="py-2 px-1.5 text-right font-normal text-stone-900 whitespace-nowrap">{formatBreakdownValue(breakdown.subtotal)}</td>
                        </tr>
                        <tr>
                          <td className="py-2 px-1.5 font-normal text-stone-800">GST (3%)</td>
                          <td className="py-2 px-1.5 text-center text-stone-400">-</td>
                          <td className="py-2 px-1.5 text-center text-stone-400">-</td>
                          <td className="py-2 px-1.5 text-right font-normal text-stone-900 whitespace-nowrap">{formatBreakdownValue(breakdown.gstAmount)}</td>
                        </tr>
                        <tr className="border-t border-stone-200">
                          <td className="pt-3.5 pb-2 px-1.5 font-bold text-stone-900 text-sm sm:text-[15px]">Grand Total</td>
                          <td className="pt-3.5 pb-2 px-1.5 text-center text-stone-400 font-normal">-</td>
                          <td className="pt-3.5 pb-2 px-1.5 text-center text-stone-400 font-normal">-</td>
                          <td className="pt-3.5 pb-2 px-1.5 text-right font-bold text-stone-900 text-sm sm:text-[15px] whitespace-nowrap">{formatBreakdownValue(breakdown.finalPrice)}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {/* Variation in Weight Notice Card */}
                  <div
                    className="mt-4 p-3.5 sm:p-4 rounded-xl border flex items-start gap-3"
                    style={{
                      borderColor: 'color-mix(in srgb, var(--btn-primary-bg, #8b6f4e) 25%, #ffffff)',
                      backgroundColor: 'color-mix(in srgb, var(--btn-primary-bg, #8b6f4e) 5%, #ffffff)',
                    }}
                  >
                    <HiOutlineStar
                      className="w-4 h-4 shrink-0 mt-0.5"
                      style={{ color: 'var(--btn-primary-bg, #8b6f4e)' }}
                    />
                    <p
                      className="text-[13px] leading-relaxed font-normal"
                      style={{ color: 'color-mix(in srgb, var(--btn-primary-bg, #8b6f4e) 40%, #1c1917)' }}
                    >
                      The final invoice amount will be adjusted in case of variation in weight.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Dynamic Accordions: Care & Specs Sections (e.g. How to Care, Key Benefits, How to Maintain) */}
      {Array.isArray(product.descriptionSections || product.careSections) &&
        (product.descriptionSections || product.careSections)
          .filter(
            (sec) =>
              sec &&
              sec.showOnProductPage !== false &&
              Boolean((sec.title || sec.heading || '').trim()) &&
              Boolean((sec.content || sec.body || '').trim())
          )
          .map((sec, secIdx) => {
            const secKey = `dynamic_${sec._id || secIdx}`;
            const secTitle = sec.title || sec.heading;
            const secContent = sec.content || sec.body;

            return (
              <div key={secKey}>
                <button
                  type="button"
                  onClick={() => toggleAccordion(secKey)}
                  className="w-full flex items-center justify-between px-5 py-3.5 sm:py-4 text-left cursor-pointer transition-colors bg-[var(--acc-bg)] hover:bg-[var(--acc-hover-bg)]"
                >
                  <span className="text-xs sm:text-[13px] font-medium text-stone-900 tracking-normal">
                    {secTitle}
                  </span>
                  <span className="text-stone-600 text-lg sm:text-xl font-light select-none leading-none flex items-center justify-center w-6 h-6">
                    {openAccordions[secKey] ? '−' : '+'}
                  </span>
                </button>
                <div className={`accordion-collapse ${openAccordions[secKey] ? 'open' : ''}`}>
                  <div className="accordion-collapse-inner">
                    <div className="px-5 pb-5 pt-3 bg-white border-t border-[var(--acc-border)]">
                      <FormattedContent content={secContent} />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

      {/* Accordion 4: Manufacturer & Origin */}
      {Boolean(manufacturer || countryOfOrigin) && (
        <div>
          <button
            type="button"
            onClick={() => toggleAccordion('origin')}
            className="w-full flex items-center justify-between px-5 py-3.5 sm:py-4 text-left cursor-pointer transition-colors bg-[var(--acc-bg)] hover:bg-[var(--acc-hover-bg)]"
          >
            <span className="text-xs sm:text-[13px] font-medium text-stone-900 tracking-normal">
              Manufacturer &amp; Origin
            </span>
            <span className="text-stone-600 text-lg sm:text-xl font-light select-none leading-none flex items-center justify-center w-6 h-6">
              {openAccordions.origin ? '−' : '+'}
            </span>
          </button>
          <div className={`accordion-collapse ${openAccordions.origin ? 'open' : ''}`}>
            <div className="accordion-collapse-inner">
              <div className="px-5 pb-5 pt-3 bg-white border-t border-[var(--acc-border)] text-xs sm:text-[13px] space-y-1.5">
                {manufacturer && (
                  <div
                    className={`flex justify-between items-center py-2 ${
                      countryOfOrigin ? 'border-b border-[var(--acc-border)]' : ''
                    }`}
                  >
                    <span className="font-bold text-stone-900">Manufacturer:</span>
                    <span className="font-normal text-stone-700">{manufacturer}</span>
                  </div>
                )}
                {countryOfOrigin && (
                  <div className="flex justify-between items-center py-2">
                    <span className="font-bold text-stone-900">Country of Origin:</span>
                    <span className="font-normal text-stone-700">{countryOfOrigin}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

ProductAccordions.propTypes = {
  product: PropTypes.object,
  productSpecs: PropTypes.array,
  isGold: PropTypes.bool,
  breakdown: PropTypes.object,
};
