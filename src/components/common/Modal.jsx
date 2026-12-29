import { X } from 'lucide-react';
import { useEffect } from 'react';

export function Modal({ open, onClose, title, subtitle, size = 'md', children }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;

  const sizeClass = {
    sm: 'max-w-sm',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
  }[size] || 'max-w-lg';

  return (
    <div className="no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-[2px] transition-opacity"
        onClick={onClose}
      />
      <div
        className={`relative z-10 w-full ${sizeClass} max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl border bg-white p-5 sm:p-6 shadow-2xl dark:bg-[#1d1a17]`}
      >
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h3 className="text-lg font-bold text-sand-900 dark:text-white">{title}</h3>
            {subtitle && (
              <p className="mt-0.5 text-sm text-sand-700/75 dark:text-stone-400">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-sand-700/70 hover:bg-sand-100 dark:text-stone-400 dark:hover:bg-[#2a2520]"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title = 'Are you sure?',
  message,
  confirmLabel = 'Confirm',
  danger = false,
  loading = false,
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} size="sm">
      <p className="text-sm text-sand-700 dark:text-stone-300 mb-6">{message}</p>
      <div className="flex justify-end gap-2.5">
        <button
          type="button"
          onClick={onClose}
          disabled={loading}
          className="rounded-xl border px-4 py-2 text-sm font-semibold hover:bg-sand-100 dark:hover:bg-[#2a2520]"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={loading}
          className={`rounded-xl px-4 py-2 text-sm font-semibold text-white transition disabled:opacity-60 ${
            danger
              ? 'bg-rose-600 hover:bg-rose-700'
              : 'bg-brand-500 hover:bg-brand-600'
          }`}
        >
          {loading ? 'Processing…' : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
