<template>
  <div class="system-monitor">
    <!-- Header -->
    <div class="bg-white rounded-lg shadow-sm p-6 mb-6">
      <div class="flex items-center justify-between">
        <div>
          <h1 class="text-2xl font-bold text-gray-900">🔍 系统监控面板</h1>
          <p class="text-gray-500 mt-1">实时监控所有 Workers 和 API 接口状态</p>
        </div>
        <div class="flex gap-3">
          <button @click="checkAll" class="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition">
            🔄 刷新全部
          </button>
          <button @click="toggleAutoRefresh" :class="autoRefresh ? 'bg-green-600 text-white' : 'bg-gray-200 text-gray-700'" class="px-4 py-2 rounded-lg hover:opacity-90 transition">
            {{ autoRefresh ? '⏸️ 自动刷新: 开' : '⏸️ 自动刷新: 关' }}
          </button>
        </div>
      </div>
      <div class="mt-4 flex gap-4 text-sm flex-wrap">
        <div class="flex items-center gap-2">
          <span class="w-3 h-3 bg-green-500 rounded-full"></span>
          <span class="text-gray-600">在线 ({{ onlineCount }})</span>
        </div>
        <div class="flex items-center gap-2">
          <span class="w-3 h-3 bg-red-500 rounded-full"></span>
          <span class="text-gray-600">离线 ({{ offlineCount }})</span>
        </div>
        <div class="flex items-center gap-2">
          <span class="w-3 h-3 bg-yellow-500 rounded-full"></span>
          <span class="text-gray-600">慢速 ({{ slowCount }})</span>
        </div>
        <div v-if="cfLocation.colo" class="flex items-center gap-2">
          <span class="text-blue-600">📍</span>
          <span class="text-gray-600">边缘节点: {{ cfLocation.colo }} ({{ cfLocation.country }})</span>
        </div>
        <div class="ml-auto text-gray-500">
          最后更新: {{ lastUpdate }}
        </div>
      </div>
    </div>

    <!-- Cloudflare 地理位置信息 -->
    <div class="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg shadow-sm p-6 mb-6 border-2 border-blue-200">
      <h2 class="text-lg font-bold text-gray-900 mb-4">🌍 Cloudflare 边缘网络信息</h2>
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="bg-white rounded-lg p-4 shadow-sm">
          <div class="text-gray-600 text-sm mb-1">数据中心代码</div>
          <div class="text-2xl font-bold text-blue-600">{{ cfLocation.colo || '检测中...' }}</div>
          <div class="text-xs text-gray-500 mt-1">{{ cfLocation.coloName || '-' }}</div>
        </div>
        <div class="bg-white rounded-lg p-4 shadow-sm">
          <div class="text-gray-600 text-sm mb-1">国家/地区</div>
          <div class="text-2xl font-bold text-green-600">{{ cfLocation.country || '-' }}</div>
          <div class="text-xs text-gray-500 mt-1">{{ cfLocation.timezone || '-' }}</div>
        </div>
        <div class="bg-white rounded-lg p-4 shadow-sm">
          <div class="text-gray-600 text-sm mb-1">请求 ID</div>
          <div class="text-sm font-mono text-purple-600 break-all">{{ cfLocation.ray || '-' }}</div>
          <div class="text-xs text-gray-500 mt-1">CF-Ray</div>
        </div>
        <div class="bg-white rounded-lg p-4 shadow-sm">
          <div class="text-gray-600 text-sm mb-1">客户端 IP</div>
          <div class="text-lg font-mono text-orange-600">{{ cfLocation.ip || '-' }}</div>
          <div class="text-xs text-gray-500 mt-1">{{ cfLocation.asn || '-' }}</div>
        </div>
      </div>
      <div class="mt-4 p-4 bg-white rounded-lg">
        <div class="text-sm text-gray-600 mb-2">💡 提示：</div>
        <ul class="text-sm text-gray-700 space-y-1">
          <li>• 数据中心代码显示响应请求的 Cloudflare 边缘节点位置</li>
          <li>• 美国客户通常会连接到美国的数据中心（如 LAX, SJC, ORD, IAD 等）</li>
          <li>• 响应时间包含网络延迟 + Worker 处理时间</li>
          <li>• 使用 VPN 切换到美国 IP 可以测试美国客户的实际体验</li>
        </ul>
      </div>
    </div>

    <!-- Workers 状态 -->
    <div class="bg-white rounded-lg shadow-sm p-6 mb-6">
      <h2 class="text-lg font-bold text-gray-900 mb-4">⚙️ Workers 状态</h2>
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div v-for="worker in workers" :key="worker.name" 
             :class="[
               'border-2 rounded-lg p-4 transition-all hover:shadow-md',
               worker.result?.status === 'online' ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'
             ]">
          <div class="flex items-center justify-between mb-2">
            <h3 class="font-semibold text-gray-900">{{ worker.name }}</h3>
            <span :class="worker.result?.status === 'online' ? 'text-green-500' : 'text-red-500'" class="text-2xl">
              {{ worker.result?.status === 'online' ? '●' : '○' }}
            </span>
          </div>
          <div class="text-sm space-y-1">
            <div class="flex justify-between">
              <span class="text-gray-600">状态:</span>
              <span :class="worker.result?.status === 'online' ? 'text-green-600' : 'text-red-600'" class="font-medium">
                {{ worker.result?.status === 'online' ? '在线' : '离线' }}
              </span>
            </div>
            <div class="flex justify-between">
              <span class="text-gray-600">响应时间:</span>
              <span :class="(worker.result?.duration || 0) > 1000 ? 'text-orange-600' : 'text-gray-600'" class="font-medium">
                {{ worker.result?.duration || 0 }}ms
              </span>
            </div>
            <div v-if="worker.result?.statusCode" class="flex justify-between">
              <span class="text-gray-600">状态码:</span>
              <span class="font-medium">{{ worker.result.statusCode }}</span>
            </div>
            <div v-if="worker.result?.cfColo" class="flex justify-between">
              <span class="text-gray-600">边缘节点:</span>
              <span class="font-medium text-blue-600">{{ worker.result.cfColo }}</span>
            </div>
            <div v-if="worker.result?.cfRay" class="text-xs text-gray-500 mt-1 truncate" :title="worker.result.cfRay">
              Ray: {{ worker.result.cfRay }}
            </div>
            <div v-if="worker.result?.error" class="text-red-600 text-xs mt-2">
              {{ worker.result.error }}
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 关键接口监控 -->
    <div class="bg-white rounded-lg shadow-sm p-6 mb-6">
      <h2 class="text-lg font-bold text-gray-900 mb-4">🔌 关键接口监控</h2>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div v-for="api in apis" :key="api.name"
             :class="['border rounded-lg p-4', api.result?.status === 'online' ? 'bg-white' : 'bg-red-50']">
          <div class="flex items-center justify-between mb-2">
            <div>
              <h3 class="font-semibold text-gray-900">{{ api.name }}</h3>
              <p class="text-xs text-gray-500">{{ api.worker }} Worker</p>
            </div>
            <span :class="api.result?.status === 'online' ? 'text-green-500' : 'text-red-500'" class="text-xl">
              {{ api.result?.status === 'online' ? '✓' : '✗' }}
            </span>
          </div>
          <div class="text-sm space-y-1">
            <div class="flex justify-between">
              <span class="text-gray-600">响应:</span>
              <span :class="(api.result?.duration || 0) > 2000 ? 'text-orange-600' : 'text-gray-600'" class="font-medium">
                {{ api.result?.duration || 0 }}ms
              </span>
            </div>
            <div v-if="api.result?.dataCount !== undefined" class="flex justify-between">
              <span class="text-gray-600">数据量:</span>
              <span class="font-medium">{{ api.result.dataCount }}</span>
            </div>
            <div v-if="api.result?.error" class="text-red-600 text-xs mt-2">
              {{ api.result.error }}
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 性能指标 -->
    <div class="bg-white rounded-lg shadow-sm p-6">
      <h2 class="text-lg font-bold text-gray-900 mb-4">📊 性能指标</h2>
      <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div class="bg-blue-50 border-2 border-blue-200 rounded-lg p-4">
          <div class="text-blue-600 text-sm font-medium">Workers 在线率</div>
          <div class="text-3xl font-bold text-blue-900 mt-2">{{ workerOnlineRate }}%</div>
        </div>
        <div class="bg-green-50 border-2 border-green-200 rounded-lg p-4">
          <div class="text-green-600 text-sm font-medium">平均响应时间</div>
          <div class="text-3xl font-bold text-green-900 mt-2">{{ avgWorkerTime }}ms</div>
        </div>
        <div class="bg-purple-50 border-2 border-purple-200 rounded-lg p-4">
          <div class="text-purple-600 text-sm font-medium">API 平均响应</div>
          <div class="text-3xl font-bold text-purple-900 mt-2">{{ avgApiTime }}ms</div>
        </div>
        <div class="bg-orange-50 border-2 border-orange-200 rounded-lg p-4">
          <div class="text-orange-600 text-sm font-medium">慢速服务</div>
          <div class="text-3xl font-bold text-orange-900 mt-2">{{ slowCount }}</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'

