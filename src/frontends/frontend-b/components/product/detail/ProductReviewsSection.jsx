import PropTypes from 'prop-types';
import { HiStar } from 'react-icons/hi';

/**
 * Patron Reviews showcase section.
 */
export default function ProductReviewsSection({
  reviews = [],
  reviewStats = { total: 0, average: '0.0' },
}) {
  if (!Array.isArray(reviews) || reviews.length === 0) return null;

  return (
    <section
      id="fb-product-dossier"
      className="border-t border-[#eceaf6] bg-[#faf9ff] py-10 sm:py-12"
    >
      <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-10">
        <div
          id="fb-product-reviews"
          className="scroll-mt-24 rounded-3xl border border-[#eceaf6] bg-white p-6 sm:p-8 shadow-2xs space-y-6"
        >
          <div className="border-b border-[#f0eef9] pb-4">
            <h2 className="fb-brand-font text-2xl font-medium text-[#241b52]">
              Patron Reviews ({reviewStats.total})
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {reviews.map((rev, idx) => (
              <article
                key={rev._id || idx}
                className="rounded-2xl border border-[#eceaf6] bg-[#faf9ff] p-4 space-y-2"
              >
                <div className="flex items-center gap-0.5 text-[#f0b429]">
                  {Array.from({ length: Number(rev.review?.rating) || 5 }).map((_, i) => (
                    <HiStar key={i} className="h-3.5 w-3.5" />
                  ))}
                </div>
                {rev.review?.title && (
                  <h4 className="text-xs font-semibold text-[#241b52]">{rev.review.title}</h4>
                )}
                <p className="text-xs text-[#5a527a] leading-relaxed">{rev.review?.comment}</p>
                <p className="text-[11px] font-semibold text-[#241b52]">
                  — {rev.customer?.name || 'Verified Patron'}
                </p>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

ProductReviewsSection.propTypes = {
  reviews: PropTypes.arrayOf(PropTypes.object),
  reviewStats: PropTypes.shape({
    total: PropTypes.number,
    average: PropTypes.string,
  }),
};
