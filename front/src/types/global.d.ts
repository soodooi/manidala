// 全局类型定义

// 产品类型
interface Product {
  id: number
  product_id?: string
  factory_code: string
  title: string
  title_en?: string
  description?: string
  price: number
  compare_at_price?: number
  currency: string
  category?: string
  thumbnail?: string
  main_image?: string
  images?: string[]
  tags?: string[]
  features?: string
  spu_code?: string
  sku?: string
  status: string
  sales_count: number
  created_at?: string
  updated_at?: string
}

// 成品/设计类型
interface Design {
  id: number
  artist_id?: number
  factory_code: string
  product_id: number
  external_id?: string
  name: string
  description?: string
  design_data?: string
  preview_image?: string
  thumbnail?: string
  price?: number
  currency: string
  status: number
  sales_count: number
  views_count: number
  published_at?: string
  created_at?: string
  updated_at?: string
}

// 图片资源类型
interface Image {
  id: number
  type: string
  entity_id?: number
  url: string
  thumbnail?: string
  alt_text?: string
  metadata?: Record<string, any>
  vector_embedding?: string
  created_at?: string
}

// API 响应类型
interface ApiResponse<T> {
  code: number
  msg: string
  data?: T
  meta?: {
    total?: number
    page?: number
    limit?: number
  }
}

// 分页参数
interface PaginationParams {
  page?: number
  limit?: number
}

// 图片搜索参数
interface ImageSearchParams extends PaginationParams {
  search?: string
  tags?: string[]
  sortBy?: 'createdAt' | 'popularity' | 'relevance'
  enableVectorSearch?: boolean
}

// 推荐参数
interface RecommendationParams {
  session_id: string
  type: 'image' | 'product'
  scene: 'homepage_gallery' | 'designer_images' | 'designer_products' | 'store_products'
  limit?: number
  strategy?: 'mixed' | 'personalized' | 'trending' | 'random'
  context?: {
    currentProductId?: number
    currentImageId?: number
    tags?: string[]
  }
}

// 行为追踪参数
interface TrackBehaviorParams {
  session_id: string
  action: 'view' | 'click' | 'like' | 'download' | 'use_in_design' | 'add_to_cart' | 'purchase'
  target_type: 'image' | 'product'
  target_id: number
  metadata?: Record<string, any>
}

// Vue Router 类型扩展
declare module 'vue-router' {
  interface RouteRecordRaw {
    path: string
    name: string
    component: () => Promise<any>
    children?: RouteRecordRaw[]
  }
}

export type {
  Product,
  Design,
  Image,
  ApiResponse,
  PaginationParams,
  ImageSearchParams,
  RecommendationParams,
  TrackBehaviorParams
}
