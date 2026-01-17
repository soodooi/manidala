<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { RouterLink } from 'vue-router'
import DesignerCanvas from '@/components/designer/DesignerCanvas.vue'
import ImageMasonry from '@/components/common/ImageMasonry.vue'
import type { Image, Product } from '@/types/global'

// 模拟产品数据
const products = ref<Product[]>([
  { id: 1, title: '白色纯棉T恤', price: 24.99, category: 'T-Shirt', thumbnail: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=200&q=80' },
  { id: 2, title: '经典马克杯', price: 14.99, category: 'Mug', thumbnail: 'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=200&q=80' },
  { id: 3, title: 'A4艺术海报', price: 19.99, category: 'Poster', thumbnail: 'https://images.unsplash.com/photo-1578321272176-b7bbc0679853?w=200&q=80' },
  { id: 4, title: 'iPhone手机壳', price: 29.99, category: 'Phone Case', thumbnail: 'https://images.unsplash.com/photo-1601784551446-20c9e07cdbdb?w=200&q=80' }
])

// 模拟图片数据
const images = ref<Image[]>([
  { id: 1, type: 'design', url: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=200&q=80' },
  { id: 2, type: 'design', url: 'https://images.unsplash.com/photo-1578321272176-b7bbc0679853?w=200&q=80' },
  { id: 3, type: 'design', url: 'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=200&q=80' },
  { id: 4, type: 'design', url: 'https://images.unsplash.com/photo-1544816155-12df9643f363?w=200&q=80' },
  { id: 5, type: 'design', url: 'https://images.unsplash.com/photo-1601784551446-20c9e07cdbdb?w=200&q=80' },
  { id: 6, type: 'design', url: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=200&q=80' }
])

const activeTab = ref<'products' | 'images'>('products')
const selectedProduct = ref<Product | null>(null)
const searchQuery = ref('')

function selectProduct(product: Product) {
  selectedProduct.value = product
}

function handleCanvasSave(dataUrl: string) {
  console.log('Design saved:', dataUrl)
  alert('设计已保存！')
}

onMounted(() => {
  window.scrollTo(0, 0)
})
</script>

<template>
  <div class="designer-page pt-16">
    <div class="h-[calc(100vh-4rem)] flex">
      <!-- Left Panel: Products/Images -->
      <div class="w-80 bg-white border-r flex flex-col">
        <!-- Tabs -->
        <div class="flex border-b">
          <button
            @click="activeTab = 'products'"
            class="flex-1 py-3 text-sm font-medium transition-colors"
            :class="activeTab === 'products' ? 'text-primary-600 border-b-2 border-primary-600' : 'text-gray-500'"
          >
            产品
          </button>
          <button
            @click="activeTab = 'images'"
            class="flex-1 py-3 text-sm font-medium transition-colors"
            :class="activeTab === 'images' ? 'text-primary-600 border-b-2 border-primary-600' : 'text-gray-500'"
          >
            图片
          </button>
        </div>

        <!-- Search -->
        <div class="p-4 border-b">
          <input
            v-model="searchQuery"
            type="text"
            placeholder="搜索..."
            class="input"
          />
        </div>

        <!-- Content -->
        <div class="flex-1 overflow-y-auto p-4">
          <!-- Products -->
          <div v-if="activeTab === 'products'" class="space-y-3">
            <div
              v-for="product in products"
              :key="product.id"
              @click="selectProduct(product)"
              class="flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors"
              :class="selectedProduct?.id === product.id ? 'bg-primary-50 border border-primary-200' : 'hover:bg-gray-50'"
            >
              <img :src="product.thumbnail" :alt="product.title" class="w-16 h-16 rounded-lg object-cover" />
              <div class="flex-1 min-w-0">
                <h3 class="font-medium text-gray-900 truncate">{{ product.title }}</h3>
                <p class="text-sm text-gray-500">{{ product.category }}</p>
                <p class="text-sm font-semibold text-gray-900">${{ product.price }}</p>
              </div>
            </div>
          </div>

          <!-- Images -->
          <div v-else class="grid grid-cols-2 gap-2">
            <img
              v-for="image in images"
              :key="image.id"
              :src="image.url"
              :alt="`Image ${image.id}`"
              class="w-full aspect-square rounded-lg object-cover cursor-pointer hover:opacity-80 transition-opacity"
            />
          </div>
        </div>
      </div>

      <!-- Center: Canvas -->
      <div class="flex-1 p-4 bg-gray-100">
        <DesignerCanvas @save="handleCanvasSave" />
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { ref } from 'vue'
export default {
  setup() {
    return {}
  }
}
</script>
