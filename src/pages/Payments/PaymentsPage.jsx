import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Download, Plus, Wallet, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { paymentApi, orderApi } from '../../services/api/endpoints';
import { useCachedQuery } from '../../hooks/useCachedQuery';
import { useAuth } from '../../context/AuthContext';
import { CACHE_KEYS, PAYMENT_METHODS } from '../../constants';
import { invalidateCacheKeys } from '../../services/cache/cacheService';
import { EmptyState, ErrorState, SyncIndicator } from '../../components/common/UIComponents';
import { TableSkeleton } from '../../components/loaders/Skeletons';
import { Modal, ConfirmDialog } from '../../components/common/Modal';
import { PaymentModal } from '../../components/orders/PaymentModal';
import { exportToCsv, formatCurrency, formatDate } from '../../utils/format';

export function PaymentsPage() {
  const { canDeletePayments } = useAuth();
  const [query, setQuery] = useState('');
  const [methodFilter, setMethodFilter] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [selectOrderModal, setSelectOrderModal] = useState(false);
  const [payOrder, setPayOrder] = useState(null);
  const [voidTarget, setVoidTarget] = useState(null);
  const [voiding, setVoiding] = useState(false);

  const { data: paymentsData, loading, syncing, error, lastUpdated, refetch } = useCachedQuery(
    CACHE_KEYS.PAYMENTS,
    async () => {
      const res = await paymentApi.getAll({});
      return res?.data || [];
    }
  );

  const { data: ordersData, refetch: refetchOrders } = useCachedQuery(
    CACHE_KEYS.ORDERS,
    async () => {
      const res = await orderApi.getAll({});
      return res?.data?.items || res?.data || [];
    }
  );

  const payments = useMemo(() => (Array.isArray(paymentsData) ? paymentsData : []), [paymentsData]);
  const pendingOrders = useMemo(
    () =>
      (Array.isArray(ordersData) ? ordersData : []).filter(
        (o) => o.order_status !== 'Cancelled' && Number(o.pending_amount || 0) > 0
      ),
    [ordersData]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return payments.filter((p) => {
      if (methodFilter !== 'all' && p.payment_method !== methodFilter) return false;
      if (startDate && String(p.payment_date).slice(0, 10) < startDate) return false;
      if (endDate && String(p.payment_date).slice(0, 10) > endDate) return false;
      if (!q) return true;
      return (
        String(p.client_name || '').toLowerCase().includes(q) ||
        String(p.order_number || '').toLowerCase().includes(q) ||
        String(p.transaction_reference || '').toLowerCase().includes(q)
      );
    });
  }, [payments, query, methodFilter, startDate, endDate]);

  const totalCollected = useMemo(
    () => filtered.reduce((s, p) => s + Number(p.amount || 0), 0),
    [filtered]
  );

  const handleVoid = async () => {
    if (!voidTarget) return;
    setVoiding(true);
    try {
      await paymentApi.delete(voidTarget.payment_id);
      invalidateCacheKeys([
        CACHE_KEYS.PAYMENTS,
        CACHE_KEYS.ORDERS,
        CACHE_KEYS.CLIENTS,
        CACHE_KEYS.DASHBOARD_SUMMARY,
        CACHE_KEYS.DASHBOARD_MONTHLY,
        CACHE_KEYS.DASHBOARD_AREA,
      ]);
      toast.success('Payment reversed and balances recalculated');
      await Promise.all([refetch(), refetchOrders()]);
    } catch (err) {
      toast.error(err.message || 'Unable to reverse payment');
    } finally {
      setVoiding(false);
      setVoidTarget(null);
    }
  };

  const handleExport = () => {
    exportToCsv(
      'vardhini-creta-payments.csv',
      [
        { label: 'Payment ID', accessor: 'payment_id' },
        { label: 'Date', accessor: (r) => formatDate(r.payment_date, 'YYYY-MM-DD') },
        { label: 'Order No', accessor: 'order_number' },
        { label: 'Client', accessor: 'client_name' },
        { label: 'Method', accessor: 'payment_method' },
        { label: 'Reference', accessor: 'transaction_reference' },
        { label: 'Amount', accessor: 'amount' },
        { label: 'Recorded By', accessor: 'created_by' },
        { label: 'Notes', accessor: 'notes' },
      ],
      filtered
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Payment Ledger</h1>
          <p className="text-sm text-sand-700/75 dark:text-stone-400">
            {filtered.length} transaction{filtered.length !== 1 ? 's' : ''} • Collected:{' '}
            <strong className="text-emerald-700 dark:text-emerald-400">{formatCurrency(totalCollected)}</strong>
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
          <button
            type="button"
            onClick={() => setSelectOrderModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700"
          >
            <Plus className="h-4 w-4" />
            Record Payment
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border bg-white p-3.5 dark:bg-[#1d1a17]">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-sand-700/50" />
            <input
              type="text"
              placeholder="Search shop, order, UTR…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full rounded-xl border bg-sand-50/70 pl-9 pr-3 py-2 text-sm dark:bg-[#141210]"
            />
          </div>
          <select
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value)}
            className="rounded-xl border bg-sand-50/70 px-3 py-2 text-sm dark:bg-[#141210]"
          >
            <option value="all">All Payment Methods</option>
            {PAYMENT_METHODS.map((m) => (
              <option key={m} value={m}>{m}</option>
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
      ) : error && payments.length === 0 ? (
        <ErrorState message={error.message} onRetry={refetch} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title="No payment transactions yet"
          description="Every advance, partial settlement, and full payment is recorded here."
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border bg-white dark:bg-[#1d1a17]">
          <table className="w-full text-sm">
            <thead className="border-b bg-sand-50/70 text-left text-xs font-bold dark:bg-[#221e1a]">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Shop</th>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">By</th>
                <th className="px-4 py-3 text-right">Amount</th>
                {canDeletePayments && <th className="px-4 py-3 text-right">Void</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-sand-100 dark:divide-[#2a2520]">
              {filtered.map((p) => (
                <tr key={p.payment_id} className="hover:bg-sand-50/60 dark:hover:bg-[#24201c]">
                  <td className="px-4 py-3 text-xs whitespace-nowrap">{formatDate(p.payment_date)}</td>
                  <td className="px-4 py-3 text-xs font-semibold">
                    <Link to={`/clients/${p.client_id}`} className="hover:underline">
                      {p.client_name}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-xs font-bold">
                    <Link to={`/orders/${p.order_id}`} className="text-brand-600 hover:underline dark:text-brand-300">
                      {p.order_number || `#${p.order_id}`}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-xs">{p.payment_method}</td>
                  <td className="px-4 py-3 text-xs text-sand-700/75 dark:text-stone-400">
                    {p.transaction_reference || '—'}
                  </td>
                  <td className="px-4 py-3 text-xs text-sand-700/75 dark:text-stone-400">
                    {p.created_by || '—'}
                  </td>
                  <td className="px-4 py-3 text-right font-extrabold text-emerald-700 dark:text-emerald-400">
                    {formatCurrency(p.amount)}
                  </td>
                  {canDeletePayments && (
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setVoidTarget(p)}
                        className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                        title="Void payment (Admin)"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Select Pending Order Modal */}
      <Modal
        open={selectOrderModal}
        onClose={() => setSelectOrderModal(false)}
        title="Select Pending Order"
        subtitle="Choose an order with an outstanding balance"
      >
        {pendingOrders.length === 0 ? (
          <p className="py-6 text-center text-sm text-sand-700/75 dark:text-stone-400">
            All active orders are fully paid!
          </p>
        ) : (
          <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
            {pendingOrders.map((o) => (
              <button
                key={o.order_id}
                type="button"
                onClick={() => {
                  setSelectOrderModal(false);
                  setPayOrder(o);
                }}
                className="w-full flex items-center justify-between rounded-xl border p-3 text-left hover:border-brand-400 hover:bg-brand-50/40 dark:hover:bg-[#26221e]"
              >
                <div>
                  <div className="text-sm font-bold">{o.order_number} • {o.client_name}</div>
                  <div className="text-xs text-sand-700/70 dark:text-stone-400">
                    {formatDate(o.order_date)} • Total {formatCurrency(o.grand_total)}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] font-semibold text-rose-600">Pending</div>
                  <div className="text-sm font-extrabold text-rose-600">{formatCurrency(o.pending_amount)}</div>
                </div>
              </button>
            ))}
          </div>
        )}
      </Modal>

      <PaymentModal
        open={Boolean(payOrder)}
        onClose={() => setPayOrder(null)}
        order={payOrder}
        onSuccess={() => {
          refetch();
          refetchOrders();
        }}
      />

      <ConfirmDialog
        open={Boolean(voidTarget)}
        onClose={() => setVoidTarget(null)}
        onConfirm={handleVoid}
        title="Reverse Payment Transaction?"
        message={`This will permanently remove the ${formatCurrency(voidTarget?.amount)} payment and recalculate the order and client pending balance.`}
        confirmLabel="Reverse Payment"
        danger
        loading={voiding}
      />
    </div>
  );
}
