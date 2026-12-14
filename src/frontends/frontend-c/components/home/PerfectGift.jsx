import { Link } from 'react-router-dom';
import BannerMedia from '../../../../shared/components/BannerMedia';
import { buildCollectionTileLink } from '../../../../shared/utils/bannerLinks';
import { getMediaUrl } from '../../../frontend-a/utils/imageUrl';

export default function PerfectGift({ banner = null }) {
  if (!banner?.image?.url) {
    return null;
  }

  const desktopUrl = getMediaUrl(banner.image.url);
  const mobileUrl = getMediaUrl(banner.mobileImage?.url || banner.image.url);
  const targetUrl = buildCollectionTileLink(null, banner);
  const title = banner.content?.title || '';
  const description = banner.content?.description || '';

  return (
    <section className="w-full bg-white overflow-x-clip">
      {(title || description) && (
        <div className="text-center px-4 sm:px-6 mb-5 sm:mb-[30px] lg:mb-[40px]">
          {title && (
            <h2 className="fc-tenor text-[24px] sm:text-[30px] lg:text-[32px] font-normal uppercase tracking-[2px] leading-tight text-[#0a0a0a] mb-2">
              {title}
            </h2>
          )}
          {description && (
            <p className="max-w-2xl mx-auto text-[13px] sm:text-[16px] lg:text-[18px] text-[#0a0a0a]/80 tracking-[0.5px] sm:tracking-[1px] leading-relaxed">
              {description}
            </p>
          )}
        </div>
      )}

      <Link
        to={targetUrl}
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        className="block relative w-full max-w-[1920px] mx-auto bg-[#fcf9f6] overflow-hidden"
      >
        <BannerMedia
          src={desktopUrl}
          mobileSrc={mobileUrl}
          alt={title || 'Storefront Banner'}
          className="w-full h-auto object-cover"
        />
      </Link>
    </section>
  );
}
