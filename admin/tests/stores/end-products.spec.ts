import { describe, it, expect, beforeEach, vi } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { useEndProductsStore } from '@/stores/end-products';

// Mock API
vi.mock('@/services/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

import api from '@/services/api';

describe('useEndProductsStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
  });

  it('initializes with default state', () => {
    const store = useEndProductsStore();
    
    expect(store.list).toEqual([]);
    expect(store.loading).toBe(false);
    expect(store.syncing).toBe(false);
    expect(store.pagination.page).toBe(1);
    expect(store.pagination.limit).toBe(20);
    expect(store.pagination.total).toBe(0);
  });

  it('fetches end products successfully', async () => {
    const mockData = {
      data: [
        { id: 1, name: 'Product 1', status: 1, statusText: '已上架' },
        { id: 2, name: 'Product 2', status: 0, statusText: '待审核' },
      ],
      meta: { total: 2, page: 1 },
    };
    
    (api.get as any).mockResolvedValue(mockData);
    
    const store = useEndProductsStore();
    await store.fetchEndProducts({ page: 1, limit: 20 });
    
    expect(store.list).toHaveLength(2);
    expect(store.list[0].name).toBe('Product 1');
    expect(store.loading).toBe(false);
  });

  it('handles fetch error', async () => {
    (api.get as any).mockRejectedValue(new Error('Network error'));
    
    const store = useEndProductsStore();
    
    await expect(store.fetchEndProducts({})).rejects.toThrow();
    expect(store.loading).toBe(false);
  });

  it('publishes end product', async () => {
    const store = useEndProductsStore();
    store.list = [{ id: 1, name: 'Test', status: 0, statusText: '待审核' }] as any;
    
    (api.post as any).mockResolvedValue({ success: true });
    
    await store.publishEndProduct(1);
    
    expect(store.list[0].status).toBe(1);
    expect(store.list[0].statusText).toBe('已上架');
  });

  it('unpublishes end product', async () => {
    const store = useEndProductsStore();
    store.list = [{ id: 1, name: 'Test', status: 1, statusText: '已上架' }] as any;
    
    (api.post as any).mockResolvedValue({ success: true });
    
    await store.unpublishEndProduct(1);
    
    expect(store.list[0].status).toBe(2);
    expect(store.list[0].statusText).toBe('已下架');
  });

  it('calculates total pages correctly', () => {
    const store = useEndProductsStore();
    store.pagination.total = 100;
    store.pagination.limit = 20;
    
    expect(store.totalPages()).toBe(5);
  });
});
