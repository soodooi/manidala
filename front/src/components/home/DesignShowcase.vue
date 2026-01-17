<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import type { Design } from '@/types/global'
import { getDesignThumbnail } from '@/services/designs'
import LoadingSpinner from '@/components/common/LoadingSpinner.vue'

interface Props {
  title?: string
  subtitle?: string
  limit?: number
  showViewAll?: boolean
  sortBy?: 'latest' | 'trending' | 'popular'
}

const props = withDefaults(defineProps<Props>(), {
  title: '设计师作品',
  subtitle: '探索创作者的独特设计，获取创作灵感',
  limit: 6,
  showViewAll: true,
  sortBy: 'latest'
})

const emit = defineEmits<{
  'design-click': [design: Design]
}>()

const designs = ref<Design[]>([])
const loading = ref(true)
const error = ref<string | null>(null)

// 模拟成品数据
const mockDesigns: Design[] = [
  {
    id: 1,
    artist_id: 1,
    factory_code: 'sds',
    product_id: 1,
    name: '星空曼陀罗',
    description: '治愈系星空曼陀罗设计',
    preview_image: 'https://images.unsplash.com/photo-1534796636912-3b95b3ab5986?w=600&q=80',
    thumbnail: 'https://images.unsplash.com/photo-1534796636912-3b95b3ab5986?w=400&q=80',
    price: 29.99,
    currency: 'USD',
    status: 1,
    sales_count: 45,
    views_count: 1234
  },
  {
    id: 2,
    artist_id: 2,
    factory_code: 'sds',
    product_id: 2,
    name: '水彩花卉',
    description: '清新水彩花卉图案',
    preview_image: 'https://images.unsplash.com/photo-1490750967868-58cb7506deed?w=600&q=80',
    thumbnail: 'https://images.unsplash.com/photo-1490750967868-58cb7506deed?w=400&q=80',
    price: 24.99,
    currency: 'USD',
    status: 1,
    sales_count: 67,
    views_count: 2345
  },
  {
    id: 3,
    artist_id: 3,
    factory_code: 'sds',
    product_id: 3,
    name: '几何抽象',
    description: '现代几何抽象艺术',
    preview_image: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600&q=80',
    thumbnail: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&q=80',
    price: 34.99,
    currency: 'USD',
    status: 1,
    sales_count: 23,
    views_count: 890
  },
  {
    id: 4,
    artist_id: 1,
    factory_code: 'sds',
    product_id: 4,
    name: '极简线条',
    description: '极简线条艺术设计',
    preview_image: 'https://images.unsplash.com/photo-1578321272176-b7bbc0679853?w=600&q=80',
    thumbnail: 'https://images.unsplash.com/photo-1578321272176-b7bbc0679853?w=400&q=80',
    price: 19.99,
    currency: 'USD',
    status: 1,
    sales_count: 89,
    views_count: 3456
  },
  {
    id: 5,
    artist_id: 4,
    factory_code: 'sds',
    product_id: 5,
    name: '波西米亚风格',
    description: '波西米亚风格图案',
    preview_image: 'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=600&q=80',
    thumbnail: 'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=400&q=80',
    price: 27.99,
    currency: 'USD',
    status: 1,
    sales_count: 34,
    views_count: 1567
  },
  {
    id: 6,
    artist_id: 2,
    factory_code: 'sds',
    product_id: 6,
    name: '复古花卉',
    description: '复古花卉图案设计',
    preview_image: 'https://images.unsplash.com/photo-1544816155-12df9643f363?w=600&q=80',
    thumbnail: 'https://images.unsplash.com/photo-1544816155-12df9643f363?w=400&q=80',
    price: 22.99,
    currency: 'USD',
    status: 1,
    sales_count: 56,
    views_count: 2134
  }
]

async function fetchDesigns() {
  loading.value = true
  try {
    // 模拟 API 调用
    await new Promise(resolve => setTimeout(resolve, 500))
    
    // 根据排序方式返回不同数据
    let sortedDesigns = [...mockDesigns]
    if (props.sortBy === 'trending') {
      sortedDesigns.sort((a, b) => b.views_count - a.views_count)
    } else if (props.sortBy === 'popular') {
      sortedDesigns.sort((a, b) => b.sales_count - a.sales_count)
    }
    
    designs.value = sortedDesigns.slice(0, props.limit)
  } catch (err: any) {
    error.value = err.message || '获取成品失败'
  } finally {
    loading.value = false
  }
}

function handleDesignClick(design: Design) {
  emit('design-click', design)
}

onMounted(() => {
  fetchDesigns()
})
</script>

<template>
  <section class="py-16 bg-white">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <!-- Section Header -->
      <div class="flex items-end justify-between mb-8">
        <div>
          <h2 class="text-3xl font-bold text-gray-900">{{ title }}</h2>
          <p class="mt-2 text-gray-600">{{ subtitle }}</p>
        </div>
        <RouterLink 
          v-if="showViewAll"
          to="/designs"
          class="hidden sm:flex items-center text-primary-600 hover:text-primary-700 font-medium"
        >
          查看全部
          <svg class="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
          </svg>
        </RouterLink>
      </div>

      <!-- Loading State -->
      <LoadingSpinner v-if="loading" text="加载设计中..." />

      <!-- Error State -->
      <div v-else-if="error" class="text-center py-12">
        <p class="text-red-500">{{ error }}</p>
        <button @click="fetchDesigns" class="btn btn-primary mt-4">
          重试
        </button>
      </div>

      <!-- Designs Grid -->
      <div v-else class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <RouterLink
          v-for="design in designs"
          :key="design.id"
          :to="`/designs/${design.id}`"
          class="group"
          @click="handleDesignClick(design)"
        >
          <div class="bg-gray-50 rounded-xl overflow-hidden shadow-sm group-hover:shadow-lg transition-all duration-300">
            <!-- Image -->
            <div class="aspect-[4/5] overflow-hidden bg-gray-100 relative">
              <img 
                :src="getDesignThumbnail(design, { width: 400 })"
                :alt="design.name"
                class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                loading="lazy"
              />
              <!-- Sales Badge -->
              <div class="absolute top-2 right-2 bg-black/60 text-white text-xs px-2 py-1 rounded-full">
                销量 {{ design.sales_count }}
              </div>
            </div>
            
            <!-- Info -->
            <div class="p-3">
              <h3 class="text-sm font-medium text-gray-900 truncate group-hover:text-primary-600 transition-colors">
                {{ design.name }}
              </h3>
              <p class="mt-1 text-xs text-gray-500 line-clamp-1">
                {{ design.description }}
              </p>
              <p v-if="design.price" class="mt-2 text-lg font-semibold text-gray-900">
                ${{ design.price }}
              </p>
            </div>
          </div>
        </RouterLink>
      </div>

      <!-- Mobile View All -->
      <div v-if="showViewAll" class="mt-8 sm:hidden">
        <RouterLink to="/designs" class="btn btn-outline w-full">
          查看全部设计
        </RouterLink>
      </div>
    </div>
  </section>
</template>
