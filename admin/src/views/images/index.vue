<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex items-center justify-between">
      <div class="flex items-center space-x-4">
        <input
          v-model="search"
          type="text"
          placeholder="搜索图片..."
          class="input w-64"
        />
        <select v-model="category" class="input w-32">
          <option value="">全部分类</option>
          <option value="product">产品图</option>
          <option value="design">设计图</option>
          <option value="banner">横幅</option>
        </select>
      </div>
      <button class="btn btn-primary">
        + 上传图片
      </button>
    </div>

    <!-- Images Grid -->
    <div class="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
      <div
        v-for="image in images"
        :key="image.id"
        class="relative group aspect-square bg-gray-100 rounded-lg overflow-hidden"
      >
        <img
          :src="image.url"
          :alt="image.name"
          class="w-full h-full object-cover"
        />
        <div class="absolute inset-0 bg-black bg-opacity-50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center space-x-2">
          <button class="p-1 text-white hover:text-primary-300">
            查看
          </button>
          <button class="p-1 text-white hover:text-red-300">
            删除
          </button>
        </div>
        <div class="absolute bottom-0 left-0 right-0 px-2 py-1 bg-gradient-to-t from-black to-transparent">
          <p class="text-xs text-white truncate">{{ image.name }}</p>
        </div>
      </div>
    </div>

    <!-- Pagination -->
    <div class="flex items-center justify-between">
      <div class="text-sm text-gray-500">
        共 {{ total }} 张图片
      </div>
      <div class="flex items-center space-x-2">
        <button class="btn btn-secondary px-2" :disabled="page === 1" @click="page--">
          上一页
        </button>
        <span class="text-sm text-gray-600">
          第 {{ page }} / {{ totalPages }} 页
        </span>
        <button class="btn btn-secondary px-2" :disabled="page === totalPages" @click="page++">
          下一页
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';

const search = ref('');
const category = ref('');
const page = ref(1);
const limit = ref(24);
const total = ref(120);

const totalPages = computed(() => Math.ceil(total.value / limit.value));

const images = ref([
  { id: 1, name: 't-shirt-front', url: 'https://via.placeholder.com/150' },
  { id: 2, name: 't-shirt-back', url: 'https://via.placeholder.com/150' },
  { id: 3, name: 'yoga-mat', url: 'https://via.placeholder.com/150' },
  { id: 4, name: 'bracelet-1', url: 'https://via.placeholder.com/150' },
  { id: 5, name: 'banner-1', url: 'https://via.placeholder.com/150' },
  { id: 6, name: 'design-1', url: 'https://via.placeholder.com/150' },
]);
</script>
