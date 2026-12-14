import { useEffect, useState } from 'react';
import { bannersAPI, productsAPI } from '../../../shared/api/services';
import { useBootstrapData } from '../contexts/BootstrapContext';
import Header from '../components/Header';
import Footer from '../components/Footer';
import SEO from '../../../shared/components/SEO';
import { buildHomeSeoProps } from '../../../shared/utils/seo';
import OurosHeroBanner from '../components/home/OurosHeroBanner';
import OurosVisionCategories from '../components/home/OurosVisionCategories';
import OurosHeartGiftSplit from '../components/home/OurosHeartGiftSplit';
import OurosCustomizedStuds from '../components/home/OurosCustomizedStuds';
import OurosGemstoneShowcase from '../components/home/OurosGemstoneShowcase';
import OurosDiamondCuts from '../components/home/OurosDiamondCuts';
import OurosCustomAtelier from '../components/home/OurosCustomAtelier';
import OurosArtOfCustomJewelry from '../components/home/OurosArtOfCustomJewelry';
import OurosSignatureStage from '../components/home/OurosSignatureStage';
import OurosPerfectGift from '../components/home/OurosPerfectGift';
import OurosBoutiqueStage from '../components/home/OurosBoutiqueStage';
import OurosStoriesAndPress from '../components/home/OurosStoriesAndPress';

const EMPTY_OBJECT = {};
const EMPTY_ARRAY = [];

export default function Home({ storeSettings = EMPTY_OBJECT }) {
  const bootstrapData = useBootstrapData();
  const [homeProducts, setHomeProducts] = useState([]);
  const [loadingHomeProducts, setLoadingHomeProducts] = useState(true);
  const [collectionBanners, setCollectionBanners] = useState([]);
  const [showcaseBanners, setShowcaseBanners] = useState([]);
  const [customizeBanner, setCustomizeBanner] = useState(null);

  const categories = Array.isArray(bootstrapData?.categories)
    ? bootstrapData.categories
    : EMPTY_ARRAY;
  const happyClients = Array.isArray(bootstrapData?.happyClients)
    ? bootstrapData.happyClients
    : EMPTY_ARRAY;
  const featuredIn = Array.isArray(bootstrapData?.featuredIn)
    ? bootstrapData.featuredIn
    : EMPTY_ARRAY;
  const reviews = Array.isArray(bootstrapData?.reviews)
    ? bootstrapData.reviews
    : EMPTY_ARRAY;
  const reviewsTotal = Number(bootstrapData?.reviewsTotal) || reviews.length;
  const gemstoneTypes = Array.isArray(bootstrapData?.gemstoneTypes)
    ? bootstrapData.gemstoneTypes
    : EMPTY_ARRAY;
  const gemstoneShapes = Array.isArray(bootstrapData?.gemstoneShapes)
    ? bootstrapData.gemstoneShapes
    : EMPTY_ARRAY;

  useEffect(() => {
    let active = true;

    productsAPI
      .getHomeProducts()
      .then((res) => {
        if (!active) return;
        const payload = res?.data?.data || {};
        const items = Array.isArray(payload.items) && payload.items.length > 0
          ? payload.items
          : Array.isArray(payload.sections?.gold) && payload.sections.gold.length > 0
          ? payload.sections.gold
          : Array.isArray(payload.trending)
          ? payload.trending
          : [];
        setHomeProducts(items);
      })
      .catch(() => {
        if (active) setHomeProducts([]);
      })
      .finally(() => {
        if (active) setLoadingHomeProducts(false);
      });

    bannersAPI
      .getActive({ platform: 'web' })
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res?.data?.data) ? res.data.data : [];
        const sorted = list
          .filter((b) => b?.type === 'collectionbanner')
          .sort((a, b) => Number(a.display?.order ?? 0) - Number(b.display?.order ?? 0));
        setCollectionBanners(sorted);

        const showcases = list
          .filter((b) => b?.type === 'showcasebanner')
          .sort((a, b) => Number(a.display?.order ?? 0) - Number(b.display?.order ?? 0));
        setShowcaseBanners(showcases);
        const custom = list.find((b) => b?.type === 'customizebanner' && b?.image?.url);
        setCustomizeBanner(custom || null);
      })
      .catch(() => {
        if (active) {
          setCollectionBanners([]);
          setCustomizeBanner(null);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const homeSeoProps = buildHomeSeoProps({ storeSettings, bootstrapData });

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#121212]">
      <SEO {...homeSeoProps} />
      <Header storeSettings={storeSettings} categories={categories} />

      <main className="flex-1 bg-white">
        {/* 1. Hero Banner Carousel */}
        <OurosHeroBanner />

        {/* 2. "Your Vision. Our Craftsmanship" + Category Showcase */}
        <OurosVisionCategories categories={categories} storeSettings={storeSettings} />

        {/* 3. "A Gift From Our Heart To Yours" + Twin Promo Split */}
        <OurosHeartGiftSplit />

        {/* 4. "CUSTOMIZED STUD EARRINGS" Gemstone Shapes Selector + Lifestyle Image */}
        <OurosCustomizedStuds gemstoneShapes={gemstoneShapes} />

        {/* 5. "Gemstone Collection" Tabbed Product Showcase */}
        <OurosGemstoneShowcase gemstoneTypes={gemstoneTypes} />

        {/* 6. Diamond Cut Interactive Tabs (Brilliant, Old, Antique, Matching Pair, Color) */}
        <OurosDiamondCuts showcaseBanners={showcaseBanners} />

        {/* 7. Customize Banner & Custom Request Drawer */}
        <OurosCustomAtelier banner={customizeBanner} />

        {/* 8. "The Art of Custom Jewelry" Asymmetric Product Carousel */}
        <OurosArtOfCustomJewelry
          products={homeProducts}
          loading={loadingHomeProducts}
        />

        {/* 9. Collection Banners Stage (Controlled by Admin Layout Selector) */}
        <OurosSignatureStage collectionBanners={collectionBanners} />

        {/* 10. "The Perfect Gift — Because Every Special Moment Deserves to Shine." */}
        <OurosPerfectGift />

        {/* 11. "Visit Our Boutique" (New York / London / Dubai / Virtual Appointment) */}
        <OurosBoutiqueStage />

        {/* 12. Press Logos, "Stories Of Brilliance" 5.0 Reviews & Happy Client Gallery */}
        <OurosStoriesAndPress
          storeSettings={storeSettings}
          featuredIn={featuredIn}
          happyClients={happyClients}
          reviews={reviews}
          reviewsTotal={reviewsTotal}
        />
      </main>

      <Footer storeSettings={storeSettings} categories={categories} />
    </div>
  );
}
