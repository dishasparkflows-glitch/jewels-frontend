import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { commonAPI } from './shared/api/services';
import {
  getActivePreviewTenantId,
  getActivePreviewTenantName,
  clearPreviewTenantSession,
} from './shared/api/axios';
import GlobalTooltipLayer from './shared/components/GlobalTooltipLayer';

/**
 * Auto-discover all isolated frontend packages under ./frontends/<key>/index.js.
 * Because Vite resolves this dynamically at build time, removing any unused
 * frontend folder (e.g. when zipping a single frontend for a client) requires
 * ZERO code changes and never breaks the build.
 */
const frontendModules = import.meta.glob('./frontends/*/index.js');

const AVAILABLE_KEYS = Object.keys(frontendModules)
  .map((path) => {
    const match = path.match(/^\.\/frontends\/([^/]+)\/index\.js$/);
    return match ? match[1] : null;
  })
  .filter(Boolean)
  .sort();

const SELECTED_FRONTEND_CACHE_KEY = 'neirah_selected_frontend_v1';
const PREVIEW_FRONTEND_SESSION_KEY = 'neirah_preview_frontend_v1';
const DEFAULT_FRONTEND_KEY = import.meta.env.VITE_DEFAULT_FRONTEND || 'frontend-a';
const FORCED_FRONTEND_KEY = import.meta.env.VITE_FORCE_FRONTEND || '';

function pickExistingKey(requestedKey) {
  if (requestedKey && frontendModules[`./frontends/${requestedKey}/index.js`]) {
    return requestedKey;
  }
  if (frontendModules[`./frontends/${DEFAULT_FRONTEND_KEY}/index.js`]) {
    return DEFAULT_FRONTEND_KEY;
  }
  return AVAILABLE_KEYS[0] || null;
}

function getPreviewOverride() {
  if (typeof window === 'undefined') return null;
  try {
    const params = new URLSearchParams(window.location.search);
    const paramKey = params.get('previewFrontend');
    if (paramKey === 'clear' || paramKey === 'reset') {
      sessionStorage.removeItem(PREVIEW_FRONTEND_SESSION_KEY);
      return null;
    }
    if (paramKey && frontendModules[`./frontends/${paramKey}/index.js`]) {
      sessionStorage.setItem(PREVIEW_FRONTEND_SESSION_KEY, paramKey);
      return paramKey;
    }
    const stored = sessionStorage.getItem(PREVIEW_FRONTEND_SESSION_KEY);
    if (stored && frontendModules[`./frontends/${stored}/index.js`]) {
      return stored;
    }
  } catch {
    // Ignore storage access errors
  }
  return null;
}

function getScopedSelectedFrontendCacheKey() {
  const previewTenantId = getActivePreviewTenantId();
  return previewTenantId
    ? `${SELECTED_FRONTEND_CACHE_KEY}_${previewTenantId}`
    : SELECTED_FRONTEND_CACHE_KEY;
}

function getCachedFrontendKey() {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem(getScopedSelectedFrontendCacheKey());
  } catch {
    return null;
  }
}

const lazyFrontendCache = new Map();

function getLazyFrontend(key) {
  const safeKey = pickExistingKey(key);
  if (!safeKey) return null;
  if (!lazyFrontendCache.has(safeKey)) {
    const loader = frontendModules[`./frontends/${safeKey}/index.js`];
    lazyFrontendCache.set(safeKey, lazy(loader));
  }
  return lazyFrontendCache.get(safeKey);
}

const ResolverLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-[#fbf9f5]">
    <div className="w-8 h-8 border-2 border-stone-200 border-t-[#8b6f4e] rounded-full animate-spin" />
  </div>
);

