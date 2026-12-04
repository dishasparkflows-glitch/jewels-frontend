import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  HiOutlineCalendar,
  HiOutlineCheckCircle,
  HiOutlineCreditCard,
  HiOutlineLocationMarker,
  HiOutlineShoppingBag,
  HiOutlineTag,
  HiOutlineTruck,
} from 'react-icons/hi';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { ordersAPI } from '../../../shared/api/services';
import { useCurrency } from '../contexts/CurrencyContext';
import { formatInrExact } from '../utils/cartSpecs';
import { getProductPrimaryImage } from '../utils/media';

function formatOrderDate(dateVal) {
  if (!dateVal) return '';
  try {
    const d = new Date(dateVal);
    if (Number.isNaN(d.getTime())) return String(dateVal);
    return d.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return String(dateVal);
  }
}

function formatPaymentMethod(payment) {
  if (!payment) return 'Cash on Delivery (COD)';
  const provider = String(
    payment.provider || payment.method || payment.paymentMethod || ''
  ).toLowerCase();
  if (provider === 'cod' || provider.includes('cash')) return 'Cash on Delivery (COD)';
  if (provider === 'razorpay') return 'Razorpay (Online)';
  if (provider === 'ccavenue') return 'CCAvenue (Online)';
  if (provider === 'stripe') return 'Credit / Debit Card';
  return payment.provider || payment.method || 'Online Payment';
}

