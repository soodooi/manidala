<template>
  <div class="space-y-6">
    <!-- Stats Cards -->
    <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
      <div class="glass-card p-4 rounded-xl">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center">
            <Icon name="shopping-cart" size="md" color="primary" />
          </div>
          <div>
            <p class="text-2xl font-bold text-slate-800">{{ stats.total }}</p>
            <p class="text-sm text-slate-500">Total Orders</p>
          </div>
        </div>
      </div>
      <div class="glass-card p-4 rounded-xl">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl bg-yellow-100 flex items-center justify-center">
            <Icon name="clock" size="md" color="secondary" />
          </div>
          <div>
            <p class="text-2xl font-bold text-yellow-600">{{ stats.pending }}</p>
            <p class="text-sm text-slate-500">Pending</p>
          </div>
        </div>
      </div>
      <div class="glass-card p-4 rounded-xl">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl bg-green-100 flex items-center justify-center">
            <Icon name="check" size="md" color="primary" />
          </div>
          <div>
            <p class="text-2xl font-bold text-green-600">{{ stats.paid }}</p>
            <p class="text-sm text-slate-500">Paid</p>
          </div>
        </div>
      </div>
      <div class="glass-card p-4 rounded-xl">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl bg-primary-100 flex items-center justify-center">
            <Icon name="dollar-sign" size="md" color="primary" />
          </div>
          <div>
            <p class="text-2xl font-bold text-primary-600">${{ stats.revenue?.toFixed(2) || '0.00' }}</p>
            <p class="text-sm text-slate-500">Revenue</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Header -->
    <div class="flex items-center justify-between">
      <div class="flex items-center gap-4">
        <select v-model="filters.status" class="input w-32" @change="loadData">
          <option value="">All Status</option>
          <option value="pending">Pending</option>
          <option value="paid">Paid</option>
          <option value="refunded">Refunded</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <select v-model="filters.fulfillment" class="input w-32" @change="loadData">
          <option value="">All Fulfillment</option>
          <option value="unfulfilled">Unfulfilled</option>
          <option value="fulfilled">Fulfilled</option>
          <option value="partial">Partial</option>
        </select>
      </div>
      <div class="flex items-center gap-3">
        <button class="btn btn-secondary" :disabled="syncing" @click="handleSync">
          <Icon name="refresh-cw" size="sm" :class="{ 'animate-spin': syncing }" />
          Sync Shoplazza
        </button>
        <button class="btn btn-secondary">
          <Icon name="download" size="sm" />
          Export
        </button>
      </div>
    </div>

    <!-- Data Grid -->
    <DataGrid
      :data="list"
      :columns="columns"
      :loading="loading"
      :pagination="pagination"
      storage-key="orders"
      search-placeholder="Search order number..."
      empty-icon="shopping-cart"
      empty-title="No orders"
      empty-description="Sync orders from Shoplazza"
      @search="handleSearch"
      @page-change="handlePageChange"
      @page-size-change="handlePageSizeChange"
    >
      <template #empty-action>
        <button class="btn btn-primary" @click="handleSync">
          <Icon name="refresh-cw" size="sm" />
          Sync Shoplazza
        </button>
      </template>
    </DataGrid>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, h } from 'vue'
import { createColumnHelper } from '@tanstack/vue-table'
import api from '@/services/api'
import Icon from '@/components/common/Icon.vue'
import DataGrid from '@/components/common/DataGrid.vue'

// Types
interface Order {
  id: number
  shoplazza_id: string
  order_number: string
  customer_name?: string
  email?: string
  total_price?: number
  currency?: string
  financial_status?: string
  fulfillment_status?: string
  line_items_count?: number
  created_at?: string
}

// State
const list = ref<Order[]>([])
const loading = ref(false)
const syncing = ref(false)
const stats = ref({ total: 0, pending: 0, paid: 0, revenue: 0 })

const pagination = ref({ page: 1, limit: 20, total: 0 })
const filters = ref({ search: '', status: '', fulfillment: '' })

// Column helper
const columnHelper = createColumnHelper<Order>()

