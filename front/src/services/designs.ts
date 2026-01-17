import { request, getImageUrl } from './api'
import type { Design, ApiResponse, PaginationParams } from '@/types/global'

// 成品查询参数
interface DesignsParams extends PaginationParams {
  search?: string
  status?: number
  artist_id?: number
}

// 获取成品列表
export async function getDesigns(params: DesignsParams = {}): Promise<ApiResponse<Design[]>> {
  return request({
    url: '/api/designs',
    params: {
      page: params.page || 1,
      limit: params.limit || 20,
      search: params.search,
      status: params.status,
      artist_id: params.artist_id
    }
  })
}

// 获取单个成品
export async function getDesign(id: number): Promise<ApiResponse<Design>> {
  return request({
    url: `/api/designs/${id}`
  })
}

// 获取热门成品
export async function getTrendingDesigns(limit: number = 6): Promise<ApiResponse<Design[]>> {
  return request({
    url: '/api/designs/trending',
    params: { limit }
  })
}

// 获取最新成品
export async function getLatestDesigns(limit: number = 6): Promise<ApiResponse<Design[]>> {
  return request({
    url: '/api/designs/latest',
    params: { limit }
  })
}

// 处理成品图片 URL
export function getDesignThumbnail(design: Design, options?: { width?: number; height?: number }): string {
  if (design.thumbnail) {
    return getImageUrl(design.thumbnail, options)
  }
  if (design.preview_image) {
    return getImageUrl(design.preview_image, options)
  }
  return ''
}
