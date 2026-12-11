import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  HiOutlineCalendar,
  HiOutlineCheck,
  HiOutlineChevronDown,
  HiOutlineChevronLeft,
  HiOutlineChevronRight,
  HiOutlineCube,
  HiOutlineEye,
  HiOutlineRefresh,
  HiOutlineSearch,
  HiOutlineShoppingBag,
  HiOutlineShoppingCart,
  HiOutlineStar,
  HiOutlineX,
} from 'react-icons/hi';
import { extractCartItemSpecs, formatInrExact } from '../../../../shared/utils/cartSpecs';
import { getOrderItemProductPath } from '../../../../shared/utils/media';
import { getReturnStatusMeta } from '../../../../shared/components/ReturnRequestModal';
import {
  formatOrderDateTime,
  getStatusBadgeMeta,
  resolveOrderItemImage,
  resolveOrderItemSku,
} from './orderHelpers';

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest First' },
  { value: 'oldest', label: 'Oldest First' },
  { value: 'amount_desc', label: 'Amount: High to Low' },
  { value: 'amount_asc', label: 'Amount: Low to High' },
];

const LIMIT_OPTIONS = [
  { value: 5, label: '5' },
  { value: 10, label: '10' },
  { value: 20, label: '20' },
];

function ThemeSelectDropdown({
  value,
  options,
  onChange,
  ariaLabel,
  direction = 'down',
  buttonClassName = 'min-w-[170px]',
  menuClassName = 'w-52',
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    const onDocClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    if (open) document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [open]);

  const activeOption = options.find((opt) => String(opt.value) === String(value)) || options[0];

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`inline-flex h-9 items-center justify-between gap-2 rounded-full border border-[#dcd8fa] bg-white px-3.5 sm:px-4 text-xs font-semibold text-[#2c2c54] shadow-2xs hover:border-[#2c2c54] transition cursor-pointer ${buttonClassName}`}
      >
        <span className="truncate">{activeOption?.label}</span>
        <HiOutlineChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-[#2c2c54] transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          className={`absolute right-0 z-30 rounded-2xl border border-[#eceaf6] bg-white p-1.5 shadow-xl ${
            direction === 'up' ? 'bottom-full mb-2' : 'top-full mt-2'
          } ${menuClassName}`}
        >
          {options.map((opt) => {
            const active = String(opt.value) === String(value);
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition cursor-pointer ${
                  active
                    ? 'bg-[#f4f2ff] font-semibold text-[#2c2c54]'
                    : 'text-[#433a6b] hover:bg-[#faf9ff]'
                }`}
              >
                <span>{opt.label}</span>
                {active && <HiOutlineCheck className="h-3.5 w-3.5 shrink-0 text-[#2c2c54]" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

const STATUS_TABS = [
  { key: 'all', label: 'All Orders' },
  { key: 'pending', label: 'Pending' },
  { key: 'processing', label: 'Processing' },
  { key: 'delivered', label: 'Delivered' },
  { key: 'cancelled', label: 'Cancelled' },
];

function getPageNumbers(currentPage, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages = [1];
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);
  if (start > 2) pages.push('...');
  for (let i = start; i <= end; i += 1) pages.push(i);
  if (end < totalPages - 1) pages.push('...');
  pages.push(totalPages);
  return pages;
}

