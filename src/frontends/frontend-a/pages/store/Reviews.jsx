import { useState, useEffect, useMemo, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import SEO from '../../components/common/SEO';
import LuxuryDivider from '../../components/common/LuxuryDivider';
import Dropdown from '../../components/common/Dropdown';
import { reviewsAPI } from '../../../../shared/api/services';
import { useStoreSettings } from '../../contexts/StoreSettingsContext';
import { getMediaUrl } from '../../utils/imageUrl';
import {
  HiOutlineHome,
  HiOutlineChevronLeft,
  HiOutlineChevronRight,
  HiOutlineChatAlt2,
  HiStar,
} from 'react-icons/hi';

const PAGE_SIZE_OPTIONS = [
  { value: 12, label: '12' },
  { value: 24, label: '24' },
  { value: 36, label: '36' },
];

const getPageNumbers = (current, total) => {
  if (!total || total <= 1) return [1];
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  if (current <= 4) {
    return [1, 2, 3, 4, 5, '...', total];
  }
  if (current >= total - 3) {
    return [1, '...', total - 4, total - 3, total - 2, total - 1, total];
  }
  return [1, '...', current - 1, current, current + 1, '...', total];
};

export default function Reviews() {
  const { brandName } = useStoreSettings();
  const [searchParams, setSearchParams] = useSearchParams();

  const page = Math.max(1, parseInt(searchParams.get('page'), 10) || 1);
  const rawLimit = parseInt(searchParams.get('limit'), 10);
  const limit = [12, 24, 36].includes(rawLimit) ? rawLimit : 12;

  const [reviews, setReviews] = useState([]);
  const [pagination, setPagination] = useState({ totalDocs: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  const scrollToTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const goToPage = useCallback((newPage) => {
    if (newPage < 1 || (pagination.totalPages && newPage > pagination.totalPages)) return;
    const next = new URLSearchParams(searchParams);
    if (newPage <= 1) {
      next.delete('page');
    } else {
      next.set('page', String(newPage));
    }
    setSearchParams(next);
    scrollToTop();
  }, [pagination.totalPages, searchParams, setSearchParams, scrollToTop]);

  const handleLimitChange = useCallback((val) => {
    const next = new URLSearchParams(searchParams);
    next.delete('page');
    next.set('limit', String(val));
    setSearchParams(next);
    scrollToTop();
  }, [searchParams, setSearchParams, scrollToTop]);

  useEffect(() => {
    let active = true;
    setLoading(true);

    reviewsAPI
      .getApproved({ page, limit })
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res?.data?.data)
          ? res.data.data
          : (res?.data?.data?.items || []);
        const validList = Array.isArray(list) ? list : [];
        setReviews(validList);
        setPagination(
          res?.data?.pagination || {
            totalDocs: validList.length,
            totalPages: 1,
          }
        );
      })
      .catch((err) => {
        console.error('Failed to load customer reviews:', err);
        if (active) {
          setReviews([]);
          setPagination({ totalDocs: 0, totalPages: 1 });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, limit]);

  const totalReviewsCount = pagination.totalDocs || reviews.length;

  const averageRating = useMemo(() => {
    if (reviews.length === 0) return null;
    const total = reviews.reduce((sum, item) => sum + (Number(item?.review?.rating) || 0), 0);
    return (total / reviews.length).toFixed(1);
  }, [reviews]);

  return (
    <div className="min-h-screen bg-[#fbfaf8] text-stone-900 pb-20">
      <SEO
        title={`Customer Reviews | ${brandName}`}
        description={`Read verified customer stories and ratings for handcrafted jewellery from ${brandName}.`}
        keywords={`jewellery customer reviews, verified ratings, diamond ring testimonials, ${brandName}`}
      />

      {/* Header */}
      <div className="border-b border-stone-200/80 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-8">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-stone-500 mb-6">
            <Link to="/" className="inline-flex items-center gap-1 hover:text-stone-900 transition-colors">
              <HiOutlineHome className="w-3.5 h-3.5" />
              <span>Home</span>
            </Link>
            <HiOutlineChevronRight className="w-3 h-3 text-stone-300" />
            <span className="text-stone-900 font-medium">Customer Reviews</span>
          </nav>

          <div className="text-center max-w-2xl mx-auto">
            <h1 className="font-serif lining-nums text-2xl sm:text-3xl md:text-[34px] font-normal text-stone-900 tracking-tight">
              Loved by {brandName} Patrons
            </h1>
            <LuxuryDivider className="mt-3 mb-3" />
            {averageRating ? (
              <p className="text-xs sm:text-sm text-stone-600 lining-nums">
                Rated <span className="font-semibold text-stone-900">{averageRating} / 5</span> across{' '}
                <span className="font-semibold text-stone-900">{totalReviewsCount}</span> verified customer{' '}
                {totalReviewsCount === 1 ? 'review' : 'reviews'}
              </p>
            ) : (
              <p className="text-xs sm:text-sm text-stone-500">
                Verified experiences shared by our fine jewellery customers.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Reviews Grid */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
            {[1, 2, 3].map((idx) => (
              <div key={idx} className="rounded-2xl border border-stone-200 bg-white p-6 space-y-4">
                <div className="h-44 bg-stone-100 rounded-xl" />
                <div className="h-4 w-28 bg-stone-200 rounded" />
                <div className="h-5 w-3/4 bg-stone-200 rounded" />
                <div className="h-16 bg-stone-100 rounded" />
              </div>
            ))}
          </div>
        ) : reviews.length === 0 ? (
          <div className="max-w-md mx-auto rounded-2xl border border-stone-200 bg-white p-10 text-center space-y-4">
            <div className="mx-auto w-12 h-12 rounded-full bg-stone-100 flex items-center justify-center text-stone-500">
              <HiOutlineChatAlt2 className="w-6 h-6" />
            </div>
            <h2 className="font-serif text-xl text-stone-900">No Reviews Yet</h2>
            <p className="text-xs sm:text-sm text-stone-500">
              Verified customer stories will appear here once published.
            </p>
            <Link
              to="/shop"
              style={{ backgroundColor: 'var(--btn-primary-bg, #8b6f4e)' }}
              className="inline-flex items-center justify-center px-6 py-2.5 rounded-full text-white text-xs font-semibold tracking-wider uppercase hover:brightness-95 transition-all"
            >
              Explore Jewellery
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {reviews.map((item) => {
              const rating = Math.max(1, Math.min(5, Number(item?.review?.rating) || 5));
              const imageUrl = getMediaUrl(item?.image?.url);
              const reviewerName = String(item?.customer?.name || 'Verified Customer').trim();
              const reviewTitle = String(item?.review?.title || '').trim();
              const reviewComment = String(item?.review?.comment || '').trim();
              const rawDate = item?.review?.reviewDate;
              const formattedDate = rawDate
                ? new Date(rawDate).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })
                : '';

              return (
                <article
                  key={item._id}
                  className="flex flex-col rounded-2xl border border-stone-200/90 bg-white overflow-hidden shadow-2xs hover:shadow-md transition-shadow"
                >
                  {imageUrl && (
                    <div className="aspect-[4/3] w-full bg-stone-100 overflow-hidden">
                      <img
                        src={imageUrl}
                        alt={reviewTitle || reviewerName}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    </div>
                  )}

                  <div className="flex flex-col flex-1 p-5 sm:p-6">
                    <div className="flex items-center gap-0.5 mb-2.5" aria-label={`${rating} out of 5 stars`}>
                      {[1, 2, 3, 4, 5].map((star) => (
                        <HiStar
                          key={star}
                          className={`w-4 h-4 ${star <= rating ? 'text-amber-500' : 'text-stone-200'}`}
                        />
                      ))}
                    </div>

                    {reviewTitle && (
                      <h2 className="font-serif text-lg font-medium text-stone-900 mb-2 leading-snug">
                        {reviewTitle}
                      </h2>
                    )}

                    {reviewComment && (
                      <p className="text-xs sm:text-sm text-stone-600 leading-relaxed flex-1">
                        {reviewComment}
                      </p>
                    )}

                    <div className="mt-4 pt-3.5 border-t border-stone-100 flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-stone-900 truncate">{reviewerName}</span>
                      {formattedDate && (
                        <span className="text-stone-400 shrink-0 lining-nums">{formattedDate}</span>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Pagination Controls */}
        {!loading && pagination.totalDocs > 0 && (
          <nav
            aria-label="Reviews pagination"
            className="mt-12 pt-8 border-t border-stone-200/80"
          >
            {/* Desktop View */}
            <div className="hidden sm:flex items-center justify-between gap-4">
              <div className="text-xs sm:text-sm text-stone-500 lining-nums">
                Showing{' '}
                <span className="font-semibold text-stone-900">
                  {Math.min((page - 1) * limit + 1, pagination.totalDocs)}
                </span>
                {' '}–{' '}
                <span className="font-semibold text-stone-900">
                  {Math.min(page * limit, pagination.totalDocs)}
                </span>
                {' '}of{' '}
                <span className="font-semibold text-stone-900">
                  {pagination.totalDocs}
                </span>
                {' '}{pagination.totalDocs === 1 ? 'review' : 'reviews'}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => goToPage(page - 1)}
                  className="w-9 h-9 flex items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-700 pagination-theme-btn disabled:opacity-40 disabled:hover:bg-white disabled:hover:border-stone-200 disabled:hover:text-stone-700 disabled:cursor-not-allowed transition-all duration-150 cursor-pointer shadow-2xs"
                  aria-label="Previous page"
                  title="Previous page"
                >
                  <HiOutlineChevronLeft className="w-4 h-4" />
                </button>

                {getPageNumbers(page, pagination.totalPages).map((pageNum, idx) => {
                  if (pageNum === '...') {
                    return (
                      <span
                        key={`ellipsis-${idx}`}
                        className="px-2 py-1 text-xs sm:text-sm text-stone-400 select-none"
                      >
                        …
                      </span>
                    );
                  }
                  const isActive = pageNum === page;
                  return (
                    <button
                      key={pageNum}
                      type="button"
                      onClick={() => goToPage(pageNum)}
                      aria-current={isActive ? 'page' : undefined}
                      className={`min-w-[36px] h-9 px-3 flex items-center justify-center text-xs sm:text-sm font-medium rounded-lg transition-all duration-150 cursor-pointer ${
                        isActive
                          ? 'btn-theme-primary border border-transparent shadow-2xs font-semibold'
                          : 'bg-white text-stone-700 border border-stone-200 pagination-theme-btn'
                      }`}
                    >
                      {pageNum}
                    </button>
                  );
                })}

                <button
                  type="button"
                  disabled={page >= pagination.totalPages}
                  onClick={() => goToPage(page + 1)}
                  className="w-9 h-9 flex items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-700 pagination-theme-btn disabled:opacity-40 disabled:hover:bg-white disabled:hover:border-stone-200 disabled:hover:text-stone-700 disabled:cursor-not-allowed transition-all duration-150 cursor-pointer shadow-2xs"
                  aria-label="Next page"
                  title="Next page"
                >
                  <HiOutlineChevronRight className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-2 text-xs text-stone-500 font-medium">
                <span>Show:</span>
                <Dropdown
                  value={limit}
                  onChange={handleLimitChange}
                  options={PAGE_SIZE_OPTIONS}
                  size="sm"
                  direction="up"
                  className="w-20 text-xs"
                  menuClassName="min-w-[5rem]"
                  showDivider={false}
                />
              </div>
            </div>

            {/* Mobile View */}
            <div className="flex sm:hidden flex-col items-center w-full gap-3">
              <div className="flex items-center justify-center gap-1.5">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => goToPage(page - 1)}
                  className="w-9 h-9 flex items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-700 pagination-theme-btn disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-2xs"
                  aria-label="Previous page"
                >
                  <HiOutlineChevronLeft className="w-4 h-4" />
                </button>

                {getPageNumbers(page, pagination.totalPages).map((pageNum, idx) => {
                  if (pageNum === '...') {
                    return (
                      <span
                        key={`ellipsis-m-${idx}`}
                        className="px-1 text-xs text-stone-400 select-none"
                      >
                        …
                      </span>
                    );
                  }
                  const isActive = pageNum === page;
                  return (
                    <button
                      key={pageNum}
                      type="button"
                      onClick={() => goToPage(pageNum)}
                      aria-current={isActive ? 'page' : undefined}
                      className={`min-w-[36px] h-9 px-3 flex items-center justify-center text-xs font-semibold rounded-lg transition-all ${
                        isActive
                          ? 'btn-theme-primary border border-transparent shadow-xs'
                          : 'bg-white text-stone-700 border border-stone-200 active:bg-[#FAF7F2]'
                      }`}
                    >
                      {pageNum}
                    </button>
                  );
                })}

                <button
                  type="button"
                  disabled={page >= pagination.totalPages}
                  onClick={() => goToPage(page + 1)}
                  className="w-9 h-9 flex items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-700 pagination-theme-btn disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-2xs"
                  aria-label="Next page"
                >
                  <HiOutlineChevronRight className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center justify-between w-full pt-3 border-t border-stone-100 text-[11px] text-stone-500 lining-nums">
                <div>
                  Showing{' '}
                  <span className="font-semibold text-stone-800">
                    {Math.min((page - 1) * limit + 1, pagination.totalDocs)}–{Math.min(page * limit, pagination.totalDocs)}
                  </span>
                  {' '}of{' '}
                  <span className="font-semibold text-stone-800">
                    {pagination.totalDocs}
                  </span>
                  {' '}{pagination.totalDocs === 1 ? 'review' : 'reviews'}
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-stone-400">Show:</span>
                  <Dropdown
                    value={limit}
                    onChange={handleLimitChange}
                    options={PAGE_SIZE_OPTIONS}
                    size="sm"
                    direction="up"
                    className="w-16 text-xs"
                    menuClassName="min-w-[4.5rem]"
                    showDivider={false}
                  />
                </div>
              </div>
            </div>
          </nav>
        )}
      </div>
    </div>
  );
}
