import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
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
  const showStores = storeSettings?.featureFlags?.showStoreLocator !== false;

  const showCategories = footerConfig.showCategories !== false;
  const showContactInfo = footerConfig.showContactInfo !== false;
  const showSocialLinks = footerConfig.showSocialLinks !== false;
  const showAppLinks = footerConfig.showAppLinks !== false;
  const showPaymentBadges = footerConfig.showPaymentBadges !== false;

  const brandName = String(business.companyName || 'NEIRAH').trim();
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
    `${brandName} © ${new Date().getFullYear()} · Crafted in ${country}`;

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

  const hasAppButtons = showAppLinks && Boolean(playStoreUrl || appStoreUrl);
  const hasSocialColumn = showSocialLinks && activeSocials.length > 0;
  const hasContactColumn = Boolean(showContactInfo);
  const extraLinkColumnsCount =
    (brandLinks.length > 0 ? 1 : 0) +
    (supportLinks.length > 0 ? 1 : 0) +
    (policyLinks.length > 0 ? 1 : 0);
  const activeColumnCount =
    extraLinkColumnsCount +
    (showCategories && categoryLinks.length > 0 ? 1 : 0) +
    (hasContactColumn ? 1 : 0) +
    (hasSocialColumn ? 1 : 0) +
    (hasAppButtons ? 1 : 0);

  const isFourColBalanced = activeColumnCount === 4 && extraLinkColumnsCount === 0;
  const desktopGridClass = isFourColBalanced
    ? 'lg:grid-cols-12 lg:gap-x-10 xl:gap-x-12'
    : activeColumnCount > 0 && activeColumnCount <= 4
      ? {
          1: 'lg:grid-cols-1',
          2: 'lg:grid-cols-2 lg:gap-x-16',
          3: 'lg:grid-cols-3 lg:gap-x-14 xl:gap-x-20',
          4: 'lg:grid-cols-4 lg:gap-x-10 xl:gap-x-12',
        }[activeColumnCount]
      : 'lg:grid-cols-12 lg:gap-x-8 xl:gap-x-10';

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
      {/* Animated Silky Aurora Light Beams + Subtle Gold Accent Hairline */}
      <div className="h-px w-full bg-gradient-to-r from-transparent via-[#c89216]/45 to-transparent" />
      <div className="fb-aurora-beam-1" />
      <div className="fb-aurora-beam-2" />

      <div className="relative z-10 mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12 pt-11 sm:pt-14 pb-8">
        {/* ─── Main Directory Columns ─── */}
        <div className={`grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-x-8 gap-y-9 ${desktopGridClass}`}>
          {/* Column 1: Explore / Brand Links */}
          {brandLinks.length > 0 && (
            <div className={isFourColBalanced || activeColumnCount <= 4 ? 'lg:col-span-1' : 'lg:col-span-2'}>
              <h4 className="text-[10.5px] font-semibold uppercase tracking-[0.26em] text-[#cfc7ff] mb-4">
                {footerConfig.brandTitle || 'Explore'}
              </h4>
              <ul className="space-y-2.5">{brandLinks.map(renderLinkItem)}</ul>
            </div>
          )}

          {/* Column 2: Customer Care / Support */}
          {supportLinks.length > 0 && (
            <div className={isFourColBalanced || activeColumnCount <= 4 ? 'lg:col-span-1' : 'lg:col-span-2'}>
              <h4 className="text-[10.5px] font-semibold uppercase tracking-[0.26em] text-[#cfc7ff] mb-4">
                {footerConfig.supportTitle || 'Customer Care'}
              </h4>
              <ul className="space-y-2.5">{supportLinks.map(renderLinkItem)}</ul>
            </div>
          )}

          {/* Column 3: Dynamic Categories from Category Lookup API */}
          {showCategories && categoryLinks.length > 0 && (
            <div
              className={
                isFourColBalanced
                  ? 'lg:col-span-3'
                  : activeColumnCount <= 4
                    ? 'lg:col-span-1'
                    : 'lg:col-span-2'
              }
            >
              <h4 className="text-[10.5px] font-semibold uppercase tracking-[0.26em] text-[#cfc7ff] mb-4">
                {footerConfig.categoriesTitle || 'Categories'}
              </h4>
              <ul
                className={
                  categoryLinks.length > 8
                    ? 'inline-grid grid-cols-2 gap-x-8 gap-y-2.5'
                    : 'space-y-2.5'
                }
              >
                {categoryLinks.map((cat) => (
                  <li key={cat.id} className="min-w-0">
                    <Link
                      to={cat.path}
                      onClick={scrollToTop}
                      className="fb-footer-link text-[13px] text-white/80 hover:text-white transition truncate max-w-full"
                    >
                      {cat.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Column 4: Policies & Legal */}
          {policyLinks.length > 0 && (
            <div className={isFourColBalanced || activeColumnCount <= 4 ? 'lg:col-span-1' : 'lg:col-span-2'}>
              <h4 className="text-[10.5px] font-semibold uppercase tracking-[0.26em] text-[#cfc7ff] mb-4">
                {footerConfig.policiesTitle || 'Our Policies'}
              </h4>
              <ul className="space-y-2.5">{policyLinks.map(renderLinkItem)}</ul>
            </div>
          )}

          {/* Column 5: Concierge & Store */}
          {hasContactColumn && (
            <div
              className={`sm:col-span-2 md:col-span-2 ${
                isFourColBalanced
                  ? 'lg:col-span-4'
                  : activeColumnCount <= 4
                    ? 'lg:col-span-1'
                    : 'lg:col-span-3'
              }`}
            >
              <h4 className="text-[10.5px] font-semibold uppercase tracking-[0.26em] text-[#cfc7ff] mb-4">
                Concierge &amp; Store
              </h4>

              <div className="max-w-[340px] space-y-3 text-[13px] text-white/80">
                {phone && (
                  <a
                    href={`tel:${phone}`}
                    className="group flex items-center gap-3 hover:text-white transition"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.07] text-[#d9d0ff] group-hover:border-white/35 group-hover:bg-white/15 transition">
                      <HiOutlinePhone className="h-3.5 w-3.5" />
                    </span>
                    <span>{phone}</span>
                  </a>
                )}
                {email && (
                  <a
                    href={`mailto:${email}`}
                    className="group flex items-center gap-3 hover:text-white transition break-all"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.07] text-[#d9d0ff] group-hover:border-white/35 group-hover:bg-white/15 transition">
                      <HiOutlineMail className="h-3.5 w-3.5" />
                    </span>
                    <span>{email}</span>
                  </a>
                )}
                {storeAddress && (
                  <div className="flex items-start gap-3 leading-relaxed text-white/75">
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.07] text-[#d9d0ff]">
                      <HiOutlineLocationMarker className="h-3.5 w-3.5" />
                    </span>
                    <span className="text-xs leading-relaxed whitespace-pre-line">{storeAddress}</span>
                  </div>
                )}

                <div className="pt-2 space-y-2.5 border-t border-white/10">
                  <p className="text-[11.5px] leading-snug text-white/60">
                    Bespoke guidance on carat, cut &amp; sizing from our jewellery specialists.
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to="/contact-us"
                      onClick={scrollToTop}
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-[11px] font-semibold text-white hover:bg-white hover:text-[#241b52] transition"
                    >
                      <HiOutlineMail className="h-3.5 w-3.5" />
                      <span>Contact Us</span>
                    </Link>
                    {whatsappUrl && (
                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3.5 py-1.5 text-[11px] font-semibold text-emerald-100 hover:bg-emerald-500/30 hover:text-white transition"
                      >
                        <FaWhatsapp className="h-3.5 w-3.5" />
                        <span>WhatsApp</span>
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Column 6: Follow Us (Social Media Links) */}
          {hasSocialColumn && (
            <div
              className={
                isFourColBalanced
                  ? 'lg:col-span-2'
                  : activeColumnCount <= 4
                    ? 'lg:col-span-1'
                    : 'lg:col-span-2'
              }
            >
              <h4 className="text-[10.5px] font-semibold uppercase tracking-[0.26em] text-[#cfc7ff] mb-4">
                Follow Us
              </h4>
              <ul className="space-y-2.5">
                {activeSocials.map(({ key, label, url, icon: Icon }) => (
                  <li key={key}>
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={label}
                      className="group inline-flex items-center gap-2.5 text-[13px] text-white/80 hover:text-white transition"
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-[#d9d0ff] group-hover:border-[#d9d0ff]/60 group-hover:bg-white/15 group-hover:text-white transition">
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <span className="fb-footer-link">{label}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Column 7: Download Our Mobile App */}
          {hasAppButtons && (
            <div
              className={
                isFourColBalanced
                  ? 'lg:col-span-3'
                  : activeColumnCount <= 4
                    ? 'lg:col-span-1'
                    : 'lg:col-span-3'
              }
            >
              <h4 className="text-[10.5px] font-semibold uppercase tracking-[0.26em] text-[#cfc7ff] mb-4">
                Shop On The Go
              </h4>
              <p className="text-xs leading-relaxed text-white/65 mb-3.5 max-w-[240px]">
                Discover new launches, manage your wishlist &amp; track orders anytime on our mobile app.
              </p>
              <div className="flex flex-col gap-2.5">
                {playStoreUrl && (
                  <a
                    href={normalizeExternalHref(playStoreUrl)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-3 rounded-xl border border-white/20 bg-black/35 px-3.5 py-2 hover:border-white/50 hover:bg-black/55 transition w-fit min-w-[162px]"
                  >
                    <svg className="h-[19px] w-[19px] shrink-0" viewBox="0 0 512 512" aria-hidden="true">
                      <path fill="#410593" d="M92.1 40.7L276.8 225.5 92.1 410.3c-4.4-4.8-7.1-11.2-7.1-18.4V60.1c0-7.2 2.7-13.6 7.1-19.4z" />
                      <path fill="#00e5ff" d="M366.1 176.2L120.2 34.2c-7.9-4.5-17.3-4.3-24.9.4l181.5 181.5 89.3-40z" />
                      <path fill="#ff1053" d="M95.3 477.4c7.6 4.7 17 .4 24.9-4.1l245.9-142-89.3-39.9L95.3 477.4z" />
                      <path fill="#ffc200" d="M428.4 235.1l-62.3-36-79.3 56.9 79.3 56.9 62.3-36c11.6-6.7 18.6-18.8 18.6-32s-7-25.2-18.6-31.8z" />
                    </svg>
                    <div className="flex flex-col text-left">
                      <span className="text-[8px] font-medium uppercase tracking-wider text-white/65 leading-tight">
                        GET IT ON
                      </span>
                      <span className="text-xs font-semibold text-white leading-tight">
                        Google Play
                      </span>
                    </div>
                  </a>
                )}
                {appStoreUrl && (
                  <a
                    href={normalizeExternalHref(appStoreUrl)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-3 rounded-xl border border-white/20 bg-black/35 px-3.5 py-2 hover:border-white/50 hover:bg-black/55 transition w-fit min-w-[162px]"
                  >
                    <svg className="h-[19px] w-[19px] shrink-0 fill-current text-white" viewBox="0 0 384 512" aria-hidden="true">
                      <path d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 52.3-13.7 69.5-34.3z" />
                    </svg>
                    <div className="flex flex-col text-left">
                      <span className="text-[8px] font-medium uppercase tracking-wider text-white/65 leading-tight">
                        DOWNLOAD ON THE
                      </span>
                      <span className="text-xs font-semibold text-white leading-tight">
                        App Store
                      </span>
                    </div>
                  </a>
                )}
              </div>
            </div>
          )}
        </div>

        {/* ─── Bottom Rule + Copyright / Brand Wordmark / Assurance & Payment Chips ─── */}
        <div className="mt-11 border-t border-white/10 pt-6 flex flex-col lg:grid lg:grid-cols-[1fr_auto_1fr] items-center gap-4 text-[11px] text-white/65">
          <div className="flex flex-wrap items-center justify-center lg:justify-start lg:justify-self-start gap-2.5">
            <span>{copyrightLabel}</span>
          </div>

          <Link
            to="/"
            onClick={scrollToTop}
            aria-label={brandName}
            className="inline-flex items-center justify-self-center gap-3 text-white/90 hover:text-white transition"
          >
            <span className="hidden sm:block h-px w-6 bg-white/25" />
            <span className="fb-brand-font text-sm sm:text-base font-medium tracking-[0.32em] uppercase">
              {brandName}
            </span>
            <span className="hidden sm:block h-px w-6 bg-white/25" />
          </Link>

          {showPaymentBadges ? (
            <div className="flex flex-wrap items-center justify-center lg:justify-end lg:justify-self-end gap-1.5">
              {[
                { label: 'IGI Certified', icon: true },
                { label: 'BIS Hallmarked' },
                { label: 'Visa' },
                { label: 'Mastercard' },
                { label: 'UPI' },
              ].map((badge) => (
                <span
                  key={badge.label}
                  className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-white/[0.04] px-2.5 py-1 text-[10px] font-medium tracking-wider text-white/75"
                >
                  {badge.icon && <HiOutlineShieldCheck className="h-3 w-3 text-[#cfc7ff]" />}
                  {badge.label}
                </span>
              ))}
            </div>
          ) : (
            <div className="hidden lg:block" />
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
