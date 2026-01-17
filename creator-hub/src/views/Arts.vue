<template>
  <div class="min-h-screen bg-gray-50">
    <!-- Header -->
    <header class="bg-white shadow-sm">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div class="flex justify-between items-center">
          <div>
            <h1 class="text-2xl font-bold text-gray-900">我的作品</h1>
            <p class="text-sm text-gray-500 mt-1">管理和发布您的艺术作品</p>
          </div>
          <router-link to="/arts/create" class="btn btn-primary">
            <svg class="w-5 h-5 inline-block mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
            </svg>
            创建新作品
          </router-link>
        </div>
      </div>
    </header>

    <!-- Main Content -->
    <main class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <!-- Filters and Stats -->
      <div class="mb-6 flex flex-wrap gap-4 items-center justify-between">
        <!-- Status Filter -->
        <div class="flex gap-2">
          <button
            v-for="status in statusFilters"
            :key="status.value"
            @click="currentStatus = status.value"
            :class="[
              'px-4 py-2 rounded-lg font-medium transition-colors',
              currentStatus === status.value
                ? 'bg-primary-600 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-50'
            ]"
          >
            {{ status.label }}
            <span class="ml-2 text-sm opacity-75">({{ status.count }})</span>
          </button>
        </div>

        <!-- Search -->
        <div class="flex-1 max-w-md">
          <input
            v-model="searchQuery"
            type="text"
            placeholder="搜索作品..."
            class="input"
          />
        </div>
      </div>

      <!-- Arts Grid -->
      <div v-if="loading" class="text-center py-12">
        <div class="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
        <p class="mt-4 text-gray-500">加载中...</p>
      </div>

      <div v-else-if="filteredArts.length === 0" class="card text-center py-12">
        <svg class="w-16 h-16 mx-auto text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
        <p class="text-gray-500 mb-4">还没有作品</p>
        <router-link to="/arts/create" class="btn btn-primary">创建第一个作品</router-link>
      </div>

      <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        <div
          v-for="art in filteredArts"
          :key="art.id"
          class="card p-0 overflow-hidden hover:shadow-lg transition-shadow cursor-pointer"
          @click="viewArt(art.id)"
        >
          <!-- Image -->
          <div class="relative aspect-square bg-gray-100">
            <img
              :src="art.thumbnail_url || art.image_url"
              :alt="art.title_zh"
              class="w-full h-full object-cover"
            />
            <!-- Status Badge -->
            <div class="absolute top-2 right-2">
              <span
                :class="[
                  'px-2 py-1 rounded-full text-xs font-medium',
                  getStatusColor(art.status)
                ]"
              >
                {{ getStatusLabel(art.status) }}
              </span>
            </div>
            <!-- Quality Score -->
            <div class="absolute bottom-2 left-2 bg-black bg-opacity-50 text-white px-2 py-1 rounded text-xs">
              质量: {{ (art.quality_score * 100).toFixed(0) }}%
            </div>
          </div>

          <!-- Info -->
          <div class="p-4">
            <h3 class="font-bold text-gray-900 mb-1 truncate">{{ art.title_zh }}</h3>
            <p class="text-sm text-gray-500 mb-3 line-clamp-2">{{ art.description_zh }}</p>

            <!-- Tags -->
            <div class="flex flex-wrap gap-1 mb-3">
              <span
                v-for="tag in art.tags_zh.slice(0, 3)"
                :key="tag"
                class="px-2 py-1 bg-gray-100 text-gray-600 rounded text-xs"
              >
                {{ tag }}
              </span>
              <span v-if="art.tags_zh.length > 3" class="px-2 py-1 text-gray-400 text-xs">
                +{{ art.tags_zh.length - 3 }}
              </span>
            </div>

            <!-- Stats -->
            <div class="flex items-center justify-between text-sm text-gray-500 border-t pt-3">
              <div class="flex items-center gap-3">
                <span class="flex items-center gap-1">
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                  {{ art.views }}
                </span>
                <span class="flex items-center gap-1">
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                  </svg>
                  {{ art.likes }}
                </span>
              </div>
              <span class="font-medium text-green-600">{{ art.sales }} 销售</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Pagination -->
      <div v-if="totalPages > 1" class="mt-8 flex justify-center gap-2">
        <button
          @click="currentPage--"
          :disabled="currentPage === 1"
          class="btn btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
        >
          上一页
        </button>
        <span class="px-4 py-2 text-gray-700">
          第 {{ currentPage }} / {{ totalPages }} 页
        </span>
        <button
          @click="currentPage++"
          :disabled="currentPage === totalPages"
          class="btn btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
        >
          下一页
        </button>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { artsApi } from '@/services/api'
import type { Art } from '@/types'

const router = useRouter()
const loading = ref(false)
const arts = ref<Art[]>([])
const currentStatus = ref<string>('all')
const searchQuery = ref('')
const currentPage = ref(1)
const pageSize = 12

