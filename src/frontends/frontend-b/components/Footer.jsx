import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  HiChevronRight,
  HiChevronUp,
  HiOutlineLocationMarker,
  HiOutlineMail,
  HiOutlinePhone,
  HiOutlineShieldCheck,
} from 'react-icons/hi';
import {
  FaFacebookF,
  FaInstagram,
  FaLinkedinIn,
  FaPinterestP,
  FaWhatsapp,
  FaYoutube,
} from 'react-icons/fa';
import { FaXTwitter } from 'react-icons/fa6';
import { categoriesAPI } from '../../../shared/api/services';
import { resolveWhatsAppNumber } from '../../../shared/utils/media';

const SOCIAL_ITEMS = [
  { key: 'instagram', label: 'Instagram', icon: FaInstagram },
  { key: 'whatsapp', label: 'WhatsApp', icon: FaWhatsapp },
  { key: 'pinterest', label: 'Pinterest', icon: FaPinterestP },
  { key: 'youtube', label: 'YouTube', icon: FaYoutube },
  { key: 'facebook', label: 'Facebook', icon: FaFacebookF },
  { key: 'twitter', label: 'X (Twitter)', icon: FaXTwitter },
  { key: 'linkedin', label: 'LinkedIn', icon: FaLinkedinIn },
];

const EMPTY_OBJECT = {};
const EMPTY_ARRAY = [];

function normalizeExternalHref(rawPath = '') {
  const path = String(rawPath || '').trim();
  if (!path) return '';
  if (/^(https?:\/\/|mailto:|tel:)/i.test(path)) return path;
  if (path.startsWith('/')) return path;
  if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(path)) return `https://${path}`;
  return `/${path}`;
}

