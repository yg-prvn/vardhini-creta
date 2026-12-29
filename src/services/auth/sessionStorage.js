import { CACHE_KEYS } from '../../constants';

export function getStoredToken() {
  return (
    sessionStorage.getItem(CACHE_KEYS.SESSION_TOKEN) ||
    localStorage.getItem(CACHE_KEYS.SESSION_TOKEN) ||
    ''
  );
}

export function getStoredUser() {
  const raw =
    sessionStorage.getItem(CACHE_KEYS.SESSION_USER) ||
    localStorage.getItem(CACHE_KEYS.SESSION_USER) ||
    '';
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function saveSession({ token, user, rememberMe }) {
  clearSession();
  const target = rememberMe ? localStorage : sessionStorage;
  target.setItem(CACHE_KEYS.SESSION_TOKEN, token);
  target.setItem(CACHE_KEYS.SESSION_USER, JSON.stringify(user));
  localStorage.setItem(CACHE_KEYS.REMEMBER_ME, rememberMe ? 'true' : 'false');
}

export function updateStoredUser(user) {
  const hasLocal = !!localStorage.getItem(CACHE_KEYS.SESSION_TOKEN);
  const target = hasLocal ? localStorage : sessionStorage;
  target.setItem(CACHE_KEYS.SESSION_USER, JSON.stringify(user));
}

export function clearSession() {
  sessionStorage.removeItem(CACHE_KEYS.SESSION_TOKEN);
  sessionStorage.removeItem(CACHE_KEYS.SESSION_USER);
  localStorage.removeItem(CACHE_KEYS.SESSION_TOKEN);
  localStorage.removeItem(CACHE_KEYS.SESSION_USER);
}
