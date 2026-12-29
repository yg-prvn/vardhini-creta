import { useState, useEffect, useCallback, useRef } from 'react';
import { getCacheEntry, setCacheEntry } from '../services/cache/cacheService';
import { CACHE_TTL_MS } from '../constants';

/**
 * Cache-first data hook: displays cached data immediately, then fetches fresh data
 * in the background and updates UI + cache.
 */
export function useCachedQuery(cacheKey, fetcher, options = {}) {
  const { ttlMs = CACHE_TTL_MS.MEDIUM, enabled = true } = options;

  const [state, setState] = useState(() => {
    const cached = cacheKey ? getCacheEntry(cacheKey) : null;
    return {
      key: cacheKey,
      data: cached ? cached.data : null,
      loading: !cached && enabled,
      syncing: false,
      error: null,
      lastUpdated: cached?.updatedAt || null,
    };
  });

  const fetcherRef = useRef(fetcher);
  const mountedRef = useRef(true);

  useEffect(() => {
    fetcherRef.current = fetcher;
  });

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const runFetch = useCallback(async (activeKey, isManual = false) => {
    const cached = activeKey ? getCacheEntry(activeKey) : null;
    if (isManual) {
      setState((prev) => ({ ...prev, syncing: true, error: null }));
    }
    try {
      const result = await fetcherRef.current();
      if (!mountedRef.current) return result;
      const now = new Date().toISOString();
      if (activeKey) setCacheEntry(activeKey, result, ttlMs);
      setState({
        key: activeKey,
        data: result,
        loading: false,
        syncing: false,
        error: null,
        lastUpdated: now,
      });
      return result;
    } catch (err) {
      if (!mountedRef.current) return null;
      setState((prev) => ({
        key: activeKey,
        data: prev.key === activeKey ? prev.data : cached?.data || null,
        loading: false,
        syncing: false,
        error: err,
        lastUpdated: prev.key === activeKey ? prev.lastUpdated : cached?.updatedAt || null,
      }));
      return null;
    }
  }, [ttlMs]);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) {
        runFetch(cacheKey, false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [cacheKey, enabled, runFetch]);

  const mutate = useCallback(
    (updater) => {
      setState((prev) => {
        const next = typeof updater === 'function' ? updater(prev.data) : updater;
        if (cacheKey) setCacheEntry(cacheKey, next, ttlMs);
        return { ...prev, data: next };
      });
    },
    [cacheKey, ttlMs]
  );

  // If cacheKey changed since last render, read cache immediately for zero-flash switch
  const cachedForKey = state.key !== cacheKey && cacheKey ? getCacheEntry(cacheKey) : null;
  const effectiveData = state.key === cacheKey ? state.data : cachedForKey?.data ?? null;
  const effectiveLoading =
    state.key === cacheKey ? state.loading : !cachedForKey && enabled;
  const effectiveUpdated =
    state.key === cacheKey ? state.lastUpdated : cachedForKey?.updatedAt ?? null;

  return {
    data: effectiveData,
    loading: effectiveLoading,
    syncing: state.syncing,
    error: state.key === cacheKey ? state.error : null,
    lastUpdated: effectiveUpdated,
    refetch: () => runFetch(cacheKey, true),
    mutate,
  };
}