export default function Footer({
  storeSettings = EMPTY_OBJECT,
  categories = EMPTY_ARRAY,
  scrollTopClass = 'bottom-5 right-4 sm:bottom-6 sm:right-5',
}) {
  const [fetchedCategories, setFetchedCategories] = useState([]);
  const [showScrollTop, setShowScrollTop] = useState(false);

  const hasProvidedCategories = Array.isArray(categories) && categories.length > 0;

  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 360);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (hasProvidedCategories) return undefined;
    let active = true;
    categoriesAPI
      .getLookup({ status: 'active' })
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res?.data?.data) ? res.data.data : [];
        setFetchedCategories(list);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [hasProvidedCategories]);

  const effectiveCategories = hasProvidedCategories ? categories : fetchedCategories;

  const business = storeSettings?.businessDetails || EMPTY_OBJECT;
  const footerConfig = storeSettings?.footerConfig || EMPTY_OBJECT;
  const showStores = storeSettings?.featureFlags?.showStoreLocator !== false;

  const showCategories = footerConfig.showCategories !== false;
  const showContactInfo = footerConfig.showContactInfo !== false;
  const showSocialLinks = footerConfig.showSocialLinks !== false;
  const showAppLinks = footerConfig.showAppLinks !== false;
  const showPaymentBadges = footerConfig.showPaymentBadges !== false;

  const brandName = String(business.companyName || 'NEIRAH').trim();
  const brandSubtitle = String(footerConfig.brandSubtitle || 'CONTEMPORARY JEWELLERY').trim();
  const brandTagline = String(
    footerConfig.brandTagline || 'Timeless designs for everyday elegance.'
  ).trim();
  const phone = String(business.mobileNumber || '').trim();
  const email = String(business.emailAddress || '').trim();
  const storeAddress = String(business.storeAddress || '').trim();
  const country = String(business.countryOfOrigin || 'India').trim();
  const playStoreUrl = String(business.playStoreUrl || '').trim();
  const appStoreUrl = String(business.appStoreUrl || '').trim();
  const whatsappRaw = String(storeSettings?.socialMedia?.whatsapp || '').trim();
  const whatsappNumber = resolveWhatsAppNumber(storeSettings);
  const whatsappUrl = /^https?:\/\//i.test(whatsappRaw)
    ? whatsappRaw
    : whatsappNumber
      ? `https://api.whatsapp.com/send?phone=${whatsappNumber}&text=${encodeURIComponent(
          `Hello ${brandName} Concierge! I would like to inquire about your jewellery.`
        )}&type=phone_number&app_absent=0`
      : '';

  const copyrightLabel =
    String(footerConfig.copyrightText || '').trim() ||
    `${brandName.toUpperCase()} © ${new Date().getFullYear()} · Crafted in ${country}`;

  const filterConfiguredLinks = useCallback(
    (list = []) =>
      (Array.isArray(list) ? list : []).filter(
        (item) =>
          item &&
          item.status !== 'inactive' &&
          String(item.name || '').trim() &&
          String(item.path || '').trim() &&
          (showStores || !/^\/?stores\/?$/i.test(String(item.path).trim()))
      ),
    [showStores]
  );

  const brandLinks = useMemo(
    () => filterConfiguredLinks(storeSettings?.footerLinks?.brand),
    [storeSettings?.footerLinks?.brand, filterConfiguredLinks]
  );

  const supportLinks = useMemo(
    () => filterConfiguredLinks(storeSettings?.footerLinks?.support),
    [storeSettings?.footerLinks?.support, filterConfiguredLinks]
  );

  const policyLinks = useMemo(
    () => filterConfiguredLinks(storeSettings?.footerLinks?.policies),
    [storeSettings?.footerLinks?.policies, filterConfiguredLinks]
  );

  const extraQuickLinks = useMemo(
    () => [...brandLinks, ...supportLinks, ...policyLinks],
    [brandLinks, supportLinks, policyLinks]
  );

  const categoryLinks = useMemo(() => {
    const seen = new Set();
    return (Array.isArray(effectiveCategories) ? effectiveCategories : []).reduce((acc, cat) => {
      const name = String(cat?.name || cat?.title || '').trim();
      const idOrSlug = String(cat?.slug || cat?._id || '').trim();
      if (!name || !idOrSlug) return acc;
      const dedupeKey = name.toLowerCase();
      if (seen.has(dedupeKey)) return acc;
      seen.add(dedupeKey);
      acc.push({
        id: String(cat._id || idOrSlug),
        name,
        path: `/shop?category=${encodeURIComponent(idOrSlug)}`,
      });
      return acc;
    }, []);
  }, [effectiveCategories]);

  const activeSocials = useMemo(() => {
    const sm = storeSettings?.socialMedia || EMPTY_OBJECT;
    return SOCIAL_ITEMS.reduce((acc, item) => {
      const rawUrl = sm[item.key];
      const url = typeof rawUrl === 'string' ? rawUrl.trim() : '';
      if (!url) return acc;
      const href =
        item.key === 'whatsapp' && !/^https?:\/\//i.test(url) && whatsappUrl
          ? whatsappUrl
          : normalizeExternalHref(url);
      if (href) {
        acc.push({ ...item, url: href });
      }
      return acc;
    }, []);
  }, [storeSettings?.socialMedia, whatsappUrl]);

  const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  const renderPolicyLinkItem = (item, idx) => {
    const href = normalizeExternalHref(item.path || '/shop');
    const isExternal = /^(https?:\/\/|mailto:|tel:)/i.test(href);
    const linkClass =
      'text-[12px] text-white/70 hover:text-[#ecd6aa] transition-colors whitespace-nowrap';
    return (
      <span key={`${item.name}-${idx}`} className="inline-flex items-center">
        {isExternal ? (
          <a
            href={href}
            target={href.startsWith('http') ? '_blank' : undefined}
            rel="noreferrer"
            className={linkClass}
          >
            {item.name}
          </a>
        ) : (
          <Link to={href} onClick={scrollToTop} className={linkClass}>
            {item.name}
          </Link>
        )}
      </span>
    );
  };

  return (
    <footer className="fb-aurora-footer text-white border-t border-[#e5c585]/20 relative">
      {/* Subtle Top Champagne Gold Hairline */}
      <div className="h-px w-full bg-gradient-to-r from-transparent via-[#e5c585]/50 to-transparent" />

      {/* Top-left Satin Fold Highlight */}
      <svg
        aria-hidden="true"
        viewBox="0 0 560 220"
        preserveAspectRatio="none"
        className="pointer-events-none absolute top-0 left-0 w-[340px] sm:w-[460px] h-[140px] sm:h-[190px] opacity-35"
      >
        <defs>
          <linearGradient id="fbSilkWave" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#9c6cb8" stopOpacity="0.45" />
            <stop offset="55%" stopColor="#5d2d80" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#1a0926" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d="M0,0 L560,0 C390,15 245,78 0,190 Z"
          fill="url(#fbSilkWave)"
        />
        <path
          d="M0,130 C165,65 320,18 520,2"
          fill="none"
          stroke="#e5c585"
          strokeOpacity="0.22"
          strokeWidth="1"
        />
      </svg>

      {/* Right-side Luxury Velvet Ring Box Showcase */}
      <div
        aria-hidden="true"
        className="fb-footer-ring-showcase pointer-events-none hidden lg:block absolute inset-y-0 right-0 w-[420px] xl:w-[490px] 2xl:w-[540px] select-none z-[1]"
      >
        <img
          src="/images/footer-ring-box.jpg"
          alt=""
          loading="lazy"
          className="h-full w-full object-cover object-center opacity-95"
        />
      </div>

      {/* Soft Aurora Glows */}
      <div className="fb-aurora-beam-1" />
      <div className="fb-aurora-beam-2" />

      <div className="relative z-10 mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12 pt-10 sm:pt-12 pb-6 sm:pb-7">
        {/* ─── Main 3-Column Editorial Band (+ Right Showcase Room on Desktop) ─── */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-y-10 md:gap-x-8 lg:pr-[340px] xl:pr-[410px] items-start">
          {/* ─── Left Column: Brand Identity + Tagline + Social Circles ─── */}
          <div className="md:col-span-5 lg:col-span-4 flex flex-col items-center text-center md:border-r md:border-white/12 md:pr-8 lg:pr-10">
            {/* 4-Point Champagne Star */}
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="w-5 h-5 mb-2 text-[#e8ca8a] fb-star-twinkle"
              fill="currentColor"
            >
              <path d="M12 1.5L14.3 9.7L22.5 12L14.3 14.3L12 22.5L9.7 14.3L1.5 12L9.7 9.7L12 1.5Z" />
            </svg>

            <Link
              to="/"
              onClick={scrollToTop}
              className="inline-block group"
              aria-label={brandName}
            >
              <h2 className="font-serif fb-gold-wordmark text-[30px] sm:text-[34px] font-medium tracking-[0.26em] uppercase leading-none">
                {brandName}
              </h2>
            </Link>

            {/* Brand Subtitle with Flanking Hairlines */}
            <div className="mt-2.5 flex items-center justify-center gap-3 w-full max-w-[270px]">
              <span className="h-px flex-1 bg-white/20" />
              <span className="text-[9px] font-medium uppercase tracking-[0.26em] text-[#e8d4ad]/80 whitespace-nowrap">
                {brandSubtitle}
              </span>
              <span className="h-px flex-1 bg-white/20" />
            </div>

            {/* Italic Tagline */}
            <p className="mt-5 text-[13px] italic leading-relaxed text-white/80 max-w-[215px]">
              {brandTagline}
            </p>

            {/* Gold-Rimmed Circular Social Icons */}
            {showSocialLinks && activeSocials.length > 0 && (
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                {activeSocials.map(({ key, label, url, icon: Icon }) => (
                  <a
                    key={key}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    title={label}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-[#d9ba80]/45 bg-white/[0.04] text-[#ecd6aa] hover:border-[#ecd6aa] hover:bg-[#d9ba80]/20 hover:text-white hover:-translate-y-0.5 transition-all"
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* ─── Center Column: Dynamic Categories with Subtle Chevron Arrows ─── */}
          {showCategories && categoryLinks.length > 0 && (
            <div className="md:col-span-3 lg:col-span-4 md:pl-2">
              <h4 className="text-[11px] font-semibold uppercase tracking-[0.24em] text-white/95">
                {footerConfig.categoriesTitle || 'Categories'}
              </h4>
              <div className="mt-2.5 mb-5 h-[1.5px] w-7 rounded-full bg-gradient-to-r from-[#e5c585] to-[#b8924d]" />

              <ul
                className={
                  categoryLinks.length > 8
                    ? 'grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 max-w-[340px]'
                    : 'space-y-2.5 max-w-[235px]'
                }
              >
                {categoryLinks.map((cat) => (
                  <li key={cat.id}>
                    <Link
                      to={cat.path}
                      onClick={scrollToTop}
                      className="group flex items-center justify-between gap-4 text-[13px] text-white/80 hover:text-white transition-colors"
                    >
                      <span className="truncate group-hover:text-[#f2ddb2] transition-colors">
                        {cat.name}
                      </span>
                      <HiChevronRight className="h-3.5 w-3.5 shrink-0 text-white/55 group-hover:text-[#e5c585] group-hover:translate-x-0.5 transition-all" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* ─── Center-Right Column: Concierge & Store + CTA Pill ─── */}
          {hasConciergeContent(showContactInfo, showAppLinks, playStoreUrl, appStoreUrl) && (
            <div className="md:col-span-4 lg:col-span-4">
              <h4 className="text-[11px] font-semibold uppercase tracking-[0.24em] text-white/95">
                Concierge &amp; Store
              </h4>
              <div className="mt-2.5 mb-5 h-[1.5px] w-7 rounded-full bg-gradient-to-r from-[#e5c585] to-[#b8924d]" />

              {showContactInfo && (
                <>
                  <p className="text-[12.5px] leading-relaxed text-white/75 max-w-[275px]">
                    Bespoke guidance on carat, cut &amp; sizing from our jewellery specialists.
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-2.5">
                    <Link
                      to="/contact-us"
                      onClick={scrollToTop}
                      className="inline-flex items-center gap-2 rounded-full border border-[#d9ba80]/45 bg-[#3c2254]/70 backdrop-blur-sm px-5 py-2 text-[12.5px] font-medium text-white shadow-sm hover:border-[#ecd6aa] hover:bg-[#d9ba80]/20 transition-all"
                    >
                      <HiOutlineMail className="h-4 w-4 text-[#e8ca8a]" />
                      <span>Contact Us</span>
                    </Link>

                    {whatsappUrl && (
                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-4 py-2 text-[12px] font-medium text-emerald-100 hover:bg-emerald-500/28 hover:text-white transition"
                      >
                        <FaWhatsapp className="h-3.5 w-3.5" />
                        <span>WhatsApp</span>
                      </a>
                    )}
                  </div>

                  {(phone || email || storeAddress) && (
                    <div className="mt-4 space-y-1.5 text-[11.5px] text-white/65">
                      {phone && (
                        <a
                          href={`tel:${phone}`}
                          className="flex items-center gap-2 hover:text-[#f2ddb2] transition"
                        >
                          <HiOutlinePhone className="h-3.5 w-3.5 text-[#d9ba80]/80 shrink-0" />
                          <span>{phone}</span>
                        </a>
                      )}
                      {email && (
                        <a
                          href={`mailto:${email}`}
                          className="flex items-center gap-2 hover:text-[#f2ddb2] transition break-all"
                        >
                          <HiOutlineMail className="h-3.5 w-3.5 text-[#d9ba80]/80 shrink-0" />
                          <span>{email}</span>
                        </a>
                      )}
                      {storeAddress && (
                        <div className="flex items-start gap-2 leading-relaxed">
                          <HiOutlineLocationMarker className="h-3.5 w-3.5 mt-0.5 text-[#d9ba80]/80 shrink-0" />
                          <span className="whitespace-pre-line">{storeAddress}</span>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}

              {showAppLinks && (playStoreUrl || appStoreUrl) && (
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {playStoreUrl && (
                    <a
                      href={normalizeExternalHref(playStoreUrl)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-black/35 px-3 py-1.5 hover:border-[#d9ba80]/60 transition"
                    >
                      <span className="text-[11px] font-medium text-white">Google Play</span>
                    </a>
                  )}
                  {appStoreUrl && (
                    <a
                      href={normalizeExternalHref(appStoreUrl)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-black/35 px-3 py-1.5 hover:border-[#d9ba80]/60 transition"
                    >
                      <span className="text-[11px] font-medium text-white">App Store</span>
                    </a>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Optional Admin Policy / Explore Links Strip (preserved dynamically if configured) */}
        {extraQuickLinks.length > 0 && (
          <div className="mt-7 pt-4 border-t border-white/10 lg:pr-[340px] xl:pr-[410px] flex flex-wrap items-center gap-x-5 gap-y-2">
            {extraQuickLinks.map(renderPolicyLinkItem)}
          </div>
        )}

        {/* ─── Bottom Hairline + Copyright + Certification Pills + Payment Logos + Top Button ─── */}
        <div className="mt-8 border-t border-[#e5c585]/22 pt-5 flex flex-col md:flex-row items-center justify-between gap-4 text-[11.5px] text-white/75">
          {/* Left: Copyright */}
          <div className="text-center md:text-left tracking-wide">
            {copyrightLabel}
          </div>

          {/* Right: Certifications + Payment Marks */}
          <div className="flex flex-wrap items-center justify-center md:justify-end gap-2.5 sm:gap-3 lg:pr-12">
            {showPaymentBadges && (
              <>
                {/* IGI Certified Pill */}
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/[0.04] px-3.5 py-1.5 text-[11px] font-medium tracking-wide text-white/90">
                  <HiOutlineShieldCheck className="h-3.5 w-3.5 text-white/85" />
                  <span>IGI Certified</span>
                </span>

                {/* BIS Hallmarked Pill */}
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/[0.04] px-3.5 py-1.5 text-[11px] font-medium tracking-wide text-white/90">
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    className="h-3.5 w-3.5 text-white/85"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M12 4L3 19h18L12 4z" />
                    <path d="M8.5 14.5h7" />
                  </svg>
                  <span>BIS Hallmarked</span>
                </span>

                {/* Payment Marks: VISA, Mastercard, UPI */}
                <div className="flex items-center gap-3 pl-1">
                  {/* VISA */}
                  <span className="font-sans text-[14px] font-extrabold italic tracking-tight text-white/90">
                    VISA
                  </span>

                  {/* Mastercard Overlapping Circles */}
                  <svg
                    aria-label="Mastercard"
                    viewBox="0 0 36 22"
                    className="h-5 w-auto"
                  >
                    <circle cx="13" cy="11" r="8" fill="#EB001B" />
                    <circle cx="23" cy="11" r="8" fill="#F79E1B" fillOpacity="0.92" />
                  </svg>

                  {/* UPI */}
                  <span className="inline-flex items-center gap-0.5 font-sans text-[13px] font-extrabold italic tracking-tight text-white/90">
                    <span>UPI</span>
                    <svg viewBox="0 0 12 14" className="h-3.5 w-2.5" aria-hidden="true">
                      <path d="M2 1l6 6-6 6" fill="none" stroke="#F79E1B" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                      <path d="M6 1l5 6-5 6" fill="none" stroke="#16A34A" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Floating Scroll-to-Top when scrolled far down above the footer */}
      {showScrollTop && (
        <button
          type="button"
          onClick={scrollToTop}
          aria-label="Back to top"
          title="Back to top"
          className={`fixed ${scrollTopClass} z-40 flex h-10 w-10 items-center justify-center rounded-full border border-[#d9ba80]/70 bg-[#26113a]/95 text-white shadow-lg backdrop-blur-sm hover:bg-[#3a1a55] hover:scale-105 transition cursor-pointer`}
        >
          <HiChevronUp className="h-5 w-5" />
        </button>
      )}
    </footer>
  );
}

function hasConciergeContent(showContactInfo, showAppLinks, playStoreUrl, appStoreUrl) {
  return Boolean(showContactInfo || (showAppLinks && (playStoreUrl || appStoreUrl)));
}
