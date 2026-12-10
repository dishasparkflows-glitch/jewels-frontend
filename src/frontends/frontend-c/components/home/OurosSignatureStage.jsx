import PropTypes from 'prop-types';
import CollectionBannerLayout from '../../../../shared/components/CollectionBannerLayout';
import { buildCollectionTileCtaLabel, buildCollectionTileLink } from '../../../../shared/utils/bannerLinks';

export default function OurosSignatureStage({ collectionBanners = [] }) {
  const configuredBanners = (Array.isArray(collectionBanners) ? collectionBanners : [])
    .map((banner) => {
      const tiles = (banner.collectionImages || [])
        .filter((tile) => tile?.url)
        .map((tile, idx) => {
          const cat = tile.categoryId || banner.display?.categoryId;
          return {
            id: tile._id || idx,
            url: tile.url,
            categoryName: tile.title || cat?.name || '',
            ctaLabel: buildCollectionTileCtaLabel(tile, banner),
            link: buildCollectionTileLink(tile, banner),
            order: tile.order ?? idx + 1,
          };
        });

      return {
        id: banner._id,
        title: banner.content?.title || '',
        layout: banner.collectionLayout || 'signature_spotlight',
        layoutConfig: banner.collectionLayoutConfig || null,
        tiles,
      };
    })
    .filter((b) => b.tiles.length > 0);

  if (configuredBanners.length === 0) {
    return null;
  }

  return (
    <section className="w-full bg-white pt-[20px] pb-[45px] lg:pb-[60px] overflow-hidden">
      <div className="w-full max-w-[1780px] mx-auto px-3 sm:px-5 lg:px-6 space-y-12">
        {configuredBanners.map((banner) => (
          <CollectionBannerLayout
            key={banner.id}
            layout={banner.layout}
            layoutConfig={banner.layoutConfig}
            tiles={banner.tiles}
            collectionTitle={banner.title}
            idPrefix={String(banner.id)}
          />
        ))}
      </div>
    </section>
  );
}

OurosSignatureStage.propTypes = {
  collectionBanners: PropTypes.array,
};
