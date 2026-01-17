<script setup lang="ts">
import { RouterLink } from 'vue-router'

// 模拟产品数据
const products = ref([
  { id: 1, name: '简约印花纯棉T恤', category: 'T-Shirt', price: 18.99, image: 'https://picsum.photos/seed/pod21/500/680' },
  { id: 2, name: '星空图案马克杯', category: 'Mug', price: 11.99, image: 'https://picsum.photos/seed/pod22/500/520' },
  { id: 3, name: '抽象艺术装饰海报', category: 'Poster', price: 23.99, image: 'https://picsum.photos/seed/pod23/500/700' },
  { id: 4, name: '复古印花帆布袋', category: 'Tote Bag', price: 14.99, image: 'https://picsum.photos/seed/pod24/500/460' },
  { id: 5, name: '油画风手机壳', category: 'Phone Case', price: 15.99, image: 'https://picsum.photos/seed/pod25/500/580' },
  { id: 6, name: '几何印花抱枕', category: 'Cushion', price: 20.99, image: 'https://picsum.photos/seed/pod26/500/650' }
])

const categories = ['全部', 'T-Shirt', 'Mug', 'Poster', 'Phone Case', 'Tote Bag', '笔记本', '抱枕']
const activeCategory = ref('全部')

function filterByCategory(category: string) {
  activeCategory.value = category
}
</script>

<template>
  <div class="products-page" style="background-color: #f8f9fa; min-height: 100vh;">
    <!-- Header -->
    <div class="thin-border" style="padding: 16px 20px; background: #fff;">
      <h1 class="text-xl font-bold" style="color: #1a1b1f;">
        ManiDala<span style="color: #60a5fa;">POD</span>
      </h1>
    </div>

    <!-- Category Filter -->
    <div class="filter-bar thin-border" style="padding: 16px 20px; background: #fff; position: relative;">
      <button
        v-for="category in categories"
        :key="category"
        @click="filterByCategory(category)"
        class="filter-btn thin-border"
        :class="{ 'thin-border-active': activeCategory === category }"
        style="
          padding: 6px 14px;
          border-radius: 4px;
          background: transparent;
          color: #1a1b1f;
          font-size: 13px;
          cursor: pointer;
          transition: all 0.2s ease;
          margin: 0 4px 4px 0;
        "
      >
        {{ category }}
      </button>
    </div>

    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <!-- Products Grid - 瀑布流布局 -->
      <div 
        class="waterfall-grid"
        style="
          column-count: 1;
          column-gap: 16px;
          padding: 0 0 20px;
        "
      >
        <RouterLink
          v-for="product in products"
          :key="product.id"
          :to="`/products/${product.id}`"
          class="pod-item thin-border thin-border-hover"
          style="
            break-inside: avoid;
            margin-bottom: 16px;
            border-radius: 4px;
            overflow: hidden;
            transition: all 0.2s ease;
            background: #fff;
            display: block;
          "
        >
          <div class="aspect-square overflow-hidden bg-gray-100" style="aspect-ratio: auto;">
            <img 
              :src="product.image"
              :alt="product.name"
              class="w-full h-full object-cover"
              style="display: block;"
            />
          </div>
          <div class="pod-info" style="padding: 10px 12px;">
            <h3 class="pod-title" style="font-size: 14px; font-weight: 500; line-height: 1.4; margin-bottom: 4px; color: #1a1b1f;">
              {{ product.name }}
            </h3>
            <p class="pod-price" style="font-size: 15px; color: #60a5fa; font-weight: 600;">
              ${{ product.price }}
            </p>
          </div>
        </RouterLink>
      </div>

      <!-- Load More -->
      <div class="mt-12 text-center">
        <button class="btn btn-outline">
          加载更多
        </button>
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