<template>
  <div class="space-y-6">
    <!-- Sync Progress Toast -->
    <Teleport to="body">
      <Transition name="slide-down">
        <div v-if="syncProgress.show" class="fixed top-4 right-4 z-50 bg-white rounded-lg shadow-lg border border-slate-200 p-4 min-w-[280px]">
          <div class="flex items-center justify-between mb-2">
            <span class="font-medium text-slate-800">{{ syncProgress.title }}</span>
            <button v-if="!syncProgress.active" class="text-slate-400 hover:text-slate-600" @click="syncProgress.show = false">✕</button>
          </div>
          <div class="text-sm text-slate-600 mb-2">{{ syncProgress.message }}</div>
          <div v-if="syncProgress.active" class="w-full bg-slate-200 rounded-full h-2">
            <div class="bg-primary-500 h-2 rounded-full transition-all duration-300" :style="{ width: `${syncProgress.percent}%` }"></div>
          </div>
          <div v-if="syncProgress.errors.length > 0" class="mt-2 text-xs text-red-500">{{ syncProgress.errors.length }} errors</div>
        </div>
      </Transition>
    </Teleport>

    <!-- Header with Filters -->
    <div class="glass-card rounded-lg p-4 flex items-center justify-between flex-wrap gap-3">
      <div class="flex items-center gap-3 flex-wrap">
        <div class="text-sm text-slate-600" title="Local / SDS Total">
          <span class="font-semibold text-slate-800">{{ pagination.total }}</span> / <span class="text-primary-600">{{ sdsTotal || '?' }}</span>
        </div>
        <select v-model="filters.status" class="input w-28 text-sm" @change="loadData">
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
        <select v-model="filters.hasDetail" class="input w-28 text-sm" @change="loadData">
          <option value="">All Detail</option>
          <option value="1">Has Detail</option>
          <option value="0">No Detail</option>
        </select>
        <select v-model="filters.market" class="input w-28 text-sm" @change="loadData">
          <option value="">All Market</option>
          <option v-for="m in MARKETS" :key="m.id" :value="m.id">{{ m.name }}</option>
        </select>
        <span class="text-slate-300">|</span>
        <select v-model="selectedLevel1" class="input w-36 text-sm" @change="onLevel1Change">
          <option value="">All Categories</option>
          <option v-for="cat in level1Categories" :key="cat.id" :value="cat.id">{{ cat.name }} ({{ cat.totalCount || cat.count || 0 }})</option>
        </select>
        <select v-model="selectedLevel2" class="input w-36 text-sm" :disabled="!selectedLevel1" @change="onLevel2Change">
          <option value="">{{ selectedLevel1 ? 'Sub Category' : '-' }}</option>
          <option v-for="cat in level2Categories" :key="cat.id" :value="cat.id">{{ cat.name }} ({{ cat.totalCount || cat.count || 0 }})</option>
        </select>
        <select v-model="selectedLevel3" class="input w-36 text-sm" :disabled="!selectedLevel2" @change="onLevel3Change">
          <option value="">{{ selectedLevel2 ? 'Sub Sub' : '-' }}</option>
          <option v-for="cat in level3Categories" :key="cat.id" :value="cat.id">{{ cat.name }} ({{ cat.count || 0 }})</option>
        </select>
        <button v-if="selectedLevel1" class="text-xs text-slate-400 hover:text-red-500" @click="clearCategoryFilter">✕</button>
      </div>
      <div class="flex items-center gap-2">
        <button class="btn btn-outline btn-sm" title="Settings" @click="showSettingsDialog = true"><Icon name="settings" size="sm" /></button>
        <button class="btn btn-outline btn-sm" :disabled="syncingDetail" @click="handleSyncDetail">
          <Icon name="download" size="sm" :class="{ 'animate-bounce': syncingDetail }" /> Detail
          <span v-if="detailStats.pending > 0" class="ml-1 px-1.5 py-0.5 text-xs bg-orange-100 text-orange-700 rounded-full">{{ detailStats.pending }}</span>
        </button>
        <button class="btn btn-secondary btn-sm" :disabled="syncing" @click="showSyncDialog = true">
          <Icon name="refresh-cw" size="sm" :class="{ 'animate-spin': syncing }" /> Sync
        </button>
      </div>
    </div>

    <!-- Data Grid -->
    <DataGrid :data="list" :columns="columns" :loading="loading" :pagination="pagination" storage-key="base-products"
      search-placeholder="Search products..." empty-icon="package" empty-title="No products" empty-description="Sync products from SDS first"
      :row-class="getRowClass" selectable row-key="sds_id" @search="handleSearch" @page-change="handlePageChange"
      @page-size-change="handlePageSizeChange" @selection-change="handleSelectionChange">
      <template #batch-actions="{ selected, clear }">
        <div class="flex items-center gap-2">
          <select v-model="batchAction.market" class="input w-24 text-sm" @change="applyBatchMarket(selected, clear)">
            <option value="">Market</option>
            <option v-for="m in MARKETS" :key="m.id" :value="m.id">{{ m.name }}</option>
          </select>
          <select v-model="batchAction.status" class="input w-24 text-sm" @change="applyBatchStatus(selected, clear)">
            <option value="">Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
          <button class="btn btn-sm btn-outline text-orange-600 border-orange-300 hover:bg-orange-50" @click="showBatchShippingDialog(selected)">Shipping</button>
          <button class="btn btn-sm btn-outline text-blue-600 border-blue-300 hover:bg-blue-50" :disabled="batchTranslating" @click="batchTranslate(selected, clear)">
            <Icon name="globe" size="sm" :class="{ 'animate-spin': batchTranslating }" /> Translate
          </button>
        </div>
      </template>
      <template #empty-action>
        <button class="btn btn-primary" @click="showSyncDialog = true"><Icon name="refresh-cw" size="sm" /> Sync SDS</button>
      </template>
    </DataGrid>

    <!-- Batch Shipping Dialog -->
    <BaseModal v-model:visible="batchShippingVisible" title="Batch Update Shipping" size="small">
      <div class="space-y-4">
        <p class="text-sm text-slate-600">Update shipping fee for {{ batchShippingItems.length }} products</p>
        <div><label class="label">Shipping Fee ($)</label><input v-model.number="batchShippingValue" type="number" step="0.01" class="input" placeholder="e.g. 5.99" /></div>
      </div>
      <template #footer>
        <button class="btn btn-secondary" @click="batchShippingVisible = false">Cancel</button>
        <button class="btn btn-primary" :disabled="batchUpdating" @click="applyBatchShipping">{{ batchUpdating ? 'Updating...' : 'Apply' }}</button>
      </template>
    </BaseModal>

    <!-- Sync Dialog -->
    <BaseModal v-model:visible="showSyncDialog" title="Sync SDS Product List" size="medium">
      <div class="space-y-4">
        <p class="text-sm text-slate-600">Sync product list from SDS API. Each page contains 100 products.</p>
        <div class="p-3 bg-blue-50 rounded-lg text-sm text-blue-700">
          <p>Current: <strong>{{ pagination.total }}</strong> products in database</p>
          <p>SDS Total: <strong>{{ sdsTotal || 'Unknown' }}</strong> products available</p>
        </div>
        <div>
          <label class="label">Number of pages to sync</label>
          <input v-model.number="syncForm.pages" type="number" class="input" min="1" max="20" />
          <p class="text-xs text-slate-500 mt-1">Will sync {{ syncForm.pages * 100 }} products. Max 20 pages per request.</p>
        </div>
      </div>
      <template #footer>
        <button class="btn btn-secondary" @click="showSyncDialog = false">Cancel</button>
        <button class="btn btn-primary" :disabled="syncing" @click="handleSync">{{ syncing ? 'Syncing...' : 'Start Sync' }}</button>
      </template>
    </BaseModal>

    <!-- Settings Dialog -->
    <BaseModal v-model:visible="showSettingsDialog" title="Pricing Settings" size="medium">
      <div class="space-y-4">
        <div>
          <label class="label">CNY to USD Exchange Rate</label>
          <input v-model.number="settingsForm.cny_to_usd_rate" type="number" step="0.001" class="input" placeholder="e.g. 0.14" />
          <p class="text-xs text-slate-500 mt-1">Current: 1 CNY = {{ settingsForm.cny_to_usd_rate }} USD</p>
        </div>
        <div>
          <label class="label">Base Profit Margin (%)</label>
          <input v-model.number="settingsForm.profit_margin_percent" type="number" step="1" class="input" placeholder="e.g. 50" />
          <p class="text-xs text-slate-500 mt-1">Sell Price = Cost USD / (1 - Margin%)</p>
        </div>
        <div class="p-3 bg-slate-50 rounded-lg text-sm">
          <p class="font-medium text-slate-700 mb-1">Example:</p>
          <p class="text-slate-600">Cost: ¥100 × {{ settingsForm.cny_to_usd_rate }} = ${{ (100 * settingsForm.cny_to_usd_rate).toFixed(2) }}</p>
          <p class="text-slate-600">Sell: ${{ (100 * settingsForm.cny_to_usd_rate).toFixed(2) }} / (1 - {{ settingsForm.profit_margin_percent }}%) = ${{ (100 * settingsForm.cny_to_usd_rate / (1 - settingsForm.profit_margin_percent / 100)).toFixed(2) }}</p>
        </div>
      </div>
      <template #footer>
        <button class="btn btn-secondary" @click="showSettingsDialog = false">Cancel</button>
        <button class="btn btn-primary" :disabled="savingSettings" @click="saveSettings">{{ savingSettings ? 'Saving...' : 'Save' }}</button>
      </template>
    </BaseModal>

    <!-- Product Detail Dialog -->
    <BaseModal v-model:visible="showDetailDialog" :title="detailProduct?.english_name || detailProduct?.name || 'Product Detail'" size="large">
      <div v-if="loadingDetail" class="flex items-center justify-center py-12">
        <Icon name="loader" size="lg" class="animate-spin text-primary-500" />
      </div>
      <div v-else-if="detailProduct" class="space-y-4">
        <div class="flex gap-4">
          <img :src="detailProduct.img_url || detailProduct.thumb_img_url" class="w-32 h-32 rounded-lg object-cover bg-slate-100" />
          <div class="flex-1 space-y-2">
            <p class="text-lg font-medium text-slate-900">{{ detailProduct.english_name || detailProduct.name }}</p>
            <p v-if="detailProduct.english_name" class="text-sm text-slate-500">{{ detailProduct.name }}</p>
            <p class="text-sm text-slate-600"><span class="font-medium">SKU:</span> {{ detailProduct.sku || '-' }}</p>
            <p class="text-sm text-slate-600"><span class="font-medium">ID:</span> {{ detailProduct.sds_id }}</p>
          </div>
        </div>
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-slate-50 rounded-lg">
          <div><p class="text-xs text-slate-500">Cost (CNY)</p><p class="font-medium text-primary-600">¥{{ detailProduct.current_price?.toFixed(2) || '-' }}</p></div>
          <div><p class="text-xs text-slate-500">Shipping</p><p class="font-medium text-orange-600">${{ detailProduct.shipping_fee?.toFixed(2) || '0' }}</p></div>
          <div><p class="text-xs text-slate-500">USD Price</p><p class="font-medium text-green-600">${{ detailProduct.price_usd?.toFixed(2) || '-' }}</p></div>
          <div><p class="text-xs text-slate-500">Weight</p><p class="font-medium">{{ detailProduct.weight ? `${detailProduct.weight}g` : '-' }}</p></div>
        </div>
        <div class="grid grid-cols-2 gap-4">
          <div><p class="text-xs text-slate-500 mb-1">Status</p><span :class="detailProduct.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'" class="px-2 py-1 text-xs rounded-full">{{ detailProduct.status === 'active' ? 'ON' : 'OFF' }}</span></div>
          <div><p class="text-xs text-slate-500 mb-1">Market</p><p class="font-medium">{{ detailProduct.market || '-' }}</p></div>
        </div>
        <div v-if="detailProduct.note"><p class="text-xs text-slate-500 mb-1">Note</p><p class="text-sm text-slate-700 bg-yellow-50 p-2 rounded">{{ detailProduct.note }}</p></div>
      </div>
      <template #footer>
        <button class="btn btn-secondary" @click="showDetailDialog = false">Close</button>
      </template>
    </BaseModal>
  </div>
