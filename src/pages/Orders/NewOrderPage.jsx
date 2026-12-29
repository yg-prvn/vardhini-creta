import { useState, useMemo } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  Search,
  Store,
  Plus,
  Minus,
  Trash2,
  ShoppingCart,
  CheckCircle2,
  ArrowLeft,
  Loader2,
  Package,
} from 'lucide-react';
import toast from 'react-hot-toast';
import dayjs from 'dayjs';
import { clientApi, productApi, orderApi } from '../../services/api/endpoints';
import { useCachedQuery } from '../../hooks/useCachedQuery';
import { CACHE_KEYS, PAYMENT_METHODS, PRODUCT_CATEGORIES } from '../../constants';
import { invalidateCacheKeys } from '../../services/cache/cacheService';
import { EntityImage, StatusBadge } from '../../components/common/UIComponents';
import { OrderReceipt } from '../../components/orders/OrderReceipt';
import { ProductGridSkeleton } from '../../components/loaders/Skeletons';
import { formatCurrency, generateIdempotencyKey } from '../../utils/format';

export function NewOrderPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const preselectClientId = searchParams.get('client_id') || '';

  const [selectedClient, setSelectedClient] = useState(null);
  const [clientQuery, setClientQuery] = useState('');
  const [productQuery, setProductQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [cart, setCart] = useState([]);

  // Checkout summary fields
  const [overallDiscount, setOverallDiscount] = useState('0');
  const [gstPercent, setGstPercent] = useState('0');
  const [taxAmountManual, setTaxAmountManual] = useState('');
  const [advancePaid, setAdvancePaid] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [transactionRef, setTransactionRef] = useState('');
  const [orderDate, setOrderDate] = useState(dayjs().format('YYYY-MM-DD'));
  const [deliveryDate, setDeliveryDate] = useState(dayjs().add(2, 'day').format('YYYY-MM-DD'));
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [orderStatus, setOrderStatus] = useState('Confirmed');

  const [idempKey, setIdempKey] = useState(() => generateIdempotencyKey('ord'));
  const [submitting, setSubmitting] = useState(false);
  const [createdResult, setCreatedResult] = useState(null);

  const { data: clientsData, loading: loadingClients } = useCachedQuery(
    CACHE_KEYS.CLIENTS,
    async () => {
      const res = await clientApi.getAll({ status: 'all' });
      return res?.data?.items || res?.data || [];
    }
  );
  const { data: productsData, loading: loadingProducts } = useCachedQuery(
    CACHE_KEYS.PRODUCTS,
    async () => {
      const res = await productApi.getAll({ status: 'all' });
      return res?.data?.items || res?.data || [];
    }
  );

  const activeClients = useMemo(
    () => (Array.isArray(clientsData) ? clientsData.filter((c) => c.status) : []),
    [clientsData]
  );
  const activeProducts = useMemo(
    () => (Array.isArray(productsData) ? productsData.filter((p) => p.status) : []),
    [productsData]
  );

  const [clearedPreselect, setClearedPreselect] = useState(false);

  // Derive preselected client if passed via query string without cascading setState
  const preselectedClient = useMemo(() => {
    if (!preselectClientId || clearedPreselect) return null;
    return activeClients.find((c) => String(c.client_id) === String(preselectClientId)) || null;
  }, [preselectClientId, clearedPreselect, activeClients]);

  const effectiveClient = selectedClient || preselectedClient;
  const effectiveDeliveryAddress =
    deliveryAddress ||
    (effectiveClient
      ? effectiveClient.address || [effectiveClient.area, effectiveClient.city].filter(Boolean).join(', ')
      : '');

  const filteredClients = useMemo(() => {
    const q = clientQuery.trim().toLowerCase();
    if (!q) return activeClients.slice(0, 8);
    return activeClients
      .filter(
        (c) =>
          String(c.shop_name || '').toLowerCase().includes(q) ||
          String(c.owner_name || '').toLowerCase().includes(q) ||
          String(c.mobile_number || '').toLowerCase().includes(q) ||
          String(c.area || '').toLowerCase().includes(q)
      )
      .slice(0, 10);
  }, [activeClients, clientQuery]);

  const filteredProducts = useMemo(() => {
    const q = productQuery.trim().toLowerCase();
    return activeProducts.filter((p) => {
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        String(p.product_name || '').toLowerCase().includes(q) ||
        String(p.product_code || '').toLowerCase().includes(q) ||
        String(p.brand_name || '').toLowerCase().includes(q)
      );
    });
  }, [activeProducts, productQuery, categoryFilter]);

  const addToCart = (product) => {
    const avail = Number(product.stock_quantity || 0);
    if (avail <= 0) {
      toast.error(`"${product.product_name}" is out of stock.`);
      return;
    }
    setCart((prev) => {
      const existing = prev.find((it) => it.product_id === product.product_id);
      if (existing) {
        if (existing.quantity + 1 > avail) {
          toast.error(`Only ${avail} ${product.unit} available in stock.`);
          return prev;
        }
        return prev.map((it) =>
          it.product_id === product.product_id ? { ...it, quantity: it.quantity + 1 } : it
        );
      }
      return [
        ...prev,
        {
          product_id: product.product_id,
          product_name: product.product_name,
          product_code: product.product_code,
          unit: product.unit,
          available_stock: avail,
          quantity: 1,
          unit_price: Number(product.selling_price || 0),
          discount: 0,
        },
      ];
    });
  };

  const updateCartItem = (productId, patch) => {
    setCart((prev) =>
      prev.map((it) => {
        if (it.product_id !== productId) return it;
        const next = { ...it, ...patch };
        if (next.quantity > it.available_stock) {
          toast.error(`Only ${it.available_stock} available`);
          next.quantity = it.available_stock;
        }
        if (next.quantity < 1) next.quantity = 1;
        if (next.discount < 0) next.discount = 0;
        const maxDisc = next.quantity * next.unit_price;
        if (next.discount > maxDisc) next.discount = maxDisc;
        return next;
      })
    );
  };

  const removeFromCart = (productId) => {
    setCart((prev) => prev.filter((it) => it.product_id !== productId));
  };

  const totals = useMemo(() => {
    const subtotal = cart.reduce((s, it) => s + Math.max(0, it.quantity * it.unit_price - it.discount), 0);
    const itemDiscounts = cart.reduce((s, it) => s + Number(it.discount || 0), 0);
    const ordDisc = Math.min(subtotal, Math.max(0, Number(overallDiscount) || 0));
    const taxable = Math.max(0, subtotal - ordDisc);
    const taxAmt =
      taxAmountManual !== ''
        ? Math.max(0, Number(taxAmountManual) || 0)
        : Math.round(((taxable * (Math.max(0, Number(gstPercent) || 0) / 100)) + Number.EPSILON) * 100) / 100;
    const grandTotal = Math.round(((taxable + taxAmt) + Number.EPSILON) * 100) / 100;
    const adv = Math.max(0, Number(advancePaid) || 0);
    const pending = Math.max(0, Math.round(((grandTotal - adv) + Number.EPSILON) * 100) / 100);
    return { subtotal, itemDiscounts, ordDisc, taxAmt, grandTotal, adv, pending };
  }, [cart, overallDiscount, gstPercent, taxAmountManual, advancePaid]);

  const handleSaveOrder = async () => {
    if (!effectiveClient) {
      toast.error('Please select a retail shop client first.');
      return;
    }
    if (cart.length === 0) {
      toast.error('Please add at least one product to the cart.');
      return;
    }
    if (totals.adv > totals.grandTotal + 0.01) {
      toast.error('Advance paid cannot exceed the grand total.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await orderApi.create({
        idempotency_key: idempKey,
        client_id: effectiveClient.client_id,
        order_date: dayjs(orderDate).isValid() ? dayjs(orderDate).toISOString() : new Date().toISOString(),
        discount_amount: totals.ordDisc,
        tax_amount: totals.taxAmt,
        advance_paid: totals.adv,
        payment_method: paymentMethod,
        transaction_reference: transactionRef.trim(),
        delivery_date: deliveryDate,
        delivery_address: effectiveDeliveryAddress.trim(),
        order_status: orderStatus,
        notes: notes.trim(),
        items: cart.map((it) => ({
          product_id: it.product_id,
          quantity: Number(it.quantity),
          unit_price: Number(it.unit_price),
          discount: Number(it.discount || 0),
        })),
      });

      invalidateCacheKeys([
        CACHE_KEYS.CLIENTS,
        CACHE_KEYS.PRODUCTS,
        CACHE_KEYS.ORDERS,
        CACHE_KEYS.PAYMENTS,
        CACHE_KEYS.DASHBOARD_SUMMARY,
        CACHE_KEYS.DASHBOARD_MONTHLY,
        CACHE_KEYS.DASHBOARD_AREA,
      ]);

      setCreatedResult(res.data);
      toast.success(`Order ${res.data?.order?.order_number || ''} created!`);
    } catch (err) {
      toast.error(err.message || 'Unable to save order');
    } finally {
      setSubmitting(false);
    }
  };

  const resetForNewOrder = () => {
    setCreatedResult(null);
    setSelectedClient(null);
    setCart([]);
    setOverallDiscount('0');
    setGstPercent('0');
    setTaxAmountManual('');
    setAdvancePaid('0');
    setTransactionRef('');
    setNotes('');
    setIdempKey(generateIdempotencyKey('ord'));
  };

  // Show Receipt Screen after order is saved
  if (createdResult?.order) {
    return (
      <div className="space-y-5">
        <div className="no-print text-center">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 mb-2 dark:bg-emerald-900/30 dark:text-emerald-300">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-extrabold">Order Saved Successfully!</h1>
          <p className="text-sm text-sand-700/75 dark:text-stone-400">
            Stock quantities and client balances have been updated automatically.
          </p>
        </div>
        <OrderReceipt
          order={createdResult.order}
          client={createdResult.client || effectiveClient}
          items={createdResult.items || []}
          payments={createdResult.initial_payment ? [createdResult.initial_payment] : []}
          onNewOrder={resetForNewOrder}
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-sand-700 hover:text-brand-600 mb-1 dark:text-stone-400"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>
        <h1 className="text-2xl font-extrabold tracking-tight">Create New Order</h1>
        <p className="text-sm text-sand-700/75 dark:text-stone-400">
          Select a shop, add products, review totals & confirm order.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        {/* Left Column: Step 1 Client + Step 2 Products */}
        <div className="lg:col-span-2 space-y-5">
          {/* Step 1: Client Selection */}
          <div className="rounded-2xl border bg-white p-4 sm:p-5 dark:bg-[#1d1a17]">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-extrabold flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-500 text-xs font-bold text-white">1</span>
                Select Retail Shop Client
              </h2>
              {effectiveClient && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedClient(null);
                    setClearedPreselect(true);
                    setDeliveryAddress('');
                  }}
                  className="text-xs font-semibold text-brand-600 hover:underline"
                >
                  Change Client
                </button>
              )}
            </div>

            {effectiveClient ? (
              <div className="flex items-center gap-3 rounded-2xl border-2 border-brand-300 bg-brand-50/50 p-3.5 dark:bg-brand-900/15">
                <EntityImage src={effectiveClient.shop_image} alt={effectiveClient.shop_name} type="client" className="h-12 w-12 rounded-xl" />
                <div className="min-w-0 flex-1">
                  <div className="font-extrabold text-sm truncate">{effectiveClient.shop_name}</div>
                  <div className="text-xs text-sand-700 dark:text-stone-300">
                    {effectiveClient.owner_name} • {effectiveClient.area || effectiveClient.city || '—'} • {effectiveClient.mobile_number}
                  </div>
                </div>
                {Number(effectiveClient.pending_amount || 0) > 0 && (
                  <div className="text-right shrink-0">
                    <div className="text-[10px] font-semibold text-rose-600">Prev Due</div>
                    <div className="text-xs font-extrabold text-rose-600">
                      {formatCurrency(effectiveClient.pending_amount)}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-sand-700/50" />
                  <input
                    type="text"
                    placeholder="Search client by shop name, owner, mobile or area…"
                    value={clientQuery}
                    onChange={(e) => setClientQuery(e.target.value)}
                    className="w-full rounded-xl border bg-sand-50/70 pl-9 pr-3 py-2.5 text-sm focus:border-brand-500 focus:bg-white focus:outline-none dark:bg-[#141210]"
                  />
                </div>
                {loadingClients ? (
                  <div className="text-xs text-sand-700/70 py-3">Loading clients…</div>
                ) : filteredClients.length === 0 ? (
                  <div className="text-xs text-sand-700/70 py-3">No active clients matched.</div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
                    {filteredClients.map((c) => (
                      <button
                        key={c.client_id}
                        type="button"
                        onClick={() => {
                          setSelectedClient(c);
                          setDeliveryAddress(c.address || [c.area, c.city].filter(Boolean).join(', '));
                        }}
                        className="flex items-center gap-2.5 rounded-xl border p-2.5 text-left hover:border-brand-400 hover:bg-brand-50/40 transition dark:hover:bg-[#26221e]"
                      >
                        <EntityImage src={c.shop_image} alt={c.shop_name} type="client" className="h-10 w-10 rounded-lg shrink-0" />
                        <div className="min-w-0">
                          <div className="truncate text-xs font-bold">{c.shop_name}</div>
                          <div className="truncate text-[11px] text-sand-700/75 dark:text-stone-400">
                            {c.owner_name} • {c.area || c.mobile_number}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Step 2: Product Selection */}
          <div className="rounded-2xl border bg-white p-4 sm:p-5 space-y-4 dark:bg-[#1d1a17]">
            <h2 className="text-sm font-extrabold flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-500 text-xs font-bold text-white">2</span>
              Select Products
            </h2>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-sand-700/50" />
                <input
                  type="text"
                  placeholder="Search product name or SKU…"
                  value={productQuery}
                  onChange={(e) => setProductQuery(e.target.value)}
                  className="w-full rounded-xl border bg-sand-50/70 pl-9 pr-3 py-2 text-sm focus:border-brand-500 focus:bg-white focus:outline-none dark:bg-[#141210]"
                />
              </div>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="rounded-xl border bg-sand-50/70 px-3 py-2 text-sm dark:bg-[#141210]"
              >
                <option value="all">All Categories</option>
                {PRODUCT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            {loadingProducts ? (
              <ProductGridSkeleton count={6} />
            ) : filteredProducts.length === 0 ? (
              <div className="py-8 text-center text-xs text-sand-700/70 flex flex-col items-center gap-2">
                <Package className="h-6 w-6 opacity-50" />
                No active products found.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[540px] overflow-y-auto pr-1">
                {filteredProducts.map((p) => {
                  const inCart = cart.find((c) => c.product_id === p.product_id);
                  const avail = Number(p.stock_quantity || 0);
                  const out = avail <= 0;
                  return (
                    <div
                      key={p.product_id}
                      className={`rounded-2xl border overflow-hidden flex flex-col transition dark:bg-[#191613] ${
                        inCart ? 'border-brand-400 ring-1 ring-brand-400/40' : ''
                      } ${out ? 'opacity-60' : ''}`}
                    >
                      <div className="relative h-28 bg-sand-100 dark:bg-[#24201c]">
                        <EntityImage src={p.product_image} alt={p.product_name} type="product" className="h-full w-full rounded-none" />
                        <div className="absolute top-1.5 right-1.5">
                          <StatusBadge
                            status={out ? 'Out of Stock' : `${avail} ${p.unit}`}
                            className="text-[10px] px-1.5 py-0 shadow-xs"
                          />
                        </div>
                      </div>
                      <div className="p-2.5 flex-1 flex flex-col justify-between">
                        <div>
                          <div className="text-[10px] font-mono text-sand-700/60 dark:text-stone-400">{p.product_code}</div>
                          <div className="text-xs font-bold line-clamp-2 leading-snug mt-0.5">{p.product_name}</div>
                        </div>
                        <div className="mt-2 flex items-center justify-between gap-1">
                          <span className="text-sm font-extrabold text-brand-600 dark:text-brand-300">
                            {formatCurrency(p.selling_price)}
                          </span>
                          {inCart ? (
                            <div className="inline-flex items-center rounded-lg border bg-brand-50 dark:bg-brand-900/30">
                              <button
                                type="button"
                                onClick={() =>
                                  inCart.quantity <= 1
                                    ? removeFromCart(p.product_id)
                                    : updateCartItem(p.product_id, { quantity: inCart.quantity - 1 })
                                }
                                className="p-1 text-brand-600"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="px-1.5 text-xs font-bold">{inCart.quantity}</span>
                              <button
                                type="button"
                                onClick={() => updateCartItem(p.product_id, { quantity: inCart.quantity + 1 })}
                                className="p-1 text-brand-600"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled={out}
                              onClick={() => addToCart(p)}
                              className="rounded-lg bg-brand-500 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-brand-600 disabled:bg-stone-300"
                            >
                              Add
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Sticky Cart & Checkout Summary */}
        <div className="lg:sticky lg:top-6 space-y-4">
          <div className="rounded-2xl border bg-white p-4 sm:p-5 space-y-4 shadow-sm dark:bg-[#1d1a17]">
            <div className="flex items-center justify-between border-b pb-3">
              <h2 className="text-sm font-extrabold flex items-center gap-2">
                <ShoppingCart className="h-4 w-4 text-brand-500" />
                Order Cart ({cart.length})
              </h2>
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCart([])}
                  className="text-xs font-semibold text-rose-600 hover:underline"
                >
                  Clear
                </button>
              )}
            </div>

            {cart.length === 0 ? (
              <div className="py-6 text-center text-xs text-sand-700/65 dark:text-stone-400">
                Add products from the catalogue to build your order.
              </div>
            ) : (
              <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                {cart.map((it) => {
                  const lineTotal = Math.max(0, it.quantity * it.unit_price - it.discount);
                  return (
                    <div key={it.product_id} className="rounded-xl border p-2.5 space-y-2 dark:bg-[#161310]">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="truncate text-xs font-bold">{it.product_name}</div>
                          <div className="text-[11px] text-sand-700/70 dark:text-stone-400">
                            {formatCurrency(it.unit_price)} / {it.unit}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFromCart(it.product_id)}
                          className="text-sand-700/50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="grid grid-cols-3 gap-2 items-center text-[11px]">
                        <div>
                          <label className="block opacity-70 mb-0.5">Qty</label>
                          <input
                            type="number"
                            min="1"
                            max={it.available_stock}
                            value={it.quantity}
                            onChange={(e) => updateCartItem(it.product_id, { quantity: Number(e.target.value) || 1 })}
                            className="w-full rounded-lg border px-2 py-1 text-xs font-semibold dark:bg-[#1d1a17]"
                          />
                        </div>
                        <div>
                          <label className="block opacity-70 mb-0.5">Item Disc ₹</label>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={it.discount}
                            onChange={(e) => updateCartItem(it.product_id, { discount: Number(e.target.value) || 0 })}
                            className="w-full rounded-lg border px-2 py-1 text-xs dark:bg-[#1d1a17]"
                          />
                        </div>
                        <div className="text-right pt-3 font-extrabold text-xs">
                          {formatCurrency(lineTotal)}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Pricing Controls */}
            <div className="border-t pt-3 space-y-2.5 text-xs">
              <div className="flex justify-between">
                <span className="text-sand-700 dark:text-stone-400">Subtotal</span>
                <span className="font-bold">{formatCurrency(totals.subtotal)}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Overall Disc (₹)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={overallDiscount}
                    onChange={(e) => setOverallDiscount(e.target.value)}
                    className="w-full rounded-lg border px-2.5 py-1.5 text-xs dark:bg-[#141210]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">GST / Tax (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.5"
                    value={gstPercent}
                    onChange={(e) => {
                      setGstPercent(e.target.value);
                      setTaxAmountManual('');
                    }}
                    className="w-full rounded-lg border px-2.5 py-1.5 text-xs dark:bg-[#141210]"
                  />
                </div>
              </div>
              <div className="flex justify-between text-sand-700 dark:text-stone-400">
                <span>Tax Amount</span>
                <span>+{formatCurrency(totals.taxAmt)}</span>
              </div>
              <div className="flex justify-between border-t pt-2 text-base font-extrabold">
                <span>Grand Total</span>
                <span className="text-brand-600 dark:text-brand-300">{formatCurrency(totals.grandTotal)}</span>
              </div>
            </div>

            {/* Advance Payment */}
            <div className="border-t pt-3 space-y-2.5 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Advance Paid (₹)</label>
                  <input
                    type="number"
                    min="0"
                    max={totals.grandTotal}
                    step="0.01"
                    value={advancePaid}
                    onChange={(e) => setAdvancePaid(e.target.value)}
                    className="w-full rounded-lg border px-2.5 py-1.5 text-xs font-bold dark:bg-[#141210]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Payment Mode</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full rounded-lg border px-2 py-1.5 text-xs dark:bg-[#141210]"
                  >
                    {PAYMENT_METHODS.map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>
              </div>
              {Number(advancePaid) > 0 && (
                <input
                  type="text"
                  placeholder="UPI Ref / UTR (optional)"
                  value={transactionRef}
                  onChange={(e) => setTransactionRef(e.target.value)}
                  className="w-full rounded-lg border px-2.5 py-1.5 text-xs dark:bg-[#141210]"
                />
              )}
              <div className="flex justify-between rounded-xl bg-rose-50 px-3 py-2 font-bold text-rose-700 dark:bg-rose-950/30 dark:text-rose-300">
                <span>Remaining Balance</span>
                <span>{formatCurrency(totals.pending)}</span>
              </div>
            </div>

            {/* Order Meta */}
            <div className="border-t pt-3 space-y-2.5 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Order Date</label>
                  <input
                    type="date"
                    value={orderDate}
                    onChange={(e) => setOrderDate(e.target.value)}
                    className="w-full rounded-lg border px-2 py-1.5 text-xs dark:bg-[#141210]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Delivery Date</label>
                  <input
                    type="date"
                    value={deliveryDate}
                    onChange={(e) => setDeliveryDate(e.target.value)}
                    className="w-full rounded-lg border px-2 py-1.5 text-xs dark:bg-[#141210]"
                  />
                </div>
              </div>
              <select
                value={orderStatus}
                onChange={(e) => setOrderStatus(e.target.value)}
                className="w-full rounded-lg border px-2.5 py-1.5 text-xs dark:bg-[#141210]"
              >
                <option value="Confirmed">Status: Confirmed</option>
                <option value="Pending">Status: Pending</option>
                <option value="Delivered">Status: Delivered</option>
              </select>
              <input
                type="text"
                placeholder="Delivery address"
                value={effectiveDeliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                className="w-full rounded-lg border px-2.5 py-1.5 text-xs dark:bg-[#141210]"
              />
              <textarea
                rows={2}
                placeholder="Order notes (optional)"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-lg border px-2.5 py-1.5 text-xs dark:bg-[#141210]"
              />
            </div>

            <button
              type="button"
              disabled={submitting || !effectiveClient || cart.length === 0}
              onClick={handleSaveOrder}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-brand-500 py-3 text-sm font-extrabold text-white shadow-md shadow-brand-500/20 hover:bg-brand-600 disabled:opacity-55 transition"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving Order…
                </>
              ) : (
                <>
                  <Store className="h-4 w-4" />
                  Confirm & Save Order ({formatCurrency(totals.grandTotal)})
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
