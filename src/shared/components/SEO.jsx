import { useEffect } from 'react';
import PropTypes from 'prop-types';
import { normalizeSeoKeywords, resolveStoreBrandName } from '../utils/seo';

function setMetaTag(attribute, selectorValue, content) {
  if (typeof document === 'undefined') return;
  let el = document.querySelector(`meta[${attribute}="${selectorValue}"]`);

  if (!content) {
    if (el) el.remove();
    return;
  }

  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attribute, selectorValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setLinkTag(rel, href) {
  if (typeof document === 'undefined') return;
  let el = document.querySelector(`link[rel="${rel}"]`);

  if (!href) {
    if (el) el.remove();
    return;
  }

  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

function setJsonLd(schemaData, id = 'seo-jsonld-schema') {
  if (typeof document === 'undefined') return;
  let el = document.getElementById(id);

  if (!schemaData) {
    if (el) el.remove();
    return;
  }

  if (!el) {
    el = document.createElement('script');
    el.id = id;
    el.type = 'application/ld+json';
    document.head.appendChild(el);
  }
  try {
    el.textContent = JSON.stringify(schemaData);
  } catch (err) {
    console.warn('Failed to serialize Schema.org JSON-LD:', err);
  }
}

const buildDefaultTitle = (brandName) => `${brandName} | Fine Handcrafted Jewellery & Certified Diamonds`;
const buildDefaultDescription = (brandName) =>
  `Discover handcrafted luxury fine jewellery, certified lab-grown diamonds, and bespoke gemstone collections at ${brandName}.`;

/**
 * Shared SEO Head Manager Component across all storefront templates.
 * Updates document title, meta description/keywords, robots, canonical URL,
 * Open Graph, Twitter Card tags, and Schema.org JSON-LD.
 */
export default function SEO({
  title,
  description,
  keywords,
  image,
  url,
  type = 'website',
  noindex = false,
  canonical,
  exactTitle = false,
  price,
  currency = 'INR',
  availability = 'in stock',
  sku,
  brand,
  brandName,
  storeSettings,
  schema,
}) {
  const activeBrand = resolveStoreBrandName(storeSettings, brand || brandName);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    const trimmedTitle = String(title || '').trim();
    let fullTitle = trimmedTitle || buildDefaultTitle(activeBrand);
    if (
      trimmedTitle &&
      !exactTitle &&
      !trimmedTitle.toLowerCase().includes(activeBrand.toLowerCase())
    ) {
      fullTitle = `${trimmedTitle} | ${activeBrand}`;
    }
    document.title = fullTitle;

    const metaDesc = description
      ? String(description).trim().replace(/\s+/g, ' ')
      : buildDefaultDescription(activeBrand);
    setMetaTag('name', 'description', metaDesc);

    const keywordsString = normalizeSeoKeywords(keywords);
    setMetaTag('name', 'keywords', keywordsString || null);

    const robotsContent = noindex
      ? 'noindex, nofollow'
      : 'index, follow, max-image-preview:large';
    setMetaTag('name', 'robots', robotsContent);

    const currentUrl = url || window.location.href;
    const canonicalHref = canonical || currentUrl;
    if (canonicalHref) {
      setLinkTag('canonical', canonicalHref);
    }

    setMetaTag('property', 'og:site_name', activeBrand);
    setMetaTag('property', 'og:type', type);
    setMetaTag('property', 'og:title', fullTitle);
    setMetaTag('property', 'og:description', metaDesc);
    if (currentUrl) setMetaTag('property', 'og:url', currentUrl);

    if (image) {
      const absoluteImage =
        image.startsWith('http://') || image.startsWith('https://')
          ? image
          : `${window.location.origin}${image.startsWith('/') ? '' : '/'}${image}`;
      setMetaTag('property', 'og:image', absoluteImage);
      setMetaTag('name', 'twitter:image', absoluteImage);
    } else {
      setMetaTag('property', 'og:image', null);
      setMetaTag('name', 'twitter:image', null);
    }

    if (type === 'product') {
      if (price !== undefined && price !== null) {
        setMetaTag('property', 'product:price:amount', String(price));
        setMetaTag('property', 'product:price:currency', currency || 'INR');
      }
      if (availability) {
        setMetaTag('property', 'product:availability', availability);
      }
      if (sku) {
        setMetaTag('property', 'product:retailer_item_id', sku);
      }
    } else {
      setMetaTag('property', 'product:price:amount', null);
      setMetaTag('property', 'product:price:currency', null);
      setMetaTag('property', 'product:availability', null);
      setMetaTag('property', 'product:retailer_item_id', null);
    }

    setMetaTag('name', 'twitter:card', image ? 'summary_large_image' : 'summary');
    setMetaTag('name', 'twitter:title', fullTitle);
    setMetaTag('name', 'twitter:description', metaDesc);

    if (schema) {
      setJsonLd(schema);
    } else if (type === 'product' && trimmedTitle) {
      setJsonLd({
        '@context': 'https://schema.org/',
        '@type': 'Product',
        name: trimmedTitle,
        image: image ? [image] : undefined,
        description: metaDesc,
        sku: sku || undefined,
        brand: {
          '@type': 'Brand',
          name: activeBrand,
        },
        offers: {
          '@type': 'Offer',
          url: currentUrl,
          priceCurrency: currency || 'INR',
          price: price !== undefined && price !== null ? price : 0,
          availability:
            availability === 'out of stock'
              ? 'https://schema.org/OutOfStock'
              : 'https://schema.org/InStock',
          itemCondition: 'https://schema.org/NewCondition',
        },
      });
    } else {
      setJsonLd(null);
    }
  }, [
    title,
    description,
    keywords,
    image,
    url,
    type,
    noindex,
    canonical,
    exactTitle,
    price,
    currency,
    availability,
    sku,
    activeBrand,
    schema,
  ]);

  return null;
}

SEO.propTypes = {
  title: PropTypes.string,
  description: PropTypes.string,
  keywords: PropTypes.oneOfType([PropTypes.string, PropTypes.arrayOf(PropTypes.string)]),
  image: PropTypes.string,
  url: PropTypes.string,
  type: PropTypes.string,
  noindex: PropTypes.bool,
  canonical: PropTypes.string,
  exactTitle: PropTypes.bool,
  price: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  currency: PropTypes.string,
  availability: PropTypes.string,
  sku: PropTypes.string,
  brand: PropTypes.string,
  brandName: PropTypes.string,
  storeSettings: PropTypes.object,
  schema: PropTypes.object,
};
