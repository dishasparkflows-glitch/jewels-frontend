import { useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import { HiOutlineChevronRight } from 'react-icons/hi';
import CollectionBannerLayout from '../../../shared/components/CollectionBannerLayout';
import BannerMedia from '../../../shared/components/BannerMedia';
import { buildCollectionTileCtaLabel, buildCollectionTileLink } from '../../../shared/utils/bannerLinks';
import { getMediaUrl } from '../../frontend-a/utils/imageUrl';
import RevealSection from './RevealSection';

function SafeBannerImage({ src, alt, className = '' }) {
  return <BannerMedia src={getMediaUrl(src)} alt={alt} className={className} hideOnError />;
}

function resolveBannerLink(banner, fallback = '/shop') {
  const cat = banner?.display?.categoryId;
  const catKey = cat?.slug || cat?._id || '';
  return catKey ? `/shop?category=${encodeURIComponent(catKey)}` : fallback;
}

export default function BannerSections({ allBanners = [], storeSettings = null }) {
  const activeTiltCardRef = useRef(null);

  const resetTiltCard = useCallback((el) => {
    if (!el) return;
    el.style.transform = '';
    el.style.removeProperty('--fb-mx');
    el.style.removeProperty('--fb-my');
  }, []);

  const handleStagePointerMove = useCallback(
    (e) => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      const card = e.target?.closest?.('a');
      if (!card || !e.currentTarget.contains(card)) return;

      if (activeTiltCardRef.current && activeTiltCardRef.current !== card) {
        resetTiltCard(activeTiltCardRef.current);
      }
      activeTiltCardRef.current = card;

      const rect = card.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const relX = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
      const relY = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
      const rotateY = (relX - 0.5) * 7;
      const rotateX = (0.5 - relY) * 7;

      card.style.setProperty('--fb-mx', `${(relX * 100).toFixed(1)}%`);
      card.style.setProperty('--fb-my', `${(relY * 100).toFixed(1)}%`);
      card.style.transform = `perspective(900px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-6px) scale(1.015)`;
    },
    [resetTiltCard]
  );

  const handleStagePointerOut = useCallback(
    (e) => {
      const card = e.target?.closest?.('a');
      if (!card) return;
      if (card.contains(e.relatedTarget)) return;
      resetTiltCard(card);
      if (activeTiltCardRef.current === card) {
        activeTiltCardRef.current = null;
      }
    },
    [resetTiltCard]
  );

  const offerBanners = allBanners.filter((b) =>
    ['offerbanner', 'websitebanner'].includes(b.type)
  );
  const allCollectionBanners = allBanners.filter((b) => b.type === 'collectionbanner');
  const coverflowCollectionBanner =
    allCollectionBanners.length > 1
      ? allCollectionBanners.find(
          (b) =>
            !['signature_spotlight', 'twin_split_hero', 'coverflow_carousel'].includes(
              b.collectionLayout
            ) && Number(b.display?.order) === 2
        ) ||
        allCollectionBanners.find(
          (b) =>
            !['signature_spotlight', 'twin_split_hero', 'coverflow_carousel'].includes(
              b.collectionLayout
            )
        ) ||
        null
      : null;
  const collectionBanners = coverflowCollectionBanner
    ? allCollectionBanners.filter((b) => b._id !== coverflowCollectionBanner._id)
    : allCollectionBanners;
  const mobileAppBanners = allBanners.filter((b) => b.type === 'mobileappbanner');

  if (
    offerBanners.length === 0 &&
    collectionBanners.length === 0 &&
    mobileAppBanners.length === 0
  ) {
    return null;
  }

  return (
    <div className="mx-auto max-w-[1440px] px-3 sm:px-6 lg:px-10 py-8 sm:py-12 space-y-12">
      {/* ─── 1. Offer & Website Promotional Banners ─── */}
      {offerBanners.length > 0 && (
        <RevealSection>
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
              className="group mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-[#241b52] hover:text-[#6f57d2] transition sm:mt-0 sm:absolute sm:right-0 sm:bottom-0.5"
            >
              <span>View All</span>
              <HiOutlineChevronRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
          </div>

          <div
            className={`grid gap-4 ${
              offerBanners.length === 1 ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'
            }`}
          >
            {offerBanners.map((banner, idx) => (
              <div
                key={banner._id}
                style={{ '--fb-stagger-delay': `${idx * 90}ms` }}
                className="fb-stagger-child"
              >
                <Link
                  to={resolveBannerLink(banner)}
                  className="fb-shine-card group relative block overflow-hidden rounded-2xl border border-[#eceaf6] bg-[#f7f6fd] shadow-2xs hover:-translate-y-1 hover:shadow-lg transition-all duration-500"
                >
                  {banner.image?.url && (
                    <SafeBannerImage
                      src={banner.image.url}
                      alt={banner.content?.title || 'Offer Banner'}
                      className="h-52 sm:h-64 w-full object-cover group-hover:scale-[1.04] transition duration-700"
                    />
                  )}
                  {banner.content?.title && (
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1a133d]/80 via-[#1a133d]/35 to-transparent p-5 text-white">
                      <p className="text-sm sm:text-base font-semibold tracking-wide transition-transform duration-300 group-hover:translate-x-1">
                        {banner.content.title}
                      </p>
                    </div>
                  )}
                </Link>
              </div>
            ))}
          </div>
        </section>
        </RevealSection>
      )}

      {/* ─── 2. Curated Collection Banners (Dynamic 5-Layout Renderer) ─── */}
      {collectionBanners.length > 0 && (
        <RevealSection>
        <section className="space-y-6">
          <div className="text-center space-y-1">
            <h2 className="fb-brand-font text-2xl sm:text-3xl font-medium text-[#241b52]">
              Signature Collections
            </h2>
          </div>

          <div
            className="fb-collection-stage space-y-8"
            onPointerMove={handleStagePointerMove}
            onPointerOut={handleStagePointerOut}
          >
            {collectionBanners.map((banner) => {
              const tiles = (banner.collectionImages || [])
                .filter((img) => img?.url)
                .map((tile, idx) => {
                  const cat = tile.categoryId || banner.display?.categoryId;
                  return {
                    id: tile._id || idx,
                    url: tile.url,
                    categoryName: tile.title || cat?.name || '',
                    ctaLabel: buildCollectionTileCtaLabel(tile, banner),
                    link: buildCollectionTileLink(tile, banner),
                  };
                });

              if (tiles.length === 0 && banner.image?.url) {
                return (
                  <Link
                    key={banner._id}
                    to={resolveBannerLink(banner)}
                    className="fb-shine-card block overflow-hidden rounded-2xl border border-[#eceaf6] bg-white p-3 shadow-2xs hover:shadow-lg transition-all duration-500"
                  >
                    <SafeBannerImage
                      src={banner.image.url}
                      alt={banner.content?.title || 'Collection Banner'}
                      className="h-64 w-full rounded-xl object-cover hover:scale-[1.03] transition duration-700"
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
        </RevealSection>
      )}

      {/* ─── 3. Mobile App Banners ─── */}
      {mobileAppBanners.length > 0 &&
        mobileAppBanners.map((banner) => {
          const desktopUrl = banner.image?.url;
          const mobileUrl = banner.mobileImage?.url || desktopUrl;
          if (!desktopUrl && !mobileUrl) return null;

          const alt = banner.content?.title || 'Download Our App';
          const appUrl =
            storeSettings?.businessDetails?.playStoreUrl ||
            storeSettings?.businessDetails?.appStoreUrl ||
            '';
          const mediaContent = (
            <>
              {desktopUrl && (
                <SafeBannerImage
                  src={desktopUrl}
                  alt={alt}
                  className="hidden md:block w-full h-auto max-h-[440px] object-cover select-none transition-transform duration-700 group-hover:scale-[1.02]"
                />
              )}
              {mobileUrl && (
                <SafeBannerImage
                  src={mobileUrl}
                  alt={alt}
                  className="block md:hidden w-full h-auto object-cover select-none transition-transform duration-700 group-hover:scale-[1.02]"
                />
              )}
            </>
          );

          return (
            <RevealSection key={banner._id}>
            <section
              className="fb-shine-card group overflow-hidden rounded-2xl border border-[#eceaf6] bg-[#faf9ff] shadow-2xs hover:-translate-y-1 hover:shadow-[0_20px_44px_-20px_rgba(36,27,82,0.22)] transition-all duration-500"
            >
              {appUrl ? (
                <a
                  href={appUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block"
                  aria-label={alt}
                >
                  {mediaContent}
                </a>
              ) : (
                mediaContent
              )}
            </section>
            </RevealSection>
          );
        })}
    </div>
  );
}
