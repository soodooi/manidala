<template>
  <div class="flex h-screen bg-gradient-to-br from-slate-50 via-slate-100 to-slate-50">
    <!-- Glass Sidebar -->
    <aside class="w-72 glass-panel m-4 rounded-3xl flex flex-col">
      <!-- Logo -->
      <div class="flex items-center justify-center h-20 border-b border-slate-200/50">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center shadow-lg shadow-primary-500/30">
            <Icon name="sparkles" size="lg" />
          </div>
          <h1 class="text-2xl font-bold bg-gradient-to-r from-primary-600 to-primary-800 bg-clip-text text-transparent">
            ManiDala
          </h1>
        </div>
      </div>

      <!-- Navigation -->
      <nav class="flex-1 px-4 py-6 space-y-2 overflow-y-auto">
        <router-link
          v-for="item in menuItems"
          :key="item.path"
          :to="item.path"
          class="flex items-center px-4 py-3.5 text-sm font-medium rounded-2xl transition-all duration-300"
          :class="[
            $route.path === item.path || $route.path.startsWith(item.path + '/')
              ? 'bg-primary-50 text-primary-700 shadow-sm'
              : 'text-slate-600 hover:bg-slate-50/80 hover:text-slate-900'
          ]"
        >
          <Icon :name="item.icon" size="md" :color="$route.path === item.path ? 'primary' : 'secondary'" class="mr-3" />
          {{ item.name }}
        </router-link>
      </nav>

      <!-- API Status Indicator -->
      <div class="px-4 py-3 border-t border-slate-200/50">
        <div class="glass-card p-3 rounded-2xl">
          <div class="text-xs text-slate-500 mb-2 font-medium">API 连接状态</div>
          <ApiStatusIndicator />
        </div>
      </div>

      <!-- User Info -->
      <div class="p-4 border-t border-slate-200/50">
        <div class="glass-card p-4 rounded-2xl">
          <div class="flex items-center">
            <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-violet-600 flex items-center justify-center shadow-lg shadow-violet-500/30">
              <span class="text-sm font-bold text-white">A</span>
            </div>
            <div class="ml-3 flex-1">
              <p class="text-sm font-semibold text-slate-700">Admin</p>
              <p class="text-xs text-slate-500">admin@manidala.com</p>
            </div>
            <button 
              class="p-2 rounded-xl hover:bg-slate-100 transition-colors"
              @click="handleLogout"
            >
              <Icon name="log-out" size="sm" color="secondary" />
            </button>
          </div>
        </div>
      </div>
    </aside>

    <!-- Main Content -->
    <div class="flex-1 flex flex-col mr-4 my-4">
      <!-- Glass Header -->
      <header class="glass-panel rounded-2xl h-16 flex items-center justify-between px-6 mb-4">
        <div class="flex items-center gap-4">
          <h2 class="text-lg font-semibold text-slate-800 tracking-tight">
            {{ currentPageTitle }}
          </h2>
        </div>
        <div class="flex items-center gap-3">
          <button class="p-2.5 rounded-xl glass-card hover:bg-slate-50 transition-all hover-lift">
            <Icon name="search" size="md" color="secondary" />
          </button>
          <button class="p-2.5 rounded-xl glass-card hover:bg-slate-50 transition-all hover-lift">
            <Icon name="bell" size="md" color="secondary" />
          </button>
        </div>
      </header>

      <!-- Page Content -->
      <main class="flex-1 glass-card rounded-2xl p-6 overflow-y-auto">
        <router-view />
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { Icon, ApiStatusIndicator } from '@/components/common';

const route = useRoute();
const router = useRouter();

const menuItems = [
  { name: '仪表盘', path: '/', icon: 'home' },
  { name: '产品管理', path: '/base-products', icon: 'package' },
  { name: '成品管理', path: '/end-products', icon: 'sparkles' },
  { name: '订单管理', path: '/orders', icon: 'shopping-cart' },
  { name: '客户管理', path: '/customers', icon: 'users' },
  { name: '集合管理', path: '/collections', icon: 'folder-image' },
  { name: '图片管理', path: '/images', icon: 'folder-image' },
  { name: '推荐系统', path: '/recommendations', icon: 'sparkles' },
  { name: '系统监控', path: '/system-monitor', icon: 'chart-bar' },
  { name: '系统设置', path: '/settings', icon: 'settings' },
];

const currentPageTitle = computed(() => {
  const meta = route.meta as { title?: string };
  return meta?.title || 'ManiDala Admin';
});

function handleLogout() {
  localStorage.removeItem('token');
  router.push('/login');
}
</script>
