<template>
  <div class="space-y-6">
    <!-- Pinterest Style Search -->
    <ImageSearch :total="total" @search="handleSearch" />

    <!-- Pinterest Masonry Grid -->
    <PinterestGrid
      :images="images"
      :columns="4"
      :gap="16"
      @view="handleView"
      @save="handleSave"
      @share="handleShare"
    />

    <!-- Pagination -->
    <div class="glass-card px-6 py-4 flex items-center justify-between rounded-xl">
      <div class="text-sm text-slate-500">
        共 <span class="font-semibold text-slate-700">{{ total }}</span> 张图片
      </div>
      <div class="flex items-center gap-2">
        <button
          class="btn btn-secondary px-3 py-1.5 text-sm"
          :disabled="page === 1"
          @click="page--"
        >
          <Icon name="chevron-left" size="sm" />
        </button>
        <span class="text-sm text-slate-600 px-2">
          第 <span class="font-semibold">{{ page }}</span> / {{ totalPages }} 页
        </span>
        <button
          class="btn btn-secondary px-3 py-1.5 text-sm"
          :disabled="page === totalPages"
          @click="page++"
        >
          <Icon name="chevron-right" size="sm" />
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { Icon } from '@/components/common';
import { PinterestGrid, ImageSearch } from '@/components/common';

const page = ref(1);
const limit = ref(24);
const total = ref(120);
const totalPages = computed(() => Math.ceil(total.value / limit.value));

interface ImageItem {
  id: number;
  url: string;
  title: string;
  tags?: string[];
  artist: string;
  avatar?: string;
  aiStatus?: 'pending' | 'processing' | 'completed' | 'failed';
}

const images = ref<ImageItem[]>([
  {
    id: 1,
    url: 'https://images.unsplash.com/photo-1579783902614-a3fb39279c42?w=400',
    title: '蓝色曼陀罗图案',
    tags: ['曼陀罗', '蓝色', '几何'],
    artist: '设计师A',
    avatar: 'https://i.pravatar.cc/32?img=1',
    aiStatus: 'completed',
  },
  {
    id: 2,
    url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=400',
    title: '金色线条艺术',
    tags: ['线条', '金色', '抽象'],
    artist: '设计师B',
    avatar: 'https://i.pravatar.cc/32?img=2',
    aiStatus: 'completed',
  },
  {
    id: 3,
    url: 'https://images.unsplash.com/photo-1633511090164-b43840ea1607?w=400',
    title: '水彩花卉系列',
    tags: ['花卉', '水彩', '自然'],
    artist: '设计师C',
    avatar: 'https://i.pravatar.cc/32?img=3',
    aiStatus: 'processing',
  },
  {
    id: 4,
    url: 'https://images.unsplash.com/photo-1580477667995-2b1fcd090658?w=400',
    title: '极简几何图形',
    tags: ['极简', '几何', '现代'],
    artist: '设计师A',
    avatar: 'https://i.pravatar.cc/32?img=1',
    aiStatus: 'completed',
  },
  {
    id: 5,
    url: 'https://images.unsplash.com/photo-1604871000636-074fa5117945?w=400',
    title: '紫色星云图案',
    tags: ['星空', '紫色', '迷幻'],
    artist: '设计师B',
    avatar: 'https://i.pravatar.cc/32?img=2',
    aiStatus: 'completed',
  },
  {
    id: 6,
    url: 'https://images.unsplash.com/photo-1550684848-fac1c5b4e853?w=400',
    title: '治愈系风景',
    tags: ['治愈', '自然', '绿色'],
    artist: '设计师C',
    avatar: 'https://i.pravatar.cc/32?img=3',
    aiStatus: 'pending',
  },
  {
    id: 7,
    url: 'https://images.unsplash.com/photo-1573164713714-d95e436ab8d6?w=400',
    title: '波西米亚风格',
    tags: ['波西米亚', '彩色', '民族'],
    artist: '设计师A',
    avatar: 'https://i.pravatar.cc/32?img=1',
    aiStatus: 'completed',
  },
  {
    id: 8,
    url: 'https://images.unsplash.com/photo-1549490349-8643362247b5?w=400',
    title: '黑白线条画',
    tags: ['黑白', '线条', '极简'],
    artist: '设计师B',
    avatar: 'https://i.pravatar.cc/32?img=2',
    aiStatus: 'completed',
  },
]);

function handleSearch(params: any) {
  console.log('Search params:', params);
}

function handleView(image: ImageItem) {
  console.log('View image:', image);
}

function handleSave(image: ImageItem) {
  console.log('Save image:', image);
}

function handleShare(image: ImageItem) {
  console.log('Share image:', image);
}
</script>
