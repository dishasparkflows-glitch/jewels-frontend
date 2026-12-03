import { useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import {
  HiOutlineDocumentText,
  HiOutlineEye,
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
  certificateUrl = '',
  onOpenCertificate,
}) {
  const [brokenImages, setBrokenImages] = useState({});

  const badges = useMemo(() => {
    if (!Array.isArray(storeSettings?.trustBadges)) return [];
    return [...storeSettings.trustBadges]
      .filter((b) => b?.title?.trim())
      .sort((a, b) => (Number(a?.order) || 0) - (Number(b?.order) || 0));
  }, [storeSettings?.trustBadges]);

  const showCertificate = Boolean(compact && certificateUrl);
  const isCertPdf = /\.pdf(?:[?#]|$)/i.test(certificateUrl);

  if (badges.length === 0 && !showCertificate) return null;

  if (compact) {
    return (
      <div
        className={`rounded-xl border border-[#eceaf6] bg-[#faf9fd] px-3.5 py-3 sm:px-4 sm:py-3.5 ${className}`}
      >
        <div
          className={`flex flex-col md:flex-row items-center md:items-stretch gap-3.5 md:gap-5 ${
            badges.length > 0 && showCertificate
              ? 'divide-y md:divide-y-0 md:divide-x divide-[#e7e4f4]'
              : ''
          }`}
        >
          {badges.length > 0 && (
            <div
              className={`flex-1 w-full grid gap-x-3.5 gap-y-3 items-center content-center ${
                showCertificate ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-3'
              }`}
            >
              {badges.map((badge, idx) => {
                const key = `${badge.title}-${idx}`;
                const imgUrl = badge.image?.url?.trim();
                const showImg = Boolean(imgUrl && !brokenImages[key]);

                return (
                  <div key={key} className="flex items-center gap-2 min-w-0">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white border border-[#e7e4f4] overflow-hidden">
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
                    <span className="text-[11px] font-medium leading-snug text-[#3d355e] break-words">
                      {badge.title}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {showCertificate && (
            <div
              className={`w-full md:w-[144px] shrink-0 flex flex-col items-center justify-center ${
                badges.length > 0 ? 'pt-3 md:pt-0 md:pl-5' : ''
              }`}
            >
              <button
                type="button"
                onClick={onOpenCertificate}
                className="group border border-[#e3dff4] bg-white p-1.5 rounded-lg shadow-2xs hover:shadow-md hover:border-[#6f57d2]/45 transition-all cursor-pointer max-w-[126px]"
                title="Click to view full certificate"
              >
                {isCertPdf ? (
                  <div className="flex h-16 w-24 flex-col items-center justify-center gap-1 rounded bg-[#faf9ff] text-[#6f57d2]">
                    <HiOutlineDocumentText className="h-6 w-6" />
                    <span className="text-[9px] font-bold uppercase tracking-wider">PDF</span>
                  </div>
                ) : (
                  <img
                    src={certificateUrl}
                    alt="Certificate Preview"
                    className="w-full h-auto max-h-[78px] object-contain group-hover:scale-105 transition-transform duration-200"
                  />
                )}
              </button>
              <button
                type="button"
                onClick={onOpenCertificate}
                className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#241b52] hover:text-[#6f57d2] transition-colors cursor-pointer"
              >
                <HiOutlineEye className="w-3.5 h-3.5 shrink-0 text-[#6f57d2]" />
                <span>View Certificate</span>
              </button>
            </div>
          )}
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
          const key = `${badge.title}-${idx}`;
          const imgUrl = badge.image?.url?.trim();
          const showImg = Boolean(imgUrl && !brokenImages[key]);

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
  certificateUrl: PropTypes.string,
  onOpenCertificate: PropTypes.func,
};
