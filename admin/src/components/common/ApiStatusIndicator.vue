<template>
  <div class="space-y-3">
    <!-- Workers 总体状态 -->
    <div class="flex items-center justify-between">
      <div class="flex items-center gap-2">
        <div 
          class="w-3 h-3 rounded-full transition-all duration-300"
          :class="{
            'bg-green-500 shadow-green-500/50 shadow-md': systemStatus === 'online',
            'bg-yellow-500 shadow-yellow-500/50 shadow-md animate-pulse': systemStatus === 'partial',
            'bg-red-500 shadow-red-500/50 shadow-md': systemStatus === 'offline'
          }"
        />
        <span class="text-xs font-medium text-slate-700">Workers</span>
      </div>
      <span 
        class="text-xs font-semibold"
        :class="{
          'text-green-600': systemStatus === 'online',
          'text-yellow-600': systemStatus === 'partial',
          'text-red-600': systemStatus === 'offline'
        }"
      >
        {{ getSystemStatusText() }}
      </span>
    </div>

    <!-- 接口总体状态 -->
    <div class="flex items-center justify-between">
      <div class="flex items-center gap-2">
        <div 
          class="w-3 h-3 rounded-full transition-all duration-300"
          :class="{
            'bg-green-500 shadow-green-500/50 shadow-md': apiStatus === 'online',
            'bg-yellow-500 shadow-yellow-500/50 shadow-md animate-pulse': apiStatus === 'partial',
            'bg-red-500 shadow-red-500/50 shadow-md': apiStatus === 'offline'
          }"
        />
        <span class="text-xs font-medium text-slate-700">接口</span>
      </div>
      <span 
        class="text-xs font-semibold"
        :class="{
          'text-green-600': apiStatus === 'online',
          'text-yellow-600': apiStatus === 'partial',
          'text-red-600': apiStatus === 'offline'
        }"
      >
        {{ getApiStatusText() }}
      </span>
    </div>

    <!-- 刷新按钮 -->
    <button 
      class="w-full mt-2 py-1.5 text-xs text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors flex items-center justify-center gap-1"
      @click="checkAllStatus"
      :disabled="checking"
    >
      <Icon 
        name="refresh-cw" 
        size="sm" 
        :class="{ 'animate-spin': checking }"
      />
      {{ checking ? '检查中...' : '刷新状态' }}
    </button>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { Icon } from '@/components/common';

type Status = 'online' | 'partial' | 'offline';

interface Worker {
  name: string;
  url: string;
  endpoint: string;
  status: Status | 'unknown';
}

interface Api {
  name: string;
  url: string;
  method?: string;
  body?: any;
  status: Status | 'unknown';
}

const workers = ref<Worker[]>([
  { name: 'Image', url: 'https://manidala-image.soodooi2018.workers.dev', endpoint: '/api/health', status: 'unknown' },
  { name: 'Recommend', url: 'https://manidala-recommendation.soodooi2018.workers.dev', endpoint: '/api/health', status: 'unknown' },
  { name: 'SDS', url: 'https://manidala-sds.soodooi2018.workers.dev', endpoint: '/health', status: 'unknown' },
  { name: 'Admin', url: 'https://manidala-admin.soodooi2018.workers.dev', endpoint: '/health', status: 'unknown' },
  { name: 'Shoplazza', url: 'https://manidala-shoplazza.soodooi2018.workers.dev', endpoint: '/health', status: 'unknown' },
  { name: 'Scheduler', url: 'https://manidala-scheduler.soodooi2018.workers.dev', endpoint: '/health', status: 'unknown' }
]);

const apis = ref<Api[]>([
  { name: '图片列表', url: 'https://manidala-image.soodooi2018.workers.dev/api/images?limit=1', status: 'unknown' },
  { name: '推荐首页', url: 'https://manidala-recommendation.soodooi2018.workers.dev/api/recommend/home?limit=5', status: 'unknown' },
  { name: '产品列表', url: 'https://manidala-sds.soodooi2018.workers.dev/api/products?limit=5', status: 'unknown' }
]);

const checking = ref(false);
let statusInterval: number | null = null;

// 计算 Workers 总体状态：绿色（全部在线）、黄色（部分在线）、红色（全部离线）
const systemStatus = computed<Status>(() => {
  const onlineCount = workers.value.filter(w => w.status === 'online').length;
  const total = workers.value.length;
  
  if (onlineCount === total) return 'online';      // 全部在线 - 绿色
  if (onlineCount === 0) return 'offline';         // 全部离线 - 红色
  return 'partial';                                 // 部分在线 - 黄色
});

// 计算接口总体状态：绿色（全部正常）、黄色（部分正常）、红色（全部异常）
const apiStatus = computed<Status>(() => {
  const onlineCount = apis.value.filter(a => a.status === 'online').length;
  const total = apis.value.length;
  
  if (onlineCount === total) return 'online';      // 全部正常 - 绿色
  if (onlineCount === 0) return 'offline';         // 全部异常 - 红色
  return 'partial';                                 // 部分正常 - 黄色
});

function getSystemStatusText() {
  const onlineCount = workers.value.filter(w => w.status === 'online').length;
  const total = workers.value.length;
  
  if (onlineCount === total) return '全部在线';
  if (onlineCount === 0) return '全部离线';
  return `${onlineCount}/${total} 在线`;
}

function getApiStatusText() {
  const onlineCount = apis.value.filter(a => a.status === 'online').length;
  const total = apis.value.length;
  
  if (onlineCount === total) return '全部正常';
  if (onlineCount === 0) return '全部异常';
  return `${onlineCount}/${total} 正常`;
}

async function checkWorker(worker: Worker) {
  try {
    const res = await fetch(worker.url + worker.endpoint, { 
      signal: AbortSignal.timeout(5000) 
    });
    worker.status = res.ok ? 'online' : 'offline';
  } catch (error) {
    worker.status = 'offline';
  }
}

async function checkApi(api: Api) {
  try {
    const options: RequestInit = { signal: AbortSignal.timeout(8000) };
    if (api.method === 'POST') {
      options.method = 'POST';
      options.headers = { 'Content-Type': 'application/json' };
      options.body = JSON.stringify(api.body);
    }
    const res = await fetch(api.url, options);
    api.status = res.ok ? 'online' : 'offline';
  } catch (error) {
    api.status = 'offline';
  }
}

async function checkAllStatus() {
  checking.value = true;
  try {
    await Promise.all([
      ...workers.value.map(w => checkWorker(w)),
      ...apis.value.map(a => checkApi(a))
    ]);
  } finally {
    checking.value = false;
  }
}

function startStatusCheck() {
  checkAllStatus();
  statusInterval = window.setInterval(() => {
    checkAllStatus();
  }, 30000);
}

function stopStatusCheck() {
  if (statusInterval) {
    clearInterval(statusInterval);
    statusInterval = null;
  }
}

onMounted(() => {
  startStatusCheck();
});

onUnmounted(() => {
  stopStatusCheck();
});

defineExpose({
  checkAllStatus,
  startStatusCheck,
  stopStatusCheck
});
</script>