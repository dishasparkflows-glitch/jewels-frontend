import { useState } from 'react';
import { Link } from 'react-router-dom';
import { HiOutlineChevronRight } from 'react-icons/hi';
import CollectionBannerLayout from '../../../shared/components/CollectionBannerLayout';

function SafeBannerImage({ src, alt, className = '', fallbackText = '' }) {
  const [broken, setBroken] = useState(false);
  if (!src || broken) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-[#eae8ff] via-[#f6f4ff] to-[#dcd8fa] p-6 text-center text-xs font-medium uppercase tracking-widest text-[#241b52]/75 ${className}`}
      >
        {fallbackText || alt || 'Signature Jewellery'}
      </div>
    );
  }
  return <img src={src} alt={alt} onError={() => setBroken(true)} className={className} />;
}

function resolveBannerLink(banner, fallback = '/shop') {
  if (banner?.link) return banner.link;
  const cat = banner?.display?.categoryId;
  const catKey = cat?.slug || cat?._id || '';
  return catKey ? `/shop?category=${encodeURIComponent(catKey)}` : fallback;
}

export default function BannerSections({ allBanners = [] }) {
  const offerBanners = allBanners.filter((b) =>
    ['offerbanner', 'websitebanner'].includes(b.display?.type)
  );
  const collectionBanners = allBanners.filter((b) => b.display?.type === 'collectionbanner');
  const categoryBanners = allBanners.filter((b) => b.display?.type === 'categorybanner');
  const experienceBanners = allBanners.filter((b) =>
    ['customizebanner', 'bookappointbanner'].includes(b.display?.type)
  );
  const mobileAppBanners = allBanners.filter((b) => b.display?.type === 'mobileappbanner');

  return (
    <div className="mx-auto max-w-[1440px] px-3 sm:px-6 lg:px-10 py-8 sm:py-12 space-y-12">
      {/* ─── 1. Offer & Website Promotional Banners ─── */}
      {offerBanners.length > 0 && (
        <section className="space-y-4">
          <div className="relative text-center">
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#6f57d2]">
              Exclusive Highlights
            </p>
            <h2 className="fb-brand-font text-xl sm:text-2xl font-medium text-[#241b52] mt-0.5">
              Special Offers &amp; Editions
            </h2>
            <Link
              to="/shop"
              className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-[#241b52] hover:text-[#6f57d2] transition sm:mt-0 sm:absolute sm:right-0 sm:bottom-0.5"
            >
              View All <HiOutlineChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div
            className={`grid gap-4 ${
              offerBanners.length === 1 ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'
            }`}
          >
            {offerBanners.map((banner) => (
              <Link
                key={banner._id}
                to={resolveBannerLink(banner)}
                className="group relative overflow-hidden rounded-2xl border border-[#eceaf6] bg-[#f7f6fd] shadow-2xs"
              >
                {banner.image?.url && (
                  <SafeBannerImage
                    src={banner.image.url}
                    alt={banner.content?.title || 'Offer Banner'}
                    className="h-52 sm:h-64 w-full object-cover group-hover:scale-[1.02] transition duration-500"
                  />
                )}
                {banner.content?.title && (
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1a133d]/80 via-[#1a133d]/35 to-transparent p-5 text-white">
                    <p className="text-sm sm:text-base font-semibold tracking-wide">
                      {banner.content.title}
                    </p>
                  </div>
                )}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ─── 2. Curated Collection Banners (Dynamic 5-Layout Renderer) ─── */}
      {collectionBanners.length > 0 && (
        <section className="space-y-6">
          <div className="text-center space-y-1">
            <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#6f57d2]">
              Curated For You
            </p>
            <h2 className="fb-brand-font text-2xl sm:text-3xl font-medium text-[#241b52]">
              Signature Collections
            </h2>
          </div>

          <div className="space-y-8">
            {collectionBanners.map((banner) => {
              const tiles = (banner.collectionImages || [])
                .filter((img) => img?.url)
                .map((tile, idx) => {
                  const cat = tile.categoryId || banner.display?.categoryId;
                  const catKey = cat?.slug || cat?._id || '';
                  return {
                    id: tile._id || idx,
                    url: tile.url,
                    categoryName: cat?.name || '',
                    link: catKey
                      ? `/shop?category=${encodeURIComponent(catKey)}`
                      : resolveBannerLink(banner),
                  };
                });

              if (tiles.length === 0 && banner.image?.url) {
                return (
                  <Link
                    key={banner._id}
                    to={resolveBannerLink(banner)}
                    className="block overflow-hidden rounded-2xl border border-[#eceaf6] bg-white p-3 shadow-2xs"
                  >
                    <SafeBannerImage
                      src={banner.image.url}
                      alt={banner.content?.title || 'Collection Banner'}
                      className="h-64 w-full rounded-xl object-cover hover:scale-[1.02] transition duration-500"
                    />
                  </Link>
                );
              }

              return (
                <CollectionBannerLayout
                  key={banner._id}
                  layout={banner.collectionLayout || 'bento_collage'}
                  layoutConfig={banner.collectionLayoutConfig || null}
                  tiles={tiles}
                  collectionTitle={banner.content?.title || ''}
                  idPrefix={banner._id}
                />
              );
            })}
          </div>
        </section>
      )}

      {/* ─── 3. Category Banners ─── */}
      {categoryBanners.length > 0 && (
        <section className="space-y-4">
          <div className="text-center">
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#6f57d2]">
              Browse By Style
            </p>
            <h2 className="fb-brand-font text-xl sm:text-2xl font-medium text-[#241b52] mt-0.5">
              Category Spotlights
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {categoryBanners.map((banner) => (
              <Link
                key={banner._id}
                to={resolveBannerLink(banner)}
                className="group relative overflow-hidden rounded-2xl border border-[#eceaf6] bg-[#f7f6fd]"
              >
                {banner.image?.url && (
                  <SafeBannerImage
                    src={banner.image.url}
                    alt={banner.content?.title || 'Category Banner'}
                    className="h-52 w-full object-cover group-hover:scale-105 transition duration-500"
                  />
                )}
                {banner.content?.title && (
                  <div className="bg-white px-4 py-3 flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#241b52]">
                      {banner.content.title}
                    </span>
                    <HiOutlineChevronRight className="h-4 w-4 text-[#6f57d2]" />
                  </div>
                )}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ─── 4. Bespoke Customize & Book Appointment Banners ─── */}
      {experienceBanners.length > 0 && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {experienceBanners.map((banner) => {
            const isAppointment = banner.display?.type === 'bookappointbanner';
            const fallbackLink = isAppointment ? '/stores' : '/custom-design';
            return (
              <Link
                key={banner._id}
                to={resolveBannerLink(banner, fallbackLink)}
                className="group relative overflow-hidden rounded-2xl border border-[#eceaf6] bg-[#eae8ff]/40"
              >
                {banner.image?.url && (
                  <SafeBannerImage
                    src={banner.image.url}
                    alt={banner.content?.title || (isAppointment ? 'Book Appointment' : 'Custom Jewellery')}
                    className="h-60 sm:h-72 w-full object-cover group-hover:scale-[1.02] transition duration-500"
                  />
                )}
                {banner.content?.title && (
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1a133d]/85 via-[#1a133d]/35 to-transparent p-5 text-white">
                    <p className="text-xs uppercase tracking-[0.2em] text-[#e5dfff]">
                      {isAppointment ? 'Personal Styling' : 'Bespoke Design'}
                    </p>
                    <h3 className="fb-brand-font text-lg font-medium mt-0.5">
                      {banner.content.title}
                    </h3>
                  </div>
                )}
              </Link>
            );
          })}
        </section>
      )}

      {/* ─── 5. Mobile App Banners ─── */}
      {mobileAppBanners.length > 0 &&
        mobileAppBanners.map((banner) => (
          <section
            key={banner._id}
            className="overflow-hidden rounded-2xl border border-[#dcd8fa] bg-[#eae8ff]/50"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
              {banner.image?.url && (
                <div className="lg:col-span-8">
                  <img
                    src={banner.image.url}
                    alt={banner.content?.title || 'Download Our App'}
                    className="h-56 sm:h-72 w-full object-cover"
                  />
                </div>
              )}
              <div className="lg:col-span-4 p-6 sm:p-8 space-y-3">
                <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#6f57d2]">
                  Shop On The Go
                </p>
                <h3 className="fb-brand-font text-xl font-medium text-[#241b52]">
                  {banner.content?.title || 'Experience Fine Jewellery on Mobile'}
                </h3>
                <div className="flex flex-wrap gap-2.5 pt-1">
                  {banner.appStoreUrl && (
                    <a
                      href={banner.appStoreUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-full bg-[#241b52] px-4 py-2 text-[11px] font-semibold text-white hover:bg-[#352a75] transition"
                    >
                      App Store
                    </a>
                  )}
                  {banner.googlePlayUrl && (
                    <a
                      href={banner.googlePlayUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-full border border-[#241b52] px-4 py-2 text-[11px] font-semibold text-[#241b52] hover:bg-[#241b52] hover:text-white transition"
                    >
                      Google Play
                    </a>
                  )}
                </div>
              </div>
            </div>
          </section>
        ))}
    </div>
  );
}
