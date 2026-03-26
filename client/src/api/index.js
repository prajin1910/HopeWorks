import axios from 'axios';

const API = axios.create({
  baseURL: 'http://localhost:5000/api',
});

// Attach JWT token to every request
API.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auth API
export const signup = (data) => API.post('/auth/signup', data);
export const verifyOtp = (data) => API.post('/auth/verify-otp', data);
export const login = (data) => API.post('/auth/login', data);
export const adminLogin = (data) => API.post('/auth/admin-login', data);
export const resendOtp = (data) => API.post('/auth/resend-otp', data);

// Resume API
export const uploadResume = (formData) =>
  API.post('/resume/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
export const submitResume = () => API.put('/resume/submit');
export const getMyResume = () => API.get('/resume/mine');
export const getAllResumes = () => API.get('/resume/all');
export const getResumeFile = (id) =>
  API.get(`/resume/file/${id}`, { responseType: 'blob' });

// AI API
export const rankResumes = (criteria) =>
  API.post('/ai/rank', { criteria });

export default API;
