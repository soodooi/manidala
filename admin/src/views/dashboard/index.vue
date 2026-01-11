<template>
  <div class="space-y-6">
    <!-- Stats Cards -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      <div v-for="stat in stats" :key="stat.label" class="card p-6">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm font-medium text-gray-500">{{ stat.label }}</p>
            <p class="text-2xl font-bold text-gray-900 mt-1">{{ stat.value }}</p>
          </div>
          <div
            class="w-12 h-12 rounded-full flex items-center justify-center"
            :class="stat.bgColor"
          >
            <span class="text-xl">{{ stat.icon }}</span>
          </div>
        </div>
        <div class="mt-4 flex items-center text-sm">
          <span :class="stat.changeType === 'up' ? 'text-green-600' : 'text-red-600'">
            {{ stat.change }}
          </span>
          <span class="text-gray-500 ml-2">较昨日</span>
        </div>
      </div>
    </div>

    <!-- Charts Section -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <!-- Sales Chart -->
      <div class="card p-6">
        <h3 class="text-lg font-medium text-gray-900 mb-4">销售趋势</h3>
        <div class="h-64 bg-gray-50 rounded-lg flex items-center justify-center">
          <p class="text-gray-500">销售图表（待集成图表库）</p>
        </div>
      </div>

      <!-- Recent Orders -->
      <div class="card p-6">
        <h3 class="text-lg font-medium text-gray-900 mb-4">最近订单</h3>
        <div class="space-y-4">
          <div
            v-for="order in recentOrders"
            :key="order.id"
            class="flex items-center justify-between py-3 border-b border-gray-100 last:border-0"
          >
            <div class="flex items-center">
              <div class="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center mr-3">
                <span class="text-sm font-medium">{{ order.customer[0] }}</span>
              </div>
              <div>
                <p class="text-sm font-medium text-gray-900">{{ order.customer }}</p>
                <p class="text-xs text-gray-500">{{ order.time }}</p>
              </div>
            </div>
            <div class="text-right">
              <p class="text-sm font-medium text-gray-900">${{ order.amount }}</p>
              <span
                class="inline-flex px-2 py-1 text-xs font-medium rounded-full"
                :class="{
                  'bg-yellow-100 text-yellow-800': order.status === 'pending',
                  'bg-green-100 text-green-800': order.status === 'paid',
                  'bg-blue-100 text-blue-800': order.status === 'shipped',
                }"
              >
                {{ order.statusText }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Top Products -->
    <div class="card p-6">
      <div class="flex items-center justify-between mb-4">
        <h3 class="text-lg font-medium text-gray-900">热销产品</h3>
        <router-link to="/products" class="text-sm text-primary-600 hover:text-primary-700">
          查看全部 →
        </router-link>
      </div>
      <div class="overflow-x-auto">
        <table class="min-w-full">
          <thead>
            <tr class="border-b border-gray-200">
              <th class="table-header">产品</th>
              <th class="table-header">价格</th>
              <th class="table-header">销量</th>
              <th class="table-header">浏览量</th>
              <th class="table-header">状态</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100">
            <tr v-for="product in topProducts" :key="product.id">
              <td class="table-cell">
                <div class="flex items-center">
                  <img
                    :src="product.thumbnail"
                    :alt="product.name"
                    class="w-10 h-10 rounded-lg object-cover mr-3"
                  />
                  <span class="font-medium">{{ product.name }}</span>
                </div>
              </td>
              <td class="table-cell">${{ product.price }}</td>
              <td class="table-cell">{{ product.sales }}</td>
              <td class="table-cell">{{ product.views }}</td>
              <td class="table-cell">
                <span
                  class="inline-flex px-2 py-1 text-xs font-medium rounded-full bg-green-100 text-green-800"
                >
                  已上架
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';

const stats = ref([
  {
    label: '总产品数',
    value: '1,234',
    icon: '📦',
    change: '+12%',
    changeType: 'up',
    bgColor: 'bg-blue-100',
  },
  {
    label: '今日订单',
    value: '56',
    icon: '🛒',
    change: '+8%',
    changeType: 'up',
    bgColor: 'bg-green-100',
  },
  {
    label: '总客户数',
    value: '8,765',
    icon: '👥',
    change: '+23%',
    changeType: 'up',
    bgColor: 'bg-purple-100',
  },
  {
    label: '今日营收',
    value: '$5,234',
    icon: '💰',
    change: '-3%',
    changeType: 'down',
    bgColor: 'bg-yellow-100',
  },
]);

const recentOrders = ref([
  {
    id: 1,
    customer: '张三',
    amount: 59.98,
    status: 'paid',
    statusText: '已支付',
    time: '10分钟前',
  },
  {
    id: 2,
    customer: '李四',
    amount: 29.99,
    status: 'pending',
    statusText: '待支付',
    time: '25分钟前',
  },
  {
    id: 3,
    customer: '王五',
    amount: 89.97,
    status: 'shipped',
    statusText: '已发货',
    time: '1小时前',
  },
]);

const topProducts = ref([
  {
    id: 1,
    name: '曼陀罗精神T恤',
    price: 29.99,
    sales: 100,
    views: 1000,
    thumbnail: 'https://via.placeholder.com/40',
  },
  {
    id: 2,
    name: '冥想瑜伽垫',
    price: 49.99,
    sales: 85,
    views: 850,
    thumbnail: 'https://via.placeholder.com/40',
  },
  {
    id: 3,
    name: '能量水晶手链',
    price: 19.99,
    sales: 72,
    views: 720,
    thumbnail: 'https://via.placeholder.com/40',
  },
]);
</script>
