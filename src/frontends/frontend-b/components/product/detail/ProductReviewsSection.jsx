import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import toast from 'react-hot-toast';
import { HiStar } from 'react-icons/hi';
import { reviewsAPI } from '../../../../../shared/api/services';

/**
 * Patron Reviews & Ratings showcase section with expandable Write-a-Review form.
 */
export default function ProductReviewsSection({
  productId = '',
  reviews = [],
  reviewStats = { total: 0, average: '0.0' },
  user = null,
}) {
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewForm, setReviewForm] = useState({
    rating: 5,
    name: '',
    email: '',
    title: '',
    comment: '',
  });

  useEffect(() => {
    if (user) {
      setReviewForm((prev) => ({
        ...prev,
        name:
          prev.name ||
          (user.profile?.firstName
            ? `${user.profile.firstName} ${user.profile.lastName || ''}`.trim()
            : user.name || ''),
        email: prev.email || user.auth?.email || user.email || '',
      }));
    }
  }, [user]);

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!productId) return;
    if (!reviewForm.name.trim() || !reviewForm.comment.trim()) {
      toast.error('Please enter your name and review comment');
      return;
    }
    try {
      setSubmittingReview(true);
      await reviewsAPI.create({
        productId,
        customer: {
          name: reviewForm.name.trim(),
          email: reviewForm.email.trim() || undefined,
        },
        review: {
          rating: Number(reviewForm.rating) || 5,
          title: reviewForm.title.trim() || 'Verified Review',
          comment: reviewForm.comment.trim(),
        },
      });
      toast.success('Thank you! Your review has been submitted for approval.');
      setShowReviewForm(false);
      setReviewForm((p) => ({ ...p, title: '', comment: '' }));
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not submit review');
    } finally {
      setSubmittingReview(false);
    }
  };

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
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f0eef9] pb-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#6f57d2]">
                Verified Feedback
              </p>
              <h2 className="fb-brand-font text-2xl font-medium text-[#241b52] mt-0.5">
                Patron Reviews ({reviewStats.total})
              </h2>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-[#5a527a]">
                <HiStar className="h-4 w-4 text-[#f0b429]" />
                <span>
                  Average Rating:{' '}
                  <strong className="text-[#241b52]">{reviewStats.average} / 5.0</strong>
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowReviewForm((p) => !p)}
              className="rounded-full bg-[#241b52] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#6f57d2] transition cursor-pointer"
            >
              {showReviewForm ? 'Close Form' : 'Write a Review'}
            </button>
          </div>

          {showReviewForm && (
            <form
              onSubmit={handleSubmitReview}
              className="rounded-2xl border border-[#dcd7f3] bg-[#faf9ff] p-5 space-y-3"
            >
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-[#241b52]">Rating:</span>
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewForm((p) => ({ ...p, rating: star }))}
                    className="cursor-pointer"
                  >
                    <HiStar
                      className={`h-5 w-5 ${
                        star <= reviewForm.rating ? 'text-[#f0b429]' : 'text-stone-300'
                      }`}
                    />
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={reviewForm.name}
                  onChange={(e) => setReviewForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="Your Name *"
                  className="h-9 rounded-lg border border-[#dcd7f3] bg-white px-3 text-xs text-[#241b52]"
                  required
                />
                <input
                  type="text"
                  value={reviewForm.title}
                  onChange={(e) => setReviewForm((p) => ({ ...p, title: e.target.value }))}
                  placeholder="Review Headline"
                  className="h-9 rounded-lg border border-[#dcd7f3] bg-white px-3 text-xs text-[#241b52]"
                />
              </div>
              <textarea
                rows={3}
                value={reviewForm.comment}
                onChange={(e) => setReviewForm((p) => ({ ...p, comment: e.target.value }))}
                placeholder="Share your thoughts on craftsmanship and fit..."
                className="w-full rounded-lg border border-[#dcd7f3] bg-white p-3 text-xs text-[#241b52]"
                required
              />
              <button
                type="submit"
                disabled={submittingReview}
                className="rounded-full bg-[#6f57d2] px-5 py-2 text-xs font-semibold text-white hover:bg-[#5c45bf] disabled:opacity-50 cursor-pointer"
              >
                {submittingReview ? 'Submitting…' : 'Submit Review'}
              </button>
            </form>
          )}

          {reviews.length === 0 ? (
            <p className="text-xs text-[#5a527a]">
              Be the first to share a review for this creation.
            </p>
          ) : (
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
          )}
        </div>
      </div>
    </section>
  );
}

ProductReviewsSection.propTypes = {
  productId: PropTypes.string,
  reviews: PropTypes.arrayOf(PropTypes.object),
  reviewStats: PropTypes.shape({
    total: PropTypes.number,
    average: PropTypes.string,
  }),
  user: PropTypes.object,
};
