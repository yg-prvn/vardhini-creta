import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';

dayjs.extend(relativeTime);

export function formatCurrency(value, decimals = 2) {
  const num = Number(value);
  if (Number.isNaN(num)) return '₹0';
  const showDecimals = decimals > 0 && Math.abs(num % 1) > 0.001;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: showDecimals ? decimals : 0,
    maximumFractionDigits: decimals,
  }).format(num);
}

export function formatNumber(value) {
  const num = Number(value);
  if (Number.isNaN(num)) return '0';
  return new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(num);
}

export function formatDate(value, fmt = 'DD MMM YYYY') {
  if (!value) return '—';
  const d = dayjs(value);
  return d.isValid() ? d.format(fmt) : String(value);
}

export function formatDateTime(value) {
  if (!value) return '—';
  const d = dayjs(value);
  return d.isValid() ? d.format('DD MMM YYYY, hh:mm A') : String(value);
}

export function formatRelativeTime(value) {
  if (!value) return 'Never';
  const d = dayjs(value);
  return d.isValid() ? d.fromNow() : '—';
}

export function getInitials(name, fallback = 'VC') {
  if (!name) return fallback;
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return fallback;
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function cleanPhoneDigits(phone) {
  return String(phone || '').replace(/\D/g, '');
}

export function buildTelUrl(phone) {
  const digits = cleanPhoneDigits(phone);
  return digits ? `tel:${digits}` : '#';
}

export function buildWhatsAppUrl(phone, message = '') {
  let digits = cleanPhoneDigits(phone);
  if (!digits) return '#';
  if (digits.length === 10) digits = `91${digits}`;
  const text = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${digits}${text}`;
}

export function buildClientBalanceWhatsAppMessage(client) {
  const owner = client?.owner_name || client?.shop_name || 'Sir/Madam';
  const pending = Number(client?.pending_amount || 0);
  if (pending > 0) {
    return `Hello ${owner}, your pending balance with Vardhini Creta is ${formatCurrency(pending)}. Please contact us for payment details. Thank you!`;
  }
  return `Hello ${owner}, greetings from Vardhini Creta! Let us know if you need any stock restocked for ${client?.shop_name || 'your shop'}.`;
}

export function buildOrderReceiptWhatsAppMessage(order, client, items = []) {
  const shopName = client?.shop_name || order?.client_name || '';
  const lines = [
    `*Vardhini Creta – Order Receipt*`,
    `Order No: ${order?.order_number || ''}`,
    `Shop: ${shopName}`,
    `Date: ${formatDate(order?.order_date)}`,
    ``,
    ...items.slice(0, 12).map((it) => `• ${it.product_name || 'Item'} ×${it.quantity} = ${formatCurrency(it.total_price)}`),
    ``,
    `Grand Total: ${formatCurrency(order?.grand_total)}`,
    `Paid: ${formatCurrency(order?.advance_paid)}`,
    `Pending Balance: ${formatCurrency(order?.pending_amount)}`,
    order?.delivery_date ? `Expected Delivery: ${formatDate(order.delivery_date)}` : '',
    `Thank you for your business!`,
  ].filter(Boolean);
  return lines.join('\n');
}

export function exportToCsv(filename, headers, rows) {
  const escapeCell = (val) => {
    const s = val === null || val === undefined ? '' : String(val);
    if (s.includes('"') || s.includes(',') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const csvLines = [
    headers.map((h) => escapeCell(h.label)).join(','),
    ...rows.map((row) => headers.map((h) => escapeCell(typeof h.accessor === 'function' ? h.accessor(row) : row[h.accessor])).join(',')),
  ];
  const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename.endsWith('.csv') ? filename : `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function generateIdempotencyKey(prefix = 'req') {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now()}-${rand}`;
}

export function getDateRangePreset(preset) {
  const now = dayjs();
  switch (preset) {
    case 'today':
      return { start_date: now.format('YYYY-MM-DD'), end_date: now.format('YYYY-MM-DD') };
    case 'week':
      return { start_date: now.startOf('week').format('YYYY-MM-DD'), end_date: now.endOf('week').format('YYYY-MM-DD') };
    case 'month':
      return { start_date: now.startOf('month').format('YYYY-MM-DD'), end_date: now.endOf('month').format('YYYY-MM-DD') };
    case 'year':
      return { start_date: now.startOf('year').format('YYYY-MM-DD'), end_date: now.endOf('year').format('YYYY-MM-DD') };
    case 'all':
    default:
      return { start_date: '', end_date: '' };
  }
}

/**
 * Browser-side image compression before Base64 upload to Apps Script / Google Drive.
 * Resizes max dimension to 1024px and iteratively lowers JPEG quality until <= maxBytes.
 */
export async function compressImageToBase64(file, options = {}) {
  const { maxDimension = 1024, maxBytes = 900 * 1024, initialQuality = 0.82 } = options;
  const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  if (!allowed.includes(file.type)) {
    throw new Error('Unsupported image format. Please choose JPG, PNG, or WebP.');
  }

  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Failed to load image for compression.'));
    image.src = dataUrl;
  });

  let { width, height } = img;
  if (width > maxDimension || height > maxDimension) {
    if (width >= height) {
      height = Math.round((height * maxDimension) / width);
      width = maxDimension;
    } else {
      width = Math.round((width * maxDimension) / height);
      height = maxDimension;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0, width, height);

  let quality = initialQuality;
  const mimeType = file.type === 'image/png' && file.size < 350 * 1024 ? 'image/png' : 'image/jpeg';
  let resultUrl = canvas.toDataURL(mimeType, quality);

  while (estimateBase64Bytes(resultUrl) > maxBytes && quality > 0.35 && mimeType === 'image/jpeg') {
    quality -= 0.12;
    resultUrl = canvas.toDataURL(mimeType, quality);
  }

  if (estimateBase64Bytes(resultUrl) > 1.8 * 1024 * 1024) {
    throw new Error('Image is still too large after compression. Please select a smaller photo.');
  }

  const baseName = (file.name || 'upload').replace(/\.[^/.]+$/, '');
  const ext = mimeType === 'image/png' ? 'png' : 'jpg';
  return {
    base64_data: resultUrl,
    mime_type: mimeType,
    file_name: `${baseName}.${ext}`,
    size_bytes: estimateBase64Bytes(resultUrl),
  };
}

function estimateBase64Bytes(dataUrl) {
  const idx = dataUrl.indexOf(',');
  const b64 = idx !== -1 ? dataUrl.slice(idx + 1) : dataUrl;
  return Math.round((b64.length * 3) / 4);
}
