<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import type { Product } from '@/types/global'
import { getProducts } from '@/services/products'
import { getProductThumbnail } from '@/services/products'
import { getDesignerProducts } from '@/services/recommendation'
import LoadingSpinner from '@/components/common/LoadingSpinner.vue'

interface Props {
  selectedProductId?: number | null
  limit?: number
}

const props = withDefaults(defineProps<Props>(), {
  selectedProductId: null,
  limit: 20
})

const emit = defineEmits<{
  'select': [product: Product]
  'close': []
}>()

const products = ref<Product[]>([])
const loading = ref(true)
const error = ref<string | null>(null)
const searchQuery = ref('')
const selectedCategory = ref<string | null>(null)
const categories = ref<string[]>(['T-Shirt', 'Mug', 'Poster', 'Phone Case', 'Tote Bag', 'Plate'])

const filteredProducts = computed(() => {
  let result = products.value
  
  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase()
    result = result.filter(p => 
      p.title.toLowerCase().includes(query) || 
      p.category?.toLowerCase().includes(query)
    )
  }
  
  if (selectedCategory.value) {
    result = result.filter(p => p.category === selectedCategory.value)
  }
  
  return result
})

async function fetchProducts() {
  loading.value = true
  error.value = null
  
  try {
    // 尝试获取推荐产品，失败则回退到普通列表
    try {
      const response = await getDesignerProducts(props.limit)
      if (response.data && response.data.length > 0) {
        products.value = response.data
        return
      }
    } catch (e) {
      console.warn('推荐产品获取失败，使用普通列表')
    }
    
    // 回退到普通产品列表
    const response = await getProducts({ limit: props.limit })
    products.value = response.data || []
  } catch (err: any) {
    error.value = err.message || '获取产品失败'
    products.value = []
  } finally {
    loading.value = false
  }
}

function handleSelect(product: Product) {
  emit('select', product)
}

function handleClose() {
  emit('close')
}

function handleSearchChange() {
  // 搜索会在 computed 中自动过滤
}

onMounted(() => {
  fetchProducts()
})
</script>

<template>
  <div class="product-selector">
    <!-- Header -->
    <div class="flex items-center justify-between mb-4">
      <h3 class="text-lg font-semibold text-gray-900">选择产品</h3>
      <button @click="handleClose" class="p-1 text-gray-400 hover:text-gray-600">
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>

    <!-- Search -->
    <div class="mb-4">
      <div class="relative">
        <svg class="absolute inset-y-0 left-0 w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
        <input
          v-model="searchQuery"
          type="text"
          placeholder="搜索产品..."
          class="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          @input="handleSearchChange"
        />
      </div>
    </div>

    <!-- Categories -->
    <div class="flex flex-wrap gap-2 mb-4">
      <button
        :class="[
          'px-3 py-1 rounded-full text-sm font-medium transition-colors',
          selectedCategory === null 
            ? 'bg-primary-600 text-white' 
            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
        ]"
        @click="selectedCategory = null"
      >
        全部
      </button>
      <button
        v-for="category in categories"
        :key="category"
        :class="[
          'px-3 py-1 rounded-full text-sm font-medium transition-colors',
          selectedCategory === category 
            ? 'bg-primary-600 text-white' 
            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
        ]"
        @click="selectedCategory = category"
      >
        {{ category }}
      </button>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="py-8">
      <LoadingSpinner text="加载产品中..." />
    </div>

    <!-- Error -->
    <div v-else-if="error" class="py-8 text-center text-red-500">
      {{ error }}
      <button @click="fetchProducts" class="btn btn-primary mt-4">
        重试
      </button>
    </div>

    <!-- Products Grid -->
    <div v-else class="grid grid-cols-3 gap-3 max-h-96 overflow-y-auto">
      <div
        v-for="product in filteredProducts"
        :key="product.id"
        :class="[
          'cursor-pointer rounded-lg overflow-hidden border-2 transition-all',
          selectedProductId === product.id 
            ? 'border-primary-500 ring-2 ring-primary-200' 
            : 'border-gray-200 hover:border-gray-300'
        ]"
        @click="handleSelect(product)"
      >
        <div class="aspect-square bg-gray-100">
          <img 
            :src="getProductThumbnail(product, { width: 200 })"
            :alt="product.title"
            class="w-full h-full object-cover"
            loading="lazy"
          />
        </div>
        <div class="p-2">
          <h4 class="text-sm font-medium text-gray-900 truncate">{{ product.title }}</h4>
          <p class="text-xs text-gray-500">{{ product.category }}</p>
          <p class="text-sm font-semibold text-gray-900 mt-1">${{ product.price }}</p>
        </div>
      </div>
    </div>

    <!-- Empty -->
    <div v-if="!loading && !error && filteredProducts.length === 0" class="py-8 text-center text-gray-500">
      <p>未找到相关产品</p>
    </div>
  </div>
</template>