export default function OrderSuccess({ storeSettings }) {
  useCurrency();
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get('orderId');
  const orderNumber = searchParams.get('orderNumber');
  const orderToken = searchParams.get('token');
  const [order, setOrder] = useState(null);
  const [loadingOrder, setLoadingOrder] = useState(Boolean(orderId || orderNumber));

  useEffect(() => {
    let active = true;
    if (!orderId && !orderNumber) {
      setLoadingOrder(false);
      return undefined;
    }

    const fetchOrder = async () => {
      try {
        const resp = orderId
          ? await ordersAPI.getById(orderId, orderToken)
          : await ordersAPI.getByNumber(orderNumber, orderToken);
        if (active && resp?.data) {
          setOrder(resp.data.data || resp.data);
        }
      } catch {
        // Keep confirmation fallback cleanly if order details cannot be reloaded.
      } finally {
        if (active) setLoadingOrder(false);
      }
    };

    fetchOrder();
    return () => {
      active = false;
    };
  }, [orderId, orderNumber, orderToken]);

  return (
    <div className="frontend-b flex min-h-screen flex-col bg-[#faf9ff]">
      <Header storeSettings={storeSettings} />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
        <div className="text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-[#dcd7f3] bg-[#eae8ff] text-[#6f57d2] shadow-2xs">
            <HiOutlineCheckCircle className="h-9 w-9" />
          </div>

          <h1 className="fb-brand-font mt-5 text-2xl sm:text-3xl font-medium text-[#241b52]">
            Thank you for your order!
          </h1>
          <p className="mt-1.5 text-xs sm:text-sm text-[#5a527a]">
            We&apos;ve received your order and our concierge team is preparing it for insured dispatch.
          </p>

          <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#dcd7f3] bg-white px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-[#6f57d2] shadow-2xs">
            <span>Order Reference:</span>
            <span className="font-mono text-[#241b52]">
              {order?.orderNumber || orderNumber || 'Confirmed'}
            </span>
          </div>
        </div>

        {loadingOrder ? (
          <div className="mt-8 h-64 animate-pulse rounded-2xl bg-[#eae8ff]/60" />
        ) : (
          order && (
            <div className="mt-8 overflow-hidden rounded-2xl border border-[#eceaf6] bg-white shadow-2xs">
              {/* Top Meta Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#f0eef9] bg-[#faf9ff]/70 border-b border-[#eceaf6] p-5 sm:p-6">
                <div className="flex items-center gap-3 pb-3 sm:pb-0 sm:pr-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#dcd7f3] bg-white text-[#6f57d2]">
                    <HiOutlineCalendar className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-[#7c749d]">Order Date</p>
                    <p className="mt-0.5 truncate text-xs sm:text-[13px] font-semibold text-[#241b52]">
                      {formatOrderDate(order.createdAt || order.orderDate) || 'Today'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 py-3 sm:py-0 sm:px-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#dcd7f3] bg-white text-[#6f57d2]">
                    <HiOutlineCreditCard className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-[#7c749d]">Payment Method</p>
                    <p className="mt-0.5 truncate text-xs sm:text-[13px] font-semibold text-[#241b52]">
                      {formatPaymentMethod(order.payment)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 pt-3 sm:pt-0 sm:pl-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#dcd7f3] bg-white text-[#6f57d2]">
                    <HiOutlineTruck className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-[#7c749d]">Shipping</p>
                    <p className="mt-0.5 truncate text-xs sm:text-[13px] font-semibold text-[#241b52]">
                      {!order.pricing?.shipping
                        ? 'Complimentary Insured'
                        : formatInrExact(order.pricing.shipping)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-5 sm:p-6 space-y-6">
                {/* Items Ordered */}
                <div>
                  <h2 className="text-xs font-bold uppercase tracking-wider text-[#241b52] mb-4">
                    Items Ordered ({order.items?.length || 0})
                  </h2>
                  <div className="space-y-3.5">
                    {order.items?.map((item, idx) => {
                      const refDoc =
                        item.refId && typeof item.refId === 'object' ? item.refId : null;
                      const target =
                        refDoc?.basicInfo?.slug ||
                        refDoc?.slug ||
                        refDoc?.sku ||
                        item.sku ||
                        item.slug ||
                        refDoc?._id ||
                        (typeof item.refId === 'string' ? item.refId : null) ||
                        item.id;
                      const productLink = target ? `/product/${encodeURIComponent(target)}` : null;
                      const imageUrl =
                        item.image?.url ||
                        (typeof item.image === 'string' ? item.image : '') ||
                        getProductPrimaryImage(refDoc);

                      return (
                        <div
                          key={idx}
                          className="flex items-center justify-between gap-3 rounded-xl border border-[#f0eef9] bg-[#faf9ff]/40 p-3"
                        >
                          <div className="flex items-center gap-3.5 min-w-0 flex-1">
                            <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-[#eceaf6] bg-white p-1.5 flex items-center justify-center">
                              {imageUrl ? (
                                <img
                                  src={imageUrl}
                                  alt={item.title}
                                  className="h-full w-full object-contain"
                                />
                              ) : (
                                <HiOutlineShoppingBag className="h-5 w-5 text-[#b4add2]" />
                              )}
                            </div>

                            <div className="min-w-0 flex-1">
                              {productLink ? (
                                <Link
                                  to={productLink}
                                  className="block truncate text-xs sm:text-[13px] font-semibold text-[#241b52] hover:text-[#6f57d2] transition"
                                >
                                  {item.title}
                                </Link>
                              ) : (
                                <p className="truncate text-xs sm:text-[13px] font-semibold text-[#241b52]">
                                  {item.title}
                                </p>
                              )}
                              <p className="mt-0.5 text-[11px] text-[#5a527a]">
                                Qty: {item.quantity || 1}
                              </p>
                            </div>
                          </div>

                          <span className="shrink-0 text-xs sm:text-sm font-bold text-[#241b52] tabular-nums">
                            {formatInrExact(item.totalItemPrice || Number(item.price) * Number(item.quantity || 1))}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Pricing Summary */}
                <div className="border-t border-[#f0eef9] pt-4 text-xs space-y-2">
                  <div className="flex justify-between text-[#5a527a]">
                    <span>Subtotal</span>
                    <span className="font-semibold text-[#241b52] tabular-nums">
                      {formatInrExact(order.pricing?.subtotal || 0)}
                    </span>
                  </div>

                  {(Number(order.pricing?.discount) > 0 || order.coupon?.code) && (
                    <div className="flex items-center justify-between text-emerald-700 font-medium">
                      <span className="inline-flex items-center gap-1.5 flex-wrap">
                        <span>Discount</span>
                        {order.coupon?.code && (
                          <span className="inline-flex items-center gap-1 rounded border border-emerald-300 bg-emerald-50 px-1.5 py-0.5 font-mono text-[10.5px] font-bold text-emerald-800">
                            <HiOutlineTag className="h-3 w-3" />
                            <span>{order.coupon.code}</span>
                          </span>
                        )}
                      </span>
                      <span className="tabular-nums">
                        −{formatInrExact(order.pricing?.discount || order.coupon?.discountAmount || 0)}
                      </span>
                    </div>
                  )}

                  <div className="flex justify-between text-[#5a527a]">
                    <span>Estimated GST (3%)</span>
                    <span className="font-semibold text-[#241b52] tabular-nums">
                      {formatInrExact(order.pricing?.tax || 0)}
                    </span>
                  </div>

                  <div className="flex justify-between text-[#5a527a]">
                    <span>Shipping</span>
                    <span className="font-semibold text-[#241b52] tabular-nums">
                      {!order.pricing?.shipping ? 'Free' : formatInrExact(order.pricing.shipping)}
                    </span>
                  </div>

                  <div className="mt-3 rounded-xl border border-[#dcd7f3] bg-[#f4f2ff]/70 px-4 py-3 flex items-center justify-between">
                    <span className="text-xs sm:text-sm font-bold text-[#241b52]">Total</span>
                    <span className="text-base font-bold text-[#6f57d2] tabular-nums">
                      {formatInrExact(order.pricing?.total || 0)}
                    </span>
                  </div>
                </div>

                {/* Shipping Address */}
                {order.shippingAddress && (
                  <div className="border-t border-[#f0eef9] pt-5 flex items-start gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#eae8ff] text-[#6f57d2]">
                      <HiOutlineLocationMarker className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1 text-xs text-[#5a527a]">
                      <h3 className="font-bold text-[#241b52]">Shipping Destination</h3>
                      <p className="mt-1 font-semibold text-[#241b52]">
                        {order.shippingAddress.fullName ||
                          `${order.shippingAddress.firstName || ''} ${order.shippingAddress.lastName || ''}`.trim()}
                      </p>
                      <p className="mt-0.5 leading-relaxed">
                        {[order.shippingAddress.addressLine, order.shippingAddress.apartment]
                          .filter(Boolean)
                          .join(', ')}
                        <br />
                        {[
                          order.shippingAddress.city,
                          order.shippingAddress.state
                            ? `${order.shippingAddress.state} - ${order.shippingAddress.postalCode || ''}`
                            : order.shippingAddress.postalCode,
                        ]
                          .filter(Boolean)
                          .join(', ')}
                        <br />
                        {[
                          order.shippingAddress.country || 'India',
                          order.shippingAddress.phone ? `Phone: ${order.shippingAddress.phone}` : null,
                        ]
                          .filter(Boolean)
                          .join(' | ')}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )
        )}

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/shop"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#241b52] px-7 text-xs font-semibold uppercase tracking-[0.16em] text-white hover:bg-[#6f57d2] transition shadow-xs"
          >
            <HiOutlineShoppingBag className="h-4 w-4" />
            <span>Continue Shopping</span>
          </Link>
          <Link
            to="/profile?tab=orders"
            className="inline-flex h-11 items-center justify-center rounded-full border border-[#dcd7f3] bg-white px-6 text-xs font-semibold text-[#241b52] hover:bg-[#f4f2ff] transition"
          >
            View My Orders
          </Link>
        </div>
      </main>

      <Footer storeSettings={storeSettings} />
    </div>
  );
}