interface CheckResult {
  status: 'online' | 'offline'
  duration: number
  statusCode?: number
  message?: string
  error?: string
  dataCount?: number
  cfColo?: string
  cfRay?: string
  cfCountry?: string
}

interface Worker {
  name: string
  url: string
  endpoint: string
  result?: CheckResult
}

interface Api {
  name: string
  worker: string
  url: string
  method?: string
  body?: any
  result?: CheckResult
}

interface CfLocation {
  colo: string
  coloName: string
  country: string
  timezone: string
  ray: string
  ip: string
  asn: string
}

const workers = ref<Worker[]>([
  { name: 'Image Worker', url: 'https://manidala-image.soodooi2018.workers.dev', endpoint: '/api/health' },
  { name: 'Recommendation Worker', url: 'https://manidala-recommendation.soodooi2018.workers.dev', endpoint: '/api/health' },
  { name: 'SDS Worker', url: 'https://manidala-sds.soodooi2018.workers.dev', endpoint: '/health' },
  { name: 'Admin Worker', url: 'https://manidala-admin.soodooi2018.workers.dev', endpoint: '/health' },
  { name: 'Shoplazza Worker', url: 'https://manidala-shoplazza.soodooi2018.workers.dev', endpoint: '/health' },
  { name: 'Scheduler Worker', url: 'https://manidala-scheduler.soodooi2018.workers.dev', endpoint: '/health' }
])

