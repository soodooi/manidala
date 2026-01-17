<template>
  <div class="state-container">
    <!-- Loading State -->
    <div v-if="loading" class="flex items-center justify-center py-12">
      <div class="flex flex-col items-center gap-3">
        <div class="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
        <span class="text-sm text-slate-500">{{ loadingText }}</span>
      </div>
    </div>

    <!-- Error State -->
    <div v-else-if="error" class="flex items-center justify-center py-12">
      <div class="flex flex-col items-center gap-4 max-w-md text-center">
        <div class="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center">
          <Icon name="alert-circle" size="xl" class="text-red-500" />
        </div>
        <div>
          <p class="text-lg font-medium text-slate-800 mb-1">{{ errorTitle }}</p>
          <p class="text-sm text-slate-500">{{ errorMessage }}</p>
        </div>
        <button v-if="showRetry" class="btn btn-secondary" @click="$emit('retry')">
          <Icon name="refresh-cw" size="sm" />
          重试
        </button>
      </div>
    </div>

    <!-- Empty State -->
    <div v-else-if="empty" class="flex items-center justify-center py-12">
      <div class="flex flex-col items-center gap-4 max-w-md text-center">
        <div class="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center">
          <Icon :name="emptyIcon" size="xl" class="text-slate-400" />
        </div>
        <div>
          <p class="text-lg font-medium text-slate-800 mb-1">{{ emptyTitle }}</p>
          <p class="text-sm text-slate-500">{{ emptyDescription }}</p>
        </div>
        <slot name="empty-action" />
      </div>
    </div>

    <!-- Content -->
    <slot v-else />
  </div>
</template>

<script setup lang="ts">
import Icon from './Icon.vue';

interface Props {
  loading?: boolean;
  loadingText?: string;
  error?: boolean;
  errorTitle?: string;
  errorMessage?: string;
  showRetry?: boolean;
  empty?: boolean;
  emptyIcon?: string;
  emptyTitle?: string;
  emptyDescription?: string;
}

withDefaults(defineProps<Props>(), {
  loading: false,
  loadingText: '加载中...',
  error: false,
  errorTitle: '加载失败',
  errorMessage: '请检查网络连接后重试',
  showRetry: true,
  empty: false,
  emptyIcon: 'inbox',
  emptyTitle: '暂无数据',
  emptyDescription: '当前没有可显示的内容',
});

defineEmits<{
  (e: 'retry'): void;
}>();
</script>
