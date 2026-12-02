import { useEffect, useState } from 'react';
import { featuredInAPI } from '../../../shared/api/services';

/**
 * Editorial "Featured In" publication logos showcase strip.
 * Controlled globally by Admin Setting `storeSettings.featuredIn.showOnStorefront`.
 */
export default function FeaturedInSection({ storeSettings, className = '' }) {
  const [items, setItems] = useState([]);
  const [brokenIds, setBrokenIds] = useState({});

  const showOnStorefront = storeSettings?.featuredIn?.showOnStorefront !== false;

  useEffect(() => {
    if (!showOnStorefront) {
      setItems([]);
      return undefined;
    }

    let active = true;
    featuredInAPI
      .getLookup()
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res?.data?.data) ? res.data.data : [];
        setItems(list);
      })
      .catch(() => {
        if (active) setItems([]);
      });

    return () => {
      active = false;
    };
  }, [showOnStorefront]);

  if (!showOnStorefront) return null;

  const visibleItems = items.filter(
    (item) => item?.logo?.url && !brokenIds[item._id]
  );

  if (visibleItems.length === 0) return null;

  return (
    <section
      aria-label="Featured In"
      className={`border-t border-[#eceaf6] bg-white py-10 sm:py-12 ${className}`}
    >
      <div className="mx-auto max-w-[1360px] px-4 sm:px-8 lg:px-12">
        <h2 className="fb-brand-font text-center text-lg sm:text-xl font-medium text-[#241b52] tracking-wide mb-7 sm:mb-8">
          Featured In
        </h2>

        <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-6 sm:gap-x-12 lg:gap-x-16">
          {visibleItems.map((item) => (
            <div
              key={item._id || item.name}
              title={item.name}
              className="flex h-10 sm:h-12 items-center justify-center px-2"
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
                className="max-h-8 sm:max-h-10 w-auto max-w-[140px] object-contain"
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
