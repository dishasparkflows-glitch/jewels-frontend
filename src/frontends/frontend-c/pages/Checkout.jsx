import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  HiChevronDown,
  HiOutlineArrowRight,
  HiOutlineCheck,
  HiOutlineCreditCard,
  HiOutlineCube,
  HiOutlineExclamationCircle,
  HiOutlineHome,
  HiOutlineInformationCircle,
  HiOutlineLocationMarker,
  HiOutlineLockClosed,
  HiOutlineMail,
  HiOutlineOfficeBuilding,
  HiOutlineShoppingBag,
  HiOutlineTag,
  HiOutlineTrash,
  HiOutlineUser,
  HiSparkles,
  HiX
} from 'react-icons/hi';
import Header from '../components/Header';
import Footer from '../components/Footer';
import SEO from '../../../shared/components/SEO';
import StateSelect from '../components/StateSelect';
import PhoneInput from '../../../shared/components/PhoneInput';
import OtpVerificationModal from '../../../shared/components/OtpVerificationModal';
import {
  addressesAPI,
  cartAPI,
  checkoutAPI
} from '../../../shared/api/services';
import { trackBeginCheckout } from '../../../shared/config/firebase';
import { useAuth } from '../contexts/AuthContext';
import { useCurrency } from '../contexts/CurrencyContext';
import {
  COUPON_STORAGE_KEY,
  computeCartTotals,
  extractCartItemSpecs,
  formatInrExact,
  getRefId
} from '../../../shared/utils/cartSpecs';
import { formatInr } from '../../../shared/utils/media';
import {
  fetchCartSWR,
  invalidateCartCache,
  readCachedCart,
  writeCartCache
} from '../../../shared/utils/storefrontCache';

const INDIAN_STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Delhi',
  'Jammu and Kashmir',
  'Ladakh'
];

const EMPTY_FORM = {
  email: '',
  firstName: '',
  lastName: '',
  addressLine: '',
  apartment: '',
  city: '',
  state: '',
  postalCode: '',
  phone: '',
  countryCode: '+91',
  country: 'India'
};

const unwrapResponse = (res) => res?.data?.data ?? res?.data;

