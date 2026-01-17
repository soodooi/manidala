import { defineStore } from 'pinia';
import { ref } from 'vue';
import api from '@/services/api';

export interface Order {
  id: number;
  shoplazzaId: string;
  orderNumber: string;
  customerName: string;
  email: string;
  phone: string;
  totalPrice: number;
  subtotalPrice: number;
  currency: string;
  financialStatus: string;
  fulfillmentStatus: string;
  lineItems: any[];
  shippingAddress?: any;
  billingAddress?: any;
  note: string;
  tags: string;
  createdAt: string;
  updatedAt: string;
  paidAt: string | null;
  cancelledAt?: string | null;
  closedAt?: string | null;
}

export interface OrderStats {
  total: number;
  pending: number;
  paid: number;
  cancelled: number;
  revenue: number;
}

export interface OrderQuery {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
}

export const useOrdersStore = defineStore('orders', () => {
  const list = ref<Order[]>([]);
  const loading = ref(false);
  const syncing = ref(false);
  const stats = ref<OrderStats>({ total: 0, pending: 0, paid: 0, cancelled: 0, revenue: 0 });
  const pagination = ref({
    page: 1,
    limit: 20,
    total: 0,
  });

  const totalPages = () => Math.ceil(pagination.value.total / pagination.value.limit);

  async function fetchOrders(params?: OrderQuery) {
    loading.value = true;
    try {
      const res: any = await api.get('/orders', {
        params: { ...pagination.value, ...params },
      });
      list.value = res.data || [];
      if (res.meta) {
        pagination.value.total = res.meta.total || 0;
        pagination.value.page = res.meta.page || 1;
      }
      return res;
    } finally {
      loading.value = false;
    }
  }

  async function fetchOrderDetail(id: number) {
    const res: any = await api.get(`/orders/${id}`);
    return res.data;
  }

  async function fetchStats() {
    try {
      const res: any = await api.get('/orders/stats');
      stats.value = res.data || { total: 0, pending: 0, paid: 0, cancelled: 0, revenue: 0 };
      return res;
    } catch (e) {
      console.error('Failed to fetch order stats:', e);
    }
  }

  async function syncFromShoplazza(options: { pages?: number } = {}) {
    syncing.value = true;
    try {
      const res: any = await api.post('/orders/sync/shoplazza', options);
      return res;
    } finally {
      syncing.value = false;
    }
  }

  function getStatusText(status: string) {
    const map: Record<string, string> = {
      pending: '待支付',
      paid: '已支付',
      refunded: '已退款',
      partially_refunded: '部分退款',
      cancelled: '已取消',
    };
    return map[status] || status;
  }

  function getFulfillmentText(status: string) {
    const map: Record<string, string> = {
      unfulfilled: '未发货',
      partial: '部分发货',
      fulfilled: '已发货',
    };
    return map[status] || status;
  }

  return {
    list,
    loading,
    syncing,
    stats,
    pagination,
    totalPages,
    fetchOrders,
    fetchOrderDetail,
    fetchStats,
    syncFromShoplazza,
    getStatusText,
    getFulfillmentText,
  };
});
