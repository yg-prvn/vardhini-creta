import { useState, useEffect, useMemo, useCallback } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Edit3,
  AlertTriangle,
  TrendingUp,
  ShoppingBag,
  Store,
  Plus,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import dayjs from 'dayjs';
import { productApi, orderApi } from '../../services/api/endpoints';
import { useAuth } from '../../context/AuthContext';
import { EntityImage, StatusBadge, ErrorState, EmptyState } from '../../components/common/UIComponents';
import { ProfileSkeleton } from '../../components/loaders/Skeletons';
import { formatCurrency, formatDate } from '../../utils/format';

export function ProductProfilePage() {
  const { productId } = useParams();
  const navigate = useNavigate();
  const { canManageProducts } = useAuth();

  const [product, setProduct] = useState(null);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [pRes, oRes] = await Promise.all([
        productApi.getById(productId),
        orderApi.getByProduct(productId),
      ]);
      setProduct(pRes?.data || null);
      setOrders(oRes?.data || []);
    } catch (err) {
      setError(err.message || 'Unable to load product profile');
    } finally {
      setLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) loadAll();
    });
    return () => {
      cancelled = true;
    };
  }, [loadAll]);

  const activeOrders = useMemo(() => orders.filter((o) => o.order_status !== 'Cancelled'), [orders]);

  const insights = useMemo(() => {
    if (!product) return null;
    const cost = Number(product.purchase_price || 0);
    const sell = Number(product.selling_price || 0);
    const profitPerUnit = sell - cost;
    const marginPct = sell > 0 ? (profitPerUnit / sell) * 100 : 0;

    const totalQtySold = activeOrders.reduce((s, o) => s + Number(o.product_quantity_sold || 0), 0);
    const totalRevenue = activeOrders.reduce((s, o) => s + Number(o.product_revenue || 0), 0);
    const estimatedGrossProfit = totalRevenue - totalQtySold * cost;
    const uniqueClients = new Set(activeOrders.map((o) => String(o.client_id))).size;

    return {
      profitPerUnit,
      marginPct,
      totalQtySold,
      totalRevenue,
      estimatedGrossProfit,
      orderCount: activeOrders.length,
      uniqueClients,
    };
  }, [product, activeOrders]);

  const monthlySeries = useMemo(() => {
    const cost = Number(product?.purchase_price || 0);
    const map = {};
    activeOrders.forEach((o) => {
      const key = dayjs(o.order_date).isValid() ? dayjs(o.order_date).format('YYYY-MM') : 'Unknown';
      if (!map[key]) {
        map[key] = {
          month: key,
          label: dayjs(key + '-01').format('MMM YY'),
          revenue: 0,
          profit: 0,
          quantity: 0,
        };
      }
      const rev = Number(o.product_revenue || 0);
      const qty = Number(o.product_quantity_sold || 0);
      map[key].revenue += rev;
      map[key].quantity += qty;
      map[key].profit += rev - qty * cost;
    });
    return Object.values(map).sort((a, b) => a.month.localeCompare(b.month));
  }, [activeOrders, product]);

  const topShops = useMemo(() => {
    const map = {};
    activeOrders.forEach((o) => {
      const k = String(o.client_id);
      if (!map[k]) {
        map[k] = {
          client_id: o.client_id,
          client_name: o.client_name || 'Unknown Shop',
          area: o.client_area || '',
          quantity: 0,
          revenue: 0,
        };
      }
      map[k].quantity += Number(o.product_quantity_sold || 0);
      map[k].revenue += Number(o.product_revenue || 0);
    });
    return Object.values(map).sort((a, b) => b.revenue - a.revenue).slice(0, 5);
  }, [activeOrders]);

  if (loading) return <ProfileSkeleton />;
  if (error || !product) return <ErrorState message={error || 'Product not found'} onRetry={loadAll} />;

  const stock = Number(product.stock_quantity || 0);
  const minStock = Number(product.minimum_stock || 0);
  const isOutOfStock = stock <= 0;
  const isLowStock = !isOutOfStock && stock <= minStock;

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

      {/* Alerts */}
      {!product.status && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-stone-300 bg-stone-100 p-3.5 text-xs font-semibold text-stone-700 dark:bg-stone-800 dark:text-stone-200">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          This product is currently inactive and hidden from new order selection.
        </div>
      )}
      {product.status && (isOutOfStock || isLowStock) && (
        <div
          className={`flex items-center gap-2.5 rounded-2xl border p-3.5 text-xs font-semibold ${
            isOutOfStock
              ? 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/40 dark:bg-rose-950/30 dark:text-rose-300'
              : 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-300'
          }`}
        >
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {isOutOfStock
            ? 'Out of stock! Restock this item to resume taking orders.'
            : `Low stock alert: only ${stock} ${product.unit} left (minimum threshold: ${minStock}).`}
        </div>
      )}

      {/* Product Header Card */}
      <div className="rounded-3xl border bg-white p-5 sm:p-7 shadow-sm dark:bg-[#1d1a17]">
        <div className="flex flex-col sm:flex-row gap-6">
          <EntityImage
            src={product.product_image}
            alt={product.product_name}
            type="product"
            className="h-40 w-40 sm:h-48 sm:w-48 rounded-2xl shrink-0 mx-auto sm:mx-0"
          />
          <div className="flex-1 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-brand-600 dark:text-brand-300">
                  SKU: {product.product_code}
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-sand-900 dark:text-white leading-tight mt-0.5">
                  {product.product_name}
                </h1>
                <div className="mt-1 text-sm text-sand-700/80 dark:text-stone-400">
                  {[product.brand_name, product.category].filter(Boolean).join(' • ')}
                </div>
              </div>
              <div className="flex gap-1.5">
                <StatusBadge status={product.status} />
                <StatusBadge
                  status={isOutOfStock ? 'Out of Stock' : isLowStock ? 'Low Stock' : 'In Stock'}
                />
              </div>
            </div>

            {product.description && (
              <p className="text-sm text-sand-700 dark:text-stone-300 leading-relaxed">
                {product.description}
              </p>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              <MetricBox label="Selling Price" value={formatCurrency(product.selling_price)} strong />
              <MetricBox label="Cost / Mfg Price" value={formatCurrency(product.purchase_price)} />
              <MetricBox label="MRP" value={formatCurrency(product.mrp)} />
              <MetricBox label="Available Stock" value={`${stock} ${product.unit}`} warn={isLowStock || isOutOfStock} />
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              <Link
                to="/orders/new"
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand-500 px-4 py-2 text-xs font-bold text-white hover:bg-brand-600"
              >
                <Plus className="h-3.5 w-3.5" />
                Order This Item
              </Link>
              {canManageProducts && (
                <Link
                  to={`/products/${product.product_id}/edit`}
                  className="inline-flex items-center gap-1.5 rounded-xl border bg-white px-4 py-2 text-xs font-semibold hover:bg-sand-100 dark:bg-[#24201c]"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit Product
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Business Insights Cards (Revenue clearly separated from Gross Profit) */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
        <InsightCard label="Profit / Unit" value={formatCurrency(insights.profitPerUnit)} sub={`${insights.marginPct.toFixed(1)}% margin`} color="text-emerald-600 dark:text-emerald-400" />
        <InsightCard label="Qty Sold" value={`${insights.totalQtySold} ${product.unit}`} color="text-sand-900 dark:text-white" />
        <InsightCard label="Total Revenue" value={formatCurrency(insights.totalRevenue)} color="text-brand-600 dark:text-brand-300" />
        <InsightCard label="Est. Gross Profit" value={formatCurrency(insights.estimatedGrossProfit)} sub="Revenue − Cost" color="text-emerald-700 dark:text-emerald-400" />
        <InsightCard label="Orders" value={insights.orderCount} color="text-blue-600 dark:text-blue-400" />
        <InsightCard label="Buying Shops" value={insights.uniqueClients} color="text-purple-600 dark:text-purple-400" />
      </div>

      {/* Analytics + Top Shops */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 rounded-2xl border bg-white p-5 dark:bg-[#1d1a17]">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="h-4 w-4 text-brand-500" />
            <h2 className="text-sm font-bold">Monthly Revenue vs Estimated Profit</h2>
          </div>
          {monthlySeries.length === 0 ? (
            <p className="py-12 text-center text-xs text-sand-700/70 dark:text-stone-400">
              No sales data recorded yet for this product.
            </p>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlySeries}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(val) => formatCurrency(val)} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#c2593a" fill="#c2593a" fillOpacity={0.18} />
                  <Area type="monotone" dataKey="profit" name="Est. Gross Profit" stroke="#3d7a64" fill="#3d7a64" fillOpacity={0.2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-2xl border bg-white p-5 dark:bg-[#1d1a17]">
          <div className="flex items-center gap-2 mb-4">
            <Store className="h-4 w-4 text-sage-500" />
            <h2 className="text-sm font-bold">Top Purchasing Shops</h2>
          </div>
          {topShops.length === 0 ? (
            <p className="py-8 text-center text-xs text-sand-700/70 dark:text-stone-400">
              No shops have ordered this product yet.
            </p>
          ) : (
            <div className="space-y-2.5">
              {topShops.map((shop) => (
                <Link
                  key={shop.client_id}
                  to={`/clients/${shop.client_id}`}
                  className="flex items-center justify-between rounded-xl border p-3 hover:border-brand-300 transition"
                >
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold">{shop.client_name}</div>
                    <div className="text-[11px] text-sand-700/70 dark:text-stone-400">
                      {shop.area || '—'} • {shop.quantity} {product.unit}
                    </div>
                  </div>
                  <div className="text-xs font-extrabold text-brand-600 dark:text-brand-300 shrink-0 ml-2">
                    {formatCurrency(shop.revenue)}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Product Sales History */}
      <div className="rounded-2xl border bg-white overflow-hidden dark:bg-[#1d1a17]">
        <div className="px-5 py-4 border-b flex items-center gap-2">
          <ShoppingBag className="h-4 w-4 text-brand-500" />
          <h2 className="text-sm font-bold">Order History ({orders.length})</h2>
        </div>
        {orders.length === 0 ? (
          <div className="p-6">
            <EmptyState icon={ShoppingBag} title="No order history" description="Orders containing this product will appear here." />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-sand-50/70 text-left text-xs font-bold border-b dark:bg-[#221e1a]">
                <tr>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Shop</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Qty Sold</th>
                  <th className="px-4 py-3 text-right">Line Revenue</th>
                  <th className="px-4 py-3">Order Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand-100 dark:divide-[#2a2520]">
                {orders.map((o) => (
                  <tr key={o.order_id} className="hover:bg-sand-50/60 dark:hover:bg-[#24201c]">
                    <td className="px-4 py-3 text-xs font-bold">
                      <Link to={`/orders/${o.order_id}`} className="text-brand-600 hover:underline">
                        {o.order_number}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold">
                      <Link to={`/clients/${o.client_id}`} className="hover:underline">
                        {o.client_name}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-xs">{formatDate(o.order_date)}</td>
                    <td className="px-4 py-3 text-right text-xs font-semibold">
                      {o.product_quantity_sold} {product.unit}
                    </td>
                    <td className="px-4 py-3 text-right text-xs font-bold">
                      {formatCurrency(o.product_revenue)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={o.order_status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function MetricBox({ label, value, strong, warn }) {
  return (
    <div className="rounded-xl bg-sand-50 p-3 dark:bg-[#24201c]">
      <div className="text-[11px] font-medium text-sand-700/70 dark:text-stone-400">{label}</div>
      <div
        className={`mt-0.5 text-sm sm:text-base font-extrabold ${
          warn ? 'text-rose-600 dark:text-rose-400' : strong ? 'text-brand-600 dark:text-brand-300' : ''
        }`}
      >
        {value}
      </div>
    </div>
  );
}

function InsightCard({ label, value, sub, color }) {
  return (
    <div className="rounded-2xl border bg-white p-4 dark:bg-[#1d1a17]">
      <div className="text-[11px] font-semibold text-sand-700/70 dark:text-stone-400">{label}</div>
      <div className={`mt-1 text-lg font-extrabold ${color}`}>{value}</div>
      {sub && <div className="text-[10px] text-sand-700/60 dark:text-stone-500 mt-0.5">{sub}</div>}
    </div>
  );
}
