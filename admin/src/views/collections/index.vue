<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex items-center justify-between">
      <div class="flex items-center space-x-4">
        <input
          v-model="search"
          type="text"
          placeholder="搜索集合..."
          class="input w-64"
        />
      </div>
      <button class="btn btn-primary">
        + 创建集合
      </button>
    </div>

    <!-- Collections Grid -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      <div v-for="collection in collections" :key="collection.id" class="card overflow-hidden">
        <div class="h-40 bg-gray-100">
          <img
            :src="collection.cover"
            :alt="collection.name"
            class="w-full h-full object-cover"
          />
        </div>
        <div class="p-4">
          <h3 class="font-medium text-gray-900">{{ collection.name }}</h3>
          <p class="text-sm text-gray-500 mt-1">{{ collection.description }}</p>
          <div class="flex items-center justify-between mt-4">
            <span class="text-sm text-gray-500">{{ collection.productsCount }} 个产品</span>
            <div class="flex items-center space-x-2">
              <button class="text-sm text-primary-600 hover:text-primary-700">编辑</button>
              <button class="text-sm text-red-600 hover:text-red-700">删除</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';

const search = ref('');

const collections = ref([
  {
    id: 1,
    name: '曼陀罗系列',
    description: '曼陀罗图案的T恤和卫衣',
    cover: 'https://via.placeholder.com/300x160',
    productsCount: 15,
  },
  {
    id: 2,
    name: '冥想系列',
    description: '冥想主题的瑜伽垫和配饰',
    cover: 'https://via.placeholder.com/300x160',
    productsCount: 8,
  },
  {
    id: 3,
    name: '水晶系列',
    description: '水晶能量主题的首饰',
    cover: 'https://via.placeholder.com/300x160',
    productsCount: 12,
  },
]);
</script>
