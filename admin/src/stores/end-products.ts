import { defineStore } from 'pinia';
import { ref } from 'vue';
import api from '@/services/api';
import type { PaginatedResponse } from '@/types/api';
import type { EndProduct, EndProductQuery } from '@/services/end-products';

export const useEndProductsStore = defineStore('end-products', () => {
  // State
  const list = ref<EndProduct[]>([]);
  const loading = ref(false);
  const syncing = ref(false);
  const pagination = ref({
    page: 1,
    limit: 20,
    total: 0,
  });
  const filters = ref<EndProductQuery>({});
  const syncStatus = ref({
    lastSyncAt: null as string | null,
    syncing: false,
    totalProducts: 0,
    syncedProducts: 0,
  });

  // Getters
  const totalPages = () => Math.ceil(pagination.value.total / pagination.value.limit);

  // Actions
  async function fetchEndProducts(params?: EndProductQuery) {
    loading.value = true;
    try {
      const res = await api.get<EndProduct[]>('/end-products', {
        params: { ...pagination.value, ...filters.value, ...params },
      }) as unknown as { data: EndProduct[]; meta: { total: number } };

      list.value = res.data;
      if (res.meta) {
        pagination.value.total = res.meta.total;
      }

      return res;
    } finally {
      loading.value = false;
    }
  }

  async function publishEndProduct(id: number) {
    await api.post(`/end-products/${id}/publish`);
    const product = list.value.find((p) => p.id === id);
    if (product) {
      product.status = 1;
      product.statusText = '已上架';
    }
  }

  async function unpublishEndProduct(id: number) {
    await api.post(`/end-products/${id}/unpublish`);
    const product = list.value.find((p) => p.id === id);
    if (product) {
      product.status = 2;
      product.statusText = '已下架';
    }
  }

  async function batchPublish(ids: number[]) {
    await api.post('/end-products/batch/publish', { ids });
    ids.forEach((id) => {
      const product = list.value.find((p) => p.id === id);
      if (product) {
        product.status = 1;
        product.statusText = '已上架';
      }
    });
  }

  async function batchUnpublish(ids: number[]) {
    await api.post('/end-products/batch/unpublish', { ids });
    ids.forEach((id) => {
      const product = list.value.find((p) => p.id === id);
      if (product) {
        product.status = 2;
        product.statusText = '已下架';
      }
    });
  }

  async function syncFromShoplazza(options: { page?: number; limit?: number; syncAll?: boolean }) {
    syncing.value = true;
    try {
      const res = await api.post('/end-products/sync/shoplazza', options);
      await fetchEndProducts();
      return res;
    } finally {
      syncing.value = false;
    }
  }

  async function fetchSyncStatus() {
    const res = await api.get('/end-products/sync/status');
    syncStatus.value = res.data;
    return res;
  }

  function setFilter(filter: EndProductQuery) {
    filters.value = filter;
    pagination.value.page = 1;
  }

  return {
    list,
    loading,
    syncing,
    pagination,
    filters,
    syncStatus,
    totalPages,
    fetchEndProducts,
    publishEndProduct,
    unpublishEndProduct,
    batchPublish,
    batchUnpublish,
    syncFromShoplazza,
    fetchSyncStatus,
    setFilter,
  };
});
