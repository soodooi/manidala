import { request, getImageUrl } from './api'
import { recommendationApi } from './api'
import type { Image, ApiResponse, ImageSearchParams } from '@/types/global'

// 获取图片列表
export async function getImages(params: ImageSearchParams = {}): Promise<ApiResponse<Image[]>> {
  return request({
    url: '/api/images',
    params: {
      page: params.page || 1,
      limit: params.limit || 20,
      search: params.search,
      tags: params.tags?.join(','),
      sort_by: params.sortBy,
      enable_vector_search: params.enableVectorSearch
    }
  })
}

// 获取单个图片
export async function getImage(id: number): Promise<ApiResponse<Image>> {
  return request({
    url: `/api/images/${id}`
  })
}

// 搜索图片（支持向量搜索）
export async function searchImages(query: string, limit: number = 20): Promise<ApiResponse<Image[]>> {
  return request({
    url: '/api/images/search',
    params: { query, limit }
  })
}

// 获取推荐图片
export async function getRecommendedImages(limit: number = 20, context?: Record<string, any>): Promise<ApiResponse<Image[]>> {
  return recommendationApi.getRecommendations({
    type: 'image',
    scene: 'homepage_gallery',
    limit,
    context
  })
}

// 获取设计器图片推荐
export async function getDesignerImages(limit: number = 30): Promise<ApiResponse<Image[]>> {
  return recommendationApi.getRecommendations({
    type: 'image',
    scene: 'designer_images',
    limit
  })
}

// 获取热门图片
export async function getTrendingImages(limit: number = 20): Promise<ApiResponse<Image[]>> {
  return request({
    url: '/api/images/trending',
    params: { limit }
  })
}

// 处理图片 URL
export function getImageThumbnail(image: Image, options?: { width?: number; height?: number }): string {
  if (image.thumbnail) {
    return getImageUrl(image.thumbnail, options)
  }
  if (image.url) {
    return getImageUrl(image.url, options)
  }
  return ''
}

// 获取原图 URL
export function getImageOriginal(image: Image): string {
  return getImageUrl(image.url)
}
