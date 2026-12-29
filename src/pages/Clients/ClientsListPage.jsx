import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Plus,
  Search,
  Download,
  Phone,
  MapPin,
  Store,
  MessageCircle,
} from 'lucide-react';
import { clientApi } from '../../services/api/endpoints';
import { useCachedQuery } from '../../hooks/useCachedQuery';
import { CACHE_KEYS } from '../../constants';
import {
  EntityImage,
  StatusBadge,
  EmptyState,
  ErrorState,
  SyncIndicator,
} from '../../components/common/UIComponents';
import { TableSkeleton } from '../../components/loaders/Skeletons';
import {
  buildClientBalanceWhatsAppMessage,
  buildTelUrl,
  buildWhatsAppUrl,
  exportToCsv,
  formatCurrency,
} from '../../utils/format';

export function ClientsListPage() {
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('active');
  const [paymentFilter, setPaymentFilter] = useState(
    searchParams.get('pending') === 'true' ? 'pending_dues' : 'all'
  );
  const [areaFilter, setAreaFilter] = useState('all');

  const { data: clientsData, loading, syncing, error, lastUpdated, refetch } = useCachedQuery(
    CACHE_KEYS.CLIENTS,
    async () => {
      const res = await clientApi.getAll({ status: 'all' });
      return res?.data?.items || res?.data || [];
    }
  );

  const clients = useMemo(() => (Array.isArray(clientsData) ? clientsData : []), [clientsData]);

  const areas = useMemo(() => {
    const set = new Set();
    clients.forEach((c) => {
      if (c.area) set.add(String(c.area).trim());
    });
    return Array.from(set).sort();
  }, [clients]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return clients.filter((c) => {
      if (statusFilter === 'active' && !c.status) return false;
      if (statusFilter === 'inactive' && c.status) return false;
      if (paymentFilter === 'pending_dues' && Number(c.pending_amount || 0) <= 0) return false;
      if (paymentFilter === 'Paid' && c.payment_status !== 'Paid') return false;
      if (paymentFilter === 'Partial' && c.payment_status !== 'Partial') return false;
      if (paymentFilter === 'Pending' && c.payment_status !== 'Pending') return false;
      if (areaFilter !== 'all' && String(c.area || '').trim() !== areaFilter) return false;
      if (!q) return true;
      return (
        String(c.shop_name || '').toLowerCase().includes(q) ||
        String(c.owner_name || '').toLowerCase().includes(q) ||
        String(c.mobile_number || '').toLowerCase().includes(q) ||
        String(c.area || '').toLowerCase().includes(q) ||
        String(c.city || '').toLowerCase().includes(q)
      );
    });
  }, [clients, query, statusFilter, paymentFilter, areaFilter]);

  const totalPending = useMemo(
    () => filtered.reduce((s, c) => s + Number(c.pending_amount || 0), 0),
    [filtered]
  );

  const handleExport = () => {
    exportToCsv(
      'vardhini-creta-clients.csv',
      [
        { label: 'Client ID', accessor: 'client_id' },
        { label: 'Shop Name', accessor: 'shop_name' },
        { label: 'Owner Name', accessor: 'owner_name' },
        { label: 'Mobile', accessor: 'mobile_number' },
        { label: 'Area', accessor: 'area' },
        { label: 'City', accessor: 'city' },
        { label: 'Lifetime Purchase', accessor: 'total_amount' },
        { label: 'Advance Paid', accessor: 'advance_paid' },
        { label: 'Pending Amount', accessor: 'pending_amount' },
        { label: 'Payment Status', accessor: 'payment_status' },
        { label: 'Active', accessor: (r) => (r.status ? 'Active' : 'Inactive') },
      ],
      filtered
    );
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Clients Master</h1>
          <p className="text-sm text-sand-700/75 dark:text-stone-400">
            {filtered.length} shop{filtered.length !== 1 ? 's' : ''} • Pending balance:{' '}
            <strong className="text-rose-600 dark:text-rose-400">{formatCurrency(totalPending)}</strong>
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
            to="/clients/new"
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-500 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-brand-600"
          >
            <Plus className="h-4 w-4" />
            Add Client
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border bg-white p-3.5 dark:bg-[#1d1a17]">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-sand-700/50" />
            <input
              type="text"
              placeholder="Search shop, owner, mobile…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full rounded-xl border bg-sand-50/70 pl-9 pr-3 py-2 text-sm focus:border-brand-500 focus:bg-white focus:outline-none dark:bg-[#141210]"
            />
          </div>
          <select
            value={areaFilter}
            onChange={(e) => setAreaFilter(e.target.value)}
            className="rounded-xl border bg-sand-50/70 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none dark:bg-[#141210]"
          >
            <option value="all">All Areas</option>
            {areas.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
          <select
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
            className="rounded-xl border bg-sand-50/70 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none dark:bg-[#141210]"
          >
            <option value="all">All Payment Statuses</option>
            <option value="pending_dues">Has Pending Dues</option>
            <option value="Paid">Paid</option>
            <option value="Partial">Partial</option>
            <option value="Pending">Pending</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border bg-sand-50/70 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none dark:bg-[#141210]"
          >
            <option value="active">Active Shops</option>
            <option value="inactive">Inactive Shops</option>
            <option value="all">All Statuses</option>
          </select>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <TableSkeleton rows={6} cols={6} />
      ) : error && clients.length === 0 ? (
        <ErrorState message={error.message} onRetry={refetch} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Store}
          title="No clients found"
          description="Add your first retail shop client or adjust your filters."
          action={
            <Link
              to="/clients/new"
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-500 px-4 py-2 text-xs font-bold text-white"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Client
            </Link>
          }
        />
      ) : (
        <>
          {/* Mobile Cards */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {filtered.map((c) => (
              <div key={c.client_id} className="rounded-2xl border bg-white p-4 dark:bg-[#1d1a17]">
                <Link to={`/clients/${c.client_id}`} className="flex gap-3">
                  <EntityImage
                    src={c.shop_image}
                    alt={c.shop_name}
                    type="client"
                    className="h-14 w-14 rounded-xl shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="truncate font-bold text-sm">{c.shop_name}</h3>
                      <StatusBadge status={c.payment_status} className="text-[10px] px-2 py-0" />
                    </div>
                    <p className="text-xs text-sand-700 dark:text-stone-300">{c.owner_name}</p>
                    <p className="text-xs text-sand-700/70 dark:text-stone-400 flex items-center gap-1 mt-0.5">
                      <MapPin className="h-3 w-3" /> {c.area || c.city || '—'}
                    </p>
                  </div>
                </Link>
                <div className="mt-3 pt-3 border-t flex items-center justify-between text-xs">
                  <div>
                    <span className="text-sand-700/70 dark:text-stone-400">Pending: </span>
                    <strong className={Number(c.pending_amount) > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600'}>
                      {formatCurrency(c.pending_amount)}
                    </strong>
                  </div>
                  <div className="flex gap-1.5">
                    <a
                      href={buildTelUrl(c.mobile_number)}
                      className="rounded-lg border p-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/30"
                      aria-label="Call"
                    >
                      <Phone className="h-3.5 w-3.5" />
                    </a>
                    <a
                      href={buildWhatsAppUrl(c.mobile_number, buildClientBalanceWhatsAppMessage(c))}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-lg border p-2 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
                      aria-label="WhatsApp"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto rounded-2xl border bg-white dark:bg-[#1d1a17]">
            <table className="w-full text-sm">
              <thead className="border-b bg-sand-50/70 text-left text-xs font-bold text-sand-700 dark:bg-[#221e1a] dark:text-stone-300">
                <tr>
                  <th className="px-4 py-3">Shop / Owner</th>
                  <th className="px-4 py-3">Area</th>
                  <th className="px-4 py-3">Mobile</th>
                  <th className="px-4 py-3 text-right">Lifetime</th>
                  <th className="px-4 py-3 text-right">Paid</th>
                  <th className="px-4 py-3 text-right">Pending</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand-100 dark:divide-[#2a2520]">
                {filtered.map((c) => (
                  <tr key={c.client_id} className="hover:bg-sand-50/60 dark:hover:bg-[#24201c] transition">
                    <td className="px-4 py-3">
                      <Link to={`/clients/${c.client_id}`} className="flex items-center gap-3">
                        <EntityImage
                          src={c.shop_image}
                          alt={c.shop_name}
                          type="client"
                          className="h-10 w-10 rounded-xl shrink-0"
                        />
                        <div>
                          <div className="font-bold text-sand-900 dark:text-white hover:text-brand-600">
                            {c.shop_name}
                          </div>
                          <div className="text-xs text-sand-700/75 dark:text-stone-400">{c.owner_name}</div>
                        </div>
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-xs">{c.area || c.city || '—'}</td>
                    <td className="px-4 py-3 text-xs font-mono">{c.mobile_number}</td>
                    <td className="px-4 py-3 text-right font-semibold">{formatCurrency(c.total_amount)}</td>
                    <td className="px-4 py-3 text-right text-emerald-700 dark:text-emerald-400 font-semibold">
                      {formatCurrency(c.advance_paid)}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-rose-600 dark:text-rose-400">
                      {formatCurrency(c.pending_amount)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <StatusBadge status={c.payment_status} />
                        {!c.status && <StatusBadge status="Inactive" />}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <a
                          href={buildWhatsAppUrl(c.mobile_number, buildClientBalanceWhatsAppMessage(c))}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded-lg border p-1.5 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
                          title="Send WhatsApp"
                        >
                          <MessageCircle className="h-4 w-4" />
                        </a>
                        <Link
                          to={`/clients/${c.client_id}`}
                          className="rounded-lg border px-2.5 py-1.5 text-xs font-semibold hover:bg-sand-100 dark:hover:bg-[#2a2520]"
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
    </div>
  );
}
