import { useEffect, useMemo, useState } from 'react';
import {
  HiOutlineCheck,
  HiOutlineMinus,
  HiOutlinePlus,
  HiOutlineSearch,
  HiOutlineTrash,
  HiOutlineX,
} from 'react-icons/hi';
import { useCurrency } from '../contexts/CurrencyContext';
import {
  displayInputToInr,
  formatPresetPriceLabel,
  inrToDisplayInput,
} from '../../../shared/utils/priceFilterCurrency';

function ShapeSilhouette({ name = '', code = '' }) {
  const lower = String(code || name).toLowerCase();
  let path = null;

  if (lower.includes('heart')) {
    path = (
      <path
        d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      />
    );
  } else if (lower.includes('round')) {
    path = <circle cx="12" cy="12" r="7.5" fill="none" stroke="currentColor" strokeWidth="1.5" />;
  } else if (lower.includes('oval')) {
    path = <ellipse cx="12" cy="12" rx="5.5" ry="8" fill="none" stroke="currentColor" strokeWidth="1.5" />;
  } else if (lower.includes('cushion')) {
    path = <rect x="4.5" y="4.5" width="15" height="15" rx="4" fill="none" stroke="currentColor" strokeWidth="1.5" />;
  } else if (lower.includes('emerald') || lower.includes('rectangular')) {
    path = <rect x="5.5" y="3.5" width="13" height="17" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.5" />;
  } else if (lower.includes('pear')) {
    path = (
      <path
        d="M12 3.5C9.5 8 6 12.5 6 16a6 6 0 0012 0c0-3.5-3.5-8-6-12.5z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      />
    );
  } else if (lower.includes('marquise')) {
    path = (
      <path
        d="M12 2.5C7.5 7 4 12 4 12s3.5 5 8 9.5c4.5-4.5 8-9.5 8-9.5s-3.5-5-8-9.5z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      />
    );
  } else if (lower.includes('princess')) {
    path = <rect x="4.5" y="4.5" width="15" height="15" rx="0.5" fill="none" stroke="currentColor" strokeWidth="1.5" />;
  }

  if (!path) return null;
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 text-[#2c2c54]/80 shrink-0">
      {path}
    </svg>
  );
}

function formatStoneName(name) {
  if (!name) return '';
  return String(name)
    .toLowerCase()
    .split(' ')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function ThemeCheckbox({ checked, onChange, labelContent, count }) {
  return (
    <label className="flex cursor-pointer items-center py-1 text-xs sm:text-[13px] text-[#2c2c54] hover:text-[#2c2c54] select-none transition-colors">
      <span className="flex items-center gap-2.5 min-w-0">
        <span className="relative flex h-4 w-4 shrink-0 items-center justify-center">
          <input
            type="checkbox"
            checked={checked}
            onChange={onChange}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                onChange();
              }
            }}
            className="peer sr-only"
          />
          <span className="flex h-4 w-4 items-center justify-center rounded-[5px] border border-[#cfc8ef] bg-white transition peer-checked:border-[#2c2c54] peer-checked:bg-[#2c2c54] peer-focus-visible:ring-2 peer-focus-visible:ring-[#2c2c54]/35">
            {checked && <HiOutlineCheck className="h-3 w-3 text-white stroke-[2.5]" />}
          </span>
        </span>
        {labelContent}
        {typeof count === 'number' && (
          <span className="shrink-0 text-[11px] font-normal text-[#8d86aa] tabular-nums">
            ({count})
          </span>
        )}
      </span>
    </label>
  );
}

