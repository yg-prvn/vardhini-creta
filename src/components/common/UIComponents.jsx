import { useState } from 'react';
import { Package, Store, User } from 'lucide-react';
import { getInitials } from '../../utils/format';

export function BrandLogo({ size = 'md', showSubtitle = false }) {
  const iconSizes = {
    sm: 'h-8 w-8 text-sm rounded-xl',
    md: 'h-10 w-10 text-base rounded-xl',
    lg: 'h-14 w-14 text-xl rounded-2xl',
  };
  return (
    <div className="flex items-center gap-2.5">
      <div
        className={`flex shrink-0 items-center justify-center bg-gradient-to-br from-brand-500 via-brand-400 to-amber-500 font-extrabold text-white shadow-sm shadow-brand-500/20 ${iconSizes[size] || iconSizes.md}`}
      >
        VC
      </div>
      <div className="leading-tight">
        <div className={`font-extrabold tracking-tight text-sand-900 dark:text-white ${size === 'lg' ? 'text-2xl' : 'text-base'}`}>
          Vardhini <span className="text-brand-500">Creta</span>
        </div>
        {showSubtitle && (
          <div className="text-[11px] font-medium text-sand-700/75 dark:text-stone-400">
            Business CRM & Distribution
          </div>
        )}
      </div>
    </div>
  );
}

const BADGE_VARIANTS = {
  Paid: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/25 dark:text-emerald-300 dark:border-emerald-800/40',
  Delivered: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/25 dark:text-emerald-300 dark:border-emerald-800/40',
  Active: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/25 dark:text-emerald-300 dark:border-emerald-800/40',
  Partial: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/25 dark:text-amber-300 dark:border-amber-800/40',
  Confirmed: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/25 dark:text-blue-300 dark:border-blue-800/40',
  Pending: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-900/25 dark:text-rose-300 dark:border-rose-800/40',
  Cancelled: 'bg-stone-100 text-stone-600 border-stone-200 dark:bg-stone-800 dark:text-stone-400 dark:border-stone-700',
  Inactive: 'bg-stone-100 text-stone-600 border-stone-200 dark:bg-stone-800 dark:text-stone-400 dark:border-stone-700',
  'Low Stock': 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/25 dark:text-amber-300 dark:border-amber-800/40',
  'Out of Stock': 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-900/25 dark:text-rose-300 dark:border-rose-800/40',
  'In Stock': 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/25 dark:text-emerald-300 dark:border-emerald-800/40',
  Admin: 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-900/25 dark:text-purple-300 dark:border-purple-800/40',
  Manager: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/25 dark:text-blue-300 dark:border-blue-800/40',
  Staff: 'bg-sand-100 text-sand-700 border-sand-200 dark:bg-[#2a2520] dark:text-stone-300 dark:border-[#3a332d]',
};

export function StatusBadge({ status, className = '' }) {
  const label = typeof status === 'boolean' ? (status ? 'Active' : 'Inactive') : status || '—';
  const style = BADGE_VARIANTS[label] || BADGE_VARIANTS.Staff;
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style} ${className}`}
    >
      {label}
    </span>
  );
}

export function EntityImage({ src, alt, type = 'product', className = 'h-12 w-12 rounded-xl' }) {
  const [failed, setFailed] = useState(false);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={alt || type}
        loading="lazy"
        onError={() => setFailed(true)}
        className={`object-cover bg-sand-100 dark:bg-[#2a2520] ${className}`}
      />
    );
  }

  const Icon = type === 'client' ? Store : type === 'user' ? User : Package;
  const bg =
    type === 'client'
      ? 'bg-sage-50 text-sage-600 dark:bg-emerald-950/40 dark:text-emerald-300'
      : type === 'user'
      ? 'bg-brand-50 text-brand-600 dark:bg-brand-900/30 dark:text-brand-300'
      : 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300';

  return (
    <div className={`flex shrink-0 items-center justify-center font-bold ${bg} ${className}`}>
      {type === 'user' && alt ? (
        <span className="text-sm">{getInitials(alt)}</span>
      ) : (
        <Icon className="h-1/2 w-1/2 max-h-8 max-w-8 opacity-85" />
      )}
    </div>
  );
}

export function EmptyState({ icon: Icon = Package, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed bg-white/70 px-6 py-12 text-center dark:bg-[#1d1a17]/60">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-500 dark:bg-brand-900/25 dark:text-brand-300">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="text-base font-bold text-sand-900 dark:text-white">{title}</h3>
      {description && (
        <p className="mt-1 max-w-sm text-sm text-sand-700/75 dark:text-stone-400">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-6 text-center dark:border-rose-900/40 dark:bg-rose-950/20">
      <p className="text-sm font-medium text-rose-700 dark:text-rose-300">
        {message || 'Failed to load data. Please try again.'}
      </p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 transition"
        >
          Retry
        </button>
      )}
    </div>
  );
}

export function SyncIndicator({ syncing, lastSyncedAt, onRefresh }) {
  return (
    <button
      type="button"
      onClick={onRefresh}
      disabled={syncing}
      title={lastSyncedAt ? `Last synced: ${new Date(lastSyncedAt).toLocaleString()}` : 'Refresh data'}
      className="inline-flex items-center gap-1.5 rounded-full border bg-white px-3 py-1.5 text-xs font-medium text-sand-700 hover:bg-sand-100 disabled:opacity-60 transition dark:bg-[#1d1a17] dark:text-stone-300 dark:hover:bg-[#2a2520]"
    >
      <span
        className={`h-2 w-2 rounded-full ${
          syncing ? 'bg-amber-400 animate-pulse' : 'bg-emerald-500'
        }`}
      />
      <span>{syncing ? 'Syncing…' : 'Synced'}</span>
    </button>
  );
}
