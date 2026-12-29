import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Wallet, Ban, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { orderApi } from '../../services/api/endpoints';
import { useAuth } from '../../context/AuthContext';
import { invalidateCacheKeys } from '../../services/cache/cacheService';
import { CACHE_KEYS, ORDER_STATUSES } from '../../constants';
import { ErrorState } from '../../components/common/UIComponents';
import { ProfileSkeleton } from '../../components/loaders/Skeletons';
import { OrderReceipt } from '../../components/orders/OrderReceipt';
import { PaymentModal } from '../../components/orders/PaymentModal';
import { ConfirmDialog } from '../../components/common/Modal';

export function OrderDetailPage() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const { canCancelOrders } = useAuth();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [payOpen, setPayOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const loadOrder = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await orderApi.getById(orderId);
      setData(res?.data || null);
    } catch (err) {
      setError(err.message || 'Unable to load order details');
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) loadOrder();
    });
    return () => {
      cancelled = true;
    };
  }, [loadOrder]);

  const handleStatusChange = async (newStatus) => {
    setUpdatingStatus(true);
    try {
      await orderApi.update({ order_id: orderId, order_status: newStatus });
      invalidateCacheKeys([
        CACHE_KEYS.ORDERS,
        CACHE_KEYS.CLIENTS,
        CACHE_KEYS.PRODUCTS,
        CACHE_KEYS.DASHBOARD_SUMMARY,
        CACHE_KEYS.DASHBOARD_MONTHLY,
        CACHE_KEYS.DASHBOARD_AREA,
      ]);
      toast.success(`Order status updated to ${newStatus}`);
      await loadOrder();
    } catch (err) {
      toast.error(err.message || 'Unable to update order status');
    } finally {
      setUpdatingStatus(false);
      setCancelOpen(false);
    }
  };

  if (loading) return <ProfileSkeleton />;
  if (error || !data?.order) return <ErrorState message={error || 'Order not found'} onRetry={loadOrder} />;

  const { order, client, items, payments } = data;
  const canPay = order.order_status !== 'Cancelled' && Number(order.pending_amount || 0) > 0;

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-sand-700 hover:text-brand-600 mb-1 dark:text-stone-400"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>
          <h1 className="text-xl sm:text-2xl font-extrabold">
            Order {order.order_number}
          </h1>
          {client && (
            <Link to={`/clients/${client.client_id}`} className="text-xs font-semibold text-brand-600 hover:underline">
              View Client Profile → {client.shop_name}
            </Link>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5">
            {updatingStatus && <Loader2 className="h-4 w-4 animate-spin text-brand-500" />}
            <select
              value={order.order_status}
              disabled={updatingStatus}
              onChange={(e) => {
                if (e.target.value === 'Cancelled') {
                  setCancelOpen(true);
                } else {
                  handleStatusChange(e.target.value);
                }
              }}
              className="rounded-xl border bg-white px-3 py-2 text-xs font-bold dark:bg-[#1d1a17]"
            >
              {ORDER_STATUSES.filter((s) => s !== 'Cancelled' || canCancelOrders || order.order_status === 'Cancelled').map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          {canPay && (
            <button
              type="button"
              onClick={() => setPayOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
            >
              <Wallet className="h-3.5 w-3.5" />
              Record Payment
            </button>
          )}

          {canCancelOrders && order.order_status !== 'Cancelled' && (
            <button
              type="button"
              onClick={() => setCancelOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-3.5 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 dark:border-rose-900/40 dark:text-rose-400"
            >
              <Ban className="h-3.5 w-3.5" />
              Cancel Order
            </button>
          )}
        </div>
      </div>

      <OrderReceipt order={order} client={client} items={items} payments={payments} />

      <PaymentModal
        open={payOpen}
        onClose={() => setPayOpen(false)}
        order={order}
        clientName={client?.shop_name}
        onSuccess={loadOrder}
      />

      <ConfirmDialog
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        onConfirm={() => handleStatusChange('Cancelled')}
        title="Cancel This Order?"
        message="Cancelling will restore product stock quantities and recalculate the client's balance. Cancelled orders are excluded from revenue."
        confirmLabel="Cancel Order"
        danger
        loading={updatingStatus}
      />
    </div>
  );
}
