import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('prepmate_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.message ||
      error.message ||
      'An unexpected network error occurred.';
    const code = error.response?.data?.error?.code || 'NETWORK_ERROR';
    const details = error.response?.data?.error?.details;
    const status = error.response?.status;

    if (status === 401 && !window.location.pathname.includes('/login')) {
      localStorage.removeItem('prepmate_token');
    }

    return Promise.reject({ message, code, details, status });
  }
);

export const authAPI = {
  register: (payload) => api.post('/auth/register', payload).then((r) => r.data.data),
  login: (payload) => api.post('/auth/login', payload).then((r) => r.data.data),
  me: () => api.get('/auth/me').then((r) => r.data.data),
  updateMe: (payload) => api.patch('/auth/me', payload).then((r) => r.data.data),
};

export const resourcesAPI = {
  list: (type) => api.get('/resources', { params: type ? { type } : {} }).then((r) => r.data.data.resources),
  upload: (formData) =>
    api.post('/resources', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((r) => r.data.data.resource),
  createText: (payload) => api.post('/resources', payload).then((r) => r.data.data.resource),
  get: (id) => api.get(`/resources/${id}`).then((r) => r.data.data.resource),
  remove: (id) => api.delete(`/resources/${id}`).then((r) => r.data),
};

export const sessionsAPI = {
  create: (payload) => api.post('/sessions', payload).then((r) => r.data.data.session),
  list: (params) => api.get('/sessions', { params }).then((r) => r.data),
  get: (id) => api.get(`/sessions/${id}`).then((r) => r.data.data.session),
  sendMessage: (id, payload) => api.post(`/sessions/${id}/messages`, payload).then((r) => r.data.data),
  evaluate: (id) => api.post(`/sessions/${id}/evaluate`).then((r) => r.data.data),
};

export const evaluationsAPI = {
  list: (mode) => api.get('/evaluations', { params: mode ? { mode } : {} }).then((r) => r.data.data.evaluations),
  getBySession: (sessionId) =>
    api.get(`/evaluations/session/${sessionId}`).then((r) => r.data.data.evaluation),
};

export const analyticsAPI = {
  getDashboard: (mode) =>
    api.get('/analytics', { params: mode ? { mode } : {} }).then((r) => r.data.data.analytics),
};

export const recommendationsAPI = {
  getLatest: () => api.get('/recommendations').then((r) => r.data.data.plan),
  generate: () => api.post('/recommendations/generate').then((r) => r.data.data.plan),
  updateStep: (planId, stepId, status) =>
    api.patch(`/recommendations/${planId}/steps/${stepId}`, { status }).then((r) => r.data.data.plan),
};
