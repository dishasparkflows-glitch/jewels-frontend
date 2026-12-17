import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  HiOutlineCalendar,
  HiOutlineCube,
  HiOutlineDocumentText,
  HiOutlineLocationMarker,
  HiOutlinePhone,
  HiOutlineRefresh,
  HiOutlineShoppingBag,
  HiOutlineShoppingCart,
  HiOutlineStar,
  HiOutlineTag,
  HiOutlineX,
  HiStar,
} from 'react-icons/hi';
import { reviewsAPI } from '../../../../shared/api/services';
import { extractCartItemSpecs, formatInrExact } from '../../../../shared/utils/cartSpecs';
import { getOrderItemProductPath } from '../../../../shared/utils/media';
import { getReturnStatusMeta } from '../../../../shared/utils/returnStatus';
import {
  formatOrderDateTime,
  getStatusBadgeMeta,
  resolveOrderItemImage,
  resolveOrderItemSku,
} from './orderHelpers';

export function OrderDetailsModal({
  order,
  onClose,
  onWriteReview,
  onBuyAgain,
  onRequestReturn,
  reorderingId,
}) {
  if (!order) return null;

  const ordId = order._id || order.id;
  const status = String(order.orderStatus || 'pending').toLowerCase();
  const badge = getStatusBadgeMeta(status);
  const BadgeIcon = badge.Icon;
  const placedDate = formatOrderDateTime(
    order.meta?.createdAt || order.orderTimeline?.placed?.at
  );
  const isDelivered = ['delivered', 'completed'].includes(status);
  const isCancelled = ['cancelled', 'failed'].includes(status);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Order Details"
      onClick={onClose}
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/55 p-3 sm:p-4 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-2xl lg:max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#eceaf6] bg-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between bg-[#2c2c54] px-5 py-4 text-white shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15">
              <HiOutlineCube className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-semibold leading-tight">Order Details</h3>
              <p className="font-mono text-xs text-white/75 truncate">
                #{order.orderNumber || String(ordId).slice(-6).toUpperCase()}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-full p-1.5 text-white/75 hover:bg-white/10 hover:text-white transition cursor-pointer"
          >
            <HiOutlineX className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto p-5 sm:p-6 space-y-5">
          {/* Status + Ordered On Banner */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e6e2f5] bg-[#faf9ff] px-4 py-3.5">
            <div className="flex items-center gap-2.5">
              <BadgeIcon className="h-5 w-5 text-[#2c2c54]" />
              <div>
                <p className="text-[11px] font-medium text-[#5a527a]">Order Status</p>
                <span
                  className={`mt-0.5 inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badge.className}`}
                >
                  {badge.label}
                </span>
              </div>
            </div>

            {placedDate && (
              <div className="flex items-center gap-2.5">
                <HiOutlineCalendar className="h-5 w-5 text-[#2c2c54]" />
                <div>
                  <p className="text-[11px] font-medium text-[#5a527a]">Ordered On</p>
                  <p className="text-xs font-semibold text-[#2c2c54]">{placedDate}</p>
                </div>
              </div>
            )}
          </div>

          {/* Items */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#2c2c54] mb-2.5">
              Items ({order.items?.length || 0})
            </h4>
            <div className="space-y-2.5">
              {(order.items || []).map((item, idx) => {
                const productLink = getOrderItemProductPath(item);
                const imgUrl = resolveOrderItemImage(item);
                const sku = resolveOrderItemSku(item);
                const refDoc = item.refId && typeof item.refId === 'object' ? item.refId : null;
                const specs = extractCartItemSpecs({ ...(refDoc || {}), ...item });
                const specParts = [
                  specs.metalDisplay ? `Metal: ${specs.metalDisplay}` : null,
                  specs.caratDisplay ? `Carat: ${specs.caratDisplay}` : null,
                  specs.sizeDisplay ? `Size: ${specs.sizeDisplay}` : null,
                  `Qty: ${item.quantity || 1}`,
                ].filter(Boolean);

                return (
                  <div
                    key={item._id || idx}
                    className="flex items-center justify-between gap-3.5 rounded-xl border border-[#eceaf6] bg-[#fcfbfe] p-3"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-[#eceaf6] bg-white p-1 flex items-center justify-center">
                        {imgUrl ? (
                          <img
                            src={imgUrl}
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
                            onClick={onClose}
                            className="block line-clamp-2 text-xs font-semibold text-[#2c2c54] hover:text-[#2c2c54] transition"
                          >
                            {item.title}
                          </Link>
                        ) : (
                          <p className="line-clamp-2 text-xs font-semibold text-[#2c2c54]">
                            {item.title}
                          </p>
                        )}
                        {sku && (
                          <p className="text-[11px] text-[#5a527a] mt-0.5">SKU: {sku}</p>
                        )}
                        <p className="text-[11px] text-[#5a527a] mt-0.5">
                          {specParts.join(' · ')}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <p className="text-xs sm:text-sm font-bold text-[#2c2c54] tabular-nums">
                        {formatInrExact(
                          item.totalItemPrice ?? Number(item.price || 0) * Number(item.quantity || 1)
                        )}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Shipping & Price Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-[#eceaf6] bg-[#faf9ff] p-4 space-y-2 text-xs">
              <div className="flex items-center gap-2 font-bold text-[#2c2c54]">
                <HiOutlineLocationMarker className="h-4 w-4 text-[#2c2c54]" />
                <span>Delivery Address</span>
              </div>
              {order.shippingAddress ? (
                <div className="space-y-1 text-[#5a527a]">
                  <p className="font-semibold text-[#2c2c54]">
                    {order.shippingAddress.fullName ||
                      `${order.shippingAddress.firstName || ''} ${order.shippingAddress.lastName || ''}`.trim()}
                  </p>
                  <p className="leading-relaxed">
                    {[
                      order.shippingAddress.addressLine,
                      order.shippingAddress.apartment,
                      order.shippingAddress.city,
                      order.shippingAddress.state,
                      order.shippingAddress.postalCode,
                      order.shippingAddress.country,
                    ]
                      .filter(Boolean)
                      .join(', ')}
                  </p>
                  {(order.shippingAddress.phone || order.customer?.phone) && (
                    <p className="inline-flex items-center gap-1.5 pt-1 text-[#2c2c54] font-medium">
                      <HiOutlinePhone className="h-3.5 w-3.5 text-[#2c2c54]" />
                      <span>{order.shippingAddress.phone || order.customer?.phone}</span>
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-[#8d86aa] italic">No delivery address available.</p>
              )}
            </div>

            <div className="rounded-xl border border-[#eceaf6] bg-[#faf9ff] p-4 flex flex-col justify-between space-y-3 text-xs">
              <div className="space-y-2">
                <p className="font-bold text-[#2c2c54]">Price Breakdown</p>
                <div className="flex justify-between text-[#5a527a]">
                  <span>Subtotal</span>
                  <span className="font-semibold text-[#2c2c54] tabular-nums">
                    {formatInrExact(order.pricing?.subtotal || 0)}
                  </span>
                </div>
                {(Number(order.pricing?.discount) > 0 || order.coupon?.code) && (
                  <div className="flex items-center justify-between text-emerald-700">
                    <span className="inline-flex items-center gap-1.5">
                      <span>Discount</span>
                      {order.coupon?.code && (
                        <span className="inline-flex items-center gap-1 rounded border border-emerald-300 bg-emerald-50 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-800">
                          <HiOutlineTag className="h-3 w-3" />
                          {order.coupon.code}
                        </span>
                      )}
                    </span>
                    <span className="font-semibold tabular-nums">
                      −{formatInrExact(order.pricing?.discount || order.coupon?.discountAmount || 0)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-[#5a527a]">
                  <span>Estimated GST (3%)</span>
                  <span className="font-semibold text-[#2c2c54] tabular-nums">
                    {formatInrExact(order.pricing?.tax || 0)}
                  </span>
                </div>
                <div className="flex justify-between text-[#5a527a]">
                  <span>Shipping</span>
                  <span className="font-semibold text-emerald-700">
                    {!order.pricing?.shipping ? 'Free' : formatInrExact(order.pricing.shipping)}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-lg bg-[#eae6f7] px-3 py-2 font-bold text-[#2c2c54]">
                <span>Total Paid</span>
                <span className="text-sm text-[#351c75] tabular-nums">
                  {formatInrExact(order.pricing?.total ?? 0)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[#eceaf6] bg-[#faf9ff] px-5 py-3.5 shrink-0">
          <Link
            to={`/order-success?orderId=${ordId}&orderNumber=${encodeURIComponent(order.orderNumber || '')}`}
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#dcd7f3] bg-white px-4 py-2 text-xs font-semibold text-[#2c2c54] hover:bg-[#f4f2ff] transition"
          >
            <HiOutlineDocumentText className="h-4 w-4 text-[#2c2c54]" />
            <span>View Order Receipt</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            {(isDelivered || status === 'return_requested') && (() => {
              const retReq = order.returnRequest;
              const hasActiveReturn =
                retReq && !['rejected', 'cancelled'].includes(String(retReq.status || '').toLowerCase());
              if (hasActiveReturn) {
                const retMeta = getReturnStatusMeta(retReq.status);
                return (
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[11px] font-semibold ${retMeta.className}`}
                  >
                    <HiOutlineRefresh className="h-3.5 w-3.5" />
                    <span>
                      {retMeta.label}
                      {retReq.returnNumber ? ` (${retReq.returnNumber})` : ''}
                    </span>
                  </span>
                );
              }
              return isDelivered && onRequestReturn ? (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onRequestReturn(order);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#dcd7f3] bg-white px-4 py-2 text-xs font-semibold text-[#2c2c54] hover:bg-[#f4f2ff] cursor-pointer"
                >
                  <HiOutlineRefresh className="h-4 w-4 text-[#2c2c54]" />
                  <span>Return Order</span>
                </button>
              ) : null;
            })()}
            {isDelivered && (
              <button
                type="button"
                onClick={() => order.items?.[0] && onWriteReview(order.items[0], order)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#dcd7f3] bg-white px-4 py-2 text-xs font-semibold text-[#2c2c54] hover:bg-[#f4f2ff] cursor-pointer"
              >
                <HiOutlineStar className="h-4 w-4 text-[#2c2c54]" />
                <span>Write Review</span>
              </button>
            )}
            {!isCancelled && (
              <button
                type="button"
                disabled={reorderingId === ordId}
                onClick={() => {
                  onBuyAgain(order);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#2c2c54] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3a2e78] disabled:opacity-60 cursor-pointer"
              >
                <HiOutlineShoppingCart className="h-4 w-4" />
                <span>{reorderingId === ordId ? 'Adding…' : 'Buy Again'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-[#dcd7f3] bg-white px-4 py-2 text-xs font-semibold text-[#2c2c54] hover:bg-[#f4f2ff] cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function WriteReviewModal({ reviewOrder, initialItem, user, onClose }) {
  const [selectedItem, setSelectedItem] = useState(initialItem);
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!reviewOrder || !selectedItem) return null;

  const items = Array.isArray(reviewOrder.items) ? reviewOrder.items : [];
  const imgUrl = resolveOrderItemImage(selectedItem);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!comment.trim()) {
      toast.error('Please write your review comment.');
      return;
    }

    const refDoc =
      selectedItem.refId && typeof selectedItem.refId === 'object' ? selectedItem.refId : null;
    const prodId =
      refDoc?._id ||
      (typeof selectedItem.refId === 'string' ? selectedItem.refId : null) ||
      selectedItem.productId?._id ||
      selectedItem.productId ||
      null;

    const customerName =
      [user?.profile?.firstName, user?.profile?.lastName].filter(Boolean).join(' ') ||
      reviewOrder?.shippingAddress?.fullName ||
      'Verified Customer';

    try {
      setSubmitting(true);
      await reviewsAPI.create({
        productId: prodId,
        customer: {
          name: customerName,
          email: user?.auth?.email || reviewOrder?.customer?.email || '',
        },
        review: {
          title: title.trim() || 'Verified Purchase Review',
          rating: Number(rating) || 5,
          comment: comment.trim(),
          reviewDate: new Date(),
        },
        status: 'approved',
      });
      toast.success('Thank you! Your review has been submitted.');
      onClose();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not submit review.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Write a Review"
      onClick={onClose}
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg flex flex-col max-h-[90dvh] overflow-hidden rounded-2xl border border-[#eceaf6] bg-white shadow-2xl"
      >
        <div className="shrink-0 flex items-center justify-between bg-[#2c2c54] px-5 py-4 text-white">
          <h3 className="text-sm sm:text-base font-semibold">Write a Customer Review</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-full p-1 text-white/75 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <HiOutlineX className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-5 space-y-4 text-xs">
          {items.length > 1 && (
            <div>
              <label className="block text-[11px] font-semibold text-[#5a527a] mb-1.5">
                Select Item
              </label>
              <div className="flex flex-wrap gap-2">
                {items.map((it, idx) => {
                  const active = it === selectedItem;
                  return (
                    <button
                      key={it._id || idx}
                      type="button"
                      onClick={() => setSelectedItem(it)}
                      className={`rounded-lg border px-3 py-1.5 text-[11px] font-semibold transition cursor-pointer ${
                        active
                          ? 'border-[#2c2c54] bg-[#f4f2ff] text-[#2c2c54]'
                          : 'border-[#dcd7f3] bg-white text-[#5a527a]'
                      }`}
                    >
                      <span className="truncate max-w-[160px] block">{it.title}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex items-center gap-3 rounded-xl border border-[#eceaf6] bg-[#faf9ff] p-3">
            <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-[#eceaf6] bg-white p-1 flex items-center justify-center">
              {imgUrl ? (
                <img src={imgUrl} alt={selectedItem.title} className="h-full w-full object-contain" />
              ) : (
                <HiOutlineShoppingBag className="h-5 w-5 text-[#b4add2]" />
              )}
            </div>
            <div className="min-w-0">
              <p className="truncate font-semibold text-[#2c2c54]">{selectedItem.title}</p>
              <p className="text-[11px] text-[#5a527a]">
                Order #{reviewOrder.orderNumber}
              </p>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#2c2c54] mb-1.5">
              Overall Rating *
            </label>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => {
                const filled = (hoverRating || rating) >= star;
                return (
                  <button
                    key={star}
                    type="button"
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    onClick={() => setRating(star)}
                    className="p-0.5 cursor-pointer"
                    aria-label={`Rate ${star} stars`}
                  >
                    <HiStar
                      className={`h-6 w-6 transition ${
                        filled ? 'text-amber-400' : 'text-[#d9d4ec]'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#5a527a] mb-1">
              Review Headline
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Summarize your experience"
              className="h-10 w-full rounded-xl border border-[#dcd7f3] px-3 text-xs text-[#2c2c54] focus:border-[#2c2c54] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#5a527a] mb-1">
              Your Review *
            </label>
            <textarea
              rows={3}
              required
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share what you liked about the craftsmanship, fit, and finish..."
              className="w-full rounded-xl border border-[#dcd7f3] p-3 text-xs text-[#2c2c54] focus:border-[#2c2c54] focus:outline-none resize-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-[#dcd7f3] px-4 py-2 text-xs font-medium text-[#2c2c54] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-full bg-[#2c2c54] px-5 py-2 text-xs font-semibold text-white hover:bg-[#3a2e78] disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Submitting…' : 'Submit Review'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
