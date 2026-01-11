<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex items-center justify-between">
      <div class="flex items-center space-x-4">
        <input
          v-model="search"
          type="text"
          placeholder="搜索订单号/客户..."
          class="input w-64"
        />
        <select v-model="status" class="input w-32">
          <option value="">全部状态</option>
          <option value="pending">待支付</option>
          <option value="paid">已支付</option>
          <option value="shipped">已发货</option>
          <option value="delivered">已送达</option>
          <option value="cancelled">已取消</option>
        </select>
        <input v-model="startDate" type="date" class="input w-40" />
        <span class="text-gray-500">至</span>
        <input v-model="endDate" type="date" class="input w-40" />
      </div>
      <button class="btn btn-secondary">
        导出订单
      </button>
    </div>

    <!-- Orders Table -->
    <div class="card overflow-hidden">
      <div class="overflow-x-auto">
        <table class="min-w-full">
          <thead>
            <tr class="bg-gray-50 border-b border-gray-200">
              <th class="table-header">订单号</th>
              <th class="table-header">客户</th>
              <th class="table-header">商品数</th>
              <th class="table-header">金额</th>
              <th class="table-header">状态</th>
              <th class="table-header">创建时间</th>
              <th class="table-header">操作</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100">
            <tr v-for="order in orders" :key="order.id" class="hover:bg-gray-50">
              <td class="table-cell font-mono text-sm">{{ order.orderNumber }}</td>
              <td class="table-cell">
                <div>
                  <p class="font-medium">{{ order.customer.name }}</p>
                  <p class="text-xs text-gray-500">{{ order.customer.email }}</p>
                </div>
              </td>
              <td class="table-cell">{{ order.itemsCount }}</td>
              <td class="table-cell font-medium">${{ order.total }}</td>
              <td class="table-cell">
                <span
                  class="inline-flex px-2 py-1 text-xs font-medium rounded-full"
                  :class="{
                    'bg-yellow-100 text-yellow-800': order.status === 'pending',
                    'bg-green-100 text-green-800': order.status === 'paid',
                    'bg-blue-100 text-blue-800': order.status === 'shipped',
                    'bg-gray-100 text-gray-800': order.status === 'delivered' || order.status === 'cancelled',
                  }"
                >
                  {{ order.statusText }}
                </span>
              </td>
              <td class="table-cell text-gray-500">{{ order.createdAt }}</td>
              <td class="table-cell">
                <button class="text-primary-600 hover:text-primary-700 text-sm">
                  查看详情
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div class="px-6 py-4 border-t border-gray-200 flex items-center justify-between">
        <div class="text-sm text-gray-500">
          共 {{ total }} 条订单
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
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';

const search = ref('');
const status = ref('');
const startDate = ref('');
const endDate = ref('');
const page = ref(1);
const limit = ref(20);
const total = ref(500);

const totalPages = computed(() => Math.ceil(total.value / limit.value));

const orders = ref([
  {
    id: 1001,
    orderNumber: 'MND-20260111-001',
    customer: {
      name: '张三',
      email: 'zhang@example.com',
    },
    total: 59.98,
    itemsCount: 2,
    status: 'paid',
    statusText: '已支付',
    createdAt: '2026-01-11 10:00',
  },
  {
    id: 1002,
    orderNumber: 'MND-20260111-002',
    customer: {
      name: '李四',
      email: 'li@example.com',
    },
    total: 29.99,
    itemsCount: 1,
    status: 'pending',
    statusText: '待支付',
    createdAt: '2026-01-11 09:30',
  },
  {
    id: 1003,
    orderNumber: 'MND-20260111-003',
    customer: {
      name: '王五',
      email: 'wang@example.com',
    },
    total: 89.97,
    itemsCount: 3,
    status: 'shipped',
    statusText: '已发货',
    createdAt: '2026-01-11 08:15',
  },
]);
</script>
