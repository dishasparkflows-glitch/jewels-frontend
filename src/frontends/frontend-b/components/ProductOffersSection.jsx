import { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import {
  HiCheck,
  HiOutlineChevronDown,
  HiOutlineDuplicate,
  HiOutlineTag
} from 'react-icons/hi';
import toast from 'react-hot-toast';
import { formatInr } from '../../../shared/utils/media';
import { formatCouponScopeLabel } from '../../../shared/utils/coupon';
import { useCurrency } from '../contexts/CurrencyContext';

/**
 * Ticket-styled Available Offers accordion with one-click coupon copy for frontend-b.
 */
export default function ProductOffersSection({
  coupons = [],
  defaultOpen = true
}) {
  useCurrency();
  const [offersOpen, setOffersOpen] = useState(defaultOpen);
  const [copiedCode, setCopiedCode] = useState('');
  const copyTimerRef = useRef(null);

  useEffect(() => () => clearTimeout(copyTimerRef.current), []);

  const validCoupons = Array.isArray(coupons)
    ? coupons.filter((c) => c?.coupon?.code || c?.code)
    : [];

  if (validCoupons.length === 0) return null;

  const handleCopyCoupon = (code) => {
    if (!code || !navigator?.clipboard) return;
    navigator.clipboard
      .writeText(code)
      .then(() => {
        setCopiedCode(code);
        toast.success(`Coupon code "${code}" copied!`);
        clearTimeout(copyTimerRef.current);
        copyTimerRef.current = setTimeout(() => setCopiedCode(''), 2500);
      })
      .catch(() => {
        toast.error('Failed to copy coupon code');
      });
  };

  return (
    <div className="rounded-2xl border border-[#e3dff4] bg-gradient-to-br from-[#fcfbfe] via-white to-[#f6f4ff] p-3.5 shadow-2xs">
      {/* Header Toggle */}
      <button
        type="button"
        onClick={() => setOffersOpen((prev) => !prev)}
        aria-expanded={offersOpen}
        className="flex w-full items-center justify-between gap-2 text-left cursor-pointer select-none"
      >
        <span className="flex items-center gap-2 min-w-0">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#dcd7f3] bg-[#f4f2ff] text-[#2c2c54]">
            <HiOutlineTag className="h-3.5 w-3.5 -rotate-12" />
          </span>
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#2c2c54]">
            Available Offers
          </span>
          {validCoupons.length > 1 && (
            <span className="rounded-full bg-[#f2f0fa] px-2 py-0.5 text-[10px] font-semibold text-[#2c2c54]">
              {validCoupons.length}
            </span>
          )}
        </span>

        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#6d658f]">
          <span>{offersOpen ? 'Hide' : 'View'}</span>
          <HiOutlineChevronDown
            className={`h-3.5 w-3.5 transition-transform duration-200 ${
              offersOpen ? 'rotate-180' : ''
            }`}
          />
        </span>
      </button>

      {/* Offers Voucher List */}
      {offersOpen && (
        <div className="mt-2.5 space-y-2">
          {validCoupons.map((c, idx) => {
            const code = c.coupon?.code || c.code;
            const isPercentage = c.discount?.type === 'Percentage';
            const discountVal = Number(c.discount?.value || 0);
            const discountText = isPercentage
              ? `${discountVal}% Off`
              : `${formatInr(discountVal)} Off`;
            const minOrder = Number(c.discount?.minimumOrderAmount || 0);
            const scopeLabel = formatCouponScopeLabel(c);
            const subParts = [];
            if (scopeLabel) subParts.push(`Valid on ${scopeLabel}`);
            if (minOrder > 0) subParts.push(`Min. order ${formatInr(minOrder)}`);
            const subLabel =
              subParts.length > 0
                ? subParts.join(' · ')
                : (c.coupon?.description || c.description || '');
            const isCopied = copiedCode === code;

            return (
              <div
                key={c._id || code || idx}
                className="relative flex items-center justify-between gap-3 rounded-xl border border-[#eceaf6] bg-white px-3 py-2.5 hover:border-[#cfc8ee] transition-colors"
              >
                {/* Ticket Side Notches */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -left-1 top-1/2 h-2 w-2 -translate-y-1/2 rounded-full border-r border-[#eceaf6] bg-[#faf9ff]"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-1 top-1/2 h-2 w-2 -translate-y-1/2 rounded-full border-l border-[#eceaf6] bg-[#faf9ff]"
                />

                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopyCoupon(code)}
                      title="Copy coupon code"
                      className="inline-flex items-center gap-1 rounded-md border border-dashed border-[#b6a8eb] bg-[#faf9ff] px-2 py-0.5 font-mono text-[11px] font-semibold tracking-wider text-[#2c2c54] hover:border-[#2c2c54] hover:bg-[#f3f0fc] transition cursor-pointer shrink-0"
                    >
                      <span>{code}</span>
                      <HiOutlineDuplicate className="h-3 w-3 text-[#2c2c54] opacity-75" />
                    </button>
                    {discountVal > 0 && (
                      <span className="text-xs font-semibold text-[#2c2c54]">
                        {discountText}
                      </span>
                    )}
                  </div>

                  {subLabel && (
                    <p className="text-[11px] text-[#6d658f] truncate">
                      {subLabel}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleCopyCoupon(code)}
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold transition cursor-pointer shrink-0 ${
                    isCopied
                      ? 'bg-[#1f6f50] text-white'
                      : 'bg-[#2c2c54] text-white hover:bg-[#34286e]'
                  }`}
                >
                  {isCopied ? (
                    <>
                      <HiCheck className="h-3.5 w-3.5" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <span>Copy Code</span>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

ProductOffersSection.propTypes = {
  coupons: PropTypes.array,
  defaultOpen: PropTypes.bool
};
