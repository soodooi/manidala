<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex items-center justify-between">
      <div class="flex items-center space-x-4">
        <router-link to="/products" class="text-gray-400 hover:text-gray-600">
          ← 返回
        </router-link>
        <h1 class="text-2xl font-bold text-gray-900">产品详情</h1>
      </div>
      <div class="flex items-center space-x-3">
        <button class="btn btn-secondary">编辑</button>
        <button class="btn btn-primary">同步</button>
      </div>
    </div>

    <!-- Product Info -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <!-- Main Info -->
      <div class="lg:col-span-2 space-y-6">
        <div class="card p-6">
          <h3 class="text-lg font-medium mb-4">基本信息</h3>
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="label">产品名称</label>
              <p class="text-gray-900">曼陀罗精神T恤</p>
            </div>
            <div>
              <label class="label">分类</label>
              <p class="text-gray-900">T恤</p>
            </div>
            <div>
              <label class="label">成本价</label>
              <p class="text-gray-900">$25.00</p>
            </div>
            <div>
              <label class="label">销售价</label>
              <p class="text-gray-900">$29.99</p>
            </div>
            <div class="col-span-2">
              <label class="label">产品描述</label>
              <p class="text-gray-900">高品质纯棉T恤，舒适透气，适合日常穿着。</p>
            </div>
          </div>
        </div>

        <!-- Variants -->
        <div class="card p-6">
          <h3 class="text-lg font-medium mb-4">规格变体</h3>
          <div class="overflow-x-auto">
            <table class="min-w-full">
              <thead>
                <tr class="border-b border-gray-200">
                  <th class="table-header">规格</th>
                  <th class="table-header">价格</th>
                  <th class="table-header">库存</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-gray-100">
                <tr v-for="variant in variants" :key="variant.id">
                  <td class="table-cell">{{ variant.name }}</td>
                  <td class="table-cell">${{ variant.price }}</td>
                  <td class="table-cell">{{ variant.stock }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Images -->
        <div class="card p-6">
          <h3 class="text-lg font-medium mb-4">产品图片</h3>
          <div class="grid grid-cols-4 gap-4">
            <img
              v-for="(img, index) in images"
              :key="index"
              :src="img"
              class="w-full h-24 object-cover rounded-lg"
            />
          </div>
        </div>
      </div>

      <!-- Sidebar -->
      <div class="space-y-6">
        <!-- Status -->
        <div class="card p-6">
          <h3 class="text-lg font-medium mb-4">状态</h3>
          <div class="space-y-4">
            <div class="flex items-center justify-between">
              <span class="text-gray-500">状态</span>
              <span class="px-2 py-1 text-xs font-medium rounded-full bg-green-100 text-green-800">
                已上架
              </span>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-gray-500">销量</span>
              <span class="font-medium">100</span>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-gray-500">浏览量</span>
              <span class="font-medium">1,000</span>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-gray-500">创建时间</span>
              <span class="text-sm">2026-01-11</span>
            </div>
          </div>
        </div>

        <!-- Tags -->
        <div class="card p-6">
          <h3 class="text-lg font-medium mb-4">标签</h3>
          <div class="flex flex-wrap gap-2">
            <span class="px-2 py-1 text-xs bg-gray-100 text-gray-700 rounded">曼陀罗</span>
            <span class="px-2 py-1 text-xs bg-gray-100 text-gray-700 rounded">精神</span>
            <span class="px-2 py-1 text-xs bg-gray-100 text-gray-700 rounded">印花</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';

const variants = ref([
  { id: 1, name: 'S码/白色', price: 29.99, stock: 50 },
  { id: 2, name: 'M码/白色', price: 29.99, stock: 100 },
  { id: 3, name: 'L码/白色', price: 29.99, stock: 80 },
]);

const images = ref([
  'https://via.placeholder.com/100',
  'https://via.placeholder.com/100',
  'https://via.placeholder.com/100',
]);
</script>
