// Core types for Creator Hub

export interface Art {
  id: string
  artist_id: string
  title_en: string
  title_zh: string
  description_en: string
  description_zh: string
  tags_en: string[]
  tags_zh: string[]
  image_url: string
  thumbnail_url: string
  quality_score: number
  status: 'draft' | 'pending' | 'approved' | 'rejected'
  views: number
  likes: number
  sales: number
  created_at: string
  updated_at: string
}

export interface Image {
  id: string
  artist_id: string
  filename: string
  url: string
  thumbnail_url: string
  size: number
  width: number
  height: number
  format: string
  tags: string[]
  status: 'uploaded' | 'processing' | 'ready' | 'failed'
  created_at: string
}

export interface AffiliateLink {
  id: string
  artist_id: string
  code: string
  url: string
  name: string
  description?: string
  clicks: number
  conversions: number
  revenue: number
  status: 'active' | 'inactive'
  created_at: string
}

export interface RevenueRecord {
  id: string
  artist_id: string
  type: 'sale' | 'affiliate'
  amount: number
  currency: string
  art_id?: string
  order_id?: string
  affiliate_link_id?: string
  status: 'pending' | 'completed' | 'failed'
  created_at: string
}

export interface ArtistProfile {
  id: string
  user_id: string
  display_name: string
  bio?: string
  avatar_url?: string
  website?: string
  social_links?: {
    twitter?: string
    instagram?: string
    behance?: string
  }
  total_arts: number
  total_sales: number
  total_revenue: number
  created_at: string
  updated_at: string
}

export interface DashboardStats {
  total_arts: number
  total_views: number
  total_sales: number
  total_revenue: number
  pending_withdrawal: number
  active_links: number
  recent_sales: RevenueRecord[]
  popular_arts: Art[]
}

export interface ApiResponse<T = any> {
  success: boolean
  data?: T
  error?: string
  message?: string
}