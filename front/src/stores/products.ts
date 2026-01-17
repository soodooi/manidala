import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Product } from '@/types/global'
import { getProducts, getRecommendedProducts } from '@/services/products'

export const useProductsStore = defineStore('products', () => {
  // State
  const list = ref<Product[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)
  const pagination = ref({
    page: 1,
    limit: 20,
    total: 0
  })

  // Getters
  const hasMore = computed(() => {
    return pagination.value.page * pagination.value.limit < pagination.value.total
  })

  const featuredProducts = computed(() => {
    return list.value.filter(p => p.tags?.includes('featured')).slice(0, 6)
  })

  // Actions
  async function fetchProducts(params: {
    page?: number
    limit?: number
    search?: string
    category?: string
  } = {}) {
    loading.value = true
    error.value = null
    
    try {
      const res = await getProducts({
        page: params.page || pagination.value.page,
        limit: params.limit || pagination.value.limit,
        search: params.search,
        category: params.category
      })
      
      if (res.code === 200 && res.data) {
        list.value = res.data
        pagination.value.total = res.meta?.total || 0
      }
    } catch (err: any) {
      error.value = err.message || '获取产品失败'
      console.error('fetchProducts error:', err)
    } finally {
      loading.value = false
    }
  }

  async function loadMore() {
    if (!hasMore.value || loading.value) return
    
    pagination.value.page++
    loading.value = true
    
    try {
      const res = await getProducts({
        page: pagination.value.page,
        limit: pagination.value.limit
      })
      
      if (res.code === 200 && res.data) {
        list.value = [...list.value, ...res.data]
        pagination.value.total = res.meta?.total || pagination.value.total
      }
    } catch (err: any) {
      error.value = err.message
      pagination.value.page--
    } finally {
      loading.value = false
    }
  }

  async function fetchRecommendedProducts(limit: number = 6) {
    loading.value = true
    try {
      const res = await getRecommendedProducts(limit)
      if (res.code === 200 && res.data) {
        return res.data
      }
    } catch (err) {
      console.error('fetchRecommendedProducts error:', err)
    } finally {
      loading.value = false
    }
    return []
  }

  function clear() {
    list.value = []
    pagination.value = { page: 1, limit: 20, total: 0 }
    error.value = null
  }

  return {
    list,
    loading,
    error,
    pagination,
    hasMore,
    featuredProducts,
    fetchProducts,
    loadMore,
    fetchRecommendedProducts,
    clear
  }
})
