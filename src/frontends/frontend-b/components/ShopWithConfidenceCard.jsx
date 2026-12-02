import { useMemo, useState } from 'react';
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

/**
 * Displays storeSettings.trustBadges sorted by `order` in a "Shop With Confidence" card.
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

  return (
    <div
      className={`rounded-2xl border border-[#eceaf6] bg-white ${
        compact ? 'p-4 sm:p-5' : 'p-5 sm:p-6 shadow-2xs'
      } ${className}`}
    >
      <h2 className="text-sm font-medium text-[#5a527a] mb-4">
        Shop With Confidence
      </h2>
      <div
        className={`grid grid-cols-3 ${
          compact
            ? 'sm:grid-cols-[repeat(auto-fit,minmax(78px,1fr))] gap-x-2.5 gap-y-4'
            : 'sm:grid-cols-[repeat(auto-fit,minmax(120px,1fr))] gap-x-4 gap-y-5'
        }`}
      >
        {badges.map((badge, idx) => {
          const key = badge._id || `${badge.title}-${idx}`;
          const imgUrl = badge.image?.url?.trim();
          const showImg = Boolean(imgUrl && !brokenImages[key]);

          return (
            <div key={key} className="flex flex-col items-center text-center">
              <div
                className={`flex items-center justify-center rounded-full bg-[#f4f3f8] border border-[#eceaf6]/80 overflow-hidden shrink-0 ${
                  compact ? 'h-12 w-12' : 'h-13 w-13 sm:h-14 sm:w-14'
                }`}
              >
                {showImg ? (
                  <img
                    src={imgUrl}
                    alt={badge.title}
                    className={`${
                      compact ? 'h-6 w-6 sm:h-7 sm:w-7' : 'h-7 w-7 sm:h-8 sm:w-8'
                    } object-contain`}
                    onError={() =>
                      setBrokenImages((prev) => ({ ...prev, [key]: true }))
                    }
                  />
                ) : (
                  <FallbackBadgeIcon title={badge.title} />
                )}
              </div>
              <span
                className={`mt-2 leading-snug text-[#241b52] break-words ${
                  compact ? 'text-[11px]' : 'text-xs font-medium'
                }`}
              >
                {badge.title}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