// Helper functions
function getStatusClass(status?: string): string {
  switch (status) {
    case 'paid': return 'bg-green-100 text-green-700'
    case 'pending': return 'bg-yellow-100 text-yellow-700'
    case 'refunded': return 'bg-red-100 text-red-700'
    case 'cancelled': return 'bg-slate-100 text-slate-600'
    default: return 'bg-slate-100 text-slate-600'
  }
}

function getFulfillmentClass(status?: string): string {
  switch (status) {
    case 'fulfilled': return 'bg-green-100 text-green-700'
    case 'partial': return 'bg-yellow-100 text-yellow-700'
    case 'unfulfilled': return 'bg-orange-100 text-orange-700'
    default: return 'bg-slate-100 text-slate-600'
  }
}

function formatDate(dateStr?: string): string {
  if (!dateStr) return '-'
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

// Columns definition
const columns = computed(() => [
  columnHelper.accessor('order_number', {
    header: 'Order #',
    size: 100,
    cell: (info) => h('span', { class: 'font-mono text-sm text-primary-600' }, info.getValue() || '-')
  }),
  columnHelper.accessor('customer_name', {
    header: 'Customer',
    cell: (info) => {
      const row = info.row.original
      return h('div', {}, [
        h('p', { class: 'font-medium text-slate-800' }, row.customer_name || '-'),
        h('p', { class: 'text-xs text-slate-500' }, row.email || '-')
      ])
    }
  }),
  columnHelper.accessor('line_items_count', {
    header: 'Items',
    size: 70,
    cell: (info) => h('span', { class: 'text-slate-600' }, `${info.getValue() || 0}`)
  }),
  columnHelper.accessor('total_price', {
    header: 'Amount',
    size: 100,
    cell: (info) => {
      const row = info.row.original
      const val = info.getValue()
      return h('span', { class: 'font-medium text-slate-800' }, val ? `${row.currency || '$'}${val.toFixed(2)}` : '-')
    }
  }),
  columnHelper.accessor('financial_status', {
    header: 'Payment',
    size: 100,
    cell: (info) => {
      const val = info.getValue()
      return h('span', { class: `px-2 py-1 text-xs font-medium rounded-full ${getStatusClass(val)}` }, val || '-')
    }
  }),
  columnHelper.accessor('fulfillment_status', {
    header: 'Fulfillment',
    size: 100,
    cell: (info) => {
      const val = info.getValue()
      return h('span', { class: `px-2 py-1 text-xs font-medium rounded-full ${getFulfillmentClass(val)}` }, val || 'unfulfilled')
    }
  }),
  columnHelper.accessor('created_at', {
    header: 'Date',
    size: 100,
    cell: (info) => h('span', { class: 'text-slate-500 text-sm' }, formatDate(info.getValue()))
  }),
  columnHelper.display({
    id: 'actions',
    header: 'Actions',
    size: 80,
    cell: (info) => h('button', {
      class: 'text-primary-600 hover:text-primary-700 text-sm',
      onClick: () => viewOrder(info.row.original)
    }, 'View')
  })
])

// Methods
function viewOrder(row: Order) {
  console.log('View order:', row)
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
    if (filters.value.status) params.financial_status = filters.value.status
    if (filters.value.fulfillment) params.fulfillment_status = filters.value.fulfillment

    const res: any = await api.get('/v2/orders', { params })
    if (res.code === 200) {
      list.value = res.data || []
      pagination.value.total = res.meta?.total || 0
    }
  } catch (e) {
    console.error('Load data error:', e)
  }
  loading.value = false
}

async function loadStats() {
  try {
    const res: any = await api.get('/v2/orders/stats')
    if (res.code === 200) {
      stats.value = res.data || { total: 0, pending: 0, paid: 0, revenue: 0 }
    }
  } catch (e) {
    console.error('Load stats error:', e)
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
    const res: any = await api.post('/v2/sync/orders')
    if (res.code === 200) {
      alert(`Synced: ${res.data.created || 0} new, ${res.data.updated || 0} updated`)
      loadData()
      loadStats()
    }
  } catch (e: any) {
    alert('Sync failed: ' + (e.message || 'Network error'))
  }
  syncing.value = false
}

// Init
onMounted(() => {
  loadData()
  loadStats()
})
</script>
