import { defineStore } from 'pinia';
import { ref } from 'vue';
import api from '@/services/api';

// 成品类型 - 字段与 Shoplazza API 一致
export interface EndProduct {
  id: number;
  
  // Shoplazza 字段
  shoplazza_id?: string;         // Shoplazza 产品ID
  title?: string;                // 产品标题
  body_html?: string;            // 产品描述 HTML
  vendor?: string;               // 供应商
  product_type?: string;         // 产品类型
  handle?: string;               // URL handle
  tags?: string;                 // 标签
  
  // 图片
  image_src?: string;            // 主图 URL
  images?: any[];                // 图片数组
  
  // 价格
  price?: number;                // 售价
  compare_at_price?: number;     // 原价
  currency?: string;             // 货币
  
  // 变体
  variants?: any[];              // 变体数组
  options?: any[];               // 选项数组
  
  // 状态
  published_at?: string;         // 发布时间
  status?: string;               // draft, active, archived
  
  // 关联
  base_product_id?: number;      // 关联的基础产品 sds_id
  designer_id?: number;          // 设计师ID
  design_data?: any;             // 设计数据
  
  // 时间
  synced_at?: string;
  created_at?: string;
  updated_at?: string;
}

export interface EndProductQuery {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  designer_id?: number;
}

export const useEndProductsStore = defineStore('end-products', () => {
  const list = ref<EndProduct[]>([]);
  const loading = ref(false);
  const syncing = ref(false);
  const pagination = ref({ page: 1, limit: 20, total: 0 });
  const syncStatus = ref({
    lastSyncAt: null as string | null,
    syncing: false,
    totalProducts: 0,
    syncedProducts: 0,
  });

  const totalPages = () => Math.ceil(pagination.value.total / pagination.value.limit);

  // 获取成品列表
  async function fetchEndProducts(params?: EndProductQuery) {
    loading.value = true;
    try {
      const res: any = await api.get('/v2/end-products', {
        params: { ...pagination.value, ...params },
      });
      if (res.code === 200) {
        list.value = res.data || [];
        if (res.meta) {
          pagination.value.total = res.meta.total || 0;
          pagination.value.page = res.meta.page || 1;
        }
      }
      return res;
    } finally {
      loading.value = false;
    }
  }

  // 从 Shoplazza 同步
  async function syncFromShoplazza(options?: { page?: number; limit?: number; syncAll?: boolean }) {
    syncing.value = true;
    try {
      const res = await api.post('/v2/sync/end-products', options);
      return res;
    } finally {
      syncing.value = false;
    }
  }

  // 获取同步状态
  async function fetchSyncStatus() {
    try {
      const res: any = await api.get('/v2/end-products/sync/status');
      if (res.code === 200 && res.data) {
        syncStatus.value = res.data;
      }
    } catch (e) {
      console.error('Failed to fetch sync status:', e);
    }
  }

  return {
    list,
    loading,
    syncing,
    pagination,
    syncStatus,
    totalPages,
    fetchEndProducts,
    syncFromShoplazza,
    fetchSyncStatus,
  };
});
