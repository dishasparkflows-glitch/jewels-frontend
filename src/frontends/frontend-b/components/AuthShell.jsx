import { HiOutlineShieldCheck } from 'react-icons/hi';
import Header from './Header';
import Footer from './Footer';
import SEO from '../../../shared/components/SEO';

/**
 * Two-column editorial auth container shared by frontend-b authentication pages.
 */
export default function AuthShell({
  storeSettings,
  seoTitle,
  title,
  subtitle,
  asideTitle = 'Timeless Craftsmanship Tailored to You',
  asideDescription = 'Save your bespoke inspirations, track custom CAD requests, and enjoy priority concierge service across every milestone.',
  asideTrustText = 'IGI Certified Diamonds & BIS Hallmarked Gold',
  children,
}) {
  const brandName = (
    storeSettings?.businessDetails?.companyName || 'NEIRAH'
  ).toUpperCase();
  const authBannerUrl = storeSettings?.loginModalImage?.url || '';

  return (
    <div className="frontend-b flex flex-col">
      <SEO storeSettings={storeSettings} title={seoTitle} noindex />
      <Header storeSettings={storeSettings} />

      <main className="flex-1 bg-[#faf9ff] py-8 sm:py-14 px-3 sm:px-6">
        <div className="mx-auto grid max-w-[920px] overflow-hidden rounded-3xl border border-[#eceaf6] bg-white shadow-xl md:grid-cols-[1.08fr_0.92fr]">
          <section className="flex flex-col justify-center px-6 py-8 sm:px-10 sm:py-11">
            <div>
              <h1 className="fb-brand-font text-2xl sm:text-[28px] font-medium text-[#2c2c54]">
                {title}
              </h1>
              {subtitle && (
                <p className="mt-1.5 text-xs sm:text-[13px] text-[#5a527a]">
                  {subtitle}
                </p>
              )}
            </div>

            {children}
          </section>

          <aside className="relative hidden md:flex flex-col justify-end bg-gradient-to-br from-[#2c2c54] via-[#34276e] to-[#5642a8] p-9 text-white">
            {authBannerUrl ? (
              <img
                src={authBannerUrl}
                alt={`${brandName} showcase`}
                className="absolute inset-0 h-full w-full object-cover opacity-35"
              />
            ) : null}

            <div className="relative z-10 space-y-4">
              <h2 className="fb-brand-font text-2xl leading-snug">
                {asideTitle}
              </h2>
              <p className="text-xs leading-relaxed text-[#e8e5ff]/90">
                {asideDescription}
              </p>
              <div className="flex items-center gap-2 pt-2 text-[11px] font-medium text-[#dad6f6]">
                <HiOutlineShieldCheck className="h-4 w-4 shrink-0 text-[#c89216]" />
                <span>{asideTrustText}</span>
              </div>
            </div>
          </aside>
        </div>
      </main>

      <Footer storeSettings={storeSettings} />
    </div>
  );
}
