import { useEffect, useMemo, useState } from 'react';
import {
  bannersAPI,
  categoriesAPI,
  featuredAPI,
  instagramAPI,
  productsAPI,
  reviewsAPI,
} from '../../../shared/api/services';
import Header from '../components/Header';
import HeroBannerCarousel from '../components/HeroBannerCarousel';
import CategoryQuickStrip from '../components/CategoryQuickStrip';
import BannerSections from '../components/BannerSections';
import HomeShowcaseSections from '../components/HomeShowcaseSections';
import FeaturedInSection from '../components/FeaturedInSection';
import RevealSection from '../components/RevealSection';
import Footer from '../components/Footer';

const LUXURY_MARQUEE_ITEMS = [
  'IGI Certified Diamonds',
  'BIS Hallmarked Gold',
  'Insured Pan-India Delivery',
  '15-Day Money Back',
  'Lifetime Exchange & Buyback',
  'Handcrafted Bespoke Designs',
];

export default function Home({ storeSettings, bootstrapData }) {
  const [banners, setBanners] = useState([]);
  const [loadingBanners, setLoadingBanners] = useState(true);
  const [categories, setCategories] = useState([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [featuredItems, setFeaturedItems] = useState([]);
  const [productSections, setProductSections] = useState({});
  const [reviews, setReviews] = useState(() =>
    Array.isArray(bootstrapData?.reviews) ? bootstrapData.reviews : []
  );
  const [instagramPosts, setInstagramPosts] = useState(() =>
    Array.isArray(bootstrapData?.instagramPosts) ? bootstrapData.instagramPosts : []
  );

  useEffect(() => {
    let active = true;

    Promise.allSettled([
      bannersAPI.getActive({ platform: 'web' }),
      categoriesAPI.getLookup({ status: 'active' }),
      featuredAPI.getLookup({ status: 'active' }),
      productsAPI.getHomeProducts(),
      reviewsAPI.getApproved({ limit: 4 }),
      instagramAPI.getLookup(),
    ]).then(([bannerRes, catRes, featRes, prodRes, revRes, instaRes]) => {
      if (!active) return;

      if (bannerRes.status === 'fulfilled') {
        const list = Array.isArray(bannerRes.value?.data?.data) ? bannerRes.value.data.data : [];
        const sorted = [...list].sort((a, b) => (a.display?.order ?? 0) - (b.display?.order ?? 0));
        setBanners(sorted);
      }
      setLoadingBanners(false);

      if (catRes.status === 'fulfilled') {
        const catList = Array.isArray(catRes.value?.data?.data) ? catRes.value.data.data : [];
        setCategories(catList);
      }
      setLoadingCategories(false);

      if (featRes.status === 'fulfilled') {
        const featList = Array.isArray(featRes.value?.data?.data) ? featRes.value.data.data : [];
        setFeaturedItems(featList);
      }

      if (prodRes.status === 'fulfilled') {
        const sections = prodRes.value?.data?.data?.sections || {};
        setProductSections(sections);
      }

      if (revRes.status === 'fulfilled') {
        const revItems = revRes.value?.data?.data?.items || revRes.value?.data?.data || [];
        if (Array.isArray(revItems) && revItems.length > 0) setReviews(revItems);
      }

      if (instaRes.status === 'fulfilled') {
        const posts = instaRes.value?.data?.data || [];
        if (Array.isArray(posts) && posts.length > 0) setInstagramPosts(posts);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  const heroBanners = useMemo(
    () => banners.filter((b) => b.display?.type === 'herobanner'),
    [banners]
  );

  return (
    <div className="frontend-b flex flex-col">
      <Header storeSettings={storeSettings} categories={categories} />

      <main className="flex-1 bg-white">
        {/* 1. Kisna-style Rounded Hero Banner Carousel (Banner API: herobanner) */}
        <HeroBannerCarousel banners={heroBanners} loading={loadingBanners} />

        {/* 1b. Smooth Infinite Luxury Promise Ticker */}
        <div className="fb-marquee-wrap mt-6 overflow-hidden border-y border-[#eceaf6] bg-[#faf9ff] py-2.5">
          <div className="fb-marquee-track items-center gap-10 pr-10">
            {[...LUXURY_MARQUEE_ITEMS, ...LUXURY_MARQUEE_ITEMS].map((text, idx) => (
              <span
                key={idx}
                className="inline-flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.22em] text-[#241b52]/85 whitespace-nowrap"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#6f57d2]" />
                {text}
              </span>
            ))}
          </div>
        </div>

        {/* 2. CaratLane-style Quick Category Discovery Strip (Categories API) */}
        <RevealSection>
          <CategoryQuickStrip categories={categories} loading={loadingCategories} />
        </RevealSection>

        {/* 3. All Other Banner API Sections (offer, collection, category, customize, appointment, mobileapp) */}
        <RevealSection>
          <BannerSections allBanners={banners} />
        </RevealSection>

        {/* 4. Celebrate/Gifts, Best Sellers, Bespoke Craftsmanship, Trust Badges, Reviews & Social */}
        <HomeShowcaseSections
          featuredItems={featuredItems}
          productSections={productSections}
          reviews={reviews}
          instagramPosts={instagramPosts}
          storeSettings={storeSettings}
        />

        {/* 5. Featured In Press & Publication Logos */}
        <FeaturedInSection storeSettings={storeSettings} />
      </main>

      <Footer storeSettings={storeSettings} categories={categories} />
    </div>
  );
}
