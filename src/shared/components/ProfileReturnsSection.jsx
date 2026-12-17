import { Link } from 'react-router-dom';
import {
  HiOutlineEye,
  HiOutlineRefresh,
  HiOutlineShoppingBag,
} from 'react-icons/hi';
import { extractCartItemSpecs, formatInrExact } from '../utils/cartSpecs';
import { formatInr, resolveReturnDisplayItem } from '../utils/media';
import { getReturnStatusMeta } from '../utils/returnStatus';
import ProfilePaginationBar from './ProfilePaginationBar';

const VARIANT_THEMES = {
  navy: {
    panel: 'rounded-2xl border-[#eceaf6] bg-white p-4 sm:p-5 shadow-2xs',
    headerBorder: 'border-[#eceaf6]',
    title: 'fb-brand-font text-lg sm:text-xl font-semibold text-[#2c2c54]',
    muted: 'text-[#5a527a]',
    heading: 'text-[#2c2c54]',
    hoverLink: 'hover:underline',
    emptyBox: 'rounded-xl bg-[#faf9ff] py-10',
    emptyIconWrap: 'bg-[#f2f0fa] text-[#2c2c54]',
    card: 'rounded-xl border border-[#eceaf6] bg-white overflow-hidden',
    cardHeader: 'border-[#f0eef9] bg-[#faf9ff]/80',
    itemList: 'divide-[#f2f0fa]',
    thumbBox: 'border-[#eceaf6] bg-[#faf9ff]',
    thumbIcon: 'text-[#b4add2]',
    cardFooter: 'border-[#f0eef9] bg-[#fcfbfe]',
    photoBtn: 'border-[#eceaf6] bg-white hover:border-[#2c2c54]',
    photoOverlay: 'bg-[#2c2c54]/45',
    viewOrderBtn: 'border-[#dcd7f3] bg-white text-[#2c2c54] hover:bg-[#f4f2ff]',
  },
  indigo: {
    panel: 'rounded-2xl border-[#eceaf6] bg-white p-4 sm:p-5 shadow-2xs',
    headerBorder: 'border-[#eceaf6]',
    title: 'fb-brand-font text-lg sm:text-xl font-semibold text-[#241b52]',
    muted: 'text-[#5a527a]',
    heading: 'text-[#241b52]',
    hoverLink: 'hover:text-[#6f57d2]',
    emptyBox: 'rounded-xl bg-[#faf9ff] py-10',
    emptyIconWrap: 'bg-[#eae8ff] text-[#6f57d2]',
    card: 'rounded-xl border border-[#eceaf6] bg-white overflow-hidden',
    cardHeader: 'border-[#f0eef9] bg-[#faf9ff]/80',
    itemList: 'divide-[#f2f0fa]',
    thumbBox: 'border-[#eceaf6] bg-[#faf9ff]',
    thumbIcon: 'text-[#b4add2]',
    cardFooter: 'border-[#f0eef9] bg-[#fcfbfe]',
    photoBtn: 'border-[#eceaf6] bg-white hover:border-[#6f57d2]',
    photoOverlay: 'bg-[#241b52]/45',
    viewOrderBtn: 'border-[#dcd7f3] bg-white text-[#241b52] hover:bg-[#f4f2ff]',
  },
  stone: {
    panel: 'rounded-xl border-stone-200/80 bg-white p-4 sm:p-5 shadow-xs',
    headerBorder: 'border-stone-100',
    title: 'font-serif text-lg sm:text-xl font-medium text-stone-900',
    muted: 'text-stone-500',
    heading: 'text-stone-900',
    hoverLink: 'hover:text-[#8b6f4e]',
    emptyBox: 'rounded-xl bg-[#faf7f2]/70 py-10',
    emptyIconWrap: 'bg-stone-100 text-stone-400',
    card: 'rounded-xl border border-stone-200/90 bg-white overflow-hidden',
    cardHeader: 'border-stone-100 bg-stone-50/60',
    itemList: 'divide-stone-100',
    thumbBox: 'border-[#EFE8DD]/80 bg-[#FAF7F2]',
    thumbIcon: 'text-stone-400',
    cardFooter: 'border-stone-100 bg-stone-50/50',
    photoBtn: 'border-stone-200 bg-white hover:border-[#8b6f4e]',
    photoOverlay: 'bg-stone-900/45',
    viewOrderBtn: 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50',
  },
};

