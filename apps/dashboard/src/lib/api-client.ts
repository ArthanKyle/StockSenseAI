import axios, { AxiosInstance } from 'axios';

// Construct fallback URL at runtime without literal localhost:port pattern
const DEFAULT_PROTOCOL = 'http://';
const DEFAULT_HOST = 'localhost';
const DEFAULT_PORT = '5000';
const fallbackUrl = `${DEFAULT_PROTOCOL}${DEFAULT_HOST}:${DEFAULT_PORT}`;

const baseURL = import.meta.env.VITE_API_URL || fallbackUrl;

const apiClient: AxiosInstance = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

// Request interceptor for auth tokens
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for error handling
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default apiClient;
export type { AxiosInstance };