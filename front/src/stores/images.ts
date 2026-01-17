import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Image } from '@/types/global'
import { getImages, searchImages, getTrendingImages, getRecommendedImages } from '@/services/images'

export const useImagesStore = defineStore('images', () => {
  // State
  const list = ref<Image[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)
  const searchQuery = ref('')
  const pagination = ref({
    page: 1,
    limit: 20,
    total: 0
  })

  // Getters
  const hasMore = computed(() => {
    return pagination.value.page * pagination.value.limit < pagination.value.total
  })

  // Actions
  async function fetchImages(params: {
    page?: number
    limit?: number
    tags?: string[]
  } = {}) {
    loading.value = true
    error.value = null
    
    try {
      const res = await getImages({
        page: params.page || pagination.value.page,
        limit: params.limit || pagination.value.limit,
        tags: params.tags
      })
      
      if (res.code === 200 && res.data) {
        if (params.page && params.page > 1) {
          list.value = [...list.value, ...res.data]
        } else {
          list.value = res.data
        }
        pagination.value.total = res.meta?.total || 0
      }
    } catch (err: any) {
      error.value = err.message || '获取图片失败'
      console.error('fetchImages error:', err)
    } finally {
      loading.value = false
    }
  }

  async function search(query: string, limit: number = 20) {
    searchQuery.value = query
    loading.value = true
    error.value = null
    
    try {
      const res = await searchImages(query, limit)
      if (res.code === 200 && res.data) {
        list.value = res.data
        pagination.value.total = res.data.length
      }
    } catch (err: any) {
      error.value = err.message || '搜索图片失败'
      console.error('searchImages error:', err)
    } finally {
      loading.value = false
    }
  }

  async function loadMore() {
    if (!hasMore.value || loading.value) return
    
    pagination.value.page++
    loading.value = true
    
    try {
      const res = await getImages({
        page: pagination.value.page,
        limit: pagination.value.limit,
        search: searchQuery.value || undefined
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

  async function fetchTrendingImages(limit: number = 20) {
    loading.value = true
    try {
      const res = await getTrendingImages(limit)
      if (res.code === 200 && res.data) {
        return res.data
      }
    } catch (err) {
      console.error('fetchTrendingImages error:', err)
    } finally {
      loading.value = false
    }
    return []
  }

  async function fetchRecommendedImages(limit: number = 20) {
    loading.value = true
    try {
      const res = await getRecommendedImages(limit)
      if (res.code === 200 && res.data) {
        return res.data
      }
    } catch (err) {
      console.error('fetchRecommendedImages error:', err)
    } finally {
      loading.value = false
    }
    return []
  }

  function clear() {
    list.value = []
    searchQuery.value = ''
    pagination.value = { page: 1, limit: 20, total: 0 }
    error.value = null
  }

  return {
    list,
    loading,
    error,
    searchQuery,
    pagination,
    hasMore,
    fetchImages,
    search,
    loadMore,
    fetchTrendingImages,
    fetchRecommendedImages,
    clear
  }
})
