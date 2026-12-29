export function TopProgressBar({ active }) {
  if (!active) return null;
  return (
    <div className="no-print fixed top-0 left-0 right-0 z-50 h-1 overflow-hidden bg-brand-100/80 dark:bg-brand-900/40">
      <div className="top-progress-bar h-full w-2/3 rounded-full bg-gradient-to-r from-brand-400 via-brand-500 to-amber-400" />
    </div>
  );
}

export function SkeletonBlock({ className = '' }) {
  return <div className={`skeleton-shimmer rounded-lg ${className}`} />;
}

export function CardSkeleton({ count = 4 }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="rounded-2xl border bg-white p-4 shadow-xs dark:bg-[#1d1a17]"
        >
          <div className="flex items-center justify-between mb-3">
            <SkeletonBlock className="h-3.5 w-20" />
            <SkeletonBlock className="h-9 w-9 rounded-xl" />
          </div>
          <SkeletonBlock className="h-7 w-28 mb-2" />
          <SkeletonBlock className="h-3 w-16" />
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 6, cols = 5 }) {
  return (
    <div className="overflow-hidden rounded-2xl border bg-white dark:bg-[#1d1a17]">
      <div className="border-b px-4 py-3 flex gap-4">
        {Array.from({ length: cols }).map((_, i) => (
          <SkeletonBlock key={i} className="h-3.5 flex-1" />
        ))}
      </div>
      <div className="divide-y divide-sand-100 dark:divide-[#2a2520]">
        {Array.from({ length: rows }).map((_, r) => (
          <div key={r} className="px-4 py-3.5 flex items-center gap-4">
            {Array.from({ length: cols }).map((_, c) => (
              <SkeletonBlock
                key={c}
                className={`h-4 flex-1 ${c === 0 ? 'max-w-[180px]' : ''}`}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function ProfileSkeleton() {
  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-2xl border bg-white dark:bg-[#1d1a17]">
        <SkeletonBlock className="h-28 w-full rounded-none" />
        <div className="px-6 pb-6">
          <div className="-mt-12 flex flex-col sm:flex-row sm:items-end gap-4 mb-4">
            <SkeletonBlock className="h-24 w-24 rounded-2xl border-4 border-white dark:border-[#1d1a17]" />
            <div className="flex-1 space-y-2 pb-1">
              <SkeletonBlock className="h-6 w-52" />
              <SkeletonBlock className="h-4 w-36" />
            </div>
          </div>
          <div className="flex flex-wrap gap-2 mt-4">
            <SkeletonBlock className="h-9 w-24 rounded-xl" />
            <SkeletonBlock className="h-9 w-28 rounded-xl" />
            <SkeletonBlock className="h-9 w-28 rounded-xl" />
          </div>
        </div>
      </div>
      <CardSkeleton count={4} />
      <TableSkeleton rows={4} cols={5} />
    </div>
  );
}

export function ProductGridSkeleton({ count = 8 }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="overflow-hidden rounded-2xl border bg-white dark:bg-[#1d1a17]"
        >
          <SkeletonBlock className="h-36 w-full rounded-none" />
          <div className="p-3.5 space-y-2">
            <SkeletonBlock className="h-4 w-3/4" />
            <SkeletonBlock className="h-3 w-1/2" />
            <div className="flex justify-between pt-2">
              <SkeletonBlock className="h-5 w-16" />
              <SkeletonBlock className="h-7 w-16 rounded-lg" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function ChartSkeleton() {
  return (
    <div className="rounded-2xl border bg-white p-5 dark:bg-[#1d1a17]">
      <SkeletonBlock className="h-5 w-44 mb-2" />
      <SkeletonBlock className="h-3.5 w-60 mb-6" />
      <div className="flex items-end gap-3 h-52">
        {[40, 68, 52, 85, 62, 74, 92, 58].map((h, i) => (
          <SkeletonBlock key={i} className="flex-1 rounded-t-lg" style={{ height: `${h}%` }} />
        ))}
      </div>
    </div>
  );
}

export function SuggestionSkeleton({ count = 4 }) {
  return (
    <div className="divide-y divide-sand-100 dark:divide-[#2a2520]">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 px-4 py-3">
          <SkeletonBlock className="h-10 w-10 rounded-xl shrink-0" />
          <div className="flex-1 space-y-1.5">
            <SkeletonBlock className="h-4 w-44" />
            <SkeletonBlock className="h-3 w-28" />
          </div>
          <SkeletonBlock className="h-5 w-16 rounded-full" />
        </div>
      ))}
    </div>
  );
}

export function BrandLoaderScreen({ message = 'Loading Vardhini Creta…' }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-sand-50 dark:bg-[#141210] px-6">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-400 text-white shadow-lg shadow-brand-500/25 mb-5">
        <span className="text-2xl font-extrabold tracking-tight">VC</span>
      </div>
      <h2 className="text-lg font-bold text-sand-900 dark:text-white mb-1">Vardhini Creta</h2>
      <p className="text-sm text-sand-700/80 dark:text-stone-400 mb-5">{message}</p>
      <div className="h-1.5 w-48 overflow-hidden rounded-full bg-brand-100 dark:bg-[#2a2520]">
        <div className="top-progress-bar h-full w-2/3 rounded-full bg-brand-500" />
      </div>
    </div>
  );
}
