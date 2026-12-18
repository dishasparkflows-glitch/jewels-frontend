import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  HiOutlineHeart,
  HiOutlineShoppingBag,
  HiOutlineTrash,
  HiOutlineX
} from 'react-icons/hi';
import Header from '../components/Header';
import Footer from '../components/Footer';
import SEO from '../../../shared/components/SEO';
import ProductCardMedia from '../components/ProductCardMedia';
import { useAuth } from '../contexts/AuthContext';
import { useCurrency } from '../contexts/CurrencyContext';
import { cartAPI, wishlistAPI } from '../../../shared/api/services';
import {
  formatInr,
  getProductDetailPath,
  getProductPrice,
  getProductTitle
} from '../../../shared/utils/media';
import {
  fetchWishlistSWR,
  readCachedWishlist,
  writeCartCache,
  writeWishlistCache
} from '../../../shared/utils/storefrontCache';

function getItemId(item) {
  return String(item?.refId || item?._id || item?.id || '');
}

function normalizeCardItem(item) {
  const id = getItemId(item);
  const metalColors = Array.isArray(item?.metalColors) ? item.metalColors : [];
  const collectedImages = [];
  const pushImg = (val) => {
    const url = typeof val === 'string' ? val.trim() : val?.url?.trim?.() || '';
    if (url && !collectedImages.includes(url)) collectedImages.push(url);
  };

  pushImg(item?.image);
  if (collectedImages.length === 0 && metalColors[0]?.firstPhoto) {
    pushImg(metalColors[0].firstPhoto);
  }

  const defaultColor =
    metalColors.find((c) => /yellow/i.test(c?.name || '')) ||
    metalColors[0] ||
    null;

  return {
    ...item,
    _id: id,
    refId: id,
    itemType: 'product',
    images: collectedImages,
    defaultColor,
    metalColors
  };
}

