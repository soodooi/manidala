// Base Products Store - v2.1
import { defineStore } from 'pinia';
import { ref } from 'vue';
import api, { syncApi } from '@/services/api';

// 基础产品类型 - 字段与 SDS API 一致
export interface BaseProduct {
  id: number;                    // 数据库ID
  sds_id: number;                // SDS 产品ID
  name: string;                  // 产品名称（中文）
  english_name?: string;         // 英文名称
  sku?: string;                  // SKU编码
  img_url?: string;              // 主图URL
  thumb_img_url?: string;        // 缩略图URL
  parent_id?: number;            // 父产品ID
  category_id?: number;          // 分类ID
  
  // 详情字段
  cost_price?: number;           // 成本价 (CNY)
  recommended_price?: number;    // 建议零售价 (CNY)
  current_price?: number;        // 当前价格
  original_price?: number;       // 原价
  price_usd?: number;            // USD 售价（计算后）
  shipping_fee?: number;         // 运费 (USD)
  compare_at_price_usd?: number; // USD 原价
  description?: string;          // 产品描述
  weight?: number;               // 重量
  
  // JSON 字段
  categories?: any[];            // 分类数组
  texture?: any;                 // 材质信息
  subproducts?: any;             // 子产品/规格
  print_areas?: any[];           // 印刷区域
  dimensions?: any;              // 尺寸信息
  images?: string[];             // 图片数组
  
  // 原始数据字段
  raw_list_data?: string;        // 列表 API 原始 JSON
  raw_detail_data?: string;      // 详情 API 原始 JSON
  
  // 系统字段
  source?: string;               // 数据来源
  has_detail?: number;           // 0=只有列表, 1=已获取详情
  status?: string;               // active, inactive
  synced_at?: string;            // 列表同步时间
  detail_synced_at?: string;     // 详情同步时间
  created_at?: string;
  updated_at?: string;
}

export interface BaseProductQuery {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  category_id?: number;
  has_detail?: number;
  market_ids?: string;
}

export const useBaseProductsStore = defineStore('base-products', () => {
  const list = ref<BaseProduct[]>([]);
  const loading = ref(false);
  const syncing = ref(false);
  const syncProgress = ref<{ current: number; total: number; message: string; errors?: any[] }>({ current: 0, total: 0, message: '' });
  const pagination = ref({ page: 1, limit: 20, total: 0 });

  const totalPages = () => Math.ceil(pagination.value.total / pagination.value.limit);

  // 获取基础产品列表
  async function fetchBaseProducts(params?: BaseProductQuery) {
    loading.value = true;
    try {
      console.log('[BaseProducts] Fetching products with params:', { ...pagination.value, ...params });
      const res: any = await api.get('/v2/base-products', {
        params: { ...pagination.value, ...params },
      });
      console.log('[BaseProducts] Response:', res);
      if (res.code === 200) {
        list.value = res.data || [];
        pagination.value.total = res.meta?.total || 0;
        console.log('[BaseProducts] Loaded', list.value.length, 'products, total:', pagination.value.total);
      }
      return res;
    } finally {
      loading.value = false;
    }
  }

  // 获取单个产品详情
  async function fetchDetail(sdsId: number) {
    const res: any = await api.get(`/v2/base-products/${sdsId}`);
    return res.data;
  }

  // 从 SDS 同步列表
  async function syncList(options?: { pages?: number }) {
    syncing.value = true;
    syncProgress.value = { current: 0, total: 0, message: '同步列表中...' };
    try {
      const res: any = await api.post('/v2/sync/base-products', {
        pages: options?.pages || 10,
      });
      syncProgress.value = { 
        current: res.data?.synced || 0, 
        total: res.data?.total || 0, 
        message: '列表同步完成' 
      };
      return res;
    } finally {
      syncing.value = false;
    }
  }

  // 同步详情
  async function syncDetails(options?: { batchSize?: number }) {
    syncing.value = true;
    syncProgress.value = { current: 0, total: 0, message: '同步详情中...' };
    try {
      const res: any = await api.post('/v2/sync/base-products/detail', {
        batchSize: options?.batchSize || 10,
      });
      syncProgress.value = { 
        current: res.data?.synced || 0, 
        total: res.data?.pending || 0, 
        message: '详情同步完成' 
      };
      return res;
    } finally {
      syncing.value = false;
    }
  }

  // 一键同步（列表+详情）- 增量同步，从已有数量继续
  // pages: 每次同步的页数（默认5页=500产品）
  async function syncAll(options?: { pages?: number; detailBatchSize?: number }) {
    syncing.value = true;
    const pages = options?.pages || 5;  // 每次同步5页
    const detailBatchSize = options?.detailBatchSize || 20;
    
    try {
      // 第一步：同步列表
      syncProgress.value = { current: 0, total: 0, message: '同步列表中...' };
      const listRes: any = await syncApi.post('/v2/sync/base-products', { pages });
      const listData = listRes.data || {};
      syncProgress.value = { 
        current: listData.created + listData.updated, 
        total: listData.total || 0, 
        message: `列表完成: +${listData.created} 更新${listData.updated}` 
      };
      
      // 第二步：同步详情
      syncProgress.value = { ...syncProgress.value, message: '同步详情中...' };
      const detailRes: any = await syncApi.post('/v2/sync/base-products/detail', { batchSize: detailBatchSize });
      const detailData = detailRes.data || {};
      
      syncProgress.value = { 
        current: listData.created + listData.updated + detailData.synced, 
        total: listData.total || 0, 
        message: `完成! 列表: +${listData.created} 更新${listData.updated}, 详情: +${detailData.synced} 待获取${detailData.pending}`,
        errors: detailData.errors
      };
      
      return { list: listData, detail: detailData };
    } catch (e: any) {
      syncProgress.value = { 
        current: 0, 
        total: 0, 
        message: `同步失败: ${e.message || '未知错误'}`,
        errors: [{ error: e.message }]
      };
      throw e;
    } finally {
      syncing.value = false;
    }
  }

  return {
    list,
    loading,
    syncing,
    syncProgress,
    pagination,
    totalPages,
    fetchBaseProducts,
    fetchDetail,
    syncList,
    syncDetails,
    syncAll,
  };
});
