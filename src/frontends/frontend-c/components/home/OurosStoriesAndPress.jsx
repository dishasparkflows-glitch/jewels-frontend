import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { HiCheckCircle, HiStar } from 'react-icons/hi';
import { getProductDetailPath, getReviewImageUrl } from '../../../../shared/utils/media';

function normalizeExternalUrl(rawUrl) {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return '';
  if (/^(https?:\/\/|\/)/i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

const PRESS_LOGOS = [
  {
    name: 'Forbes',
    logo: 'https://www.ourosjewels.com/cdn/shop/files/Forbes_240x.png?v=1791203126',
    href: 'https://forbes.com.mx/patrocinado-cinco-marcas-de-joyeria-con-diamantes-y-piezas-accesibles-para-2026/',
  },
  {
    name: 'New York Post',
    logo: 'https://www.ourosjewels.com/cdn/shop/files/New_York_Post_240x.png?v=1791203187',
    href: 'https://nypost.com/contributor-content/cant-afford-a-10k-ring-these-affordable-engagement-ring-brands-look-just-as-good/',
  },
  {
    name: 'ELLE',
    logo: 'https://www.ourosjewels.com/cdn/shop/files/ELLE_240x.png?v=1791203294',
    href: 'https://www.ellecanada.com/vip/elle-extra/ouros-jewels-just-earned-a-place-in-every-fashion-insiders-jewellery-box',
  },
  {
    name: 'Marie Claire',
    logo: 'https://www.ourosjewels.com/cdn/shop/files/Marie_Claire_240x.png?v=1791203338',
    href: 'https://www.marieclaire.co.uk/fashion/shopping/mc-fashion-team-payday-picks',
  },
  {
    name: 'Who What Wear',
    logo: 'https://www.ourosjewels.com/cdn/shop/files/Who_What_Wear_240x.png?v=1791203375',
    href: 'https://www.whowhatwear.com/easy-winter-outfits-uk',
  },
  {
    name: 'Wonderwall',
    logo: 'https://www.ourosjewels.com/cdn/shop/files/Wonderwall_240x.png?v=1791203404',
    href: 'https://www.wonderwall.com/news/jewelry-that-went-viral-pieces-that-defined-award-season-fashion-911350.article',
  },
  {
    name: 'Hollywood Life',
    logo: 'https://www.ourosjewels.com/cdn/shop/files/Hollywood_Life_240x.png?v=1791203429',
    href: 'https://hollywoodlife.com/2025/11/05/red-carpet-look-with-ouros-jewels/',
  },
  {
    name: 'The Independent',
    logo: 'https://www.ourosjewels.com/cdn/shop/files/The_Independent_240x.png?v=1791203488',
    href: 'https://www.independent.co.uk/extras/indybest/fashion-beauty/womens-accessories/how-affordable-jewellery-brands-changed-everyday-diamond-style-b2980635.html',
  },
  {
    name: 'Los Angeles Times',
    logo: 'https://www.ourosjewels.com/cdn/shop/files/Cos_Angeles_Cimes_240x.png?v=1791203557',
    href: 'https://www.latimes.com/b2b/consumer-goods-retail/story/2026-05-07/gold-prices-vs-platinum-value-comparison',
  },
  {
    name: 'Bustle',
    logo: 'https://www.ourosjewels.com/cdn/shop/files/Bustle_240x.png?v=1791203584',
    href: 'https://www.bustle.com/shopping/5-jewelry-pieces-from-ouros-jewels-to-manifest-main-character-energy',
  },
  {
    name: 'Flaunt',
    logo: 'https://www.ourosjewels.com/cdn/shop/files/Flaunt_240x.png?v=1791203612',
    href: 'https://www.flaunt.com/post/three-jewelry-brands-redefining-accessible-luxury',
  },
  {
    name: 'Life & Style',
    logo: 'https://www.ourosjewels.com/cdn/shop/files/Life_Style_240x.png?v=1791203640',
    href: 'https://www.lifeandstylemag.com/contributors/minimalist-jewelry-celebrity-trend/',
  },
  {
    name: 'The Standard',
    logo: 'https://www.ourosjewels.com/cdn/shop/files/The_Standard_240x.png?v=1791203687',
    href: 'https://www.standard.co.uk/lifestyle/timeless-jewellery-staples-b1279910.html',
  },
  {
    name: 'TheStreet',
    logo: 'https://www.ourosjewels.com/cdn/shop/files/The_Street_240x.png?v=1791203709',
    href: 'https://www.thestreet.com/crypto/newsroom/changing-economics-of-diamond-jewelry',
  },
  {
    name: 'Gigwise',
    logo: 'https://www.ourosjewels.com/cdn/shop/files/Gigwise_240x.png?v=1791203748',
    href: 'https://www.gigwise.com/ouros-jewels-redefining-fine-jewelry-with-lab-grown-diamonds/',
  },
  {
    name: 'Radar',
    logo: 'https://www.ourosjewels.com/cdn/shop/files/Radar_240x.png?v=1791203770',
    href: 'https://radaronline.com/p/everyones-switching-to-lab-grown-diamonds/',
  },
  {
    name: 'USA Today',
    logo: 'https://www.ourosjewels.com/cdn/shop/files/USA_Today_240x.png?v=1791203802',
    href: 'https://www.usatoday.com/press-release/story/24088/online-jewelry-retailers-respond-to-rising-made-to-order-demand/',
  },
  {
    name: "Woman's World",
    logo: 'https://www.ourosjewels.com/cdn/shop/files/Womans_World_240x.png?v=1791203830',
    href: 'https://www.womansworld.com/contributors/jewelry-trends-women-over-40',
  },
  {
    name: 'Morningstar',
    logo: 'https://www.ourosjewels.com/cdn/shop/files/Morningstar_240x.png?v=1791203884',
    href: 'https://www.morningstar.com/news/accesswire/1166867msn/us-based-lab-grown-diamond-retailer-ouros-jewels-expands-to-the-uae',
  },
  {
    name: 'Khaleej Times',
    logo: 'https://www.ourosjewels.com/cdn/shop/files/Khaleej_Cimes_240x.png?v=1791203913',
    href: 'https://www.khaleejtimes.com/kt-network/jewellery-brands-signal-expansion-across-the-uae-and-gcc-markets',
  },
  {
    name: 'Reuters',
    logo: 'https://www.ourosjewels.com/cdn/shop/files/Reuters_240x.png?v=1791203945',
    href: 'https://www.reuters.com/press-releases/pricing-discipline-online-sales-jewelry-retailers-economic-strain-2026-01-03/',
  },
  {
    name: 'Gulf News',
    logo: 'https://www.ourosjewels.com/cdn/shop/files/Wonderwall-1_240x.png?v=1791203972',
    href: 'https://gulfnews.com/friday/us-based-lab-grown-diamond-retailer-ouros-jewels-expands-to-the-uae-1.500460922',
  },
  {
    name: 'Business Insider',
    logo: 'https://www.ourosjewels.com/cdn/shop/files/Business_Insider_240x.png?v=1791204005',
    href: 'https://markets.businessinsider.com/news/stocks/ouros-jewels-leads-global-labgrown-diamond-revolution-with-sustainable-jewelry-and-strategic-expansion-1034763905',
  },
  {
    name: 'The Jerusalem Post',
    logo: 'https://www.ourosjewels.com/cdn/shop/files/The_Jerusalem_Post_240x.png?v=1791204048',
    href: 'https://www.jpost.com/consumerism/article-879506',
  },
];

const GOOGLE_ICON =
  'https://cdn.shopify.com/s/files/1/0527/7669/8040/files/logos_google.png?v=1790921703';
const TRUSTPILOT_ICON =
  'https://cdn.shopify.com/s/files/1/0527/7669/8040/files/trustpilot-seeklogo_1.png?v=1790921718';
const GOOGLE_WORDMARK =
  'https://cdn.shopify.com/s/files/1/0527/7669/8040/files/Google_2015_logo.svg_1.png?v=1779279334';
const TRUSTPILOT_WORDMARK =
  'https://cdn.shopify.com/s/files/1/0527/7669/8040/files/Trustpilot_Logo__2022_.svg_1.png?v=1779279335';

const OUROS_REVIEWS = [
  {
    platform: 'Google',
    initials: 'C.',
    name: 'C. Lor',
    quote:
      "Bought this as a surprise for my mom! Can't wait to give it to her! It's very pretty, sparkly, and exactly what I asked for. Just a lovely company and great customer service.",
  },
  {
    platform: 'Trustpilot',
    initials: 'KE',
    name: 'Kelly V',
    quote:
      'Obsessed with ouros jewels! Been buying my jewelry with them for years and been nothing but excellent customer service and amazing prices and quality diamonds.',
  },
  {
    platform: 'Google',
    initials: 'ME',
    name: 'Merry Gibson',
    quote:
      'I have ordered two rings from Ouros Jewels (see below) and both are absolutely stunning! I was pleased by the excellent customer service as well as the beautiful end product. Vijay was a delight to work with and I will definitely do business with him again.',
  },
  {
    platform: 'Trustpilot',
    initials: 'CH',
    name: 'chris crawford',
    quote:
      'Customer service is top notch, very attentive, all documentation is in order, igl certs are real. Price is good for custom build. I’m extremely happy with quality',
  },
  {
    platform: 'Google',
    initials: 'KI',
    name: 'Kimberly Arcoleo',
    quote:
      "Vijay and his team did an outstanding job on my new emerald and diamond ring!!! Great communication during the design process and he even remade my ring because he wasn't happy with the quality of the first one. I will definitely purchase more items from his store!!",
  },
  {
    platform: 'Trustpilot',
    initials: 'DE',
    name: 'Denise Cwik',
    quote:
      'Simply beautiful piece, constructed in a timely manner with constant notes keeping me informed on the entire process. Very comforting to receive such personal care and attention.',
  },
  {
    platform: 'Google',
    initials: 'ZA',
    name: 'Zamarade Y',
    quote:
      'I ordered a custom ring from Ouros. It was beautifully done. Looks gorgeous. Very pleased with Vijay and team. This is my 2nd item from them and both times the process was easy. I will be going back for other pieces to Ouros.',
  },
  {
    platform: 'Trustpilot',
    initials: 'KI',
    name: 'Kim Vaughan',
    quote:
      'Customer service from beginning to end was fantastic. The product is better than expected. In fact I put the earrings in my ears and have not taken them out.',
  },
];

const HAPPY_CLIENT_IMAGES = [
  'https://www.ourosjewels.com/cdn/shop/files/50.jpg?v=1791010545&width=600',
  'https://www.ourosjewels.com/cdn/shop/files/49.jpg?v=1791010481&width=600',
  'https://www.ourosjewels.com/cdn/shop/files/48.jpg?v=1791010461&width=600',
  'https://www.ourosjewels.com/cdn/shop/files/47.jpg?v=1791010440&width=600',
  'https://www.ourosjewels.com/cdn/shop/files/46.jpg?v=1791010416&width=600',
  'https://www.ourosjewels.com/cdn/shop/files/45.jpg?v=1791010393&width=600',
  'https://www.ourosjewels.com/cdn/shop/files/44.jpg?v=1791010376&width=600',
  'https://www.ourosjewels.com/cdn/shop/files/43.jpg?v=1791010359&width=600',
  'https://www.ourosjewels.com/cdn/shop/files/42.jpg?v=1791010345&width=600',
  'https://www.ourosjewels.com/cdn/shop/files/41.jpg?v=1791010329&width=600',
  'https://www.ourosjewels.com/cdn/shop/files/40.jpg?v=1791010273&width=600',
  'https://www.ourosjewels.com/cdn/shop/files/39.jpg?v=1791010257&width=600',
  'https://www.ourosjewels.com/cdn/shop/files/38.jpg?v=1791010235&width=600',
  'https://www.ourosjewels.com/cdn/shop/files/37.jpg?v=1791010195&width=600',
  'https://www.ourosjewels.com/cdn/shop/files/36.jpg?v=1791010179&width=600',
  'https://www.ourosjewels.com/cdn/shop/files/35.jpg?v=1791010161&width=600',
  'https://www.ourosjewels.com/cdn/shop/files/34.jpg?v=1791010146&width=600',
  'https://www.ourosjewels.com/cdn/shop/files/33.jpg?v=1791010131&width=600',
  'https://www.ourosjewels.com/cdn/shop/files/32.jpg?v=1791010116&width=600',
  'https://www.ourosjewels.com/cdn/shop/files/31.jpg?v=1791010095&width=600',
  'https://www.ourosjewels.com/cdn/shop/files/30.jpg?v=1791010074&width=600',
  'https://www.ourosjewels.com/cdn/shop/files/29.jpg?v=1791010060&width=600',
  'https://www.ourosjewels.com/cdn/shop/files/28.jpg?v=1791010046&width=600',
  'https://www.ourosjewels.com/cdn/shop/files/27.jpg?v=1791010029&width=600',
  'https://www.ourosjewels.com/cdn/shop/files/26.jpg?v=1791010016&width=600',
];

function getReviewerInitials(name = '') {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'VC';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[parts.length - 1][0] || ''}`.toUpperCase();
}

export default function OurosStoriesAndPress({
  storeSettings = {},
  featuredIn = [],
  happyClients = [],
  reviews = [],
  reviewsTotal = 0,
}) {
  const [writeOpen, setWriteOpen] = useState(false);
  const [brokenReviewImages, setBrokenReviewImages] = useState({});
  const writeDropdownRef = useRef(null);
  const reviewTrackRef = useRef(null);
  const galleryTrackRef = useRef(null);

  const showFeaturedIn = storeSettings?.featuredIn?.showOnStorefront !== false;
  const showHappyClients = storeSettings?.happyClients?.showOnStorefront !== false;

  const marqueeLogos = useMemo(() => {
    const dbLogos = (Array.isArray(featuredIn) ? featuredIn : [])
      .filter((item) => item && item.logo?.url && item.status !== 'inactive')
      .map((item, idx) => ({
        id: item._id || `fi-${idx}`,
        name: item.name || `Featured ${idx + 1}`,
        logo: item.logo.url,
        href: normalizeExternalUrl(item.linkUrl),
      }));

    const source = dbLogos.length > 0 ? dbLogos : PRESS_LOGOS;
    if (source.length === 0) return [];

    // Ensure a single half of the marquee is wide enough for large viewports
    const baseTrack = [...source];
    while (baseTrack.length < 12) {
      baseTrack.push(...source);
    }
    return [...baseTrack, ...baseTrack];
  }, [featuredIn]);

  const rawGoogleReviewUrl = storeSettings?.businessDetails?.googleReviewUrl;
  const rawTrustpilotReviewUrl = storeSettings?.businessDetails?.trustpilotReviewUrl;

  const googleReviewUrl = normalizeExternalUrl(rawGoogleReviewUrl);
  const trustpilotReviewUrl = normalizeExternalUrl(rawTrustpilotReviewUrl);
  const readReviewsUrl = trustpilotReviewUrl || googleReviewUrl;
  const hasReviewPlatformLinks = Boolean(googleReviewUrl || trustpilotReviewUrl);
  const trustedClientsCount = String(storeSettings?.socialProof?.trustedClientsCount || '').trim();

  useEffect(() => {
    if (!writeOpen) return undefined;
    const handleOutsideClick = (event) => {
      if (writeDropdownRef.current && !writeDropdownRef.current.contains(event.target)) {
        setWriteOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setWriteOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('touchstart', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('touchstart', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [writeOpen]);

  const dbReviewItems = useMemo(() => {
    return (Array.isArray(reviews) ? reviews : [])
      .filter(
        (rev) =>
          rev &&
          rev.status !== 'rejected' &&
          rev.status !== 'pending' &&
          (rev.review?.comment || rev.review?.title)
      )
      .map((rev, idx) => {
        const name = String(rev.customer?.name || '').trim() || 'Verified Client';
        const rating = Math.min(5, Math.max(1, Math.round(Number(rev.review?.rating) || 5)));
        const dateRaw = rev.review?.reviewDate || rev.meta?.createdAt || '';
        const dateObj = dateRaw ? new Date(dateRaw) : null;
        const dateLabel =
          dateObj && !Number.isNaN(dateObj.getTime())
            ? dateObj.toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })
            : '';
        const productTitle = String(rev.productId?.basicInfo?.title || '').trim();
        const productPath = rev.productId ? getProductDetailPath(rev.productId) : '';
        return {
          id: rev._id || `db-rev-${idx}`,
          isDb: true,
          initials: getReviewerInitials(name),
          name,
          rating,
          title: String(rev.review?.title || '').trim(),
          quote: String(rev.review?.comment || '').trim(),
          dateLabel,
          imageUrl: getReviewImageUrl(rev),
          productTitle,
          productPath,
        };
      });
  }, [reviews]);

  const hasDbReviews = dbReviewItems.length > 0;
  const displayedReviews = useMemo(
    () => (hasDbReviews ? dbReviewItems : OUROS_REVIEWS),
    [hasDbReviews, dbReviewItems]
  );

  const summaryRating = useMemo(() => {
    if (!hasDbReviews) return '5.0';
    const sum = dbReviewItems.reduce((acc, r) => acc + r.rating, 0);
    return (sum / dbReviewItems.length).toFixed(1);
  }, [hasDbReviews, dbReviewItems]);

  const summaryStarCount = Math.min(5, Math.max(1, Math.round(Number(summaryRating) || 5)));

  const summaryCountLabel = useMemo(() => {
    if (!hasDbReviews) return '2500+ Reviews';
    const count = Math.max(Number(reviewsTotal) || 0, dbReviewItems.length);
    return `${count} ${count === 1 ? 'Review' : 'Reviews'}`;
  }, [hasDbReviews, reviewsTotal, dbReviewItems.length]);

  const clientGalleryItems = useMemo(() => {
    const uploaded = (Array.isArray(happyClients) ? happyClients : [])
      .filter((item) => item && item.image?.url && item.status !== 'inactive')
      .map((item, idx) => ({
        id: item._id || `hc-${idx}`,
        imageUrl: item.image.url,
        alt: item.caption || item.clientName || `Happy Client ${idx + 1}`,
        linkUrl: String(item.linkUrl || '').trim(),
      }));

    if (uploaded.length > 0) return uploaded;

    return HAPPY_CLIENT_IMAGES.map((url, idx) => ({
      id: `default-hc-${idx}`,
      imageUrl: url,
      alt: `Happy Ouros Client ${idx + 1}`,
      linkUrl: '',
    }));
  }, [happyClients]);

  const scrollReviews = (dir) => {
    const el = reviewTrackRef.current;
    if (!el) return;
    const firstCard = el.firstElementChild;
    const step = firstCard ? firstCard.getBoundingClientRect().width : el.clientWidth;
    el.scrollBy({ left: dir * step, behavior: 'smooth' });
  };

  const scrollGallery = (dir) => {
    const el = galleryTrackRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(220, el.clientWidth * 0.8), behavior: 'smooth' });
  };

  return (
    <div>
      {/* 1. Press / Company Logos Marquee */}
      {showFeaturedIn && marqueeLogos.length > 0 && (
        <section className="bg-white py-5 min-h-[100px] lg:min-h-[160px] flex items-center overflow-hidden">
          <div className="w-full overflow-hidden">
            <div className="fc-logo-marquee items-center">
              {marqueeLogos.map((item, idx) => {
                const imgContent = (
                  <img
                    src={item.logo}
                    alt={`${item.name} logo`}
                    loading="eager"
                    className="w-[95px] sm:w-[130px] h-auto max-h-[68px] object-contain lg:grayscale hover:grayscale-0 transition-all duration-300"
                  />
                );
                const sharedClass =
                  'flex items-center justify-center shrink-0 w-[160px] sm:w-[190px] px-4 py-2';

                if (item.href) {
                  const isInternal = item.href.startsWith('/') && !item.href.startsWith('//');
                  return isInternal ? (
                    <Link
                      key={`${item.id || item.name}-${idx}`}
                      to={item.href}
                      title={item.name}
                      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                      className={sharedClass}
                    >
                      {imgContent}
                    </Link>
                  ) : (
                    <a
                      key={`${item.id || item.name}-${idx}`}
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={item.name}
                      className={sharedClass}
                    >
                      {imgContent}
                    </a>
                  );
                }

                return (
                  <div
                    key={`${item.id || item.name}-${idx}`}
                    title={item.name}
                    className={sharedClass}
                  >
                    {imgContent}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* 2. "Stories Of Brilliance" Split Review Slider */}
      <section className="py-[50px] mt-[30px] bg-[#DADAF8]/20 overflow-hidden">
        <div className="w-full px-3 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="text-center mb-[30px]">
            <h2 className="fc-tenor text-[22px] sm:text-[24px] font-normal uppercase text-[#0A0A0A]">
              Stories Of Brilliance
            </h2>
            {trustedClientsCount && (
              <p className="mt-2.5 text-[14px] text-[#6D6D6D] font-normal">
                Trusted Worldwide by{' '}
                <strong className="text-black font-semibold">{trustedClientsCount}</strong> Happy Clients
              </p>
            )}
          </div>

          {/* Split Grid */}
          <div
            className={`grid grid-cols-1 ${
              hasReviewPlatformLinks ? 'lg:grid-cols-[350px_1fr] gap-[25px] lg:gap-[35px]' : ''
            } items-stretch`}
          >
            {/* Left Rating Summary Box (shown only when Google or Trustpilot link is configured in Settings) */}
            {hasReviewPlatformLinks && (
              <div className="bg-white p-5 sm:p-[25px] flex flex-col justify-center items-center text-center">
                <div className="flex items-center justify-center gap-5 sm:gap-[23px]">
                  {googleReviewUrl && (
                    <img
                      src={GOOGLE_ICON}
                      alt="Google"
                      className="h-[28px] sm:h-[30px] w-auto object-contain"
                    />
                  )}
                  {trustpilotReviewUrl && (
                    <img
                      src={TRUSTPILOT_ICON}
                      alt="Trustpilot"
                      className="h-[28px] sm:h-[30px] w-auto object-contain"
                    />
                  )}
                </div>

                <div className="mt-4 sm:mt-5 flex items-center justify-center gap-1.5 flex-wrap">
                  <span className="text-[22px] sm:text-[24px] font-normal text-[#1C1A17]">{summaryRating}</span>
                  <div className="flex items-center">
                    {[...Array(5)].map((_, i) => (
                      <HiStar
                        key={i}
                        className={`w-5 h-5 ${i < summaryStarCount ? 'text-[#f5b301]' : 'text-[#E5E5E5]'}`}
                      />
                    ))}
                  </div>
                  <span className="text-[12px] text-[#7D7568] ml-1">{summaryCountLabel}</span>
                </div>

                <div className="mt-5 flex flex-col gap-[7px] w-full max-w-[230px] items-center">
                  <div className="relative w-full" ref={writeDropdownRef}>
                    <button
                      type="button"
                      aria-expanded={writeOpen}
                      onClick={() => setWriteOpen((prev) => !prev)}
                      className="w-full py-[10px] px-[24px] text-[12px] font-normal tracking-[0.5px] bg-[#2C2C54] text-white border border-[#2C2C54] hover:bg-white hover:text-[#2C2C54] transition-all cursor-pointer"
                    >
                      Write A Review
                    </button>

                    {writeOpen && (
                      <div className="absolute top-[calc(100%+7px)] left-1/2 -translate-x-1/2 w-[160px] bg-white p-2 rounded-[5px] shadow-[0_12px_24px_rgba(0,0,0,0.2)] flex flex-col gap-2 z-20">
                        {googleReviewUrl && (
                          <a
                            href={googleReviewUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => setWriteOpen(false)}
                            className="flex items-center justify-center py-1.5 px-2.5 hover:bg-[#2c2c54] rounded transition"
                          >
                            <img
                              src={GOOGLE_WORDMARK}
                              alt="Google"
                              className="max-h-5 w-auto"
                            />
                          </a>
                        )}
                        {trustpilotReviewUrl && (
                          <a
                            href={trustpilotReviewUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => setWriteOpen(false)}
                            className="flex items-center justify-center py-1.5 px-2.5 hover:bg-[#2c2c54] rounded transition"
                          >
                            <img
                              src={TRUSTPILOT_WORDMARK}
                              alt="Trustpilot"
                              className="max-h-5 w-auto"
                            />
                          </a>
                        )}
                      </div>
                    )}
                  </div>

                  {readReviewsUrl && (
                    <a
                      href={readReviewsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full max-w-[230px] py-[10px] px-[24px] text-[12px] font-normal tracking-[0.5px] bg-white text-[#2C2C54] border border-[#2C2C54] hover:bg-[#2C2C54] hover:text-white transition-all text-center"
                    >
                      Read Our Reviews
                    </a>
                  )}
                </div>
              </div>
            )}

            {/* Right Review Cards Slider */}
            <div className="relative min-w-0">
              <button
                type="button"
                onClick={() => scrollReviews(-1)}
                aria-label="Previous review"
                className="hidden lg:flex absolute -left-3 top-1/2 -translate-y-1/2 z-10 h-8 w-8 items-center justify-center rounded-full bg-white shadow-md text-[#2c2c54] hover:bg-[#2c2c54] hover:text-white transition cursor-pointer"
              >
                <svg width="11" height="17" viewBox="0 0 11 17" fill="none">
                  <path
                    d="M9 1.5L2 8.5L9 15.5"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>

              <div
                ref={reviewTrackRef}
                className="flex gap-0 overflow-x-auto snap-x snap-mandatory no-scrollbar bg-white h-full"
              >
                {displayedReviews.map((rev) => {
                  const cardRating = Math.min(5, Math.max(1, Number(rev.rating) || 5));
                  const hasThumb = Boolean(rev.imageUrl && !brokenReviewImages[rev.id]);
                  return (
                    <div
                      key={rev.id || rev.name}
                      className="shrink-0 w-full sm:w-1/2 lg:w-1/3 snap-start bg-white px-5 py-[22px] sm:border-r border-[#E5E5E5] flex flex-col justify-between"
                    >
                      <div>
                        <div className="h-[24px] flex items-center justify-between gap-2">
                          {rev.isDb ? (
                            <>
                              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#2C2C54] tracking-[0.02em]">
                                <HiCheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                <span>Verified Review</span>
                              </span>
                              {rev.dateLabel && (
                                <span className="text-[11px] text-[#8A8377] shrink-0">
                                  {rev.dateLabel}
                                </span>
                              )}
                            </>
                          ) : (
                            <img
                              src={rev.platform === 'Trustpilot' ? TRUSTPILOT_WORDMARK : GOOGLE_WORDMARK}
                              alt={rev.platform}
                              className="h-[22px] w-auto object-contain"
                            />
                          )}
                        </div>

                        <div className="flex items-center gap-[14px] mt-[15px]">
                          <div className="w-[40px] h-[40px] min-w-[40px] rounded-full bg-[#F2EDE4] text-[#7D7568] flex items-center justify-center text-[13px] font-semibold">
                            {rev.initials}
                          </div>
                          <div className="min-w-0">
                            <h4 className="text-[14px] font-medium text-[#1C1A17] leading-snug truncate">
                              {rev.name}
                            </h4>
                            <div className="flex items-center gap-0.5 mt-0.5">
                              {[...Array(5)].map((_, i) => (
                                <HiStar
                                  key={i}
                                  className={`w-3.5 h-3.5 ${i < cardRating ? 'text-[#f5b301]' : 'text-[#E5E5E5]'}`}
                                />
                              ))}
                            </div>
                          </div>
                        </div>

                        {rev.title && (
                          <p className="mt-3 text-[13px] font-semibold text-[#1C1A17] leading-snug line-clamp-1">
                            {rev.title}
                          </p>
                        )}

                        {rev.quote && (
                          <p
                            className={`${rev.title ? 'mt-1.5' : 'mt-3.5'} text-[13px] leading-[1.6] text-[#4A4A4A] font-normal line-clamp-5`}
                          >
                            {rev.quote}
                          </p>
                        )}
                      </div>

                      {(hasThumb || rev.productTitle) && (
                        <div className="mt-4 pt-3 border-t border-[#F3F1ED] flex items-center justify-between gap-2.5">
                          {rev.productTitle && rev.productPath ? (
                            <Link
                              to={rev.productPath}
                              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                              className="text-[11px] font-medium text-[#6D6D6D] hover:text-[#2C2C54] truncate underline underline-offset-2"
                            >
                              {rev.productTitle}
                            </Link>
                          ) : (
                            <span />
                          )}
                          {hasThumb && (
                            <img
                              src={rev.imageUrl}
                              alt={rev.title || rev.name}
                              loading="lazy"
                              onError={() =>
                                setBrokenReviewImages((prev) => ({ ...prev, [rev.id]: true }))
                              }
                              className="w-11 h-11 rounded object-cover border border-[#E5E5E5] shrink-0"
                            />
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => scrollReviews(1)}
                aria-label="Next review"
                className="hidden lg:flex absolute -right-3 top-1/2 -translate-y-1/2 z-10 h-8 w-8 items-center justify-center rounded-full bg-white shadow-md text-[#2c2c54] hover:bg-[#2c2c54] hover:text-white transition cursor-pointer"
              >
                <svg width="11" height="17" viewBox="0 0 11 17" fill="none">
                  <path
                    d="M2 1.5L9 8.5L2 15.5"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>

              {/* Mobile / Tablet Review Navigation Controls */}
              {displayedReviews.length > 1 && (
                <div className="flex lg:hidden items-center justify-center gap-3 mt-4">
                  <button
                    type="button"
                    onClick={() => scrollReviews(-1)}
                    aria-label="Previous review"
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-white border border-[#dcd8ea] shadow-xs text-[#2c2c54] active:scale-95 transition cursor-pointer"
                  >
                    <svg width="9" height="14" viewBox="0 0 11 17" fill="none">
                      <path
                        d="M9 1.5L2 8.5L9 15.5"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollReviews(1)}
                    aria-label="Next review"
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-white border border-[#dcd8ea] shadow-xs text-[#2c2c54] active:scale-95 transition cursor-pointer"
                  >
                    <svg width="9" height="14" viewBox="0 0 11 17" fill="none">
                      <path
                        d="M2 1.5L9 8.5L2 15.5"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 3. "Feel the Love by Happy Clients" Gallery */}
      {showHappyClients && clientGalleryItems.length > 0 && (
        <section className="bg-white py-[35px] sm:py-[50px] lg:py-[60px]">
          <h2 className="fc-tenor text-center text-[20px] sm:text-[30px] lg:text-[32px] font-medium uppercase tracking-[0.02em] text-black mb-6 sm:mb-[40px] px-4">
            Feel the Love by Happy Clients
          </h2>

          <div className="relative flex items-center">
            <button
              type="button"
              onClick={() => scrollGallery(-1)}
              aria-label="Previous client photos"
              className="flex absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 z-10 h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full bg-white/95 shadow-md text-black hover:bg-[#2c2c54] hover:text-white transition cursor-pointer"
            >
              <svg width="8" height="14" viewBox="0 0 8 14" fill="none">
                <path
                  d="M7.397 1.414L2.104 6.707L7.397 12L5.982 13.414L0 7.414V6L5.983 0L7.397 1.414Z"
                  fill="currentColor"
                />
              </svg>
            </button>

            <div
              ref={galleryTrackRef}
              className="flex gap-2.5 overflow-x-auto snap-x snap-mandatory no-scrollbar w-full px-3 sm:px-5"
            >
              {clientGalleryItems.map((item) => {
                const imgEl = (
                  <img
                    src={item.imageUrl}
                    alt={item.alt}
                    loading="lazy"
                    className="w-full aspect-[4/5] object-cover block transition-transform duration-500 hover:scale-[1.03]"
                  />
                );
                const cardClass =
                  'shrink-0 w-[calc((100%-10px)/2)] sm:w-[calc((100%-20px)/3)] lg:w-[calc((100%-40px)/5)] snap-start overflow-hidden block';

                if (item.linkUrl) {
                  const isExternal = /^https?:\/\//i.test(item.linkUrl);
                  return isExternal ? (
                    <a
                      key={item.id}
                      href={item.linkUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={cardClass}
                    >
                      {imgEl}
                    </a>
                  ) : (
                    <Link
                      key={item.id}
                      to={item.linkUrl.startsWith('/') ? item.linkUrl : `/${item.linkUrl}`}
                      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                      className={cardClass}
                    >
                      {imgEl}
                    </Link>
                  );
                }

                return (
                  <div
                    key={item.id}
                    className={cardClass}
                  >
                    {imgEl}
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => scrollGallery(1)}
              aria-label="Next client photos"
              className="flex absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 z-10 h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full bg-white/95 shadow-md text-black hover:bg-[#2c2c54] hover:text-white transition cursor-pointer"
            >
              <svg width="8" height="14" viewBox="0 0 8 14" fill="none">
                <path
                  d="M7.397 6V7.414L1.415 13.414L0 12L5.293 6.707L0 1.414L1.414 0L7.397 6Z"
                  fill="currentColor"
                />
              </svg>
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
