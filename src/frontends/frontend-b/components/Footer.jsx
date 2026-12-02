import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  HiChevronUp,
  HiOutlineArrowRight,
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
import { categoriesAPI, newsletterAPI } from '../../../shared/api/services';
import { resolveWhatsAppNumber } from '../utils/media';

const SOCIAL_ITEMS = [
  { key: 'instagram', label: 'Instagram', icon: FaInstagram },
  { key: 'facebook', label: 'Facebook', icon: FaFacebookF },
  { key: 'youtube', label: 'YouTube', icon: FaYoutube },
  { key: 'pinterest', label: 'Pinterest', icon: FaPinterestP },
  { key: 'twitter', label: 'X (Twitter)', icon: FaXTwitter },
  { key: 'linkedin', label: 'LinkedIn', icon: FaLinkedinIn },
  { key: 'whatsapp', label: 'WhatsApp', icon: FaWhatsapp },
];

const DEFAULT_BRAND_LINKS = [
  { name: 'All Jewellery', path: '/shop' },
  { name: 'Bespoke Design Studio', path: '/custom-design' },
  { name: 'Locate Our Store', path: '/stores' },
  { name: 'Gift Ideas', path: '/shop?tag=gifts' },
];

const DEFAULT_SUPPORT_LINKS = [
  { name: 'Contact Us', path: '/contact-us' },
  { name: 'Book An Appointment', path: '/stores' },
  { name: 'Certified Diamond Care', path: '/shop' },
  { name: 'Lifetime Exchange & Buyback', path: '/shop' },
  { name: 'Insured Pan-India Delivery', path: '/shop' },
];

const DEFAULT_POLICY_LINKS = [
  { name: 'Privacy Policy', path: '/shop' },
  { name: 'Terms & Conditions', path: '/shop' },
  { name: 'Shipping & Return Policy', path: '/shop' },
  { name: 'IGI & BIS Certification', path: '/shop' },
];

