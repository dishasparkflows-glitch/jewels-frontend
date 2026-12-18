import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  HiOutlineCheck,
  HiOutlineClipboardCopy,
  HiOutlineLocationMarker,
  HiOutlinePhone,
  HiOutlineShoppingBag,
  HiOutlineTag,
  HiOutlineTruck
} from 'react-icons/hi';
import Header from '../components/Header';
import Footer from '../components/Footer';
import SEO from '../../../shared/components/SEO';
import { ordersAPI } from '../../../shared/api/services';
import { useCurrency } from '../contexts/CurrencyContext';
import { formatInrExact } from '../../../shared/utils/cartSpecs';
import {
  getOrderItemProductPath,
  getProductPrimaryImage
} from '../../../shared/utils/media';

export default function OrderSuccess({ storeSettings }) {
  useCurrency();
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get('orderId');
  const orderNumber = searchParams.get('orderNumber');
  const orderToken = searchParams.get('token');
  const [order, setOrder] = useState(null);
  const [loadingOrder, setLoadingOrder] = useState(
    Boolean(orderId || orderNumber)
  );
  const [copiedRef, setCopiedRef] = useState(false);

  const displayOrderNumber = order?.orderNumber || orderNumber || 'Confirmed';

  const handleCopyReference = async () => {
    if (!displayOrderNumber || displayOrderNumber === 'Confirmed') return;
    try {
      await navigator.clipboard.writeText(displayOrderNumber);
      setCopiedRef(true);
      setTimeout(() => setCopiedRef(false), 1800);
    } catch {
      // Clipboard API may be blocked in non-HTTPS contexts
    }
  };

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
    <div className="frontend-c flex min-h-screen flex-col bg-[#faf8fd]">
      <SEO storeSettings={storeSettings} title="Order Confirmed" noindex />
      <Header storeSettings={storeSettings} />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-12 pb-12 sm:px-6 sm:pt-14 sm:pb-16">
        {/* Top Confirmation Header */}
        <div className="flex flex-col items-center text-center">
          <div className="flex items-center justify-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#e9e3f7] text-[#351c75]">
              <HiOutlineCheck className="h-5 w-5 stroke-[2.2]" />
            </div>
            <div className="text-left">
              <h1 className="fb-brand-font text-xl sm:text-[26px] font-semibold leading-tight text-[#1e153a]">
                Thank you for your order!
              </h1>
              <p className="mt-0.5 text-xs sm:text-[13px] text-[#5c5378]">
                Your order has been placed successfully.
              </p>
            </div>
          </div>

          <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#dfd9f0] bg-white px-4 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#5c5378] shadow-2xs">
            <span>Order Reference:</span>
            <span className="font-mono font-bold text-[#1e153a]">
              {displayOrderNumber}
            </span>
            {displayOrderNumber !== 'Confirmed' && (
              <button
                type="button"
                onClick={handleCopyReference}
                title={copiedRef ? 'Copied!' : 'Copy order reference'}
                className="ml-0.5 inline-flex items-center justify-center rounded p-0.5 text-[#5c5378] hover:text-[#351c75] transition cursor-pointer"
              >
                {copiedRef ? (
                  <HiOutlineCheck className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <HiOutlineClipboardCopy className="h-3.5 w-3.5" />
                )}
              </button>
            )}
          </div>
        </div>

        {loadingOrder ? (
          <div className="mt-7 h-72 animate-pulse rounded-2xl bg-[#ece6f8]/70" />
        ) : (
          order && (
            <div className="mt-7 overflow-hidden rounded-2xl border border-[#eae5f5] bg-white shadow-[0_6px_28px_rgba(36,27,82,0.04)]">
              <div className="grid grid-cols-1 lg:grid-cols-12">
                {/* Left Column: Items & Price Breakdown */}
                <div className="lg:col-span-7 p-5 sm:p-7">
                  <div className="mb-4">
                    <h2 className="text-xs sm:text-[13px] font-bold text-[#1e153a]">
                      Items Ordered ({order.items?.length || 0})
                    </h2>
                  </div>

                  <div className="space-y-3">
                    {order.items?.map((item, idx) => {
                      const refDoc =
                        item.refId && typeof item.refId === 'object'
                          ? item.refId
                          : null;
                      const productLink = getOrderItemProductPath(item);
                      const imageUrl =
                        item.image?.url ||
                        (typeof item.image === 'string' ? item.image : '') ||
                        getProductPrimaryImage(refDoc);

                      return (
                        <div
                          key={idx}
                          className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-3.5 rounded-xl border border-[#efecf7] bg-[#fcfbfe] p-3"
                        >
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <div className="h-14 w-14 sm:h-16 sm:w-16 shrink-0 overflow-hidden rounded-xl border border-[#eae5f5] bg-white p-1.5 flex items-center justify-center">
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
                                  className="block line-clamp-2 text-xs sm:text-[13px] font-semibold leading-snug text-[#1e153a] hover:text-[#4c2a85] transition"
                                >
                                  {item.title}
                                </Link>
                              ) : (
                                <p className="line-clamp-2 text-xs sm:text-[13px] font-semibold leading-snug text-[#1e153a]">
                                  {item.title}
                                </p>
                              )}
                              <p className="mt-1 text-[11px] text-[#6d6488]">
                                Qty: {item.quantity || 1}
                              </p>
                            </div>
                          </div>

                          <span className="self-end sm:self-auto shrink-0 text-xs sm:text-[13px] font-bold text-[#1e153a] tabular-nums">
                            {formatInrExact(
                              item.totalItemPrice ||
                                Number(item.price) * Number(item.quantity || 1)
                            )}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Price Breakdown */}
                  <div className="mt-6 pt-5 border-t border-[#f1eef9]">
                    <h3 className="text-xs sm:text-[13px] font-bold text-[#1e153a] mb-3.5">
                      Price Breakdown
                    </h3>

                    <div className="space-y-2.5 text-xs">
                      <div className="flex items-center justify-between text-[#5c5378]">
                        <span>Subtotal</span>
                        <span className="font-semibold text-[#1e153a] tabular-nums">
                          {formatInrExact(order.pricing?.subtotal || 0)}
                        </span>
                      </div>

                      {(Number(order.pricing?.discount) > 0 ||
                        order.coupon?.code) && (
                        <div className="flex items-center justify-between text-emerald-700 font-medium">
                          <span className="inline-flex items-center gap-2 flex-wrap">
                            <span>Discount</span>
                            {order.coupon?.code && (
                              <span className="inline-flex items-center gap-1 rounded border border-emerald-300 bg-emerald-50 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-emerald-800">
                                <HiOutlineTag className="h-3 w-3" />
                                <span>{order.coupon.code}</span>
                              </span>
                            )}
                          </span>
                          <span className="tabular-nums font-semibold">
                            −
                            {formatInrExact(
                              order.pricing?.discount ||
                                order.coupon?.discountAmount ||
                                0
                            )}
                          </span>
                        </div>
                      )}

                      <div className="flex items-center justify-between text-[#5c5378]">
                        <span>Estimated GST (3%)</span>
                        <span className="font-semibold text-[#1e153a] tabular-nums">
                          {formatInrExact(order.pricing?.tax || 0)}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-[#5c5378]">
                        <span>Shipping</span>
                        <span
                          className={`font-semibold tabular-nums ${
                            !order.pricing?.shipping
                              ? 'text-emerald-700'
                              : 'text-[#1e153a]'
                          }`}
                        >
                          {!order.pricing?.shipping
                            ? 'Free'
                            : formatInrExact(order.pricing.shipping)}
                        </span>
                      </div>

                      <div className="mt-3.5 rounded-xl bg-[#f3effb] px-4 py-3 flex items-center justify-between">
                        <span className="text-xs sm:text-sm font-bold text-[#1e153a]">
                          Total Paid
                        </span>
                        <span className="text-base font-bold text-[#351c75] tabular-nums">
                          {formatInrExact(order.pricing?.total || 0)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Column: Shipping Destination & What's Next */}
                <div className="lg:col-span-5 border-t lg:border-t-0 lg:border-l border-[#f1eef9] p-5 sm:p-7 flex flex-col justify-between gap-5">
                  {order.shippingAddress && (
                    <div className="flex items-start gap-3">
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#f3effb] text-[#4c2a85]">
                        <HiOutlineLocationMarker className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1 text-xs text-[#5c5378]">
                        <h3 className="text-[13px] font-bold text-[#1e153a]">
                          Shipping Destination
                        </h3>
                        <p className="mt-1.5 font-semibold text-[#1e153a]">
                          {order.shippingAddress.fullName ||
                            `${order.shippingAddress.firstName || ''} ${order.shippingAddress.lastName || ''}`.trim()}
                        </p>
                        <p className="mt-1 leading-relaxed">
                          {[
                            order.shippingAddress.addressLine,
                            order.shippingAddress.apartment
                          ]
                            .filter(Boolean)
                            .join(', ')}
                          <br />
                          {[
                            order.shippingAddress.city,
                            order.shippingAddress.state
                              ? `${order.shippingAddress.state} - ${order.shippingAddress.postalCode || ''}`
                              : order.shippingAddress.postalCode
                          ]
                            .filter(Boolean)
                            .join(', ')}
                          <br />
                          {order.shippingAddress.country || 'India'}
                        </p>
                        {order.shippingAddress.phone && (
                          <p className="mt-1.5 inline-flex items-center gap-1.5 text-[#5c5378]">
                            <HiOutlinePhone className="h-3.5 w-3.5 text-[#7a7099]" />
                            <span>Phone: {order.shippingAddress.phone}</span>
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* What's Next Timeline Card */}
                  <div className="rounded-xl border border-[#ebe6f6] bg-[#f7f5fc] p-4 sm:p-5">
                    <div className="flex items-center gap-2 text-[#1e153a]">
                      <HiOutlineTruck className="h-4 w-4 text-[#4c2a85]" />
                      <h3 className="text-xs sm:text-[13px] font-bold">
                        What&apos;s Next?
                      </h3>
                    </div>

                    <div className="mt-3.5 space-y-3.5">
                      <div className="relative flex items-start gap-3">
                        <span className="absolute left-[4.5px] top-3 bottom-[-18px] w-px bg-[#dcd5ee]" />
                        <span className="relative z-10 mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-[#4c2a85]" />
                        <div>
                          <p className="text-xs font-semibold text-[#1e153a]">
                            Order Confirmation
                          </p>
                          <p className="text-[11px] text-[#6d6488]">
                            We&apos;ve received your order.
                          </p>
                        </div>
                      </div>

                      <div className="relative flex items-start gap-3">
                        <span className="relative z-10 mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-[#d4cce8]" />
                        <div>
                          <p className="text-xs font-semibold text-[#1e153a]">
                            Processing &amp; Shipping
                          </p>
                          <p className="text-[11px] text-[#6d6488]">
                            You&apos;ll receive updates on your order status.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )
        )}

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
          <Link
            to="/shop"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#311262] px-8 text-xs font-semibold uppercase tracking-[0.14em] text-white hover:bg-[#462185] transition shadow-xs"
          >
            <HiOutlineShoppingBag className="h-4 w-4" />
            <span>Continue Shopping</span>
          </Link>
          <Link
            to="/profile?tab=orders"
            className="inline-flex h-11 items-center justify-center rounded-full border border-[#dcd7f3] bg-white px-7 text-xs font-semibold text-[#1e153a] hover:bg-[#f4f2ff] transition"
          >
            View My Orders
          </Link>
        </div>
      </main>

      <Footer storeSettings={storeSettings} />
    </div>
  );
}
