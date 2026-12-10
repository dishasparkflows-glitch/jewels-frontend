import PropTypes from 'prop-types';
import { formatBreakdownWeight } from '../../../../../shared/utils/productPricing';
import { formatPriceWithDecimals } from '../../../../../shared/utils/currency';
import { useCurrency } from '../../../contexts/CurrencyContext';

function formatBreakdownValue(val) {
  if (val === undefined || val === null || val === '' || Number.isNaN(Number(val))) return '-';
  if (Number(val) === 0) return '-';
  return formatPriceWithDecimals(val, '-');
}

function formatBreakdownRate(val, unit = 'g') {
  const formatted = formatBreakdownValue(val);
  return formatted === '-' ? '-' : `${formatted}/${unit}`;
}

/**
 * Expandable itemized price breakup table displaying Metals, Gemstones,
 * Diamonds, Making Charges, Other Charges, and GST summary.
 */
export default function ProductPriceBreakup({
  priceBreakup = null,
  selectedPurity = '',
  selectedColor = '',
  isSilver = false,
  isColorStone = false,
}) {
  useCurrency();
  if (!priceBreakup) return null;

  const metalLabel =
    [selectedPurity, selectedColor].filter(Boolean).join(' ') || (isSilver ? 'Silver' : 'Metal');
  const diamondLabel = priceBreakup.diamondLabel;

  return (
    <div className="mt-3 rounded-2xl border border-[#eceaf6] bg-white px-4 py-3.5 shadow-2xs overflow-x-auto">
      <table className="w-full text-left border-collapse lining-nums tabular-nums">
        <thead>
          <tr className="border-b border-[#eceaf6] text-[10px] sm:text-[10.5px] font-medium text-[#8b84a8] uppercase tracking-wider">
            <th className="pb-2.5 px-1.5 font-medium text-left">COMPONENT</th>
            <th className="pb-2.5 px-1.5 font-medium text-center">RATE</th>
            <th className="pb-2.5 px-1.5 font-medium text-center">WEIGHT</th>
            <th className="pb-2.5 px-1.5 font-medium text-right">VALUE</th>
          </tr>
        </thead>
        <tbody className="text-xs sm:text-[13px]">
          {/* METALS */}
          <tr>
            <td
              colSpan={4}
              className="pt-3.5 pb-1 px-1.5 text-[10.5px] font-bold tracking-wider text-[#2c2c54] uppercase"
            >
              METALS
            </td>
          </tr>
          <tr>
            <td className="py-1.5 px-1.5 text-[#3a315e]">{metalLabel}</td>
            <td className="py-1.5 px-1.5 text-center text-[#5a527a] whitespace-nowrap">
              {formatBreakdownRate(priceBreakup.metalRate, 'g')}
            </td>
            <td className="py-1.5 px-1.5 text-center text-[#5a527a] whitespace-nowrap">
              {formatBreakdownWeight(priceBreakup.metalWeight, 'g')}
            </td>
            <td className="py-1.5 px-1.5 text-right text-[#2c2c54] whitespace-nowrap">
              {formatBreakdownValue(priceBreakup.metalCost)}
            </td>
          </tr>

          {/* GEMSTONES */}
          {(priceBreakup.hasColorStone || priceBreakup.hasSideColorStone) && (
            <>
              <tr>
                <td
                  colSpan={4}
                  className="pt-3.5 pb-1 px-1.5 text-[10.5px] font-bold tracking-wider text-[#2c2c54] uppercase"
                >
                  GEMSTONES
                </td>
              </tr>
              {priceBreakup.hasColorStone && (
                <tr>
                  <td className="py-1.5 px-1.5 text-[#3a315e]">
                    {priceBreakup.hasSideColorStone
                      ? 'Center Labgrown Gemstone'
                      : 'Labgrown Gemstone'}
                  </td>
                  <td className="py-1.5 px-1.5 text-center text-[#5a527a] whitespace-nowrap">
                    {formatBreakdownRate(priceBreakup.colorStoneRate, 'ct')}
                  </td>
                  <td className="py-1.5 px-1.5 text-center text-[#5a527a] whitespace-nowrap">
                    {formatBreakdownWeight(priceBreakup.colorStoneWeight, 'cts')}
                  </td>
                  <td className="py-1.5 px-1.5 text-right text-[#2c2c54] whitespace-nowrap">
                    {formatBreakdownValue(priceBreakup.colorStoneCost)}
                  </td>
                </tr>
              )}
              {priceBreakup.hasSideColorStone && (
                <tr>
                  <td className="py-1.5 px-1.5 text-[#3a315e]">Side Labgrown Gemstone</td>
                  <td className="py-1.5 px-1.5 text-center text-[#5a527a] whitespace-nowrap">
                    {formatBreakdownRate(priceBreakup.sideColorStoneRate, 'ct')}
                  </td>
                  <td className="py-1.5 px-1.5 text-center text-[#5a527a] whitespace-nowrap">
                    {formatBreakdownWeight(priceBreakup.sideColorStoneWeight, 'cts')}
                  </td>
                  <td className="py-1.5 px-1.5 text-right text-[#2c2c54] whitespace-nowrap">
                    {formatBreakdownValue(priceBreakup.sideColorStoneCost)}
                  </td>
                </tr>
              )}
            </>
          )}

          {/* DIAMONDS */}
          {(!isColorStone ||
            priceBreakup.diamondCarat > 0 ||
            priceBreakup.diamondCost > 0) && (
            <>
              <tr>
                <td
                  colSpan={4}
                  className="pt-3.5 pb-1 px-1.5 text-[10.5px] font-bold tracking-wider text-[#2c2c54] uppercase"
                >
                  DIAMONDS
                </td>
              </tr>
              <tr>
                <td className="py-1.5 px-1.5 text-[#3a315e]">{diamondLabel}</td>
                <td className="py-1.5 px-1.5 text-center text-[#8b84a8]">-</td>
                <td className="py-1.5 px-1.5 text-center text-[#5a527a] whitespace-nowrap">
                  {formatBreakdownWeight(priceBreakup.diamondCarat, 'cts')}
                </td>
                <td className="py-1.5 px-1.5 text-right text-[#2c2c54] whitespace-nowrap">
                  {formatBreakdownValue(priceBreakup.diamondCost)}
                </td>
              </tr>
            </>
          )}

          {/* MAKING CHARGES */}
          <tr>
            <td
              colSpan={4}
              className="pt-3.5 pb-1 px-1.5 text-[10.5px] font-bold tracking-wider text-[#2c2c54] uppercase"
            >
              MAKING CHARGES
            </td>
          </tr>
          <tr>
            <td className="py-1.5 px-1.5 text-[#3a315e]">Making Charge</td>
            <td className="py-1.5 px-1.5 text-center text-[#8b84a8]">-</td>
            <td className="py-1.5 px-1.5 text-center text-[#8b84a8]">-</td>
            <td className="py-1.5 px-1.5 text-right text-[#2c2c54] whitespace-nowrap">
              {formatBreakdownValue(priceBreakup.labourCharge)}
            </td>
          </tr>

          {/* OTHER CHARGES */}
          <tr>
            <td
              colSpan={4}
              className="pt-3.5 pb-1 px-1.5 text-[10.5px] font-bold tracking-wider text-[#2c2c54] uppercase"
            >
              OTHER CHARGES
            </td>
          </tr>
          <tr>
            <td className="py-1.5 px-1.5 text-[#3a315e]">Certificate Charge</td>
            <td className="py-1.5 px-1.5 text-center text-[#8b84a8]">-</td>
            <td className="py-1.5 px-1.5 text-center text-[#8b84a8]">-</td>
            <td className="py-1.5 px-1.5 text-right text-[#2c2c54] whitespace-nowrap">
              {formatBreakdownValue(priceBreakup.certificateCharge)}
            </td>
          </tr>

          {/* SUMMARY */}
          <tr>
            <td
              colSpan={4}
              className="pt-3.5 pb-1 px-1.5 text-[10.5px] font-bold tracking-wider text-[#2c2c54] uppercase"
            >
              SUMMARY
            </td>
          </tr>
          <tr>
            <td className="py-1.5 px-1.5 text-[#3a315e]">Subtotal</td>
            <td className="py-1.5 px-1.5 text-center text-[#8b84a8]">-</td>
            <td className="py-1.5 px-1.5 text-center text-[#8b84a8]">-</td>
            <td className="py-1.5 px-1.5 text-right text-[#2c2c54] whitespace-nowrap">
              {formatBreakdownValue(priceBreakup.subtotal)}
            </td>
          </tr>
          <tr>
            <td className="py-1.5 px-1.5 text-[#3a315e]">
              GST ({priceBreakup.gstPercentage}%)
            </td>
            <td className="py-1.5 px-1.5 text-center text-[#8b84a8]">-</td>
            <td className="py-1.5 px-1.5 text-center text-[#8b84a8]">-</td>
            <td className="py-1.5 px-1.5 text-right text-[#2c2c54] whitespace-nowrap">
              {formatBreakdownValue(priceBreakup.gstAmount)}
            </td>
          </tr>
          <tr className="border-t border-[#eceaf6]">
            <td className="pt-3 pb-1 px-1.5 font-bold text-[#2c2c54] text-[13px] sm:text-sm">
              Grand Total
            </td>
            <td className="pt-3 pb-1 px-1.5 text-center text-[#8b84a8]">-</td>
            <td className="pt-3 pb-1 px-1.5 text-center text-[#8b84a8]">-</td>
            <td className="pt-3 pb-1 px-1.5 text-right font-bold text-[#2c2c54] text-[13px] sm:text-sm whitespace-nowrap">
              {formatBreakdownValue(priceBreakup.finalPrice)}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

ProductPriceBreakup.propTypes = {
  priceBreakup: PropTypes.object,
  selectedPurity: PropTypes.string,
  selectedColor: PropTypes.string,
  isSilver: PropTypes.bool,
  isColorStone: PropTypes.bool,
};
