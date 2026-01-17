<template>
  <div class="space-y-6">
    <!-- Stats Cards -->
    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div class="glass-card p-4 rounded-xl">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center">
            <Icon name="users" size="md" color="primary" />
          </div>
          <div>
            <p class="text-2xl font-bold text-slate-800">{{ stats.total }}</p>
            <p class="text-sm text-slate-500">Total Customers</p>
          </div>
        </div>
      </div>
      <div class="glass-card p-4 rounded-xl">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl bg-green-100 flex items-center justify-center">
            <Icon name="trending-up" size="md" color="primary" />
          </div>
          <div>
            <p class="text-2xl font-bold text-green-600">{{ stats.newThisMonth }}</p>
            <p class="text-sm text-slate-500">New This Month</p>
          </div>
        </div>
      </div>
      <div class="glass-card p-4 rounded-xl">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl bg-primary-100 flex items-center justify-center">
            <Icon name="dollar-sign" size="md" color="primary" />
          </div>
          <div>
            <p class="text-2xl font-bold text-primary-600">${{ stats.avgSpent?.toFixed(2) || '0.00' }}</p>
            <p class="text-sm text-slate-500">Avg. Spent</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Header -->
    <div class="flex items-center justify-between">
      <div class="flex items-center gap-4">
        <select v-model="filters.hasOrders" class="input w-40" @change="loadData">
          <option value="">All Customers</option>
          <option value="1">With Orders</option>
          <option value="0">No Orders</option>
        </select>
      </div>
      <div class="flex items-center gap-3">
        <button class="btn btn-secondary" :disabled="syncing" @click="handleSync">
          <Icon name="refresh-cw" size="sm" :class="{ 'animate-spin': syncing }" />
          Sync Shoplazza
        </button>
      </div>
    </div>

    <!-- Data Grid -->
    <DataGrid
      :data="list"
      :columns="columns"
      :loading="loading"
      :pagination="pagination"
      storage-key="customers"
      search-placeholder="Search customers..."
      empty-icon="users"
      empty-title="No customers"
      empty-description="Sync customers from Shoplazza"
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
interface Customer {
  id: number
  shoplazza_id: string
  first_name?: string
  last_name?: string
  email?: string
  phone?: string
  orders_count?: number
  total_spent?: number
  created_at?: string
}

// State
const list = ref<Customer[]>([])
const loading = ref(false)
const syncing = ref(false)
const stats = ref({ total: 0, newThisMonth: 0, avgSpent: 0 })

const pagination = ref({ page: 1, limit: 20, total: 0 })
const filters = ref({ search: '', hasOrders: '' })

// Column helper
const columnHelper = createColumnHelper<Customer>()

// Helper functions
function getInitials(row: Customer): string {
  const first = row.first_name?.[0] || ''
  const last = row.last_name?.[0] || ''
  return (first + last).toUpperCase() || '?'
}

function getFullName(row: Customer): string {
  return [row.first_name, row.last_name].filter(Boolean).join(' ') || '-'
}

function formatDate(dateStr?: string): string {
  if (!dateStr) return '-'
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

// Columns definition
const columns = computed(() => [
  columnHelper.display({
    id: 'name',
    header: 'Customer',
    cell: (info) => {
      const row = info.row.original
      return h('div', { class: 'flex items-center' }, [
        h('div', { class: 'w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center mr-3' }, [
          h('span', { class: 'text-sm font-medium text-primary-700' }, getInitials(row))
        ]),
        h('span', { class: 'font-medium' }, getFullName(row))
      ])
    }
  }),
  columnHelper.accessor('email', {
    header: 'Email',
    cell: (info) => h('span', { class: 'text-slate-500' }, info.getValue() || '-')
  }),
  columnHelper.accessor('phone', {
    header: 'Phone',
    size: 120,
    cell: (info) => h('span', { class: 'text-slate-500' }, info.getValue() || '-')
  }),
  columnHelper.accessor('orders_count', {
    header: 'Orders',
    size: 80,
    cell: (info) => h('span', { class: 'font-medium' }, info.getValue() || 0)
  }),
  columnHelper.accessor('total_spent', {
    header: 'Total Spent',
    size: 100,
    cell: (info) => {
      const val = info.getValue()
      return h('span', { class: 'font-medium text-green-600' }, val ? `$${val.toFixed(2)}` : '$0.00')
    }
  }),
  columnHelper.accessor('created_at', {
    header: 'Joined',
    size: 100,
    cell: (info) => h('span', { class: 'text-slate-500 text-sm' }, formatDate(info.getValue()))
  }),
  columnHelper.display({
    id: 'actions',
    header: 'Actions',
    size: 80,
    cell: (info) => h('button', {
      class: 'text-primary-600 hover:text-primary-700 text-sm',
      onClick: () => viewCustomer(info.row.original)
    }, 'View')
  })
])

// Methods
function viewCustomer(row: Customer) {
  console.log('View customer:', row)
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
    if (filters.value.hasOrders) params.has_orders = filters.value.hasOrders

    const res: any = await api.get('/v2/customers', { params })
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
    const res: any = await api.get('/v2/customers/stats')
    if (res.code === 200) {
      stats.value = res.data || { total: 0, newThisMonth: 0, avgSpent: 0 }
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
    const res: any = await api.post('/v2/sync/customers')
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
