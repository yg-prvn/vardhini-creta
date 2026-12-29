import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Package,
  ShoppingBag,
  IndianRupee,
  Wallet,
  TrendingUp,
  AlertTriangle,
  Truck,
  Download,
  Printer,
  MapPin,
  Store,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import dayjs from 'dayjs';
import { dashboardApi } from '../../services/api/endpoints';
import { useCachedQuery } from '../../hooks/useCachedQuery';
import { CACHE_KEYS } from '../../constants';
import {
  SyncIndicator,
  ErrorState,
  StatusBadge,
} from '../../components/common/UIComponents';
import { CardSkeleton, ChartSkeleton } from '../../components/loaders/Skeletons';
import { exportToCsv, formatCurrency, formatDate, getDateRangePreset } from '../../utils/format';

export function DashboardPage() {
  const [preset, setPreset] = useState('all');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');

  const dateRange = useMemo(() => {
    if (preset === 'custom') return { start_date: customStart, end_date: customEnd };
    return getDateRangePreset(preset);
  }, [preset, customStart, customEnd]);

  const cacheSuffix = `${preset}_${dateRange.start_date}_${dateRange.end_date}`;

  const {
    data: summary,
    loading: sumLoading,
    syncing: sumSyncing,
    error: sumError,
    lastUpdated,
    refetch: refetchSum,
  } = useCachedQuery(
    `${CACHE_KEYS.DASHBOARD_SUMMARY}_${cacheSuffix}`,
    async () => (await dashboardApi.getSummary(dateRange)).data
  );

  const {
    data: monthlyRaw,
    loading: monLoading,
    refetch: refetchMon,
  } = useCachedQuery(
    `${CACHE_KEYS.DASHBOARD_MONTHLY}_${cacheSuffix}`,
    async () => (await dashboardApi.getMonthlyAnalytics(dateRange)).data
  );

  const {
    data: areaRaw,
    loading: areaLoading,
    refetch: refetchArea,
  } = useCachedQuery(
    `${CACHE_KEYS.DASHBOARD_AREA}_${cacheSuffix}`,
    async () => (await dashboardApi.getAreaAnalytics(dateRange)).data
  );

  const monthlyData = useMemo(
    () =>
      (Array.isArray(monthlyRaw) ? monthlyRaw : []).map((m) => ({
        ...m,
        label: dayjs(m.month + '-01').isValid() ? dayjs(m.month + '-01').format('MMM YY') : m.month,
      })),
    [monthlyRaw]
  );

  const areaData = useMemo(() => (Array.isArray(areaRaw) ? areaRaw : []), [areaRaw]);

  const handleRefreshAll = () => {
    refetchSum();
    refetchMon();
    refetchArea();
  };

  const handleExportMonthly = () => {
    exportToCsv(
      `vardhini-creta-monthly-${preset}.csv`,
      [
        { label: 'Month', accessor: 'month' },
        { label: 'Orders', accessor: 'orders' },
        { label: 'Revenue', accessor: 'revenue' },
        { label: 'Payments Collected', accessor: 'payments' },
        { label: 'Pending', accessor: 'pending' },
        { label: 'Est. Gross Profit', accessor: 'estimated_profit' },
      ],
      monthlyData
    );
  };

  const cards = summary?.cards;
  const alerts = summary?.alerts;
  const rankings = summary?.rankings;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Business Dashboard</h1>
          <p className="text-sm text-sand-700/75 dark:text-stone-400">
            Live overview of Vardhini Creta sales, stock, collections & estimated gross profit.
          </p>
        </div>
        <div className="no-print flex flex-wrap items-center gap-2">
          <SyncIndicator syncing={sumSyncing} lastSyncedAt={lastUpdated} onRefresh={handleRefreshAll} />
          <button
            type="button"
            onClick={handleExportMonthly}
            disabled={monthlyData.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border bg-white px-3 py-1.5 text-xs font-semibold hover:bg-sand-100 disabled:opacity-50 dark:bg-[#1d1a17]"
          >
            <Download className="h-3.5 w-3.5" />
            CSV Report
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sand-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sand-700 dark:bg-brand-500"
          >
            <Printer className="h-3.5 w-3.5" />
            Print / PDF
          </button>
        </div>
      </div>

      {/* Timeframe Filters */}
      <div className="no-print flex flex-wrap items-center gap-2">
        {[
          { key: 'all', label: 'All Time' },
          { key: 'today', label: 'Today' },
          { key: 'week', label: 'This Week' },
          { key: 'month', label: 'This Month' },
          { key: 'year', label: 'This Year' },
          { key: 'custom', label: 'Custom Range' },
        ].map((p) => (
          <button
            key={p.key}
            type="button"
            onClick={() => setPreset(p.key)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              preset === p.key
                ? 'bg-brand-500 text-white shadow-sm'
                : 'border bg-white text-sand-700 hover:bg-sand-100 dark:bg-[#1d1a17] dark:text-stone-300'
            }`}
          >
            {p.label}
          </button>
        ))}
        {preset === 'custom' && (
          <div className="flex flex-wrap items-center gap-2 ml-1">
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="rounded-xl border bg-white px-2.5 py-1 text-xs dark:bg-[#1d1a17]"
            />
            <span className="text-xs opacity-60">to</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="rounded-xl border bg-white px-2.5 py-1 text-xs dark:bg-[#1d1a17]"
            />
          </div>
        )}
      </div>

      {sumError && !summary && <ErrorState message={sumError.message} onRetry={handleRefreshAll} />}

      {/* Summary KPI Cards */}
      {sumLoading && !cards ? (
        <CardSkeleton count={8} />
      ) : cards ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <KpiCard icon={Store} label="Clients (Active / Total)" value={`${cards.active_clients} / ${cards.total_clients}`} tone="sage" to="/clients" />
          <KpiCard icon={Package} label="Products (Active / Total)" value={`${cards.active_products} / ${cards.total_products}`} tone="amber" to="/products" />
          <KpiCard icon={ShoppingBag} label="Total Orders" value={cards.total_orders} sub={cards.cancelled_orders ? `${cards.cancelled_orders} cancelled excluded` : undefined} tone="blue" to="/orders" />
          <KpiCard icon={IndianRupee} label="Total Revenue" value={formatCurrency(cards.total_revenue)} tone="brand" to="/orders" />
          <KpiCard icon={Wallet} label="Payments Received" value={formatCurrency(cards.total_payments_received)} tone="emerald" to="/payments" />
          <KpiCard icon={AlertTriangle} label="Pending Amount" value={formatCurrency(cards.total_pending_amount)} sub={preset !== 'all' ? `Overall due: ${formatCurrency(cards.lifetime_pending_amount)}` : undefined} tone="rose" to="/clients?pending=true" />
          <KpiCard icon={TrendingUp} label="Est. Gross Profit" value={formatCurrency(cards.estimated_gross_profit)} sub="Revenue − Manufacturing Cost" tone="emerald" />
          <KpiCard icon={Users} label="Avg Revenue / Order" value={formatCurrency(cards.total_orders > 0 ? cards.total_revenue / cards.total_orders : 0)} tone="purple" />
        </div>
      ) : null}

      {/* Priority Alerts Section */}
      {alerts && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Deliveries Alert */}
          <div className="rounded-2xl border bg-white p-4 space-y-3 dark:bg-[#1d1a17]">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold flex items-center gap-2">
                <Truck className="h-4 w-4 text-blue-500" />
                Deliveries
              </h2>
              <span className="text-xs font-bold text-rose-600">
                {alerts.overdue_deliveries.length} overdue
              </span>
            </div>
            {alerts.todays_deliveries.length === 0 && alerts.overdue_deliveries.length === 0 ? (
              <p className="text-xs text-sand-700/70 dark:text-stone-400 py-3">No urgent deliveries today.</p>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {alerts.overdue_deliveries.map((d) => (
                  <Link key={d.order_id} to={`/orders/${d.order_id}`} className="flex items-center justify-between rounded-xl bg-rose-50/70 px-3 py-2 text-xs dark:bg-rose-950/25">
                    <div className="min-w-0">
                      <div className="font-bold truncate">{d.client_name}</div>
                      <div className="text-[11px] text-rose-600 dark:text-rose-400">Overdue • {formatDate(d.delivery_date)}</div>
                    </div>
                    <span className="font-bold shrink-0 ml-2">{formatCurrency(d.grand_total)}</span>
                  </Link>
                ))}
                {alerts.todays_deliveries.map((d) => (
                  <Link key={d.order_id} to={`/orders/${d.order_id}`} className="flex items-center justify-between rounded-xl bg-blue-50/70 px-3 py-2 text-xs dark:bg-blue-950/25">
                    <div className="min-w-0">
                      <div className="font-bold truncate">{d.client_name}</div>
                      <div className="text-[11px] text-blue-600 dark:text-blue-400">Today • {d.order_number}</div>
                    </div>
                    <span className="font-bold shrink-0 ml-2">{formatCurrency(d.grand_total)}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Pending Payment Clients */}
          <div className="rounded-2xl border bg-white p-4 space-y-3 dark:bg-[#1d1a17]">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold flex items-center gap-2">
                <Wallet className="h-4 w-4 text-rose-500" />
                Pending Payments
              </h2>
              <Link to="/clients?pending=true" className="text-xs font-semibold text-brand-600 hover:underline">
                View all ({alerts.pending_clients_count})
              </Link>
            </div>
            {alerts.pending_clients.length === 0 ? (
              <p className="text-xs text-sand-700/70 dark:text-stone-400 py-3">All client balances are clear!</p>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {alerts.pending_clients.slice(0, 6).map((c) => (
                  <Link key={c.client_id} to={`/clients/${c.client_id}`} className="flex items-center justify-between rounded-xl bg-sand-50 px-3 py-2 text-xs hover:bg-sand-100 dark:bg-[#24201c]">
                    <div className="min-w-0">
                      <div className="font-bold truncate">{c.shop_name}</div>
                      <div className="text-[11px] text-sand-700/70 dark:text-stone-400">{c.area || c.owner_name}</div>
                    </div>
                    <span className="font-extrabold text-rose-600 dark:text-rose-400 shrink-0 ml-2">
                      {formatCurrency(c.pending_amount)}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Low & Out of Stock */}
          <div className="rounded-2xl border bg-white p-4 space-y-3 dark:bg-[#1d1a17]">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-500" />
                Stock Alerts
              </h2>
              <Link to="/products?stock=low" className="text-xs font-semibold text-brand-600 hover:underline">
                Manage
              </Link>
            </div>
            {alerts.out_of_stock_products.length === 0 && alerts.low_stock_products.length === 0 ? (
              <p className="text-xs text-sand-700/70 dark:text-stone-400 py-3">All products are well stocked.</p>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {alerts.out_of_stock_products.slice(0, 4).map((p) => (
                  <Link key={p.product_id} to={`/products/${p.product_id}`} className="flex items-center justify-between rounded-xl bg-rose-50/70 px-3 py-2 text-xs dark:bg-rose-950/25">
                    <span className="font-bold truncate">{p.product_name}</span>
                    <StatusBadge status="Out of Stock" className="text-[10px] px-2 py-0 shrink-0 ml-2" />
                  </Link>
                ))}
                {alerts.low_stock_products.slice(0, 5).map((p) => (
                  <Link key={p.product_id} to={`/products/${p.product_id}`} className="flex items-center justify-between rounded-xl bg-amber-50/70 px-3 py-2 text-xs dark:bg-amber-950/25">
                    <span className="font-bold truncate">{p.product_name}</span>
                    <span className="font-bold text-amber-700 dark:text-amber-300 shrink-0 ml-2">
                      {p.stock_quantity} left
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Monthly Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {monLoading && monthlyData.length === 0 ? (
          <>
            <ChartSkeleton />
            <ChartSkeleton />
          </>
        ) : (
          <>
            <div className="rounded-2xl border bg-white p-5 dark:bg-[#1d1a17]">
              <h2 className="text-sm font-extrabold mb-1">Monthly Revenue, Payments & Pending</h2>
              <p className="text-xs text-sand-700/70 dark:text-stone-400 mb-4">
                Comparison of billed revenue vs collections
              </p>
              {monthlyData.length === 0 ? (
                <p className="py-16 text-center text-xs opacity-60">No order data for this timeframe.</p>
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={monthlyData}>
                      <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                      <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(val) => formatCurrency(val)} />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Bar dataKey="revenue" name="Revenue" fill="#c2593a" radius={[5, 5, 0, 0]} />
                      <Bar dataKey="payments" name="Payments" fill="#3d7a64" radius={[5, 5, 0, 0]} />
                      <Bar dataKey="pending" name="Pending" fill="#e11d48" radius={[5, 5, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="rounded-2xl border bg-white p-5 dark:bg-[#1d1a17]">
              <h2 className="text-sm font-extrabold mb-1">Monthly Estimated Gross Profit & Orders</h2>
              <p className="text-xs text-sand-700/70 dark:text-stone-400 mb-4">
                Gross margin trend across active months
              </p>
              {monthlyData.length === 0 ? (
                <p className="py-16 text-center text-xs opacity-60">No trend data for this timeframe.</p>
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={monthlyData}>
                      <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                      <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                      <YAxis yAxisId="left" tick={{ fontSize: 11 }} />
                      <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Line yAxisId="left" type="monotone" dataKey="estimated_profit" name="Est. Profit (₹)" stroke="#3d7a64" strokeWidth={2.5} dot={{ r: 3 }} />
                      <Line yAxisId="right" type="monotone" dataKey="orders" name="Orders" stroke="#3b82f6" strokeWidth={2.5} dot={{ r: 3 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* Area-Wise Analytics */}
      <div className="rounded-2xl border bg-white p-5 dark:bg-[#1d1a17]">
        <div className="flex items-center gap-2 mb-4">
          <MapPin className="h-4 w-4 text-brand-500" />
          <h2 className="text-sm font-extrabold">Area-Wise Performance</h2>
        </div>
        {areaLoading && areaData.length === 0 ? (
          <ChartSkeleton />
        ) : areaData.length === 0 ? (
          <p className="py-8 text-center text-xs opacity-60">No area analytics available yet.</p>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-center">
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={areaData.slice(0, 8)} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                  <XAxis type="number" tick={{ fontSize: 11 }} />
                  <YAxis type="category" dataKey="area" width={100} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(val) => formatCurrency(val)} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="revenue" name="Revenue" fill="#c2593a" radius={[0, 5, 5, 0]} />
                  <Bar dataKey="pending" name="Pending" fill="#e11d48" radius={[0, 5, 5, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="border-b text-left font-bold text-sand-700/75 dark:text-stone-400">
                  <tr>
                    <th className="py-2 pr-2">Area</th>
                    <th className="py-2 text-right">Shops</th>
                    <th className="py-2 text-right">Orders</th>
                    <th className="py-2 text-right">Revenue</th>
                    <th className="py-2 text-right">Pending</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand-100 dark:divide-[#2a2520]">
                  {areaData.slice(0, 8).map((a) => (
                    <tr key={a.area}>
                      <td className="py-2 pr-2 font-bold">{a.area}</td>
                      <td className="py-2 text-right">{a.clients}</td>
                      <td className="py-2 text-right">{a.orders}</td>
                      <td className="py-2 text-right font-semibold">{formatCurrency(a.revenue)}</td>
                      <td className="py-2 text-right font-bold text-rose-600 dark:text-rose-400">{formatCurrency(a.pending)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Product & Client Rankings */}
      {rankings && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <RankingCard
            title="Top Selling Products"
            items={rankings.top_selling_products}
            renderItem={(p) => (
              <Link key={p.product_id} to={`/products/${p.product_id}`} className="flex justify-between items-center py-2 text-xs hover:text-brand-600">
                <span className="truncate font-semibold pr-2">{p.product_name}</span>
                <span className="font-bold shrink-0">{p.quantity_sold} sold</span>
              </Link>
            )}
          />
          <RankingCard
            title="Highest Profit Products"
            items={rankings.top_profit_products}
            renderItem={(p) => (
              <Link key={p.product_id} to={`/products/${p.product_id}`} className="flex justify-between items-center py-2 text-xs hover:text-brand-600">
                <span className="truncate font-semibold pr-2">{p.product_name}</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
                  {formatCurrency(p.estimated_profit)}
                </span>
              </Link>
            )}
          />
          <RankingCard
            title="Top Purchasing Clients"
            items={rankings.top_purchasing_clients}
            renderItem={(c) => (
              <Link key={c.client_id} to={`/clients/${c.client_id}`} className="flex justify-between items-center py-2 text-xs hover:text-brand-600">
                <span className="truncate font-semibold pr-2">{c.shop_name}</span>
                <span className="font-bold text-brand-600 dark:text-brand-300 shrink-0">
                  {formatCurrency(c.total_amount)}
                </span>
              </Link>
            )}
          />
        </div>
      )}
    </div>
  );
}

const TONE_MAP = {
  brand: 'bg-brand-50 text-brand-600 dark:bg-brand-900/25 dark:text-brand-300',
  sage: 'bg-sage-50 text-sage-600 dark:bg-emerald-950/40 dark:text-emerald-300',
  emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-300',
  amber: 'bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-300',
  blue: 'bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-300',
  rose: 'bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-300',
  purple: 'bg-purple-50 text-purple-600 dark:bg-purple-950/40 dark:text-purple-300',
};

function KpiCard({ icon: Icon, label, value, sub, tone = 'brand', to }) {
  const inner = (
    <div className="rounded-2xl border bg-white p-4 shadow-xs hover:border-brand-300 transition h-full dark:bg-[#1d1a17]">
      <div className="flex items-start justify-between gap-2">
        <div className="text-xs font-semibold text-sand-700/75 dark:text-stone-400">{label}</div>
        <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${TONE_MAP[tone] || TONE_MAP.brand}`}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <div className="mt-2 text-xl sm:text-2xl font-extrabold text-sand-900 dark:text-white tracking-tight">
        {value}
      </div>
      {sub && <div className="mt-1 text-[11px] text-sand-700/65 dark:text-stone-400">{sub}</div>}
    </div>
  );
  return to ? <Link to={to}>{inner}</Link> : inner;
}

function RankingCard({ title, items = [], renderItem }) {
  return (
    <div className="rounded-2xl border bg-white p-4 dark:bg-[#1d1a17]">
      <h3 className="text-sm font-extrabold mb-2 pb-2 border-b">{title}</h3>
      {items.length === 0 ? (
        <p className="py-4 text-center text-xs opacity-60">No data yet.</p>
      ) : (
        <div className="divide-y divide-sand-100 dark:divide-[#2a2520]">
          {items.map(renderItem)}
        </div>
      )}
    </div>
  );
}
