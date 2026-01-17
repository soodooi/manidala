<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import type { Image } from '@/types/global'
import { getImageThumbnail } from '@/services/images'

interface Props {
  images: Image[]
  columns?: number
  gap?: number
  lazy?: boolean
  loading?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  columns: 4,
  gap: 16,
  lazy: true,
  loading: false
})

const emit = defineEmits<{
  click: [image: Image, index: number]
  loadMore: []
}>()

const containerRef = ref<HTMLElement | null>(null)
const columnHeights = ref<number[]>([])

// 初始化列高度
function initColumnHeights() {
  columnHeights.value = Array(props.columns).fill(0)
}

// 将图片分配到最短的列
function getImageColumn(index: number): number {
  const colIndex = index % props.columns
  return colIndex
}

// 计算图片的宽高比（用于瀑布流布局）
function getImageStyle(image: Image) {
  const thumbnail = getImageThumbnail(image, { width: 300 })
  return {
    backgroundImage: `url(${thumbnail})`,
    backgroundSize: 'cover',
    backgroundPosition: 'center'
  }
}

// 监听滚动加载更多
function handleScroll() {
  if (!containerRef.value) return
  
  const { scrollTop, scrollHeight, clientHeight } = document.documentElement
  
  if (scrollTop + clientHeight >= scrollHeight - 200) {
    emit('loadMore')
  }
}

onMounted(() => {
  initColumnHeights()
  window.addEventListener('scroll', handleScroll)
})

onUnmounted(() => {
  window.removeEventListener('scroll', handleScroll)
})
</script>

<template>
  <div 
    ref="containerRef"
    class="masonry-grid"
    :style="{
      display: 'grid',
      gridTemplateColumns: `repeat(${columns}, 1fr)`,
      gap: `${gap}px`
    }"
  >
    <div
      v-for="(image, index) in images"
      :key="image.id"
      class="masonry-item thin-border thin-border-hover relative overflow-hidden rounded-lg cursor-pointer group"
      :style="{
        minHeight: '200px',
        ...getImageStyle(image)
      }"
      @click="emit('click', image, index)"
    >
      <!-- 遮罩层 -->
      <div class="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-300"></div>
      
      <!-- 悬浮信息 -->
      <div class="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300">
        <p v-if="image.alt_text" class="text-white text-sm truncate">
          {{ image.alt_text }}
        </p>
      </div>
      
      <!-- 加载占位 -->
      <div class="absolute inset-0 bg-gray-100 animate-pulse"></div>
    </div>
  </div>
</template>

<style scoped>
.masonry-item {
  background-color: #f3f4f6;
}

.masonry-item img {
  width: 100%;
  height: auto;
  display: block;
}
</style>