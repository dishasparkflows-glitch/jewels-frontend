import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  HiOutlineCheck,
  HiOutlineCube,
  HiOutlineEye,
  HiOutlineHeart,
  HiOutlineHome,
  HiOutlineLocationMarker,
  HiOutlineLogout,
  HiOutlineOfficeBuilding,
  HiOutlinePencilAlt,
  HiOutlinePlus,
  HiOutlineRefresh,
  HiOutlineShoppingBag,
  HiOutlineTrash,
  HiOutlineUser,
  HiOutlineX,
} from 'react-icons/hi';
import {
  addressesAPI,
  cartAPI,
  ordersAPI,
  returnsAPI,
  usersAPI,
  wishlistAPI,
} from '../../../shared/api/services';
import PhoneInput from '../../../shared/components/PhoneInput';
import ReturnRequestModal from '../../../shared/components/ReturnRequestModal';
import { getReturnStatusMeta } from '../../../shared/utils/returnStatus';
import { useAuth } from '../contexts/AuthContext';
import { useCurrency } from '../contexts/CurrencyContext';
import {
  formatInr,
  getProductDetailPath,
  getProductPrice,
  getProductPrimaryImage,
  getProductTitle,
  resolveReturnDisplayItem,
} from '../../../shared/utils/media';
import { extractCartItemSpecs, formatInrExact } from '../../../shared/utils/cartSpecs';
import {
  fetchCartSWR,
  fetchWishlistSWR,
  readCachedWishlist,
  writeWishlistCache,
} from '../../../shared/utils/storefrontCache';
import Header from '../components/Header';
import Footer from '../components/Footer';
import SEO from '../../../shared/components/SEO';
import ProfilePaginationBar from '../../../shared/components/ProfilePaginationBar';
import ProfileOrdersSection from '../components/profile/ProfileOrdersSection';
import {
  formatOrderDateTime,
  getStatusBadgeMeta,
} from '../components/profile/orderHelpers';
import {
  OrderDetailsModal,
  WriteReviewModal,
} from '../components/profile/ProfileOrderModals';

const EMPTY_ADDRESS = {
  type: 'home',
  phone: '',
  countryCode: '+91',
  addressLine: '',
  street: '',
  city: '',
  state: '',
  pincode: '',
  country: 'India',
  isDefault: false,
};

function normalizeTab(rawTab) {
  const t = String(rawTab || 'account').toLowerCase();
  if (t === 'profile') return 'account';
  if (['account', 'orders', 'returns', 'wishlist', 'addresses'].includes(t)) return t;
  return 'account';
}

