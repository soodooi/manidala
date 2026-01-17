<script setup lang="ts">
import { onMounted, ref } from 'vue'
import HeroBanner from '@/components/home/HeroBanner.vue'
import ProductShowcase from '@/components/home/ProductShowcase.vue'
import DesignShowcase from '@/components/home/DesignShowcase.vue'
import ImageMasonry from '@/components/common/ImageMasonry.vue'
import type { Image, Product, Design } from '@/types/global'
import { getImages } from '@/services/images'

const inspirationImages = ref<Image[]>([])
const loadingImages = ref(true)

async function fetchInspirationImages() {
  loadingImages.value = true
  try {
    const response = await getImages({ limit: 20 })
    if (response.data && response.data.length > 0) {
      inspirationImages.value = response.data
    } else {
      // Fallback to mock data if no images
      inspirationImages.value = getMockImages()
    }
  } catch (error) {
    console.warn('Failed to fetch images, using mock data')
    inspirationImages.value = getMockImages()
  } finally {
    loadingImages.value = false
  }
}

function getMockImages(): Image[] {
  return [
    { id: 1, type: 'design', url: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&q=80', thumbnail: '' },
    { id: 2, type: 'design', url: 'https://images.unsplash.com/photo-1578321272176-b7bbc0679853?w=400&q=80', thumbnail: '' },
    { id: 3, type: 'design', url: 'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=400&q=80', thumbnail: '' },
    { id: 4, type: 'design', url: 'https://images.unsplash.com/photo-1544816155-12df9643f363?w=400&q=80', thumbnail: '' },
    { id: 5, type: 'design', url: 'https://images.unsplash.com/photo-1601784551446-20c9e07cdbdb?w=400&q=80', thumbnail: '' },
    { id: 6, type: 'design', url: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400&q=80', thumbnail: '' },
    { id: 7, type: 'design', url: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&q=80', thumbnail: '' },
    { id: 8, type: 'design', url: 'https://images.unsplash.com/photo-1578321272176-b7bbc0679853?w=400&q=80', thumbnail: '' }
  ]
}

async function handleImageClick(image: Image, index: number) {
  console.log('Image clicked:', image, index)
}

function handleLoadMore() {
  console.log('Load more images')
}

function handleProductClick(product: Product) {
  console.log('Product clicked:', product)
}

function handleDesignClick(design: Design) {
  console.log('Design clicked:', design)
}

onMounted(() => {
  // 页面加载后滚动到顶部
  window.scrollTo(0, 0)
  // 获取推荐图片
  fetchInspirationImages()
})
</script>

<template>
  <div class="home-page">
    <!-- Hero Banner -->
    <HeroBanner />

    <!-- Product Showcase -->
    <ProductShowcase 
      title="精选产品模板"
      subtitle="探索我们的热门产品，适合个性化定制"
      :limit="6"
      @product-click="handleProductClick"
    />

    <!-- Design Showcase (成品展示) -->
    <DesignShowcase
      title="设计师作品"
      subtitle="探索创作者的独特设计，获取创作灵感"
      :limit="6"
      sortBy="trending"
      @design-click="handleDesignClick"
    />

    <!-- Design Inspiration -->
    <section class="py-16">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="text-center mb-8">
          <h2 class="text-3xl font-bold text-gray-900">设计灵感</h2>
          <p class="mt-2 text-gray-600">浏览我们的设计师作品，获取创作灵感</p>
        </div>

        <!-- Image Masonary -->
        <ImageMasonry 
          :images="inspirationImages"
          :columns="4"
          :gap="16"
          :loading="loadingImages"
          @click="handleImageClick"
          @load-more="handleLoadMore"
        />

        <!-- View All Button -->
        <div class="mt-8 text-center">
          <RouterLink to="/images" class="btn btn-outline">
            浏览更多灵感
          </RouterLink>
        </div>
      </div>
    </section>

    <!-- Features Section -->
    <section class="py-16 bg-white">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="text-center mb-12">
          <h2 class="text-3xl font-bold text-gray-900">为什么选择 ManiDala</h2>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-8">
          <!-- Feature 1 -->
          <div class="text-center">
            <div class="w-16 h-16 mx-auto bg-primary-100 rounded-2xl flex items-center justify-center mb-4">
              <svg class="w-8 h-8 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
              </svg>
            </div>
            <h3 class="text-xl font-semibold text-gray-900 mb-2">个性化设计</h3>
            <p class="text-gray-600">使用我们的在线设计工具，轻松创建独一无二的个性化产品</p>
          </div>

          <!-- Feature 2 -->
          <div class="text-center">
            <div class="w-16 h-16 mx-auto bg-primary-100 rounded-2xl flex items-center justify-center mb-4">
              <svg class="w-8 h-8 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
              </svg>
            </div>
            <h3 class="text-xl font-semibold text-gray-900 mb-2">高品质印刷</h3>
            <p class="text-gray-600">采用先进的印刷技术，确保每一件产品都色彩鲜艳、持久耐用</p>
          </div>

          <!-- Feature 3 -->
          <div class="text-center">
            <div class="w-16 h-16 mx-auto bg-primary-100 rounded-2xl flex items-center justify-center mb-4">
              <svg class="w-8 h-8 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
              </svg>
            </div>
            <h3 class="text-xl font-semibold text-gray-900 mb-2">安全支付</h3>
            <p class="text-gray-600">支持多种支付方式，交易安全有保障</p>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
