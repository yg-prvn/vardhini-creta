import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm, Controller, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, Loader2, Save, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { productApi } from '../../services/api/endpoints';
import { invalidateCacheKeys } from '../../services/cache/cacheService';
import { CACHE_KEYS, PRODUCT_CATEGORIES, PRODUCT_UNITS } from '../../constants';
import { useAuth } from '../../context/AuthContext';
import { ImageUploader } from '../../components/forms/ImageUploader';
import { ConfirmDialog } from '../../components/common/Modal';
import { ProfileSkeleton } from '../../components/loaders/Skeletons';

const productSchema = z.object({
  product_name: z.string().trim().min(2, 'Product name is required'),
  product_code: z.string().trim().min(2, 'Product SKU code is required'),
  category: z.string().trim().optional().or(z.literal('')),
  brand_name: z.string().trim().optional().or(z.literal('')),
  description: z.string().optional().or(z.literal('')),
  unit: z.string().trim().min(1, 'Select unit'),
  purchase_price: z.coerce.number().min(0, 'Must be >= 0'),
  selling_price: z.coerce.number().min(0, 'Must be >= 0'),
  mrp: z.coerce.number().min(0, 'Must be >= 0'),
  stock_quantity: z.coerce.number().min(0, 'Must be >= 0'),
  minimum_stock: z.coerce.number().min(0, 'Must be >= 0'),
  product_image: z.string().optional().or(z.literal('')),
  barcode: z.string().trim().optional().or(z.literal('')),
  status: z.boolean().default(true),
});

