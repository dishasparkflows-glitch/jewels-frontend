import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  HiOutlineChevronDown,
  HiOutlineShoppingBag,
  HiOutlineSparkles,
  HiOutlineTruck
} from 'react-icons/hi';
import {
  cartAPI,
  couponsAPI,
  productsAPI,
  reviewsAPI,
  wishlistAPI
} from '../../../shared/api/services';
import { buildVariantAttributeIdsPayload } from '../../../shared/utils/resolveSelectedVariantAttributes';
import { isCouponApplicableToProduct } from '../../../shared/utils/coupon';
import {
  referenceName,
  normQuality,
  sortSizesNumerically,
  getCategorySizeLabel as getSizeLabel,
  computeProductPriceBreakup
} from '../../../shared/utils/productPricing';
import { trackProductView } from '../../../shared/config/firebase';
import { useLiveViewers } from '../../../shared/hooks/useLiveViewers';
import {
  formatInr,
  getProductMediaList,
  getProductPrice,
  getProductTitle
} from '../../../shared/utils/media';
import { useAuth } from '../contexts/AuthContext';
import { useCurrency } from '../contexts/CurrencyContext';
import {
  invalidateWishlistCache,
  prefetchWishlist,
  readCachedWishlist,
  writeCartCache,
  writeWishlistCache
} from '../../../shared/utils/storefrontCache';
import Header from '../components/Header';
import Footer from '../components/Footer';
import SEO from '../../../shared/components/SEO';
import { buildProductSeoProps } from '../../../shared/utils/seo';
import ExploreCategoriesSection from '../components/ExploreCategoriesSection';
import SimilarProductsButton from '../components/SimilarProductsButton';
import FeaturedInSection from '../components/FeaturedInSection';
import ShopWithConfidenceCard from '../components/ShopWithConfidenceCard';
import ProductOffersSection from '../components/ProductOffersSection';
import {
  ProductAccordions,
  ProductCertificateModal,
  ProductGallery,
  ProductImageLightboxModal,
  ProductMobileBottomBar,
  ProductPriceBreakup,
  ProductReviewsSection,
  ProductSimilarPieces,
  ProductSizeGuideModal,
  ProductVariantSelectors
} from '../components/product/detail';

const normPurity = (s) =>
  String(s || '')
    .toLowerCase()
    .replace(/kt\b/gi, 'k')
    .replace(/\s*gold/gi, '')
    .trim();

