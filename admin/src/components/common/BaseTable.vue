<template>
  <div class="overflow-x-auto">
    <table class="min-w-full divide-y divide-gray-200">
      <thead class="bg-gray-50">
        <tr>
          <th
            v-for="column in columns"
            :key="column.key"
            :class="[
              'table-header',
              column.sortable ? 'cursor-pointer select-none' : '',
            ]"
            @click="column.sortable && handleSort(column.key)"
          >
            <div class="flex items-center">
              <span>{{ column.title }}</span>
              <span v-if="column.sortable" class="ml-1 text-gray-400">
                <template v-if="sortKey === column.key">
                  {{ sortOrder === 'asc' ? '↑' : '↓' }}
                </template>
                <template v-else>↕</template>
              </span>
            </div>
          </th>
        </tr>
      </thead>
      <tbody class="bg-white divide-y divide-gray-200">
        <tr
          v-for="(row, rowIndex) in data"
          :key="rowKey ? row[rowKey] : rowIndex"
          class="hover:bg-gray-50"
        >
          <td
            v-for="column in columns"
            :key="column.key"
            class="table-cell"
          >
            <slot :name="`cell-${column.key}`" :row="row" :value="row[column.key]">
              {{ row[column.key] }}
            </slot>
          </td>
        </tr>
        <tr v-if="data.length === 0">
          <td :colspan="columns.length" class="px-6 py-12 text-center text-gray-500">
            <slot name="empty">暂无数据</slot>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';

interface Column {
  key: string;
  title: string;
  sortable?: boolean;
}

interface Props {
  data: any[];
  columns: Column[];
  rowKey?: string;
  defaultSort?: { key: string; order: 'asc' | 'desc' };
}

const props = withDefaults(defineProps<Props>(), {
  rowKey: 'id',
});

const emit = defineEmits<{
  (e: 'sort', key: string, order: 'asc' | 'desc'): void;
}>();

const sortKey = ref(props.defaultSort?.key || '');
const sortOrder = ref<'asc' | 'desc'>(props.defaultSort?.order || 'asc');

function handleSort(key: string) {
  if (sortKey.value === key) {
    sortOrder.value = sortOrder.value === 'asc' ? 'desc' : 'asc';
  } else {
    sortKey.value = key;
    sortOrder.value = 'asc';
  }
  emit('sort', sortKey.value, sortOrder.value);
}

watch(() => props.defaultSort, (val) => {
  if (val) {
    sortKey.value = val.key;
    sortOrder.value = val.order;
  }
}, { immediate: true });
</script>
