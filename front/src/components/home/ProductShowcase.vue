<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import type { Product } from '@/types/global'
import { getProductThumbnail } from '@/services/products'
import LoadingSpinner from '@/components/common/LoadingSpinner.vue'

interface Props {
  title?: string
  subtitle?: string
  limit?: number
  showViewAll?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  title: '精选产品模板',
  subtitle: '探索我们的热门产品，适合个性化定制',
  limit: 6,
  showViewAll: true
})

const emit = defineEmits<{
  'product-click': [product: Product]
}>()

const products = ref<Product[]>([])
const loading = ref(true)
const error = ref<string | null>(null)

// 模拟产品数据（实际应从 API 获取）
const mockProducts: Product[] = [
  {
    id: 1,
    product_id: 'SDS001',
    factory_code: 'sds',
    title: '白色纯棉T恤',
    title_en: 'White Cotton T-Shirt',
    price: 24.99,
    currency: 'USD',
    category: 'T-Shirt',
    thumbnail: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400&q=80',
    status: 'active',
    sales_count: 156
  },
  {
    id: 2,
    product_id: 'SDS002',
    factory_code: 'sds',
    title: '经典马克杯',
    title_en: 'Classic Mug',
    price: 14.99,
    currency: 'USD',
    category: 'Mug',
    thumbnail: 'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=400&q=80',
    status: 'active',
    sales_count: 89
  },
  {
    id: 3,
    product_id: 'SDS003',
    factory_code: 'sds',
    title: 'A4艺术海报',
    title_en: 'A4 Art Poster',
    price: 19.99,
    currency: 'USD',
    category: 'Poster',
    thumbnail: 'https://images.unsplash.com/photo-1578321272176-b7bbc0679853?w=400&q=80',
    status: 'active',
    sales_count: 234
  },
  {
    id: 4,
    product_id: 'SDS004',
    factory_code: 'sds',
    title: 'iPhone手机壳',
    title_en: 'iPhone Case',
    price: 29.99,
    currency: 'USD',
    category: 'Phone Case',
    thumbnail: 'https://images.unsplash.com/photo-1601784551446-20c9e07cdbdb?w=400&q=80',
    status: 'active',
    sales_count: 167
  },
  {
    id: 5,
    product_id: 'SDS005',
    factory_code: 'sds',
    title: '帆布 tote 包',
    title_en: 'Canvas Tote Bag',
    price: 22.99,
    currency: 'USD',
    category: 'Tote Bag',
    thumbnail: 'https://images.unsplash.com/photo-1544816155-12df9643f363?w=400&q=80',
    status: 'active',
    sales_count: 98
  },
  {
    id: 6,
    product_id: 'SDS006',
    factory_code: 'sds',
    title: '陶瓷餐盘',
    title_en: 'Ceramic Plate',
    price: 34.99,
    currency: 'USD',
    category: 'Plate',
    thumbnail: 'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=400&q=80',
    status: 'active',
    sales_count: 76
  }
]

async function fetchProducts() {
  loading.value = true
  try {
    // 模拟 API 调用
    await new Promise(resolve => setTimeout(resolve, 500))
    products.value = mockProducts.slice(0, props.limit)
  } catch (err: any) {
    error.value = err.message || '获取产品失败'
  } finally {
    loading.value = false
  }
}

function handleProductClick(product: Product) {
  emit('product-click', product)
}

onMounted(() => {
  fetchProducts()
})
</script>

<template>
  <section class="py-16 bg-gray-50">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <!-- Section Header -->
      <div class="flex items-end justify-between mb-8">
        <div>
          <h2 class="text-3xl font-bold text-gray-900">{{ title }}</h2>
          <p class="mt-2 text-gray-600">{{ subtitle }}</p>
        </div>
        <RouterLink 
          v-if="showViewAll"
          to="/products"
          class="hidden sm:flex items-center text-primary-600 hover:text-primary-700 font-medium"
        >
          查看全部
          <svg class="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
          </svg>
        </RouterLink>
      </div>

      <!-- Loading State -->
      <LoadingSpinner v-if="loading" text="加载产品中..." />

      <!-- Error State -->
      <div v-else-if="error" class="text-center py-12">
        <p class="text-red-500">{{ error }}</p>
        <button @click="fetchProducts" class="btn btn-primary mt-4">
          重试
        </button>
      </div>

      <!-- Products Grid -->
      <div v-else class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <RouterLink
          v-for="product in products"
          :key="product.id"
          :to="`/products/${product.id}`"
          class="group"
          @click="handleProductClick(product)"
        >
          <div class="bg-white rounded-xl overflow-hidden shadow-sm group-hover:shadow-lg transition-all duration-300">
            <!-- Image -->
            <div class="aspect-square overflow-hidden bg-gray-100">
              <img 
                :src="getProductThumbnail(product, { width: 400 })"
                :alt="product.title"
                class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                loading="lazy"
              />
            </div>
            
            <!-- Info -->
            <div class="p-3">
              <h3 class="text-sm font-medium text-gray-900 truncate group-hover:text-primary-600 transition-colors">
                {{ product.title }}
              </h3>
              <p class="mt-1 text-sm text-gray-500">{{ product.category }}</p>
              <p class="mt-2 text-lg font-semibold text-gray-900">
                ${{ product.price }}
              </p>
            </div>
          </div>
        </RouterLink>
      </div>

      <!-- Mobile View All -->
      <div v-if="showViewAll" class="mt-8 sm:hidden">
        <RouterLink to="/products" class="btn btn-outline w-full">
          查看全部产品
        </RouterLink>
      </div>
    </div>
  </section>
</template>