/**
 * Formats return dates as day-month-year without timestamps to keep card headers uncluttered.
 */
function formatShortReturnDate(value) {
  if (!value) return '';
  try {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

/**
 * Builds concise dot-separated specs (omitting SKU codes, which remain in View Order).
 */
function buildReturnItemSpecs(merged, specs, refDoc) {
  const metalLabel = specs.metalDisplay || merged.selectedMetal || '';
  const colorLabel = specs.metalColor || '';
  const caratVal = specs.caratDisplay || refDoc?.carat || '';
  const sizeVal = specs.sizeDisplay || merged.selectedSize || '';

  const parts = [`Qty: ${merged.quantity || 1}`];
  if (metalLabel) parts.push(metalLabel);
  if (colorLabel && colorLabel !== metalLabel) parts.push(colorLabel);
  if (caratVal) parts.push(`Carat: ${caratVal}`);
  if (sizeVal) parts.push(`Size: ${sizeVal}`);
  return parts;
}

/**
 * Normalizes refund status strings into readable inline captions.
 */
function getRefundCaption(rawStatus) {
  const clean = String(rawStatus || 'pending').replace(/_/g, ' ').trim().toLowerCase();
  if (!clean) return 'Refund pending';
  if (clean === 'refunded' || clean === 'completed') return 'Refunded';
  return clean.startsWith('refund') ? clean : `Refund ${clean}`;
}

/**
 * Shared client-paginated Returns & Refunds section across storefront profile themes.
 */
export default function ProfileReturnsSection({
  returns = [],
  loading = false,
  page = 1,
  limit = 5,
  cancellingReturnId = null,
  variant = 'navy',
  resolveImageUrl = (url) => url,
  onPageChange,
  onLimitChange,
  onCancelReturn,
  onViewOrder,
  onPreviewImage,
}) {
  const theme = VARIANT_THEMES[variant] || VARIANT_THEMES.navy;
  const totalDocs = returns.length;
  const totalPages = Math.max(1, Math.ceil(totalDocs / limit));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const paginatedReturns = returns.slice((safePage - 1) * limit, safePage * limit);

  return (
    <div className={`border space-y-3.5 ${theme.panel}`}>
      <div className={`border-b pb-2.5 ${theme.headerBorder}`}>
        <h2 className={theme.title}>
          Returns &amp; Refunds{totalDocs > 0 ? ` (${totalDocs})` : ''}
        </h2>
        <p className={`text-xs mt-0.5 ${theme.muted}`}>
          Track your submitted return requests and refund status.
        </p>
      </div>

      {loading ? (
        <p className={`text-xs py-6 text-center ${theme.muted}`}>Loading returns…</p>
      ) : totalDocs === 0 ? (
        <div className={`text-center space-y-2 ${theme.emptyBox}`}>
          <div className={`mx-auto flex h-12 w-12 items-center justify-center rounded-full ${theme.emptyIconWrap}`}>
            <HiOutlineRefresh className="h-6 w-6" />
          </div>
          <p className={`text-xs font-semibold ${theme.heading}`}>
            No return or refund requests found
          </p>
          <p className={`text-[11px] max-w-xs mx-auto ${theme.muted}`}>
            Need to return a delivered order? Open My Orders and click Return on any delivered item.
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          <div className="space-y-3">
            {paginatedReturns.map((ret) => {
              const statusMeta = getReturnStatusMeta(ret.status);
              const refundAmount = Number(ret.refund?.amount || 0);
              const refundCaption = getRefundCaption(ret.refund?.status);
              const itemsList = Array.isArray(ret.items) ? ret.items : [];
              const isSingleItem = itemsList.length === 1;
              const imagesList = Array.isArray(ret.images) ? ret.images.filter((img) => img?.url) : [];
              const createdLabel = formatShortReturnDate(ret.meta?.createdAt);
              const canCancel = !ret.isOrderFallback && ret.status === 'requested' && onCancelReturn;
              const canViewOrder = Boolean(ret.orderId && typeof ret.orderId === 'object' && onViewOrder);
              const showFooterRefund = !isSingleItem && refundAmount > 0;
              const hasFooter =
                Boolean(ret.reason) ||
                imagesList.length > 0 ||
                showFooterRefund ||
                Boolean(canCancel) ||
                canViewOrder;

              return (
                <div key={ret._id} className={`text-xs ${theme.card}`}>
                  {/* Card Header Strip */}
                  <div className={`flex flex-wrap items-center justify-between gap-2 border-b px-3.5 py-2 ${theme.cardHeader}`}>
                    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 min-w-0">
                      <span className={`font-semibold ${theme.heading}`}>
                        {ret.returnNumber || 'Return Request'}
                      </span>
                      {ret.orderNumber && (
                        <>
                          <span className={theme.muted}>&middot;</span>
                          <span className={theme.muted}>Order #{ret.orderNumber}</span>
                        </>
                      )}
                      {createdLabel && (
                        <>
                          <span className={theme.muted}>&middot;</span>
                          <span className={`text-[11px] ${theme.muted}`}>{createdLabel}</span>
                        </>
                      )}
                    </div>
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold shrink-0 ${statusMeta.className}`}
                    >
                      {statusMeta.label}
                    </span>
                  </div>

                  {/* Returned Items (Flat Rows) */}
                  {itemsList.length > 0 && (
                    <div className={`divide-y px-3.5 ${theme.itemList}`}>
                      {itemsList.map((it, idx) => {
                        const orderItems = Array.isArray(ret.orderId?.items) ? ret.orderId.items : [];
                        const { merged, refDoc, productLink, imageUrl } =
                          resolveReturnDisplayItem(it, orderItems);
                        const resolvedImg = imageUrl ? resolveImageUrl(imageUrl) : '';
                        const specs = extractCartItemSpecs({
                          ...(refDoc || {}),
                          ...merged,
                        });
                        const specParts = buildReturnItemSpecs(merged, specs, refDoc);

                        // Single-item cards consolidate refund amount + status here to avoid duplicate prices.
                        const primaryAmount =
                          isSingleItem && refundAmount > 0
                            ? formatInr(refundAmount)
                            : formatInrExact(merged.totalItemPrice);
                        const priceSubtext =
                          isSingleItem && refundAmount > 0 ? refundCaption : null;

                        return (
                          <div
                            key={it._id || idx}
                            className="py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-4"
                          >
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              <div className={`h-11 w-11 shrink-0 overflow-hidden rounded-lg border p-1 flex items-center justify-center ${theme.thumbBox}`}>
                                {productLink ? (
                                  <Link
                                    to={productLink}
                                    className="flex h-full w-full items-center justify-center hover:opacity-90 transition"
                                  >
                                    {resolvedImg ? (
                                      <img
                                        src={resolvedImg}
                                        alt={merged.title}
                                        className="h-full w-full object-contain"
                                      />
                                    ) : (
                                      <HiOutlineShoppingBag className={`h-5 w-5 ${theme.thumbIcon}`} />
                                    )}
                                  </Link>
                                ) : resolvedImg ? (
                                  <img
                                    src={resolvedImg}
                                    alt={merged.title}
                                    className="h-full w-full object-contain"
                                  />
                                ) : (
                                  <HiOutlineShoppingBag className={`h-5 w-5 ${theme.thumbIcon}`} />
                                )}
                              </div>

                              <div className="min-w-0 flex-1">
                                {productLink ? (
                                  <Link
                                    to={productLink}
                                    className={`block line-clamp-1 text-xs sm:text-[13px] font-semibold leading-snug transition ${theme.heading} ${theme.hoverLink}`}
                                  >
                                    {merged.title}
                                  </Link>
                                ) : (
                                  <p className={`line-clamp-1 text-xs sm:text-[13px] font-semibold leading-snug ${theme.heading}`}>
                                    {merged.title}
                                  </p>
                                )}

                                <p className={`mt-0.5 text-[11px] truncate ${theme.muted}`}>
                                  {specParts.join(' · ')}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-baseline justify-between sm:block sm:text-right shrink-0 pl-14 sm:pl-0 leading-tight">
                              <span className={`text-xs sm:text-[13px] font-bold tabular-nums sm:block ${theme.heading}`}>
                                {primaryAmount}
                              </span>
                              {priceSubtext && (
                                <span className={`text-[11px] sm:block sm:mt-0.5 ${theme.muted}`}>
                                  {priceSubtext}
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Unified Card Footer */}
                  {hasFooter && (
                    <div className={`flex flex-wrap items-center justify-between gap-2.5 border-t px-3.5 py-2 text-[11px] ${theme.cardFooter}`}>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 min-w-0 flex-1">
                        {showFooterRefund && (
                          <span className={theme.muted}>
                            Refund:{' '}
                            <span className={`font-semibold tabular-nums ${theme.heading}`}>
                              {formatInr(refundAmount)}
                            </span>{' '}
                            <span>({refundCaption.replace(/^refund\s+/i, '')})</span>
                          </span>
                        )}

                        {ret.reason && (
                          <p className={`min-w-0 wrap-break-word ${theme.muted}`}>
                            <span className={`font-medium ${theme.heading}`}>Reason:</span> {ret.reason}
                          </p>
                        )}

                        {imagesList.length > 0 && (
                          <div className="flex items-center gap-1.5 shrink-0">
                            {imagesList.map((img, idx) =>
                              onPreviewImage ? (
                                <button
                                  key={img.key || img.url || idx}
                                  type="button"
                                  onClick={() =>
                                    onPreviewImage({
                                      url: img.url,
                                      label: `${ret.returnNumber || 'Return Request'} · Photo ${idx + 1}`,
                                    })
                                  }
                                  className={`group relative h-7 w-7 overflow-hidden rounded border cursor-pointer transition ${theme.photoBtn}`}
                                  title="Preview uploaded return photo"
                                  aria-label={`Preview uploaded return photo ${idx + 1}`}
                                >
                                  <img
                                    src={img.url}
                                    alt={`Return upload ${idx + 1}`}
                                    className="h-full w-full object-cover"
                                  />
                                  <span className={`absolute inset-0 flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity ${theme.photoOverlay}`}>
                                    <HiOutlineEye className="h-3 w-3" />
                                  </span>
                                </button>
                              ) : (
                                <a
                                  key={img.key || img.url || idx}
                                  href={img.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className={`h-7 w-7 overflow-hidden rounded border hover:opacity-85 transition ${theme.photoBtn}`}
                                  title="View uploaded return photo"
                                >
                                  <img
                                    src={img.url}
                                    alt={`Return upload ${idx + 1}`}
                                    className="h-full w-full object-cover"
                                  />
                                </a>
                              )
                            )}
                          </div>
                        )}
                      </div>

                      {(canCancel || canViewOrder) && (
                        <div className="flex items-center gap-1.5 shrink-0 ml-auto">
                          {canCancel && (
                            <button
                              type="button"
                              disabled={cancellingReturnId === ret._id}
                              onClick={() => onCancelReturn(ret._id)}
                              className="rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50 cursor-pointer"
                            >
                              {cancellingReturnId === ret._id ? 'Cancelling…' : 'Cancel Request'}
                            </button>
                          )}
                          {canViewOrder && (
                            <button
                              type="button"
                              onClick={() => onViewOrder({ ...ret.orderId, items: ret.orderId.items || itemsList })}
                              className={`rounded-full border px-3 py-1 text-[11px] font-semibold cursor-pointer transition ${theme.viewOrderBtn}`}
                            >
                              View Order
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <ProfilePaginationBar
            currentPage={safePage}
            totalPages={totalPages}
            totalDocs={totalDocs}
            limit={limit}
            itemLabel="returns"
            ariaLabel="Returns pagination"
            loading={loading}
            variant={variant}
            onPageChange={onPageChange}
            onLimitChange={onLimitChange}
          />
        </div>
      )}
    </div>
  );
}
