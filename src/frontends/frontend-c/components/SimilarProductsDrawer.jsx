import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import PropTypes from 'prop-types';
import {
  HiChevronLeft,
  HiChevronRight,
  HiOutlineSparkles,
  HiOutlineX,
} from 'react-icons/hi';
import { productsAPI } from '../../../shared/api/services';
import {
  formatInr,
  getProductDetailPath,
  getProductPrimaryImage,
  getProductPrice,
  getProductTitle,
} from '../../../shared/utils/media';
import ProductCardMedia from './ProductCardMedia';
import WishlistHeartButton from './WishlistHeartButton';
import { useCurrency } from '../contexts/CurrencyContext';

const similarCache = new Map();
const inFlightRequests = new Map();

async function prefetchSimilarProducts(targetId) {
  if (!targetId) return [];
  if (similarCache.has(targetId)) {
    return similarCache.get(targetId);
  }
  if (inFlightRequests.has(targetId)) {
    return inFlightRequests.get(targetId);
  }

  const promise = (async () => {
    try {
      const res = await productsAPI.getSimilar(targetId);
      const data = res?.data?.data || res?.data || {};
      const items = Array.isArray(data.items)
        ? data.items
        : Array.isArray(data)
        ? data
        : [];
      similarCache.set(targetId, items);

      if (typeof window !== 'undefined') {
        items.slice(0, 8).forEach((item) => {
          const imgUrl = getProductPrimaryImage(item);
          if (imgUrl) {
            const img = new Image();
            img.src = imgUrl;
          }
        });
      }

      return items;
    } catch (err) {
      console.error('Failed to load similar products:', err);
      return [];
    } finally {
      inFlightRequests.delete(targetId);
    }
  })();

  inFlightRequests.set(targetId, promise);
  return promise;
}

