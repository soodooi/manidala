<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import ImageMasonry from '@/components/common/ImageMasonry.vue'
import type { Image } from '@/types/global'
import { getImages, searchImages } from '@/services/images'

const route = useRoute()
const router = useRouter()

const images = ref<Image[]>([])
const loading = ref(false)
const searchQuery = ref('')
const hasMore = ref(true)

// Fetch images based on search query
async function fetchImages(reset = false) {
  if (reset) {
    images.value = []
    hasMore.value = true
  }
  
  if (!hasMore.value) return
  
  loading.value = true
  try {
    let response
    if (searchQuery.value.trim()) {
      response = await searchImages(searchQuery.value, 20)
    } else {
      response = await getImages({ limit: 20 })
    }
    
    if (response.data && response.data.length > 0) {
      images.value = response.data
    } else {
      hasMore.value = false
    }
  } catch (error) {
    console.error('Failed to fetch images:', error)
  } finally {
    loading.value = false
  }
}

// Handle search
function handleSearch() {
  if (searchQuery.value.trim()) {
    router.push({ query: { q: searchQuery.value } })
  } else {
    router.push({ query: {} })
  }
}

// Handle image click
function handleImageClick(image: Image, index: number) {
  console.log('Image clicked:', image)
}

// Handle load more
function handleLoadMore() {
  fetchImages()
}

// Watch for query changes
watch(
  () => route.query.q,
  (newQuery) => {
    searchQuery.value = newQuery as string || ''
    fetchImages(true)
  },
  { immediate: true }
)
</script>

<template>
  <div class="images-page" style="background-color: #f8f9fa; min-height: 100vh;">
    <!-- Header -->
    <div class="thin-border" style="padding: 16px 20px; background: #fff;">
      <h1 class="text-xl font-bold" style="color: #1a1b1f;">
        ManiDala<span style="color: #60a5fa;">POD</span>
      </h1>
    </div>

    <!-- Search Bar -->
    <div class="filter-bar thin-border" style="padding: 16px 20px; background: #fff;">
      <form @submit.prevent="handleSearch" class="flex gap-4 max-w-2xl">
        <div class="relative w-full">
          <input
            v-model="searchQuery"
            type="text"
            placeholder=""z/ÁÎ<œr..."
            class="w-full px-4 py-2 pl-10 bg-gray-50 border-0 rounded text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 thin-border"
            style="color: #1a1b1f;"
          />
          <svg class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
        <button type="submit" class="btn btn-primary px-6" style="background-color: #60a5fa;">
          "
        </button>
      </form>
    </div>

    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <!-- Results Info -->
      <div v-if="searchQuery" class="mb-4 text-gray-600" style="color: #1a1b1f; font-size: 14px;">
        {{ searchQuery ? `"Óœ: "${searchQuery}"` : '@	þG' }}
      </div>

      <!-- Image Grid -->
      <ImageMasonry 
        :images="images"
        :columns="4"
        :gap="16"
        :loading="loading"
        @click="handleImageClick"
        @load-more="handleLoadMore"
      />

      <!-- Empty State -->
      <div v-if="!loading && images.length === 0" class="text-center py-16">
        <p class="text-gray-500" style="color: #1a1b1f;">*~0þG</p>
      </div>
    </div>
  </div>
</template>