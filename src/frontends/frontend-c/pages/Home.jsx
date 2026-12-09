import { useEffect, useState } from 'react';
import { categoriesAPI, happyClientsAPI } from '../../../shared/api/services';
import { useBootstrapData } from '../contexts/BootstrapContext';
import Header from '../components/Header';
import Footer from '../components/Footer';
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

function unwrapList(res) {
  const payload = res?.data?.data ?? res?.data;
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}

export default function Home({ storeSettings = EMPTY_OBJECT }) {
  const bootstrapData = useBootstrapData();
  const [categories, setCategories] = useState([]);
  const [fetchedHappyClients, setFetchedHappyClients] = useState(null);

  const bootstrapHappyClients = Array.isArray(bootstrapData?.happyClients)
    ? bootstrapData.happyClients
    : null;
  const happyClients = fetchedHappyClients ?? bootstrapHappyClients ?? [];

  useEffect(() => {
    let active = true;
    categoriesAPI
      .getLookup({ status: 'active' })
      .then((res) => {
        if (!active) return;
        setCategories(unwrapList(res));
      })
      .catch(() => {});

    if (bootstrapHappyClients === null) {
      happyClientsAPI
        .getLookup()
        .then((res) => {
          if (!active) return;
          setFetchedHappyClients(unwrapList(res));
        })
        .catch(() => {});
    }

    return () => {
      active = false;
    };
  }, [bootstrapHappyClients]);

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#121212]">
      <Header storeSettings={storeSettings} categories={categories} />

      <main className="flex-1 bg-white">
        {/* 1. Hero Banner Carousel */}
        <OurosHeroBanner />

        {/* 2. "Your Vision. Our Craftsmanship" + 5-Column Category Showcase */}
        <OurosVisionCategories />

        {/* 3. "A Gift From Our Heart To Yours" + Twin Promo Split */}
        <OurosHeartGiftSplit />

        {/* 4. "CUSTOMIZED STUD EARRINGS" 10-Shape Selector + Lifestyle Image */}
        <OurosCustomizedStuds />

        {/* 5. "Gemstone Collection" Tabbed Product Showcase */}
        <OurosGemstoneShowcase />

        {/* 6. Diamond Cut Interactive Tabs (Brilliant, Old, Antique, Matching Pair, Color) */}
        <OurosDiamondCuts />

        {/* 7. "Designed by You, Crafted by Ouros" Video Hero & Custom Request Drawer */}
        <OurosCustomAtelier />

        {/* 8. "The Art of Custom Jewelry" Asymmetric Product Carousel */}
        <OurosArtOfCustomJewelry />

        {/* 9. "Signature Collection" Two-Stage Slider */}
        <OurosSignatureStage />

        {/* 10. "The Perfect Gift — Because Every Special Moment Deserves to Shine." */}
        <OurosPerfectGift />

        {/* 11. "Visit Our Boutique" (New York / London / Dubai / Virtual Appointment) */}
        <OurosBoutiqueStage />

        {/* 12. Press Logos, "Stories Of Brilliance" 5.0 Reviews & Happy Client Gallery */}
        <OurosStoriesAndPress
          storeSettings={storeSettings}
          happyClients={happyClients}
        />
      </main>

      <Footer storeSettings={storeSettings} categories={categories} />
    </div>
  );
}
