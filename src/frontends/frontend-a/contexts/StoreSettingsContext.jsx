import { createContext, useContext, useEffect, useMemo, useState, useCallback, useRef } from 'react';
import { commonAPI } from '../../../shared/api/services';

/* eslint-disable react/prop-types */

export const defaultStoreSettingsValue = {
  settings: {},
  topAnnouncement: {
    isEnabled: false,
    displayDirection: 'horizontal',
    autoplayInterval: 4000,
    items: [],
  },
  websiteConfig: null,
  categories: [],
  instagramPosts: [],
  reviews: [],
  currencies: [],
  defaultCurrency: null,
  revision: 0,
  theme: null,
  themeStyle: {},
  loading: false,
  refreshBootstrap: async () => null,
};

const StoreSettingsContext = createContext(defaultStoreSettingsValue);
const BOOTSTRAP_STORAGE_KEY = 'neirah_storefront_bootstrap_v8';

// Clear legacy cached bootstrap versions that may contain stale settings
if (typeof window !== 'undefined') {
  try {
    sessionStorage.removeItem('neirah_storefront_bootstrap_v1');
    sessionStorage.removeItem('neirah_storefront_bootstrap_v2');
    sessionStorage.removeItem('neirah_storefront_bootstrap_v3');
    sessionStorage.removeItem('neirah_storefront_bootstrap_v4');
    sessionStorage.removeItem('neirah_storefront_bootstrap_v5');
    sessionStorage.removeItem('neirah_storefront_bootstrap_v6');
    sessionStorage.removeItem('neirah_storefront_bootstrap_v7');
  } catch {
    /* ignore */
  }
}

