import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom';
import SEO from '../../components/common/SEO';
import {
  HiOutlineHeart,
  HiHeart,
  HiOutlineShare,
  HiOutlineShoppingBag,
  HiOutlineTruck,
} from 'react-icons/hi';
import toast from 'react-hot-toast';
import { productsAPI, couponsAPI, reviewsAPI, getCachedProductBySku } from '../../../../shared/api/services';
import { buildVariantAttributeIdsPayload } from '../../../../shared/utils/resolveSelectedVariantAttributes';
import { useAuth } from '../../contexts/AuthContext';
import { useCart } from '../../contexts/CartContext';
import { useWishlist } from '../../contexts/WishlistContext';
import { useStoreSettings } from '../../contexts/StoreSettingsContext';
import { getValidProductImages, getPrimaryProductImage, isOrnateImage } from '../../utils/productImages';
import { trackProductView } from '../../../../shared/config/firebase';
import { useLiveViewers } from '../../hooks/useLiveViewers';
import Dropdown from '../../components/common/Dropdown';
import SimilarProductsButton from '../../components/store/SimilarProductsButton';
import { formatPriceWithDecimals as formatPrice } from '../../utils/currency';
import {
  calculateSizeAdjustedMetalWeight,
  sortSizesNumerically,
  getCategorySizeLabel,
} from '../../utils/sizePriceCalculator';
import { getMetallicColorStyle } from '../../utils/productCard';
import { cleanAttribute } from '../../utils/metalColors';

const referenceName = (value) => {
  if (!value) return '';
  if (typeof value === 'object') return value.name || value.title || '';
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (/^[a-f0-9]{24}$/i.test(trimmed)) return '';
    return trimmed;
  }
  return '';
};

/**
 * Checks if a given media item or URL is a video
 */