const apis = ref<Api[]>([
  { name: '图片列表', worker: 'Image', url: 'https://manidala-image.soodooi2018.workers.dev/api/images?limit=1' },
  { name: '图片搜索', worker: 'Image', url: 'https://manidala-image.soodooi2018.workers.dev/api/search/text', method: 'POST', body: { query: 'test', limit: 1 } },
  { name: '推荐首页', worker: 'Recommendation', url: 'https://manidala-recommendation.soodooi2018.workers.dev/api/recommend/home?limit=5' },
  { name: '产品列表', worker: 'SDS', url: 'https://manidala-sds.soodooi2018.workers.dev/api/products?limit=5' },
  { name: '基础产品', worker: 'SDS', url: 'https://manidala-sds.soodooi2018.workers.dev/api/base-products?limit=5' },
  { name: '热门标签', worker: 'Image', url: 'https://manidala-image.soodooi2018.workers.dev/api/tags/hot?limit=10' }
])

const autoRefresh = ref(false)
const lastUpdate = ref('-')
let refreshInterval: number | null = null

const cfLocation = ref<CfLocation>({
  colo: '',
  coloName: '',
  country: '',
  timezone: '',
  ray: '',
  ip: '',
  asn: ''
})

// Cloudflare 数据中心名称映射
const coloNames: Record<string, string> = {
  'LAX': 'Los Angeles, USA',
  'SJC': 'San Jose, USA',
  'ORD': 'Chicago, USA',
  'IAD': 'Ashburn, USA',
  'DFW': 'Dallas, USA',
  'SEA': 'Seattle, USA',
  'ATL': 'Atlanta, USA',
  'MIA': 'Miami, USA',
  'EWR': 'Newark, USA',
  'HKG': 'Hong Kong',
  'NRT': 'Tokyo, Japan',
  'SIN': 'Singapore',
  'SYD': 'Sydney, Australia',
  'LHR': 'London, UK',
  'FRA': 'Frankfurt, Germany',
  'CDG': 'Paris, France',
  'AMS': 'Amsterdam, Netherlands'
}

const onlineCount = computed(() => workers.value.filter(w => w.result?.status === 'online').length)
const offlineCount = computed(() => workers.value.filter(w => w.result?.status === 'offline').length)
const slowCount = computed(() => workers.value.filter(w => w.result?.status === 'online' && (w.result?.duration || 0) > 1000).length)

