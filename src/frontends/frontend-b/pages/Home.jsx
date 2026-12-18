import { useEffect, useState } from 'react';
import { bannersAPI, productsAPI } from '../../../shared/api/services';
import { useBootstrapData } from '../contexts/BootstrapContext';
import Header from '../components/Header';
import Footer from '../components/Footer';
import SEO from '../../../shared/components/SEO';
import { buildHomeSeoProps } from '../../../shared/utils/seo';
import HeroBanner from '../components/home/HeroBanner';
import VisionCategories from '../components/home/VisionCategories';
import HeartGiftSplit from '../components/home/HeartGiftSplit';
import CustomizedStuds from '../components/home/CustomizedStuds';
import GemstoneShowcase from '../components/home/GemstoneShowcase';
import DiamondCuts from '../components/home/DiamondCuts';
import CustomAtelier from '../components/home/CustomAtelier';
import ArtOfCustomJewelry from '../components/home/ArtOfCustomJewelry';
import SignatureStage from '../components/home/SignatureStage';
import PerfectGift from '../components/home/PerfectGift';
import BoutiqueStage from '../components/home/BoutiqueStage';
import StoriesAndPress from '../components/home/StoriesAndPress';

const EMPTY_OBJECT = {};
const EMPTY_ARRAY = [];

export default function Home({ storeSettings = EMPTY_OBJECT }) {
  const bootstrapData = useBootstrapData();
  const [homeProducts, setHomeProducts] = useState([]);
  const [loadingHomeProducts, setLoadingHomeProducts] = useState(true);
  const [heroBanners, setHeroBanners] = useState([]);
  const [loadingBanners, setLoadingBanners] = useState(true);
  const [collectionBanners, setCollectionBanners] = useState([]);
  const [showcaseBanners, setShowcaseBanners] = useState([]);
  const [customizeBanner, setCustomizeBanner] = useState(null);
  const [websiteBanner, setWebsiteBanner] = useState(null);
  const [bookAppointBanner, setBookAppointBanner] = useState(null);

  const categories = Array.isArray(bootstrapData?.categories)
    ? bootstrapData.categories
    : EMPTY_ARRAY;
  const stores = Array.isArray(bootstrapData?.stores)
    ? bootstrapData.stores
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
        const byOrder = (a, b) => Number(a.display?.order ?? 0) - Number(b.display?.order ?? 0);

        setHeroBanners(list.filter((b) => b?.type === 'herobanner' && b?.image?.url).sort(byOrder));
        setCollectionBanners(list.filter((b) => b?.type === 'collectionbanner').sort(byOrder));
        setShowcaseBanners(list.filter((b) => b?.type === 'showcasebanner').sort(byOrder));
        setCustomizeBanner(list.find((b) => b?.type === 'customizebanner' && b?.image?.url) || null);
        setWebsiteBanner(list.find((b) => b?.type === 'websitebanner' && b?.image?.url) || null);
        setBookAppointBanner(list.find((b) => b?.type === 'bookappointbanner' && b?.image?.url) || null);
      })
      .catch(() => {
        if (active) {
          setHeroBanners([]);
          setCollectionBanners([]);
          setShowcaseBanners([]);
          setCustomizeBanner(null);
          setWebsiteBanner(null);
          setBookAppointBanner(null);
        }
      })
      .finally(() => {
        if (active) setLoadingBanners(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const homeSeoProps = buildHomeSeoProps({ storeSettings, bootstrapData });

  return (
    <div
      className="min-h-screen flex flex-col transition-colors"
      style={{
        backgroundColor: 'var(--fc-surface, #ffffff)',
        color: 'var(--fc-ink, #121212)',
      }}
    >
      <SEO {...homeSeoProps} />
      <Header storeSettings={storeSettings} categories={categories} />

      <main
        className="fc-home-canvas flex-1 transition-colors"
        style={{
          backgroundColor: 'var(--fc-surface, #ffffff)',
          color: 'var(--fc-ink, #121212)',
        }}
      >
        {/* 1. Hero Banner Carousel */}
        <HeroBanner banners={heroBanners} loading={loadingBanners} />

        {/* 2. "Your Vision. Our Craftsmanship" + Category Showcase */}
        <VisionCategories categories={categories} storeSettings={storeSettings} />

        {/* 3. Promo Split */}
        <HeartGiftSplit />

        {/* 4. "CUSTOMIZED STUD EARRINGS" Gemstone Shapes Selector */}
        <CustomizedStuds gemstoneShapes={gemstoneShapes} />

        {/* 5. "Gemstone Collection" Tabbed Product Showcase */}
        <GemstoneShowcase gemstoneTypes={gemstoneTypes} />

        {/* 6. Diamond Cut Interactive Tabs */}
        <DiamondCuts showcaseBanners={showcaseBanners} />

        {/* 7. Customize Banner & Custom Request Drawer */}
        <CustomAtelier banner={customizeBanner} />

        {/* 8. "The Art of Custom Jewelry" Asymmetric Product Carousel */}
        <ArtOfCustomJewelry
          products={homeProducts}
          loading={loadingHomeProducts}
        />

        {/* 9. Collection Banners Stage (Controlled by Admin Layout Selector) */}
        <SignatureStage collectionBanners={collectionBanners} />

        {/* 10. Website Banner */}
        <PerfectGift banner={websiteBanner} />

        {/* 11. "Visit Our Boutique" (Stores API / Book Appointment Banner) */}
        <BoutiqueStage stores={stores} bookAppointBanner={bookAppointBanner} />

        {/* 12. Press Logos, "Stories Of Brilliance" 5.0 Reviews & Happy Client Gallery */}
        <StoriesAndPress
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
