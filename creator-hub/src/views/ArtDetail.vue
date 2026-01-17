<template>
  <div class="min-h-screen bg-gray-50">
    <!-- Header -->
    <header class="bg-white shadow-sm">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div class="flex items-center gap-4">
          <button @click="$router.back()" class="text-gray-600 hover:text-gray-900">
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <h1 class="text-2xl font-bold text-gray-900">作品详情</h1>
        </div>
      </div>
    </header>

    <!-- Main Content -->
    <main class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div v-if="loading" class="text-center py-12">
        <div class="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
        <p class="mt-4 text-gray-500">加载中...</p>
      </div>

      <div v-else-if="!art" class="card text-center py-12">
        <p class="text-gray-500 mb-4">作品未找到</p>
        <router-link to="/arts" class="btn btn-primary">返回作品列表</router-link>
      </div>

      <div v-else class="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <!-- Left Column - Image -->
        <div class="lg:col-span-2">
          <div class="card p-0 overflow-hidden">
            <img
              :src="art.image_url"
              :alt="art.title_zh"
              class="w-full h-auto"
            />
          </div>

          <!-- Description -->
          <div class="card mt-6">
            <h2 class="text-xl font-bold text-gray-900 mb-4">作品描述</h2>
            <div class="space-y-4">
              <div>
                <h3 class="font-medium text-gray-700 mb-1">中文</h3>
                <p class="text-gray-600">{{ art.description_zh }}</p>
              </div>
              <div>
                <h3 class="font-medium text-gray-700 mb-1">English</h3>
                <p class="text-gray-600">{{ art.description_en }}</p>
              </div>
            </div>
          </div>

          <!-- Tags -->
          <div class="card mt-6">
            <h2 class="text-xl font-bold text-gray-900 mb-4">标签</h2>
            <div class="space-y-3">
              <div>
                <h3 class="font-medium text-gray-700 mb-2">中文标签</h3>
                <div class="flex flex-wrap gap-2">
                  <span
                    v-for="tag in art.tags_zh"
                    :key="tag"
                    class="px-3 py-1 bg-primary-100 text-primary-700 rounded-full text-sm"
                  >
                    {{ tag }}
                  </span>
                </div>
              </div>
              <div>
                <h3 class="font-medium text-gray-700 mb-2">English Tags</h3>
                <div class="flex flex-wrap gap-2">
                  <span
                    v-for="tag in art.tags_en"
                    :key="tag"
                    class="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm"
                  >
                    {{ tag }}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Right Column - Info & Actions -->
        <div class="lg:col-span-1">
          <!-- Title & Status -->
          <div class="card">
            <div class="flex items-start justify-between mb-4">
              <div class="flex-1">
                <h2 class="text-2xl font-bold text-gray-900 mb-1">{{ art.title_zh }}</h2>
                <p class="text-lg text-gray-600">{{ art.title_en }}</p>
              </div>
              <span
                :class="[
                  'px-3 py-1 rounded-full text-sm font-medium',
                  getStatusColor(art.status)
                ]"
              >
                {{ getStatusLabel(art.status) }}
              </span>
            </div>

            <!-- Quality Score -->
            <div class="mb-6">
              <div class="flex items-center justify-between mb-2">
                <span class="text-sm font-medium text-gray-700">质量评分</span>
                <span class="text-sm font-bold text-primary-600">{{ (art.quality_score * 100).toFixed(0) }}%</span>
              </div>
              <div class="w-full bg-gray-200 rounded-full h-2">
                <div
                  class="bg-primary-600 h-2 rounded-full transition-all"
                  :style="{ width: `${art.quality_score * 100}%` }"
                ></div>
              </div>
            </div>

            <!-- Stats -->
            <div class="grid grid-cols-3 gap-4 mb-6 pb-6 border-b">
              <div class="text-center">
                <div class="text-2xl font-bold text-gray-900">{{ art.views }}</div>
                <div class="text-sm text-gray-500">浏览</div>
              </div>
              <div class="text-center">
                <div class="text-2xl font-bold text-gray-900">{{ art.likes }}</div>
                <div class="text-sm text-gray-500">喜欢</div>
              </div>
              <div class="text-center">
                <div class="text-2xl font-bold text-green-600">{{ art.sales }}</div>
                <div class="text-sm text-gray-500">销售</div>
              </div>
            </div>

            <!-- Actions -->
            <div class="space-y-3">
              <button class="w-full btn btn-primary">
                <svg class="w-5 h-5 inline-block mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
                编辑作品
              </button>
              <button class="w-full btn btn-secondary">
                <svg class="w-5 h-5 inline-block mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                </svg>
                分享作品
              </button>
              <button class="w-full btn btn-secondary text-red-600 hover:bg-red-50">
                <svg class="w-5 h-5 inline-block mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
                删除作品
              </button>
            </div>
          </div>

          <!-- Metadata -->
          <div class="card mt-6">
            <h3 class="font-bold text-gray-900 mb-4">作品信息</h3>
            <div class="space-y-3 text-sm">
              <div class="flex justify-between">
                <span class="text-gray-500">作品 ID</span>
                <span class="text-gray-900 font-mono">{{ art.id }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-gray-500">创建时间</span>
                <span class="text-gray-900">{{ formatDate(art.created_at) }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-gray-500">更新时间</span>
                <span class="text-gray-900">{{ formatDate(art.updated_at) }}</span>
              </div>
            </div>
          </div>

          <!-- Revenue Info (if approved) -->
          <div v-if="art.status === 'approved' && art.sales > 0" class="card mt-6 bg-green-50 border-green-200">
            <h3 class="font-bold text-green-900 mb-4">收益信息</h3>
            <div class="space-y-3">
              <div class="flex justify-between items-center">
                <span class="text-green-700">总销售额</span>
                <span class="text-2xl font-bold text-green-900">${{ (art.sales * 25).toFixed(2) }}</span>
              </div>
              <div class="flex justify-between items-center text-sm">
                <span class="text-green-700">您的收益 (35%)</span>
                <span class="font-bold text-green-900">${{ (art.sales * 25 * 0.35).toFixed(2) }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { artsApi } from '@/services/api'
import type { Art } from '@/types'

const route = useRoute()
const loading = ref(false)
const art = ref<Art | null>(null)

// Mock data for development
const mockArt: Art = {
  id: route.params.id as string,
  artist_id: 'artist1',
  title_en: 'Sunset Dreams',
  title_zh: '日落梦境',
  description_en: 'A beautiful sunset over the ocean with vibrant colors painting the sky. This artwork captures the peaceful moment when day transitions into night, with warm oranges and pinks reflecting on the calm waters.',
  description_zh: '海洋上空的美丽日落，充满活力的色彩点缀着天空。这幅作品捕捉了白天过渡到夜晚的宁静时刻，温暖的橙色和粉色倒映在平静的水面上。',
  tags_en: ['nature', 'sunset', 'ocean', 'landscape', 'peaceful'],
  tags_zh: ['自然', '日落', '海洋', '风景', '宁静'],
  image_url: 'https://picsum.photos/800/600?random=1',
  thumbnail_url: 'https://picsum.photos/400/400?random=1',
  quality_score: 0.95,
  status: 'approved',
  views: 1234,
  likes: 89,
  sales: 12,
  created_at: '2024-01-15T10:00:00Z',
  updated_at: '2024-01-15T10:00:00Z'
}

const getStatusLabel = (status: string) => {
  const labels: Record<string, string> = {
    draft: '草稿',
    pending: '审核中',
    approved: '已发布',
    rejected: '已拒绝'
  }
  return labels[status] || status
}

const getStatusColor = (status: string) => {
  const colors: Record<string, string> = {
    draft: 'bg-gray-100 text-gray-700',
    pending: 'bg-yellow-100 text-yellow-700',
    approved: 'bg-green-100 text-green-700',
    rejected: 'bg-red-100 text-red-700'
  }
  return colors[status] || 'bg-gray-100 text-gray-700'
}

const formatDate = (dateStr: string) => {
  const date = new Date(dateStr)
  return date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const loadArt = async () => {
  try {
    loading.value = true
    // Use mock data for development
    art.value = mockArt
    
    // Uncomment when API is ready
    // const response = await artsApi.get(route.params.id as string)
    // if (response.data.success && response.data.data) {
    //   art.value = response.data.data
    // }
  } catch (error) {
    console.error('Failed to load art:', error)
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadArt()
})
</script>