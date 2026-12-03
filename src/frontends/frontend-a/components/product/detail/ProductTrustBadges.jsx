import { useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import {
  HiOutlineEye,
  HiOutlineRefresh,
  HiOutlineShieldCheck,
  HiOutlineTruck,
  HiStar,
} from 'react-icons/hi';
import { useStoreSettings } from '../../../contexts/StoreSettingsContext';
import { getMediaUrl } from '../../../utils/imageUrl';

function FallbackBadgeIcon({ title = '' }) {
  const lower = String(title).toLowerCase();
  if (lower.includes('rated') || lower.includes('4.7') || lower.includes('review')) {
    return <HiStar className="h-4 w-4" />;
  }
  if (lower.includes('ship') || lower.includes('deliver')) {
    return <HiOutlineTruck className="h-4 w-4" />;
  }
  if (lower.includes('return') || lower.includes('exchange') || lower.includes('buyback')) {
    return <HiOutlineRefresh className="h-4 w-4" />;
  }
  return <HiOutlineShieldCheck className="h-4 w-4" />;
}

FallbackBadgeIcon.propTypes = {
  title: PropTypes.string,
};

/**
 * Displays dynamic storeSettings.trustBadges (like frontend-b) alongside
 * an optional Gold/Diamond Authenticity Certificate thumbnail preview.
 */
export default function ProductTrustBadges({
  isGold = false,
  certificateUrl = '',
  onOpenCertificate,
}) {
  const { settings } = useStoreSettings();
  const [brokenImages, setBrokenImages] = useState({});
  const accentColorStyle = { color: 'var(--btn-primary-bg, #144b44)' };

  const badges = useMemo(() => {
    if (!Array.isArray(settings?.trustBadges)) return [];
    return [...settings.trustBadges]
      .filter((b) => b?.title?.trim())
      .sort((a, b) => (Number(a?.order) || 0) - (Number(b?.order) || 0));
  }, [settings?.trustBadges]);

  const showCertificate = Boolean(isGold && certificateUrl);

  if (badges.length === 0 && !showCertificate) return null;

  return (
    <div
      className={`pt-4 flex flex-col md:flex-row items-center md:items-stretch gap-5 md:gap-6 ${
        badges.length > 0 && showCertificate
          ? 'divide-y md:divide-y-0 md:divide-x divide-stone-200'
          : ''
      }`}
    >
      {/* Dynamic Trust Badges (clean open grid without nested card box or text truncation) */}
      {badges.length > 0 && (
        <div
          className={`flex-1 w-full grid gap-x-4 gap-y-3.5 items-center content-center ${
            showCertificate
              ? 'grid-cols-2'
              : 'grid-cols-2 sm:grid-cols-3'
          }`}
        >
          {badges.map((badge, idx) => {
            const key = badge._id || `${badge.title}-${idx}`;
            const rawUrl = badge.image?.url?.trim();
            const imgUrl = rawUrl ? getMediaUrl(rawUrl) : '';
            const showImg = Boolean(imgUrl && !brokenImages[key]);

            return (
              <div key={key} className="flex items-center gap-2.5 min-w-0">
                <span
                  style={accentColorStyle}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-stone-50/90 border border-stone-200 overflow-hidden shadow-2xs"
                >
                  {showImg ? (
                    <img
                      src={imgUrl}
                      alt=""
                      aria-hidden="true"
                      className="h-4 w-4 object-contain"
                      onError={() =>
                        setBrokenImages((prev) => ({ ...prev, [key]: true }))
                      }
                    />
                  ) : (
                    <FallbackBadgeIcon title={badge.title} />
                  )}
                </span>
                <span className="text-[11.5px] sm:text-xs font-medium leading-snug text-stone-700 break-words">
                  {badge.title}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* Right side: Certificate Preview (Only for Gold / Diamond items) */}
      {showCertificate && (
        <div
          className={`w-full md:w-[140px] shrink-0 flex flex-col items-center justify-center ${
            badges.length > 0 ? 'pt-4 md:pt-0 md:pl-6' : ''
          }`}
        >
          <button
            type="button"
            onClick={onOpenCertificate}
            className="border border-stone-200 bg-white p-1.5 rounded-lg shadow-xs hover:shadow-md transition-all cursor-pointer group max-w-[126px]"
            title="Click to view full certificate"
          >
            <img
              src={certificateUrl}
              alt="Certificate Preview"
              className="w-full h-auto max-h-[82px] object-contain group-hover:scale-105 transition-transform duration-200"
            />
          </button>
          <button
            type="button"
            onClick={onOpenCertificate}
            style={accentColorStyle}
            className="mt-2.5 flex items-center gap-1.5 text-[11px] font-semibold hover:opacity-80 transition-opacity cursor-pointer"
          >
            <HiOutlineEye className="w-3.5 h-3.5 shrink-0" />
            <span>View Certificate</span>
          </button>
        </div>
      )}
    </div>
  );
}

ProductTrustBadges.propTypes = {
  isGold: PropTypes.bool,
  certificateUrl: PropTypes.string,
  onOpenCertificate: PropTypes.func,
};