function FilterGroup({ title, children, defaultOpen = false }) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  useEffect(() => {
    if (defaultOpen) setIsOpen(true);
  }, [defaultOpen]);

  return (
    <div className="border-b border-[#eceaf6] py-3.5">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex w-full items-center justify-between gap-3 text-left text-xs font-semibold uppercase tracking-[0.08em] text-[#2c2c54] hover:text-[#2c2c54] select-none cursor-pointer"
        aria-expanded={isOpen}
      >
        <span>{title}</span>
        {isOpen ? (
          <HiOutlineMinus className="h-3.5 w-3.5 text-[#8d86aa] shrink-0" />
        ) : (
          <HiOutlinePlus className="h-3.5 w-3.5 text-[#8d86aa] shrink-0" />
        )}
      </button>
      {isOpen && <div className="space-y-2.5 pt-3 pb-1">{children}</div>}
    </div>
  );
}

function FilterOptionsList({ filter, isOptionSelected, handleToggleOption }) {
  const [searchTerm, setSearchTerm] = useState('');

  const selectedOptions = useMemo(
    () =>
      filter.options.filter((opt) => {
        const optVal = opt.value || opt.name || opt._id;
        const optName = opt.name || opt.value || opt._id;
        return isOptionSelected(filter.key, optVal, optName);
      }),
    [filter, isOptionSelected]
  );

  const displayedOptions = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    if (!q) return filter.options;
    return filter.options.filter((opt) => {
      const name = String(opt.name || opt.value || opt.title || '').toLowerCase();
      const stone = String(opt.stoneName || '').toLowerCase();
      return name.includes(q) || stone.includes(q);
    });
  }, [filter.options, searchTerm]);

  const showSearch =
    filter.key === 'gemstone' ||
    filter.key === 'gemstoneShape' ||
    filter.key === 'birthMonth' ||
    filter.options.length > 7;

  return (
    <div className="space-y-2">
      {selectedOptions.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pb-1">
          {selectedOptions.map((opt) => {
            const optVal = opt.value || opt.name || opt._id;
            const optName = opt.name || opt.value || opt._id;
            return (
              <button
                key={opt._id || optVal}
                type="button"
                onClick={() => handleToggleOption(filter.key, optVal, optName)}
                className="inline-flex items-center gap-1 rounded-full border border-[#dcd7f3] bg-[#f4f2ff] px-2.5 py-1 text-[11px] font-medium text-[#2c2c54] hover:bg-[#f2f0fa] transition cursor-pointer"
                title={`Remove ${optName}`}
              >
                <span>
                  {optName}
                  {filter.key === 'birthMonth' && opt.stoneName
                    ? ` (${formatStoneName(opt.stoneName)})`
                    : ''}
                </span>
                <HiOutlineX className="h-3 w-3 text-[#2c2c54]" />
              </button>
            );
          })}
        </div>
      )}

      {showSearch && (
        <div className="relative flex items-center">
          <HiOutlineSearch className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#8d86aa]" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={`Search ${filter.title}...`}
            className="h-8 w-full rounded-lg border border-[#dcd7f3] bg-[#faf9ff] pl-8 pr-7 text-xs text-[#2c2c54] placeholder:text-[#8d86aa] focus:border-[#2c2c54] focus:bg-white focus:outline-none"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              className="absolute right-2 p-0.5 text-[#8d86aa] hover:text-[#2c2c54] cursor-pointer"
              aria-label="Clear search"
            >
              <HiOutlineX className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}

      <div className="max-h-60 space-y-1 overflow-y-auto no-scrollbar pr-0.5">
        {displayedOptions.length === 0 ? (
          <p className="py-1.5 text-xs italic text-[#8d86aa]">No matches found</p>
        ) : (
          displayedOptions.map((opt) => {
            const optVal = opt.value || opt.name || opt._id;
            const optName = opt.name || opt.value || opt._id;
            const isChecked = isOptionSelected(filter.key, optVal, optName);
            const isGradient =
              opt.colorCode && opt.colorCodeEnd && opt.colorCode !== opt.colorCodeEnd;
            const swatchBg = isGradient
              ? `linear-gradient(135deg, ${opt.colorCode} 0%, ${opt.colorCodeEnd} 100%)`
              : opt.colorCode || '#8A4F7D';

            return (
              <ThemeCheckbox
                key={opt._id || optVal}
                checked={isChecked}
                onChange={() => handleToggleOption(filter.key, optVal, optName)}
                count={opt.count}
                labelContent={
                  <>
                    {filter.key === 'gemstone' && (
                      <span
                        style={{ background: swatchBg }}
                        className="h-4 w-4 rounded-full border border-[#dcd7f3] shrink-0"
                      />
                    )}
                    {filter.key === 'gemstoneShape' && (
                      <ShapeSilhouette name={optName} code={opt.code || optVal} />
                    )}
                    {filter.key === 'birthMonth' && (
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#eceaf6] bg-[#faf9ff]">
                        {opt.imageUrl ? (
                          <img
                            src={opt.imageUrl}
                            alt={optName}
                            className="h-full w-full object-cover"
                            loading="lazy"
                          />
                        ) : (
                          <span className="h-2.5 w-2.5 rounded-full bg-[#dcd7f3]" />
                        )}
                      </span>
                    )}
                    <span
                      className={`truncate ${
                        isChecked ? 'font-semibold text-[#2c2c54]' : 'text-[#433a6b]'
                      }`}
                    >
                      {optName}
                      {filter.key === 'birthMonth' && opt.stoneName && (
                        <span className="ml-1 text-[11px] font-normal text-[#8d86aa]">
                          ({formatStoneName(opt.stoneName)})
                        </span>
                      )}
                    </span>
                  </>
                }
              />
            );
          })
        )}
      </div>
    </div>
  );
}

