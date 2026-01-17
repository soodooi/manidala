import { request, recommendationApi, getSessionId } from './api'
import type { Image, Product, Design, ApiResponse } from '@/types/global'

// 推荐场景类型
export type RecommendationScene = 
  | 'homepage_products' 
  | 'homepage_designs' 
  | 'homepage_images'
  | 'designer_products'
  | 'designer_images'
  | 'product_detail'
  | 'design_detail'

// 推荐策略
export type RecommendationStrategy = 'mixed' | 'personalized' | 'trending' | 'random' | 'similar'

// 获取推荐参数
interface GetRecommendationsParams {
  scene: RecommendationScene
  limit?: number
  strategy?: RecommendationStrategy
  context?: {
    currentProductId?: number
    currentImageId?: number
    currentDesignId?: number
    tags?: string[]
    excludeIds?: number[]
  }
}

// 推荐结果项
interface RecommendationItem {
  id: number
  type: 'image' | 'product' | 'design'
  score?: number
  reason?: string
}

// 获取混合推荐
async function getRecommendations(params: GetRecommendationsParams): Promise<ApiResponse<RecommendationItem[]>> {
  const { scene, limit = 20, strategy = 'mixed', context } = params
  
  return recommendationApi.getRecommendations({
    type: params.scene.includes('image') ? 'image' : 'product',
    scene,
    limit,
    strategy,
    context
  })
}

// 获取首页产品推荐
export async function getHomepageProducts(limit: number = 6): Promise<ApiResponse<Product[]>> {
  const response = await recommendationApi.getRecommendations({
    type: 'product',
    scene: 'homepage_products',
    limit,
    strategy: 'mixed'
  })
  return { code: 200, msg: 'success', data: (response as any)?.data || [] }
}

// 获取首页成品推荐
export async function getHomepageDesigns(limit: number = 6): Promise<ApiResponse<Design[]>> {
  const response = await recommendationApi.getRecommendations({
    type: 'product',
    scene: 'homepage_designs',
    limit,
    strategy: 'mixed'
  })
  return { code: 200, msg: 'success', data: (response as any)?.data || [] }
}

// 获取首页图片推荐
export async function getHomepageImages(limit: number = 20): Promise<ApiResponse<Image[]>> {
  const response = await recommendationApi.getRecommendations({
    type: 'image',
    scene: 'homepage_images',
    limit,
    strategy: 'mixed'
  })
  return { code: 200, msg: 'success', data: (response as any)?.data || [] }
}

// 获取设计器产品推荐
export async function getDesignerProducts(limit: number = 20): Promise<ApiResponse<Product[]>> {
  const response = await recommendationApi.getRecommendations({
    type: 'product',
    scene: 'designer_products',
    limit,
    strategy: 'personalized'
  })
  return { code: 200, msg: 'success', data: (response as any)?.data || [] }
}

// 获取设计器图片推荐
export async function getDesignerImages(limit: number = 30): Promise<ApiResponse<Image[]>> {
  const response = await recommendationApi.getRecommendations({
    type: 'image',
    scene: 'designer_images',
    limit,
    strategy: 'mixed'
  })
  return { code: 200, msg: 'success', data: (response as any)?.data || [] }
}

// 获取热门图片
export async function getTrendingImages(limit: number = 20): Promise<ApiResponse<Image[]>> {
  const response = await recommendationApi.getRecommendations({
    type: 'image',
    scene: 'homepage_images',
    limit,
    strategy: 'trending'
  })
  return { code: 200, msg: 'success', data: (response as any)?.data || [] }
}

// 获取相似推荐
export async function getSimilarImages(imageId: number, limit: number = 10): Promise<ApiResponse<Image[]>> {
  const response = await recommendationApi.getRecommendations({
    type: 'image',
    scene: 'homepage_images',
    limit,
    strategy: 'similar',
    context: { currentImageId: imageId }
  })
  return { code: 200, msg: 'success', data: (response as any)?.data || [] }
}

// 获取相似产品
export async function getSimilarProducts(productId: number, limit: number = 6): Promise<ApiResponse<Product[]>> {
  const response = await recommendationApi.getRecommendations({
    type: 'product',
    scene: 'homepage_products',
    limit,
    strategy: 'similar',
    context: { currentProductId: productId }
  })
  return { code: 200, msg: 'success', data: (response as any)?.data || [] }
}

// 追踪用户行为
export async function trackBehavior(
  action: 'view' | 'click' | 'like' | 'download' | 'use_in_design' | 'add_to_cart' | 'purchase',
  targetType: 'image' | 'product' | 'design',
  targetId: number,
  metadata?: Record<string, any>
): Promise<void> {
  await recommendationApi.trackBehavior({
    action,
    target_type: targetType,
    target_id: targetId,
    metadata: {
      ...metadata,
      timestamp: Date.now()
    }
  })
}

// 行为类型映射
export const BehaviorActions = {
  VIEW: 'view' as const,
  CLICK: 'click' as const,
  LIKE: 'like' as const,
  DOWNLOAD: 'download' as const,
  USE_IN_DESIGN: 'use_in_design' as const,
  ADD_TO_CART: 'add_to_cart' as const,
  PURCHASE: 'purchase' as const
}

export const BehaviorTargets = {
  IMAGE: 'image' as const,
  PRODUCT: 'product' as const,
  DESIGN: 'design' as const
}
