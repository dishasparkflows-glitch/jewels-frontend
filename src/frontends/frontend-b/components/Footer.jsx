import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  HiArrowRight,
  HiChevronUp,
  HiOutlineLocationMarker,
  HiOutlineMail,
  HiOutlinePhone,
  HiOutlineShieldCheck,
  HiOutlineSparkles,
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
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribing, setSubscribing] = useState(false);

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
  const showPaymentBadges = footerConfig.showPaymentBadges !== false;

  const brandName = String(business.companyName || 'NEIRAH').trim();
  const brandSubtitle = String(footerConfig.brandSubtitle || 'FINE ATELIER & BESPOKE DIAMONDS').trim();
  const brandTagline = String(
    footerConfig.brandTagline ||
      'Ethically crafted fine jewellery and bespoke diamond artistry designed to celebrate every milestone.'
  ).trim();
  const phone = String(business.mobileNumber || '').trim();
  const email = String(business.emailAddress || '').trim();
  const address = String(business.storeAddress || '').trim();
  const socialMedia = storeSettings?.socialMedia || EMPTY_OBJECT;

  const categoryLinks = useMemo(() => {
    if (!showCategories) return [];
    const seen = new Set();
    return (Array.isArray(effectiveCategories) ? effectiveCategories : [])
      .filter((c) => c && c.name && !seen.has(String(c.name).toLowerCase()) && seen.add(String(c.name).toLowerCase()))
      .slice(0, 6)
      .map((cat) => ({
        label: cat.name,
        to: `/shop?category=${encodeURIComponent(cat.slug || cat._id)}`,
      }));
  }, [effectiveCategories, showCategories]);

  const learnLinks = useMemo(() => {
    const base = [
      { label: 'All Jewellery', to: '/shop' },
      { label: 'Custom Design Atelier', to: '/custom-design' },
      { label: 'My Orders & Tracking', to: '/profile?tab=orders' },
      { label: 'Saved Wishlist', to: '/wishlist' },
      { label: 'Contact Concierge', to: '/contact-us' },
    ];
    if (showStores) {
      base.splice(2, 0, { label: 'Boutique Locator', to: '/stores' });
    }
    return base;
  }, [showStores]);

  const whatsappNum = resolveWhatsAppNumber(storeSettings);
  const socialLinks = useMemo(() => {
    if (!showSocialLinks) return [];
    return SOCIAL_ITEMS.map((item) => {
      let href = String(socialMedia?.[item.key] || '').trim();
      if (!href && item.key === 'whatsapp' && whatsappNum) {
        href = `https://wa.me/${whatsappNum}`;
      }
      return { ...item, href: normalizeExternalHref(href) };
    }).filter((item) => Boolean(item.href));
  }, [showSocialLinks, socialMedia, whatsappNum]);

  const trustPillars = useMemo(
    () => [
      'IGI / GIA Certified',
      'BIS Hallmarked Gold',
      'Insured Express Shipping',
      'Lifetime Exchange',
    ],
    []
  );

  const customColumns = useMemo(() => {
    const cols = Array.isArray(footerConfig.columns) ? footerConfig.columns : [];
    return cols.filter((col) => col && Array.isArray(col.links) && col.links.length > 0).slice(0, 2);
  }, [footerConfig.columns]);

  const handleSubscribe = useCallback(
    async (e) => {
      e.preventDefault();
      const trimmed = String(newsletterEmail || '').trim();
      if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
        toast.error('Please enter a valid email address');
        return;
      }
      setSubscribing(true);
      try {
        await newsletterAPI.subscribe({ email: trimmed });
        toast.success('Welcome to the Inner Circle.');
        setNewsletterEmail('');
      } catch (err) {
        const msg = err?.response?.data?.message || 'Unable to subscribe right now';
        toast.error(msg);
      } finally {
        setSubscribing(false);
      }
    },
    [newsletterEmail]
  );

  return (
    <footer
      className="fc-indigo-stage transition-colors"
      style={{ color: 'var(--fc-footer-text, #d9d6eb)' }}
    >
      {/* Main Editorial Footer Body */}
      <div className="mx-auto max-w-[1440px] px-4 sm:px-8 lg:px-12 pt-10 sm:pt-14 pb-16 sm:pb-12">
        <div className="grid grid-cols-1 gap-8 sm:gap-10 md:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          {/* Brand Column (4 cols) */}
          <div className="lg:col-span-4 space-y-4 sm:space-y-5 pr-12 sm:pr-0">
            <div>
              <Link
                to="/"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="fc-serif text-2xl sm:text-3xl font-medium tracking-[0.18em] text-current"
              >
                {brandName}
              </Link>
              <p className="mt-1.5 text-[10px] font-medium uppercase tracking-[0.24em] text-current opacity-75">
                {brandSubtitle}
              </p>
            </div>

            <p className="max-w-sm text-xs sm:text-[13px] leading-relaxed text-current opacity-90 font-light">
              {brandTagline}
            </p>

            {showContactInfo && (phone || email || address) && (
              <div className="space-y-2 pt-1 text-xs text-current opacity-85">
                {address && (
                  <p className="flex items-start gap-2.5 leading-relaxed">
                    <HiOutlineLocationMarker className="mt-0.5 h-4 w-4 shrink-0 text-current opacity-80" />
                    <span>{address}</span>
                  </p>
                )}
                {phone && (
                  <p className="flex items-center gap-2.5">
                    <HiOutlinePhone className="h-4 w-4 shrink-0 text-current opacity-80" />
                    <a href={`tel:${phone}`} className="hover:opacity-100 transition">
                      {phone}
                    </a>
                  </p>
                )}
                {email && (
                  <p className="flex items-center gap-2.5">
                    <HiOutlineMail className="h-4 w-4 shrink-0 text-current opacity-80" />
                    <a href={`mailto:${email}`} className="hover:opacity-100 transition">
                      {email}
                    </a>
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Explore / Learn (2 cols) */}
          <div className="lg:col-span-2 space-y-4">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-current opacity-95">
              Learn
            </h3>
            <ul className="space-y-2.5 text-xs sm:text-[13px] text-current opacity-80">
              {learnLinks.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                    className="hover:opacity-100 hover:translate-x-0.5 inline-block transition-all"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Collections / Categories (2 cols) */}
          <div className="lg:col-span-2 space-y-4">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-current opacity-95">
              {customColumns[0]?.title || 'Collections'}
            </h3>
            <ul className="space-y-2.5 text-xs sm:text-[13px] text-current opacity-80">
              {customColumns[0]?.links?.length
                ? customColumns[0].links.slice(0, 6).map((lnk, idx) => (
                    <li key={lnk._id || idx}>
                      <Link
                        to={normalizeExternalHref(lnk.url || lnk.path || '/shop')}
                        className="hover:opacity-100 inline-block transition"
                      >
                        {lnk.label || lnk.title}
                      </Link>
                    </li>
                  ))
                : categoryLinks.map((item) => (
                    <li key={item.to}>
                      <Link
                        to={item.to}
                        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                        className="hover:opacity-100 hover:translate-x-0.5 inline-block transition-all"
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
            </ul>
          </div>

          {/* Join the Inner Circle + Socials (4 cols) */}
          <div className="lg:col-span-4 space-y-5">
            <div>
              <h3 className="fc-serif text-xl sm:text-2xl font-normal text-current">
                Join the Inner Circle
              </h3>
              <p className="mt-1.5 text-xs text-current opacity-85 leading-relaxed">
                Receive private previews of new bespoke diamond releases, atelier invitations & seasonal privileges.
              </p>
            </div>

            <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="email"
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="Enter your email address"
                aria-label="Email address for Inner Circle"
                className="flex-1 rounded-full border border-current/25 bg-white/10 px-4 py-2.5 text-xs text-current placeholder:text-current/55 focus:border-current focus:bg-white/15 focus:outline-none transition"
              />
              <button
                type="submit"
                disabled={subscribing}
                style={{
                  backgroundColor: 'var(--fc-accent, #ffffff)',
                  color: 'var(--fc-accent-text, #2c2c54)',
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-current/20 px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] hover:opacity-90 disabled:opacity-60 transition cursor-pointer shrink-0"
              >
                <span>{subscribing ? 'Joining...' : 'Subscribe'}</span>
                <HiArrowRight className="h-3.5 w-3.5" />
              </button>
            </form>

            {socialLinks.length > 0 && (
              <div className="pt-1 space-y-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-current opacity-75">
                  Follow Us
                </p>
                <div className="flex flex-wrap items-center gap-2.5">
                  {socialLinks.map((item) => {
                    const Icon = item.icon;
                    return (
                      <a
                        key={item.key}
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={item.label}
                        title={item.label}
                        className="flex h-9 w-9 items-center justify-center rounded-full border border-current/20 bg-white/5 text-current opacity-85 hover:opacity-100 transition"
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </a>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Trust Bar */}
        {showPaymentBadges && (
          <div className="mt-12 border-t border-current/15 pt-7 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3 sm:gap-5">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-current opacity-80">
                <HiOutlineShieldCheck className="h-4 w-4" />
                Trusted Assurance
              </span>
              {trustPillars.map((pillar) => (
                <span
                  key={pillar}
                  className="inline-flex items-center gap-1.5 rounded-full border border-current/15 bg-white/5 px-3 py-1 text-[11px] text-current opacity-90"
                >
                  <HiOutlineSparkles className="h-3 w-3 text-current opacity-80" />
                  {pillar}
                </span>
              ))}
            </div>

            <div className="text-[11px] text-current opacity-75">
              {footerConfig.copyrightText ||
                `© ${new Date().getFullYear()} ${brandName}. All Rights Reserved.`}
            </div>
          </div>
        )}

        {!showPaymentBadges && (
          <div className="mt-10 border-t border-current/15 pt-6 text-center text-[11px] text-current opacity-75">
            {footerConfig.copyrightText ||
              `© ${new Date().getFullYear()} ${brandName}. All Rights Reserved.`}
          </div>
        )}
      </div>

      {/* Scroll To Top Floating Button */}
      {showScrollTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Scroll to top"
          className={`fixed z-40 flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-[#dcd8ea] bg-white/95 backdrop-blur-xs text-[#2c2c54] shadow-lg hover:bg-[#2c2c54] hover:text-white transition cursor-pointer ${scrollTopClass}`}
        >
          <HiChevronUp className="h-4 w-4 sm:h-5 sm:w-5" />
        </button>
      )}
    </footer>
  );
}
