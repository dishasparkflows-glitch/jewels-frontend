import { useEffect, useMemo, useState } from 'react';
import {
  bannersAPI,
  categoriesAPI,
  featuredAPI,
  productsAPI,
} from '../../../shared/api/services';
import Header from '../components/Header';
import HeroBannerCarousel from '../components/HeroBannerCarousel';
import CategoryQuickStrip from '../components/CategoryQuickStrip';
import BannerSections from '../components/BannerSections';
import OurCollectionsCoverflow from '../components/OurCollectionsCoverflow';
import HomeShowcaseSections from '../components/HomeShowcaseSections';
import FeaturedInSection from '../components/FeaturedInSection';
import RevealSection from '../components/RevealSection';
import Footer from '../components/Footer';
import SEO from '../../../shared/components/SEO';
import BrandVisionSection from '../../../shared/components/BrandVisionSection';
import { buildHomeSeoProps } from '../../../shared/utils/seo';

export default function Home({ storeSettings, bootstrapData }) {
  const [banners, setBanners] = useState([]);
  const [loadingBanners, setLoadingBanners] = useState(true);
  const [categories, setCategories] = useState([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [featuredItems, setFeaturedItems] = useState([]);
  const [productSections, setProductSections] = useState({});

  const reviews = useMemo(
    () => (Array.isArray(bootstrapData?.reviews) ? bootstrapData.reviews : []),
    [bootstrapData?.reviews]
  );
  const instagramPosts = useMemo(
    () => (Array.isArray(bootstrapData?.instagramPosts) ? bootstrapData.instagramPosts : []),
    [bootstrapData?.instagramPosts]
  );
  const featuredInItems = useMemo(
    () => (Array.isArray(bootstrapData?.featuredIn) ? bootstrapData.featuredIn : []),
    [bootstrapData?.featuredIn]
  );

  useEffect(() => {
    let active = true;

    Promise.allSettled([
      bannersAPI.getActive({ platform: 'web' }),
      categoriesAPI.getLookup({ status: 'active' }),
      featuredAPI.getLookup({ status: 'active' }),
      productsAPI.getHomeProducts(),
    ]).then(([bannerRes, catRes, featRes, prodRes]) => {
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
    });

    return () => {
      active = false;
    };
  }, []);

  const heroBanners = useMemo(
    () => banners.filter((b) => b.type === 'herobanner'),
    [banners]
  );

  return (
    <div className="frontend-b flex flex-col">
      <SEO {...buildHomeSeoProps({ storeSettings, bootstrapData })} />
      <Header storeSettings={storeSettings} categories={categories} />

      <main className="flex-1 bg-white">
        {/* 1. Kisna-style Rounded Hero Banner Carousel (Banner API: herobanner) */}
        <HeroBannerCarousel banners={heroBanners} loading={loadingBanners} />

        {/* 1.5. Brand Vision Intro Section (when opted-in for Modern template) */}
        <BrandVisionSection storeSettings={storeSettings} requireTemplateOptIn />

        {/* 2. CaratLane-style Quick Category Discovery Strip (Categories API) */}
        <RevealSection>
          <CategoryQuickStrip categories={categories} loading={loadingCategories} />
        </RevealSection>

        {/* 3. All Other Banner API Sections (offer, collection, mobileapp) */}
        <BannerSections allBanners={banners} storeSettings={storeSettings} />

        {/* 3.5. Interactive 3D Stacked Coverflow ("Our Collections" - Order 2 Collection Banner) */}
        <RevealSection>
          <OurCollectionsCoverflow banners={banners} />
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
        <FeaturedInSection storeSettings={storeSettings} items={featuredInItems} />
      </main>

      <Footer storeSettings={storeSettings} categories={categories} />
    </div>
  );
}
