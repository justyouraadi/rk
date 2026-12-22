const DEFAULT_REMOTE_API = 'https://rkprinter.in/api/v1';

export const API_BASE_URL =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
    ? 'http://localhost:3000/api/v1'
    : import.meta.env.VITE_API_BASE_URL || DEFAULT_REMOTE_API;

export function getVendorToken() {
  return typeof window !== 'undefined' ? localStorage.getItem('rk_vendor_token') : null;
}

async function req(path, options = {}) {
  const token = getVendorToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };
  const res = await fetch(`${API_BASE_URL}/vendor${path}`, { ...options, headers });
  const json = await res.json().catch(() => ({}));
  if (res.status === 401 && !path.startsWith('/auth/')) {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('rk_vendor_token');
      localStorage.removeItem('rk_vendor_actor');
      if (!window.location.pathname.startsWith('/login')) {
        window.location.replace('/login');
      }
    }
    throw new Error(json.message || 'Session expired. Redirecting to login...');
  }
  if (!res.ok || json.success === false) {
    throw new Error(json.message || 'Request failed');
  }
  return json.data;
}

export async function uploadFile(file) {
  const token = getVendorToken();
  const fd = new FormData();
  fd.append('file', file);
  const res = await fetch(`${API_BASE_URL}/uploads`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: fd,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.message || 'File upload failed');
  }
  return json.data?.url || json.data?.secure_url || json.data;
}

export const vendorApi = {
  // Auth
  register: (data) => req('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
  login: (email, password) => req('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  forgotPassword: (email) => req('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }),
  resetPassword: (data) => req('/auth/reset-password', { method: 'POST', body: JSON.stringify(data) }),
  changePassword: (data) => req('/auth/change-password', { method: 'POST', body: JSON.stringify(data) }),

  // Profile
  getProfile: () => req('/profile'),
  updateProfile: (data) => req('/profile', { method: 'PUT', body: JSON.stringify(data) }),

  // Staff
  listStaff: () => req('/staff'),
  createStaff: (data) => req('/staff', { method: 'POST', body: JSON.stringify(data) }),
  updateStaff: (id, data) => req(`/staff/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteStaff: (id) => req(`/staff/${id}`, { method: 'DELETE' }),

  // Dashboard
  getDashboard: () => req('/dashboard'),

  // Rates
  listRates: (params = {}) => {
    const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v)).toString();
    return req(`/rates${q ? `?${q}` : ''}`);
  },
  calculatePrice: (data) => req('/rates/calculate', { method: 'POST', body: JSON.stringify(data) }),

  // Orders
  listOrders: (params = {}) => {
    const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v)).toString();
    return req(`/orders${q ? `?${q}` : ''}`);
  },
  createOrder: (data) => req('/orders', { method: 'POST', body: JSON.stringify(data) }),
  getOrder: (id) => req(`/orders/${id}`),

  // Wallet
  listTransactions: () => req('/wallet/transactions'),
  createWalletOrder: (amount) => req('/wallet/razorpay/order', { method: 'POST', body: JSON.stringify({ amount }) }),
  verifyWalletPayment: (data) => req('/wallet/razorpay/verify', { method: 'POST', body: JSON.stringify(data) }),
  markWalletPaymentFailed: (data) => req('/wallet/razorpay/failed', { method: 'POST', body: JSON.stringify(data) }),

  // Reports
  getReports: () => req('/reports'),

  // Complaints & Support
  listComplaints: () => req('/complaints'),
  createComplaint: (data) => req('/complaints', { method: 'POST', body: JSON.stringify(data) }),
  submitComplaintFeedback: (id, data) => req(`/complaints/${id}/feedback`, { method: 'POST', body: JSON.stringify(data) }),
  getSupportResources: () => req('/support/resources'),

  // Franchise
  listFranchiseApps: () => req('/franchise/applications'),
  applyFranchise: (data) => req('/franchise/apply', { method: 'POST', body: JSON.stringify(data) }),

  // Shop Software
  listShopCategories: () => req('/shop/categories'),
  createShopCategory: (data) => req('/shop/categories', { method: 'POST', body: JSON.stringify(data) }),
  deleteShopCategory: (id) => req(`/shop/categories/${id}`, { method: 'DELETE' }),

  listShopProducts: () => req('/shop/products'),
  createShopProduct: (data) => req('/shop/products', { method: 'POST', body: JSON.stringify(data) }),
  deleteShopProduct: (id) => req(`/shop/products/${id}`, { method: 'DELETE' }),

  listShopOrders: () => req('/shop/orders'),
  createShopOrder: (data) => req('/shop/orders', { method: 'POST', body: JSON.stringify(data) }),
  updateShopOrderStatus: (id, status) => req(`/shop/orders/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) }),

  renewLicence: (months = 12) => req('/shop/renew-licence', { method: 'POST', body: JSON.stringify({ months }) }),
  buySmsCredits: (credits = 500) => req('/shop/buy-sms', { method: 'POST', body: JSON.stringify({ credits }) }),
};
