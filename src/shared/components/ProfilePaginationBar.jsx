import { useEffect, useRef, useState } from 'react';
import {
  HiOutlineCheck,
  HiOutlineChevronDown,
  HiOutlineChevronLeft,
  HiOutlineChevronRight,
} from 'react-icons/hi';

const DEFAULT_LIMIT_OPTIONS = [
  { value: 5, label: '5' },
  { value: 10, label: '10' },
  { value: 20, label: '20' },
];

const VARIANT_THEMES = {
  navy: {
    container: 'border-[#eceaf6] bg-white',
    text: 'text-[#5a527a]',
    strongText: 'text-[#2c2c54]',
    navBtn: 'border-[#dcd7f3] bg-white text-[#2c2c54] hover:border-[#2c2c54]',
    activeBtn: 'bg-[#2c2c54] text-white shadow-2xs',
    inactiveBtn: 'border border-[#dcd7f3] bg-white text-[#2c2c54] hover:border-[#2c2c54]',
    ellipsis: 'text-[#8d86aa]',
    dropdownBtn: 'border-[#dcd8fa] text-[#2c2c54] hover:border-[#2c2c54]',
    dropdownIcon: 'text-[#2c2c54]',
    dropdownMenu: 'border-[#eceaf6]',
    dropdownActive: 'bg-[#f4f2ff] font-semibold text-[#2c2c54]',
    dropdownItem: 'text-[#433a6b] hover:bg-[#faf9ff]',
  },
  indigo: {
    container: 'border-[#eceaf6] bg-white',
    text: 'text-[#5a527a]',
    strongText: 'text-[#241b52]',
    navBtn: 'border-[#dcd7f3] bg-white text-[#241b52] hover:border-[#6f57d2]',
    activeBtn: 'bg-[#241b52] text-white shadow-2xs',
    inactiveBtn: 'border border-[#dcd7f3] bg-white text-[#241b52] hover:border-[#6f57d2]',
    ellipsis: 'text-[#8d86aa]',
    dropdownBtn: 'border-[#dcd8fa] text-[#241b52] hover:border-[#6f57d2]',
    dropdownIcon: 'text-[#6f57d2]',
    dropdownMenu: 'border-[#eceaf6]',
    dropdownActive: 'bg-[#f4f2ff] font-semibold text-[#241b52]',
    dropdownItem: 'text-[#433a6b] hover:bg-[#faf9ff]',
  },
  stone: {
    container: 'border-stone-200/80 bg-white',
    text: 'text-stone-500',
    strongText: 'text-stone-800',
    navBtn: 'border-[#EFE8DD] bg-white text-stone-700 hover:bg-[#FAF7F2] hover:border-[#8b6f4e] hover:text-[#8b6f4e]',
    activeBtn: 'border shadow-2xs font-semibold',
    activeStyle: {
      backgroundColor: 'var(--btn-primary-bg, #8c6536)',
      color: 'var(--btn-primary-text, #ffffff)',
      borderColor: 'var(--btn-primary-bg, #8c6536)',
    },
    inactiveBtn: 'bg-white text-stone-700 border border-[#EFE8DD] hover:bg-[#FAF7F2]',
    ellipsis: 'text-stone-400',
    dropdownBtn: 'border-[#EFE8DD] text-stone-700 hover:border-[#8b6f4e]',
    dropdownIcon: 'text-stone-600',
    dropdownMenu: 'border-stone-200',
    dropdownActive: 'bg-[#FAF7F2] font-semibold text-stone-900',
    dropdownItem: 'text-stone-700 hover:bg-stone-50',
  },
};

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

