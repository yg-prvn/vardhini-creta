import { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { registerApiHooks } from '../services/api/apiClient';

const LoadingContext = createContext(null);

export function LoadingProvider({ children }) {
  const [activeRequests, setActiveRequests] = useState(0);
  const [isOnline, setIsOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));
  const [lastSyncedAt, setLastSyncedAt] = useState(null);
  const unauthorizedHandlerRef = useRef(() => {});

  const registerUnauthorizedHandler = useCallback((fn) => {
    unauthorizedHandlerRef.current = fn;
  }, []);

  useEffect(() => {
    registerApiHooks({
      onRequestStart: () => setActiveRequests((c) => c + 1),
      onRequestEnd: () => {
        setActiveRequests((c) => Math.max(0, c - 1));
        setLastSyncedAt(new Date().toISOString());
      },
      onUnauthorized: (msg) => unauthorizedHandlerRef.current?.(msg),
    });
  }, []);

  useEffect(() => {
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  return (
    <LoadingContext.Provider
      value={{
        isGlobalLoading: activeRequests > 0,
        activeRequests,
        isOnline,
        lastSyncedAt,
        registerUnauthorizedHandler,
      }}
    >
      {children}
    </LoadingContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useLoading() {
  const ctx = useContext(LoadingContext);
  if (!ctx) throw new Error('useLoading must be used inside LoadingProvider');
  return ctx;
}
