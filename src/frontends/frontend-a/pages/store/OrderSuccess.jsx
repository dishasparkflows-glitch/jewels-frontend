import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import SEO from '../../components/common/SEO';
import {
  HiOutlineCheck,
  HiOutlineClipboardCopy,
  HiOutlineLocationMarker,
  HiOutlinePhone,
  HiOutlineShoppingBag,
  HiOutlineTag,
  HiOutlineTruck,
} from 'react-icons/hi';
import { ordersAPI } from '../../../../shared/api/services';
import { formatPriceWithDecimals as formatPrice } from '../../utils/currency';

export default function OrderSuccess() {
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get('orderId');
  const orderNumber = searchParams.get('orderNumber');
  const orderToken = searchParams.get('token');
  const [order, setOrder] = useState(null);
  const [loadingOrder, setLoadingOrder] = useState(Boolean(orderId || orderNumber));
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
      } catch (err) {
        console.error('Failed to load order confirmation:', err);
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
    <main className="min-h-[75vh] bg-[#faf8f5] px-4 pt-10 pb-14 sm:pt-12 sm:pb-16 text-stone-900 sm:px-6 lg:px-8">
      <SEO title="Order Confirmed" noindex={true} />
      <div className="mx-auto max-w-5xl">
        {/* ─── Confirmation Hero ─── */}
        <div className="flex flex-col items-center text-center">
          <div className="flex items-center justify-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#e4d7c5] bg-[#f4ece1] text-[#8c6536]">
              <HiOutlineCheck className="h-5 w-5 stroke-[2.2]" />
            </div>
            <div className="text-left">
              <h1 className="font-serif text-xl sm:text-[28px] font-medium leading-tight tracking-tight text-stone-900">
                Thank you for your order!
              </h1>
              <p className="mt-0.5 text-xs sm:text-[13px] text-stone-600">
                We&apos;ve received your order and our concierge team is preparing it for insured dispatch.
              </p>
            </div>
          </div>

          <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#e3d7c6] bg-white px-4 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#8c6536] shadow-2xs">
            <span>Order Reference:</span>
            <span className="font-mono font-bold text-stone-900">
              {displayOrderNumber}
            </span>
            {displayOrderNumber !== 'Confirmed' && (
              <button
                type="button"
                onClick={handleCopyReference}
                title={copiedRef ? 'Copied!' : 'Copy order reference'}
                className="ml-0.5 inline-flex items-center justify-center rounded p-0.5 text-[#8c6536] hover:text-stone-900 transition cursor-pointer"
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

        {/* ─── Order Summary Card ─── */}
        {loadingOrder ? (
          <div className="mt-7 h-72 animate-pulse rounded-2xl border border-[#ece3d6] bg-white/80" />
        ) : (
          order && (
            <div className="mt-7 overflow-hidden rounded-2xl border border-[#e8dfd2] bg-white text-left shadow-[0_14px_38px_-18px_rgba(90,62,32,0.14)]">
              <div className="grid grid-cols-1 lg:grid-cols-12">
                {/* Left Column: Items Ordered & Price Breakdown */}
                <div className="lg:col-span-7 p-5 sm:p-7">
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <h2 className="text-xs sm:text-[13px] font-bold text-stone-900">
                      Items Ordered ({order.items?.length || 0})
                    </h2>
                    <span className="text-xs sm:text-[13px] font-bold text-stone-900 tabular-nums">
                      {formatPrice(order.pricing?.subtotal || 0)}
                    </span>
                  </div>

                  <div className="space-y-3">
                    {order.items?.map((item, idx) => {
                      const refDoc = item.refId && typeof item.refId === 'object' ? item.refId : null;
                      const slug =
                        refDoc?.basicInfo?.slug ||
                        refDoc?.slug ||
                        refDoc?.sku ||
                        item.sku ||
                        item.slug;
                      const id =
                        refDoc?._id ||
                        (typeof item.refId === 'string' ? item.refId : null) ||
                        item.id;
                      const target = slug || id;
                      const productLink = target ? `/product/${encodeURIComponent(target)}` : null;

                      const imageUrl =
                        item.image?.url ||
                        refDoc?.image?.url ||
                        refDoc?.colorImages?.[0]?.images?.[0]?.url ||
                        refDoc?.ornate?.ornateImages?.[0]?.url ||
                        (typeof item.image === 'string' ? item.image : '') ||
                        '/featured/ring.jpg';

                      return (
                        <div
                          key={idx}
                          className="flex items-center justify-between gap-3.5 rounded-xl border border-[#f0e8dc] bg-[#fcfaf7] p-3 hover:border-[#dfd1be] transition-colors"
                        >
                          <div className="flex items-center gap-3.5 min-w-0 flex-1">
                            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl border border-[#ece3d6] bg-white p-1.5 flex items-center justify-center shrink-0 overflow-hidden">
                              {productLink ? (
                                <Link
                                  to={productLink}
                                  className="h-full w-full flex items-center justify-center hover:opacity-90 transition-opacity"
                                  title="View Product Details"
                                >
                                  <img
                                    src={imageUrl}
                                    alt={item.title}
                                    className="max-h-full max-w-full object-contain"
                                  />
                                </Link>
                              ) : (
                                <img
                                  src={imageUrl}
                                  alt={item.title}
                                  className="max-h-full max-w-full object-contain"
                                />
                              )}
                            </div>

                            <div className="min-w-0 flex-1">
                              {productLink ? (
                                <Link
                                  to={productLink}
                                  className="font-semibold text-xs sm:text-[13px] leading-snug text-stone-900 hover:text-[#8c6536] transition-colors line-clamp-2 block"
                                  title={item.title}
                                >
                                  {item.title}
                                </Link>
                              ) : (
                                <p className="font-semibold text-xs sm:text-[13px] leading-snug text-stone-900 line-clamp-2">
                                  {item.title}
                                </p>
                              )}
                              <p className="text-[11px] text-stone-500 mt-1">
                                Qty: {item.quantity || 1}
                                {item.selectedMetal ? ` · ${item.selectedMetal}` : ''}
                                {item.selectedSize ? ` · Size ${item.selectedSize}` : ''}
                              </p>
                            </div>
                          </div>

                          <span className="font-bold text-xs sm:text-[13px] text-stone-900 shrink-0 tabular-nums">
                            {formatPrice(item.totalItemPrice || item.price * item.quantity)}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Pricing Breakdown */}
                  <div className="mt-6 border-t border-[#f0eae1] pt-5">
                    <h3 className="text-xs sm:text-[13px] font-bold text-stone-900 mb-3.5">
                      Price Breakdown
                    </h3>

                    <div className="text-xs space-y-2.5">
                      <div className="flex justify-between text-stone-600">
                        <span>Subtotal</span>
                        <span className="font-semibold text-stone-800 tabular-nums">
                          {formatPrice(order.pricing?.subtotal || 0)}
                        </span>
                      </div>

                      {(Number(order.pricing?.discount) > 0 || order.coupon?.code) && (
                        <div className="flex items-center justify-between text-emerald-700">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span>Discount</span>
                            {order.coupon?.code && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 font-mono font-bold text-[10px] tracking-wide border border-emerald-300">
                                <HiOutlineTag className="w-3 h-3 text-emerald-600" />
                                <span>{order.coupon.code}</span>
                              </span>
                            )}
                            {order.coupon?.discountType === 'Percentage' &&
                            Number(order.coupon?.discountValue) > 0 ? (
                              <span className="text-[10.5px] font-semibold text-emerald-700 bg-emerald-100/60 px-1.5 py-0.5 rounded border border-emerald-200">
                                {order.coupon.discountValue}% OFF
                              </span>
                            ) : order.coupon?.discountType === 'Fixed' &&
                              Number(order.coupon?.discountValue) > 0 ? (
                              <span className="text-[10.5px] font-semibold text-emerald-700 bg-emerald-100/60 px-1.5 py-0.5 rounded border border-emerald-200">
                                ₹{Number(order.coupon.discountValue).toLocaleString('en-IN')} OFF
                              </span>
                            ) : null}
                          </div>
                          <span className="font-semibold tabular-nums">
                            −{formatPrice(order.pricing?.discount || order.coupon?.discountAmount || 0)}
                          </span>
                        </div>
                      )}

                      <div className="flex justify-between text-stone-600">
                        <span>Estimated GST (3%)</span>
                        <span className="font-semibold text-stone-800 tabular-nums">
                          {formatPrice(order.pricing?.tax || 0)}
                        </span>
                      </div>

                      <div className="flex justify-between text-stone-600">
                        <span>Shipping</span>
                        <span
                          className={`font-semibold tabular-nums ${
                            order.pricing?.shipping === 0 || !order.pricing?.shipping
                              ? 'text-emerald-700'
                              : 'text-stone-800'
                          }`}
                        >
                          {order.pricing?.shipping === 0 || !order.pricing?.shipping
                            ? 'Free'
                            : formatPrice(order.pricing?.shipping)}
                        </span>
                      </div>

                      <div className="mt-3.5 rounded-xl border border-[#e6d8c3] bg-gradient-to-r from-[#f8f3eb] to-[#f3eadc] px-4 py-3 flex items-center justify-between">
                        <span className="text-xs sm:text-sm font-bold text-stone-900">Total Paid</span>
                        <span className="text-base sm:text-lg font-bold text-[#7a562d] tabular-nums">
                          {formatPrice(order.pricing?.total || 0)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Column: Shipping Destination & What's Next */}
                <div className="lg:col-span-5 border-t lg:border-t-0 lg:border-l border-[#f0eae1] p-5 sm:p-7 flex flex-col justify-between gap-5">
                  {order.shippingAddress && (
                    <div className="flex items-start gap-3">
                      <div className="w-7 h-7 rounded-full bg-[#f3eadc] flex items-center justify-center text-[#8c6536] shrink-0 mt-0.5">
                        <HiOutlineLocationMarker className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1 text-xs text-stone-600">
                        <h3 className="text-[13px] font-bold text-stone-900">
                          Shipping Destination
                        </h3>
                        <p className="mt-1.5 font-semibold text-stone-800">
                          {order.shippingAddress.fullName ||
                            `${order.shippingAddress.firstName || ''} ${order.shippingAddress.lastName || ''}`.trim()}
                        </p>
                        <p className="leading-relaxed mt-1">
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
                          {order.shippingAddress.country || 'India'}
                        </p>
                        {order.shippingAddress.phone && (
                          <p className="mt-1.5 inline-flex items-center gap-1.5 text-stone-600">
                            <HiOutlinePhone className="h-3.5 w-3.5 text-[#8c6536]" />
                            <span>Phone: {order.shippingAddress.phone}</span>
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* What's Next Timeline Card */}
                  <div className="rounded-xl border border-[#ece2d3] bg-[#faf6f0] p-4 sm:p-5">
                    <div className="flex items-center gap-2 text-stone-900">
                      <HiOutlineTruck className="h-4 w-4 text-[#8c6536]" />
                      <h3 className="text-xs sm:text-[13px] font-bold">What&apos;s Next?</h3>
                    </div>

                    <div className="mt-3.5 space-y-3.5">
                      <div className="relative flex items-start gap-3">
                        <span className="absolute left-[4.5px] top-3 bottom-[-18px] w-px bg-[#e3d7c6]" />
                        <span className="relative z-10 mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-[#8c6536]" />
                        <div>
                          <p className="text-xs font-semibold text-stone-900">Order Confirmation</p>
                          <p className="text-[11px] text-stone-500">
                            We&apos;ve received your order.
                          </p>
                        </div>
                      </div>

                      <div className="relative flex items-start gap-3">
                        <span className="relative z-10 mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-[#dccbb3]" />
                        <div>
                          <p className="text-xs font-semibold text-stone-900">
                            Processing &amp; Shipping
                          </p>
                          <p className="text-[11px] text-stone-500">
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
            style={{
              backgroundColor: 'var(--btn-primary-bg, #8c6536)',
              color: 'var(--btn-primary-text, #ffffff)',
            }}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-full px-8 text-xs font-semibold uppercase tracking-[0.14em] transition hover:opacity-90 shadow-xs active:scale-95 cursor-pointer"
          >
            <HiOutlineShoppingBag className="h-4 w-4" />
            <span>Continue Shopping</span>
          </Link>
          <Link
            to="/profile?tab=orders"
            className="inline-flex h-11 items-center justify-center rounded-full border border-[#d9cbb7] bg-white px-7 text-xs font-semibold text-stone-800 hover:bg-[#f7f2ea] transition"
          >
            View My Orders
          </Link>
        </div>
      </div>
    </main>
  );
}