export default function Wishlist({ storeSettings }) {
  const { isAuthenticated } = useAuth();
  useCurrency();
  const location = useLocation();
  const [items, setItems] = useState(() =>
    isAuthenticated ? readCachedWishlist() : []
  );
  const [loading, setLoading] = useState(
    () => isAuthenticated && readCachedWishlist().length === 0
  );
  const [busyId, setBusyId] = useState('');
  const [clearing, setClearing] = useState(false);

  const loadWishlist = useCallback(async () => {
    if (!isAuthenticated) {
      setItems([]);
      setLoading(false);
      return;
    }
    const cached = readCachedWishlist();
    if (cached.length > 0) {
      setItems(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }
    try {
      const normalized = await fetchWishlistSWR();
      setItems(normalized);
      window.dispatchEvent(
        new CustomEvent('wishlist:updated', {
          detail: { wishlistCount: normalized.length, source: 'wishlist-page' }
        })
      );
    } catch {
      if (cached.length === 0) {
        toast.error('Could not load wishlist');
        setItems([]);
      }
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    loadWishlist();
  }, [loadWishlist]);

  const handleRemove = async (e, item) => {
    e.preventDefault();
    e.stopPropagation();
    const refId = getItemId(item);
    if (!refId || !isAuthenticated) return;

    const prevItems = items;
    const nextItems = prevItems.filter((it) => getItemId(it) !== refId);
    setItems(nextItems);
    writeWishlistCache(nextItems);

    try {
      const res = await wishlistAPI.remove(refId);
      const serverItems = res?.data?.data?.items;
      const resolvedItems = Array.isArray(serverItems)
        ? serverItems
        : nextItems;
      const wlCount = res?.data?.data?.wishlistCount ?? resolvedItems.length;
      setItems(resolvedItems);
      writeWishlistCache(resolvedItems);
      window.dispatchEvent(
        new CustomEvent('wishlist:updated', {
          detail: { wishlistCount: wlCount, source: 'wishlist-page' }
        })
      );
      window.dispatchEvent(
        new CustomEvent('wishlist:item-toggled', {
          detail: { refId, wishlisted: false }
        })
      );
    } catch {
      setItems(prevItems);
      writeWishlistCache(prevItems);
      toast.error('Could not remove item from wishlist');
    }
  };

  const handleClearAll = async () => {
    if (!isAuthenticated || items.length === 0 || clearing) return;
    const prevItems = items;
    setClearing(true);
    setItems([]);
    writeWishlistCache([]);

    try {
      await wishlistAPI.clear();
      writeWishlistCache([]);
      window.dispatchEvent(
        new CustomEvent('wishlist:updated', {
          detail: { wishlistCount: 0, source: 'wishlist-page' }
        })
      );
      prevItems.forEach((it) => {
        const refId = getItemId(it);
        if (refId) {
          window.dispatchEvent(
            new CustomEvent('wishlist:item-toggled', {
              detail: { refId, wishlisted: false }
            })
          );
        }
      });
      toast.success('Wishlist cleared');
    } catch {
      setItems(prevItems);
      writeWishlistCache(prevItems);
      toast.error('Could not clear wishlist');
    } finally {
      setClearing(false);
    }
  };

  const handleAddToBag = async (e, cardItem) => {
    e.preventDefault();
    e.stopPropagation();
    const refId = getItemId(cardItem);
    if (!isAuthenticated || !refId || busyId === refId) return;

    const unitPrice = Number(
      cardItem?.pricing?.salePrice ||
        cardItem?.pricing?.minPrice ||
        getProductPrice(cardItem) ||
        0
    );
    const isSilver = cardItem?.productType === 'silver';
    const isDiamond = cardItem?.productType === 'diamond';
    const primaryMetal = cardItem?.metalColors?.[0];
    const selectedMetal =
      primaryMetal?.name || (isSilver ? 'Silver' : !isDiamond ? 'Gold' : '');
    const selectedAttributes = {};
    if (cardItem.diamondType)
      selectedAttributes.diamondType = cardItem.diamondType;
    if (cardItem.shape) selectedAttributes.diamondShape = cardItem.shape;
    if (cardItem.color) selectedAttributes.diamondColor = cardItem.color;
    if (cardItem.clarity) selectedAttributes.diamondClarity = cardItem.clarity;
    if (cardItem.carat) selectedAttributes.caratWeight = cardItem.carat;
    if (primaryMetal?._id) {
      selectedAttributes.metalColor = primaryMetal._id;
    }

    setBusyId(refId);
    try {
      const res = await cartAPI.add({
        refId,
        itemType: 'product',
        quantity: 1,
        price: unitPrice,
        totalItemPrice: unitPrice,
        ...(selectedMetal ? { selectedMetal } : {}),
        ...(Object.keys(selectedAttributes).length > 0
          ? { selectedAttributes }
          : {})
      });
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

      toast.success('Added to bag');
    } catch {
      toast.error('Could not add item to bag');
    } finally {
      setBusyId('');
    }
  };

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return (
    <div className="frontend-b flex min-h-screen flex-col">
      <SEO storeSettings={storeSettings} title="My Wishlist" noindex />
      <Header storeSettings={storeSettings} />

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 sm:px-6 lg:px-10 py-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#eceaf6] pb-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#2c2c54]">
              Saved Pieces
            </p>
            <h1 className="fb-brand-font text-2xl font-medium text-[#2c2c54]">
              My Wishlist{' '}
              <span className="text-lg text-[#7c749d]">({items.length})</span>
            </h1>
          </div>

          {items.length > 0 && (
            <button
              type="button"
              onClick={handleClearAll}
              disabled={clearing}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#f2cfd6] bg-white px-4 py-1.5 text-xs font-medium text-[#b91c1c] hover:bg-[#fff1f2] transition cursor-pointer disabled:opacity-50"
            >
              <HiOutlineTrash className="h-3.5 w-3.5" />
              Clear All
            </button>
          )}
        </div>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-5">
            {Array.from({ length: 10 }).map((_, idx) => (
              <div
                key={idx}
                className="h-64 sm:h-72 animate-pulse rounded-2xl bg-[#f2f0fa]/50"
              />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-[#eceaf6] bg-[#faf9ff] px-6 py-20 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#f2f0fa] text-[#2c2c54]">
              <HiOutlineHeart className="h-8 w-8" />
            </div>
            <h2 className="text-lg sm:text-xl font-semibold tracking-tight text-[#2c2c54]">
              Your wishlist is empty
            </h2>
            <p className="mx-auto mt-2 max-w-md text-xs sm:text-sm leading-relaxed text-[#5a527a]">
              Save your favourite rings, necklaces, earrings, and diamonds here
              so you can easily revisit them later.
            </p>
            <Link
              to="/shop"
              className="mt-6 inline-flex items-center justify-center rounded-full bg-[#2c2c54] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#2c2c54] transition"
            >
              Discover Jewellery
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-5">
            {items.map((rawItem) => {
              const cardItem = normalizeCardItem(rawItem);
              const refId = getItemId(cardItem);
              const title = getProductTitle(cardItem);
              const salePrice = Number(
                cardItem?.pricing?.salePrice ||
                  cardItem?.pricing?.minPrice ||
                  getProductPrice(cardItem) ||
                  0
              );
              const mrp = Number(cardItem?.pricing?.mrp || 0);
              const detailPath = getProductDetailPath(cardItem);

              return (
                <div
                  key={refId}
                  className="fb-shine-card group flex flex-col overflow-hidden rounded-2xl border border-[#eceaf6] bg-white hover:border-[#2c2c54]/40 hover:-translate-y-1 hover:shadow-lg transition-all duration-300"
                >
                  <Link
                    to={detailPath}
                    state={{ previewProduct: cardItem }}
                    className="relative block aspect-square bg-white overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={(e) => handleRemove(e, cardItem)}
                      aria-label="Remove from wishlist"
                      title="Remove from wishlist"
                      className="absolute top-2.5 right-2.5 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-[#2c2c54] shadow-sm border border-[#eceaf6] hover:bg-[#fff1f2] hover:text-[#e11d48] transition cursor-pointer"
                    >
                      <HiOutlineX className="h-4 w-4" />
                    </button>
                    <ProductCardMedia item={cardItem} title={title} />
                  </Link>

                  <div className="flex flex-1 flex-col justify-between p-3.5">
                    <div>
                      <Link
                        to={detailPath}
                        state={{ previewProduct: cardItem }}
                        className="block truncate text-xs sm:text-sm font-medium text-[#2c2c54] hover:text-[#2c2c54] transition"
                      >
                        {title}
                      </Link>
                      {salePrice > 0 && (
                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span className="text-xs font-semibold text-[#2c2c54]">
                            {formatInr(salePrice)}
                          </span>
                          {mrp > salePrice && (
                            <span className="text-[11px] text-[#9b95b5] line-through">
                              {formatInr(mrp)}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={(e) => handleAddToBag(e, cardItem)}
                      disabled={busyId === refId}
                      className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#2c2c54] px-3 py-2 text-xs font-semibold text-white hover:bg-[#2c2c54] transition cursor-pointer disabled:opacity-60"
                    >
                      <HiOutlineShoppingBag className="h-3.5 w-3.5" />
                      {busyId === refId ? 'Adding...' : 'Add to Bag'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <Footer storeSettings={storeSettings} />
    </div>
  );
}
