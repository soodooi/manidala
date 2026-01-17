<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex items-center justify-between">
      <div class="flex items-center gap-4">
        <div class="text-sm text-slate-600">
          <span class="font-semibold text-slate-800">{{ pagination.total }}</span> / <span class="text-primary-600">{{ shoplazzaTotal }}</span> products
        </div>
        <select v-model="filters.status" class="input w-32" @change="loadData">
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="draft">Draft</option>
          <option value="archived">Archived</option>
        </select>
        <select v-model="filters.vendor" class="input w-32" @change="loadData">
          <option value="">All Vendors</option>
          <option v-for="v in vendors" :key="v" :value="v">{{ v }}</option>
        </select>
      </div>
      <div class="flex items-center gap-3">
        <button class="btn btn-secondary" :disabled="syncing" @click="showSyncDialog = true">
          <Icon name="refresh-cw" size="sm" :class="{ 'animate-spin': syncing }" />
          Sync Shoplazza
        </button>
        <button class="btn btn-primary">
          <Icon name="plus" size="sm" />
          Add Product
        </button>
      </div>
    </div>

    <!-- Batch Actions Bar -->
    <div v-if="selectedIds.length > 0" class="glass-card px-4 py-3 rounded-lg flex items-center gap-4">
      <span class="text-sm text-slate-600">Selected <strong>{{ selectedIds.length }}</strong> items</span>
      <button class="btn btn-outline btn-sm" @click="handleBatchPublish">Publish</button>
      <button class="btn btn-outline btn-sm" @click="handleBatchUnpublish">Unpublish</button>
      <button class="btn btn-outline btn-sm" @click="selectedIds = []">Clear</button>
    </div>

    <!-- Data Grid -->
    <DataGrid
      :data="list"
      :columns="columns"
      :loading="loading"
      :pagination="pagination"
      storage-key="end-products"
      search-placeholder="Search products..."
      empty-icon="sparkles"
      empty-title="No products"
      empty-description="Sync products from Shoplazza"
      :row-class="getRowClass"
      @search="handleSearch"
      @page-change="handlePageChange"
      @page-size-change="handlePageSizeChange"
    >
      <template #empty-action>
        <button class="btn btn-primary" @click="showSyncDialog = true">
          <Icon name="refresh-cw" size="sm" />
          Sync Shoplazza
        </button>
      </template>
    </DataGrid>

    <!-- Sync Dialog -->
    <BaseModal v-model:visible="showSyncDialog" title="Sync Shoplazza Products" size="medium">
      <div class="space-y-4">
        <p class="text-sm text-slate-600">Sync products from your Shoplazza store.</p>
        <div class="glass-card p-4 rounded-lg">
          <p class="text-sm"><strong>Store:</strong> {{ shopName }}</p>
          <p class="text-sm"><strong>Products in store:</strong> {{ shoplazzaTotal }}</p>
        </div>
      </div>
      <template #footer>
        <button class="btn btn-secondary" @click="showSyncDialog = false">Cancel</button>
        <button class="btn btn-primary" :disabled="syncing" @click="handleSync">
          {{ syncing ? 'Syncing...' : 'Start Sync' }}
        </button>
      </template>
    </BaseModal>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, h } from 'vue'
import { createColumnHelper } from '@tanstack/vue-table'
import api from '@/services/api'
import Icon from '@/components/common/Icon.vue'
import DataGrid from '@/components/common/DataGrid.vue'
import BaseModal from '@/components/common/BaseModal.vue'
import EditableCell from '@/components/common/EditableCell.vue'

// Types
interface EndProduct {
  id: number
  shoplazza_id: string
  title: string
  vendor?: string
  product_type?: string
  price?: number
  compare_at_price?: number
  image_src?: string
  status: string
  published_at?: string
  created_at?: string
  note?: string
}

// State
const list = ref<EndProduct[]>([])
const loading = ref(false)
const syncing = ref(false)
const showSyncDialog = ref(false)
const shoplazzaTotal = ref(0)
const shopName = ref('manidala')
const vendors = ref<string[]>([])
const selectedIds = ref<number[]>([])

const pagination = ref({ page: 1, limit: 20, total: 0 })
const filters = ref({ search: '', status: '', vendor: '' })

// Column helper
const columnHelper = createColumnHelper<EndProduct>()

// Update note function
async function updateNote(row: EndProduct, value: string) {
  try {
    await api.put(`/v2/end-products/${row.id}/note`, { note: value })
    row.note = value
  } catch (e: any) {
    alert('Update failed: ' + e.message)
  }
}

