import { useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import {
  HiOutlineRefresh,
  HiOutlineShieldCheck,
  HiOutlineTruck,
  HiStar,
} from 'react-icons/hi';

function FallbackBadgeIcon({ title = '' }) {
  const lower = String(title).toLowerCase();
  if (lower.includes('rated') || lower.includes('4.7') || lower.includes('review')) {
    return <HiStar className="h-5 w-5 text-[#6f57d2]" />;
  }
  if (lower.includes('ship') || lower.includes('deliver')) {
    return <HiOutlineTruck className="h-5 w-5 text-[#6f57d2]" />;
  }
  if (lower.includes('return') || lower.includes('exchange') || lower.includes('buyback')) {
    return <HiOutlineRefresh className="h-5 w-5 text-[#6f57d2]" />;
  }
  return <HiOutlineShieldCheck className="h-5 w-5 text-[#6f57d2]" />;
}

FallbackBadgeIcon.propTypes = {
  title: PropTypes.string,
};

function getBadgeSubtext(badge) {
  if (badge?.subtitle?.trim()) return badge.subtitle.trim();
  const lower = String(badge?.title || '').toLowerCase();
  if (lower.includes('hallmark')) return 'Govt. certified purity';
  if (lower.includes('exchange') || lower.includes('buyback')) return 'Lifetime value guarantee';
  if (lower.includes('return')) return 'Hassle-free doorstep pickup';
  if (lower.includes('certificate') || lower.includes('authentic')) return 'Lab-verified stones';
  if (lower.includes('rated') || lower.includes('review')) return 'Verified client stories';
  if (lower.includes('ship') || lower.includes('deliver')) return 'Insured signature transit';
  return '';
}

function getDesktopGridCols(count) {
  if (count <= 2) return 'lg:grid-cols-2';
  if (count === 3) return 'lg:grid-cols-3';
  if (count === 4) return 'lg:grid-cols-4';
  if (count === 5) return 'lg:grid-cols-5';
  return 'lg:grid-cols-6';
}

/**
 * Displays storeSettings.trustBadges sorted by `order` in a luxury "Shop With Confidence" strip.
 */
export default function ShopWithConfidenceCard({
  storeSettings,
  className = '',
  compact = false,
}) {
  const [brokenImages, setBrokenImages] = useState({});

  const badges = useMemo(() => {
    if (!Array.isArray(storeSettings?.trustBadges)) return [];
    return [...storeSettings.trustBadges]
      .filter((b) => b?.title?.trim())
      .sort((a, b) => (Number(a?.order) || 0) - (Number(b?.order) || 0));
  }, [storeSettings?.trustBadges]);

  if (badges.length === 0) return null;

  if (compact) {
    return (
      <div
        className={`rounded-2xl border border-[#eceaf6] bg-[#fcfbfe] p-4 sm:p-5 ${className}`}
      >
        <div className="flex items-center gap-2 pb-2.5 mb-3.5 border-b border-[#eceaf6]">
          <HiOutlineShieldCheck className="h-4 w-4 text-[#6f57d2] shrink-0" />
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#5a527a]">
            Shop With Confidence
          </h2>
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-[repeat(auto-fit,minmax(84px,1fr))] gap-x-2.5 gap-y-4">
          {badges.map((badge, idx) => {
            const key = badge._id || `${badge.title}-${idx}`;
            const imgUrl = badge.image?.url?.trim();
            const showImg = Boolean(imgUrl && !brokenImages[key]);

            return (
              <div key={key} className="group flex flex-col items-center text-center">
                <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[#e3dff7] bg-white shadow-2xs overflow-hidden shrink-0 group-hover:border-[#6f57d2]/45 transition-colors">
                  {showImg ? (
                    <img
                      src={imgUrl}
                      alt={badge.title}
                      className="h-6 w-6 object-contain"
                      onError={() =>
                        setBrokenImages((prev) => ({ ...prev, [key]: true }))
                      }
                    />
                  ) : (
                    <FallbackBadgeIcon title={badge.title} />
                  )}
                </div>
                <span className="mt-2 text-[11px] font-medium leading-snug text-[#241b52] break-words">
                  {badge.title}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`rounded-2xl sm:rounded-3xl border border-[#e4dff5] bg-gradient-to-b from-white via-[#fdfcff] to-[#f8f6ff] px-4 py-6 sm:px-7 sm:py-7 shadow-[0_8px_30px_-16px_rgba(36,27,82,0.14)] ${className}`}
    >
      {/* Editorial Header */}
      <div className="text-center max-w-lg mx-auto mb-6 sm:mb-7 space-y-1">
        <div className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.24em] text-[#6f57d2]">
          <span className="h-px w-5 bg-[#d9d2f5]" aria-hidden="true" />
          <span>Our Assurance</span>
          <span className="h-px w-5 bg-[#d9d2f5]" aria-hidden="true" />
        </div>
        <h2 className="fb-brand-font text-lg sm:text-xl font-medium text-[#241b52]">
          Shop With Confidence
        </h2>
        <p className="text-[11px] sm:text-xs text-[#675e8b]">
          Every jewel is hallmarked, lab-certified, and delivered with insured care.
        </p>
      </div>

      {/* Divided Luxury Trust Strip */}
      <div
        className={`grid grid-cols-2 sm:grid-cols-3 ${getDesktopGridCols(badges.length)} gap-y-5 sm:gap-y-6 lg:gap-y-0 lg:divide-x lg:divide-[#ebe7f7]`}
      >
        {badges.map((badge, idx) => {
          const key = badge._id || `${badge.title}-${idx}`;
          const imgUrl = badge.image?.url?.trim();
          const showImg = Boolean(imgUrl && !brokenImages[key]);
          const subtext = getBadgeSubtext(badge);

          return (
            <div
              key={key}
              className="group flex flex-col items-center text-center px-2.5 sm:px-4"
            >
              <div className="relative flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-full border border-[#e2dcf6] bg-gradient-to-b from-[#faf9ff] to-white p-1 shadow-2xs group-hover:border-[#6f57d2]/45 group-hover:-translate-y-0.5 group-hover:shadow-sm transition-all duration-300 shrink-0">
                <div className="flex h-full w-full items-center justify-center rounded-full bg-white overflow-hidden">
                  {showImg ? (
                    <img
                      src={imgUrl}
                      alt={badge.title}
                      className="h-7 w-7 sm:h-8 sm:w-8 object-contain transition-transform duration-300 group-hover:scale-105"
                      onError={() =>
                        setBrokenImages((prev) => ({ ...prev, [key]: true }))
                      }
                    />
                  ) : (
                    <FallbackBadgeIcon title={badge.title} />
                  )}
                </div>
              </div>

              <h3 className="mt-3 text-xs sm:text-[13px] font-semibold tracking-[0.01em] text-[#241b52] leading-snug break-words">
                {badge.title}
              </h3>

              {subtext && (
                <p className="mt-1 text-[10.5px] sm:text-[11px] text-[#6d6491] leading-tight max-w-[155px]">
                  {subtext}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

ShopWithConfidenceCard.propTypes = {
  storeSettings: PropTypes.object,
  className: PropTypes.string,
  compact: PropTypes.bool,
};
