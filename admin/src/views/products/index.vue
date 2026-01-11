<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex items-center justify-between">
      <div class="flex items-center space-x-4">
        <input
          v-model="search"
          type="text"
          placeholder="搜索产品..."
          class="input w-64"
        />
        <select v-model="status" class="input w-32">
          <option value="">全部状态</option>
          <option value="0">草稿</option>
          <option value="1">已上架</option>
          <option value="2">已下架</option>
        </select>
        <select v-model="category" class="input w-32">
          <option value="">全部分类</option>
          <option value="1">T恤</option>
          <option value="2">卫衣</option>
          <option value="3">背包</option>
        </select>
      </div>
      <div class="flex items-center space-x-3">
        <button class="btn btn-secondary" @click="handleSync">
          同步SDS
        </button>
        <button class="btn btn-primary">
          + 添加产品
        </button>
      </div>
    </div>

    <!-- Products Table -->
    <div class="card overflow-hidden">
      <div class="overflow-x-auto">
        <table class="min-w-full">
          <thead>
            <tr class="bg-gray-50 border-b border-gray-200">
              <th class="table-header">
                <input type="checkbox" class="rounded border-gray-300" />
              </th>
              <th class="table-header">产品</th>
              <th class="table-header">分类</th>
              <th class="table-header">价格</th>
              <th class="table-header">销量</th>
              <th class="table-header">状态</th>
              <th class="table-header">操作</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100">
            <tr v-for="product in products" :key="product.id" class="hover:bg-gray-50">
              <td class="table-cell">
                <input type="checkbox" class="rounded border-gray-300" />
              </td>
              <td class="table-cell">
                <div class="flex items-center">
                  <img
                    :src="product.thumbnail"
                    :alt="product.name"
                    class="w-12 h-12 rounded-lg object-cover mr-3"
                  />
                  <div>
                    <p class="font-medium text-gray-900">{{ product.name }}</p>
                    <p class="text-xs text-gray-500">ID: {{ product.id }}</p>
                  </div>
                </div>
              </td>
              <td class="table-cell">{{ product.category }}</td>
              <td class="table-cell">${{ product.price }}</td>
              <td class="table-cell">{{ product.salesCount }}</td>
              <td class="table-cell">
                <span
                  class="inline-flex px-2 py-1 text-xs font-medium rounded-full"
                  :class="{
                    'bg-gray-100 text-gray-800': product.status === 0,
                    'bg-green-100 text-green-800': product.status === 1,
                    'bg-red-100 text-red-800': product.status === 2,
                  }"
                >
                  {{ product.statusText }}
                </span>
              </td>
              <td class="table-cell">
                <div class="flex items-center space-x-2">
                  <router-link
                    :to="`/products/${product.id}`"
                    class="text-primary-600 hover:text-primary-700 text-sm"
                  >
                    查看
                  </router-link>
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
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div class="px-6 py-4 border-t border-gray-200 flex items-center justify-between">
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

    <!-- Sync Dialog -->
    <div v-if="showSyncDialog" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div class="bg-white rounded-lg p-6 w-96">
        <h3 class="text-lg font-medium mb-4">同步SDS产品库</h3>
        <div class="space-y-4">
          <div>
            <label class="label">起始页码</label>
            <input v-model.number="syncForm.page" type="number" class="input" min="1" />
          </div>
          <div>
            <label class="label">每页数量</label>
            <input v-model.number="syncForm.limit" type="number" class="input" min="1" max="100" />
          </div>
        </div>
        <div class="mt-6 flex justify-end space-x-3">
          <button class="btn btn-secondary" @click="showSyncDialog = false">取消</button>
          <button class="btn btn-primary" @click="handleSyncConfirm">开始同步</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';

const search = ref('');
const status = ref('');
const category = ref('');
const page = ref(1);
const limit = ref(20);
const total = ref(100);
const showSyncDialog = ref(false);
const syncForm = ref({ page: 1, limit: 50 });

const totalPages = computed(() => Math.ceil(total.value / limit.value));

const products = ref([
  {
    id: 1,
    name: '曼陀罗精神T恤',
    category: 'T恤',
    price: 29.99,
    salesCount: 100,
    status: 1,
    statusText: '已上架',
    thumbnail: 'https://via.placeholder.com/48',
  },
  {
    id: 2,
    name: '冥想瑜伽垫',
    category: '瑜伽',
    price: 49.99,
    salesCount: 85,
    status: 1,
    statusText: '已上架',
    thumbnail: 'https://via.placeholder.com/48',
  },
  {
    id: 3,
    name: '能量水晶手链',
    category: '配饰',
    price: 19.99,
    salesCount: 72,
    status: 0,
    statusText: '草稿',
    thumbnail: 'https://via.placeholder.com/48',
  },
]);

function handleSync() {
  showSyncDialog.value = true;
}

function handleSyncConfirm() {
  console.log('Sync:', syncForm.value);
  showSyncDialog.value = false;
}
</script>
