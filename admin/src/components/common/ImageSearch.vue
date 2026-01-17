<template>
  <div class="image-search space-y-6">
    <!-- 搜索栏 -->
    <div class="flex items-center gap-4">
      <!-- 文本搜索 -->
      <div class="flex-1 relative">
        <Icon name="search" size="sm" color="muted" class="absolute left-4 top-1/2 -translate-y-1/2" />
        <input
          v-model="query"
          type="text"
          placeholder="搜索图片、风格、情绪..."
          class="input pl-12 pr-4 py-3 w-full rounded-2xl bg-white/60 backdrop-blur-sm"
          @keyup.enter="handleSearch"
        />
        <!-- 实时建议 -->
        <div 
          v-if="suggestions.length > 0 && query.length > 0"
          class="absolute top-full left-0 right-0 mt-2 bg-white rounded-xl shadow-xl border border-slate-100 overflow-hidden z-50"
        >
          <button
            v-for="suggestion in suggestions"
            :key="suggestion"
            class="w-full px-4 py-3 text-left hover:bg-slate-50 flex items-center gap-3 transition-colors"
            @click="selectSuggestion(suggestion)"
          >
            <Icon name="search" size="sm" color="muted" />
            <span>{{ suggestion }}</span>
          </button>
        </div>
      </div>
      
      <!-- 搜索模式切换 -->
      <div class="flex items-center gap-2 bg-white/60 backdrop-blur-sm rounded-2xl p-1">
        <button
          v-for="mode in searchModes"
          :key="mode.id"
          class="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all"
          :class="activeMode === mode.id ? 'bg-primary-500 text-white shadow-lg' : 'text-slate-600 hover:bg-slate-50'"
          @click="activeMode = mode.id"
        >
          <Icon :name="mode.icon" size="sm" />
          {{ mode.label }}
        </button>
      </div>
    </div>

    <!-- 标签筛选器 (Pinterest 风格) -->
    <div class="flex flex-wrap gap-2">
      <button
        v-for="tag in quickTags"
        :key="tag.code"
        class="px-4 py-2 rounded-full text-sm font-medium transition-all"
        :class="selectedTags.includes(tag.code) 
          ? 'bg-slate-800 text-white' 
          : 'bg-white/60 backdrop-blur-sm text-slate-700 hover:bg-slate-100'"
        @click="toggleTag(tag.code)"
      >
        {{ tag.name }}
      </button>
      
      <!-- 更多标签 -->
      <button 
        class="px-4 py-2 rounded-full text-sm font-medium bg-white/60 backdrop-blur-sm text-slate-500 hover:bg-slate-100"
        @click="showMoreTags = !showMoreTags"
      >
        <Icon name="more-horizontal" size="sm" />
      </button>
    </div>

    <!-- 以图搜图上传区域 -->
    <div 
      v-if="activeMode === 'image'"
      class="border-2 border-dashed border-slate-300 rounded-2xl p-8 text-center hover:border-primary-400 transition-colors cursor-pointer"
      @click="triggerUpload"
      @dragover.prevent
      @drop.prevent="handleDrop"
    >
      <input
        ref="fileInput"
        type="file"
        accept="image/*"
        class="hidden"
        @change="handleFileSelect"
      />
      <div v-if="!previewImage" class="space-y-4">
        <div class="w-16 h-16 mx-auto rounded-full bg-primary-100 flex items-center justify-center">
          <Icon name="upload" size="lg" color="primary" />
        </div>
        <div>
          <p class="text-slate-700 font-medium">拖拽图片到这里或点击上传</p>
          <p class="text-slate-500 text-sm">支持 JPG, PNG, WebP，最大 10MB</p>
        </div>
      </div>
      <div v-else class="relative inline-block">
        <img :src="previewImage" alt="Preview" class="max-h-64 rounded-xl" />
        <button
          class="absolute top-2 right-2 w-8 h-8 rounded-full bg-red-500 text-white flex items-center justify-center hover:bg-red-600"
          @click.stop="clearPreview"
        >
          <Icon name="x" size="sm" />
        </button>
      </div>
    </div>

    <!-- 筛选选项 -->
    <div class="flex items-center justify-between pt-4 border-t border-slate-200/50">
      <div class="flex items-center gap-4">
        <!-- 颜色筛选 -->
        <div class="flex items-center gap-2">
          <span class="text-sm text-slate-500">颜色:</span>
          <button
            v-for="color in colorFilters"
            :key="color.name"
            class="w-8 h-8 rounded-full border-2 border-white shadow-md hover:scale-110 transition-transform"
            :class="{ 'ring-2 ring-primary-500 ring-offset-2': selectedColor === color.name }"
            :style="{ backgroundColor: color.value }"
            :title="color.name"
            @click="selectedColor = selectedColor === color.name ? '' : color.name"
          />
        </div>
        
        <!-- 排序 -->
        <select v-model="sortBy" class="input w-32 py-1.5 text-sm">
          <option value="recent">最新</option>
          <option value="popular">最热门</option>
          <option value="similarity">相关度</option>
        </select>
      </div>
      
      <div class="flex items-center gap-2">
        <span class="text-sm text-slate-500">{{ total }} 张图片</span>
        <button
          class="p-2 rounded-xl bg-white/60 backdrop-blur-sm hover:bg-slate-100 transition-colors"
          :class="{ 'bg-primary-100 text-primary-600': viewMode === 'grid' }"
          @click="viewMode = 'grid'"
        >
          <Icon name="grid" size="md" />
        </button>
        <button
          class="p-2 rounded-xl bg-white/60 backdrop-blur-sm hover:bg-slate-100 transition-colors"
          :class="{ 'bg-primary-100 text-primary-600': viewMode === 'masonry' }"
          @click="viewMode = 'masonry'"
        >
          <Icon name="columns" size="md" />
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { Icon } from '@/components/common';

