import PropTypes from 'prop-types';
import { HiOutlineX } from 'react-icons/hi';

/**
 * Category-specific Size Chart download & preview modal.
 */
export default function ProductSizeGuideModal({
  isOpen = false,
  onClose,
  sizeChart = null,
  categoryName = 'Jewellery',
}) {
  if (!isOpen || !sizeChart?.url) return null;

  const sizeChartUrl = sizeChart.url;
  const isPdf = Boolean(sizeChart.isPdf || /\.pdf(?:$|[?#])/i.test(sizeChartUrl));
  const chartCategory = sizeChart.categoryName || categoryName || 'Jewellery';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${chartCategory} Size Chart`}
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#0f0b24]/60 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-3xl border border-[#eceaf6] bg-white p-5 sm:p-8 text-center shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-[#f4f2ff] text-[#5a527a] hover:bg-[#f2f0fa] hover:text-[#2c2c54] transition cursor-pointer"
        >
          <HiOutlineX className="h-4 w-4 stroke-[2.5]" />
        </button>

        <h3 className="fb-brand-font mb-5 text-xl sm:text-2xl font-semibold tracking-tight text-[#2c2c54]">
          {chartCategory} Size Chart
        </h3>

        <div className="mb-4 flex justify-center">
          <svg
            className="h-20 w-16 text-[#2c2c54]"
            viewBox="0 0 48 60"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M4 4C4 1.79086 5.79086 0 8 0H32L44 12V56C44 58.2091 42.2091 60 40 60H8C5.79086 60 4 58.2091 4 56V4Z"
              fill="white"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <path
              d="M32 0V12H44"
              fill="#f2f0fa"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <rect
              x="9"
              y="22"
              width="30"
              height="15"
              rx="3"
              fill="#FEE2E2"
              stroke="#DC2626"
              strokeWidth="1.5"
            />
            <text
              x="24"
              y="33"
              textAnchor="middle"
              fontSize="9"
              fontWeight="bold"
              fill="#DC2626"
              fontFamily="sans-serif"
            >
              {isPdf ? 'PDF' : 'IMG'}
            </text>
            <path
              d="M24 43V51M24 51L20 47M24 51L28 47"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        <h4 className="text-sm font-bold tracking-tight text-[#2c2c54]">
          Download {chartCategory} Size Guide{isPdf ? ' PDF' : ''}
        </h4>
        <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-[#5a527a]">
          Click to download the practical Size Guide for this category.
        </p>

        {!isPdf && (
          <div className="mt-4 flex max-h-52 items-center justify-center overflow-hidden rounded-xl border border-[#eceaf6] bg-[#faf9ff] p-2">
            <img
              src={sizeChartUrl}
              alt={`${chartCategory} Size Guide`}
              className="max-h-48 w-auto rounded object-contain"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
          </div>
        )}

        <div className="mt-6 flex justify-center">
          <a
            href={sizeChartUrl}
            target="_blank"
            rel="noopener noreferrer"
            download
            onClick={onClose}
            className="inline-flex items-center justify-center rounded-xl bg-[#2c2c54] hover:bg-[#3a2e78] px-10 py-3 text-xs font-bold uppercase tracking-widest text-white shadow-md hover:shadow-lg transition-all cursor-pointer"
          >
            CLICK HERE
          </a>
        </div>
      </div>
    </div>
  );
}

ProductSizeGuideModal.propTypes = {
  isOpen: PropTypes.bool,
  onClose: PropTypes.func,
  sizeChart: PropTypes.shape({
    url: PropTypes.string,
    isPdf: PropTypes.bool,
    categoryName: PropTypes.string,
  }),
  categoryName: PropTypes.string,
};