export default function SimilarProductsDrawer({
  open,
  onClose,
  productId,
  currentProduct,
}) {
  useCurrency();
  const targetId = productId || currentProduct?._id || currentProduct?.id;
  const [products, setProducts] = useState(() =>
    targetId && similarCache.has(targetId) ? similarCache.get(targetId) : []
  );
  const [loading, setLoading] = useState(false);
  const [isRendered, setIsRendered] = useState(open);
  const [isVisible, setIsVisible] = useState(false);
  const scrollContainerRef = useRef(null);
  const closeTimerRef = useRef(null);

  useEffect(() => {
    if (open) {
      clearTimeout(closeTimerRef.current);
      setIsRendered(true);
      let raf2 = 0;
      const raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => {
          setIsVisible(true);
        });
      });
      return () => {
        cancelAnimationFrame(raf1);
        cancelAnimationFrame(raf2);
      };
    }

    setIsVisible(false);
    closeTimerRef.current = setTimeout(() => {
      setIsRendered(false);
    }, 280);
    return () => clearTimeout(closeTimerRef.current);
  }, [open]);

  useEffect(() => {
    if (!isRendered) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isRendered, onClose]);

  useEffect(() => {
    if (!open || !targetId) return undefined;

    if (similarCache.has(targetId)) {
      setProducts(similarCache.get(targetId));
      setLoading(false);
      return undefined;
    }

    let active = true;
    setLoading(true);
    prefetchSimilarProducts(targetId).then((items) => {
      if (!active) return;
      setProducts(items);
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [targetId, open]);

  // Convert vertical mouse wheel scrolling into horizontal left/right strip movement
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!isRendered || !el) return undefined;

    const handleWheel = (e) => {
      if (el.scrollWidth <= el.clientWidth) return;
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX) || e.deltaY === 0) return;

      e.preventDefault();
      const multiplier = e.deltaMode === 1 ? 28 : e.deltaMode === 2 ? el.clientWidth : 1;
      el.scrollLeft += e.deltaY * multiplier;
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [isRendered, products.length]);

  const handleScroll = (direction) => {
    if (!scrollContainerRef.current) return;
    const scrollAmount = Math.min(scrollContainerRef.current.clientWidth * 0.75, 480);
    scrollContainerRef.current.scrollBy({
      left: direction === 'left' ? -scrollAmount : scrollAmount,
      behavior: 'smooth',
    });
  };

  if (!isRendered) return null;

  const content = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="View Similar Products"
      className="fixed inset-0 z-[9999] flex flex-col justify-end"
    >
      <div
        onClick={onClose}
        className={`fixed inset-0 bg-[#161033]/55 backdrop-blur-xs transition-opacity duration-300 ease-out ${
          isVisible ? 'opacity-100' : 'opacity-0'
        }`}
      />

      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative z-10 w-full max-h-[86vh] bg-white rounded-t-3xl shadow-2xl flex flex-col overflow-hidden border-t border-[#eceaf6] transition-transform duration-300 ease-out ${
          isVisible ? 'translate-y-0' : 'translate-y-full'
        }`}
      >
        <div className="pt-2.5 pb-1 sm:hidden flex justify-center">
          <div className="w-12 h-1.5 bg-[#dad5ef] rounded-full" />
        </div>

        <header className="relative px-10 sm:px-14 py-3 sm:py-3.5 flex items-center justify-center border-b border-[#f0edf9] select-none">
          <div className="flex items-center justify-center gap-2 flex-wrap text-center">
            <h2 className="fb-brand-font text-base sm:text-xl font-medium text-[#2c2c54] tracking-wide">
              View Similar Products
            </h2>
            {products.length > 0 && (
              <span className="text-[11px] sm:text-xs font-semibold text-[#2c2c54] bg-[#f4f2ff] border border-[#e3dff7] px-2.5 py-0.5 rounded-full">
                {products.length} {products.length === 1 ? 'piece' : 'pieces'}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full border border-[#eceaf6] bg-[#faf9ff] hover:bg-[#f0edfc] text-[#5a527a] hover:text-[#2c2c54] flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Close similar products"
          >
            <HiOutlineX className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </header>

        <div className="relative flex-1 px-3 py-3 sm:px-6 sm:py-4 overflow-y-auto overflow-x-hidden">
          {products.length > 3 && (
            <>
              <button
                type="button"
                onClick={() => handleScroll('left')}
                className="hidden md:flex absolute left-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/95 border border-[#e3dff7] shadow-md items-center justify-center text-[#2c2c54] hover:border-[#2c2c54] hover:scale-105 transition-all cursor-pointer"
                aria-label="Scroll similar products left"
              >
                <HiChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => handleScroll('right')}
                className="hidden md:flex absolute right-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/95 border border-[#e3dff7] shadow-md items-center justify-center text-[#2c2c54] hover:border-[#2c2c54] hover:scale-105 transition-all cursor-pointer"
                aria-label="Scroll similar products right"
              >
                <HiChevronRight className="w-5 h-5" />
              </button>
            </>
          )}

          {loading && products.length === 0 && (
            <div className="flex gap-4 overflow-x-auto no-scrollbar py-1">
              {[1, 2, 3, 4, 5].map((i) => (
                <div
                  key={i}
                  className="w-[185px] sm:w-[220px] md:w-[240px] shrink-0 bg-[#faf9ff] rounded-2xl p-3 border border-[#eceaf6] animate-pulse space-y-3"
                >
                  <div className="aspect-square bg-[#efedf9] rounded-xl" />
                  <div className="h-3.5 bg-[#efedf9] rounded w-4/5" />
                  <div className="h-3 bg-[#efedf9] rounded w-2/5" />
                </div>
              ))}
            </div>
          )}

          {products.length > 0 && (
            <div
              ref={scrollContainerRef}
              className={`flex gap-3 sm:gap-4 overflow-x-auto no-scrollbar py-1 transition-opacity duration-200 ${
                loading ? 'opacity-50 pointer-events-none' : 'opacity-100'
              }`}
            >
              {products.map((item) => {
                const itemTitle = getProductTitle(item);
                const itemPrice = getProductPrice(item);
                return (
                  <Link
                    key={item._id || item.id || item.basicInfo?.slug}
                    to={getProductDetailPath(item)}
                    state={{ previewProduct: item }}
                    onClick={() => onClose?.()}
                    className="group w-[185px] sm:w-[220px] md:w-[240px] shrink-0 rounded-2xl border border-[#eceaf6] bg-white hover:border-[#2c2c54]/45 hover:-translate-y-0.5 hover:shadow-md transition-all duration-200 overflow-hidden"
                  >
                    <div className="relative aspect-square bg-[#f8f7fd] overflow-hidden">
                      <WishlistHeartButton product={item} />
                      <ProductCardMedia item={item} title={itemTitle} />
                    </div>
                    <div className="p-3 space-y-1">
                      <h3 className="line-clamp-2 text-xs font-medium text-[#2c2c54] leading-snug min-h-[2rem] group-hover:text-[#2c2c54] transition-colors">
                        {itemTitle}
                      </h3>
                      {itemPrice !== undefined && (
                        <p className="text-xs font-semibold text-[#2c2c54]">
                          {formatInr(itemPrice)}
                        </p>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          )}

          {!loading && products.length === 0 && (
            <div className="py-12 flex flex-col items-center justify-center text-center">
              <div className="w-12 h-12 rounded-full bg-[#f4f2ff] flex items-center justify-center text-[#2c2c54] mb-3">
                <HiOutlineSparkles className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-semibold text-[#2c2c54]">
                No similar pieces found
              </h3>
              <p className="text-xs text-[#6e6592] mt-1 max-w-sm">
                Explore more creations from our fine jewellery catalog.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(content, document.body) : null;
}

SimilarProductsDrawer.propTypes = {
  open: PropTypes.bool,
  onClose: PropTypes.func,
  productId: PropTypes.string,
  currentProduct: PropTypes.object,
};