</template>


<script setup lang="ts">
import { ref, computed, onMounted, h } from 'vue'
import { useRouter } from 'vue-router'
import { createColumnHelper } from '@tanstack/vue-table'
import api from '@/services/api'
import Icon from '@/components/common/Icon.vue'
import DataGrid from '@/components/common/DataGrid.vue'
import BaseModal from '@/components/common/BaseModal.vue'
import EditableCell from '@/components/common/EditableCell.vue'

interface BaseProduct {
  id: number
  sds_id: number
  name: string
  english_name?: string
  sku?: string
  img_url?: string
  thumb_img_url?: string
  category_id?: number
  market?: string
  current_price?: number
  original_price?: number
  cost_price?: number
  shipping_fee?: number
  price_usd?: number
  weight?: number
  status: string
  has_detail: number
  synced_at?: string
  detail_synced_at?: string
  note?: string
}

const MARKETS = [
  { id: 'US', name: 'US' },
  { id: 'MX', name: 'Mexico' },
  { id: 'CA', name: 'Canada' },
  { id: 'EU', name: 'Europe' },
  { id: 'IN', name: 'India' }
]

// State
const list = ref<BaseProduct[]>([])
const loading = ref(false)
const syncing = ref(false)
const syncingDetail = ref(false)
const showSyncDialog = ref(false)
const showSettingsDialog = ref(false)
const savingSettings = ref(false)
const sdsTotal = ref(0)
const categories = ref<any[]>([])
const detailStats = ref({ synced: 0, pending: 0 })
const settingsForm = ref({ cny_to_usd_rate: 0.14, profit_margin_percent: 50 })
const syncProgress = ref({ show: false, active: false, title: '', message: '', percent: 0, errors: [] as any[] })
const selectedLevel1 = ref<number | ''>('')
const selectedLevel2 = ref<number | ''>('')
const selectedLevel3 = ref<number | ''>('')
const pagination = ref({ page: 1, limit: 20, total: 0 })
const filters = ref({ search: '', status: '', hasDetail: '', categoryId: '', market: '' })
const syncForm = ref({ pages: 3 })
const batchAction = ref({ market: '', status: '' })
const batchShippingVisible = ref(false)
const batchShippingValue = ref<number | null>(null)
const batchShippingItems = ref<BaseProduct[]>([])
const batchUpdating = ref(false)
const batchTranslating = ref(false)
const showDetailDialog = ref(false)
const loadingDetail = ref(false)
const detailProduct = ref<BaseProduct | null>(null)
const selectedProducts = ref<BaseProduct[]>([])
const pricingConfig = ref({ cny_to_usd_rate: 0.14, profit_margin_percent: 50 })

