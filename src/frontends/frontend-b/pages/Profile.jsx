import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  HiOutlineCheck,
  HiOutlineCube,
  HiOutlineDocumentText,
  HiOutlineHome,
  HiOutlineLocationMarker,
  HiOutlineLogout,
  HiOutlineOfficeBuilding,
  HiOutlinePencilAlt,
  HiOutlinePlus,
  HiOutlineTrash,
  HiOutlineUser,
  HiOutlineX,
} from 'react-icons/hi';
import { addressesAPI, ordersAPI, usersAPI } from '../../../shared/api/services';
import PhoneInput from '../../../shared/components/PhoneInput';
import { useAuth } from '../contexts/AuthContext';
import { useCurrency } from '../contexts/CurrencyContext';
import { formatInr } from '../utils/media';
import Header from '../components/Header';
import Footer from '../components/Footer';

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

function formatDateTime(val) {
  if (!val) return '';
  try {
    const d = new Date(val);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

function getOrderStatusStyle(status) {
  const s = String(status || 'pending').toLowerCase();
  if (['delivered', 'completed'].includes(s)) return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  if (['cancelled', 'failed', 'refunded'].includes(s)) return 'bg-rose-50 text-rose-700 border-rose-200';
  if (['shipped', 'out_for_delivery', 'processing', 'confirmed'].includes(s)) {
    return 'bg-[#f4f2ff] text-[#6f57d2] border-[#dcd7f3]';
  }
  return 'bg-amber-50 text-amber-700 border-amber-200';
}

export default function Profile({ storeSettings }) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, isAuthenticated, logout, updateUserState } = useAuth();
  useCurrency();

  const rawTab = searchParams.get('tab') || 'account';
  const activeTab = ['account', 'orders', 'addresses'].includes(rawTab) ? rawTab : 'account';

  const setTab = (nextTab) => {
    if (nextTab === 'account') {
      setSearchParams({});
    } else {
      setSearchParams({ tab: nextTab });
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

  // Orders state
  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  // Addresses state
  const [addresses, setAddresses] = useState([]);
  const [loadingAddresses, setLoadingAddresses] = useState(false);
  const [addressModalOpen, setAddressModalOpen] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState(null);
  const [addressForm, setAddressForm] = useState(EMPTY_ADDRESS);
  const [savingAddress, setSavingAddress] = useState(false);
  const [deleteTargetAddress, setDeleteTargetAddress] = useState(null);
  const [deletingAddress, setDeletingAddress] = useState(false);

  const fetchOrders = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      setLoadingOrders(true);
      const res = await ordersAPI.getMyOrders({ page: 1, limit: 20 });
      const list = res?.data?.data?.items || res?.data?.items || res?.data?.data || [];
      setOrders(Array.isArray(list) ? list : []);
    } catch {
      setOrders([]);
    } finally {
      setLoadingOrders(false);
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
    fetchOrders();
    fetchAddresses();
  }, [isAuthenticated, fetchOrders, fetchAddresses]);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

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

  const handleDownloadInvoice = async (order) => {
    try {
      const res = await ordersAPI.downloadInvoice(order._id);
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `invoice-${order.orderNumber || order._id}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Invoice is not available yet');
    }
  };

  const fullName =
    [user?.profile?.firstName, user?.profile?.lastName].filter(Boolean).join(' ') ||
    'Valued Customer';
  const initials = (user?.profile?.firstName || user?.auth?.email || 'U').charAt(0).toUpperCase();

  return (
    <div className="frontend-b flex flex-col min-h-screen">
      <Header storeSettings={storeSettings} />

      <main className="flex-1 bg-[#faf9ff] py-8 sm:py-10">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-10 space-y-6">
          {/* Top Account Header */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#eceaf6] bg-white p-5 sm:p-6 shadow-2xs">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[#dcd7f3] bg-[#f4f2ff] text-xl font-bold text-[#241b52]">
                {initials}
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#6f57d2]">
                  My Account
                </p>
                <h1 className="text-lg sm:text-xl font-semibold text-[#241b52]">{fullName}</h1>
                {user?.auth?.email && (
                  <p className="text-xs text-[#5a527a]">{user.auth.email}</p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                logout();
                navigate('/');
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-[#f7d6d3] bg-[#fdf2f1] px-4 py-2 text-xs font-semibold text-[#c2413a] hover:bg-[#fae6e4] transition cursor-pointer"
            >
              <HiOutlineLogout className="h-4 w-4" />
              Sign Out
            </button>
          </div>

          {/* Navigation Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'account', label: 'My Account & Orders', icon: HiOutlineUser },
              { id: 'orders', label: `Orders (${orders.length})`, icon: HiOutlineCube },
              { id: 'addresses', label: `Addresses (${addresses.length})`, icon: HiOutlineLocationMarker },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTab(tab.id)}
                  className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition cursor-pointer ${
                    active
                      ? 'bg-[#241b52] text-white shadow-xs'
                      : 'border border-[#dcd7f3] bg-white text-[#241b52] hover:border-[#6f57d2]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Account Overview + Profile Editor */}
          {activeTab === 'account' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <form
                onSubmit={handleSaveProfile}
                className="lg:col-span-7 rounded-2xl border border-[#eceaf6] bg-white p-5 sm:p-6 shadow-2xs space-y-4"
              >
                <h2 className="text-sm font-semibold text-[#241b52]">Profile Details</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-[11px] font-medium text-[#5a527a] mb-1">
                      First Name
                    </label>
                    <input
                      type="text"
                      value={profileForm.firstName}
                      onChange={(e) => setProfileForm((p) => ({ ...p, firstName: e.target.value }))}
                      className="w-full h-10 rounded-xl border border-[#dcd7f3] px-3 text-xs text-[#241b52] focus:border-[#6f57d2] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[#5a527a] mb-1">
                      Last Name
                    </label>
                    <input
                      type="text"
                      value={profileForm.lastName}
                      onChange={(e) => setProfileForm((p) => ({ ...p, lastName: e.target.value }))}
                      className="w-full h-10 rounded-xl border border-[#dcd7f3] px-3 text-xs text-[#241b52] focus:border-[#6f57d2] focus:outline-none"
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
                      inputClassName="!text-xs !text-[#241b52]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[#5a527a] mb-1">
                      City / Location
                    </label>
                    <input
                      type="text"
                      value={profileForm.location}
                      onChange={(e) => setProfileForm((p) => ({ ...p, location: e.target.value }))}
                      className="w-full h-10 rounded-xl border border-[#dcd7f3] px-3 text-xs text-[#241b52] focus:border-[#6f57d2] focus:outline-none"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="rounded-full bg-[#241b52] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#3a2e78] disabled:opacity-50 transition cursor-pointer"
                >
                  {savingProfile ? 'Saving…' : 'Save Changes'}
                </button>
              </form>

              <div className="lg:col-span-5 rounded-2xl border border-[#eceaf6] bg-white p-5 sm:p-6 shadow-2xs space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-[#241b52]">Recent Orders</h2>
                  <button
                    type="button"
                    onClick={() => setTab('orders')}
                    className="text-xs font-semibold text-[#6f57d2] hover:underline cursor-pointer"
                  >
                    View all
                  </button>
                </div>

                {loadingOrders ? (
                  <p className="text-xs text-[#5a527a]">Loading orders…</p>
                ) : orders.length === 0 ? (
                  <div className="rounded-xl bg-[#faf9ff] p-5 text-center space-y-2">
                    <p className="text-xs text-[#5a527a]">You have not placed any orders yet.</p>
                    <Link
                      to="/shop"
                      className="inline-block rounded-full bg-[#241b52] px-4 py-1.5 text-[11px] font-semibold text-white"
                    >
                      Explore Jewellery
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {orders.slice(0, 3).map((ord) => (
                      <div
                        key={ord._id}
                        className="flex items-center justify-between rounded-xl border border-[#eceaf6] p-3 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-[#241b52]">
                            #{ord.orderNumber || String(ord._id).slice(-6).toUpperCase()}
                          </p>
                          <p className="text-[11px] text-[#5a527a]">
                            {formatDateTime(ord.createdAt || ord.meta?.createdAt)}
                          </p>
                        </div>
                        <div className="text-right space-y-1">
                          <p className="font-semibold text-[#241b52]">
                            {formatInr(ord.pricing?.total ?? ord.totalAmount ?? ord.total ?? 0)}
                          </p>
                          <span
                            className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-semibold capitalize ${getOrderStatusStyle(
                              ord.status || ord.orderStatus
                            )}`}
                          >
                            {ord.status || ord.orderStatus || 'pending'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Orders Tab */}
          {activeTab === 'orders' && (
            <div className="rounded-2xl border border-[#eceaf6] bg-white p-5 sm:p-6 shadow-2xs space-y-4">
              <h2 className="text-sm font-semibold text-[#241b52]">My Orders</h2>
              {loadingOrders ? (
                <p className="text-xs text-[#5a527a]">Loading orders…</p>
              ) : orders.length === 0 ? (
                <div className="rounded-xl bg-[#faf9ff] py-12 text-center space-y-3">
                  <HiOutlineCube className="mx-auto h-8 w-8 text-[#8d86aa]" />
                  <p className="text-xs text-[#5a527a]">No orders placed yet.</p>
                  <Link
                    to="/shop"
                    className="inline-block rounded-full bg-[#241b52] px-5 py-2 text-xs font-semibold text-white"
                  >
                    Start Shopping
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {orders.map((ord) => (
                    <div
                      key={ord._id}
                      className="rounded-2xl border border-[#eceaf6] p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#eceaf6] pb-3">
                        <div>
                          <p className="text-xs font-semibold text-[#241b52]">
                            Order #{ord.orderNumber || String(ord._id).slice(-6).toUpperCase()}
                          </p>
                          <p className="text-[11px] text-[#5a527a]">
                            Placed on {formatDateTime(ord.createdAt || ord.meta?.createdAt)}
                          </p>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[10.5px] font-semibold capitalize ${getOrderStatusStyle(
                              ord.status || ord.orderStatus
                            )}`}
                          >
                            {ord.status || ord.orderStatus || 'pending'}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleDownloadInvoice(ord)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#dcd7f3] px-2.5 py-1 text-[11px] font-medium text-[#241b52] hover:bg-[#f7f5ff] cursor-pointer"
                          >
                            <HiOutlineDocumentText className="h-3.5 w-3.5 text-[#6f57d2]" />
                            Invoice
                          </button>
                        </div>
                      </div>

                      <div className="space-y-2">
                        {(ord.items || []).map((item, idx) => (
                          <div key={idx} className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 sm:gap-3 text-xs">
                            <div className="flex items-center gap-3 min-w-0">
                              {item.image && (
                                <img
                                  src={item.image}
                                  alt={item.title || item.name}
                                  className="h-11 w-11 rounded-lg border border-[#eceaf6] object-cover shrink-0"
                                />
                              )}
                              <div className="min-w-0">
                                <p className="truncate font-medium text-[#241b52]">
                                  {item.title || item.name || item.refId?.basicInfo?.title || 'Jewellery Item'}
                                </p>
                                <p className="text-[11px] text-[#5a527a]">
                                  Qty: {item.quantity || 1}
                                  {item.selectedMetal ? ` · ${item.selectedMetal}` : ''}
                                  {item.selectedSize ? ` · Size ${item.selectedSize}` : ''}
                                </p>
                              </div>
                            </div>
                            <p className="font-semibold text-[#241b52] shrink-0">
                              {formatInr(item.totalItemPrice ?? item.price ?? 0)}
                            </p>
                          </div>
                        ))}
                      </div>

                      <div className="flex justify-end border-t border-[#eceaf6] pt-2 text-xs font-semibold text-[#241b52]">
                        Total: {formatInr(ord.pricing?.total ?? ord.totalAmount ?? ord.total ?? 0)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Addresses Tab */}
          {activeTab === 'addresses' && (
            <div className="rounded-2xl border border-[#eceaf6] bg-white p-5 sm:p-6 shadow-2xs space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-sm font-semibold text-[#241b52]">Saved Addresses</h2>
                <button
                  type="button"
                  onClick={openNewAddressModal}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#241b52] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3a2e78] transition cursor-pointer"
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
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#241b52]">
                              <TypeIcon className="h-4 w-4 text-[#6f57d2]" />
                              {a.type || 'Home'}
                            </span>
                            {isDefault && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#f4f2ff] px-2.5 py-0.5 text-[10px] font-semibold text-[#6f57d2]">
                                <HiOutlineCheck className="h-3 w-3" />
                                Default
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#241b52] leading-relaxed">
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
                            className="inline-flex items-center gap-1 rounded-lg border border-[#dcd7f3] px-2.5 py-1 text-[11px] font-medium text-[#241b52] hover:bg-[#f7f5ff] cursor-pointer"
                          >
                            <HiOutlinePencilAlt className="h-3.5 w-3.5" />
                            Edit
                          </button>
                          {!isDefault && (
                            <button
                              type="button"
                              onClick={() => handleSetDefaultAddress(addr._id)}
                              className="rounded-lg border border-[#dcd7f3] px-2.5 py-1 text-[11px] font-medium text-[#6f57d2] hover:bg-[#f7f5ff] cursor-pointer"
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
        </div>
      </main>

      <Footer storeSettings={storeSettings} />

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
              <h3 className="text-sm font-semibold text-[#241b52]">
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
                            ? 'border-[#241b52] bg-[#241b52] text-white shadow-2xs'
                            : 'border-[#dcd7f3] bg-white text-[#241b52] hover:border-[#6f57d2]'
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
                  inputClassName="!text-xs !text-[#241b52]"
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
                  className="w-full h-10 rounded-xl border border-[#dcd7f3] px-3 text-xs text-[#241b52]"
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
                    className="w-full h-10 rounded-xl border border-[#dcd7f3] px-3 text-xs text-[#241b52]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#5a527a] mb-1">State *</label>
                  <input
                    type="text"
                    required
                    value={addressForm.state}
                    onChange={(e) => setAddressForm((p) => ({ ...p, state: e.target.value }))}
                    className="w-full h-10 rounded-xl border border-[#dcd7f3] px-3 text-xs text-[#241b52]"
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
                    className="w-full h-10 rounded-xl border border-[#dcd7f3] px-3 text-xs text-[#241b52]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#5a527a] mb-1">Country</label>
                  <input
                    type="text"
                    value={addressForm.country}
                    onChange={(e) => setAddressForm((p) => ({ ...p, country: e.target.value }))}
                    className="w-full h-10 rounded-xl border border-[#dcd7f3] px-3 text-xs text-[#241b52]"
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2.5 text-xs font-medium text-[#241b52] pt-1 cursor-pointer select-none">
                <span className="relative flex h-4 w-4 items-center justify-center">
                  <input
                    type="checkbox"
                    checked={addressForm.isDefault}
                    onChange={(e) => setAddressForm((p) => ({ ...p, isDefault: e.target.checked }))}
                    className="peer sr-only"
                  />
                  <span className="flex h-4 w-4 items-center justify-center rounded-[5px] border border-[#cfc8ef] bg-white transition peer-checked:border-[#241b52] peer-checked:bg-[#241b52] peer-focus-visible:ring-2 peer-focus-visible:ring-[#6f57d2]/35">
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
                  className="rounded-full border border-[#dcd7f3] px-4 py-2 text-xs font-medium text-[#241b52] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingAddress}
                  className="rounded-full bg-[#241b52] px-5 py-2 text-xs font-semibold text-white hover:bg-[#3a2e78] disabled:opacity-50 cursor-pointer"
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
                  <h3 className="text-sm font-semibold text-[#241b52]">Delete Address?</h3>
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
                <div className="rounded-xl border border-[#eceaf6] bg-[#faf9ff] px-3.5 py-2.5 text-xs text-[#241b52]">
                  <span className="font-semibold uppercase text-[10px] tracking-wider text-[#6f57d2] block mb-0.5">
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
                className="rounded-full border border-[#dcd7f3] px-4 py-2 text-xs font-medium text-[#241b52] hover:bg-[#f7f5ff] cursor-pointer disabled:opacity-50"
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