export default function ProfileOrdersSection({
  orders,
  loadingOrders,
  orderPage,
  orderLimit,
  orderPagination,
  statusCounts,
  statusFilter,
  searchQuery,
  sortBy,
  onStatusChange,
  onSearchChange,
  onSortChange,
  onResetFilters,
  onPageChange,
  onLimitChange,
  onViewDetails,
  onWriteReview,
  onBuyAgain,
  onRequestReturn,
  reorderingId,
}) {
  const totalDocs = orderPagination?.totalDocs ?? orders.length;
  const totalPages = orderPagination?.totalPages ?? 1;

  return (
    <div className="space-y-4">
      {/* Top Heading + Search Input */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
        <div>
          <h1 className="fb-brand-font text-2xl sm:text-[26px] font-semibold text-[#2c2c54] leading-tight">
            My Orders
          </h1>
          <p className="text-xs text-[#5a527a] mt-0.5">
            Track, manage and buy again from your past orders.
          </p>
        </div>

        <div className="relative w-full sm:w-80">
          <HiOutlineSearch className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7b739c]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by order number, product or SKU..."
            className="h-10 w-full rounded-full border border-[#dcd7f3] bg-white pl-10 pr-8 text-xs text-[#2c2c54] placeholder:text-[#8d86aa] focus:border-[#2c2c54] focus:outline-none shadow-2xs transition"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-[#7b739c] hover:text-[#2c2c54] cursor-pointer"
            >
              <HiOutlineX className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Status Tabs + Filter Button */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e5e1f5]">
        <div className="flex items-center gap-5 overflow-x-auto no-scrollbar">
          {STATUS_TABS.map((tab) => {
            const count = statusCounts?.[tab.key] ?? 0;
            const active = statusFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => onStatusChange(tab.key)}
                className={`relative whitespace-nowrap pb-3 text-xs sm:text-[13px] transition-colors cursor-pointer ${
                  active
                    ? 'font-semibold text-[#2c2c54]'
                    : 'font-medium text-[#5a527a] hover:text-[#2c2c54]'
                }`}
              >
                <span>
                  {tab.label} ({count})
                </span>
                {active && (
                  <span className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-[#2c2c54]" />
                )}
              </button>
            );
          })}
        </div>

        {/* Direct Sort By Selector */}
        <div className="flex items-center gap-2 pb-2">
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7c749d] whitespace-nowrap">
            Sort By:
          </span>
          <ThemeSelectDropdown
            value={sortBy}
            options={SORT_OPTIONS}
            onChange={onSortChange}
            ariaLabel="Sort orders by"
            direction="down"
            buttonClassName="min-w-[165px] sm:min-w-[185px]"
            menuClassName="w-52"
          />
        </div>
      </div>

      {/* Orders List / Loading / Empty State */}
      {loadingOrders && orders.length === 0 ? (
        <div className="space-y-4">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="rounded-2xl border border-[#eceaf6] bg-white p-5 space-y-3 animate-pulse"
            >
              <div className="flex justify-between">
                <div className="h-4 w-44 rounded bg-[#eeecf8]" />
                <div className="h-4 w-24 rounded bg-[#eeecf8]" />
              </div>
              <div className="h-16 rounded-xl bg-[#faf9ff]" />
            </div>
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-2xl border border-[#eceaf6] bg-white py-14 px-6 text-center space-y-3 shadow-2xs">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#f4f2ff] text-[#2c2c54]">
            <HiOutlineCube className="h-7 w-7" />
          </div>
          <h3 className="text-sm font-semibold text-[#2c2c54]">
            {searchQuery || statusFilter !== 'all'
              ? 'No matching orders found'
              : 'No orders placed yet'}
          </h3>
          <p className="text-xs text-[#5a527a] max-w-sm mx-auto">
            {searchQuery || statusFilter !== 'all'
              ? 'Try clearing your search or switching status filters to view more orders.'
              : 'Explore our certified jewellery collections and place your first order.'}
          </p>
          {searchQuery || statusFilter !== 'all' ? (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-block rounded-full border border-[#dcd7f3] bg-white px-5 py-2 text-xs font-semibold text-[#2c2c54] hover:bg-[#f4f2ff] transition cursor-pointer"
            >
              Clear Filters
            </button>
          ) : (
            <Link
              to="/shop"
              className="inline-block rounded-full bg-[#2c2c54] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#3a2e78] transition"
            >
              Start Shopping
            </Link>
          )}
        </div>
      ) : (
        <div className={`space-y-4 transition-opacity ${loadingOrders ? 'opacity-65' : ''}`}>
          {orders.map((ord) => {
            const ordId = ord._id || ord.id;
            const orderStatus = String(ord.orderStatus || 'pending').toLowerCase();
            const badge = getStatusBadgeMeta(orderStatus);
            const BadgeIcon = badge.Icon;
            const placedDate = formatOrderDateTime(
              ord.meta?.createdAt || ord.orderTimeline?.placed?.at
            );
            const orderTotal = ord.pricing?.total ?? 0;
            const items = Array.isArray(ord.items) ? ord.items : [];
            const isDelivered = ['delivered', 'completed'].includes(orderStatus);
            const isCancelled = ['cancelled', 'failed'].includes(orderStatus);

            return (
              <article
                key={ordId}
                className="overflow-hidden rounded-2xl border border-[#eceaf6] bg-white shadow-2xs hover:border-[#cfc7ee] transition-colors"
              >
                {/* Order Card Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f0eef9] bg-[#faf9ff]/80 px-4 sm:px-5 py-3">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    <span className="inline-flex items-center gap-2 text-xs sm:text-[13px] font-semibold text-[#2c2c54]">
                      <HiOutlineCube className="h-4 w-4 text-[#2c2c54] shrink-0" />
                      <span>
                        Order #{ord.orderNumber || String(ordId).slice(-6).toUpperCase()}
                      </span>
                    </span>
                    {placedDate && (
                      <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs text-[#5a527a]">
                        <HiOutlineCalendar className="h-3.5 w-3.5 text-[#8d86aa] shrink-0" />
                        <span>{placedDate}</span>
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-4 ml-auto">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badge.className}`}
                    >
                      <BadgeIcon className="h-3.5 w-3.5" />
                      <span>{badge.label}</span>
                    </span>

                    <div className="border-l border-[#e6e2f5] pl-4 text-right leading-tight">
                      <span className="block text-[10.5px] text-[#5a527a]">Order Total</span>
                      <span className="text-xs sm:text-sm font-bold text-[#2c2c54] tabular-nums">
                        {formatInrExact(orderTotal)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Order Items */}
                <div className="divide-y divide-[#f2f0fa] px-4 sm:px-5">
                  {items.map((item, idx) => {
                    const productLink = getOrderItemProductPath(item);
                    const imageUrl = resolveOrderItemImage(item);
                    const sku = resolveOrderItemSku(item);
                    const refDoc =
                      item.refId && typeof item.refId === 'object' ? item.refId : null;
                    const title =
                      item.title || item.name || refDoc?.basicInfo?.title || 'Jewellery Item';
                    const specs = extractCartItemSpecs({
                      ...(refDoc || {}),
                      ...item,
                    });
                    const metalLabel =
                      specs.metalDisplay || item.selectedMetal || '';
                    const colorLabel = specs.metalColor || '';
                    const caratVal = specs.caratDisplay || refDoc?.carat || '';
                    const sizeVal = specs.sizeDisplay || item.selectedSize || '';
                    const itemPrice =
                      item.totalItemPrice ?? Number(item.price || 0) * Number(item.quantity || 1);

                    return (
                      <div
                        key={item._id || idx}
                        className="py-3.5 sm:py-4 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2.5 sm:gap-4"
                      >
                        <div className="flex items-start gap-3 sm:gap-3.5 min-w-0 flex-1">
                          <div className="h-16 w-16 sm:h-[74px] sm:w-[74px] shrink-0 overflow-hidden rounded-xl border border-[#eceaf6] bg-[#faf9ff] p-1.5 flex items-center justify-center">
                            {productLink ? (
                              <Link
                                to={productLink}
                                className="flex h-full w-full items-center justify-center hover:opacity-90 transition"
                              >
                                {imageUrl ? (
                                  <img
                                    src={imageUrl}
                                    alt={title}
                                    className="h-full w-full object-contain"
                                  />
                                ) : (
                                  <HiOutlineShoppingBag className="h-6 w-6 text-[#b4add2]" />
                                )}
                              </Link>
                            ) : imageUrl ? (
                              <img
                                src={imageUrl}
                                alt={title}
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
                                className="block line-clamp-2 text-xs sm:text-[13.5px] font-semibold leading-snug text-[#2c2c54] hover:text-[#2c2c54] transition"
                              >
                                {title}
                              </Link>
                            ) : (
                              <p className="line-clamp-2 text-xs sm:text-[13.5px] font-semibold leading-snug text-[#2c2c54]">
                                {title}
                              </p>
                            )}

                            <div className="flex flex-wrap items-center gap-x-4 gap-y-0.5 text-[11px] text-[#5a527a]">
                              {sku && (
                                <span>
                                  SKU: <span className="font-medium text-[#2c2c54]">{sku}</span>
                                </span>
                              )}
                              <span>
                                Qty:{' '}
                                <span className="font-medium text-[#2c2c54]">
                                  {item.quantity || 1}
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
                                    <span className="font-semibold text-[#2c2c54]">{caratVal}</span>
                                  </span>
                                )}
                                {sizeVal && (
                                  <span>
                                    Size:{' '}
                                    <span className="font-semibold text-[#2c2c54]">{sizeVal}</span>
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="self-end sm:self-auto shrink-0 text-right leading-tight pt-0.5">
                          <span className="block text-[10.5px] text-[#5a527a]">Item Price</span>
                          <span className="text-xs sm:text-sm font-bold text-[#2c2c54] tabular-nums">
                            {formatInrExact(itemPrice)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Action Footer Bar */}
                <div className="flex flex-wrap items-center justify-end gap-2.5 px-4 sm:px-5 pb-4 pt-1">
                  {isDelivered && (() => {
                    const retReq = ord.returnRequest;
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
                    return onRequestReturn ? (
                      <button
                        type="button"
                        onClick={() => onRequestReturn(ord)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#dcd7f3] bg-white px-4 py-1.5 text-xs font-semibold text-[#2c2c54] hover:bg-[#f4f2ff] hover:border-[#2c2c54] transition cursor-pointer"
                      >
                        <HiOutlineRefresh className="h-3.5 w-3.5 text-[#2c2c54]" />
                        <span>Return</span>
                      </button>
                    ) : null;
                  })()}

                  {isDelivered && (
                    <button
                      type="button"
                      onClick={() => items[0] && onWriteReview(items[0], ord)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#dcd7f3] bg-white px-4 py-1.5 text-xs font-semibold text-[#2c2c54] hover:bg-[#f4f2ff] hover:border-[#2c2c54] transition cursor-pointer"
                    >
                      <HiOutlineStar className="h-3.5 w-3.5 text-[#2c2c54]" />
                      <span>Write Review</span>
                    </button>
                  )}

                  {!isCancelled && (
                    <button
                      type="button"
                      disabled={reorderingId === ordId}
                      onClick={() => onBuyAgain(ord)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#2c2c54] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#3a2e78] disabled:opacity-60 transition cursor-pointer"
                    >
                      <HiOutlineShoppingCart
                        className={`h-3.5 w-3.5 ${reorderingId === ordId ? 'animate-spin' : ''}`}
                      />
                      <span>{reorderingId === ordId ? 'Adding…' : 'Buy Again'}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onViewDetails(ord)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#dcd7f3] bg-white px-4 py-1.5 text-xs font-semibold text-[#2c2c54] hover:bg-[#f4f2ff] hover:border-[#2c2c54] transition cursor-pointer"
                  >
                    <HiOutlineEye className="h-3.5 w-3.5 text-[#5a527a]" />
                    <span>View Details</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Pagination Bar */}
      {totalDocs > 0 && (totalPages > 1 || totalDocs > 5) && (
        <nav
          aria-label="Orders pagination"
          className="flex flex-col sm:flex-row items-center justify-between gap-3 rounded-2xl border border-[#eceaf6] bg-white px-4 sm:px-5 py-3 shadow-2xs"
        >
          <p className="text-xs text-[#5a527a]">
            Showing{' '}
            <span className="font-semibold text-[#2c2c54]">
              {Math.min((orderPage - 1) * orderLimit + 1, totalDocs)} –{' '}
              {Math.min(orderPage * orderLimit, totalDocs)}
            </span>{' '}
            of <span className="font-semibold text-[#2c2c54]">{totalDocs}</span> orders
          </p>

          <div className="flex flex-wrap items-center justify-center gap-1.5">
            <button
              type="button"
              onClick={() => onPageChange(orderPage - 1)}
              disabled={orderPage <= 1 || loadingOrders}
              aria-label="Previous page"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#dcd7f3] bg-white text-[#2c2c54] hover:border-[#2c2c54] disabled:opacity-40 disabled:pointer-events-none transition cursor-pointer"
            >
              <HiOutlineChevronLeft className="h-4 w-4" />
            </button>

            {getPageNumbers(orderPage, totalPages).map((pageNum, idx) =>
              pageNum === '...' ? (
                <span key={`ellipsis-${idx}`} className="px-1.5 text-xs text-[#8d86aa] select-none">
                  …
                </span>
              ) : (
                <button
                  key={pageNum}
                  type="button"
                  onClick={() => onPageChange(pageNum)}
                  disabled={loadingOrders}
                  className={`inline-flex h-8 min-w-[32px] items-center justify-center rounded-lg px-2 text-xs font-semibold transition cursor-pointer ${
                    pageNum === orderPage
                      ? 'bg-[#2c2c54] text-white shadow-2xs'
                      : 'border border-[#dcd7f3] bg-white text-[#2c2c54] hover:border-[#2c2c54]'
                  }`}
                >
                  {pageNum}
                </button>
              )
            )}

            <button
              type="button"
              onClick={() => onPageChange(orderPage + 1)}
              disabled={orderPage >= totalPages || loadingOrders}
              aria-label="Next page"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#dcd7f3] bg-white text-[#2c2c54] hover:border-[#2c2c54] disabled:opacity-40 disabled:pointer-events-none transition cursor-pointer"
            >
              <HiOutlineChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs text-[#5a527a]">
            <span>Per page:</span>
            <ThemeSelectDropdown
              value={orderLimit}
              options={LIMIT_OPTIONS}
              onChange={(val) => onLimitChange(Number(val) || 5)}
              ariaLabel="Orders per page"
              direction="up"
              buttonClassName="min-w-[68px]"
              menuClassName="w-24"
            />
          </div>
        </nav>
      )}
    </div>
  );
}
