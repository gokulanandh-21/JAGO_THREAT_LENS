import axios from 'axios';

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

API.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

API.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export const getLogs = (params) => API.get('/logs', { params });
export const getStats = () => API.get('/logs/stats');
export const getAlerts = (params) => API.get('/alerts', { params });
export const acknowledgeAlert = (id) => API.post(`/alerts/${id}/acknowledge`);
export const getLatestAnalysis = () => API.get('/analysis/latest');
export const triggerAnalysis = () => API.post('/analysis/trigger');
export const lookupCVE = (cveId) => API.get(`/analysis/cve/${cveId}`);
export const scanLogs = (data) => API.post('/analysis/scan', data);

export const login = (username, password) =>
  API.post('/auth/login', new URLSearchParams({ username, password }), {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  });
export const register = (username, email, password) =>
  API.post('/auth/register', { username, email, password });
export const getMe = () => API.get('/auth/me');
export const verifyToken = (token) =>
  API.post('/auth/verify', null, { params: { token } });

export default API;