// Columns definition - 更紧凑
const columns = computed(() => [
  columnHelper.display({
    id: 'select',
    header: () => h('input', {
      type: 'checkbox',
      class: 'rounded border-slate-300',
      checked: selectedIds.value.length === list.value.length && list.value.length > 0,
      onChange: (e: Event) => {
        if ((e.target as HTMLInputElement).checked) {
          selectedIds.value = list.value.map(p => p.id)
        } else {
          selectedIds.value = []
        }
      }
    }),
    size: 35,
    cell: (info) => h('input', {
      type: 'checkbox',
      class: 'rounded border-slate-300',
      checked: selectedIds.value.includes(info.row.original.id),
      onChange: () => toggleSelect(info.row.original.id)
    })
  }),
  columnHelper.accessor('title', {
    header: 'Product',
    size: 180,
    cell: (info) => {
      const row = info.row.original
      return h('div', { class: 'flex items-center' }, [
        h('img', {
          src: row.image_src || 'https://via.placeholder.com/40',
          class: `w-10 h-10 rounded object-cover mr-2 bg-slate-100 ${row.status !== 'active' ? 'opacity-50 grayscale' : ''}`
        }),
        h('div', { class: 'max-w-[140px]' }, [
          h('p', { class: `text-sm font-medium truncate ${row.status === 'active' ? 'text-slate-900' : 'text-red-400'}` }, row.title),
          h('p', { class: 'text-xs text-slate-400 truncate' }, row.shoplazza_id || '-')
        ])
      ])
    }
  }),
  columnHelper.accessor('vendor', {
    header: 'Vendor',
    size: 100,
    cell: (info) => h('span', { class: 'text-slate-700' }, info.getValue() || '-')
  }),
  columnHelper.accessor('product_type', {
    header: 'Type',
    size: 100,
    cell: (info) => h('span', { class: 'text-slate-700' }, info.getValue() || '-')
  }),
  columnHelper.accessor('price', {
    header: 'Price',
    size: 80,
    cell: (info) => {
      const val = info.getValue()
      return h('span', { class: 'font-medium text-green-600' }, val ? `$${val.toFixed(2)}` : '-')
    }
  }),
  columnHelper.accessor('published_at', {
    header: 'Published',
    size: 90,
    cell: (info) => {
      const val = info.getValue()
      return h('span', { class: val ? 'text-green-600' : 'text-slate-400' }, val ? 'Yes' : 'No')
    }
  }),
  columnHelper.accessor('status', {
    header: 'Status',
    size: 90,
    cell: (info) => {
      const row = info.row.original
      return h('button', {
        class: `px-2 py-1 text-xs font-medium rounded-full cursor-pointer ${row.status === 'active' ? 'bg-green-100 text-green-700 hover:bg-red-100 hover:text-red-700' : 'bg-slate-200 text-slate-600 hover:bg-green-100 hover:text-green-700'}`,
        onClick: () => toggleStatus(row)
      }, row.status === 'active' ? 'Active' : 'Inactive')
    }
  }),
  columnHelper.display({
    id: 'actions',
    header: 'Actions',
    size: 80,
    cell: (info) => h('button', {
      class: 'text-primary-600 hover:text-primary-700 text-sm',
      onClick: () => viewProduct(info.row.original)
    }, 'View')
  })
])

// Methods
function toggleSelect(id: number) {
  const idx = selectedIds.value.indexOf(id)
  if (idx >= 0) {
    selectedIds.value.splice(idx, 1)
  } else {
    selectedIds.value.push(id)
  }
}

async function toggleStatus(row: EndProduct) {
  const newStatus = row.status === 'active' ? 'inactive' : 'active'
  try {
    await api.put(`/v2/end-products/${row.id}/status`, { status: newStatus })
    row.status = newStatus
  } catch (e: any) {
    alert('Update failed: ' + e.message)
  }
}

function viewProduct(row: EndProduct) {
  // TODO: Open detail modal or navigate
  console.log('View product:', row)
}

async function handleBatchPublish() {
  if (!selectedIds.value.length) return
  try {
    await api.post('/v2/end-products/batch/publish', { ids: selectedIds.value })
    selectedIds.value = []
    loadData()
  } catch (e: any) {
    alert('Batch publish failed: ' + e.message)
  }
}

async function handleBatchUnpublish() {
  if (!selectedIds.value.length) return
  try {
    await api.post('/v2/end-products/batch/unpublish', { ids: selectedIds.value })
    selectedIds.value = []
    loadData()
  } catch (e: any) {
    alert('Batch unpublish failed: ' + e.message)
  }
}

function getRowClass(row: EndProduct): string {
  return row.status === 'active' ? 'bg-green-50/50 hover:bg-green-50' : 'bg-red-50/30 hover:bg-red-50'
}

// Data loading
async function loadData() {
  loading.value = true
  try {
    const params: any = {
      page: pagination.value.page,
      limit: pagination.value.limit
    }
    if (filters.value.search) params.search = filters.value.search
    if (filters.value.status) params.status = filters.value.status
    if (filters.value.vendor) params.vendor = filters.value.vendor

    const res: any = await api.get('/v2/end-products', { params })
    if (res.code === 200) {
      list.value = res.data || []
      pagination.value.total = res.meta?.total || 0
    }
  } catch (e) {
    console.error('Load data error:', e)
  }
  loading.value = false
}

async function loadShoplazzaStatus() {
  try {
    const res: any = await api.get('/v1/status/shoplazza')
    if (res.code === 200) {
      shoplazzaTotal.value = res.data.totalProducts || 0
      shopName.value = res.data.config?.shopName || 'manidala'
    }
  } catch (e) {
    console.error('Load shoplazza status error:', e)
  }
}

// Event handlers
function handleSearch(value: string) {
  filters.value.search = value
  pagination.value.page = 1
  loadData()
}

function handlePageChange(page: number) {
  pagination.value.page = page
  loadData()
}

function handlePageSizeChange(size: number) {
  pagination.value.limit = size
  pagination.value.page = 1
  loadData()
}

async function handleSync() {
  syncing.value = true
  try {
    const res: any = await api.post('/v2/sync/end-products')
    if (res.code === 200) {
      alert(`Synced: ${res.data.created || 0} new, ${res.data.updated || 0} updated`)
      showSyncDialog.value = false
      loadData()
      loadShoplazzaStatus()
    }
  } catch (e: any) {
    alert('Sync failed: ' + (e.message || 'Network error'))
  }
  syncing.value = false
}

// Init
onMounted(() => {
  loadData()
  loadShoplazzaStatus()
})
</script>