const level1Categories = computed(() => categories.value)
const level2Categories = computed(() => {
  if (!selectedLevel1.value) return []
  const parent = categories.value.find(c => c.id === selectedLevel1.value)
  return parent?.children || []
})
const level3Categories = computed(() => {
  if (!selectedLevel2.value) return []
  const parent = level2Categories.value.find((c: any) => c.id === selectedLevel2.value)
  return parent?.children || []
})

function onLevel1Change() { selectedLevel2.value = ''; selectedLevel3.value = ''; updateCategoryFilter() }
function onLevel2Change() { selectedLevel3.value = ''; updateCategoryFilter() }
function onLevel3Change() { updateCategoryFilter() }

function collectCategoryIds(category: any): number[] {
  const ids = [category.id]
  if (category.children?.length) {
    for (const child of category.children) ids.push(...collectCategoryIds(child))
  }
  return ids
}

function getSelectedCategoryIds(): string {
  if (selectedLevel3.value) return String(selectedLevel3.value)
  if (selectedLevel2.value) {
    const cat = level2Categories.value.find((c: any) => c.id === selectedLevel2.value)
    return cat ? collectCategoryIds(cat).join(',') : String(selectedLevel2.value)
  }
  if (selectedLevel1.value) {
    const cat = categories.value.find(c => c.id === selectedLevel1.value)
    return cat ? collectCategoryIds(cat).join(',') : String(selectedLevel1.value)
  }
  return ''
}

