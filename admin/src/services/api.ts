import axios, { type AxiosInstance, type AxiosError } from 'axios';
import type { ApiResponse, ApiError } from '@/types/api';
import router from '@/router';

const api: AxiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  },
});

// 请求拦截器
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error: AxiosError) => {
    return Promise.reject(error);
  }
);

// 响应拦截器
api.interceptors.response.use(
  (response) => {
    return response.data as unknown as ApiResponse<unknown>;
  },
  (error: AxiosError<ApiError>) => {
    const status = error.response?.status;
    const data = error.response?.data;

    if (status === 401) {
      localStorage.removeItem('token');
      router.push('/login');
    }

    const errorMessage = data?.message || error.message || '系统错误';
    console.error('API Error:', errorMessage);

    return Promise.reject({
      code: status,
      message: errorMessage,
      errors: data?.errors,
    });
  }
);

export default api;