const workerOnlineRate = computed(() => {
  const total = workers.value.length
  return total > 0 ? Math.round((onlineCount.value / total) * 100) : 0
})

const avgWorkerTime = computed(() => {
  const results = workers.value.filter(w => w.result).map(w => w.result!.duration)
  return results.length > 0 ? Math.round(results.reduce((sum, d) => sum + d, 0) / results.length) : 0
})

const avgApiTime = computed(() => {
  const results = apis.value.filter(a => a.result).map(a => a.result!.duration)
  return results.length > 0 ? Math.round(results.reduce((sum, d) => sum + d, 0) / results.length) : 0
})

async function checkWorker(worker: Worker): Promise<CheckResult> {
  const start = performance.now()
  try {
    const res = await fetch(worker.url + worker.endpoint, { signal: AbortSignal.timeout(10000) })
    const duration = Math.round(performance.now() - start)
    const data = await res.json().catch(() => ({}))
    
    // 提取 Cloudflare 响应头
    const cfColo = res.headers.get('cf-colo') || undefined
    const cfRay = res.headers.get('cf-ray') || undefined
    const cfCountry = res.headers.get('cf-ipcountry') || undefined
    
    return {
      status: res.ok ? 'online' : 'offline',
      duration,
      statusCode: res.status,
      message: data.msg || data.message || 'OK',
      cfColo,
      cfRay,
      cfCountry
    }
  } catch (err: any) {
    return {
      status: 'offline',
      duration: Math.round(performance.now() - start),
      error: err.message
    }
  }
}

async function checkApi(api: Api): Promise<CheckResult> {
  const start = performance.now()
  try {
    const options: RequestInit = { signal: AbortSignal.timeout(15000) }
    if (api.method === 'POST') {
      options.method = 'POST'
      options.headers = { 'Content-Type': 'application/json' }
      options.body = JSON.stringify(api.body)
    }
    const res = await fetch(api.url, options)
    const duration = Math.round(performance.now() - start)
    const data = await res.json().catch(() => ({}))
    
    // 提取 Cloudflare 响应头
    const cfColo = res.headers.get('cf-colo') || undefined
    const cfRay = res.headers.get('cf-ray') || undefined
    
    return {
      status: res.ok ? 'online' : 'offline',
      duration,
      statusCode: res.status,
      dataCount: data.data?.length || (Array.isArray(data.data) ? data.data.length : 0),
      cfColo,
      cfRay
    }
  } catch (err: any) {
    return {
      status: 'offline',
      duration: Math.round(performance.now() - start),
      error: err.message
    }
  }
}

// 获取客户端 Cloudflare 信息
async function fetchCfLocation() {
  try {
    const res = await fetch('https://www.cloudflare.com/cdn-cgi/trace')
    const text = await res.text()
    const data: Record<string, string> = {}
    text.split('\n').forEach(line => {
      const [key, value] = line.split('=')
      if (key && value) data[key] = value
    })
    
    cfLocation.value = {
      colo: data.colo || '',
      coloName: coloNames[data.colo] || data.colo || '',
      country: data.loc || '',
      timezone: data.tz || '',
      ray: data.visit_scheme ? `${data.visit_scheme}` : '',
      ip: data.ip || '',
      asn: data.asn || ''
    }
  } catch (err) {
    console.error('Failed to fetch CF location:', err)
  }
}

async function checkAll() {
  lastUpdate.value = '检查中...'
  
  // 检查 Workers
  await Promise.all(workers.value.map(async (worker) => {
    worker.result = await checkWorker(worker)
  }))
  
  // 检查 APIs
  await Promise.all(apis.value.map(async (api) => {
    api.result = await checkApi(api)
  }))
  
  lastUpdate.value = new Date().toLocaleTimeString('zh-CN')
}

function toggleAutoRefresh() {
  autoRefresh.value = !autoRefresh.value
  if (autoRefresh.value) {
    refreshInterval = window.setInterval(checkAll, 30000)
    checkAll()
  } else {
    if (refreshInterval) {
      clearInterval(refreshInterval)
      refreshInterval = null
    }
  }
}

onMounted(() => {
  fetchCfLocation()
  checkAll()
})

onUnmounted(() => {
  if (refreshInterval) {
    clearInterval(refreshInterval)
  }
})
</script>

<style scoped>
.system-monitor {
  padding: 1rem;
}
</style>