function updateCategoryFilter() { filters.value.categoryId = getSelectedCategoryIds(); pagination.value.page = 1; loadData() }
function clearCategoryFilter() { selectedLevel1.value = ''; selectedLevel2.value = ''; selectedLevel3.value = ''; filters.value.categoryId = ''; pagination.value.page = 1; loadData() }

const router = useRouter()
const columnHelper = createColumnHelper<BaseProduct>()

function calculateUsdPrice(costCny: number): number {
  const costUsd = costCny * pricingConfig.value.cny_to_usd_rate
  const marginPercent = pricingConfig.value.profit_margin_percent / 100
  if (marginPercent >= 1) return costUsd * 10
  return costUsd / (1 - marginPercent)
}

function getProductUsd(row: BaseProduct): number {
  return row.price_usd || (row.current_price ? calculateUsdPrice(row.current_price) : 0)
}

function getSellPrice(row: BaseProduct): number {
  return getProductUsd(row) + (row.shipping_fee || 0)
}

function calculateMargin(row: BaseProduct): string {
  const sellPrice = getSellPrice(row)
  const costUsd = (row.current_price || 0) * pricingConfig.value.cny_to_usd_rate
  if (!sellPrice || sellPrice <= 0) return '0'
  return (((sellPrice - costUsd) / sellPrice) * 100).toFixed(0)
}

