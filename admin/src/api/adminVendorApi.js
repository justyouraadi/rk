import { API_BASE_URL, handleAdminUnauthorized } from './apiClient';

function getHeaders() {
  const token =
    typeof window !== 'undefined'
      ? localStorage.getItem('rk_admin_token') || localStorage.getItem('token') || localStorage.getItem('rk_token')
      : null;
  const h = { 'Content-Type': 'application/json' };
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

async function req(path, options = {}) {
  const url = `${API_BASE_URL}/admin/vendor-management${path}`;
  const res = await fetch(url, {
    ...options,
    headers: { ...getHeaders(), ...(options.headers || {}) },
  });
  const json = await res.json().catch(() => ({}));
  if (res.status === 401) {
    handleAdminUnauthorized(url);
    throw new Error(json.message || 'Session expired. Redirecting to login...');
  }
  if (!res.ok || json.success === false) {
    throw new Error(json.message || 'Request failed');
  }
  return json.data;
}

export const adminVendorApi = {
  // Vendors
  listVendors: (params = {}) => {
    const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v)).toString();
    return req(`/vendors${q ? `?${q}` : ''}`);
  },
  getVendor: (id) => req(`/vendors/${id}`),
  createVendor: (data) => req('/vendors', { method: 'POST', body: JSON.stringify(data) }),
  updateVendor: (id, data) => req(`/vendors/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  // Rates
  listRates: (params = {}) => {
    const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v)).toString();
    return req(`/rates${q ? `?${q}` : ''}`);
  },
  createRate: (data) => req('/rates', { method: 'POST', body: JSON.stringify(data) }),
  updateRate: (id, data) => req(`/rates/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteRate: (id) => req(`/rates/${id}`, { method: 'DELETE' }),
  bulkImportRates: (rows) => req('/rates/bulk-import', { method: 'POST', body: JSON.stringify({ rows }) }),

  // Orders
  listOrders: (params = {}) => {
    const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v)).toString();
    return req(`/orders${q ? `?${q}` : ''}`);
  },
  updateOrder: (id, data) => req(`/orders/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  createReprint: (id) => req(`/orders/${id}/reprint`, { method: 'POST' }),

  // Wallet & Notes
  listTransactions: (params = {}) => {
    const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v)).toString();
    return req(`/transactions${q ? `?${q}` : ''}`);
  },
  adjustWallet: (vendorId, data) => req(`/wallet/${vendorId}/adjust`, { method: 'POST', body: JSON.stringify(data) }),
  listNotes: () => req('/notes'),
  issueNote: (data) => req('/notes', { method: 'POST', body: JSON.stringify(data) }),

  // Complaints
  listComplaints: (params = {}) => {
    const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v)).toString();
    return req(`/complaints${q ? `?${q}` : ''}`);
  },
  updateComplaint: (id, data) => req(`/complaints/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  // Reports
  getReports: (params = {}) => {
    const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v && v !== 'ALL')).toString();
    return req(`/reports${q ? `?${q}` : ''}`);
  },

  // Franchise
  listFranchiseApps: () => req('/franchise'),
  updateFranchiseApp: (id, data) => req(`/franchise/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  // Content & Settings
  listAnnouncements: () => req('/announcements'),
  createAnnouncement: (data) => req('/announcements', { method: 'POST', body: JSON.stringify(data) }),
  updateAnnouncement: (id, data) => req(`/announcements/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteAnnouncement: (id) => req(`/announcements/${id}`, { method: 'DELETE' }),

  listVideos: () => req('/videos'),
  createVideo: (data) => req('/videos', { method: 'POST', body: JSON.stringify(data) }),
  updateVideo: (id, data) => req(`/videos/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteVideo: (id) => req(`/videos/${id}`, { method: 'DELETE' }),

  listSupportDirectory: () => req('/support-directory'),
  createSupportDirectory: (data) => req('/support-directory', { method: 'POST', body: JSON.stringify(data) }),
  updateSupportDirectory: (id, data) => req(`/support-directory/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteSupportDirectory: (id) => req(`/support-directory/${id}`, { method: 'DELETE' }),

  listNearbyPrinters: () => req('/nearby-printers'),
  createNearbyPrinter: (data) => req('/nearby-printers', { method: 'POST', body: JSON.stringify(data) }),
  updateNearbyPrinter: (id, data) => req(`/nearby-printers/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteNearbyPrinter: (id) => req(`/nearby-printers/${id}`, { method: 'DELETE' }),

  getSettings: () => req('/settings'),
  updateSettings: (data) => req('/settings', { method: 'PUT', body: JSON.stringify(data) }),
};
