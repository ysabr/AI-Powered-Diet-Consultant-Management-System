import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
});

// Attach token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ── Auth ──
export const register = (data) => api.post('/auth/register', data);
export const login = (data) => api.post('/auth/login', data);

// ── Users ──
export const getMe = () => api.get('/users/me');
export const listUsers = () => api.get('/users/');
export const getUser = (id) => api.get(`/users/${id}`);

// ── Profiles ──
export const createProfile = (data) => api.post('/profiles/', data);
export const getMyProfile = () => api.get('/profiles/me');
export const updateProfile = (data) => api.put('/profiles/me', data);
export const getUserProfile = (userId) => api.get(`/profiles/${userId}`);

// ── Diet Plans ──
export const generatePlan = () => api.post('/diet-plans/generate');
export const listMyPlans = () => api.get('/diet-plans/');
export const getPlan = (id) => api.get(`/diet-plans/${id}`);
export const listUserPlans = (userId) => api.get(`/diet-plans/user/${userId}`);
export const updatePlanStatus = (id, status) => api.patch(`/diet-plans/${id}/status?new_status=${status}`);

// ── Feedback ──
export const createFeedback = (data) => api.post('/feedback/', data);
export const getFeedbackForPlan = (planId) => api.get(`/feedback/plan/${planId}`);

// ── Progress ──
export const createProgressLog = (data) => api.post('/progress/', data);
export const listMyLogs = () => api.get('/progress/');
export const getMyAnalytics = () => api.get('/progress/analytics');
export const listUserLogs = (userId) => api.get(`/progress/user/${userId}`);
export const getUserAnalytics = (userId) => api.get(`/progress/user/${userId}/analytics`);

export default api;
