<template>
  <div class="space-y-4">
    <!-- Toolbar -->
    <div class="flex items-center justify-between">
      <div class="flex items-center gap-3">
        <!-- Selection info -->
        <div v-if="selectable && selectedRows.length > 0" class="flex items-center gap-2 px-3 py-1.5 bg-primary-50 text-primary-700 rounded-lg text-sm">
          <span class="font-medium">{{ selectedRows.length }} selected</span>
          <button class="text-primary-500 hover:text-primary-700" @click="clearSelection">✕</button>
        </div>
        <!-- Batch actions slot -->
        <slot v-if="selectable && selectedRows.length > 0" name="batch-actions" :selected="selectedRows" :clear="clearSelection" />
        
        <!-- Search -->
        <div v-if="searchable && selectedRows.length === 0" class="relative">
          <Icon name="search" size="sm" color="muted" class="absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            v-model="searchValue"
            type="text"
            :placeholder="searchPlaceholder"
            class="input pl-10 w-64"
            @input="debouncedSearch"
          />
        </div>
        <!-- Filters slot -->
        <slot name="filters" />
      </div>
      
      <div class="flex items-center gap-3">
        <!-- Column Visibility -->
        <Menu as="div" class="relative">
          <MenuButton class="btn btn-outline btn-sm">
            <Icon name="list" size="sm" />
            Columns
          </MenuButton>
          <transition
            enter-active-class="transition duration-100 ease-out"
            enter-from-class="transform scale-95 opacity-0"
            enter-to-class="transform scale-100 opacity-100"
            leave-active-class="transition duration-75 ease-in"
            leave-from-class="transform scale-100 opacity-100"
            leave-to-class="transform scale-95 opacity-0"
          >
            <MenuItems class="absolute right-0 mt-2 w-56 origin-top-right bg-white rounded-lg shadow-lg ring-1 ring-black/5 focus:outline-none z-50 p-2 max-h-80 overflow-y-auto">
              <div v-for="column in allColumns" :key="column.id" class="px-2 py-1.5">
                <label class="flex items-center gap-2 cursor-pointer text-sm">
                  <input
                    type="checkbox"
                    :checked="column.getIsVisible()"
                    @change="column.toggleVisibility()"
                    class="w-4 h-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
                  />
                  <span class="text-slate-700">{{ column.columnDef.header }}</span>
                </label>
              </div>
            </MenuItems>
          </transition>
        </Menu>
        <!-- Actions slot -->
        <slot name="actions" />
      </div>
    </div>

    <!-- Table -->
    <div class="card overflow-hidden">
      <StateContainer
        :loading="loading"
        :loading-text="loadingText"
        :empty="!loading && data.length === 0"
        :empty-icon="emptyIcon"
        :empty-title="emptyTitle"
        :empty-description="emptyDescription"
      >
        <template #empty-action>
          <slot name="empty-action" />
        </template>

        <div class="overflow-x-auto">
          <table class="min-w-full">
            <thead>
              <tr class="bg-slate-50 border-b border-slate-200">
                <!-- Selection checkbox header -->
                <th v-if="selectable" class="table-header w-10">
                  <input
                    type="checkbox"
                    :checked="isAllSelected"
                    :indeterminate="isSomeSelected && !isAllSelected"
                    class="w-4 h-4 rounded border-slate-300 text-primary-600"
                    @change="toggleSelectAll"
                  />
                </th>
                <th
                  v-for="header in table.getHeaderGroups()[0].headers"
                  :key="header.id"
                  class="table-header"
                  :class="header.column.getCanSort() ? 'cursor-pointer select-none hover:bg-slate-100' : ''"
                  :style="{ width: header.column.columnDef.size ? `${header.column.columnDef.size}px` : 'auto' }"
                  @click="header.column.getCanSort() && header.column.toggleSorting()"
                >
                  <div class="flex items-center gap-1">
                    <FlexRender :render="header.column.columnDef.header" :props="header.getContext()" />
                    <template v-if="header.column.getCanSort()">
                      <span v-if="header.column.getIsSorted() === 'asc'" class="text-xs">↑</span>
                      <span v-else-if="header.column.getIsSorted() === 'desc'" class="text-xs">↓</span>
                      <span v-else class="text-xs text-slate-300">↕</span>
                    </template>
                  </div>
                </th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr
                v-for="row in table.getRowModel().rows"
                :key="row.id"
                class="transition-colors"
                :class="[getRowClass(row.original), isRowSelected(row.original) ? 'bg-primary-50' : '']"
              >
                <!-- Selection checkbox -->
                <td v-if="selectable" class="table-cell w-10">
                  <input
                    type="checkbox"
                    :checked="isRowSelected(row.original)"
                    class="w-4 h-4 rounded border-slate-300 text-primary-600"
                    @change="toggleRowSelection(row.original)"
                  />
                </td>
                <td
                  v-for="cell in row.getVisibleCells()"
                  :key="cell.id"
                  class="table-cell"
                >
                  <FlexRender :render="cell.column.columnDef.cell" :props="cell.getContext()" />
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Pagination -->
        <div v-if="pagination && data.length > 0" class="flex items-center justify-between px-4 py-3 border-t border-slate-200">
          <div class="text-sm text-slate-600">
            Showing {{ (pagination.page - 1) * pagination.limit + 1 }} - {{ Math.min(pagination.page * pagination.limit, pagination.total) }} of {{ pagination.total }}
          </div>
          <div class="flex items-center gap-2">
            <select v-model="pageSize" class="input w-20 text-sm" @change="handlePageSizeChange">
              <option v-for="size in [10, 20, 50, 100]" :key="size" :value="size">{{ size }}</option>
            </select>
            <button
              class="btn btn-outline btn-sm"
              :disabled="pagination.page <= 1"
              @click="$emit('page-change', pagination.page - 1)"
            >
              <Icon name="chevron-left" size="sm" />
            </button>
            <span class="text-sm text-slate-600">{{ pagination.page }} / {{ Math.ceil(pagination.total / pagination.limit) }}</span>
            <button
              class="btn btn-outline btn-sm"
              :disabled="pagination.page >= Math.ceil(pagination.total / pagination.limit)"
              @click="$emit('page-change', pagination.page + 1)"
            >
              <Icon name="chevron-right" size="sm" />
            </button>
          </div>
        </div>
      </StateContainer>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { Menu, MenuButton, MenuItems } from '@headlessui/vue'
import {
  useVueTable,
  getCoreRowModel,
  getSortedRowModel,
  FlexRender,
  type ColumnDef,
  type SortingState,
  type VisibilityState
} from '@tanstack/vue-table'
import Icon from './Icon.vue'
import StateContainer from './StateContainer.vue'

interface Props {
  data: any[]
  columns: ColumnDef<any, any>[]
  loading?: boolean
  loadingText?: string
  emptyIcon?: string
  emptyTitle?: string
  emptyDescription?: string
  searchable?: boolean
  searchPlaceholder?: string
  pagination?: { page: number; limit: number; total: number }
  storageKey?: string // localStorage key for column visibility
  rowClass?: (row: any) => string
  selectable?: boolean // Enable row selection
  rowKey?: string // Key field for row identification (default: 'id')
}

const props = withDefaults(defineProps<Props>(), {
  loading: false,
  loadingText: 'Loading...',
  emptyIcon: 'inbox',
  emptyTitle: 'No data',
  emptyDescription: '',
  searchable: true,
  searchPlaceholder: 'Search...',
  storageKey: '',
  selectable: false,
  rowKey: 'id'
})

const emit = defineEmits<{
  search: [value: string]
  'page-change': [page: number]
  'page-size-change': [size: number]
  'selection-change': [rows: any[]]
}>()

// State
const searchValue = ref('')
const sorting = ref<SortingState>([])
const columnVisibility = ref<VisibilityState>({})
const pageSize = ref(props.pagination?.limit || 20)
const selectedRowKeys = ref<Set<any>>(new Set())

// Selection computed
const selectedRows = computed(() => {
  return props.data.filter(row => selectedRowKeys.value.has(row[props.rowKey]))
})

const isAllSelected = computed(() => {
  return props.data.length > 0 && props.data.every(row => selectedRowKeys.value.has(row[props.rowKey]))
})

const isSomeSelected = computed(() => {
  return props.data.some(row => selectedRowKeys.value.has(row[props.rowKey]))
})

// Selection methods
function isRowSelected(row: any): boolean {
  return selectedRowKeys.value.has(row[props.rowKey])
}

function toggleRowSelection(row: any) {
  const key = row[props.rowKey]
  if (selectedRowKeys.value.has(key)) {
    selectedRowKeys.value.delete(key)
  } else {
    selectedRowKeys.value.add(key)
  }
  selectedRowKeys.value = new Set(selectedRowKeys.value) // trigger reactivity
  emit('selection-change', selectedRows.value)
}

function toggleSelectAll() {
  if (isAllSelected.value) {
    // Deselect all on current page
    props.data.forEach(row => selectedRowKeys.value.delete(row[props.rowKey]))
  } else {
    // Select all on current page
    props.data.forEach(row => selectedRowKeys.value.add(row[props.rowKey]))
  }
  selectedRowKeys.value = new Set(selectedRowKeys.value)
  emit('selection-change', selectedRows.value)
}

function clearSelection() {
  selectedRowKeys.value = new Set()
  emit('selection-change', [])
}

// Load saved column visibility
onMounted(() => {
  if (props.storageKey) {
    const saved = localStorage.getItem(`datagrid-${props.storageKey}`)
    if (saved) {
      try {
        columnVisibility.value = JSON.parse(saved)
      } catch {}
    }
  }
})

// Save column visibility
watch(columnVisibility, (val) => {
  if (props.storageKey) {
    localStorage.setItem(`datagrid-${props.storageKey}`, JSON.stringify(val))
  }
}, { deep: true })

// Table instance
const table = useVueTable({
  get data() { return props.data },
  get columns() { return props.columns },
  state: {
    get sorting() { return sorting.value },
    get columnVisibility() { return columnVisibility.value }
  },
  onSortingChange: (updater) => {
    sorting.value = typeof updater === 'function' ? updater(sorting.value) : updater
  },
  onColumnVisibilityChange: (updater) => {
    columnVisibility.value = typeof updater === 'function' ? updater(columnVisibility.value) : updater
  },
  getCoreRowModel: getCoreRowModel(),
  getSortedRowModel: getSortedRowModel(),
  manualPagination: true,
  manualSorting: true
})

// All columns for visibility toggle
const allColumns = computed(() => table.getAllLeafColumns().filter(col => col.id !== 'actions'))

// Row class
function getRowClass(row: any): string {
  return props.rowClass ? props.rowClass(row) : 'hover:bg-slate-50'
}

// Debounced search
let searchTimeout: ReturnType<typeof setTimeout>
function debouncedSearch() {
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => {
    emit('search', searchValue.value)
  }, 300)
}

// Page size change
function handlePageSizeChange() {
  emit('page-size-change', pageSize.value)
}
</script>
