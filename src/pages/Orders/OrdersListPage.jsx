import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Download, ShoppingBag, Wallet } from 'lucide-react';
import { orderApi } from '../../services/api/endpoints';
import { useCachedQuery } from '../../hooks/useCachedQuery';
import { CACHE_KEYS, ORDER_STATUSES, PAYMENT_STATUSES } from '../../constants';
import {
  StatusBadge,
  EmptyState,
  ErrorState,
  SyncIndicator,
} from '../../components/common/UIComponents';
import { TableSkeleton } from '../../components/loaders/Skeletons';
import { PaymentModal } from '../../components/orders/PaymentModal';
import { exportToCsv, formatCurrency, formatDate } from '../../utils/format';

export function OrdersListPage() {
  const [query, setQuery] = useState('');
  const [orderStatus, setOrderStatus] = useState('all');
  const [paymentStatus, setPaymentStatus] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [payOrder, setPayOrder] = useState(null);

  const { data: ordersData, loading, syncing, error, lastUpdated, refetch } = useCachedQuery(
    CACHE_KEYS.ORDERS,
    async () => {
      const res = await orderApi.getAll({});
      return res?.data?.items || res?.data || [];
    }
  );

  const orders = useMemo(() => (Array.isArray(ordersData) ? ordersData : []), [ordersData]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((o) => {
      if (orderStatus !== 'all' && o.order_status !== orderStatus) return false;
      if (paymentStatus !== 'all' && o.payment_status !== paymentStatus) return false;
      if (startDate && String(o.order_date).slice(0, 10) < startDate) return false;
      if (endDate && String(o.order_date).slice(0, 10) > endDate) return false;
      if (!q) return true;
      return (
        String(o.order_number || '').toLowerCase().includes(q) ||
        String(o.client_name || '').toLowerCase().includes(q) ||
        String(o.owner_name || '').toLowerCase().includes(q) ||
        String(o.product_summary || '').toLowerCase().includes(q)
      );
    });
  }, [orders, query, orderStatus, paymentStatus, startDate, endDate]);

  const totalRevenue = useMemo(
    () =>
      filtered
        .filter((o) => o.order_status !== 'Cancelled')
        .reduce((s, o) => s + Number(o.grand_total || 0), 0),
    [filtered]
  );

  const handleExport = () => {
    exportToCsv(
      'vardhini-creta-orders.csv',
      [
        { label: 'Order No', accessor: 'order_number' },
        { label: 'Order Date', accessor: (r) => formatDate(r.order_date, 'YYYY-MM-DD') },
        { label: 'Shop Name', accessor: 'client_name' },
        { label: 'Owner', accessor: 'owner_name' },
        { label: 'Products', accessor: 'product_summary' },
        { label: 'Subtotal', accessor: 'subtotal' },
        { label: 'Discount', accessor: 'discount_amount' },
        { label: 'Tax', accessor: 'tax_amount' },
        { label: 'Grand Total', accessor: 'grand_total' },
        { label: 'Paid', accessor: 'advance_paid' },
        { label: 'Pending', accessor: 'pending_amount' },
        { label: 'Payment Status', accessor: 'payment_status' },
        { label: 'Order Status', accessor: 'order_status' },
      ],
      filtered
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Orders Master</h1>
          <p className="text-sm text-sand-700/75 dark:text-stone-400">
            {filtered.length} order{filtered.length !== 1 ? 's' : ''} • Active value:{' '}
            <strong className="text-brand-600 dark:text-brand-300">{formatCurrency(totalRevenue)}</strong>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SyncIndicator syncing={syncing} lastSyncedAt={lastUpdated} onRefresh={refetch} />
          <button
            type="button"
            onClick={handleExport}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border bg-white px-3.5 py-2 text-xs font-semibold hover:bg-sand-100 disabled:opacity-50 dark:bg-[#1d1a17]"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <Link
            to="/orders/new"
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-500 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-brand-600"
          >
            <Plus className="h-4 w-4" />
            New Order
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border bg-white p-3.5 dark:bg-[#1d1a17]">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          <div className="relative lg:col-span-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-sand-700/50" />
            <input
              type="text"
              placeholder="Order no, shop…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full rounded-xl border bg-sand-50/70 pl-9 pr-3 py-2 text-sm dark:bg-[#141210]"
            />
          </div>
          <select
            value={orderStatus}
            onChange={(e) => setOrderStatus(e.target.value)}
            className="rounded-xl border bg-sand-50/70 px-3 py-2 text-sm dark:bg-[#141210]"
          >
            <option value="all">All Order Status</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select
            value={paymentStatus}
            onChange={(e) => setPaymentStatus(e.target.value)}
            className="rounded-xl border bg-sand-50/70 px-3 py-2 text-sm dark:bg-[#141210]"
          >
            <option value="all">All Payment Status</option>
            {PAYMENT_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="rounded-xl border bg-sand-50/70 px-3 py-2 text-sm dark:bg-[#141210]"
          />
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="rounded-xl border bg-sand-50/70 px-3 py-2 text-sm dark:bg-[#141210]"
          />
        </div>
      </div>

      {loading ? (
        <TableSkeleton rows={6} cols={6} />
      ) : error && orders.length === 0 ? (
        <ErrorState message={error.message} onRetry={refetch} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title="No orders found"
          description="Create your first order or adjust filters."
          action={
            <Link to="/orders/new" className="inline-flex items-center gap-1.5 rounded-xl bg-brand-500 px-4 py-2 text-xs font-bold text-white">
              <Plus className="h-3.5 w-3.5" /> New Order
            </Link>
          }
        />
      ) : (
        <>
          {/* Mobile Cards */}
          <div className="space-y-3 md:hidden">
            {filtered.map((o) => (
              <div key={o.order_id} className="rounded-2xl border bg-white p-4 space-y-2.5 dark:bg-[#1d1a17]">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Link to={`/orders/${o.order_id}`} className="text-sm font-extrabold text-brand-600 dark:text-brand-300">
                      {o.order_number}
                    </Link>
                    <div className="text-xs font-bold">{o.client_name}</div>
                    <div className="text-[11px] text-sand-700/70 dark:text-stone-400">
                      {formatDate(o.order_date)} • {o.product_summary || `${o.item_count} items`}
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <StatusBadge status={o.order_status} className="text-[10px] px-2 py-0" />
                    <StatusBadge status={o.payment_status} className="text-[10px] px-2 py-0" />
                  </div>
                </div>
                <div className="flex items-center justify-between pt-2.5 border-t text-xs">
                  <div>
                    <span className="font-extrabold">{formatCurrency(o.grand_total)}</span>
                    {Number(o.pending_amount || 0) > 0 && (
                      <span className="ml-2 text-rose-600 font-bold">
                        Due {formatCurrency(o.pending_amount)}
                      </span>
                    )}
                  </div>
                  <div className="flex gap-1.5">
                    {o.order_status !== 'Cancelled' && Number(o.pending_amount || 0) > 0 && (
                      <button
                        type="button"
                        onClick={() => setPayOrder(o)}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white"
                      >
                        <Wallet className="h-3 w-3" /> Pay
                      </button>
                    )}
                    <Link to={`/orders/${o.order_id}`} className="rounded-lg border px-2.5 py-1 text-[11px] font-semibold">
                      View
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto rounded-2xl border bg-white dark:bg-[#1d1a17]">
            <table className="w-full text-sm">
              <thead className="border-b bg-sand-50/70 text-left text-xs font-bold dark:bg-[#221e1a]">
                <tr>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Client</th>
                  <th className="px-4 py-3">Items</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3 text-right">Paid</th>
                  <th className="px-4 py-3 text-right">Pending</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand-100 dark:divide-[#2a2520]">
                {filtered.map((o) => (
                  <tr key={o.order_id} className="hover:bg-sand-50/60 dark:hover:bg-[#24201c]">
                    <td className="px-4 py-3">
                      <Link to={`/orders/${o.order_id}`} className="font-bold text-brand-600 hover:underline dark:text-brand-300">
                        {o.order_number}
                      </Link>
                      <div className="text-[11px] text-sand-700/70 dark:text-stone-400">
                        {formatDate(o.order_date)}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Link to={`/clients/${o.client_id}`} className="font-semibold hover:underline">
                        {o.client_name}
                      </Link>
                      <div className="text-[11px] text-sand-700/70 dark:text-stone-400">{o.client_area}</div>
                    </td>
                    <td className="px-4 py-3 max-w-[220px] truncate text-xs text-sand-700 dark:text-stone-300">
                      {o.product_summary || `${o.item_count} item(s)`}
                    </td>
                    <td className="px-4 py-3 text-right font-bold">{formatCurrency(o.grand_total)}</td>
                    <td className="px-4 py-3 text-right font-semibold text-emerald-700 dark:text-emerald-400">
                      {formatCurrency(o.advance_paid)}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-rose-600 dark:text-rose-400">
                      {formatCurrency(o.pending_amount)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-1 items-start">
                        <StatusBadge status={o.order_status} className="text-[10px] px-2 py-0" />
                        <StatusBadge status={o.payment_status} className="text-[10px] px-2 py-0" />
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        {o.order_status !== 'Cancelled' && Number(o.pending_amount || 0) > 0 && (
                          <button
                            type="button"
                            onClick={() => setPayOrder(o)}
                            className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-emerald-700"
                          >
                            Pay
                          </button>
                        )}
                        <Link
                          to={`/orders/${o.order_id}`}
                          className="rounded-lg border px-2.5 py-1 text-xs font-semibold hover:bg-sand-100 dark:hover:bg-[#2a2520]"
                        >
                          View
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <PaymentModal
        open={Boolean(payOrder)}
        onClose={() => setPayOrder(null)}
        order={payOrder}
        onSuccess={refetch}
      />
    </div>
  );
}
