<script setup lang="ts">
import { ref, watch } from 'vue'
import type { Image } from '@/types/global'
import { searchImages, getImages } from '@/services/images'
import { getImageThumbnail } from '@/services/images'
import LoadingSpinner from '@/components/common/LoadingSpinner.vue'

interface Props {
  placeholder?: string
  showImageUpload?: boolean
  limit?: number
}

const props = withDefaults(defineProps<Props>(), {
  placeholder: '搜索图片或上传图片搜索相似...',
  showImageUpload: true,
  limit: 20
})

const emit = defineEmits<{
  search: [query: string, images: Image[]]
  'image-click': [image: Image]
  'upload': []
}>()

const searchQuery = ref('')
const images = ref<Image[]>([])
const loading = ref(false)
const error = ref<string | null>(null)
const searchMode = ref<'text' | 'image'>('text')
const imagePreview = ref<string | null>(null)
const searchInputRef = ref<HTMLInputElement | null>(null)

// 防抖搜索
let searchTimer: ReturnType<typeof setTimeout> | null = null

function debounceSearch(query: string, delay: number = 500) {
  if (searchTimer) {
    clearTimeout(searchTimer)
  }
  searchTimer = setTimeout(() => {
    performSearch(query)
  }, delay)
}

// 执行搜索
async function performSearch(query: string) {
  if (!query.trim() && !imagePreview.value) {
    images.value = []
    return
  }

  loading.value = true
  error.value = null

  try {
    let response
    if (searchMode.value === 'image' && imagePreview.value) {
      // 图片搜索需要上传图片
      response = await getImages({ limit: props.limit })
    } else {
      response = await searchImages(query, props.limit)
    }
    
    images.value = response.data || []
    emit('search', query, images.value)
  } catch (err: any) {
    error.value = err.message || '搜索失败'
    images.value = []
  } finally {
    loading.value = false
  }
}

// 处理文本输入
function handleInput() {
  debounceSearch(searchQuery.value)
}

// 处理搜索按钮
function handleSearch() {
  performSearch(searchQuery.value)
}

// 处理图片上传
function handleImageUpload(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  
  if (file) {
    searchMode.value = 'image'
    const reader = new FileReader()
    reader.onload = (e) => {
      imagePreview.value = e.target?.result as string
      // 这里可以调用以图搜图 API
      performSearch('')
    }
    reader.readAsDataURL(file)
  }
}

// 清除搜索
function clearSearch() {
  searchQuery.value = ''
  imagePreview.value = null
  searchMode.value = 'text'
  images.value = []
}

// 处理图片点击
function handleImageClick(image: Image) {
  emit('image-click', image)
}

// 监听搜索模式变化
watch(searchMode, (newMode) => {
  if (newMode === 'text' && searchInputRef.value) {
    searchInputRef.value.focus()
  }
})
</script>

<template>
  <div class="image-search">
    <!-- Search Input -->
    <div class="relative">
      <!-- Search Icon -->
      <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
        <svg class="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
      </div>

      <!-- Image Preview (when searching by image) -->
      <div 
        v-if="imagePreview"
        class="absolute inset-y-1 left-8 w-10 h-10 rounded-lg overflow-hidden border border-gray-200"
      >
        <img :src="imagePreview" class="w-full h-full object-cover" />
      </div>

      <!-- Input -->
      <input
        ref="searchInputRef"
        v-model="searchQuery"
        type="text"
        :placeholder="placeholder"
        class="w-full pl-10 pr-20 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
        @input="handleInput"
        @keydown.enter="handleSearch"
      />

      <!-- Right Actions -->
      <div class="absolute inset-y-0 right-0 pr-2 flex items-center space-x-1">
        <!-- Clear Button -->
        <button
          v-if="searchQuery || imagePreview"
          @click="clearSearch"
          class="p-1 text-gray-400 hover:text-gray-600"
        >
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        <!-- Upload Button -->
        <label 
          v-if="showImageUpload"
          class="p-1 text-gray-400 hover:text-primary-600 cursor-pointer"
          title="上传图片搜索"
        >
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          <input 
            type="file" 
            accept="image/*" 
            class="hidden" 
            @change="handleImageUpload"
          />
        </label>

        <!-- Search Button -->
        <button
          @click="handleSearch"
          class="px-3 py-1 bg-primary-600 text-white rounded-md text-sm hover:bg-primary-700"
        >
          搜索
        </button>
      </div>
    </div>

    <!-- Search Mode Badge -->
    <div v-if="searchMode === 'image' && imagePreview" class="mt-2 flex items-center text-sm text-gray-500">
      <svg class="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
      以图搜图模式
      <button @click="searchMode = 'text'; imagePreview = null" class="ml-2 text-primary-600 hover:underline">
        切换到文字搜索
      </button>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="mt-4">
      <LoadingSpinner text="搜索中..." />
    </div>

    <!-- Error -->
    <div v-else-if="error" class="mt-4 text-center text-red-500">
      {{ error }}
    </div>

    <!-- Results -->
    <div v-else-if="images.length > 0" class="mt-4">
      <p class="text-sm text-gray-500 mb-2">找到 {{ images.length }} 张图片</p>
      <div class="grid grid-cols-4 gap-2">
        <div
          v-for="image in images"
          :key="image.id"
          class="aspect-square overflow-hidden rounded-lg cursor-pointer group"
          @click="handleImageClick(image)"
        >
          <img 
            :src="getImageThumbnail(image, { width: 200 })"
            :alt="image.alt_text || '图片'"
            class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-200"
            loading="lazy"
          />
          <div class="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors" />
        </div>
      </div>
    </div>

    <!-- Empty -->
    <div v-else-if="searchQuery || imagePreview" class="mt-4 text-center text-gray-500">
      <svg class="w-12 h-12 mx-auto text-gray-300 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
      </svg>
      <p>未找到相关图片</p>
      <p class="text-sm">试试其他关键词或上传图片搜索</p>
    </div>
  </div>
</template>
