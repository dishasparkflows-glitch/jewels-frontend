import { useEffect, useMemo, useState } from 'react';
import { HiOutlinePhone, HiOutlineX } from 'react-icons/hi';
import { bannersAPI } from '../../../shared/api/services';
import Header from '../components/Header';
import HeroBannerCarousel from '../components/HeroBannerCarousel';
import BannerSections from '../components/BannerSections';

export default function Home({ storeSettings }) {
  const [banners, setBanners] = useState([]);
  const [loadingBanners, setLoadingBanners] = useState(true);
  const [supportOpen, setSupportOpen] = useState(false);

  useEffect(() => {
    let active = true;
    bannersAPI
      .getActive({ platform: 'web' })
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res?.data?.data) ? res.data.data : [];
        const sorted = [...list].sort((a, b) => (a.display?.order ?? 0) - (b.display?.order ?? 0));
        setBanners(sorted);
      })
      .catch((err) => {
        console.error('Failed to load banners for frontend-b:', err);
      })
      .finally(() => {
        if (active) setLoadingBanners(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const heroBanners = useMemo(
    () => banners.filter((b) => b.display?.type === 'herobanner'),
    [banners]
  );

  const brandName = storeSettings?.businessDetails?.companyName || 'NEIRAH';
  const contactPhone = storeSettings?.businessDetails?.mobileNumber || '';
  const contactEmail = storeSettings?.businessDetails?.emailAddress || '';

  return (
    <div className="frontend-b flex flex-col">
      <Header storeSettings={storeSettings} />

      <main className="flex-1 bg-white">
        {/* Hero Banner Carousel (from bannersAPI herobanner) */}
        <HeroBannerCarousel banners={heroBanners} loading={loadingBanners} />

        {/* Additional Banner API Sections (offer, collection, category, customize, appointment, mobileapp) */}
        <BannerSections allBanners={banners} />
      </main>

      {/* Clean Footer */}
      <footer className="border-t border-[#eceaf6] bg-[#faf9ff] py-8 text-center text-xs text-[#5a527a]">
        <p className="fb-brand-font text-sm tracking-[0.2em] text-[#241b52] uppercase">
          {brandName}
        </p>
        <p className="mt-1.5 text-[11px] text-[#7c749e]">
          Crafted Jewellery Storefront · Common Backend Banner APIs
        </p>
      </footer>

      {/* Floating Support / Contact FAB (Bottom-Right) */}
      <div className="fixed bottom-16 right-4 sm:bottom-6 sm:right-6 z-30">
        {supportOpen && (
          <div className="mb-3 w-64 rounded-2xl border border-[#dcd8fa] bg-white p-4 shadow-xl text-left">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-[#241b52]">Concierge Support</span>
              <button
                type="button"
                onClick={() => setSupportOpen(false)}
                className="rounded p-0.5 text-stone-400 hover:bg-stone-100 cursor-pointer"
              >
                <HiOutlineX className="h-3.5 w-3.5" />
              </button>
            </div>
            <p className="text-[11px] text-[#5a527a] leading-relaxed">
              Need help selecting a piece or checking delivery? Reach out to {brandName}.
            </p>
            {(contactPhone || contactEmail) && (
              <div className="mt-2.5 space-y-1 border-t border-[#eceaf6] pt-2 text-[11px] text-[#241b52]">
                {contactPhone && <p>Phone: {contactPhone}</p>}
                {contactEmail && <p className="truncate">Email: {contactEmail}</p>}
              </div>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={() => setSupportOpen((prev) => !prev)}
          aria-label="Customer support"
          className="flex h-11 w-11 items-center justify-center rounded-full bg-[#2d2268] text-white shadow-lg hover:bg-[#3a2c82] transition cursor-pointer"
        >
          <HiOutlinePhone className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
