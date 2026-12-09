import { useState } from 'react';
import RevealSection from './RevealSection';

/**
 * Editorial "Featured In" publication logos showcase strip.
 * Controlled globally by Admin Setting `storeSettings.featuredIn.showOnStorefront`.
 */
export default function FeaturedInSection({ storeSettings, items = [], className = '' }) {
  const [brokenIds, setBrokenIds] = useState({});

  const showOnStorefront = storeSettings?.featuredIn?.showOnStorefront !== false;

  if (!showOnStorefront) return null;

  const list = Array.isArray(items) ? items : [];
  const visibleItems = list.filter(
    (item) => item?.logo?.url && !brokenIds[item._id]
  );

  if (visibleItems.length === 0) return null;

  return (
    <RevealSection>
    <section
      aria-label="Featured In"
      className={`border-t border-[#eceaf6] bg-white py-10 sm:py-12 ${className}`}
    >
      <div className="mx-auto max-w-[1360px] px-4 sm:px-8 lg:px-12">
        <h2 className="fb-brand-font text-center text-lg sm:text-xl font-medium text-[#2c2c54] tracking-wide mb-7 sm:mb-8">
          Featured In
        </h2>

        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-5 sm:gap-x-10 lg:gap-x-12">
          {visibleItems.map((item, idx) => {
            const rawLink = String(item.linkUrl || '').trim();
            const resolvedHref = rawLink
              ? (/^(https?:\/\/|\/)/i.test(rawLink) ? rawLink : `https://${rawLink}`)
              : '';
            const cardInner = (
              <div
                title={item.name}
                className="flex h-12 sm:h-14 items-center justify-center rounded-xl border border-transparent px-4 py-2 opacity-80 hover:opacity-100 hover:border-[#eceaf6] hover:bg-[#faf8ff] hover:-translate-y-1 hover:shadow-sm transition-all duration-300"
              >
                <img
                  src={item.logo.url}
                  alt={item.name}
                  loading="lazy"
                  onError={() =>
                    setBrokenIds((prev) => ({
                      ...prev,
                      [item._id || item.name]: true,
                    }))
                  }
                  className="max-h-8 sm:max-h-10 w-auto max-w-[140px] object-contain transition-transform duration-300 hover:scale-105"
                />
              </div>
            );

            return (
              <div
                key={item._id || item.name}
                style={{ '--fc-stagger-delay': `${idx * 65}ms` }}
                className="fb-stagger-child"
              >
                {resolvedHref ? (
                  <a
                    href={resolvedHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block"
                  >
                    {cardInner}
                  </a>
                ) : (
                  cardInner
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
    </RevealSection>
  );
}