export default function Profile({ storeSettings }) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, isAuthenticated, logout, updateUserState } = useAuth();
  useCurrency();

  const activeTab = normalizeTab(searchParams.get('tab'));

  const setTab = (nextTab) => {
    const normalized = normalizeTab(nextTab);
    if (normalized === 'account') {
      setSearchParams({});
    } else {
      setSearchParams({ tab: normalized });
    }
  };

  // Profile form state
  const [profileForm, setProfileForm] = useState({
    firstName: user?.profile?.firstName || '',
    lastName: user?.profile?.lastName || '',
    phone: user?.profile?.phone || '',
    countryCode: user?.profile?.countryCode || '+91',
    location: user?.profile?.location || '',
    bio: user?.profile?.bio || '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    if (user) {
      setProfileForm({
        firstName: user?.profile?.firstName || '',
        lastName: user?.profile?.lastName || '',
        phone: user?.profile?.phone || '',
        countryCode: user?.profile?.countryCode || '+91',
        location: user?.profile?.location || '',
        bio: user?.profile?.bio || '',
      });
    }
  }, [user]);

  // Orders & filtering/pagination state
  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [orderPage, setOrderPage] = useState(1);
  const [orderLimit, setOrderLimit] = useState(5);
  const [orderPagination, setOrderPagination] = useState({
    totalDocs: 0,
    totalPages: 1,
    page: 1,
    limit: 5,
  });
  const [statusCounts, setStatusCounts] = useState({
    all: 0,
    pending: 0,
    processing: 0,
    delivered: 0,
    cancelled: 0,
    returned: 0,
  });
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [sortBy, setSortBy] = useState('newest');

  // Order actions / modals
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [reviewState, setReviewState] = useState(null); // { order, item }
  const [returnOrder, setReturnOrder] = useState(null);
  const [reorderingId, setReorderingId] = useState(null);

  // Returns state
  const [returnedOrders, setReturnedOrders] = useState([]);
  const [returnsCount, setReturnsCount] = useState(0);
  const [loadingReturns, setLoadingReturns] = useState(false);
  const [returnPage, setReturnPage] = useState(1);
  const [returnLimit, setReturnLimit] = useState(5);
  const [cancellingReturnId, setCancellingReturnId] = useState('');
  const [previewReturnImage, setPreviewReturnImage] = useState(null);

  // Wishlist state
  const [wishlistItems, setWishlistItems] = useState(() =>
    isAuthenticated ? readCachedWishlist() : []
  );
  const [loadingWishlist, setLoadingWishlist] = useState(false);
  const [removingWishlistId, setRemovingWishlistId] = useState('');

  // Addresses state
  const [addresses, setAddresses] = useState([]);
  const [loadingAddresses, setLoadingAddresses] = useState(false);
  const [addressModalOpen, setAddressModalOpen] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState(null);
  const [addressForm, setAddressForm] = useState(EMPTY_ADDRESS);
  const [savingAddress, setSavingAddress] = useState(false);
  const [deleteTargetAddress, setDeleteTargetAddress] = useState(null);
  const [deletingAddress, setDeletingAddress] = useState(false);

  // Debounce order search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const fetchOrders = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      setLoadingOrders(true);
      const params = {
        page: orderPage,
        limit: orderLimit,
      };
      if (statusFilter && statusFilter !== 'all') {
        params.orderStatus = statusFilter;
      }
      if (debouncedSearch) {
        params.search = debouncedSearch;
      }
      if (sortBy && sortBy !== 'newest') {
        params.sortBy = sortBy;
      }

      const res = await ordersAPI.getMyOrders(params);
      const payload = res?.data?.data || res?.data || {};
      const list = payload?.items || res?.data?.items || [];
      const safeList = Array.isArray(list) ? list : [];
      const meta = payload?.pagination || res?.data?.pagination;

      setOrders(safeList);
      setOrderPagination({
        totalDocs: meta?.totalDocs ?? meta?.total ?? safeList.length,
        totalPages: meta?.totalPages ?? 1,
        page: meta?.page ?? meta?.currentPage ?? orderPage,
        limit: meta?.limit ?? orderLimit,
      });

      if (payload?.statusCounts) {
        setStatusCounts(payload.statusCounts);
      }
    } catch {
      setOrders([]);
    } finally {
      setLoadingOrders(false);
    }
  }, [isAuthenticated, orderPage, orderLimit, statusFilter, debouncedSearch, sortBy]);

  useEffect(() => {
    if (!isAuthenticated) return;
    fetchOrders();
  }, [isAuthenticated, fetchOrders]);

  const fetchReturns = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      setLoadingReturns(true);
      const [retRes, reqOrdersRes] = await Promise.all([
        returnsAPI.getMy({ page: 1, limit: 100 }),
        ordersAPI.getMyOrders({ orderStatus: 'return_requested', page: 1, limit: 100 }),
      ]);

      const rawRetData = retRes?.data?.data;
      const retList = Array.isArray(rawRetData)
        ? rawRetData
        : Array.isArray(rawRetData?.items)
          ? rawRetData.items
          : Array.isArray(retRes?.data?.items)
            ? retRes.data.items
            : [];
      const retMeta = retRes?.data?.pagination || rawRetData?.pagination;

      const rawOrdData = reqOrdersRes?.data?.data;
      const reqOrderList = Array.isArray(rawOrdData)
        ? rawOrdData
        : Array.isArray(rawOrdData?.items)
          ? rawOrdData.items
          : [];

      const coveredOrderIds = new Set(
        retList
          .map((r) => String(r.orderId?._id || r.orderId || ''))
          .filter(Boolean)
      );

      const extraReturnRequestedOrders = reqOrderList
        .filter((ord) => !coveredOrderIds.has(String(ord._id || ord.id || '')))
        .map((ord) => ({
          _id: `order-ret-${ord._id || ord.id}`,
          isOrderFallback: true,
          orderId: ord,
          orderNumber: ord.orderNumber,
          status: 'requested',
          items: Array.isArray(ord.items) ? ord.items : [],
          refund: {
            amount: Number(ord.pricing?.total || 0),
            status: 'pending',
          },
          meta: ord.meta,
        }));

      const merged = [...retList, ...extraReturnRequestedOrders];
      const apiTotal = Number(retMeta?.totalDocs ?? retMeta?.total ?? retList.length);
      setReturnedOrders(merged);
      setReturnsCount(apiTotal + extraReturnRequestedOrders.length);
    } catch {
      setReturnedOrders([]);
    } finally {
      setLoadingReturns(false);
    }
  }, [isAuthenticated]);

  const handleCancelReturnRequest = async (retId) => {
    if (!retId || cancellingReturnId) return;
    try {
      setCancellingReturnId(retId);
      await returnsAPI.cancel(retId);
      toast.success('Return request cancelled');
      await Promise.all([fetchReturns(), fetchOrders()]);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not cancel return request');
    } finally {
      setCancellingReturnId('');
    }
  };

  const fetchWishlist = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      if (readCachedWishlist().length === 0) setLoadingWishlist(true);
      const items = await fetchWishlistSWR();
      setWishlistItems(Array.isArray(items) ? items : []);
    } catch {
      setWishlistItems([]);
    } finally {
      setLoadingWishlist(false);
    }
  }, [isAuthenticated]);

  const fetchAddresses = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      setLoadingAddresses(true);
      const res = await addressesAPI.getAll();
      const list = res?.data?.data || res?.data || [];
      setAddresses(Array.isArray(list) ? list : []);
    } catch {
      setAddresses([]);
    } finally {
      setLoadingAddresses(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) return;
    fetchAddresses();
    fetchReturns();
  }, [isAuthenticated, fetchAddresses, fetchReturns]);

  useEffect(() => {
    if (!isAuthenticated) return;
    if (activeTab === 'returns') {
      fetchReturns();
    } else if (activeTab === 'wishlist') {
      fetchWishlist();
    }
  }, [isAuthenticated, activeTab, fetchReturns, fetchWishlist]);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Order filters & pagination handlers
  const handleStatusChange = (nextStatus) => {
    setStatusFilter(nextStatus);
    setOrderPage(1);
  };

  const handleSearchChange = (val) => {
    setSearchQuery(val);
    setOrderPage(1);
  };

  const handleSortChange = (nextSort) => {
    setSortBy(nextSort);
    setOrderPage(1);
  };

  const handleResetFilters = () => {
    setStatusFilter('all');
    setSearchQuery('');
    setDebouncedSearch('');
    setSortBy('newest');
    setOrderPage(1);
  };

  const handleOrderPageChange = (nextPage) => {
    if (
      loadingOrders ||
      nextPage < 1 ||
      nextPage > (orderPagination.totalPages || 1) ||
      nextPage === orderPage
    ) {
      return;
    }
    setOrderPage(nextPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOrderLimitChange = (nextLimit) => {
    setOrderLimit(Number(nextLimit) || 5);
    setOrderPage(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBuyAgain = async (order) => {
    const items = Array.isArray(order?.items) ? order.items : [];
    if (items.length === 0) {
      toast.error('No items found in this order');
      return;
    }

    const ordId = order._id || order.id;
    try {
      setReorderingId(ordId);
      let addedCount = 0;

      for (const item of items) {
        const refDoc = item.refId && typeof item.refId === 'object' ? item.refId : null;
        const refId =
          refDoc?._id ||
          (typeof item.refId === 'string' ? item.refId : '');

        if (!refId) continue;

        const qty = Math.max(1, Number(item.quantity) || 1);
        const unitPrice = Number(item.price) || 0;
        await cartAPI.add({
          refId,
          quantity: qty,
          price: unitPrice,
          totalItemPrice: Number(item.totalItemPrice) || unitPrice * qty,
          selectedMetal: item.selectedMetal || '',
          selectedSize: item.selectedSize || '',
          selectedAttributes: item.selectedAttributes || undefined,
        });
        addedCount += 1;
      }

      if (addedCount === 0) {
        toast.error('Could not add order items to your cart.');
        return;
      }

      const cartData = await fetchCartSWR({ force: true }).catch(() => null);
      window.dispatchEvent(
        new CustomEvent('cart:updated', {
          detail: { totalItems: cartData?.totalItems },
        })
      );
      toast.success(
        addedCount === 1
          ? 'Item added to your cart!'
          : `${addedCount} items added to your cart!`
      );
      navigate('/cart');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not add items to cart.');
    } finally {
      setReorderingId(null);
    }
  };

  const handleRemoveWishlistItem = async (id) => {
    if (!id || removingWishlistId) return;
    try {
      setRemovingWishlistId(id);
      await wishlistAPI.remove(id);
      const next = wishlistItems.filter(
        (it) => String(it?.refId || it?._id || it?.id || '') !== String(id)
      );
      setWishlistItems(next);
      writeWishlistCache(next);
      window.dispatchEvent(
        new CustomEvent('wishlist:updated', {
          detail: { wishlistCount: next.length, source: 'profile-wishlist' },
        })
      );
      toast.success('Removed from wishlist');
    } catch {
      toast.error('Could not remove item from wishlist');
    } finally {
      setRemovingWishlistId('');
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      setSavingProfile(true);
      const res = await usersAPI.updateMe({ profile: profileForm });
      const updated = res?.data?.data;
      if (updated) updateUserState(updated);
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not update profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const openNewAddressModal = () => {
    setEditingAddressId(null);
    setAddressForm({
      ...EMPTY_ADDRESS,
      phone: user?.profile?.phone || '',
      countryCode: user?.profile?.countryCode || '+91',
    });
    setAddressModalOpen(true);
  };

  const openEditAddressModal = (addr) => {
    const a = addr?.address || addr || {};
    setEditingAddressId(addr._id);
    setAddressForm({
      type: a.type || 'home',
      phone: a.phone || '',
      countryCode: a.countryCode || '+91',
      addressLine: a.addressLine || '',
      street: a.street || '',
      city: a.city || '',
      state: a.state || '',
      pincode: a.pincode || '',
      country: a.country || 'India',
      isDefault: Boolean(addr?.defaults?.isDefault || addr?.isDefault),
    });
    setAddressModalOpen(true);
  };

  const handleSaveAddress = async (e) => {
    e.preventDefault();
    try {
      setSavingAddress(true);
      const payload = {
        address: {
          type: addressForm.type || 'home',
          phone: addressForm.phone.trim(),
          countryCode: addressForm.countryCode || '+91',
          addressLine: addressForm.addressLine.trim(),
          street: addressForm.street.trim(),
          city: addressForm.city.trim(),
          state: addressForm.state.trim(),
          pincode: addressForm.pincode.trim(),
          country: addressForm.country || 'India',
        },
        defaults: {
          isDefault: Boolean(addressForm.isDefault),
          isShippingDefault: Boolean(addressForm.isDefault),
          isBillingDefault: false,
        },
      };
      if (editingAddressId) {
        await addressesAPI.update(editingAddressId, payload);
      } else {
        await addressesAPI.create(payload);
      }
      await fetchAddresses();
      toast.success('Address saved');
      setAddressModalOpen(false);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not save address');
    } finally {
      setSavingAddress(false);
    }
  };

  const handleConfirmDeleteAddress = async () => {
    const id = deleteTargetAddress?._id;
    if (!id || deletingAddress) return;
    try {
      setDeletingAddress(true);
      await addressesAPI.delete(id);
      await fetchAddresses();
      toast.success('Address removed');
      setDeleteTargetAddress(null);
    } catch {
      toast.error('Could not remove address');
    } finally {
      setDeletingAddress(false);
    }
  };

  const handleSetDefaultAddress = async (id) => {
    try {
      await addressesAPI.setDefault(id, 'both');
      await fetchAddresses();
      toast.success('Default address updated');
    } catch {
      toast.error('Could not update default address');
    }
  };

  const firstName = user?.profile?.firstName || '';
  const fullName =
    [user?.profile?.firstName, user?.profile?.lastName].filter(Boolean).join(' ') ||
    'Valued Customer';
  const greetingName = firstName || fullName;
  const initials = (firstName || user?.auth?.email || 'U').charAt(0).toUpperCase();
  const totalOrdersCount = statusCounts.all || orderPagination.totalDocs || orders.length;

  const sidebarItems = [
    { id: 'account', label: 'My Profile', icon: HiOutlineUser },
    { id: 'orders', label: 'My Orders', icon: HiOutlineCube, badge: totalOrdersCount },
    {
      id: 'returns',
      label: 'Returns & Refunds',
      icon: HiOutlineRefresh,
      badge: returnsCount,
    },
    { id: 'wishlist', label: 'Wishlist', icon: HiOutlineHeart, badge: wishlistItems.length || 0 },
    { id: 'addresses', label: 'Address Book', icon: HiOutlineLocationMarker },
  ];

  return (
    <div className="frontend-c flex flex-col min-h-screen">
      <SEO storeSettings={storeSettings} title="My Account & Orders" noindex />
      <Header storeSettings={storeSettings} />

      <main className="flex-1 bg-[#faf9ff] py-7 sm:py-10">
        <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* ─── Left Account Sidebar ─────────────────────────────── */}
            <aside className="lg:col-span-3 rounded-2xl border border-[#eceaf6] bg-white p-4 shadow-2xs space-y-4 lg:sticky lg:top-24">
              <div className="flex items-center gap-3 pb-3.5 border-b border-[#f0eef9]">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#2c2c54] text-sm font-bold text-white">
                  {initials}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#2c2c54]">
                    Hello, {greetingName}
                  </p>
                  {user?.auth?.email && (
                    <p className="truncate text-[11px] text-[#5a527a]">{user.auth.email}</p>
                  )}
                </div>
              </div>

              <nav className="space-y-1" aria-label="Account navigation">
                {sidebarItems.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setTab(item.id)}
                      className={`flex w-full items-center justify-between gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition cursor-pointer ${
                        active
                          ? 'bg-[#2c2c54] text-white shadow-2xs'
                          : 'text-[#463f63] hover:bg-[#f4f2ff] hover:text-[#2c2c54]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          className={`h-4 w-4 shrink-0 ${active ? 'text-white' : 'text-[#2c2c54]'}`}
                        />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {Number(item.badge) > 0 && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10.5px] font-bold tabular-nums ${
                            active
                              ? 'bg-white/20 text-white'
                              : 'bg-[#f4f2ff] text-[#2c2c54] border border-[#dcd7f3]'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>

              <div className="pt-2 border-t border-[#f0eef9]">
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    navigate('/');
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-[#c2413a] hover:bg-[#fdf2f1] transition cursor-pointer"
                >
                  <HiOutlineLogout className="h-4 w-4 shrink-0" />
                  <span>Logout</span>
                </button>
              </div>
            </aside>

            {/* ─── Right Main Content Area ──────────────────────────── */}
            <section className="lg:col-span-9 min-w-0">
              {/* TAB 1: MY PROFILE */}
              {activeTab === 'account' && (
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                  <form
                    onSubmit={handleSaveProfile}
                    className="xl:col-span-7 rounded-2xl border border-[#eceaf6] bg-white p-5 sm:p-6 shadow-2xs space-y-4"
                  >
                    <h2 className="text-sm font-semibold text-[#2c2c54]">Profile Details</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-[11px] font-medium text-[#5a527a] mb-1">
                          First Name
                        </label>
                        <input
                          type="text"
                          value={profileForm.firstName}
                          onChange={(e) =>
                            setProfileForm((p) => ({ ...p, firstName: e.target.value }))
                          }
                          className="w-full h-10 rounded-xl border border-[#dcd7f3] px-3 text-xs text-[#2c2c54] focus:border-[#2c2c54] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-[#5a527a] mb-1">
                          Last Name
                        </label>
                        <input
                          type="text"
                          value={profileForm.lastName}
                          onChange={(e) =>
                            setProfileForm((p) => ({ ...p, lastName: e.target.value }))
                          }
                          className="w-full h-10 rounded-xl border border-[#dcd7f3] px-3 text-xs text-[#2c2c54] focus:border-[#2c2c54] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-[#5a527a] mb-1">
                          Phone
                        </label>
                        <PhoneInput
                          variant="lavender"
                          size="md"
                          value={profileForm.phone}
                          countryCode={profileForm.countryCode}
                          onChange={(phone) => setProfileForm((p) => ({ ...p, phone }))}
                          onCountryCodeChange={(countryCode) =>
                            setProfileForm((p) => ({ ...p, countryCode }))
                          }
                          placeholder="Enter phone number"
                          className="!h-10"
                          inputClassName="!text-xs !text-[#2c2c54]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-[#5a527a] mb-1">
                          City / Location
                        </label>
                        <input
                          type="text"
                          value={profileForm.location}
                          onChange={(e) =>
                            setProfileForm((p) => ({ ...p, location: e.target.value }))
                          }
                          className="w-full h-10 rounded-xl border border-[#dcd7f3] px-3 text-xs text-[#2c2c54] focus:border-[#2c2c54] focus:outline-none"
                        />
                      </div>
                    </div>
                    <button
                      type="submit"
                      disabled={savingProfile}
                      className="rounded-full bg-[#2c2c54] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#3a2e78] disabled:opacity-50 transition cursor-pointer"
                    >
                      {savingProfile ? 'Saving…' : 'Save Changes'}
                    </button>
                  </form>

                  <div className="xl:col-span-5 rounded-2xl border border-[#eceaf6] bg-white p-5 sm:p-6 shadow-2xs space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="text-sm font-semibold text-[#2c2c54]">Recent Orders</h2>
                      <button
                        type="button"
                        onClick={() => setTab('orders')}
                        className="text-xs font-semibold text-[#2c2c54] hover:underline cursor-pointer"
                      >
                        View all
                      </button>
                    </div>

                    {loadingOrders && orders.length === 0 ? (
                      <p className="text-xs text-[#5a527a]">Loading orders…</p>
                    ) : orders.length === 0 ? (
                      <div className="rounded-xl bg-[#faf9ff] p-5 text-center space-y-2">
                        <p className="text-xs text-[#5a527a]">You have not placed any orders yet.</p>
                        <Link
                          to="/shop"
                          className="inline-block rounded-full bg-[#2c2c54] px-4 py-1.5 text-[11px] font-semibold text-white"
                        >
                          Explore Jewellery
                        </Link>
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {orders.slice(0, 3).map((ord) => {
                          const badge = getStatusBadgeMeta(ord.orderStatus);
                          return (
                            <button
                              key={ord._id}
                              type="button"
                              onClick={() => setSelectedOrder(ord)}
                              className="w-full text-left flex items-center justify-between rounded-xl border border-[#eceaf6] p-3 text-xs hover:border-[#2c2c54]/50 transition cursor-pointer"
                            >
                              <div>
                                <p className="font-semibold text-[#2c2c54]">
                                  Order #{ord.orderNumber || String(ord._id).slice(-6).toUpperCase()}
                                </p>
                                <p className="text-[11px] text-[#5a527a]">
                                  {formatOrderDateTime(
                                    ord.meta?.createdAt ||
                                      ord.orderTimeline?.placed?.at
                                  )}
                                </p>
                              </div>
                              <div className="text-right space-y-1">
                                <p className="font-semibold text-[#2c2c54] tabular-nums">
                                  {formatInr(ord.pricing?.total ?? 0)}
                                </p>
                                <span
                                  className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-semibold ${badge.className}`}
                                >
                                  {badge.label}
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 2: MY ORDERS */}
              {activeTab === 'orders' && (
                <ProfileOrdersSection
                  orders={orders}
                  loadingOrders={loadingOrders}
                  orderPage={orderPage}
                  orderLimit={orderLimit}
                  orderPagination={orderPagination}
                  statusCounts={statusCounts}
                  statusFilter={statusFilter}
                  searchQuery={searchQuery}
                  sortBy={sortBy}
                  onStatusChange={handleStatusChange}
                  onSearchChange={handleSearchChange}
                  onSortChange={handleSortChange}
                  onResetFilters={handleResetFilters}
                  onPageChange={handleOrderPageChange}
                  onLimitChange={handleOrderLimitChange}
                  onViewDetails={(ord) => setSelectedOrder(ord)}
                  onWriteReview={(item, ord) => setReviewState({ item, order: ord })}
                  onRequestReturn={(ord) => setReturnOrder(ord)}
                  onBuyAgain={handleBuyAgain}
                  reorderingId={reorderingId}
                />
              )}

              {/* TAB 3: RETURNS & REFUNDS */}
              {activeTab === 'returns' && (
                <div className="rounded-2xl border border-[#eceaf6] bg-white p-5 sm:p-6 shadow-2xs space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h2 className="fb-brand-font text-xl font-semibold text-[#2c2c54]">
                        Returns &amp; Refunds
                      </h2>
                      <p className="text-xs text-[#5a527a] mt-0.5">
                        Track your submitted return requests and refund status.
                      </p>
                    </div>
                  </div>

                  {loadingReturns ? (
                    <p className="text-xs text-[#5a527a]">Loading returns…</p>
                  ) : returnedOrders.length === 0 ? (
                    <div className="rounded-xl bg-[#faf9ff] py-12 text-center space-y-2.5">
                      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#f2f0fa] text-[#2c2c54]">
                        <HiOutlineRefresh className="h-6 w-6" />
                      </div>
                      <p className="text-xs font-semibold text-[#2c2c54]">
                        No return or refund requests found
                      </p>
                      <p className="text-[11px] text-[#5a527a] max-w-xs mx-auto">
                        Need to return a delivered order? Open My Orders and click Return on any delivered item.
                      </p>
                    </div>
                  ) : (
                    (() => {
                      const totalReturnDocs = returnedOrders.length;
                      const totalReturnPages = Math.max(1, Math.ceil(totalReturnDocs / returnLimit));
                      const safeReturnPage = Math.min(returnPage, totalReturnPages);
                      const paginatedReturns = returnedOrders.slice(
                        (safeReturnPage - 1) * returnLimit,
                        safeReturnPage * returnLimit
                      );
                      return (
                        <div className="space-y-4">
                          <div className="space-y-3">
                            {paginatedReturns.map((ret) => {
                        const statusMeta = getReturnStatusMeta(ret.status);
                        const refundAmount = Number(ret.refund?.amount || 0);
                        const refundStatus = String(ret.refund?.status || 'pending').replace(/_/g, ' ');
                        const itemsList = Array.isArray(ret.items) ? ret.items : [];
                        return (
                          <div
                            key={ret._id}
                            className="rounded-xl border border-[#eceaf6] bg-[#fcfbfe] p-4 text-xs space-y-3"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f0eef9] pb-2.5">
                              <div>
                                <p className="font-semibold text-[#2c2c54]">
                                  {ret.returnNumber || 'Return Request'} &middot;{' '}
                                  <span className="font-normal text-[#5a527a]">
                                    Order #{ret.orderNumber}
                                  </span>
                                </p>
                                <p className="text-[11px] text-[#5a527a] mt-0.5">
                                  {formatOrderDateTime(ret.meta?.createdAt)}
                                </p>
                              </div>
                              <div className="flex items-center gap-2.5">
                                <span
                                  className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusMeta.className}`}
                                >
                                  {statusMeta.label}
                                </span>
                              </div>
                            </div>

                            {itemsList.length > 0 && (
                              <div className="divide-y divide-[#f2f0fa] rounded-xl border border-[#eceaf6] bg-white px-3.5 sm:px-4">
                                {itemsList.map((it, idx) => {
                                  const orderItems = Array.isArray(ret.orderId?.items)
                                    ? ret.orderId.items
                                    : [];
                                  const { merged, refDoc, productLink, imageUrl } =
                                    resolveReturnDisplayItem(it, orderItems);
                                  const specs = extractCartItemSpecs({
                                    ...(refDoc || {}),
                                    ...merged,
                                  });
                                  const metalLabel =
                                    specs.metalDisplay || merged.selectedMetal || '';
                                  const colorLabel = specs.metalColor || '';
                                  const caratVal =
                                    specs.caratDisplay || refDoc?.carat || '';
                                  const sizeVal =
                                    specs.sizeDisplay || merged.selectedSize || '';

                                  return (
                                    <div
                                      key={it._id || idx}
                                      className="py-3 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2.5 sm:gap-4"
                                    >
                                      <div className="flex items-start gap-3 sm:gap-3.5 min-w-0 flex-1">
                                        <div className="h-16 w-16 sm:h-[70px] sm:w-[70px] shrink-0 overflow-hidden rounded-xl border border-[#eceaf6] bg-[#faf9ff] p-1.5 flex items-center justify-center">
                                          {productLink ? (
                                            <Link
                                              to={productLink}
                                              className="flex h-full w-full items-center justify-center hover:opacity-90 transition"
                                            >
                                              {imageUrl ? (
                                                <img
                                                  src={imageUrl}
                                                  alt={merged.title}
                                                  className="h-full w-full object-contain"
                                                />
                                              ) : (
                                                <HiOutlineShoppingBag className="h-6 w-6 text-[#b4add2]" />
                                              )}
                                            </Link>
                                          ) : imageUrl ? (
                                            <img
                                              src={imageUrl}
                                              alt={merged.title}
                                              className="h-full w-full object-contain"
                                            />
                                          ) : (
                                            <HiOutlineShoppingBag className="h-6 w-6 text-[#b4add2]" />
                                          )}
                                        </div>

                                        <div className="min-w-0 flex-1 space-y-1">
                                          {productLink ? (
                                            <Link
                                              to={productLink}
                                              className="block line-clamp-2 text-xs sm:text-[13.5px] font-semibold leading-snug text-[#2c2c54] hover:underline transition"
                                            >
                                              {merged.title}
                                            </Link>
                                          ) : (
                                            <p className="line-clamp-2 text-xs sm:text-[13.5px] font-semibold leading-snug text-[#2c2c54]">
                                              {merged.title}
                                            </p>
                                          )}

                                          <div className="flex flex-wrap items-center gap-x-4 gap-y-0.5 text-[11px] text-[#5a527a]">
                                            {merged.sku && (
                                              <span>
                                                SKU:{' '}
                                                <span className="font-medium text-[#2c2c54]">
                                                  {merged.sku}
                                                </span>
                                              </span>
                                            )}
                                            <span>
                                              Qty:{' '}
                                              <span className="font-medium text-[#2c2c54]">
                                                {merged.quantity}
                                              </span>
                                            </span>
                                          </div>

                                          {(metalLabel || colorLabel || caratVal || sizeVal) && (
                                            <div className="flex flex-wrap items-center gap-x-4 gap-y-0.5 text-[11px] text-[#5a527a]">
                                              {metalLabel && (
                                                <span>
                                                  Metal:{' '}
                                                  <span className="font-semibold text-[#2c2c54]">
                                                    {metalLabel}
                                                  </span>
                                                </span>
                                              )}
                                              {colorLabel && colorLabel !== metalLabel && (
                                                <span>
                                                  Color:{' '}
                                                  <span className="font-semibold text-[#2c2c54]">
                                                    {colorLabel}
                                                  </span>
                                                </span>
                                              )}
                                              {caratVal && (
                                                <span>
                                                  Carat:{' '}
                                                  <span className="font-semibold text-[#2c2c54]">
                                                    {caratVal}
                                                  </span>
                                                </span>
                                              )}
                                              {sizeVal && (
                                                <span>
                                                  Size:{' '}
                                                  <span className="font-semibold text-[#2c2c54]">
                                                    {sizeVal}
                                                  </span>
                                                </span>
                                              )}
                                            </div>
                                          )}
                                        </div>
                                      </div>

                                      <div className="self-end sm:self-auto shrink-0 text-right leading-tight pt-0.5">
                                        <span className="block text-[10.5px] text-[#5a527a]">
                                          Item Price
                                        </span>
                                        <span className="text-xs sm:text-sm font-bold text-[#2c2c54] tabular-nums">
                                          {formatInrExact(merged.totalItemPrice)}
                                        </span>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}

                            {ret.reason && (
                              <p className="text-[11px] text-[#5a527a]">
                                <span className="font-semibold text-[#2c2c54]">Reason:</span> {ret.reason}
                              </p>
                            )}

                            {Array.isArray(ret.images) && ret.images.length > 0 && (
                              <div className="flex flex-wrap gap-2 pt-0.5">
                                {ret.images.map((img, idx) => (
                                  <button
                                    key={img.key || img.url || idx}
                                    type="button"
                                    onClick={() =>
                                      setPreviewReturnImage({
                                        url: img.url,
                                        label: `${ret.returnNumber || 'Return Request'} · Photo ${idx + 1}`,
                                      })
                                    }
                                    className="group relative h-14 w-14 overflow-hidden rounded-lg border border-[#eceaf6] bg-white cursor-pointer hover:border-[#2c2c54] transition"
                                    title="Preview uploaded return photo"
                                    aria-label={`Preview uploaded return photo ${idx + 1}`}
                                  >
                                    <img
                                      src={img.url}
                                      alt={`Return upload ${idx + 1}`}
                                      className="h-full w-full object-cover"
                                    />
                                    <span className="absolute inset-0 flex items-center justify-center bg-[#2c2c54]/45 text-white opacity-0 group-hover:opacity-100 transition-opacity">
                                      <HiOutlineEye className="h-4 w-4" />
                                    </span>
                                  </button>
                                ))}
                              </div>
                            )}

                            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px]">
                              <span className="text-[#5a527a]">
                                Refund:{' '}
                                <span className="font-bold text-[#2c2c54] tabular-nums">
                                  {formatInr(refundAmount)}
                                </span>{' '}
                                <span className="capitalize">({refundStatus})</span>
                              </span>
                              <div className="flex items-center gap-2">
                                {!ret.isOrderFallback && ret.status === 'requested' && (
                                  <button
                                    type="button"
                                    disabled={cancellingReturnId === ret._id}
                                    onClick={() => handleCancelReturnRequest(ret._id)}
                                    className="rounded-full border border-rose-200 bg-rose-50 px-3.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50 cursor-pointer"
                                  >
                                    {cancellingReturnId === ret._id ? 'Cancelling…' : 'Cancel Request'}
                                  </button>
                                )}
                                {ret.orderId && typeof ret.orderId === 'object' && (
                                  <button
                                    type="button"
                                    onClick={() => setSelectedOrder({ ...ret.orderId, items: ret.orderId.items || itemsList })}
                                    className="rounded-full border border-[#dcd7f3] bg-white px-3.5 py-1 text-[11px] font-semibold text-[#2c2c54] hover:bg-[#f4f2ff] cursor-pointer"
                                  >
                                    View Order
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                          </div>

                          <ProfilePaginationBar
                            currentPage={safeReturnPage}
                            totalPages={totalReturnPages}
                            totalDocs={totalReturnDocs}
                            limit={returnLimit}
                            itemLabel="returns"
                            ariaLabel="Returns pagination"
                            loading={loadingReturns}
                            variant="navy"
                            onPageChange={(nextPage) => setReturnPage(nextPage)}
                            onLimitChange={(nextLimit) => {
                              setReturnLimit(nextLimit);
                              setReturnPage(1);
                            }}
                          />
                        </div>
                      );
                    })()
                  )}
                </div>
              )}

              {/* TAB 4: WISHLIST */}
              {activeTab === 'wishlist' && (
                <div className="rounded-2xl border border-[#eceaf6] bg-white p-5 sm:p-6 shadow-2xs space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="fb-brand-font text-xl font-semibold text-[#2c2c54]">
                        My Wishlist ({wishlistItems.length})
                      </h2>
                      <p className="text-xs text-[#5a527a] mt-0.5">
                        Saved jewellery pieces you love.
                      </p>
                    </div>
                    <Link
                      to="/wishlist"
                      className="rounded-full border border-[#dcd7f3] bg-white px-4 py-2 text-xs font-semibold text-[#2c2c54] hover:bg-[#f4f2ff] transition"
                    >
                      Open Full Wishlist
                    </Link>
                  </div>

                  {loadingWishlist ? (
                    <p className="text-xs text-[#5a527a]">Loading wishlist…</p>
                  ) : wishlistItems.length === 0 ? (
                    <div className="rounded-xl bg-[#faf9ff] py-12 text-center space-y-3">
                      <HiOutlineHeart className="mx-auto h-8 w-8 text-[#8d86aa]" />
                      <p className="text-xs text-[#5a527a]">Your wishlist is currently empty.</p>
                      <Link
                        to="/shop"
                        className="inline-block rounded-full bg-[#2c2c54] px-5 py-2 text-xs font-semibold text-white"
                      >
                        Explore Jewellery
                      </Link>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                      {wishlistItems.map((item) => {
                        const id = String(item?.refId || item?._id || item?.id || '');
                        const title = getProductTitle(item) || 'Jewellery Piece';
                        const imgUrl = item?.image?.url || item?.image || getProductPrimaryImage(item);
                        const price = getProductPrice(item);
                        const path = getProductDetailPath(item);

                        return (
                          <div
                            key={id}
                            className="flex flex-col justify-between rounded-xl border border-[#eceaf6] bg-[#fcfbfe] p-3.5 space-y-3"
                          >
                            <Link to={path} className="group space-y-2.5 block">
                              <div className="aspect-square w-full overflow-hidden rounded-xl border border-[#eceaf6] bg-white p-3 flex items-center justify-center">
                                {imgUrl ? (
                                  <img
                                    src={imgUrl}
                                    alt={title}
                                    className="h-full w-full object-contain group-hover:scale-105 transition-transform"
                                  />
                                ) : (
                                  <HiOutlineShoppingBag className="h-7 w-7 text-[#b4add2]" />
                                )}
                              </div>
                              <p className="line-clamp-2 text-xs font-semibold text-[#2c2c54] group-hover:text-[#2c2c54] transition">
                                {title}
                              </p>
                            </Link>

                            <div className="flex items-center justify-between gap-2 pt-1">
                              {price != null ? (
                                <p className="text-xs font-bold text-[#2c2c54]">
                                  {formatInr(price)}
                                </p>
                              ) : (
                                <span />
                              )}
                              <button
                                type="button"
                                disabled={removingWishlistId === id}
                                onClick={() => handleRemoveWishlistItem(id)}
                                className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 cursor-pointer disabled:opacity-50"
                                title="Remove from wishlist"
                              >
                                <HiOutlineTrash className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 5: ADDRESS BOOK */}
              {activeTab === 'addresses' && (
                <div className="rounded-2xl border border-[#eceaf6] bg-white p-5 sm:p-6 shadow-2xs space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="fb-brand-font text-xl font-semibold text-[#2c2c54]">
                        Address Book
                      </h2>
                      <p className="text-xs text-[#5a527a] mt-0.5">
                        Manage your saved delivery and billing addresses.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={openNewAddressModal}
                      className="inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full bg-[#2c2c54] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3a2e78] transition cursor-pointer"
                    >
                      <HiOutlinePlus className="h-4 w-4" />
                      Add Address
                    </button>
                  </div>

                  {loadingAddresses ? (
                    <p className="text-xs text-[#5a527a]">Loading addresses…</p>
                  ) : addresses.length === 0 ? (
                    <div className="rounded-xl bg-[#faf9ff] py-12 text-center space-y-2">
                      <HiOutlineLocationMarker className="mx-auto h-8 w-8 text-[#8d86aa]" />
                      <p className="text-xs text-[#5a527a]">No saved addresses yet.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {addresses.map((addr) => {
                        const a = addr?.address || addr || {};
                        const isDefault = Boolean(addr?.defaults?.isDefault || addr?.isDefault);
                        const TypeIcon =
                          String(a.type).toLowerCase() === 'office'
                            ? HiOutlineOfficeBuilding
                            : HiOutlineHome;
                        return (
                          <div
                            key={addr._id}
                            className="rounded-2xl border border-[#eceaf6] p-4 space-y-2.5 flex flex-col justify-between"
                          >
                            <div className="space-y-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#2c2c54]">
                                  <TypeIcon className="h-4 w-4 text-[#2c2c54]" />
                                  {a.type || 'Home'}
                                </span>
                                {isDefault && (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-[#f4f2ff] px-2.5 py-0.5 text-[10px] font-semibold text-[#2c2c54]">
                                    <HiOutlineCheck className="h-3 w-3" />
                                    Default
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-[#2c2c54] leading-relaxed">
                                {[a.addressLine, a.street, a.city, a.state, a.pincode, a.country]
                                  .filter(Boolean)
                                  .join(', ')}
                              </p>
                              {a.phone && (
                                <p className="text-[11px] text-[#5a527a]">
                                  Phone: {a.countryCode || '+91'} {a.phone}
                                </p>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#eceaf6]">
                              <button
                                type="button"
                                onClick={() => openEditAddressModal(addr)}
                                className="inline-flex items-center gap-1 rounded-lg border border-[#dcd7f3] px-2.5 py-1 text-[11px] font-medium text-[#2c2c54] hover:bg-[#f7f5ff] cursor-pointer"
                              >
                                <HiOutlinePencilAlt className="h-3.5 w-3.5" />
                                Edit
                              </button>
                              {!isDefault && (
                                <button
                                  type="button"
                                  onClick={() => handleSetDefaultAddress(addr._id)}
                                  className="rounded-lg border border-[#dcd7f3] px-2.5 py-1 text-[11px] font-medium text-[#2c2c54] hover:bg-[#f7f5ff] cursor-pointer"
                                >
                                  Set Default
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setDeleteTargetAddress(addr)}
                                className="ml-auto inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
                              >
                                <HiOutlineTrash className="h-3.5 w-3.5" />
                                Delete
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </section>
          </div>
        </div>
      </main>

      <Footer storeSettings={storeSettings} />

      {/* Order Details Modal */}
      {selectedOrder && (
        <OrderDetailsModal
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
          onWriteReview={(item, ord) => {
            setSelectedOrder(null);
            setReviewState({ item, order: ord });
          }}
          onRequestReturn={(ord) => setReturnOrder(ord)}
          onBuyAgain={handleBuyAgain}
          reorderingId={reorderingId}
        />
      )}

      {/* Request Return Modal */}
      {returnOrder && (
        <ReturnRequestModal
          order={returnOrder}
          theme="navy"
          onClose={() => setReturnOrder(null)}
          onSubmitted={() => {
            fetchOrders();
            fetchReturns();
          }}
        />
      )}

      {/* Return Photo Preview Modal */}
      {previewReturnImage && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setPreviewReturnImage(null)}
          className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-2xl w-full flex flex-col items-center"
          >
            <div className="mb-2.5 flex w-full items-center justify-between text-white">
              <span className="text-xs font-semibold tracking-wide">
                {previewReturnImage.label}
              </span>
              <button
                type="button"
                onClick={() => setPreviewReturnImage(null)}
                aria-label="Close photo preview"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 transition cursor-pointer"
              >
                <HiOutlineX className="h-4 w-4" />
              </button>
            </div>
            <img
              src={previewReturnImage.url}
              alt={previewReturnImage.label}
              className="max-h-[82vh] max-w-full rounded-2xl object-contain shadow-2xl bg-black/20"
            />
          </div>
        </div>
      )}

      {/* Write Review Modal */}
      {reviewState?.order && reviewState?.item && (
        <WriteReviewModal
          reviewOrder={reviewState.order}
          initialItem={reviewState.item}
          user={user}
          onClose={() => setReviewState(null)}
        />
      )}

      {/* Address Modal */}
      {addressModalOpen && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={() => setAddressModalOpen(false)}
        >
          <div
            className="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-2xl bg-white p-5 sm:p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#2c2c54]">
                {editingAddressId ? 'Edit Address' : 'Add New Address'}
              </h3>
              <button
                type="button"
                onClick={() => setAddressModalOpen(false)}
                className="rounded-lg p-1 text-[#5a527a] hover:bg-[#f4f2ff] cursor-pointer"
              >
                <HiOutlineX className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveAddress} className="space-y-3">
              <div>
                <label className="block text-[11px] font-medium text-[#5a527a] mb-1.5">
                  Address Type
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  {[
                    { value: 'home', label: 'Home' },
                    { value: 'office', label: 'Office' },
                    { value: 'other', label: 'Other' },
                  ].map((opt) => {
                    const active = String(addressForm.type || 'home').toLowerCase() === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setAddressForm((p) => ({ ...p, type: opt.value }))}
                        className={`rounded-xl border px-4 py-2 text-xs font-medium transition cursor-pointer ${
                          active
                            ? 'border-[#2c2c54] bg-[#2c2c54] text-white shadow-2xs'
                            : 'border-[#dcd7f3] bg-white text-[#2c2c54] hover:border-[#2c2c54]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#5a527a] mb-1">Phone *</label>
                <PhoneInput
                  variant="lavender"
                  size="md"
                  required
                  value={addressForm.phone}
                  countryCode={addressForm.countryCode}
                  onChange={(phone) => setAddressForm((p) => ({ ...p, phone }))}
                  onCountryCodeChange={(countryCode) =>
                    setAddressForm((p) => ({ ...p, countryCode }))
                  }
                  placeholder="Enter phone number"
                  className="!h-10"
                  inputClassName="!text-xs !text-[#2c2c54]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#5a527a] mb-1">
                  Address Line *
                </label>
                <input
                  type="text"
                  required
                  value={addressForm.addressLine}
                  onChange={(e) => setAddressForm((p) => ({ ...p, addressLine: e.target.value }))}
                  placeholder="House / Flat / Building"
                  className="w-full h-10 rounded-xl border border-[#dcd7f3] px-3 text-xs text-[#2c2c54]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-[#5a527a] mb-1">City *</label>
                  <input
                    type="text"
                    required
                    value={addressForm.city}
                    onChange={(e) => setAddressForm((p) => ({ ...p, city: e.target.value }))}
                    className="w-full h-10 rounded-xl border border-[#dcd7f3] px-3 text-xs text-[#2c2c54]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#5a527a] mb-1">State *</label>
                  <input
                    type="text"
                    required
                    value={addressForm.state}
                    onChange={(e) => setAddressForm((p) => ({ ...p, state: e.target.value }))}
                    className="w-full h-10 rounded-xl border border-[#dcd7f3] px-3 text-xs text-[#2c2c54]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-[#5a527a] mb-1">
                    Pincode *
                  </label>
                  <input
                    type="text"
                    required
                    value={addressForm.pincode}
                    onChange={(e) => setAddressForm((p) => ({ ...p, pincode: e.target.value }))}
                    className="w-full h-10 rounded-xl border border-[#dcd7f3] px-3 text-xs text-[#2c2c54]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#5a527a] mb-1">Country</label>
                  <input
                    type="text"
                    value={addressForm.country}
                    onChange={(e) => setAddressForm((p) => ({ ...p, country: e.target.value }))}
                    className="w-full h-10 rounded-xl border border-[#dcd7f3] px-3 text-xs text-[#2c2c54]"
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2.5 text-xs font-medium text-[#2c2c54] pt-1 cursor-pointer select-none">
                <span className="relative flex h-4 w-4 items-center justify-center">
                  <input
                    type="checkbox"
                    checked={addressForm.isDefault}
                    onChange={(e) => setAddressForm((p) => ({ ...p, isDefault: e.target.checked }))}
                    className="peer sr-only"
                  />
                  <span className="flex h-4 w-4 items-center justify-center rounded-[5px] border border-[#cfc8ef] bg-white transition peer-checked:border-[#2c2c54] peer-checked:bg-[#2c2c54] peer-focus-visible:ring-2 peer-focus-visible:ring-[#2c2c54]/35">
                    {addressForm.isDefault && (
                      <HiOutlineCheck className="h-3 w-3 text-white stroke-[2.5]" />
                    )}
                  </span>
                </span>
                <span>Set as default address</span>
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddressModalOpen(false)}
                  className="rounded-full border border-[#dcd7f3] px-4 py-2 text-xs font-medium text-[#2c2c54] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingAddress}
                  className="rounded-full bg-[#2c2c54] px-5 py-2 text-xs font-semibold text-white hover:bg-[#3a2e78] disabled:opacity-50 cursor-pointer"
                >
                  {savingAddress ? 'Saving…' : 'Save Address'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Address Confirmation Modal */}
      {deleteTargetAddress && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm delete address"
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={() => !deletingAddress && setDeleteTargetAddress(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white p-5 sm:p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-50 text-rose-600 border border-rose-100">
                  <HiOutlineTrash className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#2c2c54]">Delete Address?</h3>
                  <p className="text-xs text-[#5a527a] mt-0.5">
                    Are you sure you want to remove this saved address?
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={deletingAddress}
                onClick={() => setDeleteTargetAddress(null)}
                className="rounded-lg p-1 text-[#5a527a] hover:bg-[#f4f2ff] cursor-pointer disabled:opacity-50"
                aria-label="Close"
              >
                <HiOutlineX className="h-4 w-4" />
              </button>
            </div>

            {(() => {
              const a = deleteTargetAddress?.address || deleteTargetAddress || {};
              const summary = [a.addressLine, a.street, a.city, a.state, a.pincode, a.country]
                .filter(Boolean)
                .join(', ');
              return summary ? (
                <div className="rounded-xl border border-[#eceaf6] bg-[#faf9ff] px-3.5 py-2.5 text-xs text-[#2c2c54]">
                  <span className="font-semibold uppercase text-[10px] tracking-wider text-[#2c2c54] block mb-0.5">
                    {a.type || 'Home'}
                  </span>
                  <p className="leading-relaxed">{summary}</p>
                </div>
              ) : null;
            })()}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={deletingAddress}
                onClick={() => setDeleteTargetAddress(null)}
                className="rounded-full border border-[#dcd7f3] px-4 py-2 text-xs font-medium text-[#2c2c54] hover:bg-[#f7f5ff] cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingAddress}
                onClick={handleConfirmDeleteAddress}
                className="rounded-full bg-rose-600 px-5 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
              >
                {deletingAddress ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
