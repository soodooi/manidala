import { request, getImageUrl } from './api'
import type { Product, ApiResponse, PaginationParams } from '@/types/global'

// 产品查询参数
interface ProductsParams extends PaginationParams {
  search?: string
  category?: string
  tags?: string[]
  enableRecommendation?: boolean
}

// 获取产品列表
export async function getProducts(params: ProductsParams = {}): Promise<ApiResponse<Product[]>> {
  return request({
    url: '/api/products',
    params: {
      page: params.page || 1,
      limit: params.limit || 20,
      search: params.search,
      category: params.category,
      tags: params.tags?.join(','),
      enable_recommendation: params.enableRecommendation
    }
  })
}

// 获取单个产品
export async function getProduct(id: number): Promise<ApiResponse<Product>> {
  return request({
    url: `/api/products/${id}`
  })
}

// 获取推荐产品
export async function getRecommendedProducts(limit: number = 6): Promise<ApiResponse<Product[]>> {
  return request({
    url: '/api/products/recommended',
    params: { limit }
  })
}

// 获取产品分类列表
export async function getCategories(): Promise<ApiResponse<string[]>> {
  return request({
    url: '/api/categories'
  })
}

// 处理产品图片 URL
export function getProductThumbnail(product: Product, options?: { width?: number; height?: number }): string {
  if (product.thumbnail) {
    return getImageUrl(product.thumbnail, options)
  }
  if (product.main_image) {
    return getImageUrl(product.main_image, options)
  }
  return ''
}
