import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

// Request interceptor — attach JWT token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor — handle 401
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// Auth
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getProfile: () => api.get('/auth/profile'),
  updateProfile: (data) => api.put('/auth/profile', data),
  changePassword: (data) => api.put('/auth/password', data),
  updatePreferences: (data) => api.put('/auth/preferences', data),
  uploadAvatar: (formData) => api.post('/auth/avatar', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 30000,
  }),
};

// Articles
export const articlesAPI = {
  getAll: (params) => api.get('/articles', { params }),
  getById: (id) => api.get(`/articles/${id}`),
  getLatest: (limit = 10) => api.get('/articles/latest', { params: { limit } }),
  getCategories: () => api.get('/articles/categories'),
  getSources: () => api.get('/articles/sources'),
};

// Search
export const searchAPI = {
  search: (params) => api.get('/search', { params }),
};

// AI — increased timeout for processing (batch AI calls can take 30-60s)
export const aiAPI = {
  getSummaries: (limit = 10) => api.get('/ai/summary', { params: { limit } }),
  getSentiments: (limit = 20) => api.get('/ai/sentiment', { params: { limit } }),
  getInsights: (limit = 10) => api.get('/ai/insights', { params: { limit } }),
  getStats: () => api.get('/ai/stats'),
  triggerProcessing: () => api.post('/ai/process', {}, { timeout: 120000 }),
};

// Analytics — accepts params like { range: '30d' | '70d' | '90d' }
export const analyticsAPI = {
  get: (params) => api.get('/analytics', { params }),
};

// Saved Articles
export const savedAPI = {
  getAll: (params) => api.get('/saved', { params }),
  save: (data) => api.post('/saved', data),
  unsave: (articleId) => api.delete(`/saved/${articleId}`),
  check: (articleId) => api.get(`/saved/check/${articleId}`),
  getCollections: () => api.get('/saved/collections'),
};

// Alerts
export const alertsAPI = {
  getAll: () => api.get('/alerts'),
  getStats: () => api.get('/alerts/stats'),
  create: (data) => api.post('/alerts', data),
  update: (id, data) => api.put(`/alerts/${id}`, data),
  delete: (id) => api.delete(`/alerts/${id}`),
};

// Admin
export const adminAPI = {
  getOverview: () => api.get('/admin/overview'),
  getUsers: (params) => api.get('/admin/users', { params }),
  updateUser: (id, data) => api.put(`/admin/users/${id}`, data),
  deleteUser: (id) => api.delete(`/admin/users/${id}`),
  getContent: (params) => api.get('/admin/content', { params }),
  deleteContent: (id) => api.delete(`/admin/content/${id}`),
};

// Subscriptions — multi-gateway support
export const subscriptionsAPI = {
  getPlans: () => api.get('/subscriptions/plans'),
  upgrade: (data) => api.post('/subscriptions/upgrade', data),
  verifyRazorpay: (data) => api.post('/subscriptions/verify-razorpay', data),
  verifyPaypal: (data) => api.post('/subscriptions/verify-paypal', data),
  cancel: () => api.post('/subscriptions/cancel'),
  getHistory: () => api.get('/subscriptions/history'),
  verifySession: (sessionId) => api.get(`/subscriptions/session/${sessionId}`),
};

// Notifications
export const notificationsAPI = {
  getAll: (params) => api.get('/notifications', { params }),
  getUnreadCount: () => api.get('/notifications/unread-count'),
  markRead: (id) => api.put(`/notifications/${id}/read`),
  markAllRead: () => api.put('/notifications/read-all'),
  delete: (id) => api.delete(`/notifications/${id}`),
};

export default api;
