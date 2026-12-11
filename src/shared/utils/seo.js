import { getMediaUrl } from '../../frontends/frontend-a/utils/imageUrl';

export const DEFAULT_STORE_BRAND = 'Jewels';

export function resolveStoreBrandName(storeSettings, brandName) {
  return (
    String(
      brandName ||
        storeSettings?.businessDetails?.companyName ||
        storeSettings?.storeName ||
        ''
    ).trim() || DEFAULT_STORE_BRAND
  );
}

export function normalizeSeoKeywords(rawKeywords) {
  if (Array.isArray(rawKeywords)) {
    return rawKeywords.map((item) => String(item || '').trim()).filter(Boolean).join(', ');
  }
  return String(rawKeywords || '').trim();
}

export function buildHomeSeoProps({ storeSettings, bootstrapData, brandName }) {
  const activeBrand = resolveStoreBrandName(storeSettings, brandName);
  const themeSeo = bootstrapData?.websiteConfig?.theme?.seo || {};
  const settingsSeo = storeSettings?.seo || {};

  const explicitTitle = String(settingsSeo.metaTitle || themeSeo.metaTitle || '').trim();
  const title = explicitTitle || `${activeBrand} | Fine Handcrafted Jewellery & Certified Diamonds`;
  const description =
    String(settingsSeo.metaDescription || themeSeo.metaDescription || '').trim() ||
    `Discover handcrafted luxury fine jewellery, certified lab-grown diamonds, and timeless gemstone collections at ${activeBrand}.`;
  const keywords =
    normalizeSeoKeywords(settingsSeo.keywords || settingsSeo.metaKeywords || themeSeo.keywords || themeSeo.metaKeywords) ||
    'fine jewellery, lab grown diamonds, engagement rings, gold jewellery, 925 silver jewellery, handcrafted';

  const originUrl = typeof window !== 'undefined' ? window.location.origin : '';
  const schema = originUrl
    ? {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'Organization',
            name: activeBrand,
            url: originUrl,
            logo: `${originUrl}/logo.svg`,
            description,
          },
          {
            '@type': 'WebSite',
            name: activeBrand,
            url: originUrl,
            potentialAction: {
              '@type': 'SearchAction',
              target: `${originUrl}/shop?search={search_term_string}`,
              'query-input': 'required name=search_term_string',
            },
          },
        ],
      }
    : null;

  return {
    title,
    exactTitle: Boolean(explicitTitle),
    description,
    keywords,
    type: 'website',
    brandName: activeBrand,
    storeSettings,
    schema,
  };
}

export function buildShopSeoProps({
  storeSettings,
  pageTitle,
  category,
  search,
  brandName,
  isDiamondCategory = false,
}) {
  const activeBrand = resolveStoreBrandName(storeSettings, brandName);
  const categorySeo = category?.seo || {};
  const explicitTitle = String(categorySeo.metaTitle || '').trim();
  const displayTitle = pageTitle || category?.name || 'All Jewellery';
  const title =
    explicitTitle ||
    (search
      ? `Search: ${search} | Fine Jewellery Collection`
      : displayTitle
        ? `${displayTitle} | Fine Jewellery Collection`
        : 'Shop Fine Jewellery & Certified Diamonds');

  const description =
    String(categorySeo.metaDescription || '').trim() ||
    (category?.name
      ? `Explore our exclusive collection of handcrafted ${category.name}. Certified lab-grown diamonds, pure gold, and sterling silver pieces from ${activeBrand}.`
      : isDiamondCategory
        ? 'Browse certified lab-grown diamonds in all shapes and sizes. Sustainable luxury with exceptional brilliance, certified by leading gemological institutes.'
        : `Discover handcrafted luxury fine jewellery, rings, earrings, bracelets, and necklaces at ${activeBrand}.`);

  const keywords =
    normalizeSeoKeywords(categorySeo.keywords || categorySeo.metaKeywords) ||
    normalizeSeoKeywords(storeSettings?.seo?.keywords || storeSettings?.seo?.metaKeywords) ||
    (category?.name
      ? `${category.name}, fine jewellery, diamonds, ${activeBrand}`
      : isDiamondCategory
        ? `certified diamonds, lab grown diamonds, loose diamonds, solitaire diamonds, ${activeBrand}`
        : `fine jewellery, diamond jewellery, gold rings, earrings, necklaces, ${activeBrand}`);

  return {
    title,
    exactTitle: Boolean(explicitTitle),
    description,
    keywords,
    type: 'website',
    brandName: activeBrand,
    storeSettings,
  };
}