function getInitialCachedBootstrap() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(BOOTSTRAP_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function StoreSettingsProvider({ children }) {
  const cached = useMemo(() => getInitialCachedBootstrap(), []);

  const [settings, setSettings] = useState(() => cached?.settings || {});
  const [websiteConfig, setWebsiteConfig] = useState(() => cached?.websiteConfig || null);
  const [categories, setCategories] = useState(() => cached?.categories || []);
  const [instagramPosts, setInstagramPosts] = useState(() => (Array.isArray(cached?.instagramPosts) ? cached.instagramPosts : []));
  const [reviews, setReviews] = useState(() => (Array.isArray(cached?.reviews) ? cached.reviews : []));
  const [currencies, setCurrencies] = useState(() => (Array.isArray(cached?.currencies) ? cached.currencies : []));
  const [defaultCurrency, setDefaultCurrency] = useState(() => cached?.defaultCurrency || null);
  const [revision, setRevision] = useState(() => cached?.revision || 0);
  const [loading, setLoading] = useState(() => !cached);

  const currentRevisionRef = useRef(revision);
  useEffect(() => {
    currentRevisionRef.current = revision;
  }, [revision]);

  const applyBootstrapData = useCallback((data) => {
    if (!data) return;
    if (data.settings) {
      setSettings(data.settings);
    }
    if (data.websiteConfig) setWebsiteConfig(data.websiteConfig);
    if (Array.isArray(data.categories)) setCategories(data.categories);
    if (Array.isArray(data.instagramPosts)) setInstagramPosts(data.instagramPosts);
    if (Array.isArray(data.reviews)) setReviews(data.reviews);
    if (Array.isArray(data.currencies)) setCurrencies(data.currencies);
    if (data.defaultCurrency) setDefaultCurrency(data.defaultCurrency);
    if (typeof data.revision === 'number') {
      setRevision(data.revision);
      currentRevisionRef.current = data.revision;
    }

    try {
      sessionStorage.setItem(BOOTSTRAP_STORAGE_KEY, JSON.stringify(data));
    } catch {
      /* ignore */
    }
  }, []);

  const refreshBootstrap = useCallback(async (options = { fresh: true }) => {
    try {
      const res = await commonAPI.getBootstrap(options);
      const data = res?.data?.data;
      if (data) {
        applyBootstrapData(data);
      }
      return data;
    } catch (err) {
      console.warn('Failed to load storefront bootstrap data:', err);
      return null;
    }
  }, [applyBootstrapData]);

  // Initial load: reuse cached/SWR bootstrap if revision is unchanged
  useEffect(() => {
    let mounted = true;
    commonAPI.getBootstrap()
      .then((res) => {
        if (!mounted) return;
        const data = res?.data?.data;
        if (data) applyBootstrapData(data);
      })
      .catch((err) => {
        console.warn('Initial bootstrap fetch error:', err);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => { mounted = false; };
  }, [applyBootstrapData]);

  // Smart Revalidation: Check revision on tab focus & gentle interval
  useEffect(() => {
    let isChecking = false;

    const checkFreshness = async () => {
      if (isChecking) return;
      isChecking = true;
      try {
        const res = await commonAPI.getRevision();
        const remoteRev = res?.data?.data?.revision;
        if (typeof remoteRev === 'number' && remoteRev !== currentRevisionRef.current) {
          // Admin updated something! Silently fetch fresh bootstrap data
          await refreshBootstrap({ fresh: true });
        }
      } catch {
        // Silently ignore revision ping failures
      } finally {
        isChecking = false;
      }
    };

    const handleFocus = () => {
      checkFreshness();
    };

    window.addEventListener('focus', handleFocus);
    const intervalTimer = window.setInterval(checkFreshness, 60_000); // Check every 60s

    return () => {
      window.removeEventListener('focus', handleFocus);
      window.clearInterval(intervalTimer);
    };
  }, [refreshBootstrap]);

  const theme = websiteConfig?.theme?.config || null;

  // Dynamically apply Top Announcement Bar as the main accent/button color across the entire storefront
  useEffect(() => {
    const root = document.documentElement;
    const configs = Array.isArray(settings?.frontendConfigs) ? settings.frontendConfigs : [];
    const faConfig = configs.find((cfg) => String(cfg?.frontendKey || '').toLowerCase() === 'frontend-a');
    const activeKey = String(settings?.themeColors?.frontendKey || '').toLowerCase();
    const colors =
      faConfig || (!activeKey || activeKey === 'frontend-a' ? settings?.themeColors : {}) || {};
    const topBarBg = colors.topBarBgColor || theme?.colors?.primary || '#8b6f4e';
    const topBarText = colors.topBarTextColor || '#ffffff';
    const btnBg = colors.primaryAccentBgColor || topBarBg;
    const btnHover = `color-mix(in srgb, ${btnBg} 85%, black)`;
    const btnText = colors.primaryAccentTextColor || topBarText;

    const headerBg = colors.headerBgColor || '#201e1b';
    const headerText = colors.headerTextColor || '#ffffff';
    const navBg = colors.navBgColor || headerBg;
    const navText = colors.navTextColor || colors.headerTextColor || '#d6d3d1';
    const navAccent = theme?.colors?.accent || theme?.colors?.secondary || '#d2b18a';
    const megaMenuBg = colors.megaMenuBgColor || '#1c1a19';
    const megaMenuText = colors.megaMenuTextColor || '#e7e5e4';
    const megaMenuAccent = theme?.colors?.accent || theme?.colors?.secondary || '#d2b18a';
    const couponBg = colors.couponBgColor || '#201e1b';
    const couponText = colors.couponTextColor || '#ffffff';
    const footerBg = colors.footerBgColor || '#1F4E56';
    const footerText = colors.footerTextColor || '#ffffff';
    const pageBg = colors.homeBgColor || theme?.colors?.background || '#FBF9F5';
    const pageText = colors.homeTextColor || theme?.colors?.text || '#29251F';
    const sectionBg = colors.sectionBgColor || theme?.colors?.secondary || '#F4EFE6';
    const sectionText = colors.sectionTextColor || pageText;

    root.style.setProperty('--btn-primary-bg', btnBg);
    root.style.setProperty('--btn-primary-hover', btnHover);
    root.style.setProperty('--btn-primary-text', btnText);

    root.style.setProperty('--storefront-topbar-bg', topBarBg);
    root.style.setProperty('--storefront-topbar-text', topBarText);
    root.style.setProperty('--storefront-header-bg', headerBg);
    root.style.setProperty('--storefront-header-text', headerText);
    root.style.setProperty('--storefront-nav-bg', navBg);
    root.style.setProperty('--storefront-nav-text', navText);
    root.style.setProperty('--storefront-nav-accent', navAccent);
    root.style.setProperty('--storefront-megamenu-bg', megaMenuBg);
    root.style.setProperty('--storefront-megamenu-text', megaMenuText);
    root.style.setProperty('--storefront-megamenu-accent', megaMenuAccent);
    root.style.setProperty('--storefront-coupon-bg', couponBg);
    root.style.setProperty('--storefront-coupon-text', couponText);
    root.style.setProperty('--storefront-footer-bg', footerBg);
    root.style.setProperty('--storefront-footer-text', footerText);
    root.style.setProperty('--storefront-page-bg', pageBg);
    root.style.setProperty('--storefront-page-text', pageText);
    root.style.setProperty('--storefront-section-bg', sectionBg);
    root.style.setProperty('--storefront-section-text', sectionText);
  }, [settings?.themeColors, settings?.frontendConfigs, theme?.colors?.primary, theme?.colors?.accent, theme?.colors?.secondary]);

  const brandName = useMemo(() => {
    return String(settings?.businessDetails?.companyName || settings?.storeName || '').trim() || 'Jewels';
  }, [settings?.businessDetails?.companyName, settings?.storeName]);

  useEffect(() => {
    const title = theme?.seo?.metaTitle;
    const description = theme?.seo?.metaDescription;
    if (title && (!document.title || document.title === 'Jewels | Fine Jewellery & Diamonds')) {
      document.title = title;
    } else if (!title && (!document.title || document.title === 'Jewels | Fine Jewellery & Diamonds')) {
      document.title = `${brandName} | Fine Jewellery & Diamonds`;
    }
    const meta = document.querySelector('meta[name="description"]');
    if (description && meta && (!meta.content || meta.content.includes('Discover handcrafted'))) {
      meta.content = description;
    }
  }, [theme?.seo?.metaTitle, theme?.seo?.metaDescription, brandName]);

  const themeStyle = useMemo(() => {
    const colors = theme?.colors || {};
    const configs = Array.isArray(settings?.frontendConfigs) ? settings.frontendConfigs : [];
    const faConfig = configs.find((cfg) => String(cfg?.frontendKey || '').toLowerCase() === 'frontend-a');
    const activeKey = String(settings?.themeColors?.frontendKey || '').toLowerCase();
    const savedColors =
      faConfig || (!activeKey || activeKey === 'frontend-a' ? settings?.themeColors : {}) || {};
    const btnBg =
      savedColors.primaryAccentBgColor ||
      savedColors.topBarBgColor ||
      colors.primary ||
      '#8b6f4e';
    const btnHover = `color-mix(in srgb, ${btnBg} 85%, black)`;
    const btnText =
      savedColors.primaryAccentTextColor || savedColors.topBarTextColor || '#ffffff';

    return {
      '--btn-primary-bg': btnBg,
      '--btn-primary-hover': btnHover,
      '--btn-primary-text': btnText,
      '--jewel-primary': btnBg,
      '--jewel-secondary': savedColors.sectionBgColor || colors.secondary || '#EADCC8',
      '--jewel-paper': savedColors.homeBgColor || colors.background || '#FBF9F5',
      '--jewel-surface': savedColors.sectionBgColor || colors.surface || '#FFFFFF',
      '--jewel-ink': savedColors.homeTextColor || colors.text || '#29251F',
      '--jewel-accent': btnBg,
      '--jewel-heading-font': `'${theme?.typography?.headingFont || 'Cormorant Garamond'}', Georgia, serif`,
      '--jewel-body-font': `'${theme?.typography?.bodyFont || 'Montserrat'}', system-ui, sans-serif`,
      '--jewel-radius': `${Math.min(32, Math.max(0, Number(theme?.borderRadius) || 0))}px`,
    };
  }, [theme, settings?.themeColors, settings?.frontendConfigs]);

  const topAnnouncement = useMemo(() => (
    settings?.topAnnouncement || {
      isEnabled: false,
      displayDirection: 'horizontal',
      autoplayInterval: 4000,
      items: [],
    }
  ), [settings?.topAnnouncement]);

  return (
    <StoreSettingsContext.Provider
      value={{
        settings,
        brandName,
        topAnnouncement,
        websiteConfig,
        categories,
        instagramPosts,
        reviews,
        currencies,
        defaultCurrency,
        revision,
        theme,
        themeStyle,
        loading,
        refreshBootstrap,
      }}
    >
      {children}
    </StoreSettingsContext.Provider>
  );
}

// Provider and hook intentionally live together with this context.
// eslint-disable-next-line react-refresh/only-export-components
export function useStoreSettings() {
  const context = useContext(StoreSettingsContext);
  return context || defaultStoreSettingsValue;
}