export default function ProductDetail({ storeSettings }) {
  const { id, slug } = useParams();
  const identifier = slug || id;
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  useCurrency();

  const [product, setProduct] = useState(
    () => location.state?.previewProduct || null
  );
  const [loading, setLoading] = useState(!location.state?.previewProduct);
  const [activeMediaIdx, setActiveMediaIdx] = useState(0);
  const [skinTone, setSkinTone] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [sizeChartOpen, setSizeChartOpen] = useState(false);
  const [certificateOpen, setCertificateOpen] = useState(false);

  // Selected product variant attributes
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedPurity, setSelectedPurity] = useState('');
  const [selectedCarat, setSelectedCarat] = useState(null);
  const [selectedQuality, setSelectedQuality] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [showBreakup, setShowBreakup] = useState(false);

  // Interactive storefront state
  const [wishlisted, setWishlisted] = useState(false);
  const [addingToCart, setAddingToCart] = useState(false);
  const [similarProducts, setSimilarProducts] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const showLiveWatchCount =
    storeSettings?.socialProof?.liveWatchCount !== false;
  const { count: liveViewersCount, hasUpdated: liveViewersUpdated } =
    useLiveViewers(product?._id || identifier, showLiveWatchCount);

  useEffect(() => {
    let active = true;
    couponsAPI
      .getLookup()
      .then(({ data }) => {
        if (!active) return;
        const list = Array.isArray(data?.data)
          ? data.data
          : Array.isArray(data)
            ? data
            : [];
        setCoupons(list);
      })
      .catch(() => {
        if (active) setCoupons([]);
      });
    return () => {
      active = false;
    };
  }, []);

  const [reviews, setReviews] = useState([]);
  const lastSizeProdIdRef = useRef(null);

  // Fetch main product via /api/products/sku/:sku
  useEffect(() => {
    let active = true;
    setLoading(true);
    setActiveMediaIdx(0);
    setSelectedPurity('');
    setSelectedColor('');
    setSelectedCarat(null);
    setSelectedQuality('');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    productsAPI
      .getBySku(identifier)
      .then((res) => {
        if (!active) return;
        const prod = res?.data?.data || res?.data;
        if (prod) {
          setProduct(prod);
          if (Array.isArray(prod.reviews)) {
            setReviews(prod.reviews);
          } else if (prod._id) {
            reviewsAPI
              .getAll({ productId: prod._id, status: 'approved' })
              .then((revRes) => {
                if (!active) return;
                const list =
                  revRes?.data?.data?.items || revRes?.data?.data || [];
                setReviews(Array.isArray(list) ? list : []);
              })
              .catch(() => {});
          }

          trackProductView(prod);

          productsAPI
            .getMostLiked({ limit: 6, productId: prod._id })
            .then((relRes) => {
              if (!active) return;
              const items = relRes?.data?.data || [];
              if (Array.isArray(items) && items.length > 0) {
                setSimilarProducts(items.slice(0, 6));
              } else if (Array.isArray(prod.relatedProducts)) {
                setSimilarProducts(prod.relatedProducts.slice(0, 6));
              }
            })
            .catch(() => {
              if (active && Array.isArray(prod.relatedProducts)) {
                setSimilarProducts(prod.relatedProducts.slice(0, 6));
              }
            });

          const canonicalSlug = prod.basicInfo?.slug;
          if (canonicalSlug && identifier !== canonicalSlug) {
            navigate(`/product/${encodeURIComponent(canonicalSlug)}`, {
              replace: true
            });
          }
        }
      })
      .catch(() => {
        if (active) setProduct(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [identifier, navigate]);

  useEffect(() => {
    setWishlisted(isAuthenticated ? Boolean(product?.inWishlist) : false);
  }, [isAuthenticated, product?.inWishlist]);

  const isDiamond = product?.productType === 'diamond';
  const isSilver =
    !isDiamond &&
    (product?.productType === 'silver' || Boolean(product?.isOrnate));
  const isGold = !isDiamond && !isSilver;
  const isGoldProductType =
    String(product?.productType || '').toLowerCase() === 'gold';
  const certificateUrl =
    product?.certificateImage?.url ||
    storeSettings?.certificateImage?.url ||
    '';
  const showCertificate =
    (isGoldProductType || isDiamond) && !isSilver && Boolean(certificateUrl);

  // Format estimated delivery date (7 days out)
  const deliveryDateString = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toLocaleDateString('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short'
    });
  }, []);
  const isColorStone = useMemo(() => {
    if (product?.stoneConfigType === 'colorStone') return true;
    if (
      Array.isArray(product?.colorStoneRows) &&
      product.colorStoneRows.length > 0
    )
      return true;
    const variants = Array.isArray(product?.variants) ? product.variants : [];
    return variants.some(
      (v) =>
        Number(v.colorStoneWeight || 0) > 0 || Number(v.colorStoneCost || 0) > 0
    );
  }, [product]);

  const isCenterDriven = useMemo(() => {
    if (!product) return false;
    if (typeof product?.variantOptions?.isCenterDriven === 'boolean') {
      return product.variantOptions.isCenterDriven;
    }
    if (isColorStone) return true;
    if (
      product?.diamondPresent === 'center' ||
      product?.diamondPresent === 'both' ||
      product?.stoneConfigType === 'center'
    ) {
      return true;
    }
    if (
      Array.isArray(product.centerDiamondRows) &&
      product.centerDiamondRows.length > 0
    )
      return true;
    const variants = Array.isArray(product.variants) ? product.variants : [];
    return variants.some(
      (v) =>
        Number(v.centerDiamondWeight || 0) > 0 &&
        Number(v.centerDiamondCost || 0) > 0
    );
  }, [product, isColorStone]);

  const hasSideColorStone = useMemo(() => {
    if (typeof product?.variantOptions?.hasSideColorStone === 'boolean') {
      return product.variantOptions.hasSideColorStone;
    }
    if (
      product?.sideStoneConfigType === 'sideColorStone' ||
      product?.sideStoneConfigType === 'both'
    )
      return true;
    if (
      Array.isArray(product?.sideColorStoneRows) &&
      product.sideColorStoneRows.length > 0
    )
      return true;
    const variants = Array.isArray(product?.variants) ? product.variants : [];
    return variants.some(
      (v) =>
        Number(v.sideColorStoneWeight || 0) > 0 ||
        Number(v.sideColorStoneCost || 0) > 0
    );
  }, [product]);

  // Extract option sets in canonical product order (never reorder when variant changes)
  const {
    purities,
    colors,
    carats,
    qualities,
    sideDiamondQualities,
    diamondType
  } = useMemo(() => {
    const pSet = new Set();
    const cMap = new Map();
    const ctSet = new Set();
    const qSet = new Set();
    const sideQSet = new Set();
    let dType = '';

    const pushColor = (cObj, fallbackName = '') => {
      const name = referenceName(cObj) || fallbackName;
      if (!name) return;
      const prev = cMap.get(name) || {};
      cMap.set(name, {
        _id: cObj?._id || cObj?.id || prev._id || '',
        name,
        colorCode: cObj?.colorCode || cObj?.hex || prev.colorCode || '',
        colorCodeEnd: cObj?.colorCodeEnd || prev.colorCodeEnd || ''
      });
    };

    // 1. Populate from canonical product metadata & dynamicOptions first so selection never changes order
    if (Array.isArray(product?.colorImages)) {
      product.colorImages.forEach((ci) => {
        if (!ci || ci.status === 'inactive') return;
        pushColor(ci.metalColorId);
      });
    }

    (product?.metalPurityIds || []).forEach((p) => {
      const name = referenceName(p);
      if (name) pSet.add(name);
    });

    [
      ...(Array.isArray(product?.metalColorIds) ? product.metalColorIds : []),
      ...(Array.isArray(product?.metalColors) ? product.metalColors : [])
    ].forEach((c) => pushColor(c));

    if (product?.dynamicOptions) {
      (product.dynamicOptions.metalPurities || []).forEach((p) => {
        const name = referenceName(p);
        if (name) pSet.add(name);
      });
      (product.dynamicOptions.metalColors || []).forEach((c) => pushColor(c));
      (product.dynamicOptions.caratWeights || []).forEach(
        (ct) => Number(ct) > 0 && ctSet.add(Number(ct))
      );
      (product.dynamicOptions.combinedQualities || []).forEach((q) => {
        const col = referenceName(q?.diamondColor);
        const cla = referenceName(q?.diamondClarity);
        if (col || cla) qSet.add([col, cla].filter(Boolean).join(' · '));
      });
      if (product.dynamicOptions.diamondTypes?.[0]) {
        const dtName = referenceName(product.dynamicOptions.diamondTypes[0]);
        if (dtName) dType = dtName;
      }
    }

    if (product?.variantOptions) {
      (product.variantOptions.purities || []).forEach((p) => p && pSet.add(p));
      (product.variantOptions.carats || []).forEach(
        (ct) => Number(ct) > 0 && ctSet.add(Number(ct))
      );
      (product.variantOptions.qualities || []).forEach((q) => q && qSet.add(q));
      if (product.variantOptions.diamondType)
        dType = product.variantOptions.diamondType;
    }

    if (isColorStone && Array.isArray(product?.colorStoneRows)) {
      product.colorStoneRows.forEach((r) => {
        const ct = Number(r?.caratWeight || 0);
        if (ct > 0) ctSet.add(ct);
        const dt =
          referenceName(r?.diamondType) || referenceName(r?.diamondTypeId);
        if (dt) dType = dt;
      });
    }

    if (Array.isArray(product?.sideDiamondRows)) {
      product.sideDiamondRows.forEach((r) => {
        const col = referenceName(r?.diamondColor || r?.diamondColorId) || '';
        const cla =
          referenceName(r?.diamondClarity || r?.diamondClarityId) || '';
        if (col || cla) sideQSet.add([col, cla].filter(Boolean).join(' · '));
        const dt = referenceName(r?.diamondType || r?.diamondTypeId);
        if (!dType && dt) dType = dt;
      });
    }

    // 2. Append any missing options discovered only inside variants without reordering existing keys
    const rawVariants = Array.isArray(product?.variants)
      ? product.variants
      : [];
    rawVariants.forEach((v) => {
      const p = referenceName(v.metalPurity || v.metalPurityId) || '';
      if (p) pSet.add(p);

      pushColor(v.metalColorId || v.metalColor);

      const ct = isCenterDriven
        ? Number(
            v.centerDiamondWeight || v.colorStoneWeight || v.caratWeight || 0
          )
        : Number(v.centerDiamondWeight || v.colorStoneWeight || 0);
      if (ct > 0) ctSet.add(ct);

      const col = referenceName(v.diamondColor || v.diamondColorId) || '';
      const cla = referenceName(v.diamondClarity || v.diamondClarityId) || '';
      if (col || cla) qSet.add([col, cla].filter(Boolean).join(' · '));

      const dt = referenceName(v.diamondType || v.diamondTypeId);
      if (dt) dType = dt;
    });

    return {
      purities: Array.from(pSet),
      colors: Array.from(cMap.values()),
      carats: Array.from(ctSet).sort((a, b) => a - b),
      qualities: Array.from(qSet),
      sideDiamondQualities: Array.from(sideQSet),
      diamondType: dType
    };
  }, [product, isCenterDriven, isColorStone]);

  // Initialize default selections when product loads
  useEffect(() => {
    if (!product) return;

    if (colors.length > 0 && !selectedColor) {
      const defColor = isGold
        ? colors.find((c) => c.name.toLowerCase().includes('yellow')) ||
          colors.find((c) => c.name.toLowerCase().includes('rose')) ||
          colors[0]
        : colors[0];
      if (defColor?.name) setSelectedColor(defColor.name);
    }

    if (isGold && purities.length > 0 && !selectedPurity) {
      const defPurity =
        purities.find((p) => p.includes('9K')) ||
        purities.find((p) => p.includes('14')) ||
        purities[0];
      setSelectedPurity(defPurity);
    }

    if (isCenterDriven && carats.length > 0 && !selectedCarat) {
      setSelectedCarat(carats[0]);
    }

    const activeQPool = !isColorStone ? qualities : sideDiamondQualities;
    if (activeQPool.length > 0 && !selectedQuality) {
      const defQ =
        activeQPool.find((q) => q.includes('F-G') && q.includes('VS')) ||
        activeQPool[0];
      setSelectedQuality(defQ);
    }
  }, [
    product,
    colors,
    purities,
    carats,
    qualities,
    sideDiamondQualities,
    isGold,
    isCenterDriven,
    isColorStone,
    selectedColor,
    selectedPurity,
    selectedCarat,
    selectedQuality
  ]);

  // Initialize sizes cleanly
  const sortedSizes = useMemo(
    () =>
      sortSizesNumerically(Array.isArray(product?.sizes) ? product.sizes : []),
    [product?.sizes]
  );

  useEffect(() => {
    if (!product) return;
    const prodKey = product._id || product.id || identifier;
    const isNew = lastSizeProdIdRef.current !== prodKey;
    lastSizeProdIdRef.current = prodKey;

    if (sortedSizes.length === 0) {
      setSelectedSize('');
      return;
    }

    const validIds = new Set(
      sortedSizes.map((s) => String(s._id || s.id || s.name || s))
    );
    const size7 = sortedSizes.find((s) => {
      const m = String(s.name || s).match(/(\d+(?:\.\d+)?)/);
      return m && parseFloat(m[1]) === 7;
    });
    const def = size7 || sortedSizes[0];
    const defVal = String(def._id || def.id || def.name || def);

    setSelectedSize((prev) =>
      !isNew && prev && validIds.has(String(prev)) ? prev : defVal
    );
  }, [product, sortedSizes, identifier]);

  const selectedSizeObj = useMemo(
    () =>
      sortedSizes.find(
        (s) => String(s._id || s.id || s.name || s) === String(selectedSize)
      ) || null,
    [sortedSizes, selectedSize]
  );

  const lastFetchedVariantReqRef = useRef('');

  const currentVariantAttrs = useMemo(
    () =>
      buildVariantAttributeIdsPayload({
        product,
        selectedPurity,
        selectedColor,
        selectedCarat,
        selectedQuality,
        selectedSizeObj
      }),
    [
      product,
      selectedPurity,
      selectedColor,
      selectedCarat,
      selectedQuality,
      selectedSizeObj
    ]
  );

  const currentVariantReqKey = useMemo(() => {
    if (!product) return '';
    return `${product._id || product.basicInfo?.slug || identifier}:${JSON.stringify(currentVariantAttrs)}`;
  }, [product, identifier, currentVariantAttrs]);

  // Dynamic server variant lookup when user changes attributes (passing exact IDs)
  useEffect(() => {
    if (!product || !isGold) return;
    if (!selectedPurity && !selectedColor && !selectedCarat && !selectedQuality)
      return;

    const currentVariants = Array.isArray(product.variants)
      ? product.variants
      : [];
    const hasExactFetched =
      currentVariantReqKey &&
      currentVariants.some((v) => v._fetchedAttrsKey === currentVariantReqKey);
    if (hasExactFetched) return;

    const hasMatchingVariant = currentVariants.some((v) => {
      const vP = referenceName(v.metalPurity || v.metalPurityId) || '';
      const vC = referenceName(v.metalColorId || v.metalColor) || '';
      const vCt = Number(
        v.centerDiamondWeight || v.colorStoneWeight || v.caratWeight || 0
      );
      const vQ = [
        referenceName(v.diamondColor || v.diamondColorId) || '',
        referenceName(v.diamondClarity || v.diamondClarityId) || ''
      ]
        .filter(Boolean)
        .join(' · ');

      const pOk =
        !selectedPurity || normPurity(vP) === normPurity(selectedPurity);
      const cOk =
        !selectedColor ||
        !vC ||
        vC.toLowerCase() === selectedColor.toLowerCase();
      const ctOk =
        !isCenterDriven || !selectedCarat || vCt === Number(selectedCarat);
      let qOk =
        (isColorStone && sideDiamondQualities.length <= 1) || !selectedQuality;
      if (!qOk) {
        if (vQ) {
          qOk = normQuality(vQ) === normQuality(selectedQuality);
        } else if (v.combination) {
          const parts = selectedQuality
            .split(/\s*·\s*/)
            .map((t) => t.trim().toLowerCase());
          qOk = parts.every((pt) => v.combination.toLowerCase().includes(pt));
        }
      }
      return pOk && cOk && ctOk && qOk;
    });
    if (hasMatchingVariant) return;
    if (lastFetchedVariantReqRef.current === currentVariantReqKey) return;
    lastFetchedVariantReqRef.current = currentVariantReqKey;

    let active = true;
    const targetId = product._id || product.basicInfo?.slug || identifier;
    productsAPI
      .getVariant(targetId, currentVariantAttrs)
      .then((res) => {
        if (!active) return;
        const nextData = res?.data?.data || res?.data;
        if (
          nextData &&
          Array.isArray(nextData.variants) &&
          nextData.variants.length > 0
        ) {
          const stamped = nextData.variants.map((item, idx) =>
            idx === 0
              ? { ...item, _fetchedAttrsKey: currentVariantReqKey }
              : item
          );
          setProduct((prev) => {
            if (!prev) return prev;
            const prevVariants = Array.isArray(prev.variants)
              ? prev.variants
              : [];
            if (prevVariants.length === 0) {
              return { ...prev, variants: stamped };
            }
            const getKey = (item) =>
              String(
                item?._fetchedAttrsKey ||
                  item?._id ||
                  item?.sku ||
                  [
                    referenceName(item?.metalPurity || item?.metalPurityId),
                    referenceName(item?.metalColorId || item?.metalColor),
                    item?.centerDiamondWeight ||
                      item?.colorStoneWeight ||
                      item?.caratWeight ||
                      '',
                    referenceName(item?.diamondColor || item?.diamondColorId),
                    referenceName(
                      item?.diamondClarity || item?.diamondClarityId
                    )
                  ].join('|')
              );
            const nextByKey = new Map(
              stamped.map((item) => [getKey(item), item])
            );
            const seen = new Set();
            const merged = prevVariants.map((item) => {
              const key = getKey(item);
              if (nextByKey.has(key)) {
                seen.add(key);
                return nextByKey.get(key);
              }
              return item;
            });
            stamped.forEach((item) => {
              const key = getKey(item);
              if (!seen.has(key)) {
                merged.push(item);
              }
            });
            return { ...prev, variants: merged };
          });
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [
    product,
    isGold,
    isCenterDriven,
    isColorStone,
    selectedPurity,
    selectedColor,
    selectedCarat,
    selectedQuality,
    sideDiamondQualities.length,
    currentVariantAttrs,
    currentVariantReqKey,
    identifier
  ]);

  // Match active variant from variants array
  const selectedVariant = useMemo(() => {
    const raw = Array.isArray(product?.variants) ? product.variants : [];
    if (!raw.length) return null;

    if (currentVariantReqKey) {
      const fetchedExact = raw.find(
        (v) => v._fetchedAttrsKey === currentVariantReqKey
      );
      if (fetchedExact) return fetchedExact;
    }

    const matchQ = (v) => {
      if (
        !selectedQuality ||
        (isColorStone && sideDiamondQualities.length <= 1)
      )
        return true;
      const col = referenceName(v.diamondColor || v.diamondColorId) || '';
      const cla = referenceName(v.diamondClarity || v.diamondClarityId) || '';
      const q = [col, cla].filter(Boolean).join(' · ');
      if (q && normQuality(q) === normQuality(selectedQuality)) return true;
      if (v.combination) {
        const parts = selectedQuality
          .split(/\s*·\s*/)
          .map((t) => t.trim().toLowerCase());
        return parts.every((pt) => v.combination.toLowerCase().includes(pt));
      }
      return false;
    };

    const exact = raw.find((v) => {
      const p = referenceName(v.metalPurity || v.metalPurityId) || '';
      const c = referenceName(v.metalColorId || v.metalColor) || '';
      const ct = Number(
        v.centerDiamondWeight || v.colorStoneWeight || v.caratWeight || 0
      );
      return (
        (!selectedPurity || normPurity(p) === normPurity(selectedPurity)) &&
        (!selectedColor ||
          !c ||
          c.toLowerCase() === selectedColor.toLowerCase()) &&
        (!isCenterDriven || !selectedCarat || ct === Number(selectedCarat)) &&
        matchQ(v)
      );
    });
    return exact || raw[0];
  }, [
    product,
    selectedPurity,
    selectedColor,
    selectedCarat,
    selectedQuality,
    sideDiamondQualities.length,
    currentVariantReqKey,
    isCenterDriven,
    isColorStone
  ]);

  const resolveColorImageEntry = useCallback(
    (colorName) => {
      if (!product || !Array.isArray(product.colorImages) || !colorName)
        return null;
      const target = String(colorName).trim().toLowerCase();
      return (
        product.colorImages.find((ci) => {
          if (!ci || ci.status === 'inactive') return false;
          const cName = String(ci.metalColorId?.name || '').trim();
          if (cName && cName.toLowerCase() === target) return true;
          const ciId = String(ci.metalColorId?._id || ci.metalColorId || '');
          const matchedFromList = colors.find(
            (c) => c._id && String(c._id) === ciId
          );
          return Boolean(
            matchedFromList && matchedFromList.name?.toLowerCase() === target
          );
        }) || null
      );
    },
    [product, colors]
  );

  const vtoData = useMemo(() => {
    const vto = resolveColorImageEntry(selectedColor)?.vto;
    const vtoImageUrl = vto?.vtoImage?.url || '';
    const vtoCat = vto?.vtoCategory;

    if (!vtoImageUrl || !vtoCat?.lightImage?.url) return null;
    return {
      lightImageUrl: vtoCat.lightImage.url,
      darkImageUrl: vtoCat.darkImage?.url || '',
      vtoImageUrl,
      vtoConfig: vto.vtoConfig || {},
      categoryLabel: vtoCat.name || 'Try-On'
    };
  }, [resolveColorImageEntry, selectedColor]);

  const mediaList = useMemo(
    () => getProductMediaList(product, selectedColor),
    [product, selectedColor]
  );

  const gallerySlides = useMemo(() => {
    const base = mediaList.map((m, idx) => ({
      key: m.url || `media-${idx}`,
      mediaType: m.mediaType,
      url: m.url
    }));
    if (vtoData?.vtoImageUrl && vtoData?.lightImageUrl) {
      const insertAt = base.length > 0 ? 1 : 0;
      base.splice(insertAt, 0, {
        key: `vto-${selectedColor || 'default'}`,
        mediaType: 'vto',
        vtoData
      });
    }
    return base;
  }, [mediaList, vtoData, selectedColor]);

  const lightboxSlides = useMemo(
    () => gallerySlides.map((m, idx) => ({ ...m, mediaIdx: idx })),
    [gallerySlides]
  );

  useEffect(() => {
    setActiveMediaIdx(0);
  }, [selectedColor]);

  // Price & breakup computation (shared across frontends)
  const priceBreakup = useMemo(() => {
    if (!product || isDiamond) return null;
    return computeProductPriceBreakup({
      product,
      selectedVariant,
      selectedSize: selectedSizeObj,
      sizeList: sortedSizes,
      selectedPurity,
      selectedQuality,
      selectedCarat,
      metalName: [selectedPurity, selectedColor].filter(Boolean).join(' '),
      isColorStone,
      hasSideColorStone
    });
  }, [
    product,
    isDiamond,
    selectedVariant,
    selectedSizeObj,
    sortedSizes,
    selectedPurity,
    selectedColor,
    selectedQuality,
    selectedCarat,
    isColorStone,
    hasSideColorStone
  ]);

  const currentPrice =
    priceBreakup?.finalPrice || getProductPrice(product) || 0;

  const reviewStats = useMemo(() => {
    const total = reviews.length;
    if (!total) return { total: 0, average: '0.0' };
    const sum = reviews.reduce(
      (acc, r) => acc + (Number(r.review?.rating) || 5),
      0
    );
    return { total, average: (sum / total).toFixed(1) };
  }, [reviews]);

  const specsList = useMemo(() => {
    const rows = [];
    const skuCode = selectedVariant?.sku || product?.basicInfo?.sku || '';
    if (skuCode) rows.push({ key: 'Product SKU', value: skuCode });
    if (isDiamond) {
      const dTypeName = referenceName(product?.typeId);
      const dShapeName = referenceName(product?.shapeId);
      const dColorName = referenceName(product?.colorId);
      const dClarityName = referenceName(product?.clarityId);
      const dCarat = Number(product?.carat ?? product?.pricing?.baseCarat ?? 0);
      const dRate = Number(product?.rate ?? product?.pricing?.rate ?? 0);
      if (dTypeName) rows.push({ key: 'Diamond Type', value: dTypeName });
      if (dShapeName) rows.push({ key: 'Shape', value: dShapeName });
      if (dCarat > 0) rows.push({ key: 'Carat Weight', value: `${dCarat} Ct` });
      if (dColorName) rows.push({ key: 'Color Grade', value: dColorName });
      if (dClarityName)
        rows.push({ key: 'Clarity Grade', value: dClarityName });
      if (dRate > 0)
        rows.push({ key: 'Rate per Carat', value: `${formatInr(dRate)}/ct` });
    }
    if (isGold && selectedPurity)
      rows.push({ key: 'Metal Purity', value: selectedPurity });
    if (selectedColor) rows.push({ key: 'Metal Tone', value: selectedColor });
    if (priceBreakup?.metalWeight > 0) {
      rows.push({
        key: 'Estimated Metal Weight',
        value: `${priceBreakup.metalWeight} g`
      });
    }
    if (diamondType && !isSilver)
      rows.push({ key: 'Stone Origin', value: diamondType });
    if (selectedQuality && !isColorStone && !isSilver) {
      rows.push({ key: 'Diamond Quality', value: selectedQuality });
    }
    if (isColorStone && priceBreakup?.colorStoneWeight > 0) {
      rows.push({
        key: hasSideColorStone
          ? 'Center Labgrown Gemstone'
          : 'Center Gemstone Weight',
        value: `${priceBreakup.colorStoneWeight} Ct`
      });
    }
    if (isColorStone && priceBreakup?.colorStoneShape) {
      rows.push({
        key: 'Center Gemstone Shape',
        value: priceBreakup.colorStoneShape
      });
    }
    if (hasSideColorStone && priceBreakup?.sideColorStoneWeight > 0) {
      rows.push({
        key: 'Side Labgrown Gemstone',
        value: `${priceBreakup.sideColorStoneWeight} Ct`
      });
    }
    if (priceBreakup?.diamondCarat > 0) {
      rows.push({
        key: isColorStone ? 'Side Diamond Weight' : 'Total Diamond Weight',
        value: `${priceBreakup.diamondCarat} Ct`
      });
    }
    if (isColorStone && priceBreakup?.sideDiamondQuality && !isSilver) {
      rows.push({
        key: 'Side Diamond Quality',
        value: priceBreakup.sideDiamondQuality
      });
    }
    (product?.productSpecifications || []).forEach((s) => {
      if (
        s?.key &&
        s?.value &&
        !rows.some((r) => r.key.toLowerCase() === s.key.toLowerCase())
      ) {
        rows.push({ key: s.key, value: s.value });
      }
    });
    return rows;
  }, [
    product,
    selectedVariant,
    selectedPurity,
    selectedColor,
    priceBreakup,
    diamondType,
    selectedQuality,
    isGold,
    isSilver,
    isDiamond,
    isColorStone,
    hasSideColorStone
  ]);

  const handleToggleWishlist = async () => {
    if (!product?._id) return;
    if (!isAuthenticated) {
      toast('Please sign in to manage your wishlist', { id: 'auth-required' });
      navigate('/login', { state: { from: location } });
      return;
    }

    const next = !wishlisted;
    setWishlisted(next);

    try {
      const res = await wishlistAPI.toggle({
        refId: product._id,
        itemType: 'product'
      });
      const data = res?.data?.data || res?.data || {};
      const confirmed =
        typeof data.isWishlisted === 'boolean' ? data.isWishlisted : next;
      const wlCount = data.wishlistCount ?? data.items?.length;
      setWishlisted(confirmed);
      if (confirmed) {
        invalidateWishlistCache();
        prefetchWishlist({ force: true });
      } else {
        const nextCached = readCachedWishlist().filter(
          (item) =>
            String(item?.refId || item?._id || item?.id || '') !==
            String(product._id)
        );
        writeWishlistCache(nextCached);
      }
      window.dispatchEvent(
        new CustomEvent('wishlist:updated', {
          detail:
            typeof wlCount === 'number' ? { wishlistCount: wlCount } : undefined
        })
      );
    } catch {
      setWishlisted(!next);
      toast.error('Could not update wishlist');
    }
  };

  const handleAddToCart = async () => {
    if (!product?._id) return;
    if (!isAuthenticated) {
      toast('Please sign in to add items to your shopping bag', {
        id: 'auth-required'
      });
      navigate('/login', { state: { from: location } });
      return;
    }
    if (sortedSizes.length > 0 && !selectedSize) {
      toast.error(
        `Please select a ${getSizeLabel(product, selectedSizeObj, sortedSizes).toLowerCase()}`
      );
      return;
    }

    const sizeName = selectedSizeObj
      ? selectedSizeObj.name || String(selectedSizeObj)
      : selectedSize || '';

    const [qColor, qClarity] = String(selectedQuality || '')
      .split('·')
      .map((s) => s.trim())
      .filter(Boolean);
    const resolvedCarat = isDiamond
      ? Number(product?.carat ?? product?.pricing?.baseCarat ?? 0)
      : Number(selectedCarat) ||
        Number(priceBreakup?.diamondCarat) ||
        Number(
          selectedVariant?.centerDiamondWeight || selectedVariant?.caratWeight
        ) ||
        0;
    const resolvedShape = isDiamond
      ? referenceName(product?.shapeId) || ''
      : referenceName(
          selectedVariant?.diamondShape || selectedVariant?.diamondShapeId
        ) ||
        referenceName(product?.centerDiamondRows?.[0]?.diamondShapeId) ||
        '';
    const resolvedDiamondType = isDiamond
      ? referenceName(product?.typeId) || ''
      : !isSilver && diamondType
        ? diamondType
        : '';
    const resolvedDiamondColor = isDiamond
      ? referenceName(product?.colorId) || ''
      : qColor;
    const resolvedDiamondClarity = isDiamond
      ? referenceName(product?.clarityId) || ''
      : qClarity || (qColor && !qClarity ? qColor : '');

    const selectedAttributes = {
      ...(isGold && selectedPurity ? { metalPurity: selectedPurity } : {}),
      ...(isSilver ? { metalPurity: 'Silver' } : {}),
      ...(selectedColor ? { metalColor: selectedColor } : {}),
      ...(resolvedDiamondType ? { diamondType: resolvedDiamondType } : {}),
      ...(resolvedShape ? { diamondShape: resolvedShape } : {}),
      ...(resolvedDiamondColor ? { diamondColor: resolvedDiamondColor } : {}),
      ...(resolvedDiamondClarity
        ? { diamondClarity: resolvedDiamondClarity }
        : {}),
      ...(resolvedCarat > 0 ? { caratWeight: resolvedCarat } : {}),
      ...(sizeName ? { size: sizeName, sizeRange: sizeName } : {})
    };

    const payload = {
      refId: product._id,
      itemType: 'product',
      quantity: 1,
      price: Number(currentPrice) || 0,
      totalItemPrice: Number(currentPrice) || 0,
      selectedMetal: isSilver
        ? 'Silver'
        : isDiamond
          ? ''
          : [selectedPurity, selectedColor].filter(Boolean).join(' '),
      selectedSize: sizeName,
      selectedQuality: selectedQuality || '',
      selectedCarat: resolvedCarat > 0 ? `${resolvedCarat} Ct` : '',
      selectedVariantSku: selectedVariant?.sku || product.basicInfo?.sku || '',
      selectedAttributes
    };

    try {
      setAddingToCart(true);
      const res = await cartAPI.add(payload);
      const cartData = res?.data?.data;
      if (cartData && Array.isArray(cartData.items)) {
        writeCartCache(cartData);
      }
      const totalItems = cartData?.totalItems;
      window.dispatchEvent(
        new CustomEvent('cart:updated', {
          detail: typeof totalItems === 'number' ? { totalItems } : undefined
        })
      );
      toast.success('Added to your shopping bag!');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not add item to bag');
    } finally {
      setAddingToCart(false);
    }
  };

  const handleShare = async () => {
    const shareUrl = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: getProductTitle(product),
          url: shareUrl
        });
        return;
      } catch {
        // Fallback to copy
      }
    }
    navigator.clipboard?.writeText(shareUrl);
    toast.success('Product link copied');
  };

  if (loading && !product) {
    return (
      <div className="frontend-b flex flex-col">
        <SEO storeSettings={storeSettings} />
        <Header storeSettings={storeSettings} />
        <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 sm:px-6 lg:px-10 py-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 aspect-square rounded-3xl bg-[#f2f0fa]/50 animate-pulse" />
            <div className="lg:col-span-5 space-y-4">
              <div className="h-8 w-3/4 rounded-xl bg-[#f2f0fa]/60 animate-pulse" />
              <div className="h-6 w-1/3 rounded-xl bg-[#f2f0fa]/60 animate-pulse" />
              <div className="h-44 rounded-2xl bg-[#f2f0fa]/40 animate-pulse" />
              <div className="h-12 rounded-full bg-[#f2f0fa]/60 animate-pulse" />
            </div>
          </div>
        </main>
        <Footer storeSettings={storeSettings} />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="frontend-b flex flex-col">
        <SEO storeSettings={storeSettings} title="Creation Not Found" noindex />
        <Header storeSettings={storeSettings} />
        <main className="mx-auto flex max-w-xl flex-1 flex-col items-center justify-center px-6 py-24 text-center space-y-4">
          <HiOutlineSparkles className="h-10 w-10 text-[#2c2c54]" />
          <h1 className="fb-brand-font text-2xl text-[#2c2c54]">
            Creation Not Found
          </h1>
          <p className="text-xs sm:text-sm text-[#5a527a]">
            The jewellery piece you are looking for may have been moved or
            updated.
          </p>
          <Link
            to="/shop"
            className="rounded-full bg-[#2c2c54] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#3a2e78] transition"
          >
            Browse Fine Jewellery
          </Link>
        </main>
        <Footer storeSettings={storeSettings} />
      </div>
    );
  }

  const title = getProductTitle(product);
  const rawCategory = product?.categoryIds?.[0];
  const categoryObj =
    rawCategory && typeof rawCategory === 'object' ? rawCategory : null;
  const activeMedia = gallerySlides[activeMediaIdx] || gallerySlides[0] || null;
  const activeSku = selectedVariant?.sku || product?.basicInfo?.sku || '';
  const seoImageUrls = mediaList
    .filter((m) => m.mediaType !== 'video')
    .map((m) => m.url);
  const seoProps = buildProductSeoProps({
    product,
    title,
    storeSettings,
    identifier,
    primaryImage: seoImageUrls[0] || '',
    galleryImages: seoImageUrls,
    price: currentPrice,
    currency: 'INR',
    reviewStats
  });

  return (
    <div className="frontend-b flex flex-col pb-16 sm:pb-0">
      <SEO {...seoProps} />
      <Header storeSettings={storeSettings} />

      <main className="flex-1 bg-white">
        {/* Top Breadcrumb Bar */}
        <div className="border-b border-[#eceaf6] bg-[#faf9ff]">
          <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-2 px-3 sm:px-6 lg:px-10 py-2.5 sm:py-3 text-[11px] sm:text-xs text-[#5a527a]">
            <nav className="flex flex-wrap items-center gap-1.5 min-w-0 max-w-full">
              <Link to="/" className="hover:text-[#2c2c54] transition shrink-0">
                Home
              </Link>
              <span className="shrink-0">/</span>
              {categoryObj?.name ? (
                <>
                  <Link
                    to={`/shop?category=${encodeURIComponent(categoryObj.slug || categoryObj._id)}`}
                    className="hover:text-[#2c2c54] transition shrink-0"
                  >
                    {categoryObj.name}
                  </Link>
                  <span className="shrink-0">/</span>
                </>
              ) : (
                <>
                  <Link
                    to="/shop"
                    className="hover:text-[#2c2c54] transition shrink-0"
                  >
                    Shop
                  </Link>
                  <span className="shrink-0">/</span>
                </>
              )}
              <span className="truncate font-medium text-[#2c2c54] max-w-[220px] sm:max-w-md lg:max-w-lg">
                {title}
              </span>
            </nav>
            {activeSku && (
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <span className="rounded-full border border-[#dcd7f3] bg-white px-2.5 sm:px-3.5 py-0.5 sm:py-1 text-[11px] sm:text-[13px] font-medium tracking-wide text-[#5a527a] shadow-sm">
                  SKU:{' '}
                  <span className="font-semibold text-[#2c2c54] select-all">
                    {activeSku}
                  </span>
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Main 2-Column Showcase */}
        <section className="mx-auto max-w-[1360px] px-3 sm:px-6 lg:px-10 py-5 sm:py-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-11 items-start">
            {/* Left: Studio Gallery */}
            <ProductGallery
              gallerySlides={gallerySlides}
              activeMediaIdx={activeMediaIdx}
              onSelectMedia={setActiveMediaIdx}
              activeMedia={activeMedia}
              title={title}
              skinTone={skinTone}
              onSkinToneChange={setSkinTone}
              wishlisted={wishlisted}
              onToggleWishlist={handleToggleWishlist}
              onShare={handleShare}
              onOpenLightbox={() => setLightboxOpen(true)}
            />

            {/* Right: Configuration & Order Panel */}
            <div className="lg:col-span-6 space-y-4 sm:space-y-5">
              {/* Header & Price */}
              <div className="space-y-2 border-b border-[#eceaf6] pb-4">
                {categoryObj?.name && (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#7b67d6]">
                      {categoryObj.name}
                    </span>
                  </div>
                )}

                <h1 className="text-[18px] sm:text-[21px] font-semibold leading-[1.35] tracking-[-0.01em] text-[#2c2c54]">
                  {title}
                </h1>

                {/* Social Proof & Urgency (Reviews & Sold Counter) */}
                {(() => {
                  const spConfig = storeSettings?.socialProof || {};
                  const showReviews = spConfig.showReviews !== false;
                  const showSold = spConfig.showSoldCounter !== false;
                  if (!showReviews && !showSold) return null;

                  const soldHours = spConfig.soldTimeHours || 3;
                  const customSoldCount = Number(
                    product?.demoMetrics?.soldCount || 0
                  );
                  const soldCount =
                    customSoldCount > 0
                      ? customSoldCount
                      : Number(spConfig.defaultSoldCount ?? 24);
                  const customReviewCount = Number(
                    product?.demoMetrics?.reviewCount || 0
                  );
                  const displayReviewCount =
                    reviewStats.total > 0
                      ? reviewStats.total
                      : customReviewCount > 0
                        ? customReviewCount
                        : Number(spConfig.defaultReviewCount ?? 13);

                  if (soldCount <= 0 && displayReviewCount <= 0) return null;

                  return (
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-0.5 select-none">
                      {showReviews && displayReviewCount > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            document
                              .getElementById('fb-product-reviews')
                              ?.scrollIntoView({ behavior: 'smooth' });
                          }}
                          className="flex items-center gap-1.5 hover:opacity-80 transition-opacity text-left cursor-pointer"
                        >
                          <div
                            className="flex items-center text-amber-400 text-xs sm:text-sm tracking-normal leading-none"
                            aria-label="star rating"
                          >
                            ★★★★★
                          </div>
                          <span className="text-xs sm:text-[13px] text-[#5a527a] font-medium">
                            <strong className="font-semibold text-[#2c2c54]">
                              {displayReviewCount}
                            </strong>{' '}
                            reviews
                          </span>
                        </button>
                      )}

                      {showSold && soldCount > 0 && (
                        <div className="flex items-center gap-1.5">
                          <span
                            className="text-sm leading-none"
                            role="img"
                            aria-label="fire"
                          >
                            🔥
                          </span>
                          <span className="text-xs sm:text-[13px] font-medium text-[#5a527a]">
                            <strong className="font-semibold text-[#2c2c54]">
                              {soldCount}
                            </strong>{' '}
                            sold in last {soldHours} hours
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* Price & Utility Row */}
                <div className="pt-1.5 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex flex-wrap items-baseline gap-2.5">
                      <span className="text-2xl sm:text-[26px] font-semibold tracking-tight text-[#2c2c54]">
                        {formatInr(currentPrice)}
                      </span>
                    </div>
                    <SimilarProductsButton
                      product={product}
                      variant="pill"
                      stopPropagation={false}
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 sm:grid sm:grid-cols-[1fr_auto_1fr]">
                    <p className="text-[11px] text-[#6d658f] sm:justify-self-start">
                      (MRP Incl. of all taxes)
                    </p>
                    {isGoldProductType && priceBreakup && (
                      <button
                        type="button"
                        onClick={() => setShowBreakup((p) => !p)}
                        aria-expanded={showBreakup}
                        className="inline-flex items-center gap-1 rounded-full border border-[#e3dff4] bg-[#faf9fd] px-2.5 py-0.5 text-[11px] font-medium text-[#2c2c54] hover:border-[#2c2c54] hover:text-[#2c2c54] transition cursor-pointer sm:justify-self-center"
                      >
                        <span>Price Breakup</span>
                        <HiOutlineChevronDown
                          className={`h-3 w-3 transition-transform ${showBreakup ? 'rotate-180' : ''}`}
                        />
                      </button>
                    )}
                    <span className="hidden sm:block" aria-hidden="true" />
                  </div>

                  {/* Expandable Price Breakup */}
                  {isGoldProductType && showBreakup && (
                    <ProductPriceBreakup
                      priceBreakup={priceBreakup}
                      selectedPurity={selectedPurity}
                      selectedColor={selectedColor}
                      isSilver={isSilver}
                      isColorStone={isColorStone}
                    />
                  )}
                </div>
              </div>

              {/* People Viewing Banner (Live Socket Real Viewer Count) */}
              {showLiveWatchCount && liveViewersCount > 0 && (
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-rose-50/70 border border-rose-100/90 text-xs text-[#4b4372] select-none">
                  <span className="relative flex h-2 w-2 shrink-0">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500" />
                  </span>
                  <span className="text-[11.5px] font-medium text-[#4b4372] flex items-center gap-1">
                    <strong
                      className={`font-semibold text-[#2c2c54] transition-all duration-300 inline-block tabular-nums ${
                        liveViewersUpdated ? 'scale-110 text-[#2c2c54]' : ''
                      }`}
                    >
                      {liveViewersCount}{' '}
                      {liveViewersCount === 1 ? 'person is' : 'people are'}
                    </strong>{' '}
                    viewing this right now
                  </span>
                </div>
              )}

              <ProductOffersSection
                coupons={coupons.filter((c) => isCouponApplicableToProduct(c, product))}
              />

              {/* Loose Diamond Specifications Card OR Unified Configuration Card */}
              {isDiamond ? (
                <div className="rounded-2xl border border-[#eceaf6] bg-[#fcfbfe] p-4 space-y-2.5">
                  <span className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6b638d]">
                    Diamond Specifications
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                    {referenceName(product?.typeId) && (
                      <div className="rounded-xl border border-[#eceaf6] bg-white px-3 py-2">
                        <span className="block text-[10px] uppercase tracking-wider text-[#8e88ad]">
                          Origin
                        </span>
                        <span className="font-semibold text-[#2c2c54]">
                          {referenceName(product?.typeId)}
                        </span>
                      </div>
                    )}
                    {referenceName(product?.shapeId) && (
                      <div className="rounded-xl border border-[#eceaf6] bg-white px-3 py-2">
                        <span className="block text-[10px] uppercase tracking-wider text-[#8e88ad]">
                          Shape
                        </span>
                        <span className="font-semibold text-[#2c2c54]">
                          {referenceName(product?.shapeId)}
                        </span>
                      </div>
                    )}
                    {Number(
                      product?.carat ?? product?.pricing?.baseCarat ?? 0
                    ) > 0 && (
                      <div className="rounded-xl border border-[#eceaf6] bg-white px-3 py-2">
                        <span className="block text-[10px] uppercase tracking-wider text-[#8e88ad]">
                          Carat
                        </span>
                        <span className="font-semibold text-[#2c2c54]">
                          {product?.carat ?? product?.pricing?.baseCarat} Ct
                        </span>
                      </div>
                    )}
                    {referenceName(product?.colorId) && (
                      <div className="rounded-xl border border-[#eceaf6] bg-white px-3 py-2">
                        <span className="block text-[10px] uppercase tracking-wider text-[#8e88ad]">
                          Color
                        </span>
                        <span className="font-semibold text-[#2c2c54]">
                          {referenceName(product?.colorId)}
                        </span>
                      </div>
                    )}
                    {referenceName(product?.clarityId) && (
                      <div className="rounded-xl border border-[#eceaf6] bg-white px-3 py-2">
                        <span className="block text-[10px] uppercase tracking-wider text-[#8e88ad]">
                          Clarity
                        </span>
                        <span className="font-semibold text-[#2c2c54]">
                          {referenceName(product?.clarityId)}
                        </span>
                      </div>
                    )}
                    {Number(product?.rate ?? product?.pricing?.rate ?? 0) >
                      0 && (
                      <div className="rounded-xl border border-[#eceaf6] bg-white px-3 py-2">
                        <span className="block text-[10px] uppercase tracking-wider text-[#8e88ad]">
                          Rate / Ct
                        </span>
                        <span className="font-semibold text-[#2c2c54]">
                          {formatInr(product?.rate ?? product?.pricing?.rate)}
                          /ct
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <ProductVariantSelectors
                  product={product}
                  colors={colors}
                  selectedColor={selectedColor}
                  onSelectColor={setSelectedColor}
                  isGold={isGold}
                  purities={purities}
                  selectedPurity={selectedPurity}
                  onSelectPurity={setSelectedPurity}
                  isCenterDriven={isCenterDriven}
                  isColorStone={isColorStone}
                  carats={carats}
                  selectedCarat={selectedCarat}
                  onSelectCarat={setSelectedCarat}
                  qualities={qualities}
                  sideDiamondQualities={sideDiamondQualities}
                  selectedQuality={selectedQuality}
                  onSelectQuality={setSelectedQuality}
                  diamondType={diamondType}
                  priceBreakup={priceBreakup}
                  sortedSizes={sortedSizes}
                  selectedSize={selectedSize}
                  onSelectSize={setSelectedSize}
                  onOpenSizeChart={() => setSizeChartOpen(true)}
                />
              )}

              {/* Primary Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-2.5 pt-0.5">
                <button
                  type="button"
                  onClick={handleAddToCart}
                  disabled={addingToCart}
                  className="w-full sm:w-auto sm:flex-1 shrink-0 inline-flex items-center justify-center gap-2 h-11 rounded-full bg-[#2c2c54] px-6 text-xs font-semibold uppercase tracking-wider text-white shadow-sm hover:bg-[#34286e] disabled:opacity-50 transition cursor-pointer"
                >
                  <HiOutlineShoppingBag className="h-4 w-4" />
                  <span>
                    {addingToCart ? 'Adding…' : 'Add to Shopping Bag'}
                  </span>
                </button>
                {isGoldProductType && (
                  <Link
                    to="/custom-design"
                    className="inline-flex items-center justify-center gap-1.5 h-11 rounded-full border border-[#d9d4eb] bg-white px-5 text-xs font-semibold uppercase tracking-wider text-[#2c2c54] hover:border-[#2c2c54] hover:bg-[#faf9fe] transition"
                  >
                    <HiOutlineSparkles className="h-4 w-4 text-[#2c2c54]" />
                    <span>Customize</span>
                  </Link>
                )}
              </div>

              {/* Delivery Estimate Bar */}
              <div className="rounded-xl bg-[#faf9fe] border border-[#e3dff4] px-3.5 py-2.5 flex items-center justify-center gap-2 text-xs text-[#4b4372]">
                <HiOutlineTruck className="h-4 w-4 text-[#2c2c54] shrink-0" />
                <span>
                  Order Now for estimated delivery by{' '}
                  <strong className="text-[#2c2c54] font-semibold">
                    {deliveryDateString}
                  </strong>
                </span>
              </div>

              {/* Shop With Confidence (Trust Badges & Gold Certificate Preview) */}
              <ShopWithConfidenceCard
                storeSettings={storeSettings}
                compact
                certificateUrl={showCertificate ? certificateUrl : ''}
                onOpenCertificate={() => setCertificateOpen(true)}
              />

              {/* Sober Collapsible Accordion Drawer Stack */}
              <ProductAccordions
                product={product}
                specsList={specsList}
                storeSettings={storeSettings}
              />
            </div>
          </div>
        </section>

        {/* Below-the-Fold Patron Reviews */}
        <ProductReviewsSection reviews={reviews} reviewStats={reviewStats} />

        {/* Similar / Curated Creations */}
        <ProductSimilarPieces
          similarProducts={similarProducts}
          categoryObj={categoryObj}
        />

        {/* Explore More Timeless Designs (Category Visual Strip) */}
        <ExploreCategoriesSection />

        {/* Featured In Press & Publication Logos */}
        <FeaturedInSection storeSettings={storeSettings} />
      </main>

      <Footer
        storeSettings={storeSettings}
        scrollTopClass="bottom-20 right-4 sm:bottom-6 sm:right-5"
      />

      {/* Mobile Sticky Bottom Action Bar */}
      <ProductMobileBottomBar
        currentPrice={currentPrice}
        addingToCart={addingToCart}
        onAddToCart={handleAddToCart}
      />

      {/* Lightbox Media Viewer Modal */}
      <ProductImageLightboxModal
        isOpen={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        activeMedia={activeMedia}
        activeMediaIdx={activeMediaIdx}
        onSelectMedia={setActiveMediaIdx}
        lightboxSlides={lightboxSlides}
        title={title}
        skinTone={skinTone}
        onSkinToneChange={setSkinTone}
      />

      {/* Size Chart Modal */}
      <ProductSizeGuideModal
        isOpen={sizeChartOpen}
        onClose={() => setSizeChartOpen(false)}
        sizeChart={product?.sizeChart}
        categoryName={categoryObj?.name}
      />

      {/* Certificate Modal */}
      <ProductCertificateModal
        isOpen={certificateOpen}
        onClose={() => setCertificateOpen(false)}
        certificateUrl={showCertificate ? certificateUrl : ''}
      />
    </div>
  );
}
