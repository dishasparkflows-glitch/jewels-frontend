import { useState } from 'react';
import { Link } from 'react-router-dom';
import PropTypes from 'prop-types';
import { buildCollectionTileLink } from '../../../../shared/utils/bannerLinks';
import { getMediaUrl } from '../../../frontend-a/utils/imageUrl';

function ShowcaseInteractiveBlock({ items, sectionLabel }) {
  const [activeIdx, setActiveIdx] = useState(0);
  const safeActiveIdx = activeIdx < items.length ? activeIdx : 0;

  const prevSlide = () =>
    setActiveIdx((prev) => (prev - 1 + items.length) % items.length);
  const nextSlide = () =>
    setActiveIdx((prev) => (prev + 1) % items.length);

  return (
    <section
      aria-label={sectionLabel}
      className="bg-white w-full max-w-[1800px] mx-auto px-4 sm:px-6 lg:px-[60px] py-[40px] lg:py-[70px]"
    >
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(196px,422px)_1fr] gap-6 lg:gap-[clamp(24px,4vw,64px)] items-center">
        {/* Desktop Vertical Tabs */}
        <ul className="hidden lg:flex flex-col list-none m-0 p-0 gap-2">
          {items.map((item, idx) => {
            const isActive = idx === safeActiveIdx;
            return (
              <li key={item.key}>
                <Link
                  to={item.to}
                  onMouseEnter={() => setActiveIdx(idx)}
                  onFocus={() => setActiveIdx(idx)}
                  onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                  className={`relative inline-block text-[#4A5565] text-[28px] xl:text-[35px] font-medium tracking-[0.06em] uppercase leading-[1.45] after:content-[''] after:absolute after:left-0 after:bottom-[4px] after:h-[1px] after:bg-[#4A5565] after:transition-all after:duration-400 ${
                    isActive ? 'after:w-full' : 'after:w-0 hover:after:w-full'
                  }`}
                >
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>

        {/* Visual Panel */}
        <div className="relative min-w-0">
          <div className="relative w-full aspect-[16/9] overflow-hidden bg-[#e9ecf1]">
            {items.map((item, idx) => {
              const isActive = idx === safeActiveIdx;
              return (
                <div
                  key={item.key}
                  className={`absolute inset-0 transition-opacity duration-400 ${
                    isActive ? 'opacity-100 z-10' : 'opacity-0 pointer-events-none z-0'
                  }`}
                >
                  <Link
                    to={item.to}
                    onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                    className="block w-full h-full"
                  >
                    <img
                      src={item.image}
                      alt={item.alt}
                      loading="lazy"
                      className="w-full h-full object-cover block"
                    />
                    <span className="lg:hidden absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/25 to-transparent px-4 py-3 text-center text-[15px] font-medium uppercase tracking-[0.1em] text-white">
                      {item.label}
                    </span>
                  </Link>
                </div>
              );
            })}
          </div>

          {/* Mobile Arrows */}
          {items.length > 1 && (
            <>
              <button
                type="button"
                onClick={prevSlide}
                aria-label="Previous showcase item"
                className="lg:hidden absolute left-2 top-1/2 -translate-y-1/2 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-[#2c2c54] text-white shadow-md cursor-pointer"
              >
                <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4">
                  <path
                    d="M15 18L9 12L15 6"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
              <button
                type="button"
                onClick={nextSlide}
                aria-label="Next showcase item"
                className="lg:hidden absolute right-2 top-1/2 -translate-y-1/2 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-[#2c2c54] text-white shadow-md cursor-pointer"
              >
                <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4">
                  <path
                    d="M9 6L15 12L9 18"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

ShowcaseInteractiveBlock.propTypes = {
  items: PropTypes.arrayOf(
    PropTypes.shape({
      key: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
      label: PropTypes.string.isRequired,
      to: PropTypes.string.isRequired,
      image: PropTypes.string.isRequired,
      alt: PropTypes.string,
    })
  ).isRequired,
  sectionLabel: PropTypes.string.isRequired,
};

export default function OurosDiamondCuts({ showcaseBanners = [] }) {
  const configuredSections = (Array.isArray(showcaseBanners) ? showcaseBanners : [])
    .map((banner) => {
      const items = [...(banner.collectionImages || [])]
        .filter((tile) => tile?.url && String(tile.title || '').trim())
        .sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0))
        .map((tile, idx) => ({
          key: tile._id || `${banner._id || 'showcase'}-${idx}`,
          label: String(tile.title).trim(),
          to: buildCollectionTileLink(tile, banner),
          image: getMediaUrl(tile.url),
          alt: String(tile.title).trim(),
        }));

      return {
        id: banner._id,
        sectionLabel: banner.content?.title || 'Showcase',
        items,
      };
    })
    .filter((section) => section.items.length > 0);

  if (configuredSections.length === 0) {
    return null;
  }

  return (
    <>
      {configuredSections.map((section) => (
        <ShowcaseInteractiveBlock
          key={section.id}
          items={section.items}
          sectionLabel={section.sectionLabel}
        />
      ))}
    </>
  );
}

OurosDiamondCuts.propTypes = {
  showcaseBanners: PropTypes.arrayOf(PropTypes.object),
};
