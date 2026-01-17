import axios from 'axios'
import type { ApiResponse, DashboardStats, Art, Image, AffiliateLink, RevenueRecord, ArtistProfile } from '@/types'

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api'

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json'
  }
})

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('auth_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('auth_token')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

// Dashboard API
export const dashboardApi = {
  getStats: () => api.get<ApiResponse<DashboardStats>>('/dashboard/stats'),
}

// Arts API
export const artsApi = {
  list: (params?: { page?: number; limit?: number; status?: string }) => 
    api.get<ApiResponse<{ arts: Art[]; total: number }>>('/arts', { params }),
  
  get: (id: string) => 
    api.get<ApiResponse<Art>>(`/arts/${id}`),
  
  create: (data: Partial<Art>) => 
    api.post<ApiResponse<Art>>('/arts', data),
  
  update: (id: string, data: Partial<Art>) => 
    api.put<ApiResponse<Art>>(`/arts/${id}`, data),
  
  delete: (id: string) => 
    api.delete<ApiResponse>(`/arts/${id}`),
  
  upload: (file: File) => {
    const formData = new FormData()
    formData.append('file', file)
    return api.post<ApiResponse<{ url: string }>>('/arts/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
  }
}

// Images API
export const imagesApi = {
  list: (params?: { page?: number; limit?: number }) => 
    api.get<ApiResponse<{ images: Image[]; total: number }>>('/images', { params }),
  
  get: (id: string) => 
    api.get<ApiResponse<Image>>(`/images/${id}`),
  
  upload: (file: File) => {
    const formData = new FormData()
    formData.append('file', file)
    return api.post<ApiResponse<Image>>('/images/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
  },
  
  delete: (id: string) => 
    api.delete<ApiResponse>(`/images/${id}`),
  
  convertToArt: (id: string, options?: any) => 
    api.post<ApiResponse<Art>>(`/images/${id}/convert`, options)
}

// Affiliate API
export const affiliateApi = {
  list: () => 
    api.get<ApiResponse<AffiliateLink[]>>('/affiliate/links'),
  
  create: (data: { name: string; description?: string }) => 
    api.post<ApiResponse<AffiliateLink>>('/affiliate/links', data),
  
  update: (id: string, data: Partial<AffiliateLink>) => 
    api.put<ApiResponse<AffiliateLink>>(`/affiliate/links/${id}`, data),
  
  delete: (id: string) => 
    api.delete<ApiResponse>(`/affiliate/links/${id}`),
  
  getStats: (id: string) => 
    api.get<ApiResponse<{ clicks: number; conversions: number; revenue: number }>>(`/affiliate/links/${id}/stats`)
}

// Revenue API
export const revenueApi = {
  list: (params?: { page?: number; limit?: number; type?: string }) => 
    api.get<ApiResponse<{ records: RevenueRecord[]; total: number }>>('/revenue', { params }),
  
  getBalance: () => 
    api.get<ApiResponse<{ balance: number; pending: number; withdrawn: number }>>('/revenue/balance'),
  
  requestWithdrawal: (amount: number) => 
    api.post<ApiResponse>('/revenue/withdraw', { amount })
}

// Profile API
export const profileApi = {
  get: () => 
    api.get<ApiResponse<ArtistProfile>>('/profile'),
  
  update: (data: Partial<ArtistProfile>) => 
    api.put<ApiResponse<ArtistProfile>>('/profile', data),
  
  uploadAvatar: (file: File) => {
    const formData = new FormData()
    formData.append('avatar', file)
    return api.post<ApiResponse<{ url: string }>>('/profile/avatar', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
  }
}

// Auth API
export const authApi = {
  login: (email: string, password: string) => 
    api.post<ApiResponse<{ token: string; user: ArtistProfile }>>('/auth/login', { email, password }),
  
  register: (data: { email: string; password: string; display_name: string }) => 
    api.post<ApiResponse<{ token: string; user: ArtistProfile }>>('/auth/register', data),
  
  logout: () => 
    api.post<ApiResponse>('/auth/logout')
}

export default api