// Mock data for development
const mockArts: Art[] = [
  {
    id: '1',
    artist_id: 'artist1',
    title_en: 'Sunset Dreams',
    title_zh: '日落梦境',
    description_en: 'A beautiful sunset over the ocean',
    description_zh: '海洋上空的美丽日落',
    tags_en: ['nature', 'sunset', 'ocean'],
    tags_zh: ['自然', '日落', '海洋'],
    image_url: 'https://picsum.photos/400/400?random=1',
    thumbnail_url: 'https://picsum.photos/400/400?random=1',
    quality_score: 0.95,
    status: 'approved',
    views: 1234,
    likes: 89,
    sales: 12,
    created_at: '2024-01-15T10:00:00Z',
    updated_at: '2024-01-15T10:00:00Z'
  },
  {
    id: '2',
    artist_id: 'artist1',
    title_en: 'Mountain Peak',
    title_zh: '山峰之巅',
    description_en: 'Majestic mountain landscape',
    description_zh: '雄伟的山地景观',
    tags_en: ['mountain', 'landscape', 'nature'],
    tags_zh: ['山脉', '风景', '自然'],
    image_url: 'https://picsum.photos/400/400?random=2',
    thumbnail_url: 'https://picsum.photos/400/400?random=2',
    quality_score: 0.88,
    status: 'approved',
    views: 856,
    likes: 67,
    sales: 8,
    created_at: '2024-01-14T10:00:00Z',
    updated_at: '2024-01-14T10:00:00Z'
  },
  {
    id: '3',
    artist_id: 'artist1',
    title_en: 'Urban Night',
    title_zh: '都市之夜',
    description_en: 'City lights at night',
    description_zh: '夜晚的城市灯光',
    tags_en: ['city', 'night', 'urban'],
    tags_zh: ['城市', '夜晚', '都市'],
    image_url: 'https://picsum.photos/400/400?random=3',
    thumbnail_url: 'https://picsum.photos/400/400?random=3',
    quality_score: 0.92,
    status: 'pending',
    views: 234,
    likes: 23,
    sales: 0,
    created_at: '2024-01-16T10:00:00Z',
    updated_at: '2024-01-16T10:00:00Z'
  },
  {
    id: '4',
    artist_id: 'artist1',
    title_en: 'Forest Path',
    title_zh: '森林小径',
    description_en: 'A peaceful path through the forest',
    description_zh: '穿过森林的宁静小径',
    tags_en: ['forest', 'nature', 'path'],
    tags_zh: ['森林', '自然', '小径'],
    image_url: 'https://picsum.photos/400/400?random=4',
    thumbnail_url: 'https://picsum.photos/400/400?random=4',
    quality_score: 0.85,
    status: 'draft',
    views: 45,
    likes: 5,
    sales: 0,
    created_at: '2024-01-17T10:00:00Z',
    updated_at: '2024-01-17T10:00:00Z'
  }
]

const statusFilters = computed(() => [
  { value: 'all', label: '全部', count: arts.value.length },
  { value: 'approved', label: '已发布', count: arts.value.filter(a => a.status === 'approved').length },
  { value: 'pending', label: '审核中', count: arts.value.filter(a => a.status === 'pending').length },
  { value: 'draft', label: '草稿', count: arts.value.filter(a => a.status === 'draft').length },
  { value: 'rejected', label: '已拒绝', count: arts.value.filter(a => a.status === 'rejected').length }
])

const filteredArts = computed(() => {
  let filtered = arts.value

  // Filter by status
  if (currentStatus.value !== 'all') {
    filtered = filtered.filter(art => art.status === currentStatus.value)
  }

  // Filter by search query
  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase()
    filtered = filtered.filter(art =>
      art.title_zh.toLowerCase().includes(query) ||
      art.title_en.toLowerCase().includes(query) ||
      art.description_zh.toLowerCase().includes(query) ||
      art.tags_zh.some(tag => tag.toLowerCase().includes(query))
    )
  }

  // Pagination
  const start = (currentPage.value - 1) * pageSize
  const end = start + pageSize
  return filtered.slice(start, end)
})

const totalPages = computed(() => {
  let filtered = arts.value
  if (currentStatus.value !== 'all') {
    filtered = filtered.filter(art => art.status === currentStatus.value)
  }
  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase()
    filtered = filtered.filter(art =>
      art.title_zh.toLowerCase().includes(query) ||
      art.title_en.toLowerCase().includes(query)
    )
  }
  return Math.ceil(filtered.length / pageSize)
})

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

const viewArt = (id: string) => {
  router.push(`/arts/${id}`)
}

const loadArts = async () => {
  try {
    loading.value = true
    // Use mock data for development
    arts.value = mockArts
    
    // Uncomment when API is ready
    // const response = await artsApi.list()
    // if (response.data.success && response.data.data) {
    //   arts.value = response.data.data.arts
    // }
  } catch (error) {
    console.error('Failed to load arts:', error)
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadArts()
})
</script>