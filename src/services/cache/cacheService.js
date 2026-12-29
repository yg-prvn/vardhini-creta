import { CACHE_TTL_MS } from '../../constants';

export function getCacheEntry(key) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    const isStale = parsed.expiresAt ? Date.now() > parsed.expiresAt : false;
    return {
      data: parsed.data,
      updatedAt: parsed.updatedAt || null,
      isStale,
    };
  } catch {
    return null;
  }
}

export function setCacheEntry(key, data, ttlMs = CACHE_TTL_MS.MEDIUM) {
  try {
    const entry = {
      data,
      updatedAt: new Date().toISOString(),
      expiresAt: Date.now() + ttlMs,
    };
    localStorage.setItem(key, JSON.stringify(entry));
  } catch {
    // Handle storage quota gracefully
    try {
      clearAppCaches();
    } catch {
      // ignore
    }
  }
}

export function removeCacheEntry(key) {
  try {
    localStorage.removeItem(key);
  } catch {
    // ignore
  }
}

export function invalidateCacheKeys(keys = []) {
  keys.forEach((key) => removeCacheEntry(key));
}

export function clearAppCaches() {
  try {
    const toDelete = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('vc_cache_')) {
        toDelete.push(k);
      }
    }
    toDelete.forEach((k) => localStorage.removeItem(k));
  } catch {
    // ignore
  }
}
