<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex items-center justify-between">
      <div class="flex items-center gap-4">
        <div class="relative">
          <Icon name="search" size="sm" color="muted" class="absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            v-model="search"
            type="text"
            placeholder="搜索成品..."
            class="input pl-10 w-64"
          />
        </div>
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
      <div class="flex items-center gap-3">
        <button 
          class="btn btn-secondary"
          :disabled="syncing"
          @click="showSyncDialog = true"
        >
          <Icon name="refresh-cw" size="sm" :class="{ 'animate-spin': syncing }" />
          同步Shoplazza
        </button>
        <button class="btn btn-primary">
          <Icon name="plus" size="sm" />
          添加成品
        </button>
      </div>
    </div>

    <!-- Sync Status Banner -->
    <div v-if="syncStatus.lastSyncAt" class="glass-card p-4 rounded-xl flex items-center justify-between">
      <div class="flex items-center gap-3">
        <div class="w-10 h-10 rounded-xl bg-green-100 flex items-center justify-center">
          <Icon name="check" size="md" color="primary" />
        </div>
        <div>
          <p class="text-sm font-medium text-slate-700">
            最后同步: {{ formatDate(syncStatus.lastSyncAt) }}
          </p>
          <p class="text-xs text-slate-500">
            已同步 {{ syncStatus.syncedProducts }} / {{ syncStatus.totalProducts }} 个成品
          </p>
        </div>
      </div>
      <div class="w-48 h-2 bg-slate-100 rounded-full overflow-hidden">
        <div 
          class="h-full bg-gradient-to-r from-primary-500 to-primary-600 rounded-full transition-all duration-500"
          :style="{ width: syncProgress + '%' }"
        />
      </div>
    </div>

    <!-- End Products Grid -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      <div
        v-for="product in endProducts"
        :key="product.id"
        class="glass-card overflow-hidden hover-lift cursor-pointer"
      >
        <div class="relative">
          <img
            :src="product.thumbnail"
            :alt="product.name"
            class="w-full h-48 object-cover"
          />
          <span
            class="absolute top-3 right-3 px-2.5 py-1 text-xs font-medium rounded-full shadow-sm"
            :class="{
              'bg-yellow-100 text-yellow-700': product.status === 0,
              'bg-green-100 text-green-700': product.status === 1,
              'bg-red-100 text-red-700': product.status === 2,
            }"
          >
            {{ product.statusText }}
          </span>
        </div>
        <div class="p-4">
          <h3 class="font-semibold text-slate-800 mb-1 truncate">{{ product.name }}</h3>
          <p class="text-sm text-slate-500 mb-2">{{ product.designer }} · {{ product.baseProduct }}</p>
          <div class="flex items-center justify-between mb-3">
            <span class="text-lg font-bold text-primary-600">¥{{ product.price }}</span>
            <span class="text-sm text-slate-400">销量: {{ product.salesCount }}</span>
          </div>
          <div class="flex items-center justify-between pt-3 border-t border-slate-100">
            <button class="text-sm text-primary-600 hover:text-primary-700 font-medium transition-colors">
              编辑
            </button>
            <button
              v-if="product.status === 1"
              class="text-sm text-slate-500 hover:text-slate-700 transition-colors"
              @click="handleUnpublish(product.id)"
            >
              下架
            </button>
            <button
              v-else
              class="text-sm text-green-600 hover:text-green-700 font-medium transition-colors"
              @click="handlePublish(product.id)"
            >
              上架
            </button>
            <button class="text-sm text-red-500 hover:text-red-600 transition-colors">
              删除
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Pagination -->
    <div class="glass-card px-6 py-4 flex items-center justify-between rounded-xl">
      <div class="text-sm text-slate-500">
        共 <span class="font-semibold text-slate-700">{{ total }}</span> 条记录
      </div>
      <div class="flex items-center gap-2">
        <button
          class="btn btn-secondary px-3 py-1.5 text-sm"
          :disabled="page === 1"
          @click="page--"
        >
          <Icon name="chevron-left" size="sm" />
        </button>
        <span class="text-sm text-slate-600 px-2">
          第 <span class="font-semibold">{{ page }}</span> / {{ totalPages }} 页
        </span>
        <button
          class="btn btn-secondary px-3 py-1.5 text-sm"
          :disabled="page === totalPages"
          @click="page++"
        >
          <Icon name="chevron-right" size="sm" />
        </button>
      </div>
    </div>

    <!-- Sync Dialog -->
    <BaseModal v-model:visible="showSyncDialog" title="同步 Shoplazza 成品" size="medium">
      <div class="space-y-6">
        <div class="glass-card p-4 rounded-xl">
          <div class="flex items-center gap-3 mb-3">
            <Icon name="shopping-cart" size="md" color="primary" />
            <div>
              <p class="font-medium text-slate-700">从 Shoplazza 同步</p>
              <p class="text-sm text-slate-500">将 Shoplazza 店铺中的成品同步到本系统</p>
            </div>
          </div>
        </div>
        
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="label">起始页码</label>
            <input v-model.number="syncForm.page" type="number" class="input" min="1" />
          </div>
          <div>
            <label class="label">每页数量</label>
            <input v-model.number="syncForm.limit" type="number" class="input" min="1" max="100" />
          </div>
        </div>

        <label class="flex items-center gap-3 cursor-pointer">
          <input v-model="syncForm.syncAll" type="checkbox" class="w-4 h-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500" />
          <span class="text-sm text-slate-700">同步所有成品（覆盖本地数据）</span>
        </label>
      </div>

      <template #footer>
        <button class="btn btn-secondary" @click="showSyncDialog = false">取消</button>
        <button 
          class="btn btn-primary" 
          :disabled="syncing"
          @click="handleSync"
        >
          <Icon name="refresh-cw" size="sm" :class="{ 'animate-spin': syncing }" />
          {{ syncing ? '同步中...' : '开始同步' }}
        </button>
      </template>
    </BaseModal>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import dayjs from 'dayjs';
