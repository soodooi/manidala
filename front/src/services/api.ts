import axios, { type AxiosInstance, type AxiosRequestConfig } from 'axios'

// API 基础配置
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'https://manidala-api.manidala.com'
const R2_IMAGE_URL = import.meta.env.VITE_R2_IMAGE_URL || 'https://images.manidala.com'
const RECOMMENDATION_API = import.meta.env.VITE_RECOMMENDATION_API || 'https://rec.manidala.com'
const SESSION_ID = import.meta.env.VITE_SESSION_ID || 'session_default'

// 创建 axios 实例
const api: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json'
  }
})

// 请求拦截器
api.interceptors.request.use(
  (config) => {
    // 添加时间戳防止缓存
    if (config.method === 'get') {
      config.params = {
        ...config.params,
        _t: Date.now()
      }
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// 响应拦截器
api.interceptors.response.use(
  (response) => {
    return response.data
  },
  (error) => {
    console.error('API Error:', error.response?.data || error.message)
    return Promise.reject(error)
  }
)

// 通用请求方法
export async function request<T>(config: AxiosRequestConfig): Promise<T> {
  const response = await api.request<T>(config)
  return response
}

// 图片 URL 处理
export function getImageUrl(path: string, options?: { width?: number; height?: number; quality?: number }): string {
  if (!path) return ''
  
  // 如果是完整 URL，直接返回
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path
  }
  
  // 构建 R2 URL
  let url = `${R2_IMAGE_URL}/${path}`
  
  // 添加图片处理参数
  if (options) {
    const params = new URLSearchParams()
    if (options.width) params.append('w', String(options.width))
    if (options.height) params.append('h', String(options.height))
    if (options.quality) params.append('q', String(options.quality))
    
    const queryString = params.toString()
    if (queryString) {
      url += `?${queryString}`
    }
  }
  
  return url
}

// 获取会话 ID
export function getSessionId(): string {
  let session = localStorage.getItem('manidala_session')
  if (!session) {
    session = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    localStorage.setItem('manidala_session', session)
  }
  return session
}

// 推荐 API
export const recommendationApi = {
  // 获取推荐
  async getRecommendations(params: {
    type: 'image' | 'product'
    scene: string
    limit?: number
    strategy?: string
    context?: Record<string, any>
  }) {
    return request({
      url: `${RECOMMENDATION_API}/api/recommendations`,
      params: {
        session_id: getSessionId(),
        ...params
      }
    })
  },
  
  // 追踪用户行为
  async trackBehavior(data: {
    action: string
    target_type: string
    target_id: number
    metadata?: Record<string, any>
  }) {
    return request({
      url: `${RECOMMENDATION_API}/api/track-behavior`,
      method: 'POST',
      data: {
        session_id: getSessionId(),
        ...data
      }
    })
  }
}

export { api, API_BASE_URL, R2_IMAGE_URL, RECOMMENDATION_API, SESSION_ID }