const isVideoMedia = (media) => {
  if (!media) return false;
  if (typeof media === 'object') {
    if (media.mediaType === 'video') return true;
    const url = media.url || '';
    return /\.(mp4|webm|mov|m4v|ogg)(?:[?#]|$)/i.test(url);
  }
  return /\.(mp4|webm|mov|m4v|ogg)(?:[?#]|$)/i.test(String(media));
};

/**
 * High-definition interactive loupe zoom image / video card for product detail gallery
 */
import {
  ProductGallery,
  ProductOffersSection,
  ProductTrustBadges,
  ProductAccordions,
  ProductReviewsSection,
  ProductSimilarPieces,
  ProductMobileBottomBar,
  ProductImageLightboxModal,
  ProductSizeGuideModal,
  ProductCertificateModal,
  ProductWriteReviewModal,
} from '../../components/product/detail';

export default function ProductDetail() {
  const { id, slug } = useParams();
  const identifier = slug || id;
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { addToCart } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const initialProduct = getCachedProductBySku(identifier) || location.state?.previewProduct || null;
  // Product state
  const [product, setProduct] = useState(initialProduct);
  const [loading, setLoading] = useState(!initialProduct);
  const [mostLikedProducts, setMostLikedProducts] = useState([]);
  const [sizes, setSizes] = useState([]);
  const lastSizeProductIdRef = useRef(null);
  const [coupons, setCoupons] = useState([]);

  useEffect(() => {
    couponsAPI
      .getLookup()
      .then(({ data }) => {
        const list = Array.isArray(data?.data) ? data.data : (Array.isArray(data) ? data : []);
        setCoupons(list);
      })
      .catch(() => {
        setCoupons([]);
      });
  }, []);

  // ─── Customer Reviews State ───
  const [productReviews, setProductReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [reviewSort] = useState('recent');
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [newReview, setNewReview] = useState({
    rating: 5,
    name: '',
    email: '',
    title: '',
    comment: '',
  });
  const [submittingReview, setSubmittingReview] = useState(false);

  const fetchProductReviews = useCallback(async (prodId) => {
    if (!prodId) return;
    try {
      setReviewsLoading(true);
      const res = await reviewsAPI.getAll({ productId: prodId, status: 'approved' });
      const items = res.data?.data?.items || res.data?.data || [];
      setProductReviews(Array.isArray(items) ? items : []);
    } catch (err) {
      console.warn('Could not load reviews for product:', err);
      setProductReviews([]);
    } finally {
      setReviewsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (product?._id) {
      if (Array.isArray(product.reviews)) {
        setProductReviews(product.reviews);
      } else {
        fetchProductReviews(product._id);
      }
    }
  }, [product?._id, product?.reviews, fetchProductReviews]);

  useEffect(() => {
    if (user) {
      setNewReview((prev) => ({
        ...prev,
        name: prev.name || user.name || '',
        email: prev.email || user.email || '',
      }));
    }
  }, [user]);

  const reviewStats = useMemo(() => {
    const total = productReviews.length;
    if (total === 0) {
      return {
        total: 0,
        average: '5.0',
        distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
        percentages: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
      };
    }
    const sum = productReviews.reduce((acc, r) => acc + (Number(r.review?.rating) || 5), 0);
    const avg = (sum / total).toFixed(1);
    const dist = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    productReviews.forEach((r) => {
      const star = Math.max(1, Math.min(5, Math.round(Number(r.review?.rating) || 5)));
      dist[star] = (dist[star] || 0) + 1;
    });
    const pcts = {
      5: Math.round(((dist[5] || 0) / total) * 100),
      4: Math.round(((dist[4] || 0) / total) * 100),
      3: Math.round(((dist[3] || 0) / total) * 100),
      2: Math.round(((dist[2] || 0) / total) * 100),
      1: Math.round(((dist[1] || 0) / total) * 100),
    };
    return {
      total,
      average: avg,
      distribution: dist,
      percentages: pcts,
    };
  }, [productReviews]);

  const sortedReviews = useMemo(() => {
    const list = [...productReviews];
    if (reviewSort === 'recent') {
      return list.sort((a, b) => new Date(b.review?.reviewDate || b.meta?.createdAt || 0) - new Date(a.review?.reviewDate || a.meta?.createdAt || 0));
    }
    if (reviewSort === 'highest') {
      return list.sort((a, b) => (Number(b.review?.rating) || 5) - (Number(a.review?.rating) || 5));
    }
    if (reviewSort === 'lowest') {
      return list.sort((a, b) => (Number(a.review?.rating) || 5) - (Number(b.review?.rating) || 5));
    }
    return list;
  }, [productReviews, reviewSort]);

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!newReview.name.trim() || !newReview.title.trim() || !newReview.comment.trim()) {
      toast.error('Please complete all required fields.');
      return;
    }
    try {
      setSubmittingReview(true);
      const payload = {
        customer: {
          name: newReview.name.trim(),
          email: newReview.email.trim(),
        },
        review: {
          rating: Number(newReview.rating) || 5,
          title: newReview.title.trim(),
          comment: newReview.comment.trim(),
          reviewDate: new Date().toISOString(),
        },
        productId: product._id,
        status: 'approved',
      };
      await reviewsAPI.create(payload);
      toast.success('Thank you! Your verified review has been published.');
      setShowReviewModal(false);
      setNewReview({
        rating: 5,
        name: user?.name || '',
        email: user?.email || '',
        title: '',
        comment: '',
      });
      if (product?._id) {
        fetchProductReviews(product._id);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not submit review. Please try again.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const { count: liveViewersCount, hasUpdated: liveViewersUpdated } = useLiveViewers(product?._id || id);

  // Selections
  const [selectedPurity, setSelectedPurity] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedCarat, setSelectedCarat] = useState('');
  const [selectedQuality, setSelectedQuality] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [addingToCart, setAddingToCart] = useState(false);


  // Luxury Image Viewer Lightbox Modal, VTO Skin Tone & Size modal
  const [lightboxIndex, setLightboxIndex] = useState(null);
  const [lightboxColor, setLightboxColor] = useState('');
  const [skinTone, setSkinTone] = useState(0);
  const openLightboxAtIndex = (idx) => {
    setLightboxColor(selectedColor);
    setLightboxIndex(idx);
  };
  const closeLightbox = () => setLightboxIndex(null);

  const [showSizeModal, setShowSizeModal] = useState(false);
  const [showCertificateModal, setShowCertificateModal] = useState(false);
  const openCertificateModal = () => setShowCertificateModal(true);
  const closeCertificateModal = () => setShowCertificateModal(false);

  const { settings: storeSettings, brandName } = useStoreSettings();

  const certificateUrl =
    product?.certificateImage?.url ||
    storeSettings?.certificateImage?.url

  // Center Stone: Diamond vs Colorstone detection
  const isColorStone = useMemo(() => {
    if (product?.stoneConfigType === 'colorStone') return true;
    if (Array.isArray(product?.colorStoneRows) && product.colorStoneRows.length > 0) return true;
    const variants = Array.isArray(product?.variants) ? product.variants : [];
    return variants.some((v) => Number(v.colorStoneWeight || 0) > 0 || Number(v.colorStoneCost || 0) > 0);
  }, [product]);

  // Side Stone: Side Colorstone detection
  const hasSideColorStone = useMemo(() => {
    if (typeof product?.variantOptions?.hasSideColorStone === 'boolean') {
      return product.variantOptions.hasSideColorStone;
    }
    if (product?.sideStoneConfigType === 'sideColorStone' || product?.sideStoneConfigType === 'both') return true;
    if (Array.isArray(product?.sideColorStoneRows) && product.sideColorStoneRows.length > 0) return true;
    const variants = Array.isArray(product?.variants) ? product.variants : [];
    return variants.some((v) => Number(v.sideColorStoneWeight || 0) > 0 || Number(v.sideColorStoneCost || 0) > 0);
  }, [product]);

  // Determine whether this product is Case 1 (Center Driven) or Case 2 (Side Driven)
  const isCenterDriven = useMemo(() => {
    if (!product) return false;
    if (typeof product?.variantOptions?.isCenterDriven === 'boolean') {
      return product.variantOptions.isCenterDriven;
    }
    if (isColorStone) return true;
    // Explicit 0 center diamonds configured in admin panel
    if (Array.isArray(product.centerDiamondRows) && product.centerDiamondRows.length === 0) {
      return false;
    }
    const hasCenterRows = Array.isArray(product.centerDiamondRows) && product.centerDiamondRows.length > 0;
    if (hasCenterRows) return true;

    const variants = Array.isArray(product.variants) ? product.variants : [];
    // Only center-driven if variants actually have configured center diamond weight AND positive center cost
    const hasCenterWeights = variants.some((v) => Number(v.centerDiamondWeight) > 0 && Number(v.centerDiamondCost || 0) > 0);
    return Boolean(hasCenterWeights);
  }, [product, isColorStone]);

  // Extract dimensions available across variants
  const { purities, colors, carats, qualities, sideDiamondQualities, diamondType } = useMemo(() => {
    const raw = Array.isArray(product?.variants) ? product.variants : [];
    const pSet = new Set();
    const cMap = new Map();
    const ctSet = new Set();
    const qSet = new Set();
    const sideQSet = new Set();
    let dType = 'Lab Grown Diamond';

    if (product?.dynamicOptions) {
      (product.dynamicOptions.metalPurities || []).forEach((p) => {
        const name = referenceName(p);
        if (name) pSet.add(name);
      });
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

    raw.forEach((v) => {
      const p = referenceName(v.metalPurity || v.metalPurityId) || v.purity || '';
      if (p && !/^[a-f0-9]{24}$/i.test(p)) pSet.add(p);

      const cObj = v.metalColorId;
      const cName = referenceName(cObj) || referenceName(v.metalColor) || '';
      if (cName && !/^[a-f0-9]{24}$/i.test(cName)) {
        const existing = cMap.get(cName) || {};
        cMap.set(cName, {
          name: cName,
          code: cObj?.code || existing.code || '',
          colorCode: cObj?.colorCode || existing.colorCode || '',
          colorCodeEnd: cObj?.colorCodeEnd || existing.colorCodeEnd || '',
        });
      }

      // Only add to carat dropdown if this is a center diamond driven product or variant has genuine center diamond weight
      const ct = isCenterDriven
        ? Number(v.centerDiamondWeight || v.colorStoneWeight || v.caratWeight || 0)
        : Number(v.centerDiamondWeight || v.colorStoneWeight || 0);
      if (ct > 0) ctSet.add(ct);

      const col = referenceName(v.diamondColor) || referenceName(v.diamondColorId) || '';
      const cla = referenceName(v.diamondClarity) || referenceName(v.diamondClarityId) || '';
      if (col || cla) {
        qSet.add([col, cla].filter(Boolean).join(' · '));
      }

      const dt = referenceName(v.diamondType) || referenceName(v.diamondTypeId);
      if (dt) dType = dt;
    });

    if (isColorStone && Array.isArray(product?.colorStoneRows)) {
      product.colorStoneRows.forEach((r) => {
        const ct = Number(r.caratWeight || 0);
        if (ct > 0) ctSet.add(ct);
        const dt = referenceName(r.diamondType) || referenceName(r.diamondTypeId);
        if (dt) dType = dt;
      });
    }

    if (Array.isArray(product?.sideDiamondRows)) {
      product.sideDiamondRows.forEach((r) => {
        const col = referenceName(r?.diamondColor) || referenceName(r?.diamondColorId) || '';
        const cla = referenceName(r?.diamondClarity) || referenceName(r?.diamondClarityId) || '';
        if (col || cla) sideQSet.add([col, cla].filter(Boolean).join(' · '));
        const dt = referenceName(r?.diamondType) || referenceName(r?.diamondTypeId);
        if (!dType && dt) dType = dt;
      });
    }

    if (Array.isArray(product?.metalPurityIds)) {
      product.metalPurityIds.forEach((p) => {
        const name = typeof p === 'object' ? p.name : p;
        if (name && typeof name === 'string' && !/^[a-f0-9]{24}$/i.test(name)) pSet.add(name);
      });
    }

    const sourceColors = Array.isArray(product?.metalColorIds) ? product.metalColorIds : [];

    sourceColors.forEach((c) => {
      if (!c) return;
      const name = typeof c === 'object' ? c.name : c;
      if (name && typeof name === 'string' && !/^[a-f0-9]{24}$/i.test(name)) {
        const existing = cMap.get(name) || {};
        cMap.set(name, {
          id: c.id || c._id || existing.id || '',
          name,
          code: c.code || existing.code || '',
          colorCode: c.colorCode || c.hex || existing.colorCode || '',
          colorCodeEnd: c.colorCodeEnd || existing.colorCodeEnd || '',
          hex: c.hex || existing.hex || '',
          variantIcon: c.variantIcon?.url || (typeof c.variantIcon === 'string' ? c.variantIcon : '') || existing.variantIcon || '',
        });
      }
    });

    if (Array.isArray(product?.colorImages)) {
      product.colorImages.forEach((ci) => {
        if (!ci || ci.status === 'inactive') return;
        const cObj = ci.metalColorId;
        let cName = '';
        let cMeta = typeof cObj === 'object' ? cObj : null;
        if (cMeta?.name) {
          cName = cMeta.name;
        } else if (typeof cObj === 'string') {
          const found = sourceColors.find((m) => String(m?.id || m?._id || m) === cObj);
          if (found && typeof found === 'object' && found.name) {
            cName = found.name;
            cMeta = found;
          } else if (!/^[a-f0-9]{24}$/i.test(cObj)) {
            cName = cObj;
          }
        }
        if (!cName) {
          cName = ci.colorName || ci.name || '';
        }

        if (cName && typeof cName === 'string' && !/^[a-f0-9]{24}$/i.test(cName)) {
          const existing = cMap.get(cName) || {};
          cMap.set(cName, {
            id: cMeta?._id || cMeta?.id || (typeof cObj === 'string' ? cObj : '') || existing.id || '',
            name: cName,
            code: cMeta?.code || existing.code || '',
            colorCode: cMeta?.colorCode || cMeta?.hex || existing.colorCode || '',
            colorCodeEnd: cMeta?.colorCodeEnd || existing.colorCodeEnd || '',
            hex: cMeta?.hex || existing.hex || '',
            variantIcon: ci.variantIcon?.url || (typeof ci.variantIcon === 'string' ? ci.variantIcon : '') || cMeta?.variantIcon?.url || existing.variantIcon || '',
          });
        }
      });
    }

    return {
      purities: Array.from(pSet),
      colors: Array.from(cMap.values()),
      carats: Array.from(ctSet).sort((a, b) => a - b),
      qualities: Array.from(qSet),
      sideDiamondQualities: Array.from(sideQSet),
      diamondType: dType,
    };
  }, [product]);

  const isSilver = (product?.productType === 'silver') || Boolean(product?.isOrnate);
  const isGold = !isSilver;

  // Auto-initialize options on product load
  useEffect(() => {
    if (!product) return;

    if (colors.length && (!selectedColor || !colors.some((c) => c.name.toLowerCase() === selectedColor.toLowerCase()))) {
      const defaultC = isGold
        ? (colors.find((c) => c.name.toLowerCase().includes('yellow')) ||
           colors.find((c) => c.name.toLowerCase().includes('rose')) ||
           colors[0])
        : colors[0];
      if (defaultC?.name) {
        setSelectedColor(defaultC.name);
      }
    }

    if (!isGold) return;

    if (purities.length && !selectedPurity) {
      const defaultP = purities.find((p) => p.includes('9K') || p.includes('9KT')) ||
                       purities.find((p) => p.includes('14')) ||
                       purities[0];
      setSelectedPurity(defaultP);
    }
    if (isCenterDriven && carats.length && !selectedCarat) {
      setSelectedCarat(carats[0]);
    }
    const activeQualities = !isColorStone ? qualities : sideDiamondQualities;
    if (activeQualities.length && !selectedQuality) {
      // Default to F-G VS or first quality
      const defaultQ =
        activeQualities.find((q) => {
          const tokens = q.split(/\s*·\s*/).map((t) => t.trim());
          return tokens.includes('F-G') && tokens.includes('VS');
        }) || activeQualities[0];
      setSelectedQuality(defaultQ);
    }
  }, [product, isGold, isCenterDriven, isColorStone, purities, colors, carats, qualities, sideDiamondQualities, selectedPurity, selectedColor, selectedCarat, selectedQuality]);

  // Swatches for the combined Metal (Purity + Color) selector matching standard
  const { metalSwatches, purityGroups } = useMemo(() => {
    if (!isGold || !purities.length) {
      return { metalSwatches: [], purityGroups: [] };
    }

    // Standard gold color palette order: White Gold, Rose Gold, Yellow Gold
    const standardGoldColors = [
      { name: 'White Gold', aliases: ['white gold', 'white'], colorCode: '#f1f5f9', colorCodeEnd: '#cbd5e1' },
      { name: 'Rose Gold', aliases: ['rose gold', 'rose', 'pink'], colorCode: '#e89f8f', colorCodeEnd: '#cb7768' },
      { name: 'Yellow Gold', aliases: ['yellow gold', 'yellow'], colorCode: '#f5d77f', colorCodeEnd: '#d4b85b' },
    ];

    // Filter to standard colors actually configured in product (or fallback to all 3)
    const availableColorNames = (colors || [])
      .map((c) => (c.name || '').toLowerCase().trim())
      .filter((n) => n && !/^[a-f0-9]{24}$/i.test(n));

    const activeColorDefs = standardGoldColors.filter((def) =>
      availableColorNames.some((ac) => def.aliases.some((alias) => ac.includes(alias)))
    );
    const colorsToUse = activeColorDefs.length > 0 ? activeColorDefs : standardGoldColors;

    // Standard purities order: 9K, 10K, 14K, 18K
    const purityOrder = [
      { key: '9K', full: '9KT Gold', aliases: ['9kt gold', '9kt', '9k'] },
      { key: '10K', full: '10KT Gold', aliases: ['10kt gold', '10kt', '10k'] },
      { key: '14K', full: '14KT Gold', aliases: ['14kt gold', '14kt', '14k'] },
      { key: '18K', full: '18KT Gold', aliases: ['18kt gold', '18kt', '18k'] },
    ];

    // Filter to purities actually configured in this product
    const activePurityDefs = purityOrder.filter((pDef) =>
      purities.some((p) => pDef.aliases.some((a) => String(p).toLowerCase().includes(a)))
    );

    // Any non-standard configured purities (e.g. 22K, 24K)
    const extraPurities = purities.filter(
      (p) => !/^[a-f0-9]{24}$/i.test(String(p)) && !purityOrder.some((pDef) => pDef.aliases.some((a) => String(p).toLowerCase().includes(a)))
    );

    const listToRender = activePurityDefs.length > 0 ? activePurityDefs : purityOrder;
    const groups = [];

    listToRender.forEach((pDef) => {
      const matchedPurity = purities.find((p) =>
        pDef.aliases.some((a) => String(p).toLowerCase().includes(a))
      ) || pDef.full;

      const groupSwatches = colorsToUse.map((def) => {
        const matchedObj = (colors || []).find((c) => {
          const name = (c.name || '').toLowerCase().trim();
          return def.aliases.some((alias) => name.includes(alias));
        });
        const colorCode = matchedObj?.colorCode || matchedObj?.hex || def.colorCode;
        const colorCodeEnd = matchedObj?.colorCodeEnd || def.colorCodeEnd;

        return {
          id: `${pDef.key}-${def.name}`,
          label: pDef.key,
          purity: matchedPurity,
          color: def.name,
          colorCode,
          colorCodeEnd,
          type: 'gold',
        };
      });

      if (groupSwatches.length > 0) {
        groups.push({
          key: pDef.key,
          label: pDef.key,
          purity: matchedPurity,
          swatches: groupSwatches,
        });
      }
    });

    extraPurities.forEach((extraP) => {
      const label = String(extraP).replace(/[^0-9a-zA-Z]/g, '').slice(0, 4) || extraP;
      const groupSwatches = colorsToUse.map((def) => {
        const matchedObj = (colors || []).find((c) => {
          const name = (c.name || '').toLowerCase().trim();
          return def.aliases.some((alias) => name.includes(alias));
        });
        const colorCode = matchedObj?.colorCode || matchedObj?.hex || def.colorCode;
        const colorCodeEnd = matchedObj?.colorCodeEnd || def.colorCodeEnd;

        return {
          id: `${label}-${def.name}`,
          label,
          purity: extraP,
          color: def.name,
          colorCode,
          colorCodeEnd,
          type: 'gold',
        };
      });

      if (groupSwatches.length > 0) {
        groups.push({
          key: label,
          label,
          purity: extraP,
          swatches: groupSwatches,
        });
      }
    });

    // Only include silver if the product actually has silver purity configured (no static silver)
    const actualSilverPurity = purities.find((p) =>
      String(p).toLowerCase().includes('silver') || String(p).toLowerCase().includes('925')
    );
    if (actualSilverPurity) {
      const silverSwatch = {
        id: 'SS-Silver',
        label: 'SS',
        purity: actualSilverPurity,
        color: 'Silver',
        colorCode: '#e2e8f0',
        colorCodeEnd: '#cbd5e1',
        type: 'silver',
      };
      groups.push({
        key: 'SS',
        label: 'SS',
        purity: actualSilverPurity,
        swatches: [silverSwatch],
      });
    }

    const swatches = groups.flatMap((g) => g.swatches);

    return { metalSwatches: swatches, purityGroups: groups };
  }, [purities, colors, isGold]);

  const isSwatchSelected = useCallback((swatch) => {
    const curPurity = (selectedPurity || '').toLowerCase();
    const curColor = (selectedColor || '').toLowerCase();

    const matchP = curPurity.includes(swatch.label.toLowerCase()) ||
                   (swatch.purity && (curPurity.includes(swatch.purity.toLowerCase()) || swatch.purity.toLowerCase().includes(curPurity)));
    const matchC = curColor.includes(swatch.color.toLowerCase()) || swatch.color.toLowerCase().includes(curColor);

    return Boolean(matchP && matchC);
  }, [selectedPurity, selectedColor]);

  const handleSelectMetalSwatch = useCallback((swatch) => {
    setSelectedPurity(swatch.purity);
    setSelectedColor(swatch.color);
  }, []);

  // Active metal display title (e.g. "9KT Yellow Gold")
  const metalDisplayName = useMemo(() => {
    if (!isGold) {
      return '925 Sterling Silver';
    }
    const pStr = (selectedPurity || '').replace(/ Gold/i, '').trim();
    const cStr = (selectedColor || '').trim();

    if (pStr && cStr) {
      return `${pStr} ${cStr}`;
    }
    return pStr || cStr || 'Gold';
  }, [selectedPurity, selectedColor, isGold]);

  const resolveColorImageEntry = useCallback((colorName) => {
    if (!product || !Array.isArray(product.colorImages) || !colorName) return null;
    return product.colorImages.find((ci) => {
      const cName = ci.metalColorId?.name || ci.colorName || ci.name || '';
      if (cName && cName.toLowerCase() === colorName.toLowerCase()) return true;
      const matchedFromList = colors.find(
        (c) => String(c.id || c._id) === String(ci.metalColorId?._id || ci.metalColorId)
      );
      return Boolean(matchedFromList && matchedFromList.name?.toLowerCase() === colorName.toLowerCase());
    }) || null;
  }, [product, colors]);

  const resolveGalleryImagesByColor = useCallback((colorName) => {
    if (!product) return [];

    const match = resolveColorImageEntry(colorName);
    if (match && Array.isArray(match.images) && match.images.length > 0) {
      const colorImgs = match.images
        .filter((img) => !isOrnateImage(img))
        .map((img) => (typeof img === 'string' ? img : img.url))
        .filter(Boolean);
      if (colorImgs.length > 0) return colorImgs;
    }

    const fallback = getValidProductImages(product);
    return fallback.length > 0 ? fallback : [];
  }, [product, resolveColorImageEntry]);

  // Extract clean studio gallery images for the current selected metal color
  const galleryImages = useMemo(
    () => resolveGalleryImagesByColor(selectedColor),
    [resolveGalleryImagesByColor, selectedColor]
  );

  // Isolated gallery images for the lightbox modal so switching color in-modal doesn't mutate the page behind it
  const activeLightboxColor = lightboxColor || selectedColor;
  const lightboxGalleryImages = useMemo(
    () => resolveGalleryImagesByColor(activeLightboxColor),
    [resolveGalleryImagesByColor, activeLightboxColor]
  );


  const modalColorsToRender = useMemo(() => {
    // Only display metal colors in modal if dynamic metal colors are actually configured on this product
    const hasDynamicColors =
      (Array.isArray(product?.metalColors) && product.metalColors.length > 0) ||
      (Array.isArray(product?.metalColorIds) &&
        product.metalColorIds.some(
          (c) => (typeof c === 'object' && c?.name) || (typeof c === 'string' && !/^[a-f0-9]{24}$/i.test(c))
        )) ||
      (Array.isArray(product?.colorImages) &&
        product.colorImages.some((ci) => {
          const cObj = ci.metalColorId;
          return (typeof cObj === 'object' && cObj?.name) || ci.metalColorName || ci.colorName;
        }));

    if (!hasDynamicColors || !colors || colors.length === 0) {
      return [];
    }

    return colors.map((c) => {
      const cName = c.name || '';
      let grad =
        c.colorCode && c.colorCodeEnd
          ? `linear-gradient(135deg, ${c.colorCode} 0%, ${c.colorCodeEnd} 100%)`
          : c.colorCode || null;

      if (!grad) {
        if (cName.toLowerCase().includes('yellow')) {
          grad = 'linear-gradient(135deg, #F5D382 0%, #D8A546 100%)';
        } else if (cName.toLowerCase().includes('rose') || cName.toLowerCase().includes('pink')) {
          grad = 'linear-gradient(135deg, #F7C8BC 0%, #E39987 100%)';
        } else if (cName.toLowerCase().includes('white') || cName.toLowerCase().includes('platinum')) {
          grad = 'linear-gradient(135deg, #F0F2F5 0%, #CCD1D9 100%)';
        } else if (cName.toLowerCase().includes('silver')) {
          grad = 'linear-gradient(135deg, #E2E8F0 0%, #CBD5E1 100%)';
        } else {
          grad = 'linear-gradient(135deg, #E5E7EB 0%, #D1D5DB 100%)';
        }
      }
      return { name: cName, gradient: grad, variantIcon: c.variantIcon };
    });
  }, [colors, product]);

  // Category from final schema (categoryIds[0])
  const category = product?.categoryIds?.[0] || null;
  const categoryId = category?._id || '';
  const categoryName = category?.name || '';

  // Category size chart returned directly from backend (no extra frontend conditions needed)
  const sizeChart = product?.sizeChart || null;
  const hasCategorySizeChart = Boolean(sizeChart?.url);

  const selectedSizeObjForAttrs = useMemo(
    () => (Array.isArray(sizes) ? sizes : []).find((s) => String(s._id || s.id || s.name || s) === String(selectedSize)) || null,
    [sizes, selectedSize]
  );

  const currentVariantAttrs = useMemo(
    () =>
      buildVariantAttributeIdsPayload({
        product,
        selectedPurity,
        selectedColor,
        selectedCarat,
        selectedQuality,
        selectedSizeObj: selectedSizeObjForAttrs,
      }),
    [product, selectedPurity, selectedColor, selectedCarat, selectedQuality, selectedSizeObjForAttrs]
  );

  const currentVariantReqKey = useMemo(() => {
    if (!product) return '';
    return `${product._id || product.basicInfo?.slug || identifier}:${JSON.stringify(currentVariantAttrs)}`;
  }, [product, identifier, currentVariantAttrs]);

  // Multi-dimensional variant resolution
  const selectedVariant = useMemo(() => {
    const raw = Array.isArray(product?.variants) ? product.variants : [];
    if (!raw.length) return null;

    const normPurity = (str) =>
      String(str || '')
        .toLowerCase()
        .replace(/kt\b/gi, 'k')
        .replace(/\s*gold/gi, '')
        .trim();

    const normQuality = (str) =>
      String(str || '')
        .toLowerCase()
        .replace(/\s*·\s*/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

    const isQualityMatch = (v, targetQuality) => {
      if (!targetQuality) return true;
      const col = referenceName(v.diamondColor || v.diamondColorId) || v.diamondColor || '';
      const cla = referenceName(v.diamondClarity || v.diamondClarityId) || v.diamondClarity || '';
      const q = [col, cla].filter(Boolean).join(' · ');

      if (q && normQuality(q) === normQuality(targetQuality)) {
        return true;
      }
      if (v.combination) {
        const tokens = v.combination.split(/\s*·\s*/).map((t) => t.trim().toLowerCase());
        const requiredParts = targetQuality.split(/\s*·\s*/).map((p) => p.trim().toLowerCase());
        return requiredParts.every((part) => tokens.includes(part));
      }
      return false;
    };

    if (currentVariantReqKey) {
      const fetchedExact = raw.find((v) => v._fetchedAttrsKey === currentVariantReqKey);
      if (fetchedExact) return fetchedExact;
    }

    // 1. Exact match across all active dimensions
    let match = raw.find((v) => {
      const p = referenceName(v.metalPurity || v.metalPurityId) || v.purity || '';
      const c = referenceName(v.metalColorId) || referenceName(v.metalColor) || '';
      const ct = Number(v.centerDiamondWeight || v.colorStoneWeight || v.caratWeight || 0);

      const matchP =
        !selectedPurity ||
        normPurity(p) === normPurity(selectedPurity) ||
        (p && selectedPurity && (p.toLowerCase().includes(selectedPurity.toLowerCase()) || selectedPurity.toLowerCase().includes(p.toLowerCase())));
      // Allow matching if variant has no explicit metalColorId (purity rates apply across colors)
      const matchC =
        !selectedColor ||
        !c ||
        c.toLowerCase() === selectedColor.toLowerCase() ||
        (c && selectedColor && (c.toLowerCase().includes(selectedColor.toLowerCase()) || selectedColor.toLowerCase().includes(c.toLowerCase())));
      const matchCt = !selectedCarat || ct === Number(selectedCarat);
      const matchQ =
        (isColorStone && sideDiamondQualities.length <= 1) || isQualityMatch(v, selectedQuality);

      return matchP && matchC && (isCenterDriven ? matchCt : true) && matchQ;
    });

    if (match) return match;

    // 2. Partial match: purity + carat + quality
    match = raw.find((v) => {
      const p = referenceName(v.metalPurity || v.metalPurityId) || v.purity || '';
      const ct = Number(v.centerDiamondWeight || v.colorStoneWeight || v.caratWeight || 0);

      const matchP = !selectedPurity || normPurity(p) === normPurity(selectedPurity);
      const matchCt = !selectedCarat || ct === Number(selectedCarat);
      const matchQ =
        (isColorStone && sideDiamondQualities.length <= 1) || isQualityMatch(v, selectedQuality);

      return matchP && (isCenterDriven ? matchCt : true) && matchQ;
    });

    if (match) return match;

    // 3. Fallback: purity only
    match = raw.find((v) => {
      const p = referenceName(v.metalPurity || v.metalPurityId) || v.purity || '';
      return !selectedPurity || normPurity(p) === normPurity(selectedPurity);
    });

    return match || raw[0] || null;
  }, [product, selectedPurity, selectedColor, selectedCarat, selectedQuality, sideDiamondQualities.length, currentVariantReqKey, isCenterDriven, isColorStone]);

  const resolveVtoDataByColor = useCallback((colorName) => {
    const entry = resolveColorImageEntry(colorName);
    const vtoObj = entry?.vto || {};
    const vtoImageUrl = entry?.vtoImage?.url || vtoObj?.vtoImage?.url || '';
    const vtoConfig = entry?.vtoConfig || vtoObj?.vtoConfig || {};
    const rawCat = entry?.vtoCategory || vtoObj?.vtoCategory || null;
    const vtoCat = rawCat && typeof rawCat === 'object' ? rawCat : null;

    const fallbackVariant = (!entry && (!colorName || colorName.toLowerCase() === String(selectedColor || '').toLowerCase()))
      ? selectedVariant
      : null;
    const finalImgUrl = vtoImageUrl || fallbackVariant?.vtoImage?.url || '';
    const finalCat = vtoCat || (fallbackVariant?.vtoCategory && typeof fallbackVariant.vtoCategory === 'object' ? fallbackVariant.vtoCategory : null);
    const finalConfig = Object.keys(vtoConfig).length > 0 ? vtoConfig : (fallbackVariant?.vtoConfig || {});

    if (!finalImgUrl || !finalCat?.lightImage?.url) return null;
    return {
      lightImageUrl: finalCat.lightImage.url,
      darkImageUrl: finalCat.darkImage?.url || '',
      vtoImageUrl: finalImgUrl,
      vtoConfig: finalConfig,
      categoryLabel: finalCat.name || 'Try-On',
    };
  }, [resolveColorImageEntry, selectedColor, selectedVariant]);

  const vtoData = useMemo(
    () => resolveVtoDataByColor(selectedColor),
    [resolveVtoDataByColor, selectedColor]
  );

  const lightboxVtoData = useMemo(
    () => resolveVtoDataByColor(activeLightboxColor),
    [resolveVtoDataByColor, activeLightboxColor]
  );

  const displayedSku = useMemo(() => {
    return product?.basicInfo?.sku || '';
  }, [product]);

  // isGold and isSilver are declared above
  // Derive base metal weight before size adjustment
  const rawBaseMetalWeight = useMemo(() => {
    return Number(
      selectedVariant?.metalWeight ||
      selectedVariant?.weight ||
      product?.specifications?.metalWeight ||
      0
    );
  }, [selectedVariant, product?.specifications?.metalWeight]);

  // Numerically sorted sizes (e.g. 4 -> 4.5 -> 5 -> 5.5 -> 6 -> 10)
  const sortedSizes = useMemo(() => {
    return sortSizesNumerically(sizes);
  }, [sizes]);

  // Category-specific size label (Size (US) for rings, Size otherwise)
  const sizeLabel = useMemo(() => {
    return getCategorySizeLabel(product?.categoryIds || categoryName);
  }, [product?.categoryIds, categoryName]);

  // Size-adjusted metal weight dynamically computed from category steps
  const sizeAdjustedMetalWeight = useMemo(() => {
    return calculateSizeAdjustedMetalWeight({
      baseMetalWeight: rawBaseMetalWeight,
      selectedSize,
      sizeList: sortedSizes,
      category: product?.categoryIds || categoryName,
    });
  }, [rawBaseMetalWeight, selectedSize, sortedSizes, product?.categoryIds, categoryName]);

  // Base price of variant before size adjustment
  const rawBaseVariantPrice = Number(
    selectedVariant?.price ||
    product?.pricing?.salePrice ||
    0
  );

  // Dynamic price recalculated from size-adjusted metal weight
  const currentPrice = useMemo(() => {
    if (!rawBaseVariantPrice || rawBaseVariantPrice <= 0) return 0;
    if (
      !isGold ||
      !rawBaseMetalWeight ||
      rawBaseMetalWeight <= 0 ||
      !sizeAdjustedMetalWeight ||
      sizeAdjustedMetalWeight === rawBaseMetalWeight
    ) {
      return rawBaseVariantPrice;
    }

    const gstPct = Number(product?.pricing?.gstPercentage ?? 3) / 100;
    const baseSubtotal = rawBaseVariantPrice / (1 + gstPct);

    const certCharge = Number(selectedVariant?.certificateCharge || product?.pricing?.certificateCharge || 0);
    const labCharge = Number(
      selectedVariant?.labourCharge ||
      selectedVariant?.computedMakingCharge ||
      product?.pricing?.baseLabourCharge ||
      0
    );
    const sumOfPartsCost =
      Number(selectedVariant?.centerDiamondCost || 0) +
      Number(selectedVariant?.sideDiamondCost || 0) +
      Number(selectedVariant?.colorStoneCost || 0) +
      Number(selectedVariant?.sideColorStoneCost || 0);
    let diaCost = Number(selectedVariant?.diamondCost || 0) || sumOfPartsCost;

    if (!diaCost && Array.isArray(product?.sideDiamondRows) && product.sideDiamondRows.length > 0) {
      const matchedSideRow = product.sideDiamondRows.find((r) => {
        const colId = String(r.diamondColorId?._id || r.diamondColorId || '');
        const claId = String(r.diamondClarityId?._id || r.diamondClarityId || '');
        const vColId = String(selectedVariant?.diamondColorId?._id || selectedVariant?.diamondColorId || '');
        const vClaId = String(selectedVariant?.diamondClarityId?._id || selectedVariant?.diamondClarityId || '');
        return (vColId && colId === vColId) && (vClaId && claId === vClaId);
      }) || product.sideDiamondRows[0];

      if (matchedSideRow) {
        const rate = Number(matchedSideRow.priceINR || 0);
        const wt = Number(matchedSideRow.caratWeight || selectedVariant?.caratWeight || 0);
        if (rate > 0 && wt > 0) {
          diaCost = Math.round(rate * wt * 100) / 100;
        }
      }
    }

    const baseMetalCost = Math.max(0, baseSubtotal - (diaCost + labCharge + certCharge));
    const goldRate = (selectedVariant?.metalRate && Number(selectedVariant.metalRate) > 0)
      ? Number(selectedVariant.metalRate)
      : (rawBaseMetalWeight > 0 ? (baseMetalCost / rawBaseMetalWeight) : 0);

    const adjustedMetalCost = sizeAdjustedMetalWeight * goldRate;
    const weightMultiplier = rawBaseMetalWeight > 0 ? (sizeAdjustedMetalWeight / rawBaseMetalWeight) : 1;
    const adjustedLabour = labCharge * weightMultiplier;

    const newSubtotal = adjustedMetalCost + diaCost + adjustedLabour + certCharge;
    const newGst = newSubtotal * gstPct;
    return Math.round((newSubtotal + newGst + Number.EPSILON) * 100) / 100;
  }, [rawBaseVariantPrice, isGold, rawBaseMetalWeight, sizeAdjustedMetalWeight, product?.pricing, product?.sideDiamondRows, selectedVariant]);

  const mrpPrice =
    Number(selectedVariant?.otherAmount || 0) > 0
      ? Number(selectedVariant.otherAmount)
      : (Number(product?.pricing?.mrp || 0) || currentPrice);

  // Itemized Transparent Price Breakdown (Matches Screenshot)
  const breakdown = useMemo(() => {
    if (!isGold) return null;
    const v = selectedVariant || {};
    const finalPrice = Number(
      currentPrice ||
      v.price ||
      product?.pricing?.salePrice ||
      0
    );

    if (!finalPrice || finalPrice <= 0) return null;

    const gstPct = Number(product?.pricing?.gstPercentage || 3) / 100;
    const computedSubtotal = Math.round((finalPrice / (1 + gstPct)) * 100) / 100;

    const certificateCharge = Number(v.certificateCharge || product?.pricing?.certificateCharge || 0);

    const baseLabourCharge = Number(
      v.labourCharge ||
      v.computedMakingCharge ||
      product?.pricing?.baseLabourCharge ||
      0
    );

    const metalRate = Number(v.metalRate || product?.pricing?.metalRate || 0);
    const metalWeight = sizeAdjustedMetalWeight > 0 ? sizeAdjustedMetalWeight : rawBaseMetalWeight;
    const weightMultiplier = rawBaseMetalWeight > 0 ? (metalWeight / rawBaseMetalWeight) : 1;
    const labourCharge = Math.round(baseLabourCharge * weightMultiplier * 100) / 100;

    const colorStoneCost = Number(v.colorStoneCost || 0);
    const colorStoneWeight = Number(
      v.colorStoneWeight || (isColorStone ? (v.caratWeight || selectedCarat || 0) : 0)
    );
    const colorStoneRate = Number(v.colorStoneRate || 3000);

    const sideColorStoneCost = Number(v.sideColorStoneCost || 0);
    const sideColorStoneWeight = Number(v.sideColorStoneWeight || 0);
    const sideColorStoneRate = Number(v.sideColorStoneRate || 3000);

    const hasCenterColor = Boolean(isColorStone || colorStoneCost > 0 || colorStoneWeight > 0);
    const hasSideColor = Boolean(hasSideColorStone || sideColorStoneCost > 0 || sideColorStoneWeight > 0);

    const diamondQuality = selectedQuality || (v.diamondColor && v.diamondClarity ? `${referenceName(v.diamondColor)} / ${referenceName(v.diamondClarity)}` : '');
    const diamondCarat = isColorStone
      ? Number(v.sideDiamondWeight || 0)
      : Number(
          (Number(v.centerDiamondWeight || 0) + Number(v.sideDiamondWeight || 0)) ||
          v.sideDiamondWeight ||
          v.centerDiamondWeight ||
          v.caratWeight ||
          selectedCarat ||
          0
        );

    const hasSplitDiamondCosts =
      v.centerDiamondCost !== undefined || v.sideDiamondCost !== undefined;
    let diamondCost = isColorStone
      ? Number(v.sideDiamondCost || 0)
      : Number(
          (hasSplitDiamondCosts
            ? Number(v.centerDiamondCost || 0) + Number(v.sideDiamondCost || 0)
            : v.diamondCost) ||
          v.sideDiamondCost ||
          v.centerDiamondCost ||
          0
        );

    if (!isColorStone && !diamondCost && Array.isArray(product?.sideDiamondRows) && product.sideDiamondRows.length > 0) {
      const matchedSideRow = product.sideDiamondRows.find((r) => {
        const colId = String(r.diamondColorId?._id || r.diamondColorId || '');
        const claId = String(r.diamondClarityId?._id || r.diamondClarityId || '');
        const vColId = String(v.diamondColorId?._id || v.diamondColorId || '');
        const vClaId = String(v.diamondClarityId?._id || v.diamondClarityId || '');
        return (vColId && colId === vColId) && (vClaId && claId === vClaId);
      }) || product.sideDiamondRows[0];

      if (matchedSideRow) {
        const rate = Number(matchedSideRow.priceINR || 0);
        const wt = Number(matchedSideRow.caratWeight || diamondCarat || 0);
        if (rate > 0 && wt > 0) {
          diamondCost = Math.round(rate * wt * 100) / 100;
        }
      }
    }

    const totalStonesCost = isColorStone
      ? (diamondCost + colorStoneCost + sideColorStoneCost)
      : (diamondCost + sideColorStoneCost);

    const baseMetalCost = Math.max(0, computedSubtotal - (totalStonesCost + labourCharge + certificateCharge));
    const effectiveMetalRate = metalRate > 0 ? metalRate : (rawBaseMetalWeight > 0 ? (baseMetalCost / rawBaseMetalWeight) : 0);

    let metalCost = Number(v.metalCost || product?.ornate?.goldAmt || 0);
    if (!metalCost || (sizeAdjustedMetalWeight && sizeAdjustedMetalWeight !== rawBaseMetalWeight)) {
      metalCost = Math.round(metalWeight * effectiveMetalRate * 100) / 100;
    }

    const calculatedSubtotal = Math.round((metalCost + totalStonesCost + labourCharge + certificateCharge) * 100) / 100;
    const finalSubtotal = calculatedSubtotal > 0 ? calculatedSubtotal : computedSubtotal;
    const finalGst = Math.round((finalSubtotal * gstPct) * 100) / 100;
    const finalGrandTotal = Math.round((finalSubtotal + finalGst) * 100) / 100;

    return {
      metalName: metalDisplayName || selectedPurity || '',
      metalRate: effectiveMetalRate,
      metalWeight,
      metalCost,
      diamondLabel: diamondQuality ? `Diamond (${diamondQuality})` : (isColorStone ? 'Side Diamond' : 'Diamond'),
      diamondCarat,
      diamondCost,
      hasDiamond: Boolean(diamondCost > 0 || diamondCarat > 0),
      hasColorStone: hasCenterColor,
      colorStoneCost,
      colorStoneWeight,
      colorStoneRate,
      hasSideColorStone: hasSideColor,
      sideColorStoneCost,
      sideColorStoneWeight,
      sideColorStoneRate,
      labourCharge,
      certificateCharge,
      subtotal: finalSubtotal,
      gstAmount: finalGst,
      finalPrice: finalGrandTotal,
    };
  }, [
    isGold,
    selectedVariant,
    currentPrice,
    product,
    selectedPurity,
    selectedQuality,
    selectedCarat,
    rawBaseMetalWeight,
    sizeAdjustedMetalWeight,
    metalDisplayName,
    isColorStone,
    hasSideColorStone,
  ]);

  // Product specifications key-value pairs (Care & Specs + Dynamic Metal & Stone Specs)
  const productSpecs = useMemo(() => {
    const list = [];

    // 1. Dynamic Metal & Stone specifications
    if (isGold) {
      if (selectedPurity) {
        list.push({ key: 'Metal Purity', value: selectedPurity });
      }
      if (selectedColor) {
        list.push({ key: 'Metal Color / Tone', value: selectedColor });
      }

      const centerCsWeight = Number(
        selectedVariant?.colorStoneWeight || (isColorStone ? (selectedVariant?.caratWeight || selectedCarat || 0) : 0)
      );
      const centerDiaWeight = Number(
        selectedVariant?.centerDiamondWeight || (!isColorStone ? (selectedVariant?.caratWeight || selectedCarat || 0) : 0)
      );
      const sideCsWeight = Number(selectedVariant?.sideColorStoneWeight || 0);
      const sideDiaWeight = Number(selectedVariant?.sideDiamondWeight || 0);

      if (isColorStone && centerCsWeight > 0) {
        list.push({
          key: hasSideColorStone ? 'Center Labgrown Gemstone' : 'Labgrown Gemstone',
          value: `${centerCsWeight} Ct`,
        });
      } else if (!isColorStone && centerDiaWeight > 0) {
        list.push({
          key: 'Center Diamond Weight',
          value: `${centerDiaWeight} Ct`,
        });
      }

      if (hasSideColorStone && sideCsWeight > 0) {
        list.push({
          key: 'Side Labgrown Gemstone',
          value: `${sideCsWeight} Ct`,
        });
      }

      if (sideDiaWeight > 0) {
        list.push({
          key: 'Side Diamond Weight',
          value: `${sideDiaWeight} Ct`,
        });
      }
    }

    // 2. Custom Product Specifications from Admin
    if (Array.isArray(product?.productSpecifications)) {
      product.productSpecifications.forEach((spec) => {
        if (spec && (spec.key?.trim() || spec.value?.trim())) {
          const k = spec.key?.trim() || '';
          if (!list.some((item) => item.key.toLowerCase() === k.toLowerCase())) {
            list.push({
              key: k,
              value: spec.value?.trim() || '',
              id: spec._id || spec.id,
            });
          }
        }
      });
    }

    return list;
  }, [
    product?.productSpecifications,
    isGold,
    selectedPurity,
    selectedColor,
    selectedVariant,
    selectedCarat,
    isColorStone,
    hasSideColorStone,
  ]);



  // Derive available sizes directly from product data without resetting user selection on variant attribute updates
  useEffect(() => {
    const prodSizes = product?.sizes || [];
    const validSizes = Array.isArray(prodSizes) ? prodSizes : [];
    setSizes(validSizes);

    if (validSizes.length > 0) {
      const productKey = product?._id || product?.id || identifier || null;
      const isNewProduct = Boolean(productKey) && lastSizeProductIdRef.current !== productKey;
      lastSizeProductIdRef.current = productKey;

      const sorted = sortSizesNumerically(validSizes);
      const validValues = new Set(sorted.map((s) => String(s._id || s.id || s.name || s)));
      // Default to Size 7 (e.g. "7", "7 In", "7 Inch", "7.0")
      const matchedSeven = sorted.find((s) => {
        const name = String(s.name || s);
        const match = name.match(/(\d+(?:\.\d+)?)/);
        const num = match ? parseFloat(match[1]) : parseFloat(name);
        return num === 7;
      });
      const defaultOption = matchedSeven || sorted[0];
      const defaultValue = String(defaultOption._id || defaultOption.id || defaultOption.name || defaultOption);

      setSelectedSize((prev) => {
        if (!isNewProduct && prev && validValues.has(String(prev))) {
          return prev;
        }
        return defaultValue;
      });
    } else {
      setSelectedSize('');
    }
  }, [product?._id, product?.id, product?.sizes, identifier]);

  // Fetch product data
  useEffect(() => {
    let active = true;
    const fetchProductDetails = async () => {
      const cachedOrPreview = getCachedProductBySku(identifier) || location.state?.previewProduct || null;
      try {
        if (cachedOrPreview) {
          setProduct(cachedOrPreview);
          setLoading(false);
        } else {
          setLoading(true);
          setProduct(null);
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });

        const res = await productsAPI.getBySku(identifier);
        if (!active) return;
        const prodData = res.data?.data || res.data;
        if (prodData) {
          setProduct(prodData);
          if (Array.isArray(prodData.reviews)) {
            setProductReviews(prodData.reviews);
          }
          trackProductView(prodData);

          // Fetch most liked products from API
          productsAPI
            .getMostLiked({
              limit: 6,
              productId: prodData._id,
            })
            .then(({ data }) => {
              const list = Array.isArray(data?.data) ? data.data : (Array.isArray(data) ? data : []);
              if (list.length > 0) {
                setMostLikedProducts(list);
              } else if (Array.isArray(prodData.relatedProducts) && prodData.relatedProducts.length > 0) {
                setMostLikedProducts(prodData.relatedProducts.slice(0, 6));
              } else {
                setMostLikedProducts([]);
              }
            })
            .catch(() => {
              if (Array.isArray(prodData.relatedProducts) && prodData.relatedProducts.length > 0) {
                setMostLikedProducts(prodData.relatedProducts.slice(0, 6));
              } else {
                setMostLikedProducts([]);
              }
            });

          const activeSlug = prodData.basicInfo?.slug || '';
          if (activeSlug && identifier && identifier !== activeSlug) {
            navigate(`/product/${encodeURIComponent(activeSlug)}`, { replace: true });
          }
        }
      } catch (err) {
        console.error('Failed to load product:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchProductDetails();
    return () => {
      active = false;
    };
  }, [identifier, navigate, location.state]);

  const lastFetchedVariantReqRef = useRef('');

  // Fetch the single matching variant from POST /products/:id/variant using attribute IDs
  useEffect(() => {
    if (!product || !isGold) return;
    if (!selectedPurity && !selectedColor && !selectedCarat && !selectedQuality) return;

    const currentVariants = Array.isArray(product.variants) ? product.variants : [];
    if (currentVariantReqKey && currentVariants.some((v) => v._fetchedAttrsKey === currentVariantReqKey)) {
      return;
    }

    const normP = (s) => String(s || '').toLowerCase().replace(/kt\b/gi, 'k').replace(/\s*gold/gi, '').trim();
    const normQ = (s) => String(s || '').toLowerCase().replace(/\s*·\s*/g, ' ').replace(/\s+/g, ' ').trim();

    const hasMatchingVariant = currentVariants.some((v) => {
      const vP = referenceName(v.metalPurity || v.metalPurityId) || v.purity || '';
      const vC = referenceName(v.metalColorId) || referenceName(v.metalColor) || '';
      const vCt = Number(v.centerDiamondWeight || v.colorStoneWeight || v.caratWeight || 0);
      const vQ = [
        referenceName(v.diamondColor || v.diamondColorId) || v.diamondColor || '',
        referenceName(v.diamondClarity || v.diamondClarityId) || v.diamondClarity || '',
      ]
        .filter(Boolean)
        .join(' · ');

      const pOk = !selectedPurity || normP(vP) === normP(selectedPurity);
      const cOk = !selectedColor || !vC || vC.toLowerCase() === selectedColor.toLowerCase();
      const ctOk = !isCenterDriven || !selectedCarat || vCt === Number(selectedCarat);
      let qOk = (isColorStone && sideDiamondQualities.length <= 1) || !selectedQuality;
      if (!qOk) {
        if (vQ) {
          qOk = normQ(vQ) === normQ(selectedQuality);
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
        const nextData = res.data?.data || res.data;
        if (nextData && Array.isArray(nextData.variants) && nextData.variants.length > 0) {
          const stamped = nextData.variants.map((v, idx) =>
            idx === 0 ? { ...v, _fetchedAttrsKey: currentVariantReqKey } : v
          );
          setProduct((prev) => {
            if (!prev) return prev;
            const prevVariants = Array.isArray(prev.variants) ? prev.variants : [];
            if (prevVariants.length === 0) {
              return { ...prev, variants: stamped };
            }
            const getKey = (v) =>
              String(
                v?._fetchedAttrsKey ||
                  v?._id ||
                  v?.sku ||
                  [
                    referenceName(v?.metalPurity || v?.metalPurityId),
                    referenceName(v?.metalColorId || v?.metalColor),
                    v?.centerDiamondWeight || v?.colorStoneWeight || v?.caratWeight || '',
                    referenceName(v?.diamondColor || v?.diamondColorId),
                    referenceName(v?.diamondClarity || v?.diamondClarityId),
                  ].join('|')
              );
            const nextByKey = new Map(stamped.map((v) => [getKey(v), v]));
            const seen = new Set();
            const merged = prevVariants.map((v) => {
              const key = getKey(v);
              if (nextByKey.has(key)) {
                seen.add(key);
                return nextByKey.get(key);
              }
              return v;
            });
            stamped.forEach((v) => {
              const key = getKey(v);
              if (!seen.has(key)) {
                merged.push(v);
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
  }, [product, isGold, isCenterDriven, isColorStone, selectedPurity, selectedColor, selectedCarat, selectedQuality, sideDiamondQualities.length, currentVariantAttrs, currentVariantReqKey, identifier]);

  // Format INR Currency
    // Price Breakup specific formatting matching screenshot

  // Format delivery date (7 days out)
  const deliveryDateString = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
  }, []);

  // Add to cart handler
  const handleAddToCart = () => {
    if (!product) return;
    if (product.variants?.length && !selectedVariant) {
      toast.error('Please choose a product option');
      return;
    }
    if (sizes.length && !selectedSize) {
      toast.error('Please choose a size');
      return;
    }
    if (!currentPrice || Number(currentPrice) <= 0) {
      toast.error('Product price is not configured');
      return;
    }
    setAddingToCart(true);

    try {
      const price = Number(currentPrice) || 0;
      const quantity = 1;
      const totalItemPrice = price * quantity;
      const addedAt = new Date().toISOString();

      const selectedSizeObj = sortedSizes.find(
        (s) => String(s._id || s.id || s.name || s) === String(selectedSize)
      );
      const resolvedSizeName = selectedSizeObj ? (selectedSizeObj.name || String(selectedSizeObj)) : (selectedSize || '');

      const resolvedDiamondTypeName = isSilver
        ? ''
        : (referenceName(selectedVariant?.diamondType) ||
          referenceName(selectedVariant?.diamondTypeId) ||
          diamondType ||
          (isColorStone ? 'Lab Grown Gemstone' : 'Lab Grown Diamond'));

      const resolvedShapeName =
        referenceName(selectedVariant?.diamondShape) ||
        referenceName(selectedVariant?.diamondShapeId) ||
        '';

      const resolvedClarityName = isColorStone
        ? ''
        : (selectedQuality || referenceName(selectedVariant?.diamondClarity) || referenceName(selectedVariant?.diamondClarityId) || '');

      const resolvedColorName = isColorStone
        ? ''
        : (referenceName(selectedVariant?.diamondColor) || referenceName(selectedVariant?.diamondColorId) || '');

      let selectedAttributes = null;
      if (isGold) {
        const attrs = {
          metalPurity: selectedPurity || '9KT Gold',
          metalColor: selectedColor || 'Rose Gold',
          diamondType: resolvedDiamondTypeName,
          diamondShape: cleanAttribute(resolvedShapeName),
          diamondClarity: cleanAttribute(resolvedClarityName),
          diamondColor: cleanAttribute(resolvedColorName),
          caratWeight: Number(selectedVariant?.colorStoneWeight || selectedVariant?.caratWeight || selectedCarat || 0) || null,
          size: resolvedSizeName || null,
          colorStoneCost: Number(selectedVariant?.colorStoneCost || 0) || undefined,
          colorStoneWeight: Number(selectedVariant?.colorStoneWeight || 0) || undefined,
          sideColorStoneCost: Number(selectedVariant?.sideColorStoneCost || 0) || undefined,
          sideColorStoneWeight: Number(selectedVariant?.sideColorStoneWeight || 0) || undefined,
          metalPurityId: selectedVariant?.metalPurityId?._id || selectedVariant?.metalPurityId || product.metalPurityIds?.[0]?._id || product.metalPurityIds?.[0] || null,
          metalColorId: selectedVariant?.metalColorId?._id || selectedVariant?.metalColorId?.id || selectedVariant?.metalColorId || product.metalColorIds?.[0]?._id || product.metalColorIds?.[0] || null,
          diamondTypeId: selectedVariant?.diamondTypeId?._id || selectedVariant?.diamondTypeId || null,
          diamondShapeId: selectedVariant?.diamondShapeId?._id || selectedVariant?.diamondShapeId || null,
          diamondClarityId: selectedVariant?.diamondClarityId?._id || selectedVariant?.diamondClarityId || null,
          diamondColorId: selectedVariant?.diamondColorId?._id || selectedVariant?.diamondColorId || null,
        };
        const validEntries = Object.entries(attrs).filter(([, val]) => val !== null && val !== undefined && val !== '');
        if (validEntries.length > 0) {
          selectedAttributes = Object.fromEntries(validEntries);
        }
      } else {
        const attrs = {
          metalPurity: 'Silver',
          metalColor: 'Silver',
          size: resolvedSizeName || null,
        };
        const validEntries = Object.entries(attrs).filter(([, val]) => val !== null && val !== undefined && val !== '');
        if (validEntries.length > 0) {
          selectedAttributes = Object.fromEntries(validEntries);
        }
      }

      const selectedMetalStr = isGold ? `${selectedPurity} ${selectedColor}`.trim() : 'Silver';

      const cartItem = {
        refId: product._id,
        itemType: 'product',
        title: product.basicInfo?.title,
        sku: product.basicInfo?.sku || '',
        price,
        totalItemPrice,
        addedAt,
        quantity,
        image: galleryImages.find((img) => !isVideoMedia(img)) || galleryImages[0] || getPrimaryProductImage(product),
        category: categoryName,
        productType: product.productType,
        selectedMetal: selectedMetalStr,
        selectedSize: resolvedSizeName || '',
        selectedAttributes,
      };

      addToCart(cartItem, 1, {
        selectedMetal: selectedMetalStr,
        selectedSize: resolvedSizeName,
        selectedAttributes,
      });
    } catch (err) {
      console.error('Failed to add to cart:', err);
      toast.error('Failed to add item to bag. Please try again.');
    } finally {
      setTimeout(() => {
        setAddingToCart(false);
      }, 400);
    }
  };

  // Share handler: uses native browser/OS share sheet when supported, else copies link
  const handleShare = async () => {
    const shareUrl = window.location.href;
    const shareTitle = product?.basicInfo?.title || product?.name || `${brandName} Luxury Jewellery`;
    const shareText = `Discover ${product?.basicInfo?.title || product?.name || 'this luxury piece'} on ${brandName}`;

    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: shareUrl,
        });
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
    }

    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        toast.success('Product link copied to clipboard!');
        return;
      }
    } catch {
      // Fall through to execCommand / toast fallback
    }

    try {
      const textarea = document.createElement('textarea');
      textarea.value = shareUrl;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const copied = document.execCommand('copy');
      document.body.removeChild(textarea);
      if (copied) {
        toast.success('Product link copied to clipboard!');
        return;
      }
    } catch {
      // Fall through to toast fallback
    }

    toast(`Share link: ${shareUrl}`);
  };

  const [localWished, setLocalWished] = useState(null);

  useEffect(() => {
    if (product?.inWishlist !== undefined) {
      setLocalWished(Boolean(product.inWishlist));
    }
  }, [product?.inWishlist]);

  const isItemWishlisted =
    localWished !== null
      ? localWished
      : Boolean(
          product &&
            (product.inWishlist !== undefined
              ? product.inWishlist
              : isWishlisted(product._id) ||
                isWishlisted(product.id) ||
                isWishlisted(product.basicInfo?.slug))
        );

  const handleToggleWishlist = async () => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (!token && !user) {
      await toggleWishlist(product, isItemWishlisted);
      return;
    }
    const nextState = !isItemWishlisted;
    setLocalWished(nextState);
    try {
      const res = await toggleWishlist(product, isItemWishlisted);
      if (typeof res === 'boolean') {
        setLocalWished(res);
      }
    } catch {
      setLocalWished(!nextState);
    }
  };

  if (loading) {
    return (
      <div className="bg-white min-h-[70vh] flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-[3px] border-stone-200 border-t-[#8f6d43] rounded-full animate-spin mx-auto" />
          <p className="text-xs uppercase tracking-widest font-bold text-stone-400">
            Loading Fine Jewelry Details...
          </p>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="bg-white min-h-[70vh] flex flex-col items-center justify-center gap-4 px-4 text-center">
        <p className="text-stone-600">Product details are unavailable.</p>
        <Link to="/shop" className="text-sm font-semibold text-[#8f6d43] hover:underline">Back to shop</Link>
      </div>
    );
  }

  const seoTitle = product.seo?.metaTitle || product.basicInfo?.title || 'Fine Jewellery';
  const seoDescription =
    product.seo?.metaDescription ||
    product.basicInfo?.description ||
    `${product.basicInfo?.title || 'Fine Jewellery Piece'} - Handcrafted luxury fine jewellery piece from ${brandName} featuring certified materials and timeless craftsmanship.`;
  const seoKeywords = product.seo?.keywords || '';
  const seoPrimaryImage = getPrimaryProductImage(product) || galleryImages?.[0]?.url || '';
  const seoPrice =
    currentPrice ||
    product.pricing?.calculatedPrice ||
    product.pricing?.salePrice ||
    product.pricing?.regularPrice ||
    0;
  const productSku = product.basicInfo?.sku || identifier;
  const canonicalUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/product/${product.basicInfo?.slug || identifier}`
      : undefined;

  const productSchema = {
    '@context': 'https://schema.org/',
    '@type': 'Product',
    name: product.basicInfo?.title || 'Fine Jewellery',
    image:
      galleryImages?.map((img) => img.url).filter(Boolean).length > 0
        ? galleryImages.map((img) => img.url).filter(Boolean)
        : seoPrimaryImage
          ? [seoPrimaryImage]
          : [],
    description: seoDescription,
    sku: productSku,
    brand: {
      '@type': 'Brand',
      name: brandName,
    },
    offers: {
      '@type': 'Offer',
      url: canonicalUrl,
      priceCurrency: 'INR',
      price: seoPrice,
      availability: 'https://schema.org/InStock',
      itemCondition: 'https://schema.org/NewCondition',
    },
    ...(reviewStats.total > 0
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

  return (
    <div className="bg-white text-stone-900 min-h-screen pb-24 lg:pb-12">
      <SEO
        title={seoTitle}
        description={seoDescription}
        keywords={seoKeywords}
        image={seoPrimaryImage}
        type="product"
        price={seoPrice}
        currency="INR"
        sku={productSku}
        canonical={canonicalUrl}
        schema={productSchema}
      />
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-12 py-1.5 sm:py-2.5">
        {/* ─── Breadcrumb Navigation ─── */}
        <nav className="text-[10px] sm:text-[11px] text-stone-400 py-1.5 sm:py-2 flex items-center gap-1.5 overflow-hidden whitespace-nowrap border-b border-stone-100 mb-3 sm:mb-4">
          <Link to="/" className="hover:text-stone-800 transition-colors">
            Home
          </Link>
          {categoryName && (
            <>
              <span>/</span>
              <Link
                to={`/shop?category=${encodeURIComponent(categoryId || categoryName.toLowerCase())}`}
                className="hover:text-stone-800 transition-colors"
              >
                {categoryName}
              </Link>
            </>
          )}
          <span>/</span>
          <span className="text-stone-700 font-semibold truncate max-w-[200px] sm:max-w-md">
            {product.basicInfo?.title}
          </span>
        </nav>

        {/* ─── Main Product Section: 2-Column Gallery Grid & Purchase Sidebar ─── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-14 items-start">
          {/* ══════════════════════════════════════════════════════════
              LEFT: Product Studio Image Gallery
              - Mobile (<sm): Interactive horizontal swipe carousel with indicators
              - Desktop (sm+): 2-Column Product Studio Image Grid
          ═══════════════════════════════════════════════════════════ */}

            <ProductGallery
              galleryImages={galleryImages}
              vtoData={vtoData}
              skinTone={skinTone}
              onSkinToneChange={setSkinTone}
              product={product}
              selectedColor={selectedColor}
              openLightboxAtIndex={openLightboxAtIndex}
            />

          <div className="lg:col-span-5 space-y-4 sm:space-y-5">
            {/* Title, SKU & Social Proof */}
            <div className="space-y-2">
              <h1 className="text-xl sm:text-[23px] text-stone-900 font-semibold leading-snug tracking-tight font-poppins">
                {product.basicInfo?.title || ''}
              </h1>

              {/* SKU Reference */}
              {displayedSku && (
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#faf7f2] border border-[#efe8dd] text-[11px] sm:text-xs text-stone-500 font-medium tracking-wide">
                    <span>Product Code:</span>
                    <span className="font-semibold text-stone-800 tracking-wider font-mono">{displayedSku}</span>
                  </span>
                </div>
              )}

              {/* ─── Social Proof & Urgency (Reviews & Sold Counter) ─── */}
              {(() => {
                const spConfig = storeSettings?.socialProof || {};
                const showReviews = spConfig.showReviews !== false;
                const showSold = spConfig.showSoldCounter !== false;
                if (!showReviews && !showSold) return null;

                const soldHours = spConfig.soldTimeHours || 3;
                const soldCount = Number(product?.demoMetrics?.soldCount ?? spConfig.defaultSoldCount ?? 24);
                const displayReviewCount = reviewStats.total > 0 ? reviewStats.total : Number(product?.demoMetrics?.reviewCount ?? spConfig.defaultReviewCount ?? 13);

                if (soldCount <= 0 && displayReviewCount <= 0) return null;

                return (
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 select-none">
                    {/* Reviews Star Rating Badge */}
                    {showReviews && displayReviewCount > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          const el = document.getElementById('customer-reviews');
                          if (el) el.scrollIntoView({ behavior: 'smooth' });
                        }}
                        className="flex items-center gap-1.5 hover:opacity-80 transition-opacity text-left cursor-pointer"
                      >
                        <div className="flex items-center text-amber-400 text-xs sm:text-sm tracking-normal leading-none" aria-label="star rating">
                          ★★★★★
                        </div>
                        <span className="text-xs sm:text-[13px] text-stone-600 font-medium">
                          <strong className="font-semibold text-stone-900">{displayReviewCount}</strong> reviews
                        </span>
                      </button>
                    )}

                    {/* Hourly Sold Counter Badge */}
                    {showSold && soldCount > 0 && (
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm leading-none" role="img" aria-label="fire">🔥</span>
                        <span className="text-xs sm:text-[13px] font-medium text-stone-700">
                          <strong className="font-semibold text-stone-900">{soldCount}</strong> sold in last {soldHours} hours
                        </span>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>

            {/* Price Row with Wishlist, Share & Similar */}
            <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-stone-200/80">
              <div className="flex flex-col gap-0.5 min-w-0">
                <div className="flex items-baseline flex-wrap gap-1.5 sm:gap-2.5">
                  <span className="text-2xl sm:text-[28px] font-bold text-stone-900 tracking-tight font-sans tabular-nums">
                    {formatPrice(currentPrice)}
                  </span>
                  {Number(mrpPrice) > Number(currentPrice) && (
                    <span className="text-sm sm:text-base text-stone-400 line-through tabular-nums">
                      {formatPrice(mrpPrice)}
                    </span>
                  )}
                </div>
                <span className="text-[11px] text-stone-500 font-normal whitespace-nowrap">
                  (MRP Incl. of all taxes)
                </span>
              </div>

              {/* Action Buttons: Wishlist & Share */}
              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <div className="relative group">
                  <button
                    type="button"
                    onClick={handleToggleWishlist}
                    className="p-1 sm:p-1.5 rounded-full hover:bg-rose-50/80 text-stone-400 hover:text-[#e11d48] transition-all cursor-pointer flex items-center justify-center active:scale-90"
                    aria-label={isItemWishlisted ? "Remove from wishlist" : "Add to wishlist"}
                  >
                    {isItemWishlisted ? (
                      <HiHeart className="w-5 h-5 sm:w-6 sm:h-6 text-[#e11d48] fill-current drop-shadow-xs transition-transform duration-200 scale-105" />
                    ) : (
                      <HiOutlineHeart className="w-5 h-5 sm:w-6 sm:h-6 transition-transform duration-200 hover:scale-110" />
                    )}
                  </button>
                  {/* Tooltip */}
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden md:group-hover:flex flex-col items-center pointer-events-none z-30">
                    <div className="bg-black text-white text-[11px] font-medium px-2.5 py-1 rounded shadow-lg whitespace-nowrap">
                      {isItemWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                    </div>
                    <div className="w-0 h-0 border-x-4 border-x-transparent border-t-4 border-t-black" />
                  </div>
                </div>

                <div className="relative group">
                  <button
                    type="button"
                    onClick={handleShare}
                    className="p-1 sm:p-1.5 rounded-full hover:bg-stone-100 text-stone-500 hover:text-stone-900 transition-colors cursor-pointer flex items-center justify-center active:scale-90"
                    aria-label="Share piece"
                  >
                    <HiOutlineShare className="w-5 h-5" />
                  </button>
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden md:group-hover:flex flex-col items-center pointer-events-none z-30">
                    <div className="bg-black text-white text-[11px] font-medium px-2.5 py-1 rounded shadow-lg whitespace-nowrap">
                      Share piece
                    </div>
                    <div className="w-0 h-0 border-x-4 border-x-transparent border-t-4 border-t-black" />
                  </div>
                </div>

                {/* View Similar Products Button */}
                <SimilarProductsButton product={product} variant="pill" stopPropagation={false} />
              </div>
            </div>

            {/* People Viewing Banner (Live Socket Real Viewer Count) */}
            {liveViewersCount > 0 && (
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-rose-50/70 border border-rose-100/90 text-xs text-stone-600 select-none">
                <span className="relative flex h-2 w-2 shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500" />
                </span>
                <span className="text-[11.5px] font-medium text-stone-700 flex items-center gap-1">
                  <strong
                    className={`font-semibold text-stone-900 transition-all duration-300 inline-block tabular-nums ${
                      liveViewersUpdated ? 'scale-110' : ''
                    }`}
                    style={liveViewersUpdated ? { color: 'var(--btn-primary-bg, #8b6f4e)' } : undefined}
                  >
                    {liveViewersCount} {liveViewersCount === 1 ? 'person is' : 'people are'}
                  </strong>{' '}
                  viewing this right now
                </span>
              </div>
            )}


            <ProductOffersSection coupons={coupons} />

            {/* ══════════════════════════════════════════════════════════
                VARIANT SELECTORS (Gold Jewelry Only; Silver has no diamond/metal variants)
            ═══════════════════════════════════════════════════════════ */}
            <div className="space-y-4 pt-0.5">
              {isGold && (
                <>
                  {/* 1. Diamond Type / Gemstone Type Selector */}
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-bold text-stone-600 uppercase tracking-wider">
                      {isColorStone ? 'Gemstone Type:' : 'Diamond Type:'}{' '}
                      <span className="font-semibold text-stone-900 normal-case tracking-normal">
                        {diamondType || (isColorStone ? 'Lab Grown Gemstone' : 'Lab Grown Diamond')}
                      </span>
                    </label>
                    <div className="flex items-center gap-2">
                      <span
                        style={{
                          backgroundColor: 'var(--btn-primary-bg, #1f3a2b)',
                          color: 'var(--btn-primary-text, #ffffff)',
                        }}
                        className="inline-flex items-center px-3.5 py-1.5 rounded-lg text-[11px] font-bold tracking-wider uppercase shadow-2xs select-none"
                      >
                        {diamondType || (isColorStone ? 'Lab Grown Gemstone' : 'Lab Grown Diamond')}
                      </span>
                    </div>
                  </div>

                  {/* 2. Diamond Quality / Side Diamond Quality Selector */}
                  {(() => {
                    const activeQualityList = !isColorStone ? qualities : sideDiamondQualities;
                    if (activeQualityList.length === 0) return null;
                    return (
                      <div className="space-y-2">
                        <label className="block text-[11px] font-bold text-stone-600 uppercase tracking-wider">
                          {isColorStone ? 'Side Diamond Quality:' : 'Diamond Quality:'}{' '}
                          <span className="font-semibold text-stone-900 normal-case tracking-normal">
                            {selectedQuality.replace(' · ', ' ')}
                          </span>
                        </label>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          {activeQualityList.map((q) => {
                            const isSel = selectedQuality === q;
                            const label = q.replace(' · ', ' ');
                            return (
                              <button
                                key={q}
                                type="button"
                                onClick={() => setSelectedQuality(q)}
                                style={
                                  isSel
                                    ? {
                                        backgroundColor: 'var(--btn-primary-bg, #1f3a2b)',
                                        color: 'var(--btn-primary-text, #ffffff)',
                                        borderColor: 'var(--btn-primary-bg, #1f3a2b)',
                                      }
                                    : undefined
                                }
                                className={`py-2 px-1.5 text-center rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                                  isSel
                                    ? 'shadow-xs'
                                    : 'bg-white border-stone-200 text-stone-700 hover:border-stone-400 hover:bg-stone-50/70'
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

                  {/* 3. Metal Selector: Unified Purity + Color Swatches */}
                  {metalSwatches.length > 0 && (
                    <div className="space-y-2">
                      <label className="block text-[11px] font-bold text-stone-600 uppercase tracking-wider">
                        Metal:{' '}
                        <span className="font-semibold text-stone-900 normal-case tracking-normal">
                          {metalDisplayName}
                        </span>
                      </label>

                      <div className="flex items-center gap-2.5 sm:gap-3 flex-wrap pb-1">
                        {purityGroups.map((group, groupIdx) => (
                          <div
                            key={group.key}
                            className={`flex items-center gap-2 shrink-0 ${
                              groupIdx > 0 ? 'pl-2.5 border-l border-stone-200/80' : ''
                            }`}
                          >
                            {group.swatches.map((swatch) => {
                              const isSel = isSwatchSelected(swatch);
                              const metallic = getMetallicColorStyle(swatch.color, swatch.colorCode, swatch.colorCodeEnd);

                              return (
                                <button
                                  key={swatch.id}
                                  type="button"
                                  onClick={() => handleSelectMetalSwatch(swatch)}
                                  className={`relative w-9 h-9 rounded-full transition-all duration-200 flex items-center justify-center cursor-pointer select-none ${
                                    isSel
                                      ? 'scale-105 z-10'
                                      : 'hover:scale-105 opacity-90 hover:opacity-100'
                                  }`}
                                  style={{
                                    background: metallic.background,
                                    boxShadow: isSel
                                      ? '0 0 0 2px #ffffff, 0 0 0 4px var(--btn-primary-bg, #1c1917), 0 4px 10px rgba(0, 0, 0, 0.16)'
                                      : metallic.boxShadow,
                                    border: isSel ? '1px solid rgba(0, 0, 0, 0.18)' : (metallic.border || '1px solid rgba(0, 0, 0, 0.08)'),
                                  }}
                                  title={`${swatch.label} ${swatch.color}`}
                                  aria-label={`${swatch.label} ${swatch.color}`}
                                >
                                  <span
                                    className={`text-[10px] font-bold select-none ${
                                      isSel ? 'text-stone-950' : 'text-stone-800'
                                    }`}
                                    style={{ textShadow: '0 1px 1px rgba(255, 255, 255, 0.7)' }}
                                  >
                                    {swatch.label}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}

              {/* Standalone Color Selector (For products with distinct color variants / swatches) */}
              {(!isGold || metalSwatches.length === 0) && colors.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-1 text-xs sm:text-[13px] text-stone-700">
                    <span>Color:</span>
                    <span className="font-bold text-stone-900 capitalize">{selectedColor || colors[0]?.name}</span>
                  </div>

                  <div className="flex items-center gap-3.5 sm:gap-4 flex-wrap">
                    {colors.map((c) => {
                      const isSel = selectedColor?.toLowerCase() === c.name?.toLowerCase();

                      return (
                        <button
                          key={c.name}
                          type="button"
                          onClick={() => {
                            setSelectedColor(c.name);
                          }}
                          className="flex flex-col items-center gap-1.5 cursor-pointer group focus:outline-none"
                          title={c.name}
                          aria-label={`Select color ${c.name}`}
                        >
                          {/* Circular Swatch with active ring */}
                          <div
                            style={
                              isSel
                                ? { boxShadow: '0 0 0 2px #ffffff, 0 0 0 4px var(--btn-primary-bg, #1c1917)' }
                                : undefined
                            }
                            className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full transition-all flex items-center justify-center p-0.5 relative ${
                              isSel
                                ? 'scale-105 shadow-md'
                                : 'ring-1 ring-stone-200/90 hover:ring-stone-400 group-hover:scale-105 opacity-90 hover:opacity-100'
                            }`}
                          >
                            <div className="w-full h-full rounded-full overflow-hidden flex items-center justify-center border border-stone-200 bg-white">
                              {c.variantIcon ? (
                                <img
                                  src={c.variantIcon}
                                  alt={c.name}
                                  className="w-full h-full object-cover rounded-full"
                                  onError={(e) => {
                                    e.currentTarget.style.display = 'none';
                                  }}
                                />
                              ) : (
                                <div
                                  className="w-full h-full rounded-full relative overflow-hidden"
                                  style={{
                                    background: getMetallicColorStyle(c.name, c.colorCode, c.colorCodeEnd).background,
                                    boxShadow: getMetallicColorStyle(c.name, c.colorCode, c.colorCodeEnd).boxShadow,
                                  }}
                                >
                                  <span
                                    className="absolute inset-0 rounded-full pointer-events-none"
                                    style={{
                                      background:
                                        'radial-gradient(circle at 32% 24%, rgba(255,255,255,0.7) 0%, rgba(255,255,255,0.2) 28%, rgba(255,255,255,0) 55%)',
                                    }}
                                    aria-hidden="true"
                                  />
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Color label underneath swatch */}
                          <span
                            className={`text-[11px] sm:text-xs font-semibold capitalize tracking-tight transition-colors ${
                              isSel ? 'text-stone-900 font-bold' : 'text-stone-600 group-hover:text-stone-900'
                            }`}
                          >
                            {c.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 3. Size Selection (If Applicable) */}
              {sortedSizes.length > 0 && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label htmlFor="product-size" className="block text-[11px] font-bold text-stone-700 uppercase tracking-wider">
                      {sizeLabel}
                    </label>
                    {hasCategorySizeChart && (
                      <button
                        type="button"
                        onClick={() => setShowSizeModal(true)}
                        style={{ color: 'var(--btn-primary-bg, #8f6d43)' }}
                        className="text-[11px] font-bold hover:opacity-80 uppercase tracking-wider underline underline-offset-2 cursor-pointer transition-opacity"
                      >
                        SIZE CHART
                      </button>
                    )}
                  </div>
                  <Dropdown
                    id="product-size"
                    direction="down"
                    value={selectedSize}
                    onChange={(val) => setSelectedSize(val)}
                    options={sortedSizes.map((size) => ({
                      value: String(size._id || size.id || size.name || size),
                      label: size.name || String(size),
                    }))}
                    placeholder="Choose a size"
                    buttonClassName="w-full h-11 px-3.5 rounded-lg border border-stone-200 bg-white text-xs font-semibold text-stone-800 hover:border-stone-300 input-theme-focus flex items-center justify-between cursor-pointer"
                    menuClassName="z-[50]"
                  />
                </div>
              )}

              {/* If no size options configured on product but category has a size chart, provide the SIZE CHART link */}
              {sizes.length === 0 && hasCategorySizeChart && (
                <div className="flex items-center justify-end pt-1">
                  <button
                    type="button"
                    onClick={() => setShowSizeModal(true)}
                    style={{ color: 'var(--btn-primary-bg, #8f6d43)' }}
                    className="text-[11px] font-bold hover:opacity-80 uppercase tracking-wider underline underline-offset-2 cursor-pointer transition-opacity"
                  >
                    SIZE CHART
                  </button>
                </div>
              )}

              {/* 4. Center Stone Carat Weight Dropdown */}
              {isCenterDriven && carats.length > 0 && (
                <div className="space-y-1.5">
                  <label htmlFor="carat-select" className="block text-[11px] font-bold text-stone-700 uppercase tracking-wider">
                    {isColorStone ? 'Total Center Gemstone Weight' : 'Total Center Diamond Weight'}
                  </label>
                  <Dropdown
                    id="carat-select"
                    direction="down"
                    value={selectedCarat}
                    onChange={(val) => setSelectedCarat(Number(val))}
                    options={carats.map((ct) => ({ value: ct, label: `${ct} CT` }))}
                    placeholder="Select Carat"
                    buttonClassName="w-full h-11 px-3.5 rounded-lg border border-stone-200 bg-white text-xs font-semibold text-stone-800 hover:border-stone-300 input-theme-focus flex items-center justify-between cursor-pointer"
                    menuClassName="z-[50]"
                  />
                </div>
              )}
            </div>

            {/* ─── ADD TO CART Button Row ─── */}
            <div className="pt-1 space-y-2.5">
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={addingToCart}
                style={{
                  backgroundColor: 'var(--btn-primary-bg, #141414)',
                  color: 'var(--btn-primary-text, #ffffff)',
                }}
                className="w-full h-12 hover:opacity-95 active:scale-[0.99] font-bold text-xs uppercase tracking-[0.14em] rounded-xl shadow-sm hover:shadow transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {addingToCart ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>ADDING TO BAG...</span>
                  </>
                ) : (
                  <>
                    <HiOutlineShoppingBag className="w-4 h-4 shrink-0" />
                    <span>ADD TO CART</span>
                  </>
                )}
              </button>

              {/* Delivery Estimate Bar */}
              <div className="rounded-lg bg-[#faf7f2] border border-[#efe8dd] px-3.5 py-2 flex items-center justify-center gap-2 text-xs text-stone-600">
                <HiOutlineTruck className="w-4 h-4 text-stone-500 shrink-0" />
                <span>
                  Order Now for estimated delivery by <strong className="text-stone-900 font-semibold">{deliveryDateString}</strong>
                </span>
              </div>
            </div>

            {/* ══════════════════════════════════════════════════════════
                THE BRAND DIFFERENCE
            ═══════════════════════════════════════════════════════════ */}
            <div className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6 mb-6 shadow-2xs">
              <h3 className="text-xs font-bold uppercase tracking-wider text-stone-900 pb-3.5 border-b border-stone-200 font-sans">
                THE {brandName.toUpperCase()} DIFFERENCE
              </h3>


              <ProductTrustBadges
                isGold={isGold}
                certificateUrl={certificateUrl}
                onOpenCertificate={openCertificateModal}
              />
            </div>


            {/* ══════════════════════════════════════════════════════════
                ACCORDIONS: PRODUCT DESCRIPTION, SPECIFICATION, PRICE BREAK UP & ORIGIN
            ═══════════════════════════════════════════════════════════ */}
            <ProductAccordions
              product={product}
              productSpecs={productSpecs}
              isGold={isGold}
              breakdown={breakdown}
            />
          </div>
        </div>

        {/* ─── CUSTOMER REVIEWS & RATINGS SECTION ─── */}
        <ProductReviewsSection
          reviewsLoading={reviewsLoading}
          sortedReviews={sortedReviews}
        />

        {/* ─── MOST LIKED PIECES ─── */}
        <ProductSimilarPieces mostLikedProducts={mostLikedProducts} />
      </div>

      {/* ─── Luxury High-Resolution Image Viewer Lightbox Modal ─── */}
      <ProductImageLightboxModal
        isOpen={lightboxIndex !== null}
        lightboxIndex={lightboxIndex}
        setLightboxIndex={setLightboxIndex}
        onClose={closeLightbox}
        galleryImages={lightboxGalleryImages}
        vtoData={lightboxVtoData}
        skinTone={skinTone}
        onSkinToneChange={setSkinTone}
        selectedColor={activeLightboxColor}
        setSelectedColor={setLightboxColor}
        modalColorsToRender={modalColorsToRender}
      />

      {/* ─── Category Size Chart Download Modal ─── */}
      <ProductSizeGuideModal
        isOpen={showSizeModal}
        onClose={() => setShowSizeModal(false)}
        sizeChart={sizeChart}
        categoryName={categoryName}
      />

      {/* ─── Luxury Authenticity & Grading Certificate Viewer Modal ─── */}
      <ProductCertificateModal
        isOpen={showCertificateModal}
        onClose={closeCertificateModal}
        certificateUrl={certificateUrl}
        product={product}
      />

      {/* ─── Mobile Sticky Bottom Action Bar ─── */}
      <ProductMobileBottomBar
        currentPrice={currentPrice}
        formatPrice={formatPrice}
        handleAddToCart={handleAddToCart}
        addingToCart={addingToCart}
        handleToggleWishlist={handleToggleWishlist}
        isItemWishlisted={isItemWishlisted}
      />

      {/* ─── Write a Review Modal ─── */}
      <ProductWriteReviewModal
        isOpen={showReviewModal}
        onClose={() => setShowReviewModal(false)}
        newReview={newReview}
        setNewReview={setNewReview}
        onSubmit={handleReviewSubmit}
        submittingReview={submittingReview}
      />

    </div>
  );
}