export default function FrontendResolver() {
  const [previewTenantId, setPreviewTenantId] = useState(() => getActivePreviewTenantId());
  const previewTenantName = useMemo(() => getActivePreviewTenantName(), [previewTenantId]);
  const initialBootstrap = useMemo(() => commonAPI.getCachedBootstrap(), []);
  const [previewKey, setPreviewKey] = useState(() => getPreviewOverride());
  const [selectedKey, setSelectedKey] = useState(() => {
    const remoteKey = pickExistingKey(initialBootstrap?.settings?.selectedFrontendId?.key);
    if (remoteKey) return remoteKey;
    const cached = getCachedFrontendKey();
    return cached ? pickExistingKey(cached) : null;
  });
  const [storeSettings, setStoreSettings] = useState(() => initialBootstrap?.settings || null);
  const [bootstrapData, setBootstrapData] = useState(() => initialBootstrap);
  const [bootstrapped, setBootstrapped] = useState(() =>
    Boolean(
      FORCED_FRONTEND_KEY ||
        getPreviewOverride() ||
        getCachedFrontendKey() ||
        initialBootstrap?.settings
    )
  );
  const revisionRef = useRef(
    typeof initialBootstrap?.revision === 'number' ? initialBootstrap.revision : null
  );
  const lastRevisionCheckAtRef = useRef(0);

  useEffect(() => {
    let mounted = true;

    const applyBootstrap = (data) => {
      if (!mounted || !data) return;
      setBootstrapData(data);
      if (data.settings) setStoreSettings(data.settings);
      if (typeof data.revision === 'number') revisionRef.current = data.revision;

      const remoteKey = pickExistingKey(data?.settings?.selectedFrontendId?.key);
      if (remoteKey) {
        setSelectedKey(remoteKey);
        try {
          localStorage.setItem(getScopedSelectedFrontendCacheKey(), remoteKey);
        } catch {
          // Ignore storage error
        }
      }
    };

    const fetchBootstrap = ({ fresh = false } = {}) =>
      commonAPI
        .getBootstrap(fresh ? { fresh: true } : undefined)
        .then((res) => applyBootstrap(res?.data?.data))
        .catch(() => {
          if (mounted && !selectedKey) {
            setSelectedKey(pickExistingKey(DEFAULT_FRONTEND_KEY));
          }
        })
        .finally(() => {
          if (mounted) setBootstrapped(true);
        });

    const checkRevision = async ({ force = false } = {}) => {
      const now = Date.now();
      if (!force && now - lastRevisionCheckAtRef.current < 15_000) {
        return;
      }
      lastRevisionCheckAtRef.current = now;
      try {
        const res = await commonAPI.getRevision();
        const remoteRev = res?.data?.data?.revision;
        if (typeof remoteRev === 'number' && remoteRev !== revisionRef.current) {
          await fetchBootstrap({ fresh: true });
        }
      } catch {
        // Ignore background ping error
      }
    };

    if (initialBootstrap) {
      // Stale-while-revalidate: render cached bootstrap immediately and only fetch /common/bootstrap if revision changed
      checkRevision({ force: true });
    } else {
      fetchBootstrap();
    }

    const onFocus = () => {
      checkRevision();
    };

    window.addEventListener('focus', onFocus);
    const timer = window.setInterval(() => checkRevision({ force: true }), 60_000);

    return () => {
      mounted = false;
      window.removeEventListener('focus', onFocus);
      window.clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activeKey = useMemo(
    () => pickExistingKey(FORCED_FRONTEND_KEY || previewKey || selectedKey || DEFAULT_FRONTEND_KEY),
    [previewKey, selectedKey]
  );

  const ActiveFrontend = useMemo(
    () => (bootstrapped && activeKey ? getLazyFrontend(activeKey) : null),
    [bootstrapped, activeKey]
  );

  const exitPreview = () => {
    const hadTenantPreview = Boolean(previewTenantId);
    try {
      sessionStorage.removeItem(PREVIEW_FRONTEND_SESSION_KEY);
      clearPreviewTenantSession();
      const url = new URL(window.location.href);
      url.searchParams.delete('previewFrontend');
      url.searchParams.delete('previewTenant');
      url.searchParams.delete('previewTenantName');
      window.history.replaceState({}, '', url.toString());
    } catch {
      // Ignore URL errors
    }
    setPreviewKey(null);
    setPreviewTenantId('');
    if (hadTenantPreview) {
      window.location.reload();
    }
  };

  if (!bootstrapped || !ActiveFrontend) {
    return <ResolverLoader />;
  }

  return (
    <>
      <Suspense fallback={<ResolverLoader />}>
        <ActiveFrontend
          storeSettings={storeSettings}
          bootstrapData={bootstrapData}
          activeFrontendKey={activeKey}
        />
      </Suspense>

      <GlobalTooltipLayer activeFrontendKey={activeKey} />

      {(previewKey || previewTenantId) && (
        <div className="fixed bottom-4 right-4 z-[99999] flex items-center gap-2.5 rounded-full border border-amber-300/60 bg-stone-950/90 px-4 py-2 text-xs text-white shadow-xl backdrop-blur-md">
          <span className="h-2 w-2 rounded-full bg-amber-400 animate-pulse" />
          <span>
            Previewing{' '}
            {previewTenantId ? (
              <>
                tenant <strong className="font-semibold text-amber-300">{previewTenantName || previewTenantId}</strong>
                {previewKey ? ` (${previewKey})` : ''}
              </>
            ) : (
              <strong className="font-semibold text-amber-300">{previewKey}</strong>
            )}
          </span>
          <button
            type="button"
            onClick={exitPreview}
            className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-medium hover:bg-white/25 transition cursor-pointer"
          >
            Exit
          </button>
        </div>
      )}
    </>
  );
}