function readGuestCartItems() {
  try {
    const raw = JSON.parse(localStorage.getItem('jewels_cart') || '[]');
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

function readStoredCoupon() {
  try {
    const saved = sessionStorage.getItem(COUPON_STORAGE_KEY);
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
}

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

function submitCCAvenueForm({ gatewayUrl, accessCode, encRequest }) {
  const form = document.createElement('form');
  form.method = 'POST';
  form.action = gatewayUrl;
  form.style.display = 'none';

  const encInput = document.createElement('input');
  encInput.name = 'encRequest';
  encInput.value = encRequest;
  form.appendChild(encInput);

  const accessInput = document.createElement('input');
  accessInput.name = 'access_code';
  accessInput.value = accessCode;
  form.appendChild(accessInput);

  document.body.appendChild(form);
  form.submit();
}

export default function Checkout({ storeSettings }) {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  useCurrency();
  const brandName = String(
    storeSettings?.businessDetails?.companyName || 'NEIRAH'
  ).trim();

  const initialCartData = isAuthenticated ? readCachedCart() : null;
  const initialItems = initialCartData?.items || readGuestCartItems();
  const initialFallbackTotals = computeCartTotals(initialItems);

  const [cart, setCart] = useState(initialItems);
  const [totals, setTotals] = useState(() => ({
    totalItems: initialCartData?.totalItems ?? initialFallbackTotals.totalItems,
    subtotal: initialCartData?.subtotal ?? initialFallbackTotals.subtotal,
    shipping: initialCartData?.shipping ?? initialFallbackTotals.shipping,
    tax: initialCartData?.tax ?? initialFallbackTotals.tax,
    total: initialCartData?.total ?? initialFallbackTotals.total
  }));
  const [loadingCart, setLoadingCart] = useState(
    () => isAuthenticated && !(initialCartData?.items?.length > 0)
  );
  const [busyQtyId, setBusyQtyId] = useState('');

  const [form, setForm] = useState(() => ({
    ...EMPTY_FORM,
    email: user?.auth?.email || '',
    firstName: user?.profile?.firstName || '',
    lastName: user?.profile?.lastName || '',
    phone: user?.profile?.phone || '',
    countryCode: user?.profile?.countryCode || '+91'
  }));

  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [isAddingNewAddress, setIsAddingNewAddress] = useState(false);
  const [savingAddress, setSavingAddress] = useState(false);

  const [paymentMethod, setPaymentMethod] = useState('online');
  const [paymentProvider, setPaymentProvider] = useState('razorpay');
  const [testPhoneNumbers, setTestPhoneNumbers] = useState([]);
  const [codFee, setCodFee] = useState(null);

  const [couponCode, setCouponCode] = useState(
    () => readStoredCoupon()?.coupon?.code || ''
  );
  const [appliedCoupon, setAppliedCoupon] = useState(() => readStoredCoupon());
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [devOtp, setDevOtp] = useState('');
  const [isSendingOtp, setIsSendingOtp] = useState(false);

  const addressesListRef = useRef(null);
  const [canScrollAddresses, setCanScrollAddresses] = useState(false);

  const applyCartState = useCallback((nextItems, serverTotals = null) => {
    const safeList = Array.isArray(nextItems) ? nextItems : [];
    const fallback = computeCartTotals(safeList);
    const resolved = {
      totalItems: serverTotals?.totalItems ?? fallback.totalItems,
      subtotal: serverTotals?.subtotal ?? fallback.subtotal,
      shipping: serverTotals?.shipping ?? fallback.shipping,
      tax: serverTotals?.tax ?? fallback.tax,
      total: serverTotals?.total ?? fallback.total
    };
    setCart(safeList);
    setTotals(resolved);
    writeCartCache({ items: safeList, ...resolved });
    window.dispatchEvent(
      new CustomEvent('cart:updated', {
        detail: { totalItems: resolved.totalItems }
      })
    );
  }, []);

  const clearCompletedOrderCart = useCallback(async () => {
    if (isAuthenticated) {
      try {
        await cartAPI.clear();
      } catch {
        // Backend order creation clears the cart server-side too; ignore transient cleanup errors.
      }
      invalidateCartCache();
    }
    try {
      sessionStorage.removeItem(COUPON_STORAGE_KEY);
      localStorage.removeItem('jewels_cart');
    } catch {
      // ignore storage errors
    }
    applyCartState([]);
  }, [isAuthenticated, applyCartState]);

  useEffect(() => {
    if (!isAuthenticated) {
      setLoadingCart(false);
      return undefined;
    }
    let active = true;
    fetchCartSWR({ force: true })
      .then((data) => {
        if (!active) return;
        const serverItems = Array.isArray(data?.items) ? data.items : [];
        applyCartState(serverItems, {
          totalItems: data?.totalItems ?? serverItems.length,
          subtotal: data?.subtotal,
          shipping: data?.shipping,
          tax: data?.tax,
          total: data?.total
        });
      })
      .catch(() => {
        if (active && !(initialCartData?.items?.length > 0)) {
          toast.error('Could not load your shopping bag');
        }
      })
      .finally(() => {
        if (active) setLoadingCart(false);
      });
    return () => {
      active = false;
    };
  }, [isAuthenticated, applyCartState]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (cart.length > 0) {
      trackBeginCheckout(cart, totals.total);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    checkoutAPI
      .getPaymentConfig()
      .then((response) => {
        const config = unwrapResponse(response);
        if (config?.defaultProvider) {
          setPaymentProvider(config.defaultProvider);
        }
        if (Array.isArray(config?.testPhoneNumbers)) {
          setTestPhoneNumbers(config.testPhoneNumbers);
        }
      })
      .catch(() => {
        // Keep default payment provider cleanly.
      });
  }, []);

  useEffect(() => {
    if (!user) return;
    setForm((current) => ({
      ...current,
      email: current.email || user.auth?.email || '',
      firstName: current.firstName || user.profile?.firstName || '',
      lastName: current.lastName || user.profile?.lastName || '',
      phone: current.phone || user.profile?.phone || '',
      countryCode: current.countryCode || user.profile?.countryCode || '+91'
    }));
  }, [user]);

  const applySavedAddress = useCallback(
    (addressItem) => {
      const addr = addressItem?.address || addressItem || {};
      const fallbackName =
        `${user?.profile?.firstName || ''} ${user?.profile?.lastName || ''}`.trim();
      const [firstName = '', ...rest] = (addressItem?.fullName || fallbackName)
        .trim()
        .split(/\s+/);
      setForm((current) => ({
        ...current,
        firstName: addressItem?.firstName || firstName || current.firstName,
        lastName: addressItem?.lastName || rest.join(' ') || current.lastName,
        addressLine: addr.addressLine || addr.street || '',
        apartment: addr.street || '',
        city: addr.city || '',
        state: addr.state || '',
        postalCode: addr.pincode || addr.postalCode || '',
        phone: addr.phone || current.phone,
        countryCode: addr.countryCode || current.countryCode || '+91',
        country: addr.country || current.country || 'India'
      }));
    },
    [user]
  );

  useEffect(() => {
    const hasAuth =
      isAuthenticated ||
      Boolean(user) ||
      Boolean(localStorage.getItem('token'));
    if (!hasAuth) return undefined;
    let active = true;
    checkoutAPI
      .getAddresses()
      .then((response) => {
        const data = unwrapResponse(response);
        const list = Array.isArray(data) ? data : data?.items || [];
        if (!active || list.length === 0) return;
        setAddresses(list);
        const preferred =
          list.find(
            (a) =>
              a.defaults?.isShippingDefault ||
              a.defaults?.isDefault ||
              a.isShippingDefault ||
              a.isDefault
          ) || list[0];
        if (preferred) {
          setSelectedAddressId(String(preferred._id));
          applySavedAddress(preferred);
        }
      })
      .catch(() => {
        // Guest checkout remains available when saved addresses cannot load.
      });
    return () => {
      active = false;
    };
  }, [isAuthenticated, user, applySavedAddress]);

  const checkAddressesScroll = useCallback(() => {
    const el = addressesListRef.current;
    if (!el) return;
    setCanScrollAddresses(
      el.scrollHeight - el.scrollTop - el.clientHeight > 15
    );
  }, []);

  useEffect(() => {
    checkAddressesScroll();
    const timer = window.setTimeout(checkAddressesScroll, 250);
    window.addEventListener('resize', checkAddressesScroll);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('resize', checkAddressesScroll);
    };
  }, [addresses, isAddingNewAddress, checkAddressesScroll]);

  const discountAmount = useMemo(() => {
    if (!appliedCoupon) return 0;
    if (appliedCoupon.discountAmount != null) {
      return Math.min(
        Number(appliedCoupon.discountAmount) || 0,
        totals.subtotal
      );
    }
    const type = appliedCoupon.discount?.type || 'Percentage';
    const val = Number(appliedCoupon.discount?.value || 0);
    if (type === 'Percentage') {
      return Math.round((totals.subtotal * val) / 100);
    }
    return Math.min(val, totals.subtotal);
  }, [appliedCoupon, totals.subtotal]);

  useEffect(() => {
    if (
      appliedCoupon?.discount?.minimumOrderAmount &&
      totals.subtotal > 0 &&
      totals.subtotal < appliedCoupon.discount.minimumOrderAmount
    ) {
      setAppliedCoupon(null);
      setCouponCode('');
      try {
        sessionStorage.removeItem(COUPON_STORAGE_KEY);
      } catch {
        // ignore
      }
      toast.error(
        `Coupon removed: minimum order of ${formatInr(appliedCoupon.discount.minimumOrderAmount)} required`
      );
    }
  }, [totals.subtotal, appliedCoupon]);

  const calculatedTotal = useMemo(() => {
    const base = Number(
      totals.total || totals.subtotal + totals.shipping + totals.tax
    );
    return Math.max(0, base - discountAmount);
  }, [totals, discountAmount]);

  const isTestUser = useMemo(() => {
    const rawEnvPhones = import.meta.env.VITE_TEST_PAYMENT_PHONE_NUMBERS;
    let envPhones = [];
    if (rawEnvPhones) {
      try {
        const trimmed = String(rawEnvPhones).trim();
        envPhones = trimmed.startsWith('[')
          ? JSON.parse(trimmed)
          : trimmed.split(',');
      } catch {
        envPhones = String(rawEnvPhones).split(',');
      }
    }
    const normalizedList = [...testPhoneNumbers, ...envPhones]
      .map((p) =>
        String(p)
          .replace(/[^0-9]/g, '')
          .slice(-10)
      )
      .filter(Boolean);
    if (normalizedList.length === 0) return false;
    const userPhone = String(user?.profile?.phone || form.phone || '')
      .replace(/[^0-9]/g, '')
      .slice(-10);
    return Boolean(userPhone && normalizedList.includes(userPhone));
  }, [testPhoneNumbers, user, form.phone]);

  const finalTotal = isTestUser && calculatedTotal > 0 ? 1 : calculatedTotal;
  const totalQuantity = cart.reduce(
    (sum, item) => sum + Number(item?.quantity || 1),
    0
  );
  const codDueNow =
    isTestUser && finalTotal > 0
      ? codFee?.isAvailable
        ? 1
        : 0
      : Math.min(finalTotal, Number(codFee?.calculatedCharge || 0));
  const codRemaining = Math.max(0, finalTotal - codDueNow);
  const paymentAmount = useMemo(
    () => Math.round(finalTotal * 100) / 100,
    [finalTotal]
  );

  const loadCodFee = useCallback(
    async (silent = false) => {
      try {
        const evalAmount = Math.max(0, calculatedTotal || paymentAmount);
        const data = unwrapResponse(
          await checkoutAPI.calculateCodFee(evalAmount)
        );
        if (!data?.isAvailable) {
          setCodFee(null);
          if (!silent) {
            setPaymentMethod('online');
            toast.error(
              data?.message ||
                'Cash on delivery is not available for this order.'
            );
          }
          return;
        }
        setCodFee(data);
      } catch (err) {
        setCodFee(null);
        if (!silent) {
          setPaymentMethod('online');
          toast.error(
            err?.response?.data?.message ||
              'Could not verify cash on delivery availability.'
          );
        }
      }
    },
    [calculatedTotal, paymentAmount]
  );

  useEffect(() => {
    if (calculatedTotal > 0 || paymentAmount > 0) {
      loadCodFee(true);
    }
  }, [calculatedTotal, paymentAmount, loadCodFee]);

  const handleQuantityChange = async (item, nextQty) => {
    const refId = getRefId(item);
    if (!refId || nextQty < 1 || busyQtyId === refId) return;

    const prevItems = cart;
    const optimistic = prevItems.map((it) => {
      if (getRefId(it) !== refId) return it;
      const unitPrice = Number(it?.price) || 0;
      return {
        ...it,
        quantity: nextQty,
        totalItemPrice: unitPrice * nextQty
      };
    });
    applyCartState(optimistic);

    if (!isAuthenticated) return;
    setBusyQtyId(refId);
    try {
      await cartAPI.updateQuantity(refId, nextQty);
      invalidateCartCache();
      const fresh = await fetchCartSWR({ force: true });
      if (Array.isArray(fresh?.items)) {
        applyCartState(fresh.items, {
          totalItems: fresh?.totalItems ?? fresh.items.length,
          subtotal: fresh?.subtotal,
          shipping: fresh?.shipping,
          tax: fresh?.tax,
          total: fresh?.total
        });
      }
    } catch {
      applyCartState(prevItems);
      toast.error('Could not update quantity');
    } finally {
      setBusyQtyId('');
    }
  };

  const handleRemoveCartItem = async (item) => {
    const refId = getRefId(item);
    if (!refId || busyQtyId === refId) return;

    const prevItems = cart;
    const nextItems = prevItems.filter((it) => getRefId(it) !== refId);
    applyCartState(nextItems);

    if (!isAuthenticated) {
      toast.success('Item removed from shopping bag');
      return;
    }

    setBusyQtyId(refId);
    try {
      await cartAPI.remove(refId);
      invalidateCartCache();
      const fresh = await fetchCartSWR({ force: true });
      if (Array.isArray(fresh?.items)) {
        applyCartState(fresh.items, {
          totalItems: fresh?.totalItems ?? fresh.items.length,
          subtotal: fresh?.subtotal,
          shipping: fresh?.shipping,
          tax: fresh?.tax,
          total: fresh?.total
        });
      }
      toast.success('Item removed from shopping bag');
    } catch {
      applyCartState(prevItems);
      toast.error('Could not remove item');
    } finally {
      setBusyQtyId('');
    }
  };

  const handleApplyCoupon = async (e) => {
    if (e?.preventDefault) e.preventDefault();
    const code = couponCode.trim();
    if (!code) {
      setCouponError('Please enter a coupon code.');
      toast.error('Enter a coupon code first.');
      return;
    }

    setCouponError('');
    setCouponLoading(true);
    try {
      const data = unwrapResponse(
        await checkoutAPI.validateCoupon(code, totals.subtotal, cart)
      );
      setAppliedCoupon(data);
      setCouponCode(data?.coupon?.code || code.toUpperCase());
      try {
        sessionStorage.setItem(COUPON_STORAGE_KEY, JSON.stringify(data));
      } catch {
        // ignore
      }
      toast.success('Coupon applied successfully.');
    } catch (err) {
      setAppliedCoupon(null);
      try {
        sessionStorage.removeItem(COUPON_STORAGE_KEY);
      } catch {
        // ignore
      }
      const msg = err?.response?.data?.message || 'Invalid coupon code';
      setCouponError(msg);
      toast.error(msg);
    } finally {
      setCouponLoading(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponCode('');
    setCouponError('');
    try {
      sessionStorage.removeItem(COUPON_STORAGE_KEY);
    } catch {
      // ignore
    }
    toast.success('Coupon removed');
  };

  const handleSaveNewAddress = async () => {
    if (
      !form.addressLine.trim() ||
      !form.city.trim() ||
      !form.state.trim() ||
      !form.postalCode.trim()
    ) {
      toast.error(
        'Please enter complete address line, city, state and PIN code'
      );
      return;
    }
    setSavingAddress(true);
    try {
      const payload = {
        address: {
          type: 'home',
          phone: form.phone || '',
          countryCode: form.countryCode || '+91',
          addressLine: form.addressLine.trim(),
          street: form.apartment.trim(),
          city: form.city.trim(),
          state: form.state.trim(),
          pincode: form.postalCode.trim(),
          country: form.country || 'India'
        },
        defaults: {
          isDefault: addresses.length === 0,
          isShippingDefault: addresses.length === 0
        }
      };
      await addressesAPI.create(payload);
      const res = await addressesAPI.getAll();
      const data = unwrapResponse(res);
      const updated = Array.isArray(data) ? data : data?.items || [];
      setAddresses(updated);
      if (updated.length > 0) {
        setSelectedAddressId(String(updated[0]._id));
      }
      setIsAddingNewAddress(false);
      toast.success('Address saved to your address book!');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not save address');
    } finally {
      setSavingAddress(false);
    }
  };

  const handleUseLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser');
      return;
    }
    toast.loading('Detecting your location...', { id: 'fb-geo-loc' });
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`
          );
          const data = await res.json();
          const addr = data?.address || {};
          setForm((prev) => ({
            ...prev,
            addressLine:
              [addr.road, addr.suburb, addr.neighbourhood]
                .filter(Boolean)
                .join(', ') || prev.addressLine,
            city:
              addr.city ||
              addr.town ||
              addr.village ||
              addr.county ||
              prev.city,
            state: addr.state || prev.state,
            postalCode: addr.postcode || prev.postalCode
          }));
          setIsAddingNewAddress(true);
          toast.success('Location detected and filled', { id: 'fb-geo-loc' });
        } catch {
          toast.error('Could not fill address from your location', {
            id: 'fb-geo-loc'
          });
        }
      },
      () => {
        toast.error('Please allow location access to auto-fill address', {
          id: 'fb-geo-loc'
        });
      }
    );
  };

  const proceedWithOrderPlacement = async (verifyResult = null) => {
    setSubmitting(true);
    const toastId = toast.loading('Creating your order...');

    try {
      const orderPayload = {
        shippingAddress: {
          firstName: form.firstName,
          lastName: form.lastName,
          fullName: `${form.firstName} ${form.lastName}`.trim(),
          email: form.email,
          phone: form.phone,
          countryCode: form.countryCode || '+91',
          addressLine: form.addressLine,
          apartment: form.apartment,
          city: form.city,
          state: form.state,
          postalCode: form.postalCode,
          country: form.country || 'India'
        },
        couponCode:
          appliedCoupon?.coupon?.code || couponCode.trim() || undefined,
        paymentMethod,
        paymentProvider,
        otpVerificationToken: verifyResult?.verificationToken,
        isPhoneVerified: true,
        items: cart.map((item) => ({
          refId: getRefId(item),
          itemType: 'product',
          title: item.title || item.name,
          sku: item.sku || item.basicInfo?.sku || '',
          price: item.price,
          quantity: item.quantity,
          totalItemPrice:
            (Number(item.price) || 0) * (Number(item.quantity) || 1),
          selectedMetal: item.selectedMetal,
          selectedSize: item.selectedSize,
          selectedAttributes: item.selectedAttributes
        }))
      };

      const data = unwrapResponse(await checkoutAPI.createOrder(orderPayload));
      const order = data?.order;
      const payment = data?.payment;
      const accessToken = data?.accessToken;
      const tokenQuery = accessToken
        ? `&token=${encodeURIComponent(accessToken)}`
        : '';

      if (!order) {
        throw new Error('Could not create order.');
      }

      const successUrl = `/order-success?orderId=${order._id}&orderNumber=${order.orderNumber}${tokenQuery}`;

      if (
        !payment ||
        (paymentMethod === 'cod' && (!codFee || codDueNow === 0))
      ) {
        toast.success('Order placed successfully!', { id: toastId });
        await clearCompletedOrderCart();
        navigate(successUrl);
        return;
      }

      if (payment.provider === 'ccavenue') {
        toast.loading('Redirecting to CCAvenue secure gateway...', {
          id: toastId
        });
        submitCCAvenueForm({
          gatewayUrl: payment.gatewayUrl,
          accessCode: payment.accessCode,
          encRequest: payment.encRequest
        });
        return;
      }

      if (payment.provider === 'razorpay') {
        const isLoaded = await loadRazorpayScript();
        if (!isLoaded) {
          toast.error(
            'Unable to load Razorpay SDK. Please check your internet connection.',
            {
              id: toastId
            }
          );
          setSubmitting(false);
          return;
        }

        toast.dismiss(toastId);

        const rzp = new window.Razorpay({
          key: payment.keyId,
          amount: Math.round(Number(payment.amount) * 100),
          currency: payment.currency || 'INR',
          name: brandName,
          description: `Order #${order.orderNumber}`,
          order_id: payment.gatewayOrderId,
          prefill: {
            name: `${form.firstName} ${form.lastName}`.trim(),
            email: form.email,
            contact: `${form.countryCode || '+91'}${form.phone}`.replace(
              /[^0-9]/g,
              ''
            )
          },
          theme: {
            color: '#2c2c54'
          },
          handler: async (resp) => {
            const verifyToast = toast.loading('Confirming payment...');
            try {
              await checkoutAPI.verifyRazorpay({
                orderId: order._id,
                orderNumber: order.orderNumber,
                razorpayOrderId: resp.razorpay_order_id,
                razorpayPaymentId: resp.razorpay_payment_id,
                razorpaySignature: resp.razorpay_signature
              });
              toast.success('Payment verified successfully!', {
                id: verifyToast
              });
              await clearCompletedOrderCart();
              navigate(successUrl);
            } catch (err) {
              toast.error(
                err?.response?.data?.message || 'Payment verification failed',
                {
                  id: verifyToast
                }
              );
              navigate(
                `/order-failed?orderNumber=${encodeURIComponent(order.orderNumber)}&error=${encodeURIComponent(
                  err?.response?.data?.message ||
                    'Payment verification could not be completed.'
                )}`
              );
            } finally {
              setSubmitting(false);
            }
          },
          modal: {
            ondismiss: () => {
              toast.error('Payment cancelled or incomplete.');
              setSubmitting(false);
            }
          }
        });

        rzp.open();
        return;
      }

      toast.success('Order placed successfully!', { id: toastId });
      await clearCompletedOrderCart();
      navigate(successUrl);
    } catch (err) {
      toast.error(
        err?.response?.data?.message ||
          err.message ||
          'Failed to place order. Please try again.',
        { id: toastId }
      );
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (
      !form.email ||
      !form.phone ||
      !form.addressLine ||
      !form.city ||
      !form.state ||
      !form.postalCode
    ) {
      toast.error('Please fill in all required contact and delivery details.');
      return;
    }

    const cleanPhone = String(form.phone || '').replace(/\D/g, '');
    if (cleanPhone.length < 10) {
      toast.error('Please enter a valid 10-digit mobile number.');
      return;
    }

    const isOrderOtpEnabled =
      storeSettings?.featureFlags?.enableOrderOtp !== false;
    if (!isOrderOtpEnabled) {
      proceedWithOrderPlacement(null);
      return;
    }

    setIsSendingOtp(true);
    const otpToast = toast.loading('Sending verification code...');
    try {
      const resp = await checkoutAPI.sendOtp(
        form.phone,
        'order_verification',
        form.countryCode || '+91'
      );
      const resData = unwrapResponse(resp);
      toast.dismiss(otpToast);
      if (resData?.devOtp) {
        setDevOtp(resData.devOtp);
      }
      setShowOtpModal(true);
    } catch (err) {
      toast.error(
        err?.response?.data?.message || 'Failed to send OTP. Please try again.',
        {
          id: otpToast
        }
      );
    } finally {
      setIsSendingOtp(false);
    }
  };

  const updateField = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const inputClass =
    'h-11 w-full rounded-xl border border-[#dcd7f3] bg-white pl-10 pr-3.5 text-sm text-[#2c2c54] placeholder:text-[#8b84a8] focus:border-[#2c2c54] focus:ring-2 focus:ring-[#2c2c54]/15 focus:outline-none transition';

  return (
    <div className="frontend-c flex min-h-screen flex-col bg-[#faf9ff]">
      <SEO
        storeSettings={storeSettings}
        title="Secure Luxury Checkout"
        noindex
      />
      <Header storeSettings={storeSettings} />

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
        {loadingCart ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
            <div className="lg:col-span-7 space-y-5">
              <div className="h-36 animate-pulse rounded-2xl bg-[#f2f0fa]/60" />
              <div className="h-64 animate-pulse rounded-2xl bg-[#f2f0fa]/60" />
              <div className="h-44 animate-pulse rounded-2xl bg-[#f2f0fa]/60" />
            </div>
            <div className="lg:col-span-5 h-[460px] animate-pulse rounded-2xl bg-[#f2f0fa]/60" />
          </div>
        ) : cart.length === 0 ? (
          <div className="mx-auto max-w-xl rounded-3xl border border-[#eceaf6] bg-white px-6 py-16 text-center shadow-2xs">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-[#dcd7f3] bg-[#f2f0fa] text-[#2c2c54]">
              <HiOutlineLockClosed className="h-7 w-7" />
            </div>
            <h2 className="fb-brand-font text-2xl font-medium text-[#2c2c54]">
              Your shopping bag is empty
            </h2>
            <p className="mt-2.5 text-sm text-[#5a527a] leading-relaxed">
              Explore our certified diamond, gold, and silver creations to add
              pieces before checking out.
            </p>
            <Link
              to="/shop"
              className="mt-7 inline-flex h-11 items-center justify-center rounded-full bg-[#2c2c54] px-7 text-xs font-semibold uppercase tracking-[0.18em] text-white hover:bg-[#2c2c54] transition shadow-xs"
            >
              Continue Shopping
            </Link>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 xl:gap-8"
          >
            {/* ─── Left Column: Modular Luxury Step Cards ─── */}
            <div className="lg:col-span-7 space-y-5">
              {/* STEP 01: Contact Information */}
              <section className="rounded-2xl border border-[#eceaf6] bg-white p-5 sm:p-6 shadow-2xs space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#dcd7f3] bg-[#f4f2ff] text-[#2c2c54]">
                      <HiOutlineUser className="h-5 w-5" />
                    </span>
                    <div>
                      <h2 className="text-base sm:text-lg font-semibold tracking-tight leading-snug text-[#2c2c54]">
                        Contact Information
                      </h2>
                      <p className="text-xs text-[#5a527a]">
                        Order tracking and invoice details will be sent to this
                        email.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="relative">
                  <HiOutlineMail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#2c2c54]" />
                  <input
                    type="email"
                    autoComplete="email"
                    placeholder="Email Address *"
                    value={form.email}
                    onChange={updateField('email')}
                    required
                    className={inputClass}
                  />
                </div>
              </section>

              {/* STEP 02: Delivery Destination */}
              <section className="rounded-2xl border border-[#eceaf6] bg-white p-5 sm:p-6 shadow-2xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#dcd7f3] bg-[#f4f2ff] text-[#2c2c54]">
                      <HiOutlineLocationMarker className="h-5 w-5" />
                    </span>
                    <div>
                      <h2 className="text-base sm:text-lg font-semibold tracking-tight leading-snug text-[#2c2c54]">
                        Delivery Address
                      </h2>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {(addresses.length === 0 || isAddingNewAddress) && (
                      <>
                        <button
                          type="button"
                          onClick={handleUseLocation}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#dcd7f3] bg-[#f4f2ff] px-3.5 py-1.5 text-xs font-semibold text-[#2c2c54] hover:bg-[#f2f0fa] transition cursor-pointer"
                        >
                          <HiOutlineLocationMarker className="h-3.5 w-3.5 shrink-0" />
                          <span>Use Current Location</span>
                        </button>

                        {isAuthenticated && (
                          <button
                            type="button"
                            onClick={handleSaveNewAddress}
                            disabled={savingAddress}
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#2c2c54] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#352a75] transition disabled:opacity-50 cursor-pointer shadow-2xs"
                          >
                            <HiOutlineCheck className="h-3.5 w-3.5 shrink-0" />
                            <span>
                              {savingAddress
                                ? 'Saving...'
                                : 'Save & Use Address'}
                            </span>
                          </button>
                        )}
                      </>
                    )}

                    {addresses.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          if (isAddingNewAddress) {
                            setIsAddingNewAddress(false);
                            const sel =
                              addresses.find(
                                (a) => String(a._id) === selectedAddressId
                              ) || addresses[0];
                            if (sel) applySavedAddress(sel);
                          } else {
                            setIsAddingNewAddress(true);
                            setForm((prev) => ({
                              ...prev,
                              addressLine: '',
                              apartment: '',
                              city: '',
                              state: '',
                              postalCode: ''
                            }));
                          }
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${
                          isAddingNewAddress
                            ? 'border border-[#dcd7f3] bg-white text-[#2c2c54] hover:bg-[#faf9ff]'
                            : 'bg-[#2c2c54] text-white hover:bg-[#352a75] shadow-2xs'
                        }`}
                      >
                        {isAddingNewAddress ? (
                          <>
                            <HiOutlineHome className="h-3.5 w-3.5" />
                            <span>Saved Addresses</span>
                          </>
                        ) : (
                          <span>+ Add New</span>
                        )}
                      </button>
                    )}
                  </div>
                </div>

                {addresses.length > 0 && !isAddingNewAddress ? (
                  <div className="relative pt-1">
                    <div
                      ref={addressesListRef}
                      onScroll={checkAddressesScroll}
                      className={
                        addresses.length > 4
                          ? 'max-h-[300px] overflow-y-auto pr-1.5 fc-scrollbar'
                          : ''
                      }
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {addresses.map((addressItem) => {
                          const isSelected =
                            selectedAddressId === String(addressItem._id);
                          const addr = addressItem.address || addressItem;
                          const displayName =
                            addressItem.fullName ||
                            `${addressItem.firstName || user?.profile?.firstName || ''} ${
                              addressItem.lastName ||
                              user?.profile?.lastName ||
                              ''
                            }`.trim() ||
                            'Saved Address';
                          const streetLine = [addr.addressLine, addr.street]
                            .filter(Boolean)
                            .join(', ');
                          const localityLine = [
                            addr.city,
                            addr.state,
                            addr.pincode || addr.postalCode
                          ]
                            .filter(Boolean)
                            .join(', ');

                          return (
                            <button
                              key={addressItem._id}
                              type="button"
                              onClick={() => {
                                setSelectedAddressId(String(addressItem._id));
                                applySavedAddress(addressItem);
                              }}
                              className={`text-left rounded-2xl p-4 transition cursor-pointer border ${
                                isSelected
                                  ? 'border-2 border-[#2c2c54] bg-[#faf9ff] ring-2 ring-[#2c2c54]/12'
                                  : 'border-[#eceaf6] bg-white hover:border-[#cfc8ef] hover:bg-[#fcfbff]'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2.5">
                                <div className="min-w-0 flex-1 space-y-1 text-xs text-[#5a527a]">
                                  <p className="font-semibold text-sm text-[#2c2c54] capitalize truncate">
                                    {displayName}
                                  </p>
                                  <p className="leading-relaxed line-clamp-2 break-words">
                                    {streetLine}
                                  </p>
                                  <p className="truncate">{localityLine}</p>
                                  <p className="pt-0.5 font-semibold text-[#2c2c54]">
                                    Ph: {addr.phone || form.phone}
                                  </p>
                                </div>
                                <span
                                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition ${
                                    isSelected
                                      ? 'border-[#2c2c54] bg-[#2c2c54] text-white'
                                      : 'border-[#cfc8ef] bg-white'
                                  }`}
                                >
                                  {isSelected && (
                                    <HiOutlineCheck className="h-3 w-3 stroke-[3]" />
                                  )}
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {addresses.length > 4 && canScrollAddresses && (
                      <div
                        onClick={() =>
                          addressesListRef.current?.scrollBy({
                            top: 150,
                            behavior: 'smooth'
                          })
                        }
                        className="absolute inset-x-0 -bottom-1 flex h-9 cursor-pointer items-end justify-center bg-gradient-to-t from-white via-white/90 to-transparent pb-0.5"
                      >
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#dcd7f3] bg-[#f4f2ff] px-3 py-0.5 text-[10px] font-semibold text-[#2c2c54] shadow-2xs">
                          <span>
                            Scroll for more ({addresses.length} saved)
                          </span>
                          <HiChevronDown className="h-3 w-3" />
                        </span>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3.5 pt-1">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="relative">
                        <HiOutlineUser className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#2c2c54]" />
                        <input
                          type="text"
                          autoComplete="given-name"
                          placeholder="First Name *"
                          value={form.firstName}
                          onChange={updateField('firstName')}
                          required
                          className={inputClass}
                        />
                      </div>
                      <div className="relative">
                        <HiOutlineUser className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#2c2c54]" />
                        <input
                          type="text"
                          autoComplete="family-name"
                          placeholder="Last Name *"
                          value={form.lastName}
                          onChange={updateField('lastName')}
                          required
                          className={inputClass}
                        />
                      </div>
                    </div>

                    <div className="relative">
                      <HiOutlineHome className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#2c2c54]" />
                      <input
                        type="text"
                        autoComplete="address-line1"
                        placeholder="Address (House no, Street, Landmark) *"
                        value={form.addressLine}
                        onChange={updateField('addressLine')}
                        required
                        className={inputClass}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <StateSelect
                        value={form.state}
                        onChange={(val) =>
                          setForm((prev) => ({ ...prev, state: val }))
                        }
                        options={INDIAN_STATES}
                        placeholder="State *"
                      />

                      <div className="relative">
                        <HiOutlineOfficeBuilding className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#2c2c54]" />
                        <input
                          type="text"
                          autoComplete="address-level2"
                          placeholder="City *"
                          value={form.city}
                          onChange={updateField('city')}
                          required
                          className={inputClass}
                        />
                      </div>

                      <div className="relative">
                        <HiOutlineLocationMarker className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#2c2c54]" />
                        <input
                          type="text"
                          autoComplete="postal-code"
                          inputMode="numeric"
                          placeholder="PIN Code *"
                          value={form.postalCode}
                          onChange={updateField('postalCode')}
                          required
                          className={inputClass}
                        />
                      </div>
                    </div>

                    <PhoneInput
                      variant="lavender"
                      size="md"
                      value={form.phone}
                      countryCode={form.countryCode}
                      onChange={(val) =>
                        setForm((prev) => ({ ...prev, phone: val }))
                      }
                      onCountryCodeChange={(code) =>
                        setForm((prev) => ({ ...prev, countryCode: code }))
                      }
                      placeholder="Mobile Number *"
                      required
                      inputClassName="!text-sm !text-[#2c2c54]"
                    />
                  </div>
                )}
              </section>

              {/* STEP 03: Payment Method */}
              <section className="rounded-2xl border border-[#eceaf6] bg-white p-5 sm:p-6 shadow-2xs space-y-4">
                <div className="flex items-center gap-3.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#dcd7f3] bg-[#f4f2ff] text-[#2c2c54]">
                    <HiOutlineCreditCard className="h-5 w-5" />
                  </span>
                  <div>
                    <h2 className="text-base sm:text-lg font-semibold tracking-tight leading-snug text-[#2c2c54]">
                      Payment Method
                    </h2>
                    <p className="text-xs text-[#5a527a]">
                      Select your preferred way to settle this order.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
                  {/* Online Payment */}
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('online')}
                    className={`text-left rounded-2xl p-4 sm:p-5 border transition cursor-pointer flex flex-col justify-between gap-3 ${
                      paymentMethod === 'online'
                        ? 'border-2 border-[#2c2c54] bg-[#faf9ff] ring-2 ring-[#2c2c54]/12'
                        : 'border-[#eceaf6] bg-white hover:border-[#cfc8ef]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#f2f0fa] text-[#2c2c54]">
                        <HiOutlineCreditCard className="h-4 w-4" />
                      </span>
                      <span className="text-sm font-bold text-[#2c2c54] tabular-nums">
                        {formatInrExact(finalTotal)}
                      </span>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[#2c2c54]">
                        Online Payment (Full)
                      </p>
                      <p className="mt-1 text-xs text-[#5a527a] leading-relaxed">
                        100% secure payment via UPI, Credit/Debit Cards, or Net
                        Banking.
                      </p>
                    </div>
                  </button>

                  {/* Cash on Delivery (Partial) */}
                  <button
                    type="button"
                    onClick={() => {
                      setPaymentMethod('cod');
                      if (!codFee) loadCodFee(false);
                    }}
                    className={`text-left rounded-2xl p-4 sm:p-5 border transition cursor-pointer flex flex-col justify-between gap-3 ${
                      paymentMethod === 'cod'
                        ? 'border-2 border-[#2c2c54] bg-[#faf9ff] ring-2 ring-[#2c2c54]/12'
                        : 'border-[#eceaf6] bg-white hover:border-[#cfc8ef]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#f2f0fa] text-[#2c2c54]">
                        <HiOutlineCube className="h-4 w-4" />
                      </span>
                      <div className="text-right">
                        <span className="inline-block rounded-full bg-[#f2f0fa] px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-[#2c2c54]">
                          Due Now
                        </span>
                        <span className="block mt-1 text-sm font-bold text-[#2c2c54] tabular-nums">
                          {formatInrExact(codDueNow)}
                        </span>
                      </div>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[#2c2c54]">
                        Cash on Delivery (Partial)
                      </p>
                      <p className="mt-1 text-xs text-[#5a527a] leading-relaxed">
                        Pay {formatInrExact(codDueNow)} online now and remaining{' '}
                        {formatInrExact(codRemaining)} upon delivery.
                      </p>
                    </div>
                  </button>
                </div>
              </section>

              {/* Confirm & Pay Action Bar */}
              <div className="rounded-2xl border border-[#dcd7f3] bg-white p-4 sm:p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <p className="flex items-center gap-2 text-xs text-[#5a527a]">
                  <HiOutlineLockClosed className="h-4 w-4 shrink-0 text-[#2c2c54]" />
                  <span>
                    Your payment and jewellery transit are fully insured and
                    encrypted.
                  </span>
                </p>
                <button
                  type="submit"
                  disabled={submitting || isSendingOtp}
                  className="w-full sm:w-auto shrink-0 inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#2c2c54] px-8 text-xs sm:text-sm font-semibold text-white hover:bg-[#2c2c54] transition shadow-sm disabled:opacity-55 disabled:cursor-not-allowed cursor-pointer"
                >
                  <span>
                    {submitting
                      ? 'Processing Order...'
                      : isSendingOtp
                        ? 'Sending OTP...'
                        : paymentMethod === 'cod' && codFee
                          ? `Pay ${formatInrExact(codDueNow)} & Confirm`
                          : `Pay ${formatInrExact(finalTotal)}`}
                  </span>
                  <HiOutlineArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* ─── Right Column: Indigo-Headered Order Summary ─── */}
            <aside className="lg:col-span-5 overflow-hidden rounded-2xl border border-[#eceaf6] bg-white shadow-xs lg:sticky lg:top-28">
              <div className="bg-gradient-to-r from-[#2c2c54] to-[#362973] px-4 sm:px-5 py-4 text-white flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <HiOutlineShoppingBag className="h-5 w-5 text-[#d9d0ff]" />
                  <h2 className="text-base sm:text-lg font-semibold tracking-tight leading-snug">
                    Order Summary
                  </h2>
                  <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-medium text-[#f2f0fa]">
                    {totalQuantity} {totalQuantity === 1 ? 'item' : 'items'}
                  </span>
                </div>
                <span className="text-sm sm:text-base font-bold tabular-nums">
                  {formatInrExact(finalTotal)}
                </span>
              </div>

              <div className="p-5 sm:p-6 space-y-5">
                {/* Items List */}
                <div className="space-y-4 max-h-[380px] overflow-y-auto pr-1.5 fc-scrollbar">
                  {cart.map((item, idx) => {
                    const specs = extractCartItemSpecs(item);
                    const qty = Math.max(1, Number(item?.quantity) || 1);
                    const unitPrice = Number(item?.price) || 0;
                    const rowTotal = unitPrice * qty;
                    const busy = busyQtyId === specs.refId;
                    const key = `${specs.refId || idx}-${item?.selectedMetal || ''}-${item?.selectedSize || ''}`;

                    return (
                      <article
                        key={key}
                        className={`flex gap-3.5 ${
                          idx < cart.length - 1
                            ? 'border-b border-[#f0eef9] pb-4'
                            : 'pb-0.5'
                        }`}
                      >
                        <Link
                          to={specs.productLink}
                          className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-[#eceaf6] bg-[#faf9ff] p-1.5 flex items-center justify-center hover:opacity-90 transition"
                          title={`View ${specs.title}`}
                        >
                          {specs.image ? (
                            <img
                              src={specs.image}
                              alt={specs.title}
                              className="h-full w-full object-contain"
                            />
                          ) : (
                            <HiOutlineShoppingBag className="h-6 w-6 text-[#b4add2]" />
                          )}
                        </Link>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <Link
                              to={specs.productLink}
                              className="text-xs font-semibold uppercase text-[#2c2c54] hover:text-[#2c2c54] transition line-clamp-2 leading-snug"
                            >
                              {specs.title}
                            </Link>
                            <span className="shrink-0 text-xs font-bold text-[#2c2c54] tabular-nums">
                              {formatInrExact(rowTotal)}
                            </span>
                          </div>

                          {specs.diamondType && (
                            <span className="mt-1 inline-flex items-center rounded-full border border-[#dcd7f3] bg-[#f4f2ff] px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-[#2c2c54]">
                              {specs.diamondType}
                            </span>
                          )}

                          {(specs.metalDisplay ||
                            specs.metalColor ||
                            specs.clarityDisplay ||
                            specs.caratDisplay ||
                            specs.diamondShape ||
                            specs.sizeDisplay) && (
                            <div className="mt-1.5 grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-0.5 text-[10px] uppercase text-[#5a527a]">
                              {specs.metalDisplay && (
                                <p className="truncate">
                                  <span className="text-[#8b84a8]">
                                    Metal:{' '}
                                  </span>
                                  <span className="font-semibold text-[#2c2c54]">
                                    {specs.metalDisplay}
                                  </span>
                                </p>
                              )}
                              {specs.metalColor && (
                                <p className="truncate">
                                  <span className="text-[#8b84a8]">
                                    Color:{' '}
                                  </span>
                                  <span className="font-semibold text-[#2c2c54]">
                                    {specs.metalColor}
                                  </span>
                                </p>
                              )}
                              {specs.clarityDisplay && (
                                <p className="truncate">
                                  <span className="text-[#8b84a8]">
                                    Clarity:{' '}
                                  </span>
                                  <span className="font-semibold text-[#2c2c54]">
                                    {specs.clarityDisplay}
                                  </span>
                                </p>
                              )}
                              {specs.caratDisplay && (
                                <p className="truncate">
                                  <span className="text-[#8b84a8]">
                                    Carat:{' '}
                                  </span>
                                  <span className="font-semibold text-[#2c2c54]">
                                    {specs.caratDisplay}
                                  </span>
                                </p>
                              )}
                              {specs.diamondShape && (
                                <p className="truncate">
                                  <span className="text-[#8b84a8]">
                                    Shape:{' '}
                                  </span>
                                  <span className="font-semibold text-[#2c2c54]">
                                    {specs.diamondShape}
                                  </span>
                                </p>
                              )}
                              {specs.sizeDisplay && (
                                <p className="truncate">
                                  <span className="text-[#8b84a8]">Size: </span>
                                  <span className="font-semibold text-[#2c2c54]">
                                    {specs.sizeDisplay}
                                  </span>
                                </p>
                              )}
                            </div>
                          )}

                          <div className="mt-2 flex items-center justify-between gap-2">
                            <div className="inline-flex items-center rounded-full border border-[#dcd8fa] bg-[#faf9ff] px-1 py-0.5 text-[#2c2c54]">
                              <button
                                type="button"
                                onClick={() =>
                                  handleQuantityChange(item, qty - 1)
                                }
                                disabled={qty <= 1 || busy}
                                aria-label="Decrease quantity"
                                className="flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold text-[#5a527a] hover:bg-[#f2f0fa] hover:text-[#2c2c54] transition cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                              >
                                −
                              </button>
                              <span className="min-w-[22px] text-center text-xs font-bold select-none">
                                {qty}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  handleQuantityChange(item, qty + 1)
                                }
                                disabled={busy}
                                aria-label="Increase quantity"
                                className="flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold text-[#5a527a] hover:bg-[#f2f0fa] hover:text-[#2c2c54] transition cursor-pointer disabled:opacity-35"
                              >
                                +
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleRemoveCartItem(item)}
                              disabled={busy}
                              aria-label="Remove item"
                              className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#dc2626] hover:bg-[#fff1f2] transition cursor-pointer disabled:opacity-40"
                            >
                              <HiOutlineTrash className="h-3.5 w-3.5" />
                              Remove
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>

                {/* Coupon Section */}
                <div className="border-t border-[#f0eef9] pt-4">
                  {appliedCoupon ? (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/75 p-3.5 flex items-start justify-between gap-2.5">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <HiSparkles className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded-md border border-dashed border-emerald-400 bg-white px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-800">
                              {appliedCoupon.coupon?.code || couponCode}
                            </span>
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-emerald-800">
                              <HiOutlineCheck className="h-3 w-3" /> Applied
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-emerald-900">
                            You save{' '}
                            <span className="font-bold">
                              {formatInrExact(discountAmount)}
                            </span>{' '}
                            on this order
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleRemoveCoupon}
                        className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#5a527a] hover:text-rose-600 transition cursor-pointer shrink-0"
                      >
                        <span>Remove</span>
                        <HiX className="h-3 w-3" />
                      </button>
                    </div>
                  ) : (
                    <div>
                      <label className="mb-2 flex items-center gap-1.5 text-xs font-bold text-[#2c2c54]">
                        <HiOutlineTag className="h-4 w-4 text-[#2c2c54]" />
                        <span>Apply Coupon Code</span>
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={couponCode}
                          onChange={(e) => {
                            setCouponCode(e.target.value);
                            if (couponError) setCouponError('');
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleApplyCoupon(e);
                            }
                          }}
                          placeholder="Enter coupon code or gift card"
                          className={`h-10 min-w-0 flex-1 rounded-xl border bg-white px-3 text-xs text-[#2c2c54] placeholder:text-[#8b84a8] focus:outline-none transition ${
                            couponError
                              ? 'border-rose-400 focus:border-rose-500'
                              : 'border-[#dcd7f3] focus:border-[#2c2c54]'
                          }`}
                        />
                        <button
                          type="button"
                          onClick={handleApplyCoupon}
                          disabled={couponLoading || !couponCode.trim()}
                          className="h-10 shrink-0 rounded-xl border border-[#dcd7f3] bg-[#f4f2ff] px-4 text-xs font-bold text-[#2c2c54] hover:bg-[#f2f0fa] transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {couponLoading ? 'Verifying...' : 'Apply'}
                        </button>
                      </div>
                      {couponError && (
                        <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-rose-600">
                          <HiOutlineExclamationCircle className="h-3.5 w-3.5 shrink-0" />
                          <span>{couponError}</span>
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* Price Breakdown */}
                <div className="space-y-2.5 border-t border-[#f0eef9] pt-4 text-xs">
                  <div className="flex justify-between text-[#5a527a]">
                    <span>Subtotal</span>
                    <span className="font-semibold text-[#2c2c54] tabular-nums">
                      {formatInrExact(totals.subtotal)}
                    </span>
                  </div>

                  {appliedCoupon && (
                    <div className="flex justify-between text-emerald-700 font-medium">
                      <span className="flex items-center gap-1.5">
                        <HiOutlineTag className="h-3.5 w-3.5" />
                        <span>
                          Coupon Savings (
                          {appliedCoupon.coupon?.code || couponCode})
                        </span>
                      </span>
                      <span className="font-bold tabular-nums">
                        −{formatInrExact(discountAmount)}
                      </span>
                    </div>
                  )}

                  <div className="flex justify-between text-[#5a527a]">
                    <span className="inline-flex items-center gap-1">
                      <span>Insured Shipping</span>
                      <span title="Complimentary insured Pan-India delivery">
                        <HiOutlineInformationCircle className="h-3.5 w-3.5 text-[#8b84a8]" />
                      </span>
                    </span>
                    <span className="font-semibold text-emerald-700 tabular-nums">
                      {totals.shipping === 0
                        ? 'Free Shipping'
                        : formatInrExact(totals.shipping)}
                    </span>
                  </div>

                  <div className="flex justify-between text-[#5a527a]">
                    <span>Estimated GST (3%)</span>
                    <span className="font-semibold text-[#2c2c54] tabular-nums">
                      {formatInrExact(totals.tax)}
                    </span>
                  </div>

                  {paymentMethod === 'cod' && codFee && (
                    <div className="flex justify-between text-[#2c2c54] font-medium">
                      <span>COD Advance Due Now</span>
                      <span className="font-bold tabular-nums">
                        {formatInrExact(codDueNow)}
                      </span>
                    </div>
                  )}
                </div>

                {/* Total */}
                <div className="flex items-center justify-between border-t border-[#eceaf6] pt-4">
                  <div>
                    <h3 className="text-base font-bold text-[#2c2c54]">
                      Total
                    </h3>
                    <p className="text-[11px] text-[#8b84a8]">
                      Inclusive of all taxes
                    </p>
                    {isTestUser && (
                      <span className="mt-1 inline-block rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                        ⚡ Test Payment Mode (₹1)
                      </span>
                    )}
                  </div>
                  <div className="text-right">
                    <span className="text-xl sm:text-2xl font-bold text-[#2c2c54] tabular-nums">
                      {formatInrExact(finalTotal)}
                    </span>
                    {isTestUser && calculatedTotal > 1 && (
                      <span className="block text-[11px] text-[#8b84a8] line-through tabular-nums">
                        {formatInrExact(calculatedTotal)}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </aside>
          </form>
        )}

        <OtpVerificationModal
          isOpen={showOtpModal}
          onClose={() => setShowOtpModal(false)}
          phone={form.phone}
          countryCode={form.countryCode || '+91'}
          onVerified={(verifyResult) => {
            setShowOtpModal(false);
            proceedWithOrderPlacement(verifyResult);
          }}
          initialDevOtp={devOtp}
          accentColor="var(--fc-aurora-secondary, #2c2c54)"
        />
      </main>

      <Footer storeSettings={storeSettings} />
    </div>
  );
}
