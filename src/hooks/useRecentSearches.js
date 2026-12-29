import { useState, useCallback } from 'react';
import { CACHE_KEYS, MAX_RECENT_SEARCHES } from '../constants';

function readRecent() {
  try {
    const raw = localStorage.getItem(CACHE_KEYS.RECENT_SEARCHES);
    const parsed = JSON.parse(raw || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function useRecentSearches() {
  const [searches, setSearches] = useState(readRecent);

  const addSearch = useCallback((query, mode = 'products') => {
    const trimmed = String(query || '').trim();
    if (!trimmed) return;
    setSearches((prev) => {
      const filtered = prev.filter(
        (item) => !(item.query.toLowerCase() === trimmed.toLowerCase() && item.mode === mode)
      );
      const next = [{ query: trimmed, mode, timestamp: Date.now() }, ...filtered].slice(0, MAX_RECENT_SEARCHES);
      try {
        localStorage.setItem(CACHE_KEYS.RECENT_SEARCHES, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const removeSearch = useCallback((query, mode) => {
    setSearches((prev) => {
      const next = prev.filter((item) => !(item.query === query && item.mode === mode));
      try {
        localStorage.setItem(CACHE_KEYS.RECENT_SEARCHES, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const clearSearches = useCallback(() => {
    setSearches([]);
    try {
      localStorage.removeItem(CACHE_KEYS.RECENT_SEARCHES);
    } catch {
      // ignore
    }
  }, []);

  return { searches, addSearch, removeSearch, clearSearches };
}
