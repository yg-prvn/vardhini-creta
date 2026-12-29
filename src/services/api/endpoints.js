import { apiRequest } from './apiClient';

export const systemApi = {
  healthCheck: () => apiRequest('system.healthCheck', {}, { skipAuth: true, silent: true, retries: 0 }),
};

export const authApi = {
  login: (identifier, password) =>
    apiRequest('auth.login', { identifier, password }, { skipAuth: true, retries: 0 }),
  logout: () => apiRequest('auth.logout', {}, { silent: true, retries: 0 }),
  validateSession: () => apiRequest('auth.validateSession', {}, { silent: true, retries: 0 }),
};

export const clientApi = {
  getAll: (filters = {}, options) => apiRequest('client.getAll', filters, options),
  getById: (client_id, include_summary = true, options) =>
    apiRequest('client.getById', { client_id, include_summary }, options),
  search: (query, limit = 15, options) =>
    apiRequest('client.search', { query, limit }, { silent: true, ...options }),
  create: (data) => apiRequest('client.create', data, { retries: 0 }),
  update: (data) => apiRequest('client.update', data, { retries: 0 }),
  delete: (client_id) => apiRequest('client.delete', { client_id }, { retries: 0 }),
};

export const productApi = {
  getAll: (filters = {}, options) => apiRequest('product.getAll', filters, options),
  getById: (product_id, options) => apiRequest('product.getById', { product_id }, options),
  search: (query, limit = 15, options) =>
    apiRequest('product.search', { query, limit }, { silent: true, ...options }),
  create: (data) => apiRequest('product.create', data, { retries: 0 }),
  update: (data) => apiRequest('product.update', data, { retries: 0 }),
  delete: (product_id) => apiRequest('product.delete', { product_id }, { retries: 0 }),
};

export const orderApi = {
  getAll: (filters = {}, options) => apiRequest('order.getAll', filters, options),
  getById: (order_id, options) => apiRequest('order.getById', { order_id }, options),
  getByClient: (client_id, options) => apiRequest('order.getByClient', { client_id }, options),
  getByProduct: (product_id, options) => apiRequest('order.getByProduct', { product_id }, options),
  create: (data) => apiRequest('order.create', data, { retries: 0, timeoutMs: 45000 }),
  update: (data) => apiRequest('order.update', data, { retries: 0 }),
  delete: (order_id) => apiRequest('order.delete', { order_id }, { retries: 0 }),
};

export const orderItemApi = {
  getAll: (filters = {}) => apiRequest('orderItem.getAll', filters),
  getByOrder: (order_id) => apiRequest('orderItem.getByOrder', { order_id }),
  create: (data) => apiRequest('orderItem.create', data, { retries: 0 }),
  update: (data) => apiRequest('orderItem.update', data, { retries: 0 }),
  delete: (order_item_id) => apiRequest('orderItem.delete', { order_item_id }, { retries: 0 }),
};

export const paymentApi = {
  getAll: (filters = {}, options) => apiRequest('payment.getAll', filters, options),
  getByClient: (client_id, options) => apiRequest('payment.getByClient', { client_id }, options),
  getByOrder: (order_id, options) => apiRequest('payment.getByOrder', { order_id }, options),
  create: (data) => apiRequest('payment.create', data, { retries: 0 }),
  delete: (payment_id) => apiRequest('payment.delete', { payment_id }, { retries: 0 }),
};

export const userApi = {
  getAll: (options) => apiRequest('user.getAll', {}, options),
  getById: (user_id, options) => apiRequest('user.getById', { user_id }, options),
  create: (data) => apiRequest('user.create', data, { retries: 0 }),
  update: (data) => apiRequest('user.update', data, { retries: 0 }),
  resetPassword: (user_id, new_password) =>
    apiRequest('user.resetPassword', { user_id, new_password }, { retries: 0 }),
  delete: (user_id) => apiRequest('user.delete', { user_id }, { retries: 0 }),
};

export const dashboardApi = {
  getSummary: (dateRange = {}, options) => apiRequest('dashboard.getSummary', dateRange, options),
  getMonthlyAnalytics: (dateRange = {}, options) =>
    apiRequest('dashboard.getMonthlyAnalytics', dateRange, options),
  getAreaAnalytics: (dateRange = {}, options) =>
    apiRequest('dashboard.getAreaAnalytics', dateRange, options),
};

export const imageApi = {
  upload: ({ category, file_name, mime_type, base64_data }) =>
    apiRequest('image.upload', { category, file_name, mime_type, base64_data }, { retries: 0, timeoutMs: 45000 }),
  delete: (fileIdOrUrl) =>
    apiRequest('image.delete', { url: fileIdOrUrl }, { retries: 0 }),
};
