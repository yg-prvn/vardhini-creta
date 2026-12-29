import { useState } from 'react';
import toast from 'react-hot-toast';
import dayjs from 'dayjs';
import { Modal } from '../common/Modal';
import { PAYMENT_METHODS, CACHE_KEYS } from '../../constants';
import { paymentApi } from '../../services/api/endpoints';
import { invalidateCacheKeys } from '../../services/cache/cacheService';
import { formatCurrency, generateIdempotencyKey } from '../../utils/format';

function PaymentModalForm({ order, onClose, onSuccess }) {
  const pending = Number(order?.pending_amount || 0);
  const [amount, setAmount] = useState(pending > 0 ? String(pending) : '');
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [paymentDate, setPaymentDate] = useState(() => dayjs().format('YYYY-MM-DD'));
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const numAmt = Number(amount);
    if (!numAmt || numAmt <= 0) {
      toast.error('Please enter a valid payment amount greater than zero.');
      return;
    }
    if (numAmt > pending + 0.01) {
      toast.error(`Amount cannot exceed pending balance (${formatCurrency(pending)}).`);
      return;
    }

    setSubmitting(true);
    try {
      const res = await paymentApi.create({
        idempotency_key: generateIdempotencyKey('pay'),
        order_id: order.order_id,
        amount: numAmt,
        payment_method: paymentMethod,
        payment_date: paymentDate,
        transaction_reference: reference.trim(),
        notes: notes.trim(),
      });
      invalidateCacheKeys([
        CACHE_KEYS.CLIENTS,
        CACHE_KEYS.ORDERS,
        CACHE_KEYS.PAYMENTS,
        CACHE_KEYS.DASHBOARD_SUMMARY,
        CACHE_KEYS.DASHBOARD_MONTHLY,
        CACHE_KEYS.DASHBOARD_AREA,
      ]);
      toast.success(`Payment of ${formatCurrency(numAmt)} recorded!`);
      onSuccess?.(res.data);
      onClose?.();
    } catch (err) {
      toast.error(err.message || 'Unable to record payment');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div className="mb-4 grid grid-cols-3 gap-2 rounded-xl bg-sand-50 p-3 text-center dark:bg-[#231f1b]">
        <div>
          <div className="text-[11px] font-medium text-sand-700/75 dark:text-stone-400">Grand Total</div>
          <div className="text-sm font-bold">{formatCurrency(order.grand_total)}</div>
        </div>
        <div>
          <div className="text-[11px] font-medium text-sand-700/75 dark:text-stone-400">Paid</div>
          <div className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
            {formatCurrency(order.advance_paid)}
          </div>
        </div>
        <div>
          <div className="text-[11px] font-medium text-sand-700/75 dark:text-stone-400">Pending</div>
          <div className="text-sm font-bold text-rose-600 dark:text-rose-400">
            {formatCurrency(pending)}
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-semibold mb-1.5">Amount (₹) *</label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              max={pending + 0.01}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
              className="w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm font-semibold focus:border-brand-500 focus:outline-none dark:bg-[#141210]"
            />
            {pending > 0 && (
              <div className="mt-1.5 flex gap-2">
                <button
                  type="button"
                  onClick={() => setAmount(String(pending))}
                  className="rounded-lg bg-sand-100 px-2 py-0.5 text-[11px] font-semibold hover:bg-sand-200 dark:bg-[#2a2520]"
                >
                  Full ({formatCurrency(pending)})
                </button>
                <button
                  type="button"
                  onClick={() => setAmount(String(Math.round(pending / 2)))}
                  className="rounded-lg bg-sand-100 px-2 py-0.5 text-[11px] font-semibold hover:bg-sand-200 dark:bg-[#2a2520]"
                >
                  50%
                </button>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">Payment Method *</label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none dark:bg-[#141210]"
            >
              {PAYMENT_METHODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-semibold mb-1.5">Payment Date *</label>
            <input
              type="date"
              value={paymentDate}
              onChange={(e) => setPaymentDate(e.target.value)}
              required
              className="w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none dark:bg-[#141210]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">Transaction Ref (Optional)</label>
            <input
              type="text"
              placeholder="UPI Ref / Cheque / UTR"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              className="w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none dark:bg-[#141210]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1.5">Notes</label>
          <textarea
            rows={2}
            placeholder="Optional note about this payment…"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full rounded-xl border bg-white px-3.5 py-2 text-sm focus:border-brand-500 focus:outline-none dark:bg-[#141210]"
          />
        </div>

        <div className="flex justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-xl border px-4 py-2.5 text-sm font-semibold hover:bg-sand-100 dark:hover:bg-[#2a2520]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-brand-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-60 transition"
          >
            {submitting ? 'Saving…' : 'Save Payment'}
          </button>
        </div>
      </form>
    </>
  );
}

export function PaymentModal({ open, onClose, order, clientName, onSuccess }) {
  if (!order) return null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Record Payment"
      subtitle={`${order.order_number} • ${clientName || order.client_name || ''}`}
      size="md"
    >
      {open && (
        <PaymentModalForm
          key={`${order.order_id}-${order.pending_amount}`}
          order={order}
          onClose={onClose}
          onSuccess={onSuccess}
        />
      )}
    </Modal>
  );
}
