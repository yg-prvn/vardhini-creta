import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, Loader2, Save, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import dayjs from 'dayjs';
import { clientApi } from '../../services/api/endpoints';
import { invalidateCacheKeys } from '../../services/cache/cacheService';
import { CACHE_KEYS } from '../../constants';
import { useAuth } from '../../context/AuthContext';
import { ImageUploader } from '../../components/forms/ImageUploader';
import { ConfirmDialog } from '../../components/common/Modal';
import { ProfileSkeleton } from '../../components/loaders/Skeletons';

const clientSchema = z.object({
  shop_name: z.string().trim().min(2, 'Shop name is required'),
  owner_name: z.string().trim().min(2, 'Owner name is required'),
  mobile_number: z.string().trim().regex(/^\+?[\d\s-]{10,15}$/, 'Enter a valid 10-15 digit mobile number'),
  alternate_number: z.string().trim().optional().or(z.literal('')),
  email: z.string().trim().email('Enter a valid email').optional().or(z.literal('')),
  address: z.string().trim().optional().or(z.literal('')),
  area: z.string().trim().optional().or(z.literal('')),
  city: z.string().trim().optional().or(z.literal('')),
  pincode: z.string().trim().optional().or(z.literal('')),
  google_map_link: z.string().trim().optional().or(z.literal('')),
  shop_image: z.string().optional().or(z.literal('')),
  owner_image: z.string().optional().or(z.literal('')),
  registration_date: z.string().optional().or(z.literal('')),
  notes: z.string().optional().or(z.literal('')),
  status: z.boolean().default(true),
});

