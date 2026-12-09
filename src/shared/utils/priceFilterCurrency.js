/**
 * Shared helpers for formatting and converting INR-backed shop price filters
 * into the storefront's actively selected currency.
 */

export function isBaseInrCurrency(currency) {
  const code = String(currency?.code || 'INR').trim().toUpperCase();
  return Boolean(currency?.isBaseCurrency) || code === 'INR';
}

export function formatCurrencyAmountFromInr(inrAmount, currency) {
  const num = Number(inrAmount);
  if (!Number.isFinite(num)) return '';
  const code = String(currency?.code || 'INR').trim().toUpperCase();
  const isInr = isBaseInrCurrency(currency);
  const rate = !isInr && Number(currency?.rate) > 0 ? Number(currency.rate) : 1;
  const converted = num * rate;
  const symbol = currency?.symbol || (isInr ? '₹' : `${code} `);
  const locale = isInr ? 'en-IN' : 'en-US';

  if (isInr) {
    return `${symbol}${Math.round(converted).toLocaleString(locale)}`;
  }

  const displayVal = converted >= 10 || converted === 0
    ? Math.round(converted)
    : Number(converted.toFixed(2));

  return `${symbol}${displayVal.toLocaleString(locale, {
    minimumFractionDigits: 0,
    maximumFractionDigits: converted >= 10 || converted === 0 ? 0 : 2,
  })}`;
}

export function resolveRangeBounds(opt) {
  let min = opt?.min !== null && opt?.min !== undefined && opt?.min !== '' ? opt.min : null;
  let max = opt?.max !== null && opt?.max !== undefined && opt?.max !== '' ? opt.max : null;

  if (min === null && max === null && typeof opt?.value === 'string' && opt.value.includes('-')) {
    const [minS, maxS] = opt.value.split('-').map((s) => s.trim());
    if (minS !== '') min = minS;
    if (maxS !== '') max = maxS;
  }

  return { min, max };
}

export function formatPresetPriceLabel(opt, currency) {
  const isInr = isBaseInrCurrency(currency);
  if (isInr && opt?.label) return opt.label;

  const { min, max } = resolveRangeBounds(opt);
  const hasMin = min !== null && min !== undefined && min !== '';
  const hasMax = max !== null && max !== undefined && max !== '';

  if (!hasMin && hasMax) return `Below ${formatCurrencyAmountFromInr(max, currency)}`;
  if (hasMin && !hasMax) return `Above ${formatCurrencyAmountFromInr(min, currency)}`;
  if (hasMin && hasMax) {
    return `${formatCurrencyAmountFromInr(min, currency)} – ${formatCurrencyAmountFromInr(max, currency)}`;
  }
  return opt?.label || opt?.name || opt?.value || '';
}

export function formatPriceTokenLabel(token, rangeOpts = [], currency) {
  const matchedOpt = Array.isArray(rangeOpts)
    ? rangeOpts.find((o) => o?.value === token)
    : null;
  return formatPresetPriceLabel(matchedOpt || { value: token }, currency);
}

export function inrToDisplayInput(inrValue, currency) {
  if (inrValue === undefined || inrValue === null || inrValue === '') return '';
  const num = Number(inrValue);
  if (!Number.isFinite(num) || num < 0) return '';
  if (isBaseInrCurrency(currency)) return String(Math.round(num));

  const rate = Number(currency?.rate) > 0 ? Number(currency.rate) : 1;
  const converted = num * rate;
  const rounded = converted >= 10 || converted === 0
    ? Math.round(converted)
    : Number(converted.toFixed(2));
  return String(rounded);
}

export function displayInputToInr(displayValue, currency) {
  if (displayValue === undefined || displayValue === null || displayValue === '') return '';
  const num = Number(displayValue);
  if (!Number.isFinite(num) || num < 0) return '';
  if (isBaseInrCurrency(currency)) return String(Math.round(num));

  const rate = Number(currency?.rate) > 0 ? Number(currency.rate) : 1;
  return String(Math.round(num / rate));
}
