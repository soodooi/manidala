import { defineStore } from 'pinia';
import { ref } from 'vue';
import api from '@/services/api';
import type { PaginatedResponse } from '@/types/api';

export interface Product {
  id: number;
  name: string;
  category: string;
  price: number;
  salesCount: number;
  status: number;
  statusText: string;
  thumbnail: string;
}

export interface ProductQuery {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  category?: string;
}

export const useProductsStore = defineStore('products', () => {
  // State
  const list = ref<Product[]>([]);
  const loading = ref(false);
  const pagination = ref({
    page: 1,
    limit: 20,
    total: 0,
  });
  const filters = ref<ProductQuery>({});

  // Getters
  const totalPages = () => Math.ceil(pagination.value.total / pagination.value.limit);

  // Actions
  async function fetchProducts(params?: ProductQuery) {
    loading.value = true;
    try {
      const res = await api.get<PaginatedResponse<Product>>('/products', {
        params: { ...pagination.value, ...filters.value, ...params },
      });

      list.value = res.data;
      if (res.meta) {
        pagination.value.total = res.meta.total;
      }

      return res;
    } finally {
      loading.value = false;
    }
  }

  async function syncProduct(id: number) {
    return api.post(`/products/${id}/sync`);
  }

  async function batchPublish(ids: number[]) {
    return api.post('/products/batch/publish', { productIds: ids });
  }

  async function batchUnpublish(ids: number[]) {
    return api.post('/products/batch/unpublish', { productIds: ids });
  }

  function setFilter(filter: ProductQuery) {
    filters.value = filter;
    pagination.value.page = 1;
  }

  return {
    list,
    loading,
    pagination,
    filters,
    totalPages,
    fetchProducts,
    syncProduct,
    batchPublish,
    batchUnpublish,
    setFilter,
  };
});
