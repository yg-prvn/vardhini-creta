import { MessageCircle, Printer, CheckCircle2 } from 'lucide-react';
import { BrandLogo, StatusBadge } from '../common/UIComponents';
import {
  buildOrderReceiptWhatsAppMessage,
  buildWhatsAppUrl,
  formatCurrency,
  formatDate,
} from '../../utils/format';

export function OrderReceipt({ order, client, items = [], payments = [], onNewOrder }) {
  if (!order) return null;

  const waMessage = buildOrderReceiptWhatsAppMessage(order, client, items);
  const waUrl = buildWhatsAppUrl(client?.mobile_number || order.client_mobile, waMessage);

  return (
    <div className="space-y-4">
      <div className="print-area mx-auto max-w-2xl rounded-2xl border bg-white p-6 sm:p-8 shadow-sm dark:bg-[#1d1a17]">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b pb-5">
          <div>
            <BrandLogo size="md" showSubtitle />
            <p className="mt-2 text-xs text-sand-700/75 dark:text-stone-400">
              Official Order Receipt / Statement
            </p>
          </div>
          <div className="text-left sm:text-right">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {order.order_number}
            </div>
            <div className="mt-2 text-xs text-sand-700 dark:text-stone-400">
              Order Date: <strong>{formatDate(order.order_date)}</strong>
            </div>
            {order.delivery_date && (
              <div className="text-xs text-sand-700 dark:text-stone-400">
                Expected Delivery: <strong>{formatDate(order.delivery_date)}</strong>
              </div>
            )}
          </div>
        </div>

        {/* Client Details */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-4 border-b text-sm">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-sand-700/60 dark:text-stone-400 mb-1">
              Billed To
            </div>
            <div className="font-bold text-sand-900 dark:text-white">
              {client?.shop_name || order.client_name}
            </div>
            {(client?.owner_name || order.owner_name) && (
              <div className="text-xs text-sand-700 dark:text-stone-300">
                Attn: {client?.owner_name || order.owner_name}
              </div>
            )}
            {(client?.mobile_number || order.client_mobile) && (
              <div className="text-xs text-sand-700 dark:text-stone-300">
                Mobile: {client?.mobile_number || order.client_mobile}
              </div>
            )}
          </div>
          <div className="sm:text-right">
            <div className="text-[11px] font-bold uppercase tracking-wider text-sand-700/60 dark:text-stone-400 mb-1">
              Delivery & Status
            </div>
            <div className="text-xs text-sand-700 dark:text-stone-300">
              {order.delivery_address || client?.address || 'Standard pickup / delivery'}
            </div>
            <div className="mt-2 flex sm:justify-end gap-1.5">
              <StatusBadge status={order.order_status} />
              <StatusBadge status={order.payment_status} />
            </div>
          </div>
        </div>

        {/* Line Items */}
        <div className="overflow-x-auto py-4 border-b">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs font-bold text-sand-700/75 dark:text-stone-400">
                <th className="pb-2">Product</th>
                <th className="pb-2 text-right">Qty</th>
                <th className="pb-2 text-right">Rate</th>
                <th className="pb-2 text-right">Disc</th>
                <th className="pb-2 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand-100 dark:divide-[#2a2520]">
              {items.map((it, idx) => (
                <tr key={it.order_item_id || idx}>
                  <td className="py-2.5 pr-2">
                    <div className="font-semibold text-sand-900 dark:text-white">
                      {it.product_name || `Product #${it.product_id}`}
                    </div>
                    {it.product_code && (
                      <div className="text-[11px] text-sand-700/65 dark:text-stone-400">
                        SKU: {it.product_code}
                      </div>
                    )}
                  </td>
                  <td className="py-2.5 text-right">{it.quantity}</td>
                  <td className="py-2.5 text-right">{formatCurrency(it.unit_price)}</td>
                  <td className="py-2.5 text-right text-amber-700 dark:text-amber-400">
                    {Number(it.discount || 0) > 0 ? `-${formatCurrency(it.discount)}` : '—'}
                  </td>
                  <td className="py-2.5 text-right font-semibold">{formatCurrency(it.total_price)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totals */}
        <div className="flex justify-end py-4">
          <div className="w-full max-w-xs space-y-1.5 text-sm">
            <div className="flex justify-between">
              <span className="text-sand-700 dark:text-stone-400">Subtotal</span>
              <span className="font-semibold">{formatCurrency(order.subtotal)}</span>
            </div>
            {Number(order.discount_amount || 0) > 0 && (
              <div className="flex justify-between text-amber-700 dark:text-amber-400">
                <span>Order Discount</span>
                <span>-{formatCurrency(order.discount_amount)}</span>
              </div>
            )}
            {Number(order.tax_amount || 0) > 0 && (
              <div className="flex justify-between">
                <span className="text-sand-700 dark:text-stone-400">GST / Tax</span>
                <span>+{formatCurrency(order.tax_amount)}</span>
              </div>
            )}
            <div className="flex justify-between border-t pt-2 text-base font-extrabold">
              <span>Grand Total</span>
              <span>{formatCurrency(order.grand_total)}</span>
            </div>
            <div className="flex justify-between text-emerald-700 dark:text-emerald-400 font-semibold">
              <span>Paid</span>
              <span>{formatCurrency(order.advance_paid)}</span>
            </div>
            <div className="flex justify-between text-rose-600 dark:text-rose-400 font-bold">
              <span>Pending Balance</span>
              <span>{formatCurrency(order.pending_amount)}</span>
            </div>
          </div>
        </div>

        {/* Payment breakdown */}
        {payments.length > 0 && (
          <div className="border-t pt-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-sand-700/60 dark:text-stone-400 mb-2">
              Payment History
            </div>
            <div className="space-y-1 text-xs">
              {payments.map((p) => (
                <div key={p.payment_id} className="flex justify-between">
                  <span className="text-sand-700 dark:text-stone-300">
                    {formatDate(p.payment_date)} • {p.payment_method}
                    {p.transaction_reference ? ` (${p.transaction_reference})` : ''}
                  </span>
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                    {formatCurrency(p.amount)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {order.notes && (
          <div className="mt-4 rounded-xl bg-sand-50 p-3 text-xs text-sand-700 dark:bg-[#231f1b] dark:text-stone-300">
            <strong>Notes:</strong> {order.notes}
          </div>
        )}

        <div className="mt-6 text-center text-[11px] text-sand-700/65 dark:text-stone-500">
          Thank you for partnering with Vardhini Creta!
        </div>
      </div>

      {/* Action Buttons */}
      <div className="no-print flex flex-wrap items-center justify-center gap-2.5">
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-xl bg-sand-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sand-700 dark:bg-stone-100 dark:text-stone-900"
        >
          <Printer className="h-4 w-4" />
          Print / Save PDF
        </button>
        {(client?.mobile_number || order.client_mobile) && (
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <MessageCircle className="h-4 w-4" />
            Share on WhatsApp
          </a>
        )}
        {onNewOrder && (
          <button
            type="button"
            onClick={onNewOrder}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-600"
          >
            Create Another Order
          </button>
        )}
      </div>
    </div>
  );
}
