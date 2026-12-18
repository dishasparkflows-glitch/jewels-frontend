import PropTypes from 'prop-types';
import { HiOutlineShoppingBag } from 'react-icons/hi';
import { formatInr } from '../../../../../shared/utils/media';
import { useCurrency } from '../../../contexts/CurrencyContext';

/**
 * Sticky mobile footer bar showing current formatted price and Add to Bag button.
 */
export default function ProductMobileBottomBar({
  currentPrice = 0,
  addingToCart = false,
  onAddToCart,
}) {
  useCurrency();
  return (
    <div className="sm:hidden fixed inset-x-0 bottom-0 z-30 border-t border-[#eceaf6] bg-white/95 px-3 py-2.5 backdrop-blur-md shadow-[0_-6px_24px_rgba(36,27,82,0.08)] flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="text-[10px] font-medium uppercase tracking-wider text-[#2c2c54]">Price</p>
        <p className="text-base font-bold text-[#2c2c54] truncate">{formatInr(currentPrice)}</p>
      </div>
      <button
        type="button"
        onClick={onAddToCart}
        disabled={addingToCart}
        className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#2c2c54] px-5 text-xs font-semibold uppercase tracking-wider text-white shadow-sm hover:bg-[#3a2e78] disabled:opacity-50 cursor-pointer"
      >
        <HiOutlineShoppingBag className="h-4 w-4" />
        <span>{addingToCart ? 'Adding…' : 'Add to Bag'}</span>
      </button>
    </div>
  );
}

ProductMobileBottomBar.propTypes = {
  currentPrice: PropTypes.number,
  addingToCart: PropTypes.bool,
  onAddToCart: PropTypes.func,
};
