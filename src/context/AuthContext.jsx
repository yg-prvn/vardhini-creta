import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { authApi } from '../services/api/endpoints';
import { isApiConfigured } from '../services/api/apiClient';
import {
  clearSession,
  getStoredToken,
  getStoredUser,
  saveSession,
  updateStoredUser,
} from '../services/auth/sessionStorage';
import { clearAppCaches } from '../services/cache/cacheService';
import { ROLES } from '../constants';
import { useLoading } from './LoadingContext';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const { registerUnauthorizedHandler } = useLoading();
  const [user, setUser] = useState(() => getStoredUser());
  const [token, setToken] = useState(() => getStoredToken());
  const [initializing, setInitializing] = useState(() => Boolean(getStoredToken()));

  const forceSignOut = useCallback((message) => {
    clearSession();
    clearAppCaches();
    setUser(null);
    setToken('');
    if (message) {
      toast.error(message);
    }
  }, []);

  useEffect(() => {
    registerUnauthorizedHandler((msg) => {
      forceSignOut(msg || 'Session expired. Please log in again.');
    });
  }, [registerUnauthorizedHandler, forceSignOut]);

  useEffect(() => {
    let cancelled = false;
    async function verifyExistingSession() {
      const existingToken = getStoredToken();
      if (!existingToken) {
        setInitializing(false);
        return;
      }
      if (!isApiConfigured()) {
        setInitializing(false);
        return;
      }
      try {
        const res = await authApi.validateSession();
        if (!cancelled && res?.data?.user) {
          setUser(res.data.user);
          updateStoredUser(res.data.user);
        }
      } catch (err) {
        if (!cancelled && err.code === 'UNAUTHORIZED') {
          forceSignOut();
        }
        // On transient network error, keep cached user metadata until online
      } finally {
        if (!cancelled) setInitializing(false);
      }
    }
    verifyExistingSession();
    return () => {
      cancelled = true;
    };
  }, [forceSignOut]);

  const login = useCallback(async (identifier, password, rememberMe = true) => {
    const res = await authApi.login(identifier, password);
    const { token: newToken, user: newUser } = res.data;
    saveSession({ token: newToken, user: newUser, rememberMe });
    setToken(newToken);
    setUser(newUser);
    return newUser;
  }, []);

  const logout = useCallback(async () => {
    try {
      if (getStoredToken() && isApiConfigured()) {
        await authApi.logout();
      }
    } catch {
      // Proceed with local sign-out even if server logout fails
    } finally {
      forceSignOut();
      toast.success('Signed out successfully');
    }
  }, [forceSignOut]);

  const refreshUser = useCallback((updatedUser) => {
    setUser(updatedUser);
    updateStoredUser(updatedUser);
  }, []);

  const role = user?.role || '';
  const isAdmin = role === ROLES.ADMIN;
  const isManager = role === ROLES.MANAGER;
  const isStaff = role === ROLES.STAFF;

  const permissions = {
    isAdmin,
    isManager,
    isStaff,
    canManageProducts: isAdmin || isManager,
    canDeleteRecords: isAdmin || isManager,
    canCancelOrders: isAdmin || isManager,
    canModifyOrderPricing: isAdmin || isManager,
    canViewAnalytics: isAdmin || isManager,
    canManageUsers: isAdmin || isManager,
    canDeletePayments: isAdmin,
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(user && token),
        initializing,
        login,
        logout,
        refreshUser,
        ...permissions,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
