import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  HiHeart,
  HiOutlineArrowLeft,
  HiOutlineChevronDown,
  HiOutlineChevronLeft,
  HiOutlineChevronRight,
  HiOutlineArrowsExpand,
  HiOutlineHeart,
  HiOutlinePlay,
  HiOutlineShare,
  HiOutlineShoppingBag,
  HiOutlineSparkles,
  HiOutlineX,
  HiStar,
} from 'react-icons/hi';
import {
  cartAPI,
  couponsAPI,
  productsAPI,
  reviewsAPI,
  wishlistAPI,
} from '../../../shared/api/services';
import { buildVariantAttributeIdsPayload } from '../../../shared/utils/resolveSelectedVariantAttributes';
import { trackProductView } from '../../../shared/config/firebase';
import {
  formatInr,
  getProductDetailPath,
  getProductMediaList,
  getProductPrice,
  getProductTitle,
} from '../utils/media';
import { useAuth } from '../contexts/AuthContext';
import {
  invalidateWishlistCache,
  prefetchWishlist,
  readCachedWishlist,
  writeCartCache,
  writeWishlistCache,
} from '../utils/storefrontCache';
import Header from '../components/Header';
import Footer from '../components/Footer';
import WishlistHeartButton from '../components/WishlistHeartButton';
import ProductCardMedia from '../components/ProductCardMedia';
import ExploreCategoriesSection from '../components/ExploreCategoriesSection';
import SimilarProductsButton from '../components/SimilarProductsButton';
import FeaturedInSection from '../components/FeaturedInSection';
import ShopWithConfidenceCard from '../components/ShopWithConfidenceCard';
import VtoGalleryCard from '../components/VtoGalleryCard';
import ProductOffersSection from '../components/ProductOffersSection';

const referenceName = (val) => {
  if (!val) return '';
  if (typeof val === 'object') return val.name || val.title || '';
  const str = String(val).trim();
  return /^[a-f0-9]{24}$/i.test(str) ? '' : str;
};

const normPurity = (s) =>
  String(s || '')
    .toLowerCase()
    .replace(/kt\b/gi, 'k')
    .replace(/\s*gold/gi, '')
    .trim();