export function ClientFormPage() {
  const { clientId } = useParams();
  const isEdit = Boolean(clientId);
  const navigate = useNavigate();
  const { canDeleteRecords } = useAuth();

  const [loading, setLoading] = useState(isEdit);
  const [confirmDeactivate, setConfirmDeactivate] = useState(false);
  const [deactivating, setDeactivating] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(clientSchema),
    defaultValues: {
      shop_name: '',
      owner_name: '',
      mobile_number: '',
      alternate_number: '',
      email: '',
      address: '',
      area: '',
      city: '',
      pincode: '',
      google_map_link: '',
      shop_image: '',
      owner_image: '',
      registration_date: dayjs().format('YYYY-MM-DD'),
      notes: '',
      status: true,
    },
  });

  useEffect(() => {
    if (!isEdit) return;
    let cancelled = false;
    async function load() {
      try {
        const res = await clientApi.getById(clientId, false);
        const c = res?.data?.client || res?.data;
        if (!cancelled && c) {
          reset({
            shop_name: c.shop_name || '',
            owner_name: c.owner_name || '',
            mobile_number: String(c.mobile_number || ''),
            alternate_number: String(c.alternate_number || ''),
            email: c.email || '',
            address: c.address || '',
            area: c.area || '',
            city: c.city || '',
            pincode: String(c.pincode || ''),
            google_map_link: c.google_map_link || '',
            shop_image: c.shop_image || '',
            owner_image: c.owner_image || '',
            registration_date: c.registration_date ? dayjs(c.registration_date).format('YYYY-MM-DD') : '',
            notes: c.notes || '',
            status: Boolean(c.status),
          });
        }
      } catch (err) {
        toast.error(err.message || 'Failed to load client');
        navigate('/clients');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [isEdit, clientId, reset, navigate]);

  const onSubmit = async (values) => {
    try {
      const res = isEdit
        ? await clientApi.update({ ...values, client_id: clientId })
        : await clientApi.create(values);

      invalidateCacheKeys([CACHE_KEYS.CLIENTS, CACHE_KEYS.DASHBOARD_SUMMARY, CACHE_KEYS.DASHBOARD_AREA]);
      toast.success(isEdit ? 'Client updated successfully' : 'Client added successfully');
      const id = res?.data?.client_id || clientId;
      navigate(id ? `/clients/${id}` : '/clients', { replace: true });
    } catch (err) {
      toast.error(err.message || 'Unable to save client');
    }
  };

  const handleDeactivate = async () => {
    setDeactivating(true);
    try {
      await clientApi.delete(clientId);
      invalidateCacheKeys([CACHE_KEYS.CLIENTS, CACHE_KEYS.DASHBOARD_SUMMARY]);
      toast.success('Client deactivated');
      navigate('/clients', { replace: true });
    } catch (err) {
      toast.error(err.message || 'Unable to deactivate client');
    } finally {
      setDeactivating(false);
      setConfirmDeactivate(false);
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
            {isEdit ? 'Edit Client' : 'Add New Client'}
          </h1>
        </div>
        {isEdit && canDeleteRecords && (
          <button
            type="button"
            onClick={() => setConfirmDeactivate(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-3.5 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 dark:border-rose-900/40 dark:text-rose-400"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Deactivate
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="rounded-3xl border bg-white p-5 sm:p-7 space-y-6 dark:bg-[#1d1a17]">
        {/* Images */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 border-b pb-6">
          <Controller
            name="shop_image"
            control={control}
            render={({ field }) => (
              <ImageUploader
                label="Shop Photo"
                category="clients"
                value={field.value}
                onChange={field.onChange}
                aspectClass="h-28 w-28"
              />
            )}
          />
          <Controller
            name="owner_image"
            control={control}
            render={({ field }) => (
              <ImageUploader
                label="Owner Photo (Optional)"
                category="clients"
                value={field.value}
                onChange={field.onChange}
                aspectClass="h-28 w-28"
              />
            )}
          />
        </div>

        {/* Basic Info */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Shop Name *" error={errors.shop_name?.message}>
            <input {...register('shop_name')} placeholder="e.g. Lakshmi Fancy Store" className={inputClass} />
          </Field>
          <Field label="Owner Name *" error={errors.owner_name?.message}>
            <input {...register('owner_name')} placeholder="e.g. Kumar" className={inputClass} />
          </Field>
          <Field label="Primary Mobile *" error={errors.mobile_number?.message}>
            <input {...register('mobile_number')} type="tel" placeholder="9876543210" className={inputClass} />
          </Field>
          <Field label="Alternate Mobile" error={errors.alternate_number?.message}>
            <input {...register('alternate_number')} type="tel" placeholder="Optional" className={inputClass} />
          </Field>
          <Field label="Email" error={errors.email?.message}>
            <input {...register('email')} type="email" placeholder="shop@example.com" className={inputClass} />
          </Field>
          <Field label="Registration Date" error={errors.registration_date?.message}>
            <input {...register('registration_date')} type="date" className={inputClass} />
          </Field>
        </div>

        {/* Address */}
        <div className="space-y-4 border-t pt-5">
          <Field label="Full Address" error={errors.address?.message}>
            <textarea {...register('address')} rows={2} placeholder="Door No, Street, Landmark…" className={inputClass} />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Field label="Area" error={errors.area?.message}>
              <input {...register('area')} placeholder="e.g. RS Puram" className={inputClass} />
            </Field>
            <Field label="City" error={errors.city?.message}>
              <input {...register('city')} placeholder="e.g. Coimbatore" className={inputClass} />
            </Field>
            <Field label="PIN Code" error={errors.pincode?.message}>
              <input {...register('pincode')} placeholder="641002" className={inputClass} />
            </Field>
          </div>
          <Field label="Google Maps URL" error={errors.google_map_link?.message}>
            <input {...register('google_map_link')} placeholder="https://maps.google.com/..." className={inputClass} />
          </Field>
        </div>

        {/* Notes & Status */}
        <div className="space-y-4 border-t pt-5">
          <Field label="Additional Notes" error={errors.notes?.message}>
            <textarea {...register('notes')} rows={3} placeholder="Preferred delivery days, credit notes, etc." className={inputClass} />
          </Field>
          {isEdit && (
            <label className="inline-flex items-center gap-2 text-sm font-semibold cursor-pointer">
              <input type="checkbox" {...register('status')} className="h-4 w-4 accent-brand-500" />
              Active Client
            </label>
          )}
        </div>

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
            {isEdit ? 'Save Changes' : 'Create Client'}
          </button>
        </div>
      </form>

      <ConfirmDialog
        open={confirmDeactivate}
        onClose={() => setConfirmDeactivate(false)}
        onConfirm={handleDeactivate}
        title="Deactivate Client?"
        message="This client will be marked inactive but all past orders and payment records will be safely preserved."
        confirmLabel="Deactivate"
        danger
        loading={deactivating}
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
