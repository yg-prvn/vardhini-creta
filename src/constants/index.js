export const APP_NAME = import.meta.env.VITE_APP_NAME || 'Vardhini Creta';
export const APP_TAGLINE = 'Handcrafted Toys, Clay & Retail Distribution CRM';

export const ROLES = {
  ADMIN: 'Admin',
  MANAGER: 'Manager',
  STAFF: 'Staff',
};

export const ORDER_STATUSES = ['Pending', 'Confirmed', 'Delivered', 'Cancelled'];
export const PAYMENT_STATUSES = ['Paid', 'Partial', 'Pending'];
export const PAYMENT_METHODS = ['Cash', 'UPI', 'Bank Transfer', 'Other'];

export const PRODUCT_CATEGORIES = [
  "Kids' Toys",
  'Dolls',
  'Clay Products',
  'Handmade Decor',
  'Gift Items',
  'Small Retail Goods',
  'Other',
];

export const PRODUCT_UNITS = ['Piece', 'Packet', 'Box', 'Dozen', 'Set', 'Kg', 'Pair'];

export const CACHE_KEYS = {
  CLIENTS: 'vc_cache_clients',
  PRODUCTS: 'vc_cache_products',
  ORDERS: 'vc_cache_orders',
  PAYMENTS: 'vc_cache_payments',
  DASHBOARD_SUMMARY: 'vc_cache_dashboard_summary',
  DASHBOARD_MONTHLY: 'vc_cache_dashboard_monthly',
  DASHBOARD_AREA: 'vc_cache_dashboard_area',
  RECENT_SEARCHES: 'vc_recent_searches',
  THEME: 'vc_theme_mode',
  SESSION_TOKEN: 'vc_session_token',
  SESSION_USER: 'vc_session_user',
  REMEMBER_ME: 'vc_remember_me',
};

export const CACHE_TTL_MS = {
  SHORT: 2 * 60 * 1000,   // 2 min
  MEDIUM: 5 * 60 * 1000,  // 5 min
  LONG: 15 * 60 * 1000,   // 15 min
};

export const MAX_RECENT_SEARCHES = 10;
export const DEFAULT_PAGE_SIZE = 20;
export const MAX_IMAGE_UPLOAD_BYTES = 1.8 * 1024 * 1024; // stay safely under 2 MB backend limit
