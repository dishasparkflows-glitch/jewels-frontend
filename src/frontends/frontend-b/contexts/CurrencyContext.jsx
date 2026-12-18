import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { currenciesAPI } from '../../../shared/api/services';
import { useBootstrapData } from './BootstrapContext';
import { DEFAULT_CURRENCY, setActiveCurrency } from '../../../shared/utils/currency';

const STORAGE_KEY = 'neirah_selected_currency';

const CurrencyContext = createContext({
  currencies: [],
  selectedCurrency: DEFAULT_CURRENCY,
  selectCurrency: () => {},
  showOnStorefront: true,
});

function normalizeCurrency(doc) {
  if (!doc) return null;
  const code = String(doc.currencyInfo?.code || '').trim().toUpperCase();
  if (!code) return null;
  const isBase = Boolean(doc.settings?.isBaseCurrency) || code === 'INR';
  const rawInrRate = Number(doc.exchangeRate?.inrRate);
  const rawRate = Number(doc.exchangeRate?.rate);
  const effectiveRate = isBase
    ? 1
    : Number.isFinite(rawRate) && rawRate > 0
      ? rawRate
      : Number.isFinite(rawInrRate) && rawInrRate > 0
        ? 1 / rawInrRate
        : 1;

  return {
    _id: doc._id,
    code,
    name: doc.currencyInfo?.name || code,
    symbol: doc.currencyInfo?.symbol || code,
    countryCode: doc.currencyInfo?.countryCode || '',
    rate: effectiveRate,
    inrRate: Number.isFinite(rawInrRate) && rawInrRate > 0 ? rawInrRate : 1,
    isBaseCurrency: isBase,
  };
}

export function CurrencyProvider({ storeSettings, children }) {
  const bootstrapData = useBootstrapData();
  const [fallbackCurrencies, setFallbackCurrencies] = useState([]);
  const [fallbackDefaultCurrency, setFallbackDefaultCurrency] = useState(null);
  const [selectedCode, setSelectedCode] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });

  const showOnStorefront = storeSettings?.featureFlags?.showCurrency !== false;
  const bootstrapCurrencies = Array.isArray(bootstrapData?.currencies)
    ? bootstrapData.currencies
    : null;
  const detectedDefaultCurrency = bootstrapData?.defaultCurrency || fallbackDefaultCurrency;

  useEffect(() => {
    if (!showOnStorefront || bootstrapCurrencies) return undefined;
    let active = true;
    currenciesAPI
      .getLookup()
      .then((res) => {
        if (!active) return;
        const list = res?.data?.data || res?.data || [];
        if (Array.isArray(list)) {
          setFallbackCurrencies(list);
        }
        if (res?.data?.defaultCurrency) {
          setFallbackDefaultCurrency(res.data.defaultCurrency);
        }
      })
      .catch(() => {
        // Keep base INR currency cleanly on network failure.
      });
    return () => {
      active = false;
    };
  }, [showOnStorefront, bootstrapCurrencies]);

  const currencies = useMemo(() => {
    if (!showOnStorefront) return [];
    const source = bootstrapCurrencies || fallbackCurrencies;
    if (!Array.isArray(source) || source.length === 0) return [];
    const normalized = source.map(normalizeCurrency).filter(Boolean);
    return normalized.length > 0 && !normalized.some((c) => c.code === 'INR')
      ? [DEFAULT_CURRENCY, ...normalized]
      : normalized;
  }, [showOnStorefront, bootstrapCurrencies, fallbackCurrencies]);

  const defaultInrCurrency = useMemo(
    () => currencies.find((c) => c.code === 'INR') || DEFAULT_CURRENCY,
    [currencies]
  );

  const selectedCurrency = useMemo(() => {
    if (!showOnStorefront || currencies.length === 0) {
      setActiveCurrency(defaultInrCurrency);
      return defaultInrCurrency;
    }
    // 1. Saved manual customer preference in localStorage takes priority
    const matched = selectedCode
      ? currencies.find((c) => c.code === selectedCode.toUpperCase())
      : null;
    if (matched) {
      setActiveCurrency(matched);
      return matched;
    }

    // 2. IP-detected defaultCurrency from Currency / Bootstrap API
    const detectedCode = String(detectedDefaultCurrency?.code || '').trim().toUpperCase();
    const detectedMatch = detectedCode
      ? currencies.find((c) => c.code === detectedCode)
      : null;
    const resolved = detectedMatch || defaultInrCurrency;
    setActiveCurrency(resolved);
    return resolved;
  }, [showOnStorefront, currencies, selectedCode, detectedDefaultCurrency, defaultInrCurrency]);

  useEffect(() => {
    setActiveCurrency(selectedCurrency);
  }, [selectedCurrency]);

  const selectCurrency = useCallback((currencyOrCode) => {
    const code =
      typeof currencyOrCode === 'string'
        ? currencyOrCode.trim().toUpperCase()
        : String(currencyOrCode?.code || currencyOrCode?.currencyInfo?.code || '')
            .trim()
            .toUpperCase();
    if (!code) return;
    setSelectedCode(code);
    try {
      localStorage.setItem(STORAGE_KEY, code);
    } catch {
      // ignore storage errors
    }
  }, []);

  const value = useMemo(
    () => ({
      currencies,
      selectedCurrency,
      selectCurrency,
      showOnStorefront,
    }),
    [currencies, selectedCurrency, selectCurrency, showOnStorefront]
  );

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCurrency() {
  return useContext(CurrencyContext);
}