export function ProductFormPage() {
  const { productId } = useParams();
  const isEdit = Boolean(productId);
  const navigate = useNavigate();
  const { canDeleteRecords } = useAuth();

  const [loading, setLoading] = useState(isEdit);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(productSchema),
    defaultValues: {
      product_name: '',
      product_code: '',
      category: PRODUCT_CATEGORIES[0],
      brand_name: 'Vardhini Creta',
      description: '',
      unit: 'Piece',
      purchase_price: 0,
      selling_price: 0,
      mrp: 0,
      stock_quantity: 0,
      minimum_stock: 10,
      product_image: '',
      barcode: '',
      status: true,
    },
  });

  const watchedCost = useWatch({ control, name: 'purchase_price' });
  const watchedSell = useWatch({ control, name: 'selling_price' });
  const costVal = Number(watchedCost || 0);
  const sellVal = Number(watchedSell || 0);
  const estProfit = sellVal - costVal;
  const estMargin = sellVal > 0 ? ((estProfit / sellVal) * 100).toFixed(1) : '0.0';

  useEffect(() => {
    if (!isEdit) return;
    let cancelled = false;
    async function load() {
      try {
        const res = await productApi.getById(productId);
        const p = res?.data;
        if (!cancelled && p) {
          reset({
            product_name: p.product_name || '',
            product_code: p.product_code || '',
            category: p.category || PRODUCT_CATEGORIES[0],
            brand_name: p.brand_name || 'Vardhini Creta',
            description: p.description || '',
            unit: p.unit || 'Piece',
            purchase_price: Number(p.purchase_price || 0),
            selling_price: Number(p.selling_price || 0),
            mrp: Number(p.mrp || 0),
            stock_quantity: Number(p.stock_quantity || 0),
            minimum_stock: Number(p.minimum_stock || 0),
            product_image: p.product_image || '',
            barcode: String(p.barcode || ''),
            status: Boolean(p.status),
          });
        }
      } catch (err) {
        toast.error(err.message || 'Failed to load product');
        navigate('/products');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [isEdit, productId, reset, navigate]);

  const onSubmit = async (values) => {
    try {
      const payload = { ...values, product_code: values.product_code.toUpperCase() };
      const res = isEdit
        ? await productApi.update({ ...payload, product_id: productId })
        : await productApi.create(payload);
      invalidateCacheKeys([CACHE_KEYS.PRODUCTS, CACHE_KEYS.DASHBOARD_SUMMARY]);
      toast.success(isEdit ? 'Product updated' : 'Product created');
      const id = res?.data?.product_id || productId;
      navigate(id ? `/products/${id}` : '/products', { replace: true });
    } catch (err) {
      toast.error(err.message || 'Unable to save product');
    }
  };

  const handleDeactivate = async () => {
    setDeleting(true);
    try {
      await productApi.delete(productId);
      invalidateCacheKeys([CACHE_KEYS.PRODUCTS, CACHE_KEYS.DASHBOARD_SUMMARY]);
      toast.success('Product deactivated');
      navigate('/products', { replace: true });
    } catch (err) {
      toast.error(err.message || 'Unable to deactivate product');
    } finally {
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  if (loading) return <ProfileSkeleton />;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-sand-700 hover:text-brand-600 mb-1 dark:text-stone-400"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>
          <h1 className="text-2xl font-extrabold tracking-tight">
            {isEdit ? 'Edit Product' : 'Add New Product'}
          </h1>
        </div>
        {isEdit && canDeleteRecords && (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-3.5 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 dark:border-rose-900/40 dark:text-rose-400"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Deactivate
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="rounded-3xl border bg-white p-5 sm:p-7 space-y-6 dark:bg-[#1d1a17]">
        <div className="border-b pb-6">
          <Controller
            name="product_image"
            control={control}
            render={({ field }) => (
              <ImageUploader
                label="Product Photo"
                category="products"
                value={field.value}
                onChange={field.onChange}
                aspectClass="h-32 w-32"
              />
            )}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Product Name *" error={errors.product_name?.message}>
            <input {...register('product_name')} placeholder="e.g. Clay Mini Elephant Set" className={inputClass} />
          </Field>
          <Field label="Product Code / SKU *" error={errors.product_code?.message}>
            <input {...register('product_code')} placeholder="e.g. VC-CLAY-001" className={`${inputClass} uppercase`} />
          </Field>
          <Field label="Category">
            <select {...register('category')} className={inputClass}>
              {PRODUCT_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </Field>
          <Field label="Brand Name">
            <input {...register('brand_name')} placeholder="Vardhini Creta" className={inputClass} />
          </Field>
          <Field label="Unit *" error={errors.unit?.message}>
            <select {...register('unit')} className={inputClass}>
              {PRODUCT_UNITS.map((u) => (
                <option key={u} value={u}>{u}</option>
              ))}
            </select>
          </Field>
          <Field label="Barcode (Optional)">
            <input {...register('barcode')} placeholder="Optional barcode" className={inputClass} />
          </Field>
        </div>

        <Field label="Description">
          <textarea {...register('description')} rows={3} placeholder="Short product details, material, pack size…" className={inputClass} />
        </Field>

        {/* Pricing */}
        <div className="border-t pt-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-sand-700/70 dark:text-stone-400">
              Pricing & Profit Preview
            </h2>
            <div className={`text-xs font-bold ${estProfit >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600'}`}>
              Unit Profit: ₹{estProfit.toFixed(2)} ({estMargin}% margin)
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Field label="Purchase / Mfg Cost (₹) *" error={errors.purchase_price?.message}>
              <input {...register('purchase_price')} type="number" step="0.01" min="0" className={inputClass} />
            </Field>
            <Field label="Selling Price (₹) *" error={errors.selling_price?.message}>
              <input {...register('selling_price')} type="number" step="0.01" min="0" className={inputClass} />
            </Field>
            <Field label="MRP (₹)" error={errors.mrp?.message}>
              <input {...register('mrp')} type="number" step="0.01" min="0" className={inputClass} />
            </Field>
          </div>
        </div>

        {/* Stock */}
        <div className="border-t pt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Available Stock Quantity *" error={errors.stock_quantity?.message}>
            <input {...register('stock_quantity')} type="number" step="0.01" min="0" className={inputClass} />
          </Field>
          <Field label="Minimum Stock Alert Level *" error={errors.minimum_stock?.message}>
            <input {...register('minimum_stock')} type="number" step="0.01" min="0" className={inputClass} />
          </Field>
        </div>

        {isEdit && (
          <label className="inline-flex items-center gap-2 text-sm font-semibold cursor-pointer">
            <input type="checkbox" {...register('status')} className="h-4 w-4 accent-brand-500" />
            Active Product
          </label>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="rounded-xl border px-5 py-2.5 text-sm font-semibold hover:bg-sand-100 dark:hover:bg-[#2a2520]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-6 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-brand-600 disabled:opacity-60"
          >
            {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {isEdit ? 'Save Changes' : 'Create Product'}
          </button>
        </div>
      </form>

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={handleDeactivate}
        title="Deactivate Product?"
        message="This product will be hidden from new order selection, while preserving historical order records."
        confirmLabel="Deactivate"
        danger
        loading={deleting}
      />
    </div>
  );
}

const inputClass =
  'w-full rounded-xl border bg-sand-50/60 px-3.5 py-2.5 text-sm outline-none transition focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-500/15 dark:bg-[#141210]';

function Field({ label, error, children }) {
  return (
    <div>
      <label className="block text-xs font-bold mb-1.5 text-sand-900 dark:text-stone-200">{label}</label>
      {children}
      {error && <p className="mt-1 text-xs font-medium text-rose-600">{error}</p>}
    </div>
  );
}
