<template>
  <div class="flex items-center justify-between px-4 py-3 bg-white border-t border-gray-200">
    <div class="flex items-center space-x-2">
      <span class="text-sm text-gray-500">
        共 <span class="font-medium">{{ total }}</span> 条
      </span>
      <select
        :value="pageSize"
        @change="handlePageSizeChange"
        class="text-sm border border-gray-300 rounded px-2 py-1"
      >
        <option v-for="size in pageSizeOptions" :key="size" :value="size">
          每页 {{ size }} 条
        </option>
      </select>
    </div>

    <div class="flex items-center space-x-2">
      <button
        class="btn btn-secondary px-2 py-1 text-sm"
        :disabled="currentPage === 1"
        @click="$emit('update:currentPage', currentPage - 1)"
      >
        上一页
      </button>

      <div class="flex items-center space-x-1">
        <button
          v-for="page in displayedPages"
          :key="page"
          class="w-8 h-8 flex items-center justify-center text-sm rounded"
          :class="[
            page === currentPage
              ? 'bg-primary-600 text-white'
              : 'text-gray-600 hover:bg-gray-100',
            page === '...' ? 'cursor-default' : '',
          ]"
          :disabled="page === '...'"
          @click="page !== '...' && $emit('update:currentPage', page as number)"
        >
          {{ page }}
        </button>
      </div>

      <button
        class="btn btn-secondary px-2 py-1 text-sm"
        :disabled="currentPage === totalPages"
        @click="$emit('update:currentPage', currentPage + 1)"
      >
        下一页
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';

interface Props {
  currentPage: number;
  pageSize: number;
  total: number;
  pageSizeOptions?: number[];
}

const props = withDefaults(defineProps<Props>(), {
  pageSizeOptions: () => [10, 20, 50, 100],
});

const emit = defineEmits<{
  (e: 'update:currentPage', page: number): void;
  (e: 'update:pageSize', size: number): void;
}>();

const totalPages = computed(() => Math.ceil(props.total / props.pageSize));

const displayedPages = computed(() => {
  const pages: (number | string)[] = [];
  const current = props.currentPage;
  const total = totalPages.value;

  if (total <= 7) {
    for (let i = 1; i <= total; i++) pages.push(i);
  } else {
    pages.push(1);
    
    if (current > 3) pages.push('...');
    
    const start = Math.max(2, current - 1);
    const end = Math.min(total - 1, current + 1);
    
    for (let i = start; i <= end; i++) pages.push(i);
    
    if (current < total - 2) pages.push('...');
    
    pages.push(total);
  }

  return pages;
});

function handlePageSizeChange(event: Event) {
  const size = parseInt((event.target as HTMLSelectElement).value);
  emit('update:pageSize', size);
  emit('update:currentPage', 1);
}
</script>
