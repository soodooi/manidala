<template>
  <div class="min-h-screen bg-gray-50">
    <!-- Header -->
    <header class="bg-white shadow-sm">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div class="flex justify-between items-center">
          <h1 class="text-2xl font-bold text-gray-900">ManiDala Creator Hub</h1>
          <nav class="flex gap-6">
            <router-link to="/dashboard" class="text-primary-600 font-medium">仪表盘</router-link>
            <router-link to="/arts" class="text-gray-600 hover:text-gray-900">我的作品</router-link>
            <router-link to="/images" class="text-gray-600 hover:text-gray-900">素材库</router-link>
            <router-link to="/revenue" class="text-gray-600 hover:text-gray-900">收益</router-link>
            <router-link to="/affiliate" class="text-gray-600 hover:text-gray-900">推广</router-link>
            <router-link to="/profile" class="text-gray-600 hover:text-gray-900">个人</router-link>
          </nav>
        </div>
      </div>
    </header>

    <!-- Main Content -->
    <main class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <!-- Stats Cards -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div class="card">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">总作品数</p>
              <p class="text-3xl font-bold text-gray-900 mt-1">{{ stats.total_arts }}</p>
            </div>
            <div class="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center">
              <svg class="w-6 h-6 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">总浏览量</p>
              <p class="text-3xl font-bold text-gray-900 mt-1">{{ formatNumber(stats.total_views) }}</p>
            </div>
            <div class="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <svg class="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">总销售额</p>
              <p class="text-3xl font-bold text-gray-900 mt-1">${{ formatNumber(stats.total_revenue) }}</p>
            </div>
            <div class="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <svg class="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">待提现</p>
              <p class="text-3xl font-bold text-gray-900 mt-1">${{ formatNumber(stats.pending_withdrawal) }}</p>
            </div>
            <div class="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
              <svg class="w-6 h-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
          </div>
        </div>
      </div>

      <!-- Quick Actions -->
      <div class="card mb-8">
        <h2 class="text-xl font-bold text-gray-900 mb-4">快速操作</h2>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <router-link to="/arts/create" class="btn btn-primary text-center">
            <svg class="w-5 h-5 inline-block mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
            </svg>
            创建新作品
          </router-link>
          <router-link to="/images" class="btn btn-secondary text-center">
            <svg class="w-5 h-5 inline-block mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
            上传素材
          </router-link>
          <router-link to="/affiliate" class="btn btn-secondary text-center">
            <svg class="w-5 h-5 inline-block mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
            </svg>
            生成推广链接
          </router-link>
        </div>
      </div>

      <!-- Recent Activity -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div class="card">
          <h2 class="text-xl font-bold text-gray-900 mb-4">最近销售</h2>
          <div v-if="loading" class="text-center py-8 text-gray-500">加载中...</div>
          <div v-else-if="stats.recent_sales.length === 0" class="text-center py-8 text-gray-500">
            暂无销售记录
          </div>
          <div v-else class="space-y-4">
            <div v-for="sale in stats.recent_sales" :key="sale.id" class="flex items-center justify-between py-3 border-b border-gray-100 last:border-0">
              <div>
                <p class="font-medium text-gray-900">{{ sale.type === 'sale' ? '作品销售' : '推广佣金' }}</p>
                <p class="text-sm text-gray-500">{{ formatDate(sale.created_at) }}</p>
              </div>
              <p class="font-bold text-green-600">${{ sale.amount.toFixed(2) }}</p>
            </div>
          </div>
        </div>

        <div class="card">
          <h2 class="text-xl font-bold text-gray-900 mb-4">热门作品</h2>
          <div v-if="loading" class="text-center py-8 text-gray-500">加载中...</div>
          <div v-else-if="stats.popular_arts.length === 0" class="text-center py-8 text-gray-500">
            暂无作品
          </div>
          <div v-else class="space-y-4">
            <div v-for="art in stats.popular_arts" :key="art.id" class="flex items-center gap-4">
              <img :src="art.thumbnail_url" :alt="art.title_zh" class="w-16 h-16 object-cover rounded-lg" />
              <div class="flex-1">
                <p class="font-medium text-gray-900">{{ art.title_zh }}</p>
                <p class="text-sm text-gray-500">{{ art.views }} 浏览 · {{ art.sales }} 销售</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { dashboardApi } from '@/services/api'
import type { DashboardStats } from '@/types'

const loading = ref(true)
const stats = ref<DashboardStats>({
  total_arts: 0,
  total_views: 0,
  total_sales: 0,
  total_revenue: 0,
  pending_withdrawal: 0,
  active_links: 0,
  recent_sales: [],
  popular_arts: []
})

const formatNumber = (num: number) => {
  return num.toLocaleString()
}

const formatDate = (dateStr: string) => {
  const date = new Date(dateStr)
  return date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' })
}

const loadStats = async () => {
  try {
    loading.value = true
    const response = await dashboardApi.getStats()
    if (response.data.success && response.data.data) {
      stats.value = response.data.data
    }
  } catch (error) {
    console.error('Failed to load dashboard stats:', error)
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadStats()
})
</script>