export default function ProfilePaginationBar({
  currentPage = 1,
  totalPages = 1,
  totalDocs = 0,
  limit = 5,
  limitOptions = DEFAULT_LIMIT_OPTIONS,
  itemLabel = 'items',
  ariaLabel = 'Pagination',
  loading = false,
  variant = 'navy',
  onPageChange,
  onLimitChange,
}) {
  const [limitOpen, setLimitOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    const onDocClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setLimitOpen(false);
      }
    };
    if (limitOpen) document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [limitOpen]);

  if (totalDocs <= 0) return null;

  const theme = VARIANT_THEMES[variant] || VARIANT_THEMES.navy;
  const safeTotalPages = Math.max(1, Number(totalPages) || 1);
  const safePage = Math.min(Math.max(1, Number(currentPage) || 1), safeTotalPages);
  const safeLimit = Number(limit) || 5;
  const activeOption = limitOptions.find((opt) => Number(opt.value) === safeLimit) || limitOptions[0];

  return (
    <nav
      aria-label={ariaLabel}
      className={`flex flex-col sm:flex-row items-center justify-between gap-3 rounded-2xl border px-4 sm:px-5 py-3 shadow-2xs ${theme.container}`}
    >
      <p className={`text-xs ${theme.text}`}>
        Showing{' '}
        <span className={`font-semibold ${theme.strongText}`}>
          {Math.min((safePage - 1) * safeLimit + 1, totalDocs)} –{' '}
          {Math.min(safePage * safeLimit, totalDocs)}
        </span>{' '}
        of <span className={`font-semibold ${theme.strongText}`}>{totalDocs}</span> {itemLabel}
      </p>

      <div className="flex flex-wrap items-center justify-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange?.(safePage - 1)}
          disabled={safePage <= 1 || loading}
          aria-label="Previous page"
          className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border disabled:opacity-40 disabled:pointer-events-none transition cursor-pointer ${theme.navBtn}`}
        >
          <HiOutlineChevronLeft className="h-4 w-4" />
        </button>

        {getPageNumbers(safePage, safeTotalPages).map((pageNum, idx) =>
          pageNum === '...' ? (
            <span key={`ellipsis-${idx}`} className={`px-1.5 text-xs select-none ${theme.ellipsis}`}>
              …
            </span>
          ) : (
            <button
              key={pageNum}
              type="button"
              onClick={() => onPageChange?.(pageNum)}
              disabled={loading}
              style={pageNum === safePage && theme.activeStyle ? theme.activeStyle : undefined}
              className={`inline-flex h-8 min-w-[32px] items-center justify-center rounded-lg px-2 text-xs font-semibold transition cursor-pointer ${
                pageNum === safePage ? theme.activeBtn : theme.inactiveBtn
              }`}
            >
              {pageNum}
            </button>
          )
        )}

        <button
          type="button"
          onClick={() => onPageChange?.(safePage + 1)}
          disabled={safePage >= safeTotalPages || loading}
          aria-label="Next page"
          className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border disabled:opacity-40 disabled:pointer-events-none transition cursor-pointer ${theme.navBtn}`}
        >
          <HiOutlineChevronRight className="h-4 w-4" />
        </button>
      </div>

      <div className={`flex items-center gap-2 text-xs ${theme.text}`}>
        <span>Per page:</span>
        <div ref={wrapRef} className="relative">
          <button
            type="button"
            aria-label={`${itemLabel} per page`}
            aria-expanded={limitOpen}
            onClick={() => setLimitOpen((prev) => !prev)}
            className={`inline-flex h-9 min-w-[68px] items-center justify-between gap-2 rounded-full border bg-white px-3.5 text-xs font-semibold shadow-2xs transition cursor-pointer ${theme.dropdownBtn}`}
          >
            <span className="truncate">{activeOption?.label}</span>
            <HiOutlineChevronDown
              className={`h-3.5 w-3.5 shrink-0 transition-transform ${theme.dropdownIcon} ${
                limitOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {limitOpen && (
            <div
              className={`absolute right-0 bottom-full mb-2 z-30 w-24 rounded-2xl border bg-white p-1.5 shadow-xl ${theme.dropdownMenu}`}
            >
              {limitOptions.map((opt) => {
                const active = Number(opt.value) === safeLimit;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      onLimitChange?.(Number(opt.value) || 5);
                      setLimitOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition cursor-pointer ${
                      active ? theme.dropdownActive : theme.dropdownItem
                    }`}
                  >
                    <span>{opt.label}</span>
                    {active && <HiOutlineCheck className={`h-3.5 w-3.5 shrink-0 ${theme.dropdownIcon}`} />}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
