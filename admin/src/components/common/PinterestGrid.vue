<template>
  <div class="pinterest-masonry" :style="{ columnCount: columns, columnGap: gap + 'px' }">
    <div
      v-for="image in images"
      :key="image.id"
      class="masonry-item"
      :style="{ marginBottom: gap + 'px' }"
      @click="handleClick(image)"
    >
      <div class="image-card group relative rounded-2xl overflow-hidden">
        <!-- 图片 -->
        <img
          :src="image.url"
          :alt="image.title"
          class="w-full h-auto object-cover transition-transform duration-500 group-hover:scale-105"
          loading="lazy"
        />
        
        <!-- Hover 遮罩 -->
        <div class="overlay absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <!-- 顶部操作栏 -->
          <div class="absolute top-3 right-3 flex gap-2 translate-y-[-10px] group-hover:translate-y-0 transition-transform duration-300">
            <button 
              class="w-8 h-8 rounded-full bg-white/90 hover:bg-white flex items-center justify-center shadow-lg transition-all hover:scale-110"
              @click.stop="handleSave(image)"
            >
              <Icon name="bookmark" size="sm" color="primary" />
            </button>
            <button 
              class="w-8 h-8 rounded-full bg-white/90 hover:bg-white flex items-center justify-center shadow-lg transition-all hover:scale-110"
              @click.stop="handleShare(image)"
            >
              <Icon name="share" size="sm" color="secondary" />
            </button>
          </div>
          
          <!-- 底部信息 -->
          <div class="absolute bottom-0 left-0 right-0 p-4 translate-y-[10px] group-hover:translate-y-0 transition-transform duration-300">
            <h3 class="text-white font-semibold text-sm mb-2 line-clamp-2">{{ image.title }}</h3>
            <div class="flex flex-wrap gap-1.5 mb-2">
              <span 
                v-for="tag in image.tags?.slice(0, 3)" 
                :key="tag"
                class="px-2 py-0.5 bg-white/20 backdrop-blur-sm rounded-full text-xs text-white"
              >
                {{ tag }}
              </span>
            </div>
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-2">
                <img 
                  :src="image.avatar" 
                  class="w-6 h-6 rounded-full object-cover"
                  :alt="image.artist"
                />
                <span class="text-white/80 text-xs">{{ image.artist }}</span>
              </div>
              <button 
                class="px-3 py-1.5 bg-primary-500 hover:bg-primary-600 text-white text-xs font-medium rounded-full transition-colors"
                @click.stop="handleView(image)"
              >
                查看详情
              </button>
            </div>
          </div>
        </div>
        
        <!-- 状态标签 -->
        <div v-if="image.aiStatus" class="absolute top-3 left-3">
          <span 
            class="px-2 py-1 text-xs font-medium rounded-full backdrop-blur-sm"
            :class="{
              'bg-green-500/80 text-white': image.aiStatus === 'completed',
              'bg-yellow-500/80 text-white': image.aiStatus === 'processing',
              'bg-red-500/80 text-white': image.aiStatus === 'failed',
            }"
          >
            {{ aiStatusText(image.aiStatus) }}
          </span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { Icon } from '@/components/common';

interface ImageItem {
  id: number;
  url: string;
  title: string;
  tags?: string[];
  artist: string;
  avatar?: string;
  aiStatus?: 'pending' | 'processing' | 'completed' | 'failed';
}

interface Props {
  images: ImageItem[];
  columns?: number;
  gap?: number;
}

const props = withDefaults(defineProps<Props>(), {
  columns: 4,
  gap: 16,
});

const emit = defineEmits<{
  (e: 'click', image: ImageItem): void;
  (e: 'view', image: ImageItem): void;
  (e: 'save', image: ImageItem): void;
  (e: 'share', image: ImageItem): void;
}>();

function handleClick(image: ImageItem) {
  emit('click', image);
}

function handleView(image: ImageItem) {
  emit('view', image);
}

function handleSave(image: ImageItem) {
  emit('save', image);
}

function handleShare(image: ImageItem) {
  emit('share', image);
}

function aiStatusText(status?: string): string {
  const map: Record<string, string> = {
    pending: '待处理',
    processing: 'AI处理中',
    completed: 'AI已完成',
    failed: '处理失败',
  };
  return map[status || ''] || '';
}
</script>

<style scoped>
.pinterest-masonry {
  break-inside: avoid;
}

.masonry-item {
  break-inside: avoid;
}

.image-card {
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
}

.image-card:hover {
  box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
}

.overlay {
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
}

.line-clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>
