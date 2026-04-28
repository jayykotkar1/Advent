import axios from 'axios';

const rawApiUrl = import.meta.env.VITE_API_URL || '/api';
const API_URL = rawApiUrl.endsWith('/') ? rawApiUrl.slice(0, -1) : rawApiUrl;
const ML_API_URL = (import.meta.env.VITE_ML_API_URL || 'http://localhost:5002').replace(/\/$/, '');


// Create axios instance
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/profile', data),
  changePassword: (data) => api.put('/auth/password', data),
};

// Transformer API
export const transformerAPI = {
  calculate: (data) => api.post('/transformer/calculate', data),
  parseImage: (formData) => api.post('/parse-image', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  }),
  classifyPdf: (file) => {
    const formData = new FormData();
    formData.append('pdf', file);
    return axios.post(`${ML_API_URL}/classify-pdf`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },
  segmentPdf: (file) => {
    const formData = new FormData();
    formData.append('pdf', file);
    return axios.post(`${ML_API_URL}/segment-pdf`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },
  generate3DModel: (file) => {
    const formData = new FormData();
    formData.append('image', file);
    return axios.post(`${ML_API_URL}/generate-3d`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },
  getById: (id) => api.get(`/transformer/${id}`),
  getHistory: (page = 1, limit = 10, type = null) => {
    const params = new URLSearchParams({ page, limit });
    if (type) params.append('type', type);
    return api.get(`/transformer/history?${params.toString()}`);
  },
  delete: (id) => api.delete(`/transformer/${id}`),
  getDesignSheet: (id) => api.get(`/transformer/${id}/design-sheet`),
};

// Quotation API
export const quotationAPI = {
  calculateMaterials: (data) => api.post('/quotations/calculate-materials', data),
  saveQuotation: (data) => api.post('/quotations/save', data),
  getQuotations: (page = 1, limit = 10, status = null) => {
    const params = new URLSearchParams({ page, limit });
    if (status) params.append('status', status);
    return api.get(`/quotations?${params.toString()}`);
  },
  getQuotation: (id) => api.get(`/quotations/${id}`),
  updateStatus: (id, status) => api.put(`/quotations/${id}/status`, { status }),
  deleteQuotation: (id) => api.delete(`/quotations/${id}`),
  getStats: () => api.get('/quotations/stats'),
  getCategories: () => api.get('/quotations/materials/categories'),
};

// Admin API
export const adminAPI = {
  getStats: () => api.get('/admin/stats'),
  getUsers: (page = 1, limit = 10, search = '') => {
    const params = new URLSearchParams({ page, limit, search });
    return api.get(`/admin/users?${params.toString()}`);
  },
  updateUserRole: (id, role) => api.put(`/admin/users/${id}/role`, { role }),
  deleteUser: (id) => api.delete(`/admin/users/${id}`),
  getAllTransformers: (page = 1, limit = 10, type = null) => {
    const params = new URLSearchParams({ page, limit });
    if (type) params.append('type', type);
    return api.get(`/admin/transformers?${params.toString()}`);
  },
  getFormulas: (type = null) => {
    const params = type ? `?type=${type}` : '';
    return api.get(`/admin/formulas${params}`);
  },
  updateFormula: (id, data) => api.put(`/admin/formulas/${id}`, data),
};

// BUG FIX: false positive rejection
export const detectTransformerFromImage = async (file) => {
  const formData = new FormData();
  formData.append('image', file);

  try {
    const res = await axios.post('/detect', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  } catch (err) {
    const payload = err?.response?.data || {};
    throw {
      status: err?.response?.status,
      success: false,
      detected_type: null,
      error:
        payload.error ||
        'Could not detect a transformer in this image. Please upload a clearer photo of a Power Transformer, CT, or PT.',
    };
  }
};

export default api;