function getMarginClass(row: BaseProduct): string {
  const margin = parseFloat(calculateMargin(row))
  if (margin >= 40) return 'text-green-600 font-medium'
  if (margin >= 25) return 'text-blue-600'
  if (margin >= 10) return 'text-orange-500'
  return 'text-red-500'
}

async function updateProductName(row: BaseProduct, value: string) {
  try { await api.put(`/v2/base-products/${row.sds_id}/name`, { english_name: value }); row.english_name = value }
  catch (e: any) { alert('Update failed: ' + e.message) }
}
async function updateShipping(row: BaseProduct, value: number) {
  try { await api.put(`/v2/base-products/${row.sds_id}/shipping`, { shipping_fee: value }); row.shipping_fee = value }
  catch (e: any) { alert('Update failed: ' + e.message) }
}
async function updatePriceUsd(row: BaseProduct, value: number) {
  try { await api.put(`/v2/base-products/${row.sds_id}/price`, { price_usd: value }); row.price_usd = value }
  catch (e: any) { alert('Update failed: ' + e.message) }
}
async function updateMarket(row: BaseProduct, value: string) {
  try { await api.put(`/v2/base-products/${row.sds_id}/market`, { market: value }); row.market = value }
  catch (e: any) { alert('Update failed: ' + e.message) }
}
async function toggleStatus(row: BaseProduct) {
  const newStatus = row.status === 'active' ? 'inactive' : 'active'
  try { await api.put(`/v2/base-products/${row.sds_id}/status`, { status: newStatus }); row.status = newStatus }
  catch (e: any) { alert('Update failed: ' + e.message) }
}
async function updateNote(row: BaseProduct, value: string) {
  try { await api.put(`/v2/base-products/${row.sds_id}/note`, { note: value }); row.note = value }
  catch (e: any) { alert('Update failed: ' + e.message) }
}

function openDetailModal(row: BaseProduct) {
  router.push({ name: 'BaseProductDetail', params: { id: row.sds_id } })
}


