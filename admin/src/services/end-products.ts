import api from './api';
import type { PaginatedResponse } from '@/types/api';

export interface EndProduct {
  id: number;
  name: string;
  titleEn?: string;
  designer: string;
  baseProduct: string;
  price: number;
  salesCount: number;
  status: number;
  statusText: string;
  thumbnail: string;
  preview_image?: string;
  shoplazzaId?: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface EndProductQuery {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  designer?: string;
}

// 获取成品列表
export function fetchEndProducts(
  params: EndProductQuery
): Promise<PaginatedResponse<EndProduct>> {
  return api.get('/end-products', { params });
}

// 获取成品详情
export function fetchEndProductDetail(
  id: number
): Promise<{ data: EndProduct }> {
  return api.get(`/end-products/${id}`);
}

// 创建成品
export function createEndProduct(
  data: Partial<EndProduct>
): Promise<{ data: EndProduct }> {
  return api.post('/end-products', data);
}

// 更新成品
export function updateEndProduct(
  id: number,
  data: Partial<EndProduct>
): Promise<{ data: EndProduct }> {
  return api.put(`/end-products/${id}`, data);
}

// 删除成品
export function deleteEndProduct(id: number): Promise<void> {
  return api.delete(`/end-products/${id}`);
}

// 上架成品
export function publishEndProduct(id: number): Promise<void> {
  return api.post(`/end-products/${id}/publish`);
}

// 下架成品
export function unpublishEndProduct(id: number): Promise<void> {
  return api.post(`/end-products/${id}/unpublish`);
}

// 批量上架
export function batchPublishEndProducts(ids: number[]): Promise<{ published: number }> {
  return api.post('/end-products/batch/publish', { ids });
}

// 批量下架
export function batchUnpublishEndProducts(ids: number[]): Promise<{ unpublished: number }> {
  return api.post('/end-products/batch/unpublish', { ids });
}

// 从 Shoplazza 同步成品
export function syncFromShoplazza(options: {
  page?: number;
  limit?: number;
  syncAll?: boolean;
}): Promise<{
  synced: number;
  added: number;
  updated: number;
  skipped: number;
  failed: number;
}> {
  return api.post('/end-products/sync/shoplazza', options);
}

// 获取同步状态
export function getSyncStatus(): Promise<{
  lastSyncAt: string | null;
  syncing: boolean;
  totalProducts: number;
  syncedProducts: number;
}> {
  return api.get('/end-products/sync/status');
}

// ========== SDS 新方法同步 ==========

// 新方法同步全部
export function syncSdsNewMethodAll(options: {
  pages?: number;
  batchSize?: number;
}): Promise<{
  created: number;
  skipped: number;
  synced: number;
  failed: number;
  totalCount: number;
  message: string;
}> {
  return api.post('/sds/sync/new-method-all', options);
}

// 补全产品详情
export function syncSdsMissingDetails(options: {
  batchSize?: number;
}): Promise<{
  synced: number;
  failed: number;
  processed: number;
  message: string;
}> {
  return api.post('/sync/fetch-missing-details', options);
}

// 获取同步状态
export function getSdsSyncStatus(): Promise<{
  totalProducts: number;
  detailedProducts: number;
  syncRate: number;
}> {
  return api.get('/sds/sync/status');
}
