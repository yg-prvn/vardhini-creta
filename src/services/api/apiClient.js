import { getStoredToken } from '../auth/sessionStorage';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
const DEFAULT_TIMEOUT_MS = 30000;

let activeListeners = {
  onRequestStart: () => {},
  onRequestEnd: () => {},
  onUnauthorized: () => {},
};

export function registerApiHooks(hooks) {
  activeListeners = { ...activeListeners, ...hooks };
}

export class ApiClientError extends Error {
  constructor(message, code = 'NETWORK_ERROR', details = null) {
    super(message);
    this.name = 'ApiClientError';
    this.code = code;
    this.details = details;
  }
}

export function isApiConfigured() {
  return Boolean(API_BASE_URL) && !API_BASE_URL.includes('YOUR_DEPLOYMENT_ID');
}

export function getApiBaseUrl() {
  return API_BASE_URL;
}

/**
 * Calls the Google Apps Script Web App API using structured JSON.
 * Uses `Content-Type: text/plain;charset=utf-8` so browsers skip CORS preflight OPTIONS.
 */
export async function apiRequest(action, data = {}, options = {}) {
  const { timeoutMs = DEFAULT_TIMEOUT_MS, retries = 1, skipAuth = false, silent = false } = options;

  if (!isApiConfigured()) {
    throw new ApiClientError(
      'Backend API URL is not configured. Set VITE_API_BASE_URL in your .env file to your deployed Google Apps Script Web App URL.',
      'CONFIG_ERROR'
    );
  }

  const token = skipAuth ? '' : getStoredToken();
  const payload = JSON.stringify({ action, token, data });

  if (!silent) activeListeners.onRequestStart();

  let lastError = null;
  try {
    for (let attempt = 0; attempt <= retries; attempt++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);

      try {
        const response = await fetch(API_BASE_URL, {
          method: 'POST',
          headers: {
            'Content-Type': 'text/plain;charset=utf-8',
          },
          body: payload,
          signal: controller.signal,
          redirect: 'follow',
        });

        clearTimeout(timer);

        const rawText = await response.text();
        let json;
        try {
          json = JSON.parse(rawText);
        } catch {
          throw new ApiClientError(
            'Received an invalid response from the server. Please verify your Apps Script deployment permissions ("Anyone").',
            'INVALID_JSON'
          );
        }

        if (!json || json.success === false) {
          const errCode = json?.error_code || 'SERVER_ERROR';
          const errMsg = json?.message || 'Unable to complete the request.';
          if (errCode === 'UNAUTHORIZED' && !skipAuth) {
            activeListeners.onUnauthorized(errMsg);
          }
          throw new ApiClientError(errMsg, errCode, json?.details || null);
        }

        return json;
      } catch (err) {
        clearTimeout(timer);
        if (err instanceof ApiClientError) {
          // Only retry lock timeouts, never validation/auth errors
          if (err.code !== 'LOCK_TIMEOUT' || attempt >= retries) {
            throw err;
          }
          lastError = err;
        } else if (err.name === 'AbortError') {
          lastError = new ApiClientError(
            'Request timed out. Google Apps Script took too long to respond. Please retry.',
            'TIMEOUT'
          );
          if (attempt >= retries) throw lastError;
        } else {
          lastError = new ApiClientError(
            navigator.onLine
              ? 'Unable to connect to the server. Please check your connection and try again.'
              : 'You appear to be offline. Please check your internet connection.',
            navigator.onLine ? 'NETWORK_ERROR' : 'OFFLINE'
          );
          if (attempt >= retries) throw lastError;
        }

        await new Promise((res) => setTimeout(res, 700 * (attempt + 1)));
      }
    }

    throw lastError || new ApiClientError('Request failed.');
  } finally {
    if (!silent) activeListeners.onRequestEnd();
  }
}
