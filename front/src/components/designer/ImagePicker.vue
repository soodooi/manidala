<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import type { Image } from '@/types/global'
import { getImages } from '@/services/images'
import { getDesignerImages, getTrendingImages } from '@/services/recommendation'
import { getImageThumbnail } from '@/services/images'
import { trackBehavior, BehaviorActions, BehaviorTargets } from '@/services/recommendation'
import LoadingSpinner from '@/components/common/LoadingSpinner.vue'
import ImageSearch from '@/components/common/ImageSearch.vue'

interface Props {
  limit?: number
  allowMultiple?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  limit: 30,
  allowMultiple: false
})

const emit = defineEmits<{
  'select': [images: Image[]]
  'close': []
}>()

const images = ref<Image[]>([])
const selectedImages = ref<Image[]>([])
const loading = ref(true)
const error = ref<string | null>(null)
const activeTab = ref<'recommend' | 'trending' | 'uploaded' | 'liked'>('recommend')
const tabs = [
  { id: 'recommend', label: '推荐', icon: 'sparkles' },
  { id: 'trending', label: '热门', icon: 'fire' },
  { id: 'uploaded', label: '我的上传', icon: 'upload' },
  { id: 'liked', label: '收藏', icon: 'heart' }
]

const filteredImages = computed(() => {
  return images.value
})

async function fetchImages() {
  loading.value = true
  error.value = null
  
  try {
    let response
    switch (activeTab.value) {
      case 'recommend':
        response = await getDesignerImages(props.limit)
        break
      case 'trending':
        response = await getTrendingImages(props.limit)
        break
      case 'uploaded':
        // 模拟获取用户上传的图片
        response = await getImages({ limit: props.limit })
        break
      case 'liked':
        // 模拟获取收藏的图片
        response = await getImages({ limit: props.limit })
        break
      default:
        response = await getDesignerImages(props.limit)
    }
    
    images.value = response.data || []
  } catch (err: any) {
    error.value = err.message || '获取图片失败'
    images.value = []
  } finally {
    loading.value = false
  }
}

async function handleSelect(image: Image) {
  // 追踪点击行为
  await trackBehavior(BehaviorActions.CLICK, BehaviorTargets.IMAGE, image.id)
  
  if (props.allowMultiple) {
    const index = selectedImages.value.findIndex(img => img.id === image.id)
    if (index >= 0) {
      selectedImages.value.splice(index, 1)
    } else {
      if (selectedImages.value.length < props.limit) {
        selectedImages.value.push(image)
      }
    }
  } else {
    selectedImages.value = [image]
    emit('select', [image])
  }
}

function handleConfirm() {
  if (selectedImages.value.length > 0) {
    emit('select', selectedImages.value)
  }
}

function handleSearch(query: string, results: Image[]) {
  images.value = results
}

function handleImageClick(image: Image) {
  handleSelect(image)
}

function handleTabChange(tab: string) {
  activeTab.value = tab as any
  fetchImages()
}

onMounted(() => {
  fetchImages()
})
</script>

<template>
  <div class="image-picker">
    <!-- Header -->
    <div class="flex items-center justify-between mb-4">
      <h3 class="text-lg font-semibold text-gray-900">选择图片</h3>
      <button @click="$emit('close')" class="p-1 text-gray-400 hover:text-gray-600">
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>

    <!-- Search -->
    <div class="mb-4">
      <ImageSearch 
        :limit="limit"
        @search="handleSearch"
        @image-click="handleImageClick"
      />
    </div>

    <!-- Tabs -->
    <div class="flex space-x-1 mb-4 bg-gray-100 p-1 rounded-lg">
      <button
        v-for="tab in tabs"
        :key="tab.id"
        :class="[
          'flex-1 flex items-center justify-center py-2 px-3 rounded-md text-sm font-medium transition-colors',
          activeTab === tab.id 
            ? 'bg-white text-gray-900 shadow-sm' 
            : 'text-gray-600 hover:text-gray-900'
        ]"
        @click="handleTabChange(tab.id)"
      >
        <span v-if="tab.icon === 'sparkles'">✨</span>
        <span v-else-if="tab.icon === 'fire'">🔥</span>
        <span v-else-if="tab.icon === 'upload'">📤</span>
        <span v-else-if="tab.icon === 'heart'">❤️</span>
        <span class="ml-1">{{ tab.label }}</span>
      </button>
    </div>

    <!-- Selected Count -->
    <div v-if="allowMultiple && selectedImages.length > 0" class="mb-2 text-sm text-gray-600">
      已选择 {{ selectedImages.length }} 张图片
    </div>

    <!-- Loading -->
    <div v-if="loading" class="py-8">
      <LoadingSpinner text="加载图片中..." />
    </div>

    <!-- Error -->
    <div v-else-if="error" class="py-8 text-center text-red-500">
      {{ error }}
      <button @click="fetchImages" class="btn btn-primary mt-4">
        重试
      </button>
    </div>

    <!-- Images Grid -->
    <div v-else class="grid grid-cols-4 gap-2 max-h-80 overflow-y-auto">
      <div
        v-for="image in filteredImages"
        :key="image.id"
        :class="[
          'aspect-square overflow-hidden rounded-lg cursor-pointer relative group',
          selectedImages.some(img => img.id === image.id) 
            ? 'ring-2 ring-primary-500' 
            : ''
        ]"
        @click="handleSelect(image)"
      >
        <img 
          :src="getImageThumbnail(image, { width: 200 })"
          :alt="image.alt_text || '图片'"
          class="w-full h-full object-cover"
          loading="lazy"
        />
        
        <!-- Selection Check -->
        <div 
          :class="[
            'absolute top-1 left-1 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors',
            selectedImages.some(img => img.id === image.id)
              ? 'bg-primary-500 border-primary-500'
              : 'bg-white/80 border-gray-300 opacity-0 group-hover:opacity-100'
          ]"
        >
          <svg 
            v-if="selectedImages.some(img => img.id === image.id)"
            class="w-3 h-3 text-white" 
            fill="none" 
            stroke="currentColor" 
            viewBox="0 0 24 24"
          >
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7" />
          </svg>
        </div>

        <!-- Hover Overlay -->
        <div class="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
      </div>
    </div>

    <!-- Empty -->
    <div v-if="!loading && !error && filteredImages.length === 0" class="py-8 text-center text-gray-500">
      <p>暂无图片</p>
    </div>

    <!-- Confirm Button -->
    <div v-if="allowMultiple && selectedImages.length > 0" class="mt-4">
      <button 
        @click="handleConfirm"
        class="btn btn-primary w-full"
      >
        使用所选图片 ({{ selectedImages.length }})
      </button>
    </div>
  </div>
</template>