export default function ShopFilterSidebar({
  filters = [],
  loading = false,
  params,
  onFilterChange,
  onPriceChange,
  onClearAll,
  filtersActive = false,
  currentCategoryParam = '',
}) {
  const { selectedCurrency } = useCurrency();
  const currencySymbol = selectedCurrency?.symbol || '₹';
  const minPrice = params.get('minPrice') || '';
  const maxPrice = params.get('maxPrice') || '';
  const priceRangesParam = params.get('priceRanges') || '';

  const selectedPriceRanges = useMemo(
    () =>
      priceRangesParam
        ? priceRangesParam.split(',').map((s) => s.trim()).filter(Boolean)
        : [],
    [priceRangesParam]
  );

  const [localMin, setLocalMin] = useState(() => inrToDisplayInput(minPrice, selectedCurrency));
  const [localMax, setLocalMax] = useState(() => inrToDisplayInput(maxPrice, selectedCurrency));
  const [showCustomPrice, setShowCustomPrice] = useState(Boolean(minPrice || maxPrice));

  useEffect(() => {
    setLocalMin(inrToDisplayInput(minPrice, selectedCurrency));
  }, [minPrice, selectedCurrency]);

  useEffect(() => {
    setLocalMax(inrToDisplayInput(maxPrice, selectedCurrency));
  }, [maxPrice, selectedCurrency]);

  useEffect(() => {
    if (minPrice || maxPrice) setShowCustomPrice(true);
  }, [minPrice, maxPrice]);

  const handleTogglePricePreset = (rangeVal) => {
    const val = String(rangeVal || '').trim();
    if (!val) return;
    const exists = selectedPriceRanges.includes(val);
    const next = exists
      ? selectedPriceRanges.filter((item) => item !== val)
      : [...selectedPriceRanges, val];
    onFilterChange('priceRanges', next.join(','));
  };

  const formatPresetRangeLabel = (opt) => formatPresetPriceLabel(opt, selectedCurrency);

  const handlePriceSubmit = (e) => {
    e.preventDefault();
    if (localMin && localMax && Number(localMin) > Number(localMax)) return;
    onPriceChange(
      displayInputToInr(localMin, selectedCurrency),
      displayInputToInr(localMax, selectedCurrency)
    );
  };

  const isOptionSelected = (filterKey, optionValue, optionName) => {
    if (filterKey === 'category') {
      const activeCat = (params.get('category') || currentCategoryParam || '').toLowerCase();
      return (
        activeCat === String(optionValue || '').toLowerCase() ||
        activeCat === String(optionName || '').toLowerCase()
      );
    }
    const rawVal = params.get(filterKey) || '';
    if (!rawVal) return false;
    const parts = rawVal.split(',').map((s) => s.trim().toLowerCase());
    return (
      parts.includes(String(optionValue).toLowerCase()) ||
      parts.includes(String(optionName).toLowerCase())
    );
  };

  const handleToggleOption = (filterKey, optionValue, optionName) => {
    const val = optionValue || optionName;
    if (filterKey === 'category') {
      const current = (params.get('category') || currentCategoryParam || '').toLowerCase();
      const isCurrent =
        current === String(val || '').toLowerCase() ||
        current === String(optionName || '').toLowerCase();
      onFilterChange('category', isCurrent ? '' : val, true);
      return;
    }

    const rawVal = params.get(filterKey) || '';
    const parts = rawVal ? rawVal.split(',').map((s) => s.trim()).filter(Boolean) : [];
    const lowerVal = String(val).toLowerCase();
    const existingIdx = parts.findIndex((p) => p.toLowerCase() === lowerVal);
    const nextParts =
      existingIdx >= 0 ? parts.filter((_, idx) => idx !== existingIdx) : [...parts, val];
    onFilterChange(filterKey, nextParts.join(','));
  };

  const visibleFilters = filters.filter((f) => {
    if (f.enabled === false) return false;
    if (f.type === 'checkbox' && (!f.options || f.options.length === 0)) return false;
    return true;
  });

  return (
    <aside
      aria-label="Product filters"
      className="rounded-2xl border border-[#eceaf6] bg-white p-4 sm:p-5 shadow-2xs"
    >
      <div className="flex items-center justify-between border-b border-[#eceaf6] pb-3">
        <h2 className="text-xs sm:text-[13px] font-bold uppercase tracking-[0.12em] text-[#2c2c54]">
          Filters
        </h2>
        {filtersActive && (
          <button
            type="button"
            onClick={onClearAll}
            className="inline-flex items-center gap-1 rounded-lg border border-[#dcd7f3] bg-[#faf9ff] px-2.5 py-1 text-[11px] font-semibold text-[#2c2c54] hover:bg-[#f2f0fa] transition cursor-pointer"
          >
            <HiOutlineTrash className="h-3.5 w-3.5" />
            <span>Clear All</span>
          </button>
        )}
      </div>

      <div className="divide-y divide-transparent">
        {loading && visibleFilters.length === 0 ? (
          <div className="space-y-3 py-5">
            <div className="h-5 rounded bg-[#f2f0fa]/60 animate-pulse" />
            <div className="h-5 rounded bg-[#f2f0fa]/60 animate-pulse" />
            <div className="h-5 rounded bg-[#f2f0fa]/60 animate-pulse" />
          </div>
        ) : visibleFilters.length === 0 ? (
          <p className="py-5 text-xs text-[#8d86aa]">No filters available for this selection.</p>
        ) : (
          visibleFilters.map((filter) => {
            if (filter.type === 'range' || filter.key === 'price') {
              const presetOptions =
                Array.isArray(filter.options) && filter.options.length > 0
                  ? filter.options
                  : Array.isArray(filter.priceRanges)
                    ? filter.priceRanges
                    : [];
              const hasPriceActive = Boolean(
                minPrice || maxPrice || selectedPriceRanges.length > 0
              );
              const rawTitle = String(filter.title || '').trim();
              const rangeTitle = /price|budget|cost/i.test(rawTitle) ? rawTitle : 'Price Range';

              return (
                <FilterGroup
                  key={filter.id || filter.key}
                  title={rangeTitle}
                  defaultOpen={hasPriceActive}
                >
                  <div className="space-y-3">
                    {presetOptions.length > 0 && (
                      <div className="space-y-1">
                        {presetOptions.map((opt, idx) => {
                          const optMin =
                            opt.min === undefined || opt.min === '' ? null : opt.min;
                          const optMax =
                            opt.max === undefined || opt.max === '' ? null : opt.max;
                          const optVal = opt.value || `${optMin ?? ''}-${optMax ?? ''}`;
                          const isChecked = selectedPriceRanges.includes(optVal);
                          return (
                            <ThemeCheckbox
                              key={opt._id || optVal || idx}
                              checked={isChecked}
                              onChange={() => handleTogglePricePreset(optVal)}
                              count={opt.count}
                              labelContent={
                                <span
                                  className={`truncate ${
                                    isChecked ? 'font-semibold text-[#2c2c54]' : 'text-[#433a6b]'
                                  }`}
                                >
                                  {formatPresetRangeLabel(opt)}
                                </span>
                              }
                            />
                          );
                        })}
                      </div>
                    )}

                    {presetOptions.length > 0 && (
                      <div className="border-t border-[#eceaf6] pt-2">
                        <button
                          type="button"
                          onClick={() => setShowCustomPrice((prev) => !prev)}
                          className="flex w-full items-center justify-between py-1 text-[11px] font-semibold text-[#5a527a] hover:text-[#2c2c54] cursor-pointer"
                          aria-expanded={showCustomPrice}
                        >
                          <span>Custom Min / Max Price</span>
                          {showCustomPrice ? (
                            <HiOutlineMinus className="h-3.5 w-3.5" />
                          ) : (
                            <HiOutlinePlus className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    )}

                    {(showCustomPrice || presetOptions.length === 0) && (
                      <form onSubmit={handlePriceSubmit} className="space-y-2.5 pt-1">
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label
                              htmlFor="fb-filter-price-min"
                              className="block text-[11px] font-medium text-[#5a527a] mb-1"
                            >
                              Min ({currencySymbol})
                            </label>
                            <input
                              id="fb-filter-price-min"
                              type="number"
                              min="0"
                              step="any"
                              value={localMin}
                              onChange={(e) => setLocalMin(e.target.value)}
                              placeholder="0"
                              className="h-8 w-full rounded-lg border border-[#dcd7f3] bg-[#faf9ff] px-2.5 text-xs text-[#2c2c54] focus:border-[#2c2c54] focus:bg-white focus:outline-none"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor="fb-filter-price-max"
                              className="block text-[11px] font-medium text-[#5a527a] mb-1"
                            >
                              Max ({currencySymbol})
                            </label>
                            <input
                              id="fb-filter-price-max"
                              type="number"
                              min="0"
                              step="any"
                              value={localMax}
                              onChange={(e) => setLocalMax(e.target.value)}
                              placeholder="Any"
                              className="h-8 w-full rounded-lg border border-[#dcd7f3] bg-[#faf9ff] px-2.5 text-xs text-[#2c2c54] focus:border-[#2c2c54] focus:bg-white focus:outline-none"
                            />
                          </div>
                        </div>
                        <button
                          type="submit"
                          className="h-8 w-full rounded-lg border border-[#dcd7f3] bg-[#faf9ff] text-xs font-semibold text-[#2c2c54] hover:bg-[#f2f0fa] transition cursor-pointer"
                        >
                          Apply Price
                        </button>
                      </form>
                    )}
                  </div>
                </FilterGroup>
              );
            }

            const activeVal = params.get(filter.key) || '';
            const isCategoryGroup =
              filter.key === 'category' || filter.id === 'jewellery-types';

            return (
              <FilterGroup
                key={filter.id || filter.key}
                title={filter.title}
                defaultOpen={isCategoryGroup || Boolean(activeVal)}
              >
                <FilterOptionsList
                  filter={filter}
                  isOptionSelected={isOptionSelected}
                  handleToggleOption={handleToggleOption}
                />
              </FilterGroup>
            );
          })
        )}
      </div>
    </aside>
  );
}