import { Icon, BaseModal } from '@/components/common';
import { useEndProductsStore } from '@/stores/end-products';

const store = useEndProductsStore();

const search = ref('');
const status = ref('');
const designer = ref('');
const page = ref(1);
const limit = ref(20);
const total = ref(50);
const showSyncDialog = ref(false);
const syncing = ref(false);
const syncStatus = ref({
  lastSyncAt: null as string | null,
  totalProducts: 0,
  syncedProducts: 0,
});

const syncForm = ref({
  page: 1,
  limit: 50,
  syncAll: false,
});

const totalPages = computed(() => Math.ceil(total.value / limit.value));

const syncProgress = computed(() => {
  if (syncStatus.value.totalProducts === 0) return 0;
  return Math.round((syncStatus.value.syncedProducts / syncStatus.value.totalProducts) * 100);
});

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
    thumbnail: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=300&h=300&fit=crop',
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
    thumbnail: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=300&h=300&fit=crop',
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
    thumbnail: 'https://images.unsplash.com/photo-1601784551446-20c9e07cdbdb?w=300&h=300&fit=crop',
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
    thumbnail: 'https://images.unsplash.com/photo-1544816155-12df9643f363?w=300&h=300&fit=crop',
  },
]);

function formatDate(date: string) {
  return dayjs(date).format('YYYY-MM-DD HH:mm');
}

async function handlePublish(id: number) {
  // await store.publishEndProduct(id);
  const product = endProducts.value.find((p) => p.id === id);
  if (product) {
    product.status = 1;
    product.statusText = '已上架';
  }
}

async function handleUnpublish(id: number) {
  // await store.unpublishEndProduct(id);
  const product = endProducts.value.find((p) => p.id === id);
  if (product) {
    product.status = 2;
    product.statusText = '已下架';
  }
}

async function handleSync() {
  syncing.value = true;
  try {
    // await store.syncFromShoplazza(syncForm.value);
    await new Promise((resolve) => setTimeout(resolve, 2000));
    syncStatus.value = {
      lastSyncAt: new Date().toISOString(),
      totalProducts: 100,
      syncedProducts: 50,
    };
    showSyncDialog.value = false;
  } finally {
    syncing.value = false;
  }
}

onMounted(() => {
  // store.fetchSyncStatus().then(res => {
  //   syncStatus.value = res.data;
  // });
});
</script>
