import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { HiHeart, HiOutlineHeart } from 'react-icons/hi';
import { wishlistAPI } from '../../../shared/api/services';
import { useAuth } from '../contexts/AuthContext';
import {
  invalidateWishlistCache,
  prefetchWishlist,
  readCachedWishlist,
  writeWishlistCache,
} from '../../../shared/utils/storefrontCache';

export default function WishlistHeartButton({ product, className = '' }) {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const productId = product?._id || product?.id || '';
  const [busy, setBusy] = useState(false);
  const [wishlisted, setWishlisted] = useState(() =>
    isAuthenticated ? Boolean(product?.inWishlist) : false
  );

  useEffect(() => {
    setWishlisted(isAuthenticated ? Boolean(product?.inWishlist) : false);
  }, [isAuthenticated, product?.inWishlist, productId]);

  useEffect(() => {
    if (!productId) return undefined;
    const onItemToggled = (e) => {
      if (String(e?.detail?.refId) === String(productId)) {
        setWishlisted(Boolean(e.detail.wishlisted));
      }
    };
    window.addEventListener('wishlist:item-toggled', onItemToggled);
    return () => window.removeEventListener('wishlist:item-toggled', onItemToggled);
  }, [productId]);

  const handleToggle = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!productId || busy) return;

    if (!isAuthenticated) {
      toast('Please sign in to save items to your wishlist', { id: 'auth-required' });
      navigate('/login', { state: { from: location } });
      return;
    }

    const next = !wishlisted;
    setWishlisted(next);
    setBusy(true);
    try {
      const res = await wishlistAPI.toggle({ refId: productId, itemType: 'product' });
      const data = res?.data?.data || res?.data || {};
      const confirmed = typeof data.isWishlisted === 'boolean' ? data.isWishlisted : next;
      const wlCount = data.wishlistCount ?? data.items?.length;
      setWishlisted(confirmed);
      if (confirmed) {
        invalidateWishlistCache();
        prefetchWishlist({ force: true });
      } else {
        const nextCached = readCachedWishlist().filter(
          (item) => String(item?.refId || item?._id || item?.id || '') !== String(productId)
        );
        writeWishlistCache(nextCached);
      }
      window.dispatchEvent(
        new CustomEvent('wishlist:updated', {
          detail: typeof wlCount === 'number' ? { wishlistCount: wlCount } : undefined,
        })
      );
      window.dispatchEvent(
        new CustomEvent('wishlist:item-toggled', {
          detail: { refId: productId, wishlisted: confirmed },
        })
      );
    } catch {
      setWishlisted(!next);
      toast.error('Could not update wishlist');
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      disabled={busy}
      onClick={handleToggle}
      aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
      title={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
      className={`absolute top-2.5 right-2.5 z-20 flex h-8 w-8 items-center justify-center rounded-full border border-[#eceaf6] bg-white/95 text-[#2c2c54] shadow-xs backdrop-blur-xs hover:scale-105 hover:bg-white transition cursor-pointer disabled:opacity-60 ${className}`}
    >
      {wishlisted ? (
        <HiHeart className="h-4 w-4 text-rose-500" />
      ) : (
        <HiOutlineHeart className="h-4 w-4 text-[#5a527a] group-hover:text-[#2c2c54]" />
      )}
    </button>
  );
}
