import axios, { type AxiosInstance, type AxiosError } from 'axios';

// 从环境变量获取配置，同步操作需要更长超时
const API_TIMEOUT = parseInt(import.meta.env.VITE_API_TIMEOUT || '30000');
const SYNC_TIMEOUT = 120000; // 同步操作 2 分钟超时

const api: AxiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: API_TIMEOUT,
  headers: {
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  },
});

// 创建同步专用实例（更长超时）
export const syncApi: AxiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: SYNC_TIMEOUT,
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

syncApi.interceptors.request.use(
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
    // 直接返回响应数据，不做转换
    return response.data;
  },
  (error: AxiosError) => {
    const status = error.response?.status;

    if (status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }

    const errorMessage = (error.response?.data as any)?.message || error.message || '系统错误';
    console.error('API Error:', errorMessage);

    return Promise.reject({
      code: status,
      message: errorMessage,
    });
  }
);

syncApi.interceptors.response.use(
  (response) => response.data,
  (error: AxiosError) => {
    const errorMessage = (error.response?.data as any)?.message || error.message || '同步超时';
    console.error('Sync API Error:', errorMessage);
    return Promise.reject({ code: error.response?.status, message: errorMessage });
  }
);

export default api;
