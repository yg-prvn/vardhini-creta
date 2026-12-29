import { useState, useEffect, useMemo, useCallback } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Phone,
  MessageCircle,
  MapPin,
  Edit3,
  Plus,
  Wallet,
  Calendar,
  Mail,
  ExternalLink,
  ShoppingBag,
  TrendingUp,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import dayjs from 'dayjs';
import { clientApi, orderApi, paymentApi } from '../../services/api/endpoints';
import { EntityImage, StatusBadge, ErrorState, EmptyState } from '../../components/common/UIComponents';
import { ProfileSkeleton } from '../../components/loaders/Skeletons';
import { PaymentModal } from '../../components/orders/PaymentModal';
import {
  buildClientBalanceWhatsAppMessage,
  buildTelUrl,
  buildWhatsAppUrl,
  formatCurrency,
  formatDate,
  formatDateTime,
} from '../../utils/format';

export function ClientProfilePage() {
  const { clientId } = useParams();
  const navigate = useNavigate();

  const [client, setClient] = useState(null);
  const [summary, setSummary] = useState(null);
  const [orders, setOrders] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('orders');
  const [payOrder, setPayOrder] = useState(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [cRes, oRes, pRes] = await Promise.all([
        clientApi.getById(clientId, true),
        orderApi.getByClient(clientId),
        paymentApi.getByClient(clientId),
      ]);
      setClient(cRes?.data?.client || cRes?.data || null);
      setSummary(cRes?.data?.summary || null);
      setOrders(oRes?.data?.items || oRes?.data || []);
      setPayments(pRes?.data || []);
    } catch (err) {
      setError(err.message || 'Unable to load client profile');
    } finally {
      setLoading(false);
    }
  }, [clientId]);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) loadAll();
    });
    return () => {
      cancelled = true;
    };
  }, [loadAll]);

  const monthlyChartData = useMemo(() => {
    const map = {};
    orders
      .filter((o) => o.order_status !== 'Cancelled')
      .forEach((o) => {
        const key = dayjs(o.order_date).isValid() ? dayjs(o.order_date).format('YYYY-MM') : 'Unknown';
        if (!map[key]) map[key] = { month: key, label: dayjs(key + '-01').format('MMM YY'), purchases: 0, payments: 0 };
        map[key].purchases += Number(o.grand_total || 0);
      });
    payments.forEach((p) => {
      const key = dayjs(p.payment_date).isValid() ? dayjs(p.payment_date).format('YYYY-MM') : 'Unknown';
      if (!map[key]) map[key] = { month: key, label: dayjs(key + '-01').format('MMM YY'), purchases: 0, payments: 0 };
      map[key].payments += Number(p.amount || 0);
    });
    return Object.values(map).sort((a, b) => a.month.localeCompare(b.month)).slice(-8);
  }, [orders, payments]);

  const timeline = useMemo(() => {
    const events = [];
    if (client?.registration_date || client?.created_at) {
      events.push({
        id: 'reg',
        date: client.registration_date || client.created_at,
        title: 'Client registered',
        detail: `${client.shop_name} joined Vardhini Creta`,
        icon: CheckCircle2,
        color: 'text-sage-600 bg-sage-50 dark:bg-emerald-950/40 dark:text-emerald-300',
      });
    }
    orders.forEach((o) => {
      events.push({
        id: `ord-${o.order_id}`,
        date: o.order_date,
        title: `Order ${o.order_number} (${o.order_status})`,
        detail: `${formatCurrency(o.grand_total)} • ${o.product_summary || `${o.item_count} items`}`,
        icon: ShoppingBag,
        color: 'text-brand-600 bg-brand-50 dark:bg-brand-900/30 dark:text-brand-300',
      });
    });
    payments.forEach((p) => {
      events.push({
        id: `pay-${p.payment_id}`,
        date: p.payment_date || p.created_at,
        title: `Payment received (${p.payment_method})`,
        detail: `${formatCurrency(p.amount)}${p.order_number ? ` for ${p.order_number}` : ''}`,
        icon: Wallet,
        color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 dark:text-emerald-300',
      });
    });
    return events.sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [client, orders, payments]);

  const nextPayableOrder = useMemo(
    () => orders.find((o) => o.order_status !== 'Cancelled' && Number(o.pending_amount || 0) > 0),
    [orders]
  );

  if (loading) return <ProfileSkeleton />;
  if (error || !client) return <ErrorState message={error || 'Client not found'} onRetry={loadAll} />;

  const waUrl = buildWhatsAppUrl(client.mobile_number, buildClientBalanceWhatsAppMessage(client));
  const avgOrder =
    summary?.average_order_value ??
    (orders.filter((o) => o.order_status !== 'Cancelled').length
      ? Number(client.total_amount || 0) / orders.filter((o) => o.order_status !== 'Cancelled').length
      : 0);

  return (
    <div className="space-y-5">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-sand-700 hover:text-brand-600 dark:text-stone-400"
      >
        <ArrowLeft className="h-4 w-4" />
        Back
      </button>

      {/* LinkedIn-Style Profile Header */}
      <div className="overflow-hidden rounded-3xl border bg-white shadow-sm dark:bg-[#1d1a17]">
        <div className="h-28 sm:h-32 bg-gradient-to-r from-brand-500 via-brand-400 to-amber-400 relative">
          <div className="absolute right-4 top-4 flex gap-1.5">
            <StatusBadge status={client.status} />
            <StatusBadge status={client.payment_status} />
          </div>
        </div>
        <div className="px-5 sm:px-7 pb-6">
          <div className="-mt-12 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="flex items-end gap-4">
              <EntityImage
                src={client.shop_image}
                alt={client.shop_name}
                type="client"
                className="h-24 w-24 rounded-2xl border-4 border-white shadow-md dark:border-[#1d1a17]"
              />
              <div className="pb-1">
                <h1 className="text-xl sm:text-2xl font-extrabold text-sand-900 dark:text-white leading-tight">
                  {client.shop_name}
                </h1>
                <p className="text-sm font-medium text-sand-700 dark:text-stone-300">
                  {client.owner_name}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-sand-700/75 dark:text-stone-400">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {[client.area, client.city].filter(Boolean).join(', ') || 'Location not set'}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    Since {formatDate(client.registration_date || client.created_at)}
                  </span>
                </div>
              </div>
            </div>
            {client.owner_image && (
              <div className="hidden sm:flex items-center gap-2 rounded-2xl border bg-sand-50 p-2 dark:bg-[#24201c]">
                <EntityImage
                  src={client.owner_image}
                  alt={client.owner_name}
                  type="user"
                  className="h-10 w-10 rounded-xl"
                />
                <div className="pr-2 text-xs">
                  <div className="font-bold">{client.owner_name}</div>
                  <div className="text-sand-700/70 dark:text-stone-400">Shop Owner</div>
                </div>
              </div>
            )}
          </div>

          {/* Quick Actions */}
          <div className="mt-5 flex flex-wrap gap-2">
            <a
              href={buildTelUrl(client.mobile_number)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-700 transition"
            >
              <Phone className="h-3.5 w-3.5" />
              Call
            </a>
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              WhatsApp
            </a>
            {client.google_map_link && (
              <a
                href={client.google_map_link}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border bg-white px-3.5 py-2 text-xs font-semibold hover:bg-sand-100 dark:bg-[#24201c]"
              >
                <MapPin className="h-3.5 w-3.5 text-rose-500" />
                Maps
                <ExternalLink className="h-3 w-3 opacity-60" />
              </a>
            )}
            <Link
              to={`/orders/new?client_id=${client.client_id}`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-500 px-3.5 py-2 text-xs font-bold text-white hover:bg-brand-600 transition"
            >
              <Plus className="h-3.5 w-3.5" />
              New Order
            </Link>
            {nextPayableOrder && (
              <button
                type="button"
                onClick={() => setPayOrder(nextPayableOrder)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-white hover:bg-amber-600 transition"
              >
                <Wallet className="h-3.5 w-3.5" />
                Record Payment
              </button>
            )}
            <Link
              to={`/clients/${client.client_id}/edit`}
              className="inline-flex items-center gap-1.5 rounded-xl border bg-white px-3.5 py-2 text-xs font-semibold hover:bg-sand-100 dark:bg-[#24201c]"
            >
              <Edit3 className="h-3.5 w-3.5" />
              Edit Client
            </Link>
          </div>
        </div>
      </div>

      {/* Business Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <SummaryCard label="Lifetime Purchase" value={formatCurrency(client.total_amount)} accent="text-sand-900 dark:text-white" />
        <SummaryCard label="Payments Received" value={formatCurrency(client.advance_paid)} accent="text-emerald-600 dark:text-emerald-400" />
        <SummaryCard label="Pending Balance" value={formatCurrency(client.pending_amount)} accent="text-rose-600 dark:text-rose-400" />
        <SummaryCard label="Total Orders" value={summary?.total_orders ?? orders.length} accent="text-blue-600 dark:text-blue-400" />
        <SummaryCard label="Avg Order Value" value={formatCurrency(avgOrder)} accent="text-brand-600 dark:text-brand-300" />
      </div>

      {/* Details & Tabs Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left: Client Info Card */}
        <div className="rounded-2xl border bg-white p-5 space-y-3 h-fit dark:bg-[#1d1a17]">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-sand-700/70 dark:text-stone-400">
            Shop Information
          </h2>
          <InfoRow label="Primary Mobile" value={client.mobile_number} />
          <InfoRow label="Alternate Mobile" value={client.alternate_number} />
          <InfoRow
            label="Email"
            value={
              client.email ? (
                <span className="inline-flex items-center gap-1">
                  <Mail className="h-3 w-3" /> {client.email}
                </span>
              ) : null
            }
          />
          <InfoRow label="Full Address" value={client.address} />
          <InfoRow label="Area / City / PIN" value={[client.area, client.city, client.pincode].filter(Boolean).join(', ')} />
          <InfoRow label="Client ID" value={`#${client.client_id}`} />
          <InfoRow label="Last Updated" value={formatDateTime(client.updated_at)} />
          {client.notes && (
            <div className="pt-2 border-t">
              <div className="text-[11px] font-bold uppercase text-sand-700/60 dark:text-stone-400 mb-1">Notes</div>
              <p className="text-xs text-sand-700 dark:text-stone-300 whitespace-pre-wrap">{client.notes}</p>
            </div>
          )}
        </div>

        {/* Right: Tabs */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {[
              { id: 'orders', label: `Orders (${orders.length})` },
              { id: 'payments', label: `Payments (${payments.length})` },
              { id: 'analytics', label: 'Analytics' },
              { id: 'timeline', label: 'Activity Timeline' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`whitespace-nowrap rounded-full px-4 py-2 text-xs font-bold transition ${
                  activeTab === t.id
                    ? 'bg-brand-500 text-white shadow-sm'
                    : 'border bg-white text-sand-700 hover:bg-sand-100 dark:bg-[#1d1a17] dark:text-stone-300'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {activeTab === 'orders' && (
            orders.length === 0 ? (
              <EmptyState
                icon={ShoppingBag}
                title="No orders yet"
                description="Create this shop's first order to start tracking purchases."
                action={
                  <Link
                    to={`/orders/new?client_id=${client.client_id}`}
                    className="rounded-xl bg-brand-500 px-4 py-2 text-xs font-bold text-white"
                  >
                    Create First Order
                  </Link>
                }
              />
            ) : (
              <div className="space-y-3">
                {orders.map((o) => (
                  <div
                    key={o.order_id}
                    className="rounded-2xl border bg-white p-4 hover:border-brand-300 transition dark:bg-[#1d1a17]"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <Link
                          to={`/orders/${o.order_id}`}
                          className="text-sm font-extrabold text-brand-600 hover:underline dark:text-brand-300"
                        >
                          {o.order_number}
                        </Link>
                        <div className="text-xs text-sand-700/75 dark:text-stone-400">
                          {formatDate(o.order_date)} • {o.product_summary || `${o.item_count} items`}
                        </div>
                      </div>
                      <div className="flex gap-1.5">
                        <StatusBadge status={o.order_status} />
                        <StatusBadge status={o.payment_status} />
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-3 border-t text-xs">
                      <div className="flex flex-wrap gap-x-4 gap-y-1">
                        <span>Total: <strong>{formatCurrency(o.grand_total)}</strong></span>
                        <span className="text-emerald-600 dark:text-emerald-400">
                          Paid: <strong>{formatCurrency(o.advance_paid)}</strong>
                        </span>
                        <span className="text-rose-600 dark:text-rose-400">
                          Pending: <strong>{formatCurrency(o.pending_amount)}</strong>
                        </span>
                      </div>
                      <div className="flex gap-2">
                        {o.order_status !== 'Cancelled' && Number(o.pending_amount || 0) > 0 && (
                          <button
                            type="button"
                            onClick={() => setPayOrder(o)}
                            className="rounded-lg bg-emerald-600 px-3 py-1 font-bold text-white hover:bg-emerald-700"
                          >
                            Pay
                          </button>
                        )}
                        <Link
                          to={`/orders/${o.order_id}`}
                          className="rounded-lg border px-3 py-1 font-semibold hover:bg-sand-100 dark:hover:bg-[#2a2520]"
                        >
                          View
                        </Link>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )
          )}

          {activeTab === 'payments' && (
            payments.length === 0 ? (
              <EmptyState icon={Wallet} title="No payments recorded" description="Recorded advances and settlements will appear here." />
            ) : (
              <div className="overflow-x-auto rounded-2xl border bg-white dark:bg-[#1d1a17]">
                <table className="w-full text-sm">
                  <thead className="border-b bg-sand-50/70 text-left text-xs font-bold dark:bg-[#221e1a]">
                    <tr>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Order</th>
                      <th className="px-4 py-3">Method</th>
                      <th className="px-4 py-3">Reference</th>
                      <th className="px-4 py-3 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sand-100 dark:divide-[#2a2520]">
                    {payments.map((p) => (
                      <tr key={p.payment_id}>
                        <td className="px-4 py-3 text-xs">{formatDate(p.payment_date)}</td>
                        <td className="px-4 py-3 text-xs font-semibold">
                          <Link to={`/orders/${p.order_id}`} className="text-brand-600 hover:underline">
                            {p.order_number || `#${p.order_id}`}
                          </Link>
                        </td>
                        <td className="px-4 py-3 text-xs">{p.payment_method}</td>
                        <td className="px-4 py-3 text-xs text-sand-700/75 dark:text-stone-400">
                          {p.transaction_reference || '—'}
                        </td>
                        <td className="px-4 py-3 text-right font-bold text-emerald-700 dark:text-emerald-400">
                          {formatCurrency(p.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}

          {activeTab === 'analytics' && (
            <div className="rounded-2xl border bg-white p-5 dark:bg-[#1d1a17]">
              <div className="flex items-center gap-2 mb-4">
                <TrendingUp className="h-4 w-4 text-brand-500" />
                <h3 className="text-sm font-bold">Monthly Purchases vs Payments</h3>
              </div>
              {monthlyChartData.length === 0 ? (
                <p className="py-12 text-center text-xs text-sand-700/70 dark:text-stone-400">
                  Not enough purchase history to display monthly trends yet.
                </p>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={monthlyChartData}>
                      <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                      <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(val) => formatCurrency(val)} />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Bar dataKey="purchases" name="Purchases" fill="#c2593a" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="payments" name="Payments" fill="#3d7a64" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          )}

          {activeTab === 'timeline' && (
            <div className="rounded-2xl border bg-white p-5 dark:bg-[#1d1a17]">
              <div className="space-y-4">
                {timeline.map((ev) => {
                  const Icon = ev.icon || Clock;
                  return (
                    <div key={ev.id} className="flex gap-3">
                      <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${ev.color}`}>
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1 border-b pb-3 last:border-b-0">
                        <div className="text-sm font-bold">{ev.title}</div>
                        <div className="text-xs text-sand-700 dark:text-stone-300">{ev.detail}</div>
                        <div className="text-[11px] text-sand-700/60 dark:text-stone-500 mt-0.5">
                          {formatDate(ev.date)}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      <PaymentModal
        open={Boolean(payOrder)}
        onClose={() => setPayOrder(null)}
        order={payOrder}
        clientName={client.shop_name}
        onSuccess={loadAll}
      />
    </div>
  );
}

function SummaryCard({ label, value, accent }) {
  return (
    <div className="rounded-2xl border bg-white p-4 dark:bg-[#1d1a17]">
      <div className="text-[11px] font-semibold text-sand-700/70 dark:text-stone-400">{label}</div>
      <div className={`mt-1 text-lg sm:text-xl font-extrabold ${accent}`}>{value}</div>
    </div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div className="text-xs">
      <div className="text-[11px] font-semibold text-sand-700/65 dark:text-stone-400">{label}</div>
      <div className="mt-0.5 font-semibold text-sand-900 dark:text-stone-200 break-words">{value || '—'}</div>
    </div>
  );
}