const normQuality = (s) =>
  String(s || '')
    .toLowerCase()
    .replace(/\s*·\s*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const formatBreakdownCurrency = (val) => {
  if (val === undefined || val === null || val === '' || Number.isNaN(Number(val))) return null;
  const num = Number(val);
  if (num === 0) return null;
  return `₹${num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

const formatBreakdownValue = (val) => formatBreakdownCurrency(val) || '-';

const formatBreakdownRate = (val, unit = 'g') => {
  const formatted = formatBreakdownCurrency(val);
  return formatted ? `${formatted}/${unit}` : '-';
};

const formatBreakdownWeight = (val, unit = 'g') => {
  if (!val || Number.isNaN(Number(val)) || Number(val) === 0) return '-';
  return `${Number(val).toLocaleString('en-IN', { maximumFractionDigits: 3 })} ${unit}`;
};

function sortSizesNumerically(list = []) {
  return [...list].sort((a, b) => {
    const strA = typeof a === 'object' ? a?.name || '' : String(a || '');
    const strB = typeof b === 'object' ? b?.name || '' : String(b || '');
    const numA = parseFloat(strA.match(/\d+(\.\d+)?/)?.[0] || 0);
    const numB = parseFloat(strB.match(/\d+(\.\d+)?/)?.[0] || 0);
    if (numA !== numB) return numA - numB;
    return strA.localeCompare(strB, undefined, { numeric: true });
  });
}

function getSizeLabel(product) {
  const cats = Array.isArray(product?.categoryIds) ? product.categoryIds : [];
  for (const c of cats) {
    if (c?.sizingConfig?.sizeLabel) return c.sizingConfig.sizeLabel;
  }
  return 'Size';
}

function computeSizeAdjustedMetalWeight(baseWeight, selectedSizeObj, product) {
  const base = Number(baseWeight) || 0;
  if (base <= 0 || !selectedSizeObj) return base;
  const cats = Array.isArray(product?.categoryIds) ? product.categoryIds : [];
  const sizing = cats.find((c) => c?.sizingConfig)?.sizingConfig;
  if (!sizing?.isScalable) return base;

  const sizeName = typeof selectedSizeObj === 'object' ? selectedSizeObj.name : String(selectedSizeObj);
  const match = String(sizeName || '').match(/(\d+(?:\.\d+)?)/);
  const sizeNum = match ? parseFloat(match[1]) : NaN;
  const baseSize = Number(sizing.baseSize);
  const stepSize = Number(sizing.stepSize) || 1;
  const pctPerStep = Number(sizing.percentPerStep) || 0;
  if (!Number.isFinite(sizeNum) || !Number.isFinite(baseSize) || pctPerStep <= 0) return base;

  const stepsDiff = (sizeNum - baseSize) / stepSize;
  const factor = Math.max(0.4, 1 + (stepsDiff * pctPerStep) / 100);
  return Math.round(base * factor * 1000) / 1000;
}

function renderEditorialContent(text) {
  const lines = String(text || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return null;

  const blocks = [];
  let bullets = [];
  const flushBullets = () => {
    if (bullets.length > 0) {
      blocks.push(
        <ul key={`ul-${blocks.length}`} className="space-y-1.5 text-xs sm:text-[13px] leading-relaxed text-[#4c446b]">
          {bullets.map((b, i) => (
            <li key={i} className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#6f57d2]" />
              <span>{b}</span>
            </li>
          ))}
        </ul>
      );
      bullets = [];
    }
  };

  lines.forEach((line) => {
    const m = line.match(/^[•\-*]\s*(.+)$/);
    if (m) {
      bullets.push(m[1]);
    } else {
      flushBullets();
      blocks.push(
        <p key={`p-${blocks.length}`} className="text-xs sm:text-[13px] leading-relaxed text-[#4c446b]">
          {line}
        </p>
      );
    }
  });
  flushBullets();
  return <div className="space-y-2.5">{blocks}</div>;
}

export default function ProductDetail({ storeSettings }) {
  const { id, slug } = useParams();
  const identifier = slug || id;
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();

  const [product, setProduct] = useState(() => location.state?.previewProduct || null);
  const [loading, setLoading] = useState(!location.state?.previewProduct);
  const [activeMediaIdx, setActiveMediaIdx] = useState(0);
  const [skinTone, setSkinTone] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const lightboxStageRef = useRef(null);
  const lastLightboxWheelTimeRef = useRef(0);
  const lightboxTouchStartXRef = useRef(null);
  const [sizeChartOpen, setSizeChartOpen] = useState(false);
  const [certificateOpen, setCertificateOpen] = useState(false);

  // Selected product variant attributes
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedPurity, setSelectedPurity] = useState('');
  const [selectedCarat, setSelectedCarat] = useState(null);
  const [selectedQuality, setSelectedQuality] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [showBreakup, setShowBreakup] = useState(false);
  const [openAccordions, setOpenAccordions] = useState({});
  const toggleAccordion = (key) => {
    setOpenAccordions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Interactive storefront state
  const [wishlisted, setWishlisted] = useState(false);
  const [addingToCart, setAddingToCart] = useState(false);
  const [similarProducts, setSimilarProducts] = useState([]);
  const [coupons, setCoupons] = useState([]);

  useEffect(() => {
    let active = true;
    couponsAPI
      .getLookup()
      .then(({ data }) => {
        if (!active) return;
        const list = Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];
        setCoupons(list);
      })
      .catch(() => {
        if (active) setCoupons([]);
      });
    return () => {
      active = false;
    };
  }, []);

  // Reviews + Write Review state
  const [reviews, setReviews] = useState([]);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewForm, setReviewForm] = useState({
    rating: 5,
    name: '',
    email: '',
    title: '',
    comment: '',
  });

  const lastSizeProdIdRef = useRef(null);
  const zoomContainerRef = useRef(null);
  const [lensHovered, setLensHovered] = useState(false);
  const [lensCoords, setLensCoords] = useState({ x: 0, y: 0, width: 0, height: 0 });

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
                const list = revRes?.data?.data?.items || revRes?.data?.data || [];
                setReviews(Array.isArray(list) ? list : []);
              })
              .catch(() => {});
          }

          trackProductView(prod);

          productsAPI
            .getMostLiked({ limit: 4, productId: prod._id })
            .then((relRes) => {
              if (!active) return;
              const items = relRes?.data?.data || [];
              if (Array.isArray(items) && items.length > 0) {
                setSimilarProducts(items.slice(0, 4));
              } else if (Array.isArray(prod.relatedProducts)) {
                setSimilarProducts(prod.relatedProducts.slice(0, 4));
              }
            })
            .catch(() => {});

          const canonicalSlug = prod.basicInfo?.slug;
          if (canonicalSlug && identifier !== canonicalSlug) {
            navigate(`/product/${encodeURIComponent(canonicalSlug)}`, { replace: true });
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

  useEffect(() => {
    if (user) {
      setReviewForm((prev) => ({
        ...prev,
        name:
          prev.name ||
          (user.profile?.firstName
            ? `${user.profile.firstName} ${user.profile.lastName || ''}`.trim()
            : user.name || ''),
        email: prev.email || user.auth?.email || user.email || '',
      }));
    }
  }, [user]);

  const isSilver = product?.productType === 'silver' || Boolean(product?.isOrnate);
  const isGold = !isSilver;
  const isColorStone = useMemo(() => {
    if (product?.stoneConfigType === 'colorStone') return true;
    if (Array.isArray(product?.colorStoneRows) && product.colorStoneRows.length > 0) return true;
    const variants = Array.isArray(product?.variants) ? product.variants : [];
    return variants.some((v) => Number(v.colorStoneWeight || 0) > 0 || Number(v.colorStoneCost || 0) > 0);
  }, [product]);

  const isCenterDriven = useMemo(() => {
    if (!product) return false;
    if (typeof product?.variantOptions?.isCenterDriven === 'boolean') {
      return product.variantOptions.isCenterDriven;
    }
    if (isColorStone) return true;
    if (product?.diamondPresent === 'center' || product?.diamondPresent === 'both' || product?.stoneConfigType === 'center') {
      return true;
    }
    if (Array.isArray(product.centerDiamondRows) && product.centerDiamondRows.length > 0) return true;
    const variants = Array.isArray(product.variants) ? product.variants : [];
    return variants.some((v) => Number(v.centerDiamondWeight || 0) > 0 && Number(v.centerDiamondCost || 0) > 0);
  }, [product, isColorStone]);

  const hasSideColorStone = useMemo(() => {
    if (typeof product?.variantOptions?.hasSideColorStone === 'boolean') {
      return product.variantOptions.hasSideColorStone;
    }
    if (product?.sideStoneConfigType === 'sideColorStone' || product?.sideStoneConfigType === 'both') return true;
    if (Array.isArray(product?.sideColorStoneRows) && product.sideColorStoneRows.length > 0) return true;
    const variants = Array.isArray(product?.variants) ? product.variants : [];
    return variants.some((v) => Number(v.sideColorStoneWeight || 0) > 0 || Number(v.sideColorStoneCost || 0) > 0);
  }, [product]);

  // Extract option sets in canonical product order (never reorder when variant changes)
  const { purities, colors, carats, qualities, sideDiamondQualities, diamondType } = useMemo(() => {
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
        colorCodeEnd: cObj?.colorCodeEnd || prev.colorCodeEnd || '',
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
      ...(Array.isArray(product?.metalColors) ? product.metalColors : []),
    ].forEach((c) => pushColor(c));

    if (product?.dynamicOptions) {
      (product.dynamicOptions.metalPurities || []).forEach((p) => {
        const name = referenceName(p);
        if (name) pSet.add(name);
      });
      (product.dynamicOptions.metalColors || []).forEach((c) => pushColor(c));
      (product.dynamicOptions.caratWeights || []).forEach((ct) => Number(ct) > 0 && ctSet.add(Number(ct)));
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
      (product.variantOptions.carats || []).forEach((ct) => Number(ct) > 0 && ctSet.add(Number(ct)));
      (product.variantOptions.qualities || []).forEach((q) => q && qSet.add(q));
      if (product.variantOptions.diamondType) dType = product.variantOptions.diamondType;
    }

    if (isColorStone && Array.isArray(product?.colorStoneRows)) {
      product.colorStoneRows.forEach((r) => {
        const ct = Number(r?.caratWeight || 0);
        if (ct > 0) ctSet.add(ct);
        const dt = referenceName(r?.diamondType) || referenceName(r?.diamondTypeId);
        if (dt) dType = dt;
      });
    }

    if (Array.isArray(product?.sideDiamondRows)) {
      product.sideDiamondRows.forEach((r) => {
        const col = referenceName(r?.diamondColor || r?.diamondColorId) || '';
        const cla = referenceName(r?.diamondClarity || r?.diamondClarityId) || '';
        if (col || cla) sideQSet.add([col, cla].filter(Boolean).join(' · '));
        const dt = referenceName(r?.diamondType || r?.diamondTypeId);
        if (!dType && dt) dType = dt;
      });
    }

    // 2. Append any missing options discovered only inside variants without reordering existing keys
    const rawVariants = Array.isArray(product?.variants) ? product.variants : [];
    rawVariants.forEach((v) => {
      const p = referenceName(v.metalPurity || v.metalPurityId) || '';
      if (p) pSet.add(p);

      pushColor(v.metalColorId || v.metalColor);

      const ct = isCenterDriven
        ? Number(v.centerDiamondWeight || v.colorStoneWeight || v.caratWeight || 0)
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
      diamondType: dType,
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
        activeQPool.find((q) => q.includes('F-G') && q.includes('VS')) || activeQPool[0];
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
    selectedQuality,
  ]);

  // Initialize sizes cleanly
  const sortedSizes = useMemo(
    () => sortSizesNumerically(Array.isArray(product?.sizes) ? product.sizes : []),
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

    const validIds = new Set(sortedSizes.map((s) => String(s._id || s.id || s.name || s)));
    const size7 = sortedSizes.find((s) => {
      const m = String(s.name || s).match(/(\d+(?:\.\d+)?)/);
      return m && parseFloat(m[1]) === 7;
    });
    const def = size7 || sortedSizes[0];
    const defVal = String(def._id || def.id || def.name || def);

    setSelectedSize((prev) => (!isNew && prev && validIds.has(String(prev)) ? prev : defVal));
  }, [product, sortedSizes, identifier]);

  const selectedSizeObj = useMemo(
    () => sortedSizes.find((s) => String(s._id || s.id || s.name || s) === String(selectedSize)) || null,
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
        selectedSizeObj,
      }),
    [product, selectedPurity, selectedColor, selectedCarat, selectedQuality, selectedSizeObj]
  );

  const currentVariantReqKey = useMemo(() => {
    if (!product) return '';
    return `${product._id || product.basicInfo?.slug || identifier}:${JSON.stringify(currentVariantAttrs)}`;
  }, [product, identifier, currentVariantAttrs]);

  // Dynamic server variant lookup when user changes attributes (passing exact IDs)
  useEffect(() => {
    if (!product || !isGold) return;
    if (!selectedPurity && !selectedColor && !selectedCarat && !selectedQuality) return;

    const currentVariants = Array.isArray(product.variants) ? product.variants : [];
    const hasExactFetched = currentVariantReqKey && currentVariants.some((v) => v._fetchedAttrsKey === currentVariantReqKey);
    if (hasExactFetched) return;

    const hasMatchingVariant = currentVariants.some((v) => {
      const vP = referenceName(v.metalPurity || v.metalPurityId) || '';
      const vC = referenceName(v.metalColorId || v.metalColor) || '';
      const vCt = Number(v.centerDiamondWeight || v.colorStoneWeight || v.caratWeight || 0);
      const vQ = [
        referenceName(v.diamondColor || v.diamondColorId) || '',
        referenceName(v.diamondClarity || v.diamondClarityId) || '',
      ]
        .filter(Boolean)
        .join(' · ');

      const pOk = !selectedPurity || normPurity(vP) === normPurity(selectedPurity);
      const cOk = !selectedColor || !vC || vC.toLowerCase() === selectedColor.toLowerCase();
      const ctOk = !isCenterDriven || !selectedCarat || vCt === Number(selectedCarat);
      let qOk = (isColorStone && sideDiamondQualities.length <= 1) || !selectedQuality;
      if (!qOk) {
        if (vQ) {
          qOk = normQuality(vQ) === normQuality(selectedQuality);
        } else if (v.combination) {
          const parts = selectedQuality.split(/\s*·\s*/).map((t) => t.trim().toLowerCase());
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
        if (nextData && Array.isArray(nextData.variants) && nextData.variants.length > 0) {
          const stamped = nextData.variants.map((item, idx) =>
            idx === 0 ? { ...item, _fetchedAttrsKey: currentVariantReqKey } : item
          );
          setProduct((prev) => {
            if (!prev) return prev;
            const prevVariants = Array.isArray(prev.variants) ? prev.variants : [];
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
                    item?.centerDiamondWeight || item?.colorStoneWeight || item?.caratWeight || '',
                    referenceName(item?.diamondColor || item?.diamondColorId),
                    referenceName(item?.diamondClarity || item?.diamondClarityId),
                  ].join('|')
              );
            const nextByKey = new Map(stamped.map((item) => [getKey(item), item]));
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
    identifier,
  ]);

  // Match active variant from variants array
  const selectedVariant = useMemo(() => {
    const raw = Array.isArray(product?.variants) ? product.variants : [];
    if (!raw.length) return null;

    if (currentVariantReqKey) {
      const fetchedExact = raw.find((v) => v._fetchedAttrsKey === currentVariantReqKey);
      if (fetchedExact) return fetchedExact;
    }

    const matchQ = (v) => {
      if (!selectedQuality || (isColorStone && sideDiamondQualities.length <= 1)) return true;
      const col = referenceName(v.diamondColor || v.diamondColorId) || '';
      const cla = referenceName(v.diamondClarity || v.diamondClarityId) || '';
      const q = [col, cla].filter(Boolean).join(' · ');
      if (q && normQuality(q) === normQuality(selectedQuality)) return true;
      if (v.combination) {
        const parts = selectedQuality.split(/\s*·\s*/).map((t) => t.trim().toLowerCase());
        return parts.every((pt) => v.combination.toLowerCase().includes(pt));
      }
      return false;
    };

    const exact = raw.find((v) => {
      const p = referenceName(v.metalPurity || v.metalPurityId) || '';
      const c = referenceName(v.metalColorId || v.metalColor) || '';
      const ct = Number(v.centerDiamondWeight || v.colorStoneWeight || v.caratWeight || 0);
      return (
        (!selectedPurity || normPurity(p) === normPurity(selectedPurity)) &&
        (!selectedColor || !c || c.toLowerCase() === selectedColor.toLowerCase()) &&
        (!isCenterDriven || !selectedCarat || ct === Number(selectedCarat)) &&
        matchQ(v)
      );
    });
    return exact || raw[0];
  }, [product, selectedPurity, selectedColor, selectedCarat, selectedQuality, sideDiamondQualities.length, currentVariantReqKey, isCenterDriven, isColorStone]);

  const resolveColorImageEntry = useCallback(
    (colorName) => {
      if (!product || !Array.isArray(product.colorImages) || !colorName) return null;
      const target = String(colorName).trim().toLowerCase();
      return (
        product.colorImages.find((ci) => {
          if (!ci || ci.status === 'inactive') return false;
          const cName = String(ci.metalColorId?.name || '').trim();
          if (cName && cName.toLowerCase() === target) return true;
          const ciId = String(ci.metalColorId?._id || ci.metalColorId || '');
          const matchedFromList = colors.find((c) => c._id && String(c._id) === ciId);
          return Boolean(matchedFromList && matchedFromList.name?.toLowerCase() === target);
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
      categoryLabel: vtoCat.name || 'Try-On',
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
      url: m.url,
    }));
    if (vtoData?.vtoImageUrl && vtoData?.lightImageUrl) {
      const insertAt = base.length > 0 ? 1 : 0;
      base.splice(insertAt, 0, {
        key: `vto-${selectedColor || 'default'}`,
        mediaType: 'vto',
        vtoData,
      });
    }
    return base;
  }, [mediaList, vtoData, selectedColor]);

  const lightboxSlides = useMemo(
    () => gallerySlides.map((m, idx) => ({ ...m, mediaIdx: idx })),
    [gallerySlides]
  );

  const stepLightbox = useCallback(
    (delta) => {
      if (lightboxSlides.length <= 1) return;
      setActiveMediaIdx((prevIdx) => {
        const pos = lightboxSlides.findIndex((s) => s.mediaIdx === prevIdx);
        const safePos = pos >= 0 ? pos : 0;
        const nextPos = (safePos + delta + lightboxSlides.length) % lightboxSlides.length;
        return lightboxSlides[nextPos].mediaIdx;
      });
    },
    [lightboxSlides]
  );

  useEffect(() => {
    if (!lightboxOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setLightboxOpen(false);
      } else if ((e.key === 'ArrowRight' || e.key === 'ArrowDown') && lightboxSlides.length > 1) {
        e.preventDefault();
        stepLightbox(1);
      } else if ((e.key === 'ArrowLeft' || e.key === 'ArrowUp') && lightboxSlides.length > 1) {
        e.preventDefault();
        stepLightbox(-1);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [lightboxOpen, lightboxSlides.length, stepLightbox]);

  useEffect(() => {
    if (!lightboxOpen) return undefined;
    const stageEl = lightboxStageRef.current;
    if (!stageEl) return undefined;

    const handleWheel = (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (lightboxSlides.length <= 1) return;

      const now = Date.now();
      if (now - lastLightboxWheelTimeRef.current < 220) return;

      const primaryDelta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      if (Math.abs(primaryDelta) < 12) return;

      stepLightbox(primaryDelta > 0 ? 1 : -1);
      lastLightboxWheelTimeRef.current = now;
    };

    stageEl.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      stageEl.removeEventListener('wheel', handleWheel);
    };
  }, [lightboxOpen, lightboxSlides.length, stepLightbox]);

  useEffect(() => {
    setActiveMediaIdx(0);
  }, [selectedColor]);

  // Price & breakup computation
  const priceBreakup = useMemo(() => {
    const v = selectedVariant || {};
    const baseFinal =
      Number(v.price) || Number(product?.pricing?.salePrice) || Number(product?.pricing?.mrp) || 0;
    if (!baseFinal) return null;

    const gstPct = Number(product?.pricing?.gstPercentage ?? 3) / 100;
    const baseSubtotal = Math.round((baseFinal / (1 + gstPct)) * 100) / 100;
    const rawMetalWeight = Number(v.metalWeight || product?.specifications?.metalWeight || 0);
    const adjMetalWeight = computeSizeAdjustedMetalWeight(rawMetalWeight, selectedSizeObj, product);
    const weightMult = rawMetalWeight > 0 ? adjMetalWeight / rawMetalWeight : 1;

    const baseLabour = Number(v.labourCharge || product?.pricing?.baseLabourCharge || 0);
    const labourCharge = Math.round(baseLabour * weightMult * 100) / 100;
    const certificateCharge = Number(v.certificateCharge || product?.pricing?.certificateCharge || 0);

    const sideRows = Array.isArray(product?.sideDiamondRows) ? product.sideDiamondRows : [];
    const matchedSideRow =
      sideRows.find((r) => {
        const col = referenceName(r?.diamondColor || r?.diamondColorId) || '';
        const cla = referenceName(r?.diamondClarity || r?.diamondClarityId) || '';
        const rowQ = [col, cla].filter(Boolean).join(' · ');
        const vCol = referenceName(v.diamondColor || v.diamondColorId) || '';
        const vCla = referenceName(v.diamondClarity || v.diamondClarityId) || '';
        const vQ = selectedQuality || [vCol, vCla].filter(Boolean).join(' · ');
        return vQ && rowQ && normQuality(rowQ) === normQuality(vQ);
      }) || sideRows[0] || null;

    const csRows = Array.isArray(product?.colorStoneRows) ? product.colorStoneRows : [];
    const matchedColorStoneRow =
      csRows.find((r) => Number(r?.caratWeight || 0) === Number(selectedCarat || v.colorStoneWeight || 0)) ||
      csRows[0] ||
      null;

    let diamondCost = isColorStone
      ? Number(v.sideDiamondCost || 0)
      : Number(
          v.centerDiamondCost !== undefined || v.sideDiamondCost !== undefined
            ? Number(v.centerDiamondCost || 0) + Number(v.sideDiamondCost || 0)
            : v.diamondCost || 0
        );

    const diamondCarat = isColorStone
      ? Number(v.sideDiamondWeight || matchedSideRow?.caratWeight || 0)
      : Number(
          Number(v.centerDiamondWeight || 0) + Number(v.sideDiamondWeight || 0) ||
            v.caratWeight ||
            selectedCarat ||
            matchedSideRow?.caratWeight ||
            0
        );

    if (!diamondCost && matchedSideRow) {
      const rate = Number(matchedSideRow.priceINR || 0);
      const wt = Number(matchedSideRow.caratWeight || diamondCarat || 0);
      if (rate > 0 && wt > 0) {
        diamondCost = Math.round(rate * wt * 100) / 100;
      }
    }

    const colorStoneCost = Number(v.colorStoneCost || 0);
    const sideColorStoneCost = Number(v.sideColorStoneCost || 0);
    const totalStoneCost = isColorStone
      ? diamondCost + colorStoneCost + sideColorStoneCost
      : diamondCost + sideColorStoneCost;

    const metalRate = Number(v.metalRate || product?.pricing?.metalRate || 0);
    const baseMetalCost = Math.max(0, baseSubtotal - (totalStoneCost + baseLabour + certificateCharge));
    const effectiveRate =
      metalRate > 0 ? metalRate : rawMetalWeight > 0 ? baseMetalCost / rawMetalWeight : 0;
    const metalCost =
      adjMetalWeight !== rawMetalWeight && effectiveRate > 0
        ? Math.round(adjMetalWeight * effectiveRate * 100) / 100
        : Math.round((Number(v.metalCost) || baseMetalCost) * 100) / 100;

    const subtotal = Math.round((metalCost + totalStoneCost + labourCharge + certificateCharge) * 100) / 100;
    const gstAmount = Math.round(subtotal * gstPct * 100) / 100;
    const finalPrice = Math.round((subtotal + gstAmount) * 100) / 100;

    const colorStoneWeight = Number(
      v.colorStoneWeight || (isColorStone ? v.caratWeight || selectedCarat || matchedColorStoneRow?.caratWeight || 0 : 0)
    );
    const colorStoneRate = Number(v.colorStoneRate || matchedColorStoneRow?.pricePerCarat || 0);
    const colorStoneShape = referenceName(matchedColorStoneRow?.diamondShapeId || matchedColorStoneRow?.diamondShape);

    const sideColorStoneWeight = Number(
      v.sideColorStoneWeight || product?.sideColorStoneRows?.[0]?.caratWeight || 0
    );
    const sideColorStoneRate = Number(v.sideColorStoneRate || product?.sideColorStoneRows?.[0]?.pricePerCarat || 0);
    const sideDiamondPieces = Number(matchedSideRow?.pieces || 0);
    const sideDiamondShape = referenceName(matchedSideRow?.diamondShapeId || matchedSideRow?.diamondShape);
    const sideDiamondQuality = [
      referenceName(matchedSideRow?.diamondColor || matchedSideRow?.diamondColorId),
      referenceName(matchedSideRow?.diamondClarity || matchedSideRow?.diamondClarityId),
    ]
      .filter(Boolean)
      .join(' · ');

    return {
      metalWeight: adjMetalWeight,
      metalRate: effectiveRate,
      metalCost,
      diamondCarat,
      diamondCost,
      sideDiamondPieces,
      sideDiamondShape,
      sideDiamondQuality,
      hasColorStone: Boolean(isColorStone || colorStoneCost > 0 || colorStoneWeight > 0),
      colorStoneWeight,
      colorStoneRate,
      colorStoneShape,
      colorStoneCost,
      hasSideColorStone: Boolean(hasSideColorStone || sideColorStoneCost > 0 || sideColorStoneWeight > 0),
      sideColorStoneWeight,
      sideColorStoneRate,
      sideColorStoneCost,
      labourCharge,
      certificateCharge,
      subtotal,
      gstPercentage: Number(product?.pricing?.gstPercentage ?? 3),
      gstAmount,
      finalPrice: finalPrice > 0 ? finalPrice : baseFinal,
    };
  }, [selectedVariant, product, selectedSizeObj, isColorStone, hasSideColorStone, selectedCarat, selectedQuality]);

  const currentPrice = priceBreakup?.finalPrice || getProductPrice(product) || 0;
  const mrpPrice = Number(product?.pricing?.mrp || 0);
  const savingsPct =
    mrpPrice > currentPrice && currentPrice > 0
      ? Math.round(((mrpPrice - currentPrice) / mrpPrice) * 100)
      : 0;

  const reviewStats = useMemo(() => {
    const total = reviews.length;
    if (!total) return { total: 0, average: '0.0' };
    const sum = reviews.reduce((acc, r) => acc + (Number(r.review?.rating) || 5), 0);
    return { total, average: (sum / total).toFixed(1) };
  }, [reviews]);

  const specsList = useMemo(() => {
    const rows = [];
    const skuCode = selectedVariant?.sku || product?.basicInfo?.sku || '';
    if (skuCode) rows.push({ key: 'Product SKU', value: skuCode });
    if (isGold && selectedPurity) rows.push({ key: 'Metal Purity', value: selectedPurity });
    if (selectedColor) rows.push({ key: 'Metal Tone', value: selectedColor });
    if (priceBreakup?.metalWeight > 0) {
      rows.push({ key: 'Estimated Metal Weight', value: `${priceBreakup.metalWeight} g` });
    }
    if (diamondType && !isSilver) rows.push({ key: 'Stone Origin', value: diamondType });
    if (selectedQuality && !isColorStone && !isSilver) {
      rows.push({ key: 'Diamond Quality', value: selectedQuality });
    }
    if (isColorStone && priceBreakup?.colorStoneWeight > 0) {
      rows.push({
        key: hasSideColorStone ? 'Center Labgrown Gemstone' : 'Center Gemstone Weight',
        value: `${priceBreakup.colorStoneWeight} Ct`,
      });
    }
    if (isColorStone && priceBreakup?.colorStoneShape) {
      rows.push({ key: 'Center Gemstone Shape', value: priceBreakup.colorStoneShape });
    }
    if (hasSideColorStone && priceBreakup?.sideColorStoneWeight > 0) {
      rows.push({ key: 'Side Labgrown Gemstone', value: `${priceBreakup.sideColorStoneWeight} Ct` });
    }
    if (priceBreakup?.diamondCarat > 0) {
      rows.push({
        key: isColorStone ? 'Side Diamond Weight' : 'Total Diamond Weight',
        value: `${priceBreakup.diamondCarat} Ct`,
      });
    }
    if (priceBreakup?.sideDiamondPieces > 0) {
      rows.push({ key: 'Side Diamond Pieces', value: `${priceBreakup.sideDiamondPieces}` });
    }
    if (priceBreakup?.sideDiamondShape) {
      rows.push({ key: 'Side Diamond Shape', value: priceBreakup.sideDiamondShape });
    }
    if (isColorStone && priceBreakup?.sideDiamondQuality && !isSilver) {
      rows.push({ key: 'Side Diamond Quality', value: priceBreakup.sideDiamondQuality });
    }
    if (Array.isArray(product?.basicInfo?.gender) && product.basicInfo.gender.length > 0) {
      rows.push({ key: 'Designed For', value: product.basicInfo.gender.join(', ') });
    }
    (product?.productSpecifications || []).forEach((s) => {
      if (s?.key && s?.value && !rows.some((r) => r.key.toLowerCase() === s.key.toLowerCase())) {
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
    isColorStone,
    hasSideColorStone,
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
      const res = await wishlistAPI.toggle({ refId: product._id, itemType: 'product' });
      const data = res?.data?.data || res?.data || {};
      const confirmed = typeof data.isWishlisted === 'boolean' ? data.isWishlisted : next;
      const wlCount = data.wishlistCount ?? data.items?.length;
      setWishlisted(confirmed);
      if (confirmed) {
        invalidateWishlistCache();
        prefetchWishlist({ force: true });
      } else {
        const nextCached = readCachedWishlist().filter(
          (item) => String(item?.refId || item?._id || item?.id || '') !== String(product._id)
        );
        writeWishlistCache(nextCached);
      }
      window.dispatchEvent(
        new CustomEvent('wishlist:updated', {
          detail: typeof wlCount === 'number' ? { wishlistCount: wlCount } : undefined,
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
      toast('Please sign in to add items to your shopping bag', { id: 'auth-required' });
      navigate('/login', { state: { from: location } });
      return;
    }
    if (sortedSizes.length > 0 && !selectedSize) {
      toast.error(`Please select a ${getSizeLabel(product).toLowerCase()}`);
      return;
    }

    const sizeName = selectedSizeObj
      ? selectedSizeObj.name || String(selectedSizeObj)
      : selectedSize || '';

    const [qColor, qClarity] = String(selectedQuality || '')
      .split('·')
      .map((s) => s.trim())
      .filter(Boolean);
    const resolvedCarat =
      Number(selectedCarat) ||
      Number(priceBreakup?.diamondCarat) ||
      Number(selectedVariant?.centerDiamondWeight || selectedVariant?.caratWeight) ||
      0;
    const resolvedShape =
      referenceName(selectedVariant?.diamondShape || selectedVariant?.diamondShapeId) ||
      referenceName(product?.centerDiamondRows?.[0]?.diamondShapeId) ||
      '';

    const selectedAttributes = {
      ...(isGold && selectedPurity ? { metalPurity: selectedPurity } : {}),
      ...(isSilver ? { metalPurity: 'Silver' } : {}),
      ...(selectedColor ? { metalColor: selectedColor } : {}),
      ...(!isSilver && diamondType ? { diamondType } : {}),
      ...(resolvedShape ? { diamondShape: resolvedShape } : {}),
      ...(qColor && qClarity
        ? { diamondColor: qColor, diamondClarity: qClarity }
        : qColor
          ? { diamondClarity: qColor }
          : {}),
      ...(resolvedCarat > 0 ? { caratWeight: resolvedCarat } : {}),
      ...(sizeName ? { size: sizeName, sizeRange: sizeName } : {}),
    };

    const payload = {
      refId: product._id,
      itemType: 'product',
      quantity: 1,
      price: Number(currentPrice) || 0,
      totalItemPrice: Number(currentPrice) || 0,
      selectedMetal: isSilver ? 'Silver' : [selectedPurity, selectedColor].filter(Boolean).join(' '),
      selectedSize: sizeName,
      selectedQuality: selectedQuality || '',
      selectedCarat: resolvedCarat > 0 ? `${resolvedCarat} Ct` : '',
      selectedVariantSku: selectedVariant?.sku || product.basicInfo?.sku || '',
      selectedAttributes,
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
          detail: typeof totalItems === 'number' ? { totalItems } : undefined,
        })
      );
      toast.success('Added to your shopping bag!');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not add item to bag');
    } finally {
      setAddingToCart(false);
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!product?._id) return;
    if (!reviewForm.name.trim() || !reviewForm.comment.trim()) {
      toast.error('Please enter your name and review comment');
      return;
    }
    try {
      setSubmittingReview(true);
      await reviewsAPI.create({
        productId: product._id,
        customer: {
          name: reviewForm.name.trim(),
          email: reviewForm.email.trim() || undefined,
        },
        review: {
          rating: Number(reviewForm.rating) || 5,
          title: reviewForm.title.trim() || 'Verified Review',
          comment: reviewForm.comment.trim(),
        },
      });
      toast.success('Thank you! Your review has been submitted for approval.');
      setShowReviewForm(false);
      setReviewForm((p) => ({ ...p, title: '', comment: '' }));
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not submit review');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleShare = async () => {
    const shareUrl = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: getProductTitle(product), url: shareUrl });
        return;
      } catch {
        // Fallback to copy
      }
    }
    navigator.clipboard?.writeText(shareUrl);
    toast.success('Product link copied');
  };

  const buildColorSwatchGradient = useCallback((c) => {
    if (c.colorCode && c.colorCodeEnd) {
      return `linear-gradient(135deg, ${c.colorCode} 0%, ${c.colorCodeEnd} 100%)`;
    }
    const lower = String(c.name || '').toLowerCase();
    if (lower.includes('yellow')) return 'linear-gradient(135deg, #F5D382 0%, #B38B34 100%)';
    if (lower.includes('rose') || lower.includes('pink')) {
      return 'linear-gradient(135deg, #F4C4B1 0%, #B76E79 100%)';
    }
    if (lower.includes('white') || lower.includes('silver')) {
      return 'linear-gradient(135deg, #FFFFFF 0%, #CBD5E1 100%)';
    }
    return c.colorCode || '#e2e8f0';
  }, []);

  if (loading && !product) {
    return (
      <div className="frontend-b flex flex-col">
        <Header storeSettings={storeSettings} />
        <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 sm:px-6 lg:px-10 py-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 aspect-square rounded-3xl bg-[#eae8ff]/50 animate-pulse" />
            <div className="lg:col-span-5 space-y-4">
              <div className="h-8 w-3/4 rounded-xl bg-[#eae8ff]/60 animate-pulse" />
              <div className="h-6 w-1/3 rounded-xl bg-[#eae8ff]/60 animate-pulse" />
              <div className="h-44 rounded-2xl bg-[#eae8ff]/40 animate-pulse" />
              <div className="h-12 rounded-full bg-[#eae8ff]/60 animate-pulse" />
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
        <Header storeSettings={storeSettings} />
        <main className="mx-auto flex max-w-xl flex-1 flex-col items-center justify-center px-6 py-24 text-center space-y-4">
          <HiOutlineSparkles className="h-10 w-10 text-[#6f57d2]" />
          <h1 className="fb-brand-font text-2xl text-[#241b52]">Creation Not Found</h1>
          <p className="text-xs sm:text-sm text-[#5a527a]">
            The jewellery piece you are looking for may have been moved or updated.
          </p>
          <Link
            to="/shop"
            className="rounded-full bg-[#241b52] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#3a2e78] transition"
          >
            Browse Fine Jewellery
          </Link>
        </main>
        <Footer storeSettings={storeSettings} />
      </div>
    );
  }

  const title = getProductTitle(product);
  const categoryObj = product?.categoryIds?.[0] || null;
  const activeMedia = gallerySlides[activeMediaIdx] || gallerySlides[0] || null;
  const activeSku = selectedVariant?.sku || product?.basicInfo?.sku || '';

  return (
    <div className="frontend-b flex flex-col pb-16 sm:pb-0">
      <Header storeSettings={storeSettings} />

      <main className="flex-1 bg-white">
        {/* Top Breadcrumb Bar */}
        <div className="border-b border-[#eceaf6] bg-[#faf9ff]">
          <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-2 px-3 sm:px-6 lg:px-10 py-2.5 sm:py-3 text-[11px] sm:text-xs text-[#5a527a]">
            <nav className="flex flex-wrap items-center gap-1.5 min-w-0 max-w-full">
              <Link to="/" className="hover:text-[#6f57d2] transition shrink-0">
                Home
              </Link>
              <span className="shrink-0">/</span>
              {categoryObj?.name ? (
                <>
                  <Link
                    to={`/shop?category=${encodeURIComponent(categoryObj.slug || categoryObj._id)}`}
                    className="hover:text-[#6f57d2] transition shrink-0"
                  >
                    {categoryObj.name}
                  </Link>
                  <span className="shrink-0">/</span>
                </>
              ) : (
                <>
                  <Link to="/shop" className="hover:text-[#6f57d2] transition shrink-0">
                    Shop
                  </Link>
                  <span className="shrink-0">/</span>
                </>
              )}
              <span className="truncate font-medium text-[#241b52] max-w-[220px] sm:max-w-md lg:max-w-lg">
                {title}
              </span>
            </nav>
            {activeSku && (
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <span className="rounded-full border border-[#dcd7f3] bg-white px-2.5 sm:px-3.5 py-0.5 sm:py-1 text-[11px] sm:text-[13px] font-medium tracking-wide text-[#5a527a] shadow-sm">
                  SKU: <span className="font-semibold text-[#241b52] select-all">{activeSku}</span>
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Main 2-Column Showcase */}
        <section className="mx-auto max-w-[1360px] px-3 sm:px-6 lg:px-10 py-5 sm:py-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-11 items-start">
              {/* Left: Studio Gallery */}
              {(() => {
                const LENS_SIZE = 160;
                const ZOOM_FACTOR = 2.6;
                const isImageActive = Boolean(
                  activeMedia && activeMedia.mediaType !== 'video' && activeMedia.mediaType !== 'vto'
                );

                const updateLensCoords = (e) => {
                  if (!isImageActive || !zoomContainerRef.current) return;
                  const rect = zoomContainerRef.current.getBoundingClientRect();
                  const x = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
                  const y = Math.max(0, Math.min(e.clientY - rect.top, rect.height));
                  setLensCoords({ x, y, width: rect.width, height: rect.height });
                };

                const lensLeft =
                  lensCoords.width > 0
                    ? Math.max(0, Math.min(lensCoords.x - LENS_SIZE / 2, lensCoords.width - LENS_SIZE))
                    : 0;
                const lensTop =
                  lensCoords.height > 0
                    ? Math.max(0, Math.min(lensCoords.y - LENS_SIZE / 2, lensCoords.height - LENS_SIZE))
                    : 0;

                return (
                  <div className="lg:col-span-6 w-full max-w-[560px] mx-auto space-y-4 lg:sticky lg:top-28">
                    <div
                      ref={zoomContainerRef}
                      onMouseEnter={(e) => {
                        if (!isImageActive) return;
                        updateLensCoords(e);
                        setLensHovered(true);
                      }}
                      onMouseMove={updateLensCoords}
                      onMouseLeave={() => setLensHovered(false)}
                      onTouchStart={() => setLensHovered(false)}
                      className={`group relative aspect-square overflow-hidden rounded-3xl border border-[#eceaf6] bg-[#faf9ff] select-none ${
                        isImageActive ? 'cursor-crosshair' : ''
                      }`}
                    >
                      {activeMedia ? (
                        activeMedia.mediaType === 'vto' ? (
                          <VtoGalleryCard
                            vtoData={activeMedia.vtoData}
                            skinTone={skinTone}
                            onSkinToneChange={setSkinTone}
                            onClick={() => setLightboxOpen(true)}
                            sliderClassName={gallerySlides.length > 1 ? 'right-14 sm:right-16' : 'right-3 sm:right-5'}
                            className="h-full w-full !border-0"
                          />
                        ) : activeMedia.mediaType === 'video' ? (
                          <video
                            key={activeMedia.url}
                            src={activeMedia.url}
                            autoPlay
                            loop
                            muted
                            playsInline
                            controls
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <img
                            src={activeMedia.url}
                            alt={title}
                            onClick={() => setLightboxOpen(true)}
                            draggable={false}
                            className="h-full w-full object-cover"
                          />
                        )
                      ) : (
                        <div className="flex h-full items-center justify-center text-xs text-[#8b84a8]">
                          No studio image available
                        </div>
                      )}

                      {/* Floating Magnifier Loupe Lens (Desktop Hover on Images) */}
                      {isImageActive && lensHovered && lensCoords.width > 0 && (
                        <div
                          className="hidden sm:block absolute pointer-events-none z-20 border border-white/90 rounded-sm overflow-hidden bg-white"
                          style={{
                            width: `${LENS_SIZE}px`,
                            height: `${LENS_SIZE}px`,
                            left: `${lensLeft}px`,
                            top: `${lensTop}px`,
                            boxShadow:
                              '0 16px 36px -4px rgba(0, 0, 0, 0.35), 0 6px 14px -2px rgba(0, 0, 0, 0.25), inset 0 0 0 1px rgba(255, 255, 255, 0.7)',
                          }}
                        >
                          <div
                            style={{
                              position: 'absolute',
                              width: `${lensCoords.width}px`,
                              height: `${lensCoords.height}px`,
                              left: `${-lensLeft}px`,
                              top: `${-lensTop}px`,
                              transformOrigin: `${lensCoords.x}px ${lensCoords.y}px`,
                              transform: `scale(${ZOOM_FACTOR})`,
                            }}
                            className="bg-white"
                          >
                            <img
                              src={activeMedia.url}
                              alt=""
                              draggable={false}
                              className="h-full w-full object-cover"
                            />
                          </div>
                        </div>
                      )}

                      {isImageActive && (
                        <div className="hidden sm:block absolute bottom-3 right-3 z-10 rounded-full bg-black/55 px-2.5 py-0.5 text-[10px] font-medium text-white opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                          Click to expand
                        </div>
                      )}

                      {/* Floating Controls */}
                      <div
                        onMouseEnter={() => setLensHovered(false)}
                        className="absolute right-2.5 top-2.5 sm:right-4 sm:top-4 z-30 flex flex-col gap-1.5 sm:gap-2"
                      >
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleWishlist();
                          }}
                          aria-label="Toggle wishlist"
                          className="flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-[#eceaf6] bg-white/95 text-[#241b52] shadow-sm hover:scale-105 transition cursor-pointer"
                        >
                          {wishlisted ? (
                            <HiHeart className="h-4 w-4 sm:h-5 sm:w-5 text-rose-500" />
                          ) : (
                            <HiOutlineHeart className="h-4 w-4 sm:h-5 sm:w-5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleShare();
                          }}
                          aria-label="Share product"
                          className="flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-[#eceaf6] bg-white/95 text-[#241b52] shadow-sm hover:scale-105 transition cursor-pointer"
                        >
                          <HiOutlineShare className="h-4 w-4 sm:h-5 sm:w-5" />
                        </button>
                        {activeMedia && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setLightboxOpen(true);
                            }}
                            aria-label="Expand media"
                            className="flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-[#eceaf6] bg-white/95 text-[#241b52] shadow-sm hover:scale-105 transition cursor-pointer"
                          >
                            <HiOutlineArrowsExpand className="h-4 w-4 sm:h-5 sm:w-5" />
                          </button>
                        )}
                      </div>

                      {gallerySlides.length > 1 && (
                        <>
                          <button
                            type="button"
                            onMouseEnter={() => setLensHovered(false)}
                            onClick={(e) => {
                              e.stopPropagation();
                              setLensHovered(false);
                              setActiveMediaIdx((i) => (i - 1 + gallerySlides.length) % gallerySlides.length);
                            }}
                            aria-label="Previous image"
                            className="absolute left-3 top-1/2 -translate-y-1/2 z-30 flex h-9 w-9 items-center justify-center rounded-full bg-white/85 text-[#241b52] shadow hover:bg-white transition cursor-pointer"
                          >
                            <HiOutlineChevronLeft className="h-5 w-5" />
                          </button>
                          <button
                            type="button"
                            onMouseEnter={() => setLensHovered(false)}
                            onClick={(e) => {
                              e.stopPropagation();
                              setLensHovered(false);
                              setActiveMediaIdx((i) => (i + 1) % gallerySlides.length);
                            }}
                            aria-label="Next image"
                            className="absolute right-3 top-1/2 -translate-y-1/2 z-30 flex h-9 w-9 items-center justify-center rounded-full bg-white/85 text-[#241b52] shadow hover:bg-white transition cursor-pointer"
                          >
                            <HiOutlineChevronRight className="h-5 w-5" />
                          </button>
                        </>
                      )}
                    </div>

                    {/* Thumbnail Strip */}
                    {gallerySlides.length > 1 && (
                      <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-1">
                        {gallerySlides.map((m, idx) => {
                          const isSelected = idx === activeMediaIdx;
                          return (
                            <button
                              key={m.key}
                              type="button"
                              onClick={() => {
                                setLensHovered(false);
                                setActiveMediaIdx(idx);
                              }}
                              aria-label={m.mediaType === 'vto' ? 'Virtual Try-On view' : `Product view ${idx + 1}`}
                              className={`relative h-16 w-16 sm:h-20 sm:w-20 shrink-0 overflow-hidden rounded-2xl border-2 bg-[#faf9ff] transition cursor-pointer ${
                                isSelected
                                  ? 'border-[#6f57d2] ring-2 ring-[#6f57d2]/20'
                                  : 'border-[#eceaf6] hover:border-[#c8bef2]'
                              }`}
                            >
                              {m.mediaType === 'vto' ? (
                                <div className="relative h-full w-full bg-white">
                                  <VtoGalleryCard
                                    vtoData={m.vtoData}
                                    skinTone={skinTone}
                                    showSlider={false}
                                    compact
                                    className="h-full w-full !border-0"
                                  />
                                  <span className="absolute bottom-1 left-1/2 -translate-x-1/2 z-20 rounded-full bg-[#241b52]/85 px-1.5 py-[1px] text-[8px] font-bold uppercase tracking-wider text-white whitespace-nowrap">
                                    Try On
                                  </span>
                                </div>
                              ) : m.mediaType === 'video' ? (
                                <div className="relative h-full w-full bg-white">
                                  <video
                                    src={`${m.url}#t=0.1`}
                                    muted
                                    playsInline
                                    preload="metadata"
                                    className="h-full w-full object-cover pointer-events-none"
                                  />
                                  <span className="absolute inset-0 flex items-center justify-center bg-black/15">
                                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-[#241b52] shadow-sm">
                                      <HiOutlinePlay className="h-3.5 w-3.5 translate-x-[0.5px]" />
                                    </span>
                                  </span>
                                </div>
                              ) : (
                                <img src={m.url} alt="" className="h-full w-full object-cover" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })()}

            {/* Right: Configuration & Order Panel */}
            <div className="lg:col-span-6 space-y-4 sm:space-y-5">
              {/* Header & Price */}
              <div className="space-y-2 border-b border-[#eceaf6] pb-4">
                {(categoryObj?.name || reviewStats.total > 0) && (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    {categoryObj?.name ? (
                      <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#7b67d6]">
                        {categoryObj.name}
                      </span>
                    ) : (
                      <span />
                    )}
                    {reviewStats.total > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          document.getElementById('fb-product-reviews')?.scrollIntoView({ behavior: 'smooth' });
                        }}
                        className="inline-flex items-center gap-1 text-[11px] text-[#5a527a] hover:text-[#241b52] transition cursor-pointer"
                      >
                        <HiStar className="h-3.5 w-3.5 text-[#eab308]" />
                        <span className="font-semibold text-[#241b52]">{reviewStats.average}</span>
                        <span className="text-[#8b84a8]">({reviewStats.total} reviews)</span>
                      </button>
                    )}
                  </div>
                )}

                <h1 className="text-[18px] sm:text-[21px] font-semibold leading-[1.35] tracking-[-0.01em] text-[#241b52]">
                  {title}
                </h1>

                {/* Price & Utility Row */}
                <div className="pt-1.5 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex flex-wrap items-baseline gap-2.5">
                      <span className="text-2xl sm:text-[26px] font-semibold tracking-tight text-[#241b52]">
                        {formatInr(currentPrice)}
                      </span>
                      {savingsPct > 0 && (
                        <>
                          <span className="text-xs sm:text-sm text-[#8b84a8] line-through">
                            {formatInr(mrpPrice)}
                          </span>
                          <span className="text-[11px] font-semibold text-[#6f57d2]">
                            Save {savingsPct}%
                          </span>
                        </>
                      )}
                    </div>
                    <SimilarProductsButton product={product} variant="pill" stopPropagation={false} />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 sm:grid sm:grid-cols-[1fr_auto_1fr]">
                    <p className="text-[11px] text-[#6d658f] sm:justify-self-start">
                      (MRP Incl. of all taxes)
                    </p>
                    {priceBreakup && (
                      <button
                        type="button"
                        onClick={() => setShowBreakup((p) => !p)}
                        aria-expanded={showBreakup}
                        className="inline-flex items-center gap-1 rounded-full border border-[#e3dff4] bg-[#faf9fd] px-2.5 py-0.5 text-[11px] font-medium text-[#241b52] hover:border-[#6f57d2] hover:text-[#6f57d2] transition cursor-pointer sm:justify-self-center"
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
                  {showBreakup && priceBreakup && (
                    <div className="mt-3 rounded-2xl border border-[#eceaf6] bg-white px-4 py-3.5 shadow-2xs overflow-x-auto">
                      {(() => {
                        const metalLabel =
                          [selectedPurity, selectedColor].filter(Boolean).join(' ') ||
                          (isSilver ? 'Silver' : 'Metal');
                        const rawDiamondQ = (
                          isColorStone ? priceBreakup.sideDiamondQuality : selectedQuality
                        )
                          .replace(/\s*·\s*/g, ' / ')
                          .trim();
                        const diamondLabel = rawDiamondQ
                          ? `Diamond (${rawDiamondQ})`
                          : isColorStone
                          ? 'Side Diamond'
                          : 'Diamond';

                        return (
                          <table className="w-full text-left border-collapse lining-nums tabular-nums">
                            <thead>
                              <tr className="border-b border-[#eceaf6] text-[10px] sm:text-[10.5px] font-medium text-[#8b84a8] uppercase tracking-wider">
                                <th className="pb-2.5 px-1.5 font-medium text-left">COMPONENT</th>
                                <th className="pb-2.5 px-1.5 font-medium text-center">RATE</th>
                                <th className="pb-2.5 px-1.5 font-medium text-center">WEIGHT</th>
                                <th className="pb-2.5 px-1.5 font-medium text-right">VALUE</th>
                              </tr>
                            </thead>
                            <tbody className="text-xs sm:text-[13px]">
                              {/* METALS */}
                              <tr>
                                <td
                                  colSpan={4}
                                  className="pt-3.5 pb-1 px-1.5 text-[10.5px] font-bold tracking-wider text-[#241b52] uppercase"
                                >
                                  METALS
                                </td>
                              </tr>
                              <tr>
                                <td className="py-1.5 px-1.5 text-[#3a315e]">{metalLabel}</td>
                                <td className="py-1.5 px-1.5 text-center text-[#5a527a] whitespace-nowrap">
                                  {formatBreakdownRate(priceBreakup.metalRate, 'g')}
                                </td>
                                <td className="py-1.5 px-1.5 text-center text-[#5a527a] whitespace-nowrap">
                                  {formatBreakdownWeight(priceBreakup.metalWeight, 'g')}
                                </td>
                                <td className="py-1.5 px-1.5 text-right text-[#241b52] whitespace-nowrap">
                                  {formatBreakdownValue(priceBreakup.metalCost)}
                                </td>
                              </tr>

                              {/* GEMSTONES */}
                              {(priceBreakup.hasColorStone || priceBreakup.hasSideColorStone) && (
                                <>
                                  <tr>
                                    <td
                                      colSpan={4}
                                      className="pt-3.5 pb-1 px-1.5 text-[10.5px] font-bold tracking-wider text-[#241b52] uppercase"
                                    >
                                      GEMSTONES
                                    </td>
                                  </tr>
                                  {priceBreakup.hasColorStone && (
                                    <tr>
                                      <td className="py-1.5 px-1.5 text-[#3a315e]">
                                        {priceBreakup.hasSideColorStone
                                          ? 'Center Labgrown Gemstone'
                                          : 'Labgrown Gemstone'}
                                      </td>
                                      <td className="py-1.5 px-1.5 text-center text-[#5a527a] whitespace-nowrap">
                                        {formatBreakdownRate(priceBreakup.colorStoneRate, 'ct')}
                                      </td>
                                      <td className="py-1.5 px-1.5 text-center text-[#5a527a] whitespace-nowrap">
                                        {formatBreakdownWeight(priceBreakup.colorStoneWeight, 'cts')}
                                      </td>
                                      <td className="py-1.5 px-1.5 text-right text-[#241b52] whitespace-nowrap">
                                        {formatBreakdownValue(priceBreakup.colorStoneCost)}
                                      </td>
                                    </tr>
                                  )}
                                  {priceBreakup.hasSideColorStone && (
                                    <tr>
                                      <td className="py-1.5 px-1.5 text-[#3a315e]">
                                        Side Labgrown Gemstone
                                      </td>
                                      <td className="py-1.5 px-1.5 text-center text-[#5a527a] whitespace-nowrap">
                                        {formatBreakdownRate(priceBreakup.sideColorStoneRate, 'ct')}
                                      </td>
                                      <td className="py-1.5 px-1.5 text-center text-[#5a527a] whitespace-nowrap">
                                        {formatBreakdownWeight(priceBreakup.sideColorStoneWeight, 'cts')}
                                      </td>
                                      <td className="py-1.5 px-1.5 text-right text-[#241b52] whitespace-nowrap">
                                        {formatBreakdownValue(priceBreakup.sideColorStoneCost)}
                                      </td>
                                    </tr>
                                  )}
                                </>
                              )}

                              {/* DIAMONDS */}
                              {(!isColorStone ||
                                priceBreakup.diamondCarat > 0 ||
                                priceBreakup.diamondCost > 0) && (
                                <>
                                  <tr>
                                    <td
                                      colSpan={4}
                                      className="pt-3.5 pb-1 px-1.5 text-[10.5px] font-bold tracking-wider text-[#241b52] uppercase"
                                    >
                                      DIAMONDS
                                    </td>
                                  </tr>
                                  <tr>
                                    <td className="py-1.5 px-1.5 text-[#3a315e]">{diamondLabel}</td>
                                    <td className="py-1.5 px-1.5 text-center text-[#8b84a8]">-</td>
                                    <td className="py-1.5 px-1.5 text-center text-[#5a527a] whitespace-nowrap">
                                      {formatBreakdownWeight(priceBreakup.diamondCarat, 'cts')}
                                    </td>
                                    <td className="py-1.5 px-1.5 text-right text-[#241b52] whitespace-nowrap">
                                      {formatBreakdownValue(priceBreakup.diamondCost)}
                                    </td>
                                  </tr>
                                </>
                              )}

                              {/* MAKING CHARGES */}
                              <tr>
                                <td
                                  colSpan={4}
                                  className="pt-3.5 pb-1 px-1.5 text-[10.5px] font-bold tracking-wider text-[#241b52] uppercase"
                                >
                                  MAKING CHARGES
                                </td>
                              </tr>
                              <tr>
                                <td className="py-1.5 px-1.5 text-[#3a315e]">Making Charge</td>
                                <td className="py-1.5 px-1.5 text-center text-[#8b84a8]">-</td>
                                <td className="py-1.5 px-1.5 text-center text-[#8b84a8]">-</td>
                                <td className="py-1.5 px-1.5 text-right text-[#241b52] whitespace-nowrap">
                                  {formatBreakdownValue(priceBreakup.labourCharge)}
                                </td>
                              </tr>

                              {/* OTHER CHARGES */}
                              <tr>
                                <td
                                  colSpan={4}
                                  className="pt-3.5 pb-1 px-1.5 text-[10.5px] font-bold tracking-wider text-[#241b52] uppercase"
                                >
                                  OTHER CHARGES
                                </td>
                              </tr>
                              <tr>
                                <td className="py-1.5 px-1.5 text-[#3a315e]">Certificate Charge</td>
                                <td className="py-1.5 px-1.5 text-center text-[#8b84a8]">-</td>
                                <td className="py-1.5 px-1.5 text-center text-[#8b84a8]">-</td>
                                <td className="py-1.5 px-1.5 text-right text-[#241b52] whitespace-nowrap">
                                  {formatBreakdownValue(priceBreakup.certificateCharge)}
                                </td>
                              </tr>

                              {/* SUMMARY */}
                              <tr>
                                <td
                                  colSpan={4}
                                  className="pt-3.5 pb-1 px-1.5 text-[10.5px] font-bold tracking-wider text-[#241b52] uppercase"
                                >
                                  SUMMARY
                                </td>
                              </tr>
                              <tr>
                                <td className="py-1.5 px-1.5 text-[#3a315e]">Subtotal</td>
                                <td className="py-1.5 px-1.5 text-center text-[#8b84a8]">-</td>
                                <td className="py-1.5 px-1.5 text-center text-[#8b84a8]">-</td>
                                <td className="py-1.5 px-1.5 text-right text-[#241b52] whitespace-nowrap">
                                  {formatBreakdownValue(priceBreakup.subtotal)}
                                </td>
                              </tr>
                              <tr>
                                <td className="py-1.5 px-1.5 text-[#3a315e]">
                                  GST ({priceBreakup.gstPercentage}%)
                                </td>
                                <td className="py-1.5 px-1.5 text-center text-[#8b84a8]">-</td>
                                <td className="py-1.5 px-1.5 text-center text-[#8b84a8]">-</td>
                                <td className="py-1.5 px-1.5 text-right text-[#241b52] whitespace-nowrap">
                                  {formatBreakdownValue(priceBreakup.gstAmount)}
                                </td>
                              </tr>
                              <tr className="border-t border-[#eceaf6]">
                                <td className="pt-3 pb-1 px-1.5 font-bold text-[#241b52] text-[13px] sm:text-sm">
                                  Grand Total
                                </td>
                                <td className="pt-3 pb-1 px-1.5 text-center text-[#8b84a8]">-</td>
                                <td className="pt-3 pb-1 px-1.5 text-center text-[#8b84a8]">-</td>
                                <td className="pt-3 pb-1 px-1.5 text-right font-bold text-[#241b52] text-[13px] sm:text-sm whitespace-nowrap">
                                  {formatBreakdownValue(priceBreakup.finalPrice)}
                                </td>
                              </tr>
                            </tbody>
                          </table>
                        );
                      })()}
                    </div>
                  )}
                </div>
              </div>

              <ProductOffersSection coupons={coupons} />

              {/* Unified Configuration Card */}
              {(colors.length > 0 ||
                (isGold && purities.length > 0) ||
                (!isColorStone && qualities.length > 0) ||
                (isColorStone && sideDiamondQualities.length > 0) ||
                (isCenterDriven && carats.length > 0) ||
                sortedSizes.length > 0) && (
                <div className="rounded-2xl border border-[#eceaf6] bg-[#fcfbfe] px-4 sm:px-5 divide-y divide-[#efedf7]">
                  {colors.length > 0 && (
                    <div className="py-3.5">
                      <div className="flex items-center justify-between text-xs mb-2">
                        <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6b638d]">
                          Metal Tone
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {colors.map((c) => {
                          const active = selectedColor?.toLowerCase() === c.name.toLowerCase();
                          return (
                            <button
                              key={c.name}
                              type="button"
                              onClick={() => setSelectedColor(c.name)}
                              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs transition cursor-pointer ${
                                active
                                  ? 'border-[#241b52] bg-[#f3f0fc] font-semibold text-[#241b52] ring-1 ring-[#241b52]/15'
                                  : 'border-[#e3e0ef] bg-white font-medium text-[#564e77] hover:border-[#b7afe0]'
                              }`}
                            >
                              <span
                                className="h-3.5 w-3.5 rounded-full border border-stone-300 shrink-0"
                                style={{ background: buildColorSwatchGradient(c) }}
                              />
                              <span>{c.name}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {isGold && purities.length > 0 && (
                    <div className="py-3.5">
                      <div className="flex items-center justify-between text-xs mb-2">
                        <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6b638d]">
                          Gold Purity
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {purities.map((p) => {
                          const active = normPurity(selectedPurity) === normPurity(p);
                          return (
                            <button
                              key={p}
                              type="button"
                              onClick={() => setSelectedPurity(p)}
                              className={`rounded-lg border px-3.5 py-1.5 text-xs transition cursor-pointer ${
                                active
                                  ? 'border-[#241b52] bg-[#f3f0fc] font-semibold text-[#241b52] ring-1 ring-[#241b52]/15'
                                  : 'border-[#e3e0ef] bg-white font-medium text-[#564e77] hover:border-[#b7afe0]'
                              }`}
                            >
                              {p}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {isCenterDriven && carats.length > 0 && (
                    <div className="py-3.5">
                      <div className="flex items-center justify-between text-xs mb-2">
                        <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6b638d]">
                          {isColorStone ? 'Center Gemstone Weight' : 'Center Carat Weight'}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {carats.map((ct) => {
                          const active = Number(selectedCarat) === Number(ct);
                          return (
                            <button
                              key={ct}
                              type="button"
                              onClick={() => setSelectedCarat(ct)}
                              className={`rounded-lg border px-3.5 py-1.5 text-xs transition cursor-pointer ${
                                active
                                  ? 'border-[#241b52] bg-[#f3f0fc] font-semibold text-[#241b52] ring-1 ring-[#241b52]/15'
                                  : 'border-[#e3e0ef] bg-white font-medium text-[#564e77] hover:border-[#b7afe0]'
                              }`}
                            >
                              {ct} Ct
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {(() => {
                    const activeQualityList = !isColorStone ? qualities : sideDiamondQualities;
                    if (activeQualityList.length === 0) return null;
                    const sideDetails = isColorStone
                      ? [
                          priceBreakup?.diamondCarat > 0 ? `${priceBreakup.diamondCarat} Ct` : '',
                          priceBreakup?.sideDiamondPieces > 0 ? `${priceBreakup.sideDiamondPieces} Pcs` : '',
                          priceBreakup?.sideDiamondShape || '',
                        ].filter(Boolean)
                      : [];
                    return (
                      <div className="py-3.5">
                        <div className="flex items-center justify-between text-xs mb-2">
                          <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6b638d]">
                            {isColorStone
                              ? 'Side Diamond Quality'
                              : `${diamondType || 'Diamond'} Quality`}
                          </span>
                          {sideDetails.length > 0 && (
                            <span className="text-[11px] font-medium text-[#6d658f]">
                              {sideDetails.join(' · ')}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {activeQualityList.map((q) => {
                            const active = normQuality(selectedQuality) === normQuality(q);
                            const label = isColorStone ? q.replace(' · ', ' ') : q;
                            return (
                              <button
                                key={q}
                                type="button"
                                onClick={() => setSelectedQuality(q)}
                                className={`rounded-lg border px-3 py-1.5 text-[11.5px] transition cursor-pointer ${
                                  active
                                    ? 'border-[#241b52] bg-[#f3f0fc] font-semibold text-[#241b52] ring-1 ring-[#241b52]/15'
                                    : 'border-[#e3e0ef] bg-white font-medium text-[#564e77] hover:border-[#b7afe0]'
                                }`}
                              >
                                {label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })()}

                  {sortedSizes.length > 0 && (
                    <div className="py-3.5">
                      <div className="flex items-center justify-between text-xs mb-2">
                        <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6b638d]">
                          {getSizeLabel(product)}
                        </span>
                        {product?.sizeChart?.url && (
                          <button
                            type="button"
                            onClick={() => setSizeChartOpen(true)}
                            className="text-[11px] font-semibold text-[#5a527a] hover:text-[#241b52] underline underline-offset-2 decoration-[#cfc8eb] cursor-pointer"
                          >
                            Size Guide
                          </button>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {sortedSizes.map((s) => {
                          const val = String(s._id || s.id || s.name || s);
                          const label = s.name || String(s);
                          const active = String(selectedSize) === val;
                          return (
                            <button
                              key={val}
                              type="button"
                              onClick={() => setSelectedSize(val)}
                              className={`min-w-[40px] rounded-lg border px-3 py-1.5 text-xs transition cursor-pointer ${
                                active
                                  ? 'border-[#241b52] bg-[#f3f0fc] font-semibold text-[#241b52] ring-1 ring-[#241b52]/15'
                                  : 'border-[#e3e0ef] bg-white font-medium text-[#564e77] hover:border-[#b7afe0]'
                              }`}
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Primary Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-2.5 pt-0.5">
                <button
                  type="button"
                  onClick={handleAddToCart}
                  disabled={addingToCart}
                  className="w-full sm:w-auto sm:flex-1 shrink-0 inline-flex items-center justify-center gap-2 h-11 rounded-full bg-[#241b52] px-6 text-xs font-semibold uppercase tracking-wider text-white shadow-sm hover:bg-[#34286e] disabled:opacity-50 transition cursor-pointer"
                >
                  <HiOutlineShoppingBag className="h-4 w-4" />
                  <span>{addingToCart ? 'Adding…' : 'Add to Shopping Bag'}</span>
                </button>
                <Link
                  to="/custom-design"
                  className="inline-flex items-center justify-center gap-1.5 h-11 rounded-full border border-[#d9d4eb] bg-white px-5 text-xs font-semibold uppercase tracking-wider text-[#241b52] hover:border-[#241b52] hover:bg-[#faf9fe] transition"
                >
                  <HiOutlineSparkles className="h-4 w-4 text-[#6f57d2]" />
                  <span>Customize</span>
                </Link>
              </div>

              {/* Shop With Confidence (Trust Badges from Store Settings) */}
              <ShopWithConfidenceCard storeSettings={storeSettings} compact />

              {/* Sober Collapsible Accordion Drawer Stack */}
              {(() => {
                const descriptionText = (product.basicInfo?.description || '').trim();
                const dynamicSections = (product.descriptionSections || []).filter(
                  (sec) =>
                    sec &&
                    sec.showOnProductPage !== false &&
                    Boolean((sec.header || '').trim()) &&
                    Boolean((sec.description || '').trim())
                );
                const manufacturer = (storeSettings?.businessDetails?.manufacturer || '').trim();
                const countryOfOrigin = (storeSettings?.businessDetails?.countryOfOrigin || '').trim();
                const hasOrigin = Boolean(manufacturer || countryOfOrigin);

                if (!descriptionText && specsList.length === 0 && dynamicSections.length === 0 && !hasOrigin) {
                  return null;
                }

                return (
                  <div className="rounded-2xl border border-[#eceaf6] divide-y divide-[#eceaf6] bg-white overflow-hidden shadow-2xs">
                    {/* Product Description */}
                    {descriptionText && (
                      <div>
                        <button
                          type="button"
                          onClick={() => toggleAccordion('desc')}
                          aria-expanded={Boolean(openAccordions.desc)}
                          className="w-full flex items-center justify-between px-5 py-3.5 text-left bg-[#faf9ff] hover:bg-[#f3f1ff]/80 transition-colors cursor-pointer"
                        >
                          <span className="text-[13px] font-medium text-[#241b52]">
                            Product Description
                          </span>
                          <span className="text-lg font-light text-[#5a527a] leading-none select-none">
                            {openAccordions.desc ? '−' : '+'}
                          </span>
                        </button>
                        {openAccordions.desc && (
                          <div className="px-5 py-4 bg-white border-t border-[#f0eef9]">
                            {renderEditorialContent(descriptionText)}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Specifications */}
                    {specsList.length > 0 && (
                      <div>
                        <button
                          type="button"
                          onClick={() => toggleAccordion('specs')}
                          aria-expanded={Boolean(openAccordions.specs)}
                          className="w-full flex items-center justify-between px-5 py-3.5 text-left bg-[#faf9ff] hover:bg-[#f3f1ff]/80 transition-colors cursor-pointer"
                        >
                          <span className="text-[13px] font-medium text-[#241b52]">
                            Specification
                          </span>
                          <span className="text-lg font-light text-[#5a527a] leading-none select-none">
                            {openAccordions.specs ? '−' : '+'}
                          </span>
                        </button>
                        {openAccordions.specs && (
                          <div className="px-5 py-4 bg-white border-t border-[#f0eef9] space-y-3">
                            <div className="divide-y divide-[#f2effa]">
                              {specsList.map((row) => (
                                <div
                                  key={row.key}
                                  className="flex items-center justify-between gap-4 py-2 first:pt-0 last:pb-0 text-xs"
                                >
                                  <span className="font-medium text-[#6c648e]">{row.key}</span>
                                  <span className="font-semibold text-[#241b52] text-right">
                                    {row.value}
                                  </span>
                                </div>
                              ))}
                            </div>
                            {product?.certificateImage?.url && (
                              <button
                                type="button"
                                onClick={() => setCertificateOpen(true)}
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6f57d2] hover:underline underline-offset-2 cursor-pointer"
                              >
                                View Sample Certificate →
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Dynamic Care / Story Sections */}
                    {dynamicSections.map((sec, idx) => {
                      const secKey = `dyn_${sec._id || idx}`;
                      const secTitle = sec.header;
                      const secContent = sec.description;
                      const isOpen = Boolean(openAccordions[secKey]);

                      return (
                        <div key={secKey}>
                          <button
                            type="button"
                            onClick={() => toggleAccordion(secKey)}
                            aria-expanded={isOpen}
                            className="w-full flex items-center justify-between px-5 py-3.5 text-left bg-[#faf9ff] hover:bg-[#f3f1ff]/80 transition-colors cursor-pointer"
                          >
                            <span className="text-[13px] font-medium text-[#241b52]">
                              {secTitle}
                            </span>
                            <span className="text-lg font-light text-[#5a527a] leading-none select-none">
                              {isOpen ? '−' : '+'}
                            </span>
                          </button>
                          {isOpen && (
                            <div className="px-5 py-4 bg-white border-t border-[#f0eef9]">
                              {renderEditorialContent(secContent)}
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {/* Manufacturer & Origin */}
                    {Boolean(manufacturer || countryOfOrigin) && (
                      <div>
                        <button
                          type="button"
                          onClick={() => toggleAccordion('origin')}
                          aria-expanded={Boolean(openAccordions.origin)}
                          className="w-full flex items-center justify-between px-5 py-3.5 text-left bg-[#faf9ff] hover:bg-[#f3f1ff]/80 transition-colors cursor-pointer"
                        >
                          <span className="text-[13px] font-medium text-[#241b52]">
                            Manufacturer &amp; Origin
                          </span>
                          <span className="text-lg font-light text-[#5a527a] leading-none select-none">
                            {openAccordions.origin ? '−' : '+'}
                          </span>
                        </button>
                        {openAccordions.origin && (
                          <div className="px-5 py-4 bg-white border-t border-[#f0eef9] divide-y divide-[#f2effa] text-xs">
                            {manufacturer && (
                              <div className="flex items-center justify-between gap-4 py-2 first:pt-0">
                                <span className="font-medium text-[#6c648e]">Manufacturer</span>
                                <span className="font-semibold text-[#241b52] text-right">
                                  {manufacturer}
                                </span>
                              </div>
                            )}
                            {countryOfOrigin && (
                              <div className="flex items-center justify-between gap-4 py-2 last:pb-0">
                                <span className="font-medium text-[#6c648e]">Country of Origin</span>
                                <span className="font-semibold text-[#241b52] text-right">
                                  {countryOfOrigin}
                                </span>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          </div>
        </section>

        {/* Below-the-Fold Patron Reviews */}
        <section
          id="fb-product-dossier"
          className="border-t border-[#eceaf6] bg-[#faf9ff] py-10 sm:py-12"
        >
          <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-10">
            {/* Patron Reviews & Ratings */}
            <div
              id="fb-product-reviews"
              className="scroll-mt-24 rounded-3xl border border-[#eceaf6] bg-white p-6 sm:p-8 shadow-2xs space-y-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f0eef9] pb-4">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#6f57d2]">
                    Verified Feedback
                  </p>
                  <h2 className="fb-brand-font text-2xl font-medium text-[#241b52] mt-0.5">
                    Patron Reviews ({reviewStats.total})
                  </h2>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-[#5a527a]">
                    <HiStar className="h-4 w-4 text-[#f0b429]" />
                    <span>
                      Average Rating:{' '}
                      <strong className="text-[#241b52]">{reviewStats.average} / 5.0</strong>
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowReviewForm((p) => !p)}
                  className="rounded-full bg-[#241b52] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#6f57d2] transition cursor-pointer"
                >
                  {showReviewForm ? 'Close Form' : 'Write a Review'}
                </button>
              </div>

              {showReviewForm && (
                <form
                  onSubmit={handleSubmitReview}
                  className="rounded-2xl border border-[#dcd7f3] bg-[#faf9ff] p-5 space-y-3"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-[#241b52]">Rating:</span>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setReviewForm((p) => ({ ...p, rating: star }))}
                        className="cursor-pointer"
                      >
                        <HiStar
                          className={`h-5 w-5 ${
                            star <= reviewForm.rating ? 'text-[#f0b429]' : 'text-stone-300'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={reviewForm.name}
                      onChange={(e) => setReviewForm((p) => ({ ...p, name: e.target.value }))}
                      placeholder="Your Name *"
                      className="h-9 rounded-lg border border-[#dcd7f3] bg-white px-3 text-xs text-[#241b52]"
                      required
                    />
                    <input
                      type="text"
                      value={reviewForm.title}
                      onChange={(e) => setReviewForm((p) => ({ ...p, title: e.target.value }))}
                      placeholder="Review Headline"
                      className="h-9 rounded-lg border border-[#dcd7f3] bg-white px-3 text-xs text-[#241b52]"
                    />
                  </div>
                  <textarea
                    rows={3}
                    value={reviewForm.comment}
                    onChange={(e) => setReviewForm((p) => ({ ...p, comment: e.target.value }))}
                    placeholder="Share your thoughts on craftsmanship and fit..."
                    className="w-full rounded-lg border border-[#dcd7f3] bg-white p-3 text-xs text-[#241b52]"
                    required
                  />
                  <button
                    type="submit"
                    disabled={submittingReview}
                    className="rounded-full bg-[#6f57d2] px-5 py-2 text-xs font-semibold text-white hover:bg-[#5c45bf] disabled:opacity-50 cursor-pointer"
                  >
                    {submittingReview ? 'Submitting…' : 'Submit Review'}
                  </button>
                </form>
              )}

              {reviews.length === 0 ? (
                <p className="text-xs text-[#5a527a]">
                  Be the first to share a review for this creation.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {reviews.map((rev, idx) => (
                    <article
                      key={rev._id || idx}
                      className="rounded-2xl border border-[#eceaf6] bg-[#faf9ff] p-4 space-y-2"
                    >
                      <div className="flex items-center gap-0.5 text-[#f0b429]">
                        {Array.from({ length: Number(rev.review?.rating) || 5 }).map((_, i) => (
                          <HiStar key={i} className="h-3.5 w-3.5" />
                        ))}
                      </div>
                      {rev.review?.title && (
                        <h4 className="text-xs font-semibold text-[#241b52]">
                          {rev.review.title}
                        </h4>
                      )}
                      <p className="text-xs text-[#5a527a] leading-relaxed">
                        {rev.review?.comment}
                      </p>
                      <p className="text-[11px] font-semibold text-[#241b52]">
                        — {rev.customer?.name || 'Verified Patron'}
                      </p>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Similar / Curated Creations */}
        {similarProducts.length > 0 && (
          <section className="border-t border-[#eceaf6] bg-gradient-to-b from-[#faf9ff]/60 to-white">
            <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-10 py-10 sm:py-14">
              <div className="relative text-center mb-6 sm:mb-8">
                <div>
                  <h2 className="fb-brand-font text-xl sm:text-2xl font-medium text-[#241b52]">
                    Most Liked Creations
                  </h2>
                </div>
                <Link
                  to={categoryObj?.slug ? `/shop?category=${encodeURIComponent(categoryObj.slug)}` : '/shop'}
                  className="mt-3 sm:mt-0 sm:absolute sm:right-0 sm:bottom-0.5 inline-flex items-center gap-1.5 rounded-full border border-[#dcd7f3] bg-white px-4 py-1.5 text-xs font-semibold text-[#241b52] hover:border-[#6f57d2] hover:text-[#6f57d2] transition-colors shrink-0"
                >
                  <span>View All</span>
                  <HiOutlineArrowLeft className="h-3.5 w-3.5 rotate-180" />
                </Link>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 sm:gap-5">
                {similarProducts.map((rel) => {
                  const relTitle = getProductTitle(rel);
                  const relPrice = getProductPrice(rel);
                  const relMetalColors = Array.isArray(rel?.metalColors) ? rel.metalColors.slice(0, 4) : [];
                  return (
                    <Link
                      key={rel._id}
                      to={getProductDetailPath(rel)}
                      state={{ previewProduct: rel }}
                      className="fb-shine-card group flex flex-col overflow-hidden rounded-2xl border border-[#eceaf6] bg-white hover:border-[#6f57d2]/45 hover:-translate-y-1 hover:shadow-[0_14px_34px_rgba(36,27,82,0.08)] transition-all duration-300"
                    >
                      <div className="relative aspect-square bg-[#f7f6fd] overflow-hidden">
                        <WishlistHeartButton product={rel} />
                        <ProductCardMedia item={rel} title={relTitle} />
                      </div>
                      <div className="flex flex-1 flex-col justify-between p-3.5 sm:p-4">
                        <div>
                          {relMetalColors.length > 0 && (
                            <div className="flex items-center gap-1.5 mb-2">
                              {relMetalColors.map((mc, mcIdx) => (
                                <span
                                  key={mc._id || mc.name || mcIdx}
                                  title={mc.name}
                                  className="h-2.5 w-2.5 rounded-full border border-[#241b52]/15 shadow-2xs"
                                  style={{
                                    background: mc.colorCodeEnd
                                      ? `linear-gradient(135deg, ${mc.colorCode || '#e5c97b'}, ${mc.colorCodeEnd})`
                                      : mc.colorCode || '#e5c97b',
                                  }}
                                />
                              ))}
                            </div>
                          )}
                          <h3 className="line-clamp-2 min-h-[2.25rem] text-xs sm:text-[13px] font-medium leading-snug text-[#241b52] group-hover:text-[#6f57d2] transition-colors">
                            {relTitle}
                          </h3>
                        </div>

                        {relPrice !== undefined && (
                          <div className="mt-2.5 flex items-center justify-between gap-2 pt-2 border-t border-[#f3f1fb]">
                            <p className="text-xs sm:text-sm font-semibold text-[#241b52]">
                              {formatInr(relPrice)}
                            </p>
                            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6f57d2] opacity-80 group-hover:opacity-100">
                              View →
                            </span>
                          </div>
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* Explore More Timeless Designs (Category Visual Strip) */}
        <ExploreCategoriesSection />

        {/* Featured In Press & Publication Logos */}
        <FeaturedInSection storeSettings={storeSettings} />
      </main>

      <Footer storeSettings={storeSettings} scrollTopClass="bottom-20 right-4 sm:bottom-6 sm:right-5" />

      {/* Mobile Sticky Bottom Action Bar */}
      <div className="sm:hidden fixed inset-x-0 bottom-0 z-30 border-t border-[#eceaf6] bg-white/95 px-3 py-2.5 backdrop-blur-md shadow-[0_-6px_24px_rgba(36,27,82,0.08)] flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-medium uppercase tracking-wider text-[#6f57d2]">
            Price
          </p>
          <p className="text-base font-bold text-[#241b52] truncate">
            {formatInr(currentPrice)}
          </p>
        </div>
        <button
          type="button"
          onClick={handleAddToCart}
          disabled={addingToCart}
          className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#241b52] px-5 text-xs font-semibold uppercase tracking-wider text-white shadow-sm hover:bg-[#3a2e78] disabled:opacity-50 cursor-pointer"
        >
          <HiOutlineShoppingBag className="h-4 w-4" />
          <span>{addingToCart ? 'Adding…' : 'Add to Bag'}</span>
        </button>
      </div>

      {/* Lightbox Media Viewer Modal */}
      {lightboxOpen && activeMedia && (
        <div
          ref={lightboxStageRef}
          role="dialog"
          aria-modal="true"
          aria-label="Product media viewer"
          className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#0f0b24]/85 p-3 sm:p-6 backdrop-blur-sm select-none"
          onClick={() => setLightboxOpen(false)}
          onTouchStart={(e) => {
            lightboxTouchStartXRef.current = e.touches?.[0]?.clientX ?? null;
          }}
          onTouchEnd={(e) => {
            const startX = lightboxTouchStartXRef.current;
            const endX = e.changedTouches?.[0]?.clientX ?? null;
            lightboxTouchStartXRef.current = null;
            if (startX === null || endX === null) return;
            const diff = startX - endX;
            if (Math.abs(diff) > 40) {
              stepLightbox(diff > 0 ? 1 : -1);
            }
          }}
        >
          {/* Top-right counter & close */}
          <div
            className="absolute right-4 top-4 sm:right-6 sm:top-5 z-20 flex items-center gap-2.5"
            onClick={(e) => e.stopPropagation()}
          >
            {lightboxSlides.length > 1 && (
              <span className="rounded-full bg-white/15 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-xs border border-white/20">
                {Math.max(1, lightboxSlides.findIndex((s) => s.mediaIdx === activeMediaIdx) + 1)} / {lightboxSlides.length}
              </span>
            )}
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label="Close image viewer"
              title="Close (Esc)"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#241b52] shadow-lg hover:bg-[#eae8ff] transition cursor-pointer"
            >
              <HiOutlineX className="h-5 w-5" />
            </button>
          </div>

          {/* Stage: Prev / Image / Next */}
          <div className="relative flex w-full max-w-4xl flex-1 items-center justify-center min-h-0">
            {lightboxSlides.length > 1 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  stepLightbox(-1);
                }}
                aria-label="Previous image"
                className="absolute left-1 sm:-left-4 z-20 flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full bg-white/90 text-[#241b52] shadow-lg hover:bg-white hover:scale-105 transition cursor-pointer"
              >
                <HiOutlineChevronLeft className="h-5 w-5" />
              </button>
            )}

            <div
              onClick={(e) => e.stopPropagation()}
              className="relative flex max-h-[76vh] max-w-[94vw] sm:max-w-[78vw] items-center justify-center overflow-hidden rounded-2xl bg-white p-2 sm:p-4 shadow-2xl"
            >
              {activeMedia.mediaType === 'vto' ? (
                <div className="w-[min(68vh,84vw)] aspect-square overflow-hidden rounded-xl">
                  <VtoGalleryCard
                    vtoData={activeMedia.vtoData}
                    skinTone={skinTone}
                    onSkinToneChange={setSkinTone}
                    sliderClassName={lightboxSlides.length > 1 ? 'right-12 sm:right-5' : 'right-3 sm:right-5'}
                    className="h-full w-full !border-0"
                  />
                </div>
              ) : activeMedia.mediaType === 'video' ? (
                <video
                  key={activeMedia.url}
                  src={activeMedia.url}
                  autoPlay
                  loop
                  muted
                  playsInline
                  controls
                  className="max-h-[72vh] max-w-full rounded-xl object-contain"
                />
              ) : (
                <img
                  key={activeMedia.url}
                  src={activeMedia.url}
                  alt={title}
                  className="max-h-[72vh] max-w-full rounded-xl object-contain"
                />
              )}
            </div>

            {lightboxSlides.length > 1 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  stepLightbox(1);
                }}
                aria-label="Next image"
                className="absolute right-1 sm:-right-4 z-20 flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full bg-white/90 text-[#241b52] shadow-lg hover:bg-white hover:scale-105 transition cursor-pointer"
              >
                <HiOutlineChevronRight className="h-5 w-5" />
              </button>
            )}
          </div>

          {/* Bottom Thumbnail Strip + Scroll Hint */}
          {lightboxSlides.length > 1 && (
            <div
              className="mt-3 flex flex-col items-center gap-2 z-20 max-w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar rounded-2xl bg-white/10 p-1.5 backdrop-blur-xs border border-white/15 max-w-[92vw]">
                {lightboxSlides.map((slide) => {
                  const isActive = slide.mediaIdx === activeMediaIdx;
                  return (
                      <button
                        key={slide.key}
                        type="button"
                        onClick={() => setActiveMediaIdx(slide.mediaIdx)}
                        aria-label={slide.mediaType === 'vto' ? 'Virtual Try-On view' : `View media ${slide.mediaIdx + 1}`}
                        className={`relative h-12 w-12 sm:h-14 sm:w-14 shrink-0 overflow-hidden rounded-xl border-2 bg-white transition cursor-pointer ${
                          isActive
                            ? 'border-[#eae8ff] ring-2 ring-[#6f57d2] scale-105'
                            : 'border-transparent opacity-65 hover:opacity-100'
                        }`}
                      >
                        {slide.mediaType === 'vto' ? (
                          <VtoGalleryCard
                            vtoData={slide.vtoData}
                            skinTone={skinTone}
                            showSlider={false}
                            compact
                            className="h-full w-full !border-0"
                          />
                        ) : slide.mediaType === 'video' ? (
                          <div className="relative h-full w-full">
                            <video
                              src={`${slide.url}#t=0.1`}
                              muted
                              playsInline
                              preload="metadata"
                              className="h-full w-full object-cover pointer-events-none"
                            />
                            <span className="absolute inset-0 flex items-center justify-center bg-black/20">
                              <HiOutlinePlay className="h-4 w-4 text-white" />
                            </span>
                          </div>
                        ) : (
                          <img src={slide.url} alt="" className="h-full w-full object-cover" />
                        )}
                      </button>
                  );
                })}
              </div>
              <p className="hidden sm:block text-[11px] tracking-wide text-white/70">
                Scroll or use arrow keys to browse images
              </p>
            </div>
          )}
        </div>
      )}

      {/* Size Chart Modal */}
      {sizeChartOpen && product?.sizeChart?.url && (() => {
        const sizeChartUrl = product.sizeChart.url;
        const isPdf = Boolean(
          product.sizeChart.isPdf || /\.pdf(?:$|[?#])/i.test(sizeChartUrl)
        );
        const chartCategory =
          product.sizeChart.categoryName || categoryObj?.name || 'Jewellery';

        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${chartCategory} Size Chart`}
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#0f0b24]/60 p-4 backdrop-blur-xs"
            onClick={() => setSizeChartOpen(false)}
          >
            <div
              className="relative w-full max-w-md rounded-3xl border border-[#eceaf6] bg-white p-6 sm:p-8 text-center shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setSizeChartOpen(false)}
                aria-label="Close"
                className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-[#f4f2ff] text-[#5a527a] hover:bg-[#eae8ff] hover:text-[#241b52] transition cursor-pointer"
              >
                <HiOutlineX className="h-4 w-4 stroke-[2.5]" />
              </button>

              <h3 className="fb-brand-font mb-5 text-xl sm:text-2xl font-semibold tracking-tight text-[#241b52]">
                {chartCategory} Size Chart
              </h3>

              <div className="mb-4 flex justify-center">
                <svg
                  className="h-20 w-16 text-[#241b52]"
                  viewBox="0 0 48 60"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M4 4C4 1.79086 5.79086 0 8 0H32L44 12V56C44 58.2091 42.2091 60 40 60H8C5.79086 60 4 58.2091 4 56V4Z"
                    fill="white"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M32 0V12H44"
                    fill="#EAE8FF"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                  />
                  <rect
                    x="9"
                    y="22"
                    width="30"
                    height="15"
                    rx="3"
                    fill="#FEE2E2"
                    stroke="#DC2626"
                    strokeWidth="1.5"
                  />
                  <text
                    x="24"
                    y="33"
                    textAnchor="middle"
                    fontSize="9"
                    fontWeight="bold"
                    fill="#DC2626"
                    fontFamily="sans-serif"
                  >
                    {isPdf ? 'PDF' : 'IMG'}
                  </text>
                  <path
                    d="M24 43V51M24 51L20 47M24 51L28 47"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>

              <h4 className="text-sm font-bold tracking-tight text-[#241b52]">
                Download {chartCategory} Size Guide{isPdf ? ' PDF' : ''}
              </h4>
              <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-[#5a527a]">
                Click to download the practical Size Guide for this category.
              </p>

              {!isPdf && (
                <div className="mt-4 flex max-h-52 items-center justify-center overflow-hidden rounded-xl border border-[#eceaf6] bg-[#faf9ff] p-2">
                  <img
                    src={sizeChartUrl}
                    alt={`${chartCategory} Size Guide`}
                    className="max-h-48 w-auto rounded object-contain"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                </div>
              )}

              <div className="mt-6 flex justify-center">
                <a
                  href={sizeChartUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  download
                  onClick={() => {
                    setSizeChartOpen(false);
                  }}
                  className="inline-flex items-center justify-center rounded-xl bg-[#241b52] hover:bg-[#3a2e78] px-10 py-3 text-xs font-bold uppercase tracking-widest text-white shadow-md hover:shadow-lg transition-all cursor-pointer"
                >
                  CLICK HERE
                </a>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Certificate Modal */}
      {certificateOpen && product?.certificateImage?.url && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
          onClick={() => setCertificateOpen(false)}
        >
          <div
            className="relative max-w-2xl rounded-2xl bg-white p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setCertificateOpen(false)}
              className="absolute right-3 top-3 rounded-full bg-stone-100 p-1.5 text-[#241b52] cursor-pointer"
            >
              <HiOutlineX className="h-5 w-5" />
            </button>
            <img
              src={product.certificateImage.url}
              alt="Authenticity Certificate"
              className="max-h-[80vh] w-full object-contain rounded-xl"
            />
          </div>
        </div>
      )}
    </div>
  );
}
