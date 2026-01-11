<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex items-center justify-between">
      <div class="flex items-center space-x-4">
        <input
          v-model="search"
          type="text"
          placeholder="搜索客户..."
          class="input w-64"
        />
      </div>
      <div class="flex items-center space-x-3">
        <button class="btn btn-secondary" @click="handleSync">
          同步Shoplazza
        </button>
      </div>
    </div>

    <!-- Customers Table -->
    <div class="card overflow-hidden">
      <div class="overflow-x-auto">
        <table class="min-w-full">
          <thead>
            <tr class="bg-gray-50 border-b border-gray-200">
              <th class="table-header">客户</th>
              <th class="table-header">邮箱</th>
              <th class="table-header">订单数</th>
              <th class="table-header">消费总额</th>
              <th class="table-header">注册时间</th>
              <th class="table-header">操作</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100">
            <tr v-for="customer in customers" :key="customer.id" class="hover:bg-gray-50">
              <td class="table-cell">
                <div class="flex items-center">
                  <div class="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center mr-3">
                    <span class="text-sm font-medium text-primary-700">{{ customer.name[0] }}</span>
                  </div>
                  <span class="font-medium">{{ customer.name }}</span>
                </div>
              </td>
              <td class="table-cell text-gray-500">{{ customer.email }}</td>
              <td class="table-cell">{{ customer.ordersCount }}</td>
              <td class="table-cell font-medium">${{ customer.totalSpent }}</td>
              <td class="table-cell text-gray-500">{{ customer.createdAt }}</td>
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
          共 {{ total }} 位客户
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
const page = ref(1);
const limit = ref(20);
const total = ref(10000);

const totalPages = computed(() => Math.ceil(total.value / limit.value));

const customers = ref([
  {
    id: 1,
    name: '张三',
    email: 'zhang@example.com',
    ordersCount: 5,
    totalSpent: 299.95,
    createdAt: '2025-12-01',
  },
  {
    id: 2,
    name: '李四',
    email: 'li@example.com',
    ordersCount: 3,
    totalSpent: 149.97,
    createdAt: '2025-11-15',
  },
  {
    id: 3,
    name: '王五',
    email: 'wang@example.com',
    ordersCount: 8,
    totalSpent: 459.92,
    createdAt: '2025-10-20',
  },
]);

function handleSync() {
  console.log('Sync Shoplazza customers');
}
</script>
