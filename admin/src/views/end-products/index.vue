<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex items-center justify-between">
      <div class="flex items-center space-x-4">
        <input
          v-model="search"
          type="text"
          placeholder="搜索成品..."
          class="input w-64"
        />
        <select v-model="status" class="input w-32">
          <option value="">全部状态</option>
          <option value="0">待审核</option>
          <option value="1">已上架</option>
          <option value="2">已下架</option>
        </select>
        <select v-model="designer" class="input w-32">
          <option value="">全部设计师</option>
          <option value="1">设计师A</option>
          <option value="2">设计师B</option>
          <option value="3">设计师C</option>
        </select>
      </div>
      <div class="flex items-center space-x-3">
        <button class="btn btn-primary">
          + 添加成品
        </button>
      </div>
    </div>

    <!-- Finished Products Grid -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      <div
        v-for="product in endProducts"
        :key="product.id"
        class="card overflow-hidden hover:shadow-lg transition-shadow"
      >
        <div class="relative">
          <img
            :src="product.thumbnail"
            :alt="product.name"
            class="w-full h-48 object-cover"
          />
          <span
            class="absolute top-2 right-2 px-2 py-1 text-xs font-medium rounded-full"
            :class="{
              'bg-yellow-100 text-yellow-800': product.status === 0,
              'bg-green-100 text-green-800': product.status === 1,
              'bg-red-100 text-red-800': product.status === 2,
            }"
          >
            {{ product.statusText }}
          </span>
        </div>
        <div class="p-4">
          <h3 class="font-medium text-gray-900 mb-1">{{ product.name }}</h3>
          <p class="text-sm text-gray-500 mb-2">设计师: {{ product.designer }}</p>
          <p class="text-sm text-gray-500 mb-2">关联产品: {{ product.baseProduct }}</p>
          <div class="flex items-center justify-between mb-3">
            <span class="text-lg font-medium text-primary-600">¥{{ product.price }}</span>
            <span class="text-sm text-gray-500">销量: {{ product.salesCount }}</span>
          </div>
          <div class="flex items-center justify-between pt-3 border-t border-gray-100">
            <button class="text-primary-600 hover:text-primary-700 text-sm">
              编辑
            </button>
            <button
              v-if="product.status === 1"
              class="text-gray-600 hover:text-gray-700 text-sm"
            >
              下架
            </button>
            <button
              v-else
              class="text-green-600 hover:text-green-700 text-sm"
            >
              上架
            </button>
            <button class="text-red-600 hover:text-red-700 text-sm">
              删除
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Pagination -->
    <div class="card px-6 py-4 flex items-center justify-between">
      <div class="text-sm text-gray-500">
        共 {{ total }} 条记录
      </div>
      <div class="flex items-center space-x-2">
        <button
          class="btn btn-secondary px-2"
          :disabled="page === 1"
          @click="page--"
        >
          上一页
        </button>
        <span class="text-sm text-gray-600">
          第 {{ page }} / {{ totalPages }} 页
        </span>
        <button
          class="btn btn-secondary px-2"
          :disabled="page === totalPages"
          @click="page++"
        >
          下一页
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';

const search = ref('');
const status = ref('');
const designer = ref('');
const page = ref(1);
const limit = ref(20);
const total = ref(50);

const totalPages = computed(() => Math.ceil(total.value / limit.value));

const endProducts = ref([
  {
    id: 1,
    name: '曼陀罗图案T恤-蓝色',
    designer: '设计师A',
    baseProduct: '基础圆领T恤',
    price: 59.99,
    salesCount: 25,
    status: 1,
    statusText: '已上架',
    thumbnail: 'https://via.placeholder.com/300x200',
  },
  {
    id: 2,
    name: '冥想卫衣-金色',
    designer: '设计师B',
    baseProduct: '加绒连帽卫衣',
    price: 129.99,
    salesCount: 18,
    status: 1,
    statusText: '已上架',
    thumbnail: 'https://via.placeholder.com/300x200',
  },
  {
    id: 3,
    name: '能量水晶手机壳',
    designer: '设计师C',
    baseProduct: 'iPhone 15手机壳',
    price: 39.99,
    salesCount: 42,
    status: 0,
    statusText: '待审核',
    thumbnail: 'https://via.placeholder.com/300x200',
  },
  {
    id: 4,
    name: '禅意托特包',
    designer: '设计师A',
    baseProduct: '帆布托特包',
    price: 49.99,
    salesCount: 15,
    status: 2,
    statusText: '已下架',
    thumbnail: 'https://via.placeholder.com/300x200',
  },
]);
</script>