/**
 * Resolves SEO props for CMS / contact / static content pages.
 */
export function buildContentPageSeoProps({
  page,
  defaultTitle,
  defaultDescription = '',
  defaultKeywords = '',
  storeSettings,
  brandName,
  type = 'website',
}) {
  const activeBrand = resolveStoreBrandName(storeSettings, brandName);
  const explicitTitle = String(page?.seo?.metaTitle || page?.seoTitle || '').trim();
  const title = explicitTitle || String(page?.title || defaultTitle || '').trim();
  const description = String(
    page?.seo?.metaDescription || page?.metaDescription || defaultDescription || ''
  ).trim();
  const keywords = normalizeSeoKeywords(
    page?.seo?.keywords ||
      page?.seo?.metaKeywords ||
      page?.keywords ||
      storeSettings?.seo?.keywords ||
      storeSettings?.seo?.metaKeywords ||
      defaultKeywords
  );

  return {
    title,
    exactTitle: Boolean(explicitTitle),
    description,
    keywords,
    type,
    brandName: activeBrand,
    storeSettings,
  };
}

function buildProductSchema({
  name,
  images,
  description,
  sku,
  brand,
  url,
  price,
  currency,
  isOutOfStock,
  reviewStats,
}) {
  return {
    '@context': 'https://schema.org/',
    '@type': 'Product',
    name,
    image: images,
    description,
    sku: sku || undefined,
    brand: {
      '@type': 'Brand',
      name: brand,
    },
    offers: {
      '@type': 'Offer',
      url,
      priceCurrency: currency || 'INR',
      price: Number(price) || 0,
      availability: isOutOfStock
        ? 'https://schema.org/OutOfStock'
        : 'https://schema.org/InStock',
      itemCondition: 'https://schema.org/NewCondition',
    },
    ...(Number(reviewStats?.total) > 0
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: reviewStats.average,
            reviewCount: reviewStats.total,
            bestRating: '5',
            worstRating: '1',
          },
        }
      : {}),
  };
}

export function buildProductSeoProps({
  product,
  title,
  brandName,
  storeSettings,
  identifier,
  primaryImage,
  galleryImages,
  price = 0,
  currency = 'INR',
  reviewStats = { total: 0, average: '0.0' },
}) {
  const activeBrand = resolveStoreBrandName(storeSettings, brandName);
  const productTitle = String(title || product?.basicInfo?.title || 'Fine Jewellery').trim();
  const explicitMetaTitle = String(product?.seo?.metaTitle || '').trim();

  const seoTitle = explicitMetaTitle || productTitle || 'Fine Jewellery';
  const seoDescription =
    String(product?.seo?.metaDescription || '').trim() ||
    String(product?.basicInfo?.description || '').trim() ||
    `${productTitle} - Handcrafted luxury fine jewellery piece from ${activeBrand} featuring certified materials and timeless craftsmanship.`;

  const firstCategory = Array.isArray(product?.categoryIds) ? product.categoryIds[0] : null;
  const categoryLabel =
    firstCategory && typeof firstCategory === 'object' ? firstCategory.name : '';
  const fallbackKeywordParts = [
    categoryLabel,
    product?.productType,
    ...(Array.isArray(product?.tags) ? product.tags : []),
  ]
    .map((val) => String(val || '').trim())
    .filter(Boolean);

  const seoKeywords =
    normalizeSeoKeywords(product?.seo?.keywords || product?.seo?.metaKeywords) ||
    normalizeSeoKeywords(fallbackKeywordParts) ||
    normalizeSeoKeywords(storeSettings?.seo?.keywords || storeSettings?.seo?.metaKeywords);

  const imageList = Array.isArray(galleryImages)
    ? galleryImages.map((img) => getMediaUrl(typeof img === 'string' ? img : img?.url)).filter(Boolean)
    : [];
  const rawFallbackImage = product?.image || product?.images?.[0] || '';
  const seoPrimaryImage =
    getMediaUrl(primaryImage) || imageList[0] || getMediaUrl(rawFallbackImage) || '';

  const productSku = product?.basicInfo?.sku || identifier || '';
  const canonicalSlug = product?.basicInfo?.slug || identifier || '';
  const canonicalUrl =
    typeof window !== 'undefined' && canonicalSlug
      ? `${window.location.origin}/product/${encodeURIComponent(canonicalSlug)}`
      : undefined;

  const isOutOfStock =
    String(product?.stockStatus || product?.status || '').toLowerCase() === 'out_of_stock';
  const availability = isOutOfStock ? 'out of stock' : 'in stock';

  const productSchema = product
    ? buildProductSchema({
        name: productTitle,
        images: imageList.length > 0 ? imageList : seoPrimaryImage ? [seoPrimaryImage] : [],
        description: seoDescription,
        sku: productSku,
        brand: activeBrand,
        url: canonicalUrl,
        price,
        currency,
        isOutOfStock,
        reviewStats,
      })
    : null;

  return {
    title: seoTitle,
    exactTitle: Boolean(explicitMetaTitle),
    description: seoDescription,
    keywords: seoKeywords,
    image: seoPrimaryImage,
    type: 'product',
    price: Number(price) || 0,
    currency: currency || 'INR',
    availability,
    sku: productSku,
    canonical: canonicalUrl,
    brand: activeBrand,
    brandName: activeBrand,
    storeSettings,
    schema: productSchema,
  };
}

