import { useState } from 'react';
import PropTypes from 'prop-types';
import SimilarProductsDrawer from './SimilarProductsDrawer';

function SimilarCardsIcon({ className = 'w-4 h-4' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="7.5" y="4.5" width="9" height="15" rx="1.4" />
      <path d="M5 7.5L2.5 8.5L4.3 17.5" />
      <path d="M19 7.5L21.5 8.5L19.7 17.5" />
    </svg>
  );
}

SimilarCardsIcon.propTypes = {
  className: PropTypes.string,
};

/**
 * Reusable trigger + bottom drawer for viewing similar pieces (`/products/:id/similar?forweb=true`).
 */
export default function SimilarProductsButton({
  product,
  variant = 'pill',
  className = '',
  stopPropagation = true,
}) {
  const [open, setOpen] = useState(false);
  const productId = product?._id || product?.id;

  if (!productId) return null;

  const handleClick = (e) => {
    if (stopPropagation) {
      e.preventDefault();
      e.stopPropagation();
    }
    setOpen(true);
  };

  return (
    <>
      {variant === 'pill' ? (
        <div className={`relative group ${className}`}>
          <button
            type="button"
            onClick={handleClick}
            aria-label="View similar products"
            title="View Similar Products"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#dcd7f3] hover:border-[#2c2c54] bg-[#faf9ff] hover:bg-[#f1eeff] text-[#2c2c54] hover:text-[#2c2c54] transition-all cursor-pointer text-xs font-medium active:scale-95 shadow-2xs"
          >
            <SimilarCardsIcon className="w-4 h-4 shrink-0 text-[#2c2c54]" />
            <span className="text-[11px] sm:text-xs font-semibold tracking-wide">
              Similar
            </span>
          </button>
          <div className="absolute bottom-full right-0 mb-2 hidden md:group-hover:flex flex-col items-end pointer-events-none z-30">
            <div className="bg-[#2c2c54] text-white text-[11px] font-medium px-2.5 py-1 rounded shadow-lg whitespace-nowrap">
              View Similar Products
            </div>
            <div className="w-0 h-0 border-x-4 border-x-transparent border-t-4 border-t-[#2c2c54] mr-4" />
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          aria-label="View similar products"
          title="View Similar Products"
          className={`flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-[#eceaf6] bg-white/95 text-[#2c2c54] hover:text-[#2c2c54] hover:border-[#2c2c54]/50 shadow-sm hover:scale-105 transition cursor-pointer ${className}`}
        >
          <SimilarCardsIcon className="w-4 h-4" />
        </button>
      )}

      {open && (
        <SimilarProductsDrawer
          open={open}
          onClose={() => setOpen(false)}
          productId={productId}
          currentProduct={product}
        />
      )}
    </>
  );
}

SimilarProductsButton.propTypes = {
  product: PropTypes.object,
  variant: PropTypes.oneOf(['pill', 'icon']),
  className: PropTypes.string,
  stopPropagation: PropTypes.bool,
};