function BotanicalSparkleCorner({ className = '' }) {
  return (
    <svg
      viewBox="0 0 180 140"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    >
      <path
        d="M16 18C48 26 74 44 96 68C116 90 132 104 162 114"
        stroke="rgba(255,255,255,0.48)"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <path
        d="M44 30C40 16 48 8 60 12C64 24 54 32 44 30Z"
        stroke="rgba(255,255,255,0.5)"
        strokeWidth="1.1"
      />
      <path
        d="M74 48C86 34 98 34 102 46C92 56 80 56 74 48Z"
        stroke="rgba(255,255,255,0.5)"
        strokeWidth="1.1"
      />
      <path
        d="M104 76C100 62 110 54 122 58C124 70 116 78 104 76Z"
        stroke="rgba(255,255,255,0.45)"
        strokeWidth="1.1"
      />
      <path
        d="M128 96C140 84 152 84 156 96C144 106 134 104 128 96Z"
        stroke="rgba(255,255,255,0.45)"
        strokeWidth="1.1"
      />
      <g className="fb-star-twinkle">
        <path
          d="M132 22L135 30L143 33L135 36L132 44L129 36L121 33L129 30L132 22Z"
          stroke="rgba(255,255,255,0.8)"
          strokeWidth="1"
          fill="rgba(255,255,255,0.2)"
        />
      </g>
      <g className="fb-star-twinkle" style={{ animationDelay: '1.3s' }}>
        <path
          d="M28 74L30 79L35 81L30 83L28 88L26 83L21 81L26 79L28 74Z"
          stroke="rgba(255,255,255,0.7)"
          strokeWidth="1"
          fill="rgba(255,255,255,0.16)"
        />
      </g>
      <circle cx="92" cy="18" r="1.5" fill="rgba(255,255,255,0.6)" />
      <circle cx="158" cy="58" r="1.5" fill="rgba(255,255,255,0.5)" />
    </svg>
  );
}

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
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribing, setSubscribing] = useState(false);

  const hasProvidedCategories = Array.isArray(categories) && categories.length > 0;

  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 300);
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
  const showStores = storeSettings?.store?.showOnStorefront !== false;

  const showCategories = footerConfig.showCategories !== false;
  const showContactInfo = footerConfig.showContactInfo !== false;
  const showSocialLinks = footerConfig.showSocialLinks !== false;
  const showNewsletter = footerConfig.showNewsletter !== false;
  const showAppLinks = footerConfig.showAppLinks !== false;
  const showPaymentBadges = footerConfig.showPaymentBadges !== false;

  const brandName = String(business.companyName || 'NEIRAH').trim();
  const brandInitials =
    brandName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || '')
      .join('') || 'N';
  const logoUrl = String(storeSettings?.logoImage?.url || '').trim();
  const phone = String(business.mobileNumber || '').trim();
  const email = String(business.emailAddress || '').trim();
  const storeAddress = String(business.storeAddress || '').trim();
  const country = String(business.countryOfOrigin || 'India').trim();
  const playStoreUrl = String(business.playStoreUrl || '').trim();
  const appStoreUrl = String(business.appStoreUrl || '').trim();
  const whatsappRaw = String(storeSettings?.socialMedia?.whatsapp || '').trim();
  const whatsappUrl = /^https?:\/\//i.test(whatsappRaw)
    ? whatsappRaw
    : `https://api.whatsapp.com/send?phone=${resolveWhatsAppNumber(storeSettings)}&text=${encodeURIComponent(
        `Hello ${brandName} Concierge! I would like to inquire about your jewellery.`
      )}&type=phone_number&app_absent=0`;

  const tagline =
    String(footerConfig.tagline || '').trim() ||
    'Fine lab-grown & natural diamond jewellery crafted with ethical precision.';

  const copyrightLabel =
    String(footerConfig.copyrightText || '').trim() ||
    `${brandName} © ${new Date().getFullYear()} · Crafted in ${country}`;

  const filterConfiguredLinks = (list = []) =>
    (Array.isArray(list) ? list : []).filter(
      (item) =>
        item &&
        item.status !== 'inactive' &&
        String(item.name || '').trim() &&
        String(item.path || '').trim() &&
        (showStores || !/^\/?stores\/?$/i.test(String(item.path).trim()))
    );

  const brandLinks = useMemo(() => {
    const configured = filterConfiguredLinks(storeSettings?.footerLinks?.brand);
    if (configured.length > 0) return configured;
    return showStores
      ? DEFAULT_BRAND_LINKS
      : DEFAULT_BRAND_LINKS.filter((l) => l.path !== '/stores');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeSettings?.footerLinks?.brand, showStores]);

  const supportLinks = useMemo(() => {
    const configured = filterConfiguredLinks(storeSettings?.footerLinks?.support);
    if (configured.length > 0) return configured;
    return showStores
      ? DEFAULT_SUPPORT_LINKS
      : DEFAULT_SUPPORT_LINKS.filter((l) => l.path !== '/stores');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeSettings?.footerLinks?.support, showStores]);

  const policyLinks = useMemo(() => {
    const configured = filterConfiguredLinks(storeSettings?.footerLinks?.policies);
    return configured.length > 0 ? configured : DEFAULT_POLICY_LINKS;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeSettings?.footerLinks?.policies]);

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
      if (url) {
        acc.push({ ...item, url: normalizeExternalHref(url) });
      }
      return acc;
    }, []);
  }, [storeSettings?.socialMedia]);

  const hasAppButtons = showAppLinks && Boolean(playStoreUrl || appStoreUrl);

  const handleNewsletterSubmit = async (e) => {
    e.preventDefault();
    const cleaned = newsletterEmail.trim();
    if (!cleaned || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
      toast.error('Please enter a valid email address.');
      return;
    }
    try {
      setSubscribing(true);
      await newsletterAPI.subscribe({ email: cleaned });
      toast.success(`Subscribed! Welcome to ${brandName}.`);
      setNewsletterEmail('');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not subscribe right now.');
    } finally {
      setSubscribing(false);
    }
  };

  const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  const renderLinkItem = (item, idx) => {
    const href = normalizeExternalHref(item.path || '/shop');
    const isExternal = /^(https?:\/\/|mailto:|tel:)/i.test(href);
    return (
      <li key={`${item.name}-${idx}`}>
        {isExternal ? (
          <a
            href={href}
            target={href.startsWith('http') ? '_blank' : undefined}
            rel="noreferrer"
            className="fb-footer-link text-[12px] text-white/75 hover:text-white transition"
          >
            {item.name}
          </a>
        ) : (
          <Link
            to={href}
            onClick={scrollToTop}
            className="fb-footer-link text-[12px] text-white/75 hover:text-white transition"
          >
            {item.name}
          </Link>
        )}
      </li>
    );
  };

  return (
    <footer className="fb-aurora-footer text-white border-t border-white/10">
      {/* Animated Silky Aurora Light Beams */}
      <div className="fb-aurora-beam-1" />
      <div className="fb-aurora-beam-2" />

      {/* Top-Left & Bottom-Right Floating Botanical Illustrations */}
      <BotanicalSparkleCorner className="fb-botanical-float absolute left-2 top-3 h-24 w-32 sm:h-32 sm:w-44 opacity-60" />
      <BotanicalSparkleCorner className="fb-botanical-float absolute right-2 bottom-12 h-24 w-32 sm:h-32 sm:w-44 rotate-180 opacity-60" />

      <div className="relative z-10 mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12 pt-12 sm:pt-14 pb-8">
        {/* ─── Top Editorial Brand & Newsletter Banner ─── */}
        <div className="rounded-2xl border border-white/12 bg-white/[0.04] backdrop-blur-md p-5 sm:p-7 mb-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="max-w-xl space-y-2.5">
            <Link to="/" onClick={scrollToTop} className="inline-flex items-center gap-3">
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt={brandName}
                  className="h-8 sm:h-9 w-auto object-contain brightness-0 invert"
                />
              ) : (
                <span className="fb-brand-font text-2xl sm:text-[26px] tracking-[0.28em] font-semibold text-white">
                  {brandName}
                </span>
              )}
            </Link>
            <p className="text-xs sm:text-[13px] leading-relaxed text-white/75">
              {tagline}
            </p>
            {showSocialLinks && activeSocials.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {activeSocials.map(({ key, label, url, icon: Icon }) => (
                  <a
                    key={key}
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={label}
                    title={label}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-white/[0.06] text-white/85 hover:border-white/55 hover:bg-white/15 hover:text-white transition"
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </a>
                ))}
              </div>
            )}
          </div>

          {showNewsletter && (
            <div className="w-full lg:max-w-md">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.22em] text-[#d9d0ff]">
                Join Our Inner Circle
              </p>
              <p className="mt-1 text-xs text-white/70">
                Receive private previews, festive launches &amp; bespoke care notes.
              </p>
              <form onSubmit={handleNewsletterSubmit} className="mt-3 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <input
                  type="email"
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="Enter your email address"
                  aria-label="Email address for newsletter"
                  className="h-10 flex-1 min-w-0 rounded-full border border-white/20 bg-white/[0.08] px-4 text-sm sm:text-xs text-white placeholder:text-white/50 focus:border-white/60 focus:bg-white/[0.12] focus:outline-none transition"
                />
                <button
                  type="submit"
                  disabled={subscribing}
                  className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-full bg-white px-5 text-xs font-semibold text-[#241b52] hover:bg-[#eae8ff] disabled:opacity-60 transition cursor-pointer"
                >
                  <span>{subscribing ? 'Joining…' : 'Subscribe'}</span>
                  <HiOutlineArrowRight className="h-3.5 w-3.5" />
                </button>
              </form>
            </div>
          )}
        </div>

        {/* ─── Main Directory Columns ─── */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-12 gap-x-6 sm:gap-x-8 gap-y-8 sm:gap-y-9">
          {/* Column 1: Explore / Brand Links */}
          <div className="lg:col-span-2">
            <h4 className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white mb-4">
              {footerConfig.brandTitle || 'Explore'}
            </h4>
            <ul className="space-y-2.5">{brandLinks.map(renderLinkItem)}</ul>
          </div>

          {/* Column 2: Customer Care / Support */}
          <div className="lg:col-span-2">
            <h4 className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white mb-4">
              {footerConfig.supportTitle || 'Customer Care'}
            </h4>
            <ul className="space-y-2.5">{supportLinks.map(renderLinkItem)}</ul>
          </div>

          {/* Column 3: Dynamic Categories from Category Lookup API */}
          {showCategories && categoryLinks.length > 0 && (
            <div className="col-span-2 sm:col-span-3 md:col-span-2 lg:col-span-3">
              <h4 className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white mb-4">
                {footerConfig.categoriesTitle || 'Categories'}
              </h4>
              <ul
                className={
                  categoryLinks.length > 6
                    ? 'grid grid-cols-2 gap-x-5 gap-y-2.5'
                    : 'space-y-2.5'
                }
              >
                {categoryLinks.map((cat) => (
                  <li key={cat.id} className="min-w-0">
                    <Link
                      to={cat.path}
                      onClick={scrollToTop}
                      className="fb-footer-link text-[12px] text-white/75 hover:text-white transition truncate max-w-full"
                    >
                      {cat.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Column 4: Policies & Legal */}
          <div className="col-span-2 sm:col-span-1 lg:col-span-2">
            <h4 className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white mb-4">
              {footerConfig.policiesTitle || 'Our Policies'}
            </h4>
            <ul className="space-y-2.5">{policyLinks.map(renderLinkItem)}</ul>
          </div>

          {/* Column 5: Concierge Contact + Mobile Apps */}
          {(showContactInfo || hasAppButtons) && (
            <div className="col-span-2 sm:col-span-2 md:col-span-2 lg:col-span-3">
              <h4 className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white mb-4">
                Concierge &amp; Store
              </h4>

              {showContactInfo && (
                <div className="space-y-2.5 text-[12px] text-white/80">
                  {phone && (
                    <a
                      href={`tel:${phone}`}
                      className="flex items-center gap-2.5 hover:text-white transition"
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/[0.06]">
                        <HiOutlinePhone className="h-3.5 w-3.5" />
                      </span>
                      <span>{phone}</span>
                    </a>
                  )}
                  {email && (
                    <a
                      href={`mailto:${email}`}
                      className="flex items-center gap-2.5 hover:text-white transition break-all"
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/[0.06]">
                        <HiOutlineMail className="h-3.5 w-3.5" />
                      </span>
                      <span>{email}</span>
                    </a>
                  )}
                  {storeAddress && (
                    <div className="flex items-start gap-2.5 leading-relaxed text-white/75">
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/[0.06]">
                        <HiOutlineLocationMarker className="h-3.5 w-3.5" />
                      </span>
                      <span className="whitespace-pre-line">{storeAddress}</span>
                    </div>
                  )}
                  <div className="rounded-xl border border-white/12 bg-white/[0.04] p-3.5 text-[11.5px] text-white/80 space-y-2.5">
                    <p className="leading-snug text-white/75">
                      Need help choosing carat, cut, or sizing? Reach our concierge directly.
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      <Link
                        to="/contact-us"
                        onClick={scrollToTop}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-white hover:text-[#241b52] transition"
                      >
                        <HiOutlineMail className="h-3.5 w-3.5" />
                        <span>Contact Us</span>
                      </Link>
                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/35 bg-emerald-500/15 px-3 py-1.5 text-[11px] font-semibold text-emerald-100 hover:bg-emerald-500/30 hover:text-white transition"
                      >
                        <FaWhatsapp className="h-3.5 w-3.5" />
                        <span>WhatsApp</span>
                      </a>
                    </div>
                  </div>
                </div>
              )}

              {hasAppButtons && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {playStoreUrl && (
                    <a
                      href={normalizeExternalHref(playStoreUrl)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-black/40 px-3 py-1.5 text-[11px] font-semibold text-white hover:border-white/50 transition"
                    >
                      Google Play
                    </a>
                  )}
                  {appStoreUrl && (
                    <a
                      href={normalizeExternalHref(appStoreUrl)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-black/40 px-3 py-1.5 text-[11px] font-semibold text-white hover:border-white/50 transition"
                    >
                      App Store
                    </a>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* ─── Bottom Rule + Copyright / Centered Monogram / Assurance & Payment Chips ─── */}
        <div className="mt-10 border-t border-white/15 pt-6 flex flex-col lg:flex-row items-center justify-between gap-4 text-[11px] text-white/75">
          <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2.5">
            <span>{copyrightLabel}</span>
          </div>

          <Link
            to="/"
            onClick={scrollToTop}
            aria-label={brandName}
            className="fb-brand-font flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/35 bg-white/[0.06] text-sm font-semibold tracking-wider text-white hover:border-white hover:bg-white/15 transition"
          >
            {brandInitials}
          </Link>

          {showPaymentBadges ? (
            <div className="flex flex-wrap items-center justify-center lg:justify-end gap-1.5">
              {[
                { label: 'IGI Certified', icon: true },
                { label: 'BIS Hallmarked' },
                { label: 'Visa' },
                { label: 'Mastercard' },
                { label: 'UPI' },
              ].map((badge) => (
                <span
                  key={badge.label}
                  className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/[0.06] px-2.5 py-1 text-[10px] font-semibold tracking-wider text-white/85"
                >
                  {badge.icon && <HiOutlineShieldCheck className="h-3 w-3 text-[#d9d0ff]" />}
                  {badge.label}
                </span>
              ))}
            </div>
          ) : (
            <div className="hidden lg:block w-32" />
          )}
        </div>
      </div>

      {showScrollTop && (
        <button
          type="button"
          onClick={scrollToTop}
          aria-label="Scroll to top"
          title="Back to top"
          className={`fixed ${scrollTopClass} z-40 flex h-10 w-10 items-center justify-center rounded-full border border-[#241b52]/80 bg-white text-[#241b52] shadow-md hover:bg-[#eae8ff] hover:scale-105 transition cursor-pointer`}
        >
          <HiChevronUp className="h-5 w-5" />
        </button>
      )}
    </footer>
  );
}
