import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Plus,
  Search,
  Download,
  LayoutGrid,
  List,
  Package,
  AlertTriangle,
} from 'lucide-react';
import { productApi } from '../../services/api/endpoints';
import { useCachedQuery } from '../../hooks/useCachedQuery';
import { useAuth } from '../../context/AuthContext';
import { CACHE_KEYS, PRODUCT_CATEGORIES } from '../../constants';
import {
  EntityImage,
  StatusBadge,
  EmptyState,
  ErrorState,
  SyncIndicator,
} from '../../components/common/UIComponents';
import { ProductGridSkeleton, TableSkeleton } from '../../components/loaders/Skeletons';
import { exportToCsv, formatCurrency } from '../../utils/format';

export function ProductsListPage() {
  const [searchParams] = useSearchParams();
  const { canManageProducts } = useAuth();

  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [stockFilter, setStockFilter] = useState(
    searchParams.get('stock') === 'low' ? 'low' : 'all'
  );
  const [statusFilter, setStatusFilter] = useState('active');
  const [viewMode, setViewMode] = useState('grid');

  const { data: productsData, loading, syncing, error, lastUpdated, refetch } = useCachedQuery(
    CACHE_KEYS.PRODUCTS,
    async () => {
      const res = await productApi.getAll({ status: 'all' });
      return res?.data?.items || res?.data || [];
    }
  );

  const products = useMemo(() => (Array.isArray(productsData) ? productsData : []), [productsData]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      if (statusFilter === 'active' && !p.status) return false;
      if (statusFilter === 'inactive' && p.status) return false;
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      const qty = Number(p.stock_quantity || 0);
      const min = Number(p.minimum_stock || 0);
      if (stockFilter === 'low' && !(qty > 0 && qty <= min)) return false;
      if (stockFilter === 'out' && qty > 0) return false;
      if (stockFilter === 'alert' && qty > min) return false;
      if (stockFilter === 'in' && qty <= min) return false;
      if (!q) return true;
      return (
        String(p.product_name || '').toLowerCase().includes(q) ||
        String(p.product_code || '').toLowerCase().includes(q) ||
        String(p.brand_name || '').toLowerCase().includes(q) ||
        String(p.category || '').toLowerCase().includes(q) ||
        String(p.barcode || '').toLowerCase().includes(q)
      );
    });
  }, [products, query, categoryFilter, stockFilter, statusFilter]);

  const lowCount = useMemo(
    () => products.filter((p) => p.status && Number(p.stock_quantity) <= Number(p.minimum_stock)).length,
    [products]
  );

  const handleExport = () => {
    exportToCsv(
      'vardhini-creta-products.csv',
      [
        { label: 'Product ID', accessor: 'product_id' },
        { label: 'SKU', accessor: 'product_code' },
        { label: 'Name', accessor: 'product_name' },
        { label: 'Category', accessor: 'category' },
        { label: 'Brand', accessor: 'brand_name' },
        { label: 'Unit', accessor: 'unit' },
        { label: 'Cost Price', accessor: 'purchase_price' },
        { label: 'Selling Price', accessor: 'selling_price' },
        { label: 'MRP', accessor: 'mrp' },
        { label: 'Stock', accessor: 'stock_quantity' },
        { label: 'Min Stock', accessor: 'minimum_stock' },
        { label: 'Active', accessor: (r) => (r.status ? 'Active' : 'Inactive') },
      ],
      filtered
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Products Catalogue</h1>
          <p className="text-sm text-sand-700/75 dark:text-stone-400">
            {filtered.length} product{filtered.length !== 1 ? 's' : ''}
            {lowCount > 0 && (
              <span className="ml-2 inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 font-semibold">
                <AlertTriangle className="h-3.5 w-3.5" />
                {lowCount} low/out of stock
              </span>
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SyncIndicator syncing={syncing} lastSyncedAt={lastUpdated} onRefresh={refetch} />
          <div className="inline-flex rounded-xl border bg-white p-0.5 dark:bg-[#1d1a17]">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`rounded-lg p-1.5 ${viewMode === 'grid' ? 'bg-brand-500 text-white' : 'text-sand-700 dark:text-stone-400'}`}
              aria-label="Grid view"
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`rounded-lg p-1.5 ${viewMode === 'list' ? 'bg-brand-500 text-white' : 'text-sand-700 dark:text-stone-400'}`}
              aria-label="List view"
            >
              <List className="h-4 w-4" />
            </button>
          </div>
          <button
            type="button"
            onClick={handleExport}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border bg-white px-3.5 py-2 text-xs font-semibold hover:bg-sand-100 disabled:opacity-50 dark:bg-[#1d1a17]"
          >
            <Download className="h-3.5 w-3.5" />
            Export
          </button>
          {canManageProducts && (
            <Link
              to="/products/new"
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-500 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-brand-600"
            >
              <Plus className="h-4 w-4" />
              Add Product
            </Link>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border bg-white p-3.5 dark:bg-[#1d1a17]">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-sand-700/50" />
            <input
              type="text"
              placeholder="Search name, SKU, barcode…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full rounded-xl border bg-sand-50/70 pl-9 pr-3 py-2 text-sm focus:border-brand-500 focus:bg-white focus:outline-none dark:bg-[#141210]"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-xl border bg-sand-50/70 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none dark:bg-[#141210]"
          >
            <option value="all">All Categories</option>
            {PRODUCT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            value={stockFilter}
            onChange={(e) => setStockFilter(e.target.value)}
            className="rounded-xl border bg-sand-50/70 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none dark:bg-[#141210]"
          >
            <option value="all">All Stock Levels</option>
            <option value="alert">Low & Out of Stock</option>
            <option value="low">Low Stock Only</option>
            <option value="out">Out of Stock Only</option>
            <option value="in">Healthy Stock</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border bg-sand-50/70 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none dark:bg-[#141210]"
          >
            <option value="active">Active Products</option>
            <option value="inactive">Inactive Products</option>
            <option value="all">All Statuses</option>
          </select>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        viewMode === 'grid' ? <ProductGridSkeleton count={8} /> : <TableSkeleton rows={6} cols={6} />
      ) : error && products.length === 0 ? (
        <ErrorState message={error.message} onRetry={refetch} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No products found"
          description="Add your manufactured toys, dolls, or clay products to build your catalogue."
          action={
            canManageProducts && (
              <Link to="/products/new" className="inline-flex items-center gap-1.5 rounded-xl bg-brand-500 px-4 py-2 text-xs font-bold text-white">
                <Plus className="h-3.5 w-3.5" /> Add Product
              </Link>
            )
          }
        />
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {filtered.map((p) => {
            const qty = Number(p.stock_quantity || 0);
            const min = Number(p.minimum_stock || 0);
            const stockStatus = qty <= 0 ? 'Out of Stock' : qty <= min ? 'Low Stock' : 'In Stock';
            return (
              <Link
                key={p.product_id}
                to={`/products/${p.product_id}`}
                className="group overflow-hidden rounded-2xl border bg-white hover:border-brand-300 hover:shadow-md transition flex flex-col dark:bg-[#1d1a17]"
              >
                <div className="relative aspect-square overflow-hidden bg-sand-100 dark:bg-[#24201c]">
                  <EntityImage
                    src={p.product_image}
                    alt={p.product_name}
                    type="product"
                    className="h-full w-full rounded-none group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute top-2 left-2">
                    <StatusBadge status={stockStatus} className="text-[10px] px-2 py-0.5 shadow-xs" />
                  </div>
                </div>
                <div className="p-3.5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-sand-700/60 dark:text-stone-400">
                      {p.product_code}
                    </div>
                    <h3 className="mt-0.5 line-clamp-2 text-sm font-bold text-sand-900 dark:text-white leading-snug">
                      {p.product_name}
                    </h3>
                    <div className="text-[11px] text-sand-700/70 dark:text-stone-400 mt-0.5">
                      {p.category || 'Uncategorized'}
                    </div>
                  </div>
                  <div className="mt-3 pt-2.5 border-t flex items-end justify-between">
                    <div>
                      <div className="text-base font-extrabold text-brand-600 dark:text-brand-300">
                        {formatCurrency(p.selling_price)}
                      </div>
                      {Number(p.mrp || 0) > Number(p.selling_price || 0) && (
                        <div className="text-[10px] line-through text-sand-700/50 dark:text-stone-500">
                          MRP {formatCurrency(p.mrp)}
                        </div>
                      )}
                    </div>
                    <div className="text-right">
                      <div className="text-xs font-bold">{qty}</div>
                      <div className="text-[10px] text-sand-700/60 dark:text-stone-400">{p.unit}</div>
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border bg-white dark:bg-[#1d1a17]">
          <table className="w-full text-sm">
            <thead className="border-b bg-sand-50/70 text-left text-xs font-bold dark:bg-[#221e1a]">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3 text-right">Cost</th>
                <th className="px-4 py-3 text-right">Selling</th>
                <th className="px-4 py-3 text-right">Stock</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand-100 dark:divide-[#2a2520]">
              {filtered.map((p) => {
                const qty = Number(p.stock_quantity || 0);
                const min = Number(p.minimum_stock || 0);
                const stockStatus = qty <= 0 ? 'Out of Stock' : qty <= min ? 'Low Stock' : 'In Stock';
                return (
                  <tr key={p.product_id} className="hover:bg-sand-50/60 dark:hover:bg-[#24201c]">
                    <td className="px-4 py-3">
                      <Link to={`/products/${p.product_id}`} className="flex items-center gap-3">
                        <EntityImage src={p.product_image} alt={p.product_name} type="product" className="h-10 w-10 rounded-xl" />
                        <div>
                          <div className="font-bold">{p.product_name}</div>
                          <div className="text-xs text-sand-700/70 dark:text-stone-400">{p.product_code}</div>
                        </div>
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-xs">{p.category || '—'}</td>
                    <td className="px-4 py-3 text-right text-xs">{formatCurrency(p.purchase_price)}</td>
                    <td className="px-4 py-3 text-right font-bold">{formatCurrency(p.selling_price)}</td>
                    <td className="px-4 py-3 text-right font-semibold">{qty} {p.unit}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={!p.status ? 'Inactive' : stockStatus} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link to={`/products/${p.product_id}`} className="rounded-lg border px-2.5 py-1 text-xs font-semibold hover:bg-sand-100 dark:hover:bg-[#2a2520]">
                        View
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