/**
 * Resolves SEO metadata and Product JSON-LD for loose/certified diamond detail views.
 */
export function buildDiamondSeoProps({
  diamond,
  caratWeight = '',
  diamondShapeName = '',
  diamondTypeName = '',
  diamondColorName = '',
  diamondClarityName = '',
  brandName,
  storeSettings,
  identifier,
  primaryImage,
  galleryImages,
  price = 0,
  currency = 'INR',
  reviewStats = { total: 0, average: '0.0' },
}) {
  const activeBrand = resolveStoreBrandName(storeSettings, brandName);
  const explicitMetaTitle = String(diamond?.seo?.metaTitle || '').trim();
  const baseTitle = diamond?.basicInfo?.title
    ? `${diamond.basicInfo.title} | Certified Diamond`
    : `${caratWeight ? `${caratWeight} CT ` : ''}${diamondShapeName || ''} Certified Diamond`.trim();
  const seoTitle = explicitMetaTitle || baseTitle;
  const seoDescription =
    String(diamond?.seo?.metaDescription || '').trim() ||
    String(diamond?.basicInfo?.description || '').trim() ||
    `Certified ${caratWeight || ''} CT ${diamondShapeName || ''} diamond with ${diamondColorName || ''} color and ${diamondClarityName || ''} clarity. Hand-selected for brilliance and certified authenticity.`
      .replace(/\s+/g, ' ')
      .trim();

  const fallbackKeywords = [
    diamondTypeName || 'Certified Diamond',
    diamondShapeName ? `${diamondShapeName} Diamond` : '',
    caratWeight ? `${caratWeight} Carat Diamond` : '',
    diamondColorName ? `${diamondColorName} Color` : '',
    diamondClarityName ? `${diamondClarityName} Clarity` : '',
    'Lab Grown Diamond',
  ]
    .map((val) => String(val || '').trim())
    .filter(Boolean);

  const seoKeywords =
    normalizeSeoKeywords(diamond?.seo?.keywords || diamond?.seo?.metaKeywords) ||
    normalizeSeoKeywords(fallbackKeywords);

  const imageList = Array.isArray(galleryImages)
    ? galleryImages.map((img) => getMediaUrl(typeof img === 'string' ? img : img?.url)).filter(Boolean)
    : [];
  const seoPrimaryImage = getMediaUrl(primaryImage) || imageList[0] || '';
  const sku = diamond?.basicInfo?.sku || identifier || '';
  const slugPart = diamond?.basicInfo?.slug || diamond?.basicInfo?.sku || identifier || '';
  const canonicalUrl =
    typeof window !== 'undefined' && slugPart
      ? `${window.location.origin}/diamond/${encodeURIComponent(slugPart)}`
      : undefined;

  const isOutOfStock =
    String(diamond?.stockStatus || diamond?.status || '').toLowerCase() === 'out_of_stock';
  const availability = isOutOfStock ? 'out of stock' : 'in stock';

  const schema = diamond
    ? buildProductSchema({
        name: diamond?.basicInfo?.title || seoTitle,
        images: imageList.length > 0 ? imageList : seoPrimaryImage ? [seoPrimaryImage] : [],
        description: seoDescription,
        sku,
        brand: activeBrand,
        url: canonicalUrl,
        price,
        currency,
        isOutOfStock,
        reviewStats,
      })
    : null;

  return {
    title: seoTitle,
    exactTitle: Boolean(explicitMetaTitle),
    description: seoDescription,
    keywords: seoKeywords,
    image: seoPrimaryImage,
    type: 'product',
    price: Number(price) || 0,
    currency: currency || 'INR',
    availability,
    sku,
    canonical: canonicalUrl,
    brand: activeBrand,
    brandName: activeBrand,
    storeSettings,
    schema,
  };
}