interface Props {
  total?: number;
}

withDefaults(defineProps<Props>(), {
  total: 0,
});

const emit = defineEmits<{
  (e: 'search', params: SearchParams): void;
}>();

const query = ref('');
const activeMode = ref<'text' | 'image'>('text');
const selectedTags = ref<string[]>([]);
const selectedColor = ref('');
const sortBy = ref('recent');
const viewMode = ref<'grid' | 'masonry'>('masonry');
const showMoreTags = ref(false);
const previewImage = ref('');
const fileInput = ref<HTMLInputElement | null>(null);
const suggestions = ref<string[]>([]);

const searchModes = [
  { id: 'text' as const, label: '文本搜索', icon: 'search' },
  { id: 'image' as const, label: '以图搜图', icon: 'image' },
];

const quickTags = [
  { code: 'mandala', name: '曼陀罗' },
  { code: 'floral', name: '花卉' },
  { code: 'geometric', name: '几何' },
  { code: 'abstract', name: '抽象' },
  { code: 'watercolor', name: '水彩' },
  { code: 'line-art', name: '线条' },
  { code: 'minimalist', name: '极简' },
  { code: 'boho', name: '波西米亚' },
];

const colorFilters = [
  { name: 'red', value: '#ef4444' },
  { name: 'orange', value: '#f97316' },
  { name: 'yellow', value: '#eab308' },
  { name: 'green', value: '#22c55e' },
  { name: 'blue', value: '#3b82f6' },
  { name: 'purple', value: '#a855f7' },
  { name: 'pink', value: '#ec4899' },
  { name: 'black', value: '#1f2937' },
  { name: 'white', value: '#f9fafb' },
];

interface SearchParams {
  query: string;
  tags: string[];
  color?: string;
  sortBy: string;
  mode: 'text' | 'image';
  image?: File;
}

function handleSearch() {
  emit('search', {
    query: query.value,
    tags: selectedTags.value,
    color: selectedColor.value || undefined,
    sortBy: sortBy.value,
    mode: activeMode.value,
  });
}

function toggleTag(code: string) {
  const index = selectedTags.value.indexOf(code);
  if (index > -1) {
    selectedTags.value.splice(index, 1);
  } else {
    selectedTags.value.push(code);
  }
  handleSearch();
}

function selectSuggestion(suggestion: string) {
  query.value = suggestion;
  suggestions.value = [];
  handleSearch();
}

function triggerUpload() {
  fileInput.value?.click();
}

function handleFileSelect(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0];
  if (file) {
    handleImageFile(file);
  }
}

function handleDrop(event: DragEvent) {
  const file = event.dataTransfer?.files[0];
  if (file && file.type.startsWith('image/')) {
    handleImageFile(file);
  }
}

function handleImageFile(file: File) {
  const reader = new FileReader();
  reader.onload = (e) => {
    previewImage.value = e.target?.result as string;
  };
  reader.readAsDataURL(file);
}

function clearPreview() {
  previewImage.value = '';
}

function getSuggestions() {
  // TODO: 根据输入实时获取搜索建议
  const mockSuggestions = [
    '曼陀罗图案',
    '水彩花卉',
    '几何线条',
    '治愈系',
    '极简风格',
  ];
  suggestions.value = mockSuggestions.filter(s => 
    s.toLowerCase().includes(query.value.toLowerCase())
  );
}
</script>
