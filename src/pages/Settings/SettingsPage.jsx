import { useState, useEffect } from 'react';
import { Moon, Sun, Trash2, Activity, LogOut, Smartphone, CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useLoading } from '../../context/LoadingContext';
import { clearAppCaches } from '../../services/cache/cacheService';
import { systemApi } from '../../services/api/endpoints';
import { isApiConfigured } from '../../services/api/apiClient';
import { EntityImage, StatusBadge } from '../../components/common/UIComponents';
import { formatDateTime } from '../../utils/format';

export function SettingsPage() {
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { lastSyncedAt, isOnline } = useLoading();

  const [checking, setChecking] = useState(false);
  const [health, setHealth] = useState(null);
  const [installPrompt, setInstallPrompt] = useState(null);

  useEffect(() => {
    const handler = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleHealthCheck = async () => {
    setChecking(true);
    setHealth(null);
    try {
      const res = await systemApi.healthCheck();
      setHealth({ ok: true, data: res.data, message: res.message });
      toast.success('Backend API is healthy!');
    } catch (err) {
      setHealth({ ok: false, message: err.message });
      toast.error(err.message || 'Health check failed');
    } finally {
      setChecking(false);
    }
  };

  const handleClearCache = () => {
    clearAppCaches();
    toast.success('Local cache cleared. Fresh data will load on next visit.');
  };

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    const result = await installPrompt.userChoice;
    if (result.outcome === 'accepted') {
      setInstallPrompt(null);
      toast.success('Vardhini Creta installed!');
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Settings</h1>
        <p className="text-sm text-sand-700/75 dark:text-stone-400">
          Preferences, cache controls & system connectivity.
        </p>
      </div>

      {/* Profile Card */}
      <div className="rounded-2xl border bg-white p-5 flex items-center gap-4 dark:bg-[#1d1a17]">
        <EntityImage src={user?.profile_image} alt={user?.name} type="user" className="h-16 w-16 rounded-2xl" />
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-extrabold truncate">{user?.name}</h2>
          <p className="text-xs text-sand-700/75 dark:text-stone-400">@{user?.username} • {user?.email || user?.mobile_number || ''}</p>
          <div className="mt-1.5 flex items-center gap-2">
            <StatusBadge status={user?.role} />
            <span className="text-[11px] text-sand-700/60 dark:text-stone-500">
              Last login: {formatDateTime(user?.last_login)}
            </span>
          </div>
        </div>
      </div>

      {/* Appearance */}
      <div className="rounded-2xl border bg-white p-5 flex items-center justify-between dark:bg-[#1d1a17]">
        <div>
          <h3 className="text-sm font-bold">Color Theme</h3>
          <p className="text-xs text-sand-700/75 dark:text-stone-400">
            Currently using <strong>{isDark ? 'Dark' : 'Light'}</strong> mode.
          </p>
        </div>
        <button
          type="button"
          onClick={toggleTheme}
          className="inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-bold hover:bg-sand-100 dark:hover:bg-[#2a2520]"
        >
          {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
          Switch to {isDark ? 'Light' : 'Dark'}
        </button>
      </div>

      {/* PWA Install */}
      {installPrompt && (
        <div className="rounded-2xl border border-brand-200 bg-brand-50/60 p-5 flex items-center justify-between dark:border-brand-800/40 dark:bg-brand-950/20">
          <div>
            <h3 className="text-sm font-bold flex items-center gap-2">
              <Smartphone className="h-4 w-4 text-brand-500" />
              Install Vardhini Creta App
            </h3>
            <p className="text-xs text-sand-700/80 dark:text-stone-300">
              Add to your home screen for quick, app-like access.
            </p>
          </div>
          <button
            type="button"
            onClick={handleInstallPwa}
            className="rounded-xl bg-brand-500 px-4 py-2 text-xs font-bold text-white hover:bg-brand-600"
          >
            Install
          </button>
        </div>
      )}

      {/* Backend Health Check */}
      <div className="rounded-2xl border bg-white p-5 space-y-3 dark:bg-[#1d1a17]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold">Backend Connection Status</h3>
            <p className="text-xs text-sand-700/75 dark:text-stone-400">
              Network: <strong>{isOnline ? 'Online' : 'Offline'}</strong> • API Configured:{' '}
              <strong>{isApiConfigured() ? 'Yes' : 'No'}</strong>
              {lastSyncedAt && ` • Last synced ${formatDateTime(lastSyncedAt)}`}
            </p>
          </div>
          <button
            type="button"
            onClick={handleHealthCheck}
            disabled={checking}
            className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold hover:bg-sand-100 disabled:opacity-60 dark:hover:bg-[#2a2520]"
          >
            {checking ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Activity className="h-3.5 w-3.5 text-brand-500" />}
            Test API
          </button>
        </div>

        {health && (
          <div
            className={`flex items-start gap-2 rounded-xl p-3 text-xs ${
              health.ok
                ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300'
                : 'bg-rose-50 text-rose-700 dark:bg-rose-950/30 dark:text-rose-300'
            }`}
          >
            {health.ok ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <XCircle className="h-4 w-4 shrink-0" />}
            <div>
              <div className="font-bold">{health.message}</div>
              {health.data && (
                <div className="mt-0.5 opacity-85">
                  Version {health.data.version} • Spreadsheet connected: {health.data.spreadsheet_connected ? 'Yes' : 'No'} • Sheets: {health.data.sheets_count}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Cache & Logout */}
      <div className="rounded-2xl border bg-white p-5 space-y-3 dark:bg-[#1d1a17]">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold">Offline Cache</h3>
            <p className="text-xs text-sand-700/75 dark:text-stone-400">
              Clear cached lists to force a fresh sync from Google Sheets.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClearCache}
            className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold hover:bg-sand-100 dark:hover:bg-[#2a2520]"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear Cache
          </button>
        </div>
        <div className="border-t pt-3 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-rose-600 dark:text-rose-400">Sign Out</h3>
            <p className="text-xs text-sand-700/75 dark:text-stone-400">
              Ends your active session on this device.
            </p>
          </div>
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );
}
