<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'

interface Props {
  width?: number
  height?: number
  backgroundColor?: string
}

const props = withDefaults(defineProps<Props>(), {
  width: 800,
  height: 600,
  backgroundColor: '#ffffff'
})

const canvasRef = ref<HTMLCanvasElement | null>(null)
const ctx = ref<CanvasRenderingContext2D | null>(null)
const isDrawing = ref(false)
const currentTool = ref<'select' | 'text' | 'image' | 'draw'>('select')
const currentColor = ref('#000000')
const currentSize = ref(2)

// 工具列表
const tools = [
  { id: 'select', name: '选择', icon: 'cursor' },
  { id: 'text', name: '文字', icon: 'text' },
  { id: 'image', name: '图片', icon: 'image' },
  { id: 'draw', name: '画笔', icon: 'pencil' }
] as const

// 初始化画布
function initCanvas() {
  if (!canvasRef.value) return
  
  const canvas = canvasRef.value
  canvas.width = props.width
  canvas.height = props.height
  canvas.style.width = '100%'
  canvas.style.height = '100%'
  
  ctx.value = canvas.getContext('2d')
  if (ctx.value) {
    ctx.value.fillStyle = props.backgroundColor
    ctx.value.fillRect(0, 0, props.width, props.height)
  }
}

// 工具切换
function selectTool(tool: typeof tools[number]['id']) {
  currentTool.value = tool
}

// 颜色切换
function selectColor(color: string) {
  currentColor.value = color
}

// 尺寸调整
function selectSize(size: number) {
  currentSize.value = size
}

// 获取鼠标/触摸位置
function getCanvasPosition(event: MouseEvent | TouchEvent): { x: number; y: number } | null {
  if (!canvasRef.value) return null
  
  const rect = canvasRef.value.getBoundingClientRect()
  const scaleX = canvasRef.value.width / rect.width
  const scaleY = canvasRef.value.height / rect.height
  
  let clientX: number, clientY: number
  
  if (event instanceof TouchEvent) {
    clientX = event.touches[0].clientX
    clientY = event.touches[0].clientY
  } else {
    clientX = event.clientX
    clientY = event.clientY
  }
  
  return {
    x: (clientX - rect.left) * scaleX,
    y: (clientY - rect.top) * scaleY
  }
}

// 鼠标事件处理
function handleMouseDown(event: MouseEvent | TouchEvent) {
  isDrawing.value = true
  const pos = getCanvasPosition(event)
  if (!pos || !ctx.value) return
  
  if (currentTool.value === 'draw') {
    ctx.value.beginPath()
    ctx.value.moveTo(pos.x, pos.y)
    ctx.value.strokeStyle = currentColor.value
    ctx.value.lineWidth = currentSize.value
    ctx.value.lineCap = 'round'
    ctx.value.lineJoin = 'round'
  }
}

function handleMouseMove(event: MouseEvent | TouchEvent) {
  if (!isDrawing.value) return
  const pos = getCanvasPosition(event)
  if (!pos || !ctx.value) return
  
  if (currentTool.value === 'draw') {
    ctx.value.lineTo(pos.x, pos.y)
    ctx.value.stroke()
  }
}

function handleMouseUp() {
  if (isDrawing.value && ctx.value) {
    ctx.value.closePath()
  }
  isDrawing.value = false
}

// 清空画布
function clearCanvas() {
  if (!ctx.value) return
  ctx.value.fillStyle = props.backgroundColor
  ctx.value.fillRect(0, 0, props.width, props.height)
}

// 保存设计
function saveDesign() {
  if (!canvasRef.value) return
  const dataUrl = canvasRef.value.toDataURL('image/png')
  
  // 触发自定义事件
  emit('save', dataUrl)
}

const emit = defineEmits<{
  save: [dataUrl: string]
}>()

onMounted(() => {
  initCanvas()
  
  // 添加事件监听
  window.addEventListener('resize', initCanvas)
})

onUnmounted(() => {
  window.removeEventListener('resize', initCanvas)
})
</script>

<template>
  <div class="designer-canvas relative bg-gray-100 rounded-lg overflow-hidden">
    <!-- 工具栏 -->
    <div class="absolute top-4 left-4 z-10 bg-white rounded-lg shadow-lg p-2">
      <div class="flex flex-col gap-1">
        <button
          v-for="tool in tools"
          :key="tool.id"
          @click="selectTool(tool.id)"
          class="p-2 rounded-lg transition-colors"
          :class="[
            currentTool === tool.id 
              ? 'bg-primary-100 text-primary-600' 
              : 'hover:bg-gray-100 text-gray-600'
          ]"
          :title="tool.name"
        >
          <svg v-if="tool.icon === 'cursor'" class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122" />
          </svg>
          <svg v-else-if="tool.icon === 'text'" class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16m-7 6h7" />
          </svg>
          <svg v-else-if="tool.icon === 'image'" class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          <svg v-else-if="tool.icon === 'pencil'" class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
          </svg>
        </button>
      </div>
    </div>

    <!-- 颜色选择器 -->
    <div class="absolute top-4 right-4 z-10 bg-white rounded-lg shadow-lg p-3">
      <div class="flex gap-2">
        <button
          v-for="color in ['#000000', '#ffffff', '#ff4444', '#ff9900', '#ffcc00', '#44cc44', '#4444ff', '#cc44cc']"
          :key="color"
          @click="selectColor(color)"
          class="w-8 h-8 rounded-full border-2 transition-transform hover:scale-110"
          :class="[
            currentColor === color ? 'border-primary-600 scale-110' : 'border-gray-300',
            color === '#ffffff' ? 'bg-white' : ''
          ]"
          :style="{ backgroundColor: color }"
        ></button>
      </div>
    </div>

    <!-- 画布尺寸控制 -->
    <div class="absolute bottom-4 left-4 z-10 bg-white rounded-lg shadow-lg p-2">
      <label class="text-xs text-gray-500 mb-1 block">画笔大小</label>
      <input
        type="range"
        min="1"
        max="20"
        :value="currentSize"
        @input="e => selectSize(Number((e.target as HTMLInputElement).value))"
        class="w-32"
      />
    </div>

    <!-- Canvas -->
    <canvas
      ref="canvasRef"
      class="w-full h-full"
      :class="{ 'cursor-crosshair': currentTool === 'draw' }"
      @mousedown="handleMouseDown"
      @mousemove="handleMouseMove"
      @mouseup="handleMouseUp"
      @mouseleave="handleMouseUp"
      @touchstart.prevent="handleMouseDown"
      @touchmove.prevent="handleMouseMove"
      @touchend.prevent="handleMouseUp"
    ></canvas>

    <!-- 操作按钮 -->
    <div class="absolute bottom-4 right-4 z-10 flex gap-2">
      <button @click="clearCanvas" class="btn btn-secondary text-sm">
        清空
      </button>
      <button @click="saveDesign" class="btn btn-primary text-sm">
        保存设计
      </button>
    </div>
  </div>
</template>
