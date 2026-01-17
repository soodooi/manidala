<template>
  <div class="space-y-3">
    <!-- Column Selector -->
    <div class="flex items-center justify-between">
      <slot name="header-left" />
      <div class="relative">
        <button @click="showColumnSelector = !showColumnSelector" class="btn btn-outline btn-sm">
          <Icon name="columns" size="sm" /> Columns
        </button>
        <div v-if="showColumnSelector" class="absolute right-0 top-full mt-1 bg-white rounded-lg shadow-lg border p-3 z-50 min-w-48">
          <div class="text-xs text-slate-500 mb-2">Show/Hide Columns</div>
          <div class="space-y-1 max-h-64 overflow-y-auto">
            <label v-for="col in allColumns" :key="col.key" class="flex items-center gap-2 cursor-pointer hover:bg-slate-50 px-2 py-1 rounded">
              <input type="checkbox" :checked="visibleColumns.includes(col.key)" @change="toggleColumn(col.key)" class="w-4 h-4 rounded" />
              <span class="text-sm">{{ col.label }}</span>
            </label>
          </div>
          <div class="border-t mt-2 pt-2 flex gap-2">
            <button @click="resetColumns" class="text-xs text-slate-500 hover:text-slate-700">Reset</button>
            <button @click="showColumnSelector = false" class="text-xs text-primary-600 hover:text-primary-700 ml-auto">Done</button>
          </div>
        </div>
      </div>
    </div>

    <!-- Table -->
    <div class="overflow-x-auto">
      <table class="min-w-full">
        <thead>
          <tr class="bg-slate-50 border-b border-slate-200">
            <th v-for="col in displayColumns" :key="col.key" class="table-header" :class="col.headerClass">
              {{ col.label }}
            </th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          <tr v-for="(row, idx) in data" :key="getRowKey(row, idx)" class="transition-colors hover:bg-slate-50" :class="rowClass?.(row)">
            <td v-for="col in displayColumns" :key="col.key" class="table-cell" :class="col.cellClass">
              <slot :name="`cell-${col.key}`" :row="row" :value="getCellValue(row, col)">
                {{ formatCell(row, col) }}
              </slot>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { Icon } from '@/components/common';

export interface Column {
  key: string;
  label: string;
  visible?: boolean;
  sortable?: boolean;
  headerClass?: string;
  cellClass?: string;
  format?: (value: any, row: any) => string;
}

const props = defineProps<{
  columns: Column[];
  data: any[];
  rowKey?: string | ((row: any) => string | number);
  rowClass?: (row: any) => string;
  storageKey?: string; // localStorage key for column preferences
}>();

const showColumnSelector = ref(false);
const visibleColumns = ref<string[]>([]);

const allColumns = computed(() => props.columns);

const displayColumns = computed(() => 
  props.columns.filter(col => visibleColumns.value.includes(col.key))
);

function toggleColumn(key: string) {
  const idx = visibleColumns.value.indexOf(key);
  if (idx >= 0) {
    visibleColumns.value.splice(idx, 1);
  } else {
    // Insert at original position
    const originalIdx = props.columns.findIndex(c => c.key === key);
    const insertIdx = visibleColumns.value.findIndex(k => {
      const kIdx = props.columns.findIndex(c => c.key === k);
      return kIdx > originalIdx;
    });
    if (insertIdx >= 0) {
      visibleColumns.value.splice(insertIdx, 0, key);
    } else {
      visibleColumns.value.push(key);
    }
  }
  savePreferences();
}

function resetColumns() {
  visibleColumns.value = props.columns.filter(c => c.visible !== false).map(c => c.key);
  savePreferences();
}

function getRowKey(row: any, idx: number): string | number {
  if (typeof props.rowKey === 'function') return props.rowKey(row);
  if (props.rowKey) return row[props.rowKey];
  return idx;
}

function getCellValue(row: any, col: Column): any {
  return row[col.key];
}

function formatCell(row: any, col: Column): string {
  const value = getCellValue(row, col);
  if (col.format) return col.format(value, row);
  if (value === null || value === undefined) return '-';
  return String(value);
}

function savePreferences() {
  if (props.storageKey) {
    localStorage.setItem(props.storageKey, JSON.stringify(visibleColumns.value));
  }
}

function loadPreferences() {
  if (props.storageKey) {
    const saved = localStorage.getItem(props.storageKey);
    if (saved) {
      try {
        visibleColumns.value = JSON.parse(saved);
        return;
      } catch {}
    }
  }
  resetColumns();
}

onMounted(loadPreferences);
watch(() => props.columns, resetColumns, { deep: true });
</script>
