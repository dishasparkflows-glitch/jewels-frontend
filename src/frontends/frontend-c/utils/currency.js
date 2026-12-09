export const DEFAULT_CURRENCY = {
  code: 'INR',
  name: 'Indian Rupee',
  symbol: '₹',
  countryCode: 'IN',
  rate: 1,
  inrRate: 1,
  isBaseCurrency: true,
};

let activeCurrency = { ...DEFAULT_CURRENCY };

export function setActiveCurrency(currency) {
  if (!currency || !currency.code) {
    activeCurrency = { ...DEFAULT_CURRENCY };
    return;
  }
  activeCurrency = {
    ...DEFAULT_CURRENCY,
    ...currency,
    code: String(currency.code).toUpperCase(),
    symbol: currency.symbol || currency.code,
    rate: Number(currency.rate) > 0 ? Number(currency.rate) : 1,
  };
}

export function getActiveCurrency() {
  return activeCurrency;
}

export function convertPrice(price) {
  const num = Number(price);
  if (!Number.isFinite(num)) return NaN;
  if (activeCurrency.isBaseCurrency || activeCurrency.code === 'INR') {
    return num;
  }
  return num * (activeCurrency.rate || 1);
}

/**
 * Formats a numeric base price (INR) using the active currency.
 */
export function formatPrice(price, fractionDigits = 0, maxFractionDigits = 2, fallback = '₹0') {
  if (price === undefined || price === null || price === '') return fallback;
  const converted = convertPrice(price);
  if (!Number.isFinite(converted)) return fallback;

  const isInr = activeCurrency.code === 'INR';
  const minDigits = isInr ? fractionDigits : Math.max(fractionDigits, 2);
  const maxDigits = Math.max(minDigits, maxFractionDigits);
  const locale = isInr ? 'en-IN' : 'en-US';
  const symbol = activeCurrency.symbol || (isInr ? '₹' : `${activeCurrency.code} `);

  return `${symbol}${converted.toLocaleString(locale, {
    minimumFractionDigits: minDigits,
    maximumFractionDigits: maxDigits,
  })}`;
}

export function formatPriceWithDecimals(price, fallback = '—') {
  return formatPrice(price, 2, 2, fallback);
}