// Columns definition
const columns = computed(() => [
  columnHelper.accessor('sds_id', {
    header: 'ID',
    size: 70,
    enableHiding: false,
    cell: (info) => {
      const row = info.row.original
      return h('div', { class: 'flex flex-col' }, [
        h('span', { class: 'text-slate-700 text-xs font-medium' }, info.getValue()),
        h('button', { class: 'text-primary-500 hover:text-primary-700 text-xs text-left', onClick: () => openDetailModal(row) }, 'View')
      ])
    }
  }),
  columnHelper.accessor('name', {
    header: 'Product',
    size: 100,
    cell: (info) => {
      const row = info.row.original
      return h('div', { class: 'flex items-center overflow-hidden' }, [
        h('img', { src: row.img_url || row.thumb_img_url || 'https://via.placeholder.com/40', class: `w-10 h-10 min-w-[40px] rounded object-cover mr-2 bg-slate-100 ${row.status !== 'active' ? 'opacity-50 grayscale' : ''}` }),
        h('div', { class: 'flex-1 min-w-0 overflow-hidden' }, [
          h(EditableCell, { value: row.english_name || row.name, type: 'text', displayClass: `text-sm font-medium line-clamp-2 ${row.status === 'active' ? 'text-slate-900' : 'text-red-400'}`, onSave: (val: string) => updateProductName(row, val) })
        ])
      ])
    }
  }),
  columnHelper.accessor('current_price', {
    header: 'Cost',
    size: 60,
    cell: (info) => h('span', { class: 'text-primary-600 text-xs' }, info.getValue() ? `¥${info.getValue()?.toFixed(0)}` : '-')
  }),
  columnHelper.accessor('shipping_fee', {
    header: 'Ship',
    size: 60,
    cell: (info) => h(EditableCell, { value: info.row.original.shipping_fee, type: 'number', prefix: '$', displayClass: 'text-orange-600 text-xs', onSave: (val: number) => updateShipping(info.row.original, val) })
  }),
  columnHelper.display({
    id: 'usd',
    header: 'USD',
    size: 65,
    cell: (info) => {
      const row = info.row.original
      const usd = getProductUsd(row)
      return h(EditableCell, { value: row.price_usd || usd, type: 'number', prefix: '$', displayClass: 'text-green-600 text-xs font-medium', onSave: (val: number) => updatePriceUsd(row, val) })
    }
  }),
  columnHelper.display({
    id: 'sellPrice',
    header: 'Sell',
    size: 60,
    cell: (info) => h('span', { class: 'text-blue-600 text-xs font-bold' }, getSellPrice(info.row.original) ? `$${getSellPrice(info.row.original).toFixed(0)}` : '-')
  }),
  columnHelper.display({
    id: 'margin',
    header: '%',
    size: 45,
    cell: (info) => h('span', { class: `text-xs ${getMarginClass(info.row.original)}` }, `${calculateMargin(info.row.original)}%`)
  }),
  columnHelper.accessor('note', {
    header: 'Note',
    size: 100,
    cell: (info) => h(EditableCell, { value: info.row.original.note || '', type: 'text', displayClass: 'text-xs text-slate-500 truncate max-w-[90px]', placeholder: 'Add note...', onSave: (val: string) => updateNote(info.row.original, val) })
  }),
  columnHelper.accessor('status', {
    header: 'Status',
    size: 60,
    cell: (info) => {
      const row = info.row.original
      return h('button', { class: `px-2 py-0.5 text-xs rounded-full cursor-pointer font-medium ${row.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`, onClick: () => toggleStatus(row) }, row.status === 'active' ? 'ON' : 'OFF')
    }
  }),
  columnHelper.accessor('sku', { header: 'SKU', size: 80, cell: (info) => h('span', { class: 'text-xs text-slate-600 truncate' }, info.getValue() || '-') }),
  columnHelper.accessor('weight', { header: 'Weight', size: 60, cell: (info) => h('span', { class: 'text-xs text-slate-500' }, info.getValue() ? `${info.getValue()}g` : '-') }),
  columnHelper.accessor('category_id', { header: 'Cat', size: 50, cell: (info) => h('span', { class: 'text-xs text-slate-500' }, info.getValue() || '-') }),
  columnHelper.accessor('has_detail', { header: 'Detail', size: 50, cell: (info) => h('span', { class: info.getValue() ? 'text-green-600 text-xs' : 'text-slate-400 text-xs' }, info.getValue() ? '✓' : '✗') }),
  columnHelper.accessor('synced_at', { header: 'Synced', size: 70, cell: (info) => h('span', { class: 'text-xs text-slate-500' }, info.getValue() ? new Date(info.getValue()!).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit' }) : '-') }),
  columnHelper.accessor('market', {
    header: 'Mkt',
    size: 70,
    cell: (info) => {
      const row = info.row.original
      return h('select', { class: 'text-xs border rounded px-1 py-0.5 bg-blue-50 text-blue-700 w-14', value: row.market || '', onChange: (e: Event) => updateMarket(row, (e.target as HTMLSelectElement).value) }, [
        h('option', { value: '' }, '-'),
        ...MARKETS.map(m => h('option', { value: m.id, key: m.id }, m.id))
      ])
    }
  })
])

function getRowClass(row: BaseProduct): string {
  return row.status === 'active' ? 'bg-green-50/50 hover:bg-green-50' : 'bg-red-50/30 hover:bg-red-50'
}


// Data loading functions
async function loadData() {
  loading.value = true
  try {
    const params: any = { page: pagination.value.page, limit: pagination.value.limit }
    if (filters.value.search) params.search = filters.value.search
    if (filters.value.status) params.status = filters.value.status
    if (filters.value.hasDetail) params.has_detail = filters.value.hasDetail
    if (filters.value.categoryId) {
      if (filters.value.categoryId.includes(',')) params.category_ids = filters.value.categoryId
      else params.category_id = filters.value.categoryId
    }
    if (filters.value.market) params.market = filters.value.market
    const res: any = await api.get('/v2/base-products', { params })
    if (res.code === 200) { list.value = res.data || []; pagination.value.total = res.meta?.total || 0 }
  } catch (e) { console.error('Load data error:', e) }
  loading.value = false
}

async function loadCategories() {
  try {
    const res: any = await api.get('/v2/categories')
    if (res.code === 200) categories.value = res.data?.tree || []
  } catch (e) { console.error('Load categories error:', e) }
}

async function loadSdsTotal() {
  try {
    const res: any = await api.get('/v1/status/sds-total')
    if (res.code === 200) sdsTotal.value = res.data?.total || 0
  } catch (e) { console.error('Load SDS total error:', e) }
}

async function loadDetailStats() {
  try {
    const res: any = await api.get('/v1/status/sds-detail')
    if (res.code === 200) {
      detailStats.value = { synced: res.data.totalWithDetail || 0, pending: (res.data.totalInDb || 0) - (res.data.totalWithDetail || 0) }
    }
  } catch (e) { console.error('Load detail stats error:', e) }
}

async function loadPricingConfig() {
  try {
    const res: any = await api.get('/v2/pricing/config')
    if (res.code === 200 && res.data) {
      const rate = parseFloat(res.data.cny_to_usd_rate) || 0.14
      const margin = parseFloat(res.data.profit_margin) || 0.5
      pricingConfig.value = { cny_to_usd_rate: rate, profit_margin_percent: margin * 100 }
      settingsForm.value = { cny_to_usd_rate: rate, profit_margin_percent: margin * 100 }
    }
  } catch (e) { console.error('Load pricing config error:', e) }
}

async function saveSettings() {
  savingSettings.value = true
  try {
    const res: any = await api.put('/v2/pricing/config', { cny_to_usd_rate: settingsForm.value.cny_to_usd_rate, profit_margin: settingsForm.value.profit_margin_percent / 100 })
    if (res.code === 200) {
      pricingConfig.value = { ...settingsForm.value }
      showSettingsDialog.value = false
      loadData()
    } else { alert('Save failed: ' + (res.msg || 'Unknown error')) }
  } catch (e: any) { alert('Save failed: ' + e.message) }
  savingSettings.value = false
}

// Event handlers
function handleSearch(value: string) { filters.value.search = value; pagination.value.page = 1; loadData() }
function handlePageChange(page: number) { pagination.value.page = page; loadData() }
function handlePageSizeChange(size: number) { pagination.value.limit = size; pagination.value.page = 1; loadData() }
function handleSelectionChange(rows: BaseProduct[]) { selectedProducts.value = rows }

// Batch operations
async function applyBatchMarket(selected: BaseProduct[], clear: () => void) {
  const market = batchAction.value.market
  if (!market || selected.length === 0) return
  batchUpdating.value = true
  try {
    await api.post('/v2/base-products/batch/market', { sds_ids: selected.map(p => p.sds_id), market })
    selected.forEach(p => { const item = list.value.find(i => i.sds_id === p.sds_id); if (item) item.market = market })
    clear()
  } catch (e: any) { alert('Batch update failed: ' + e.message) }
  batchAction.value.market = ''
  batchUpdating.value = false
}

async function applyBatchStatus(selected: BaseProduct[], clear: () => void) {
  const status = batchAction.value.status
  if (!status || selected.length === 0) return
  batchUpdating.value = true
  try {
    await api.post('/v2/base-products/batch/status', { sds_ids: selected.map(p => p.sds_id), status })
    selected.forEach(p => { const item = list.value.find(i => i.sds_id === p.sds_id); if (item) item.status = status })
    clear()
  } catch (e: any) { alert('Batch update failed: ' + e.message) }
  batchAction.value.status = ''
  batchUpdating.value = false
}

function showBatchShippingDialog(selected: BaseProduct[]) {
  batchShippingItems.value = selected
  batchShippingValue.value = null
  batchShippingVisible.value = true
}

async function applyBatchShipping() {
  if (batchShippingValue.value === null || batchShippingItems.value.length === 0) return
  batchUpdating.value = true
  try {
    await api.post('/v2/base-products/batch/shipping', { sds_ids: batchShippingItems.value.map(p => p.sds_id), shipping_fee: batchShippingValue.value })
    batchShippingItems.value.forEach(p => { const item = list.value.find(i => i.sds_id === p.sds_id); if (item) item.shipping_fee = batchShippingValue.value! })
    batchShippingVisible.value = false
  } catch (e: any) { alert('Batch update failed: ' + e.message) }
  batchUpdating.value = false
}

async function batchTranslate(selected: BaseProduct[], clear: () => void) {
  if (selected.length === 0) return
  // 只翻译没有英文名的产品
  const toTranslate = selected.filter(p => !p.english_name || p.english_name === p.name)
  if (toTranslate.length === 0) {
    alert('All selected products already have English names')
    return
  }
  batchTranslating.value = true
  syncProgress.value = { show: true, active: true, title: 'Translating', message: `0 / ${toTranslate.length}`, percent: 0, errors: [] }
  let translated = 0
  for (const product of toTranslate) {
    try {
      const res: any = await api.post(`/v2/base-products/${product.sds_id}/translate`)
      if (res.code === 200 && res.data?.english_name) {
        product.english_name = res.data.english_name
        translated++
      }
    } catch (e: any) {
      syncProgress.value.errors.push({ sds_id: product.sds_id, error: e.message })
    }
    syncProgress.value.message = `${translated} / ${toTranslate.length}`
    syncProgress.value.percent = Math.round((translated / toTranslate.length) * 100)
  }
  syncProgress.value.active = false
  syncProgress.value.message = `Done: ${translated} translated, ${syncProgress.value.errors.length} errors`
  batchTranslating.value = false
  clear()
}

async function handleSync() {
  syncing.value = true
  try {
    const res: any = await api.post('/v2/sync/base-products', { pages: syncForm.value.pages }, { timeout: 120000 })
    if (res.code === 200) {
      alert(`Synced: ${res.data.created} new, ${res.data.updated} updated. Total in SDS: ${res.data.total}`)
      sdsTotal.value = res.data.total || sdsTotal.value
      showSyncDialog.value = false
      loadData()
      loadDetailStats()
    }
  } catch (e: any) { alert('Sync failed: ' + (e.message || 'Network error. Try fewer pages.')) }
  syncing.value = false
}

async function handleSyncDetail() {
  syncingDetail.value = true
  syncProgress.value = { show: true, active: true, title: 'Syncing Details', message: 'Starting...', percent: 0, errors: [] }
  const totalPending = detailStats.value.pending
  let totalSynced = 0
  let allErrors: any[] = []
  const maxRounds = Math.ceil(totalPending / 10) || 1
  for (let round = 0; round < maxRounds; round++) {
    try {
      const res: any = await api.post('/v2/sync/base-products/detail', { batchSize: 10 })
      if (res.code === 200) {
        totalSynced += res.data.synced || 0
        if (res.data.errors) allErrors = [...allErrors, ...res.data.errors]
        const remaining = res.data.pending || 0
        const percent = totalPending > 0 ? Math.round(((totalPending - remaining) / totalPending) * 100) : 100
        syncProgress.value = { ...syncProgress.value, message: `Synced ${totalSynced}, ${remaining} remaining`, percent, errors: allErrors }
        if (remaining === 0 || res.data.synced === 0) break
      } else break
    } catch (e: any) { allErrors.push({ error: e.message }); break }
  }
  syncProgress.value = { ...syncProgress.value, active: false, title: 'Sync Complete', message: `Synced ${totalSynced} products` + (allErrors.length > 0 ? `, ${allErrors.length} errors` : ''), percent: 100 }
  if (allErrors.length === 0) setTimeout(() => { syncProgress.value.show = false }, 3000)
  loadDetailStats()
  loadData()
  syncingDetail.value = false
}

onMounted(() => { loadData(); loadCategories(); loadSdsTotal(); loadDetailStats(); loadPricingConfig() })
</script>

<style scoped>
.slide-down-enter-active, .slide-down-leave-active { transition: all 0.3s ease; }
.slide-down-enter-from, .slide-down-leave-to { opacity: 0; transform: translateY(-20px); }
</style>
