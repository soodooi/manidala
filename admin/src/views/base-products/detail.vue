<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex items-center justify-between">
      <div class="flex items-center space-x-4">
        <router-link to="/base-products" class="text-gray-400 hover:text-gray-600">← 返回</router-link>
        <h1 class="text-2xl font-bold text-gray-900">基础产品详情</h1>
        <span v-if="product" class="text-sm text-gray-500">SDS ID: {{ product.sds_id }}</span>
      </div>
      <div class="flex items-center space-x-3">
        <div class="glass-card px-3 py-2 rounded-lg">
          <ApiStatusIndicator />
        </div>
        <button class="btn btn-secondary" @click="showRawData = !showRawData">
          <Icon name="code" size="sm" />
          {{ showRawData ? '隐藏原始数据' : '查看原始数据' }}
        </button>
        <button class="btn btn-primary" @click="syncDetail" :disabled="syncing">
          <Icon name="refresh-cw" size="sm" :class="{ 'animate-spin': syncing }" />
          {{ syncing ? '同步中...' : '同步详情' }}
        </button>
      </div>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="flex items-center justify-center py-12">
      <div class="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
    </div>

    <!-- Product Content -->
    <div v-else-if="product" class="space-y-6">
      <!-- 原始数据展示 -->
      <div v-if="showRawData" class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div class="card p-4">
          <h3 class="text-sm font-semibold text-gray-700 mb-2">raw_list_data</h3>
          <pre class="bg-gray-900 text-green-400 p-4 rounded-lg text-xs overflow-auto max-h-96 font-mono">{{ formatJson(product.raw_list_data) }}</pre>
        </div>
        <div class="card p-4">
          <h3 class="text-sm font-semibold text-gray-700 mb-2">raw_detail_data</h3>
          <pre class="bg-gray-900 text-green-400 p-4 rounded-lg text-xs overflow-auto max-h-96 font-mono">{{ formatJson(product.raw_detail_data) }}</pre>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <!-- Main Content -->
        <div class="lg:col-span-2 space-y-6">
          <!-- 基本信息 -->
          <div class="card p-6">
            <h3 class="text-lg font-medium mb-4 flex items-center gap-2">
              <Icon name="info" size="sm" class="text-primary-500" />
              基本信息
            </h3>
            <div class="grid grid-cols-2 md:grid-cols-3 gap-4">
              <DataField label="id" :value="sdsData.id" type="mono" />
              <DataField label="name" :value="sdsData.name" />
              <DataField label="english_name" :value="sdsData.english_name" />
              <DataField label="sku" :value="sdsData.sku" type="mono" />
              <DataField label="category_id" :value="sdsData.category_id" />
              <DataField label="parent_id" :value="sdsData.parent_id" />
              <DataField label="sort" :value="sdsData.sort" />
              <DataField label="is_hot" :value="sdsData.is_hot" type="boolean" />
              <DataField label="is_new" :value="sdsData.is_new" type="boolean" />
            </div>
          </div>

          <!-- 价格信息 -->
          <div class="card p-6">
            <h3 class="text-lg font-medium mb-4 flex items-center gap-2">
              <Icon name="dollar-sign" size="sm" class="text-green-500" />
              价格信息
            </h3>
            <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
              <DataField label="cost_price" :value="sdsData.cost_price" type="price" highlight />
              <DataField label="recommended_price" :value="sdsData.recommended_price" type="price" />
              <DataField label="current_price" :value="sdsData.current_price" type="price" />
              <DataField label="original_price" :value="sdsData.original_price" type="price" />
              <DataField label="retail_price" :value="sdsData.retail_price" type="price" />
              <DataField label="weight" :value="sdsData.weight" suffix="kg" />
              <DataField label="volume" :value="sdsData.volume" />
              <DataField label="unit" :value="sdsData.unit" />
            </div>
          </div>

          <!-- 图片 -->
          <div class="card p-6">
            <h3 class="text-lg font-medium mb-4 flex items-center gap-2">
              <Icon name="image" size="sm" class="text-blue-500" />
              图片
            </h3>
            <div class="space-y-4">
              <div class="grid grid-cols-2 gap-4">
                <div>
                  <p class="text-xs text-gray-500 mb-2">img_url (主图)</p>
                  <img v-if="sdsData.img_url" :src="sdsData.img_url" class="w-full max-w-xs rounded-lg shadow-sm" />
                  <p v-else class="text-gray-400 text-sm">-</p>
                </div>
                <div>
                  <p class="text-xs text-gray-500 mb-2">thumb_img_url (缩略图)</p>
                  <img v-if="sdsData.thumb_img_url" :src="sdsData.thumb_img_url" class="w-32 h-32 object-cover rounded-lg shadow-sm" />
                  <p v-else class="text-gray-400 text-sm">-</p>
                </div>
              </div>
              <!-- 图片数组 -->
              <div v-if="parsedImages.length > 0">
                <p class="text-xs text-gray-500 mb-2">images ({{ parsedImages.length }} 张)</p>
                <div class="flex flex-wrap gap-2">
                  <img v-for="(img, idx) in parsedImages" :key="idx" 
                    :src="typeof img === 'string' ? img : img.url || img.src" 
                    class="w-20 h-20 object-cover rounded-lg shadow-sm cursor-pointer hover:scale-105 transition-transform"
                    @click="previewImage(typeof img === 'string' ? img : img.url || img.src)" />
                </div>
              </div>
            </div>
          </div>

          <!-- 子产品/规格 -->
          <div class="card p-6">
            <h3 class="text-lg font-medium mb-4 flex items-center gap-2">
              <Icon name="layers" size="sm" class="text-purple-500" />
              子产品/规格 (subproducts)
              <span class="text-sm text-gray-500 font-normal">{{ parsedSubproducts.length }} 个</span>
            </h3>
            <div v-if="parsedSubproducts.length" class="overflow-x-auto">
              <table class="min-w-full text-sm">
                <thead class="bg-gray-50">
                  <tr>
                    <th class="px-3 py-2 text-left text-xs font-medium text-gray-500">id</th>
                    <th class="px-3 py-2 text-left text-xs font-medium text-gray-500">name</th>
                    <th class="px-3 py-2 text-left text-xs font-medium text-gray-500">sku</th>
                    <th class="px-3 py-2 text-left text-xs font-medium text-gray-500">price</th>
                    <th class="px-3 py-2 text-left text-xs font-medium text-gray-500">cost_price</th>
                    <th class="px-3 py-2 text-left text-xs font-medium text-gray-500">stock</th>
                    <th class="px-3 py-2 text-left text-xs font-medium text-gray-500">weight</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-gray-100">
                  <tr v-for="sub in parsedSubproducts" :key="sub.id" class="hover:bg-gray-50">
                    <td class="px-3 py-2 font-mono text-xs">{{ sub.id }}</td>
                    <td class="px-3 py-2">{{ sub.name || '-' }}</td>
                    <td class="px-3 py-2 font-mono text-xs">{{ sub.sku || '-' }}</td>
                    <td class="px-3 py-2">{{ sub.price ? `¥${sub.price}` : '-' }}</td>
                    <td class="px-3 py-2 text-primary-600">{{ sub.cost_price ? `¥${sub.cost_price}` : '-' }}</td>
                    <td class="px-3 py-2">{{ sub.stock ?? '-' }}</td>
                    <td class="px-3 py-2">{{ sub.weight || '-' }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p v-else class="text-gray-400 text-sm">暂无规格数据</p>
          </div>

          <!-- 印刷区域 -->
          <div class="card p-6">
            <h3 class="text-lg font-medium mb-4 flex items-center gap-2">
              <Icon name="crop" size="sm" class="text-orange-500" />
              印刷区域 (print_areas)
              <span class="text-sm text-gray-500 font-normal">{{ parsedPrintAreas.length }} 个</span>
            </h3>
            <div v-if="parsedPrintAreas.length" class="space-y-3">
              <div v-for="(area, idx) in parsedPrintAreas" :key="idx" class="bg-gray-50 p-4 rounded-lg">
                <div class="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                  <div><span class="text-gray-500">id:</span> {{ area.id }}</div>
                  <div><span class="text-gray-500">name:</span> {{ area.name || '-' }}</div>
                  <div><span class="text-gray-500">width:</span> {{ area.width || '-' }}</div>
                  <div><span class="text-gray-500">height:</span> {{ area.height || '-' }}</div>
                  <div><span class="text-gray-500">x:</span> {{ area.x ?? '-' }}</div>
                  <div><span class="text-gray-500">y:</span> {{ area.y ?? '-' }}</div>
                  <div><span class="text-gray-500">dpi:</span> {{ area.dpi || '-' }}</div>
                  <div><span class="text-gray-500">type:</span> {{ area.type || '-' }}</div>
                </div>
                <div v-if="area.img_url" class="mt-2">
                  <img :src="area.img_url" class="w-24 h-24 object-contain rounded" />
                </div>
              </div>
            </div>
            <p v-else class="text-gray-400 text-sm">暂无印刷区域数据</p>
          </div>

          <!-- 尺寸信息 -->
          <div class="card p-6">
            <h3 class="text-lg font-medium mb-4 flex items-center gap-2">
              <Icon name="maximize" size="sm" class="text-cyan-500" />
              尺寸信息 (dimensions)
            </h3>
            <div v-if="parsedDimensions && Object.keys(parsedDimensions).length" class="grid grid-cols-2 md:grid-cols-4 gap-4">
              <DataField v-for="(val, key) in parsedDimensions" :key="key" :label="String(key)" :value="val" />
            </div>
            <p v-else class="text-gray-400 text-sm">暂无尺寸数据</p>
          </div>

          <!-- 描述 -->
          <div class="card p-6">
            <h3 class="text-lg font-medium mb-4 flex items-center gap-2">
              <Icon name="file-text" size="sm" class="text-gray-500" />
              描述 (description)
            </h3>
            <div v-if="sdsData.description" class="prose prose-sm max-w-none" v-html="sdsData.description"></div>
            <p v-else class="text-gray-400 text-sm">暂无描述</p>
          </div>

          <!-- 其他字段 -->
          <div class="card p-6">
            <h3 class="text-lg font-medium mb-4 flex items-center gap-2">
              <Icon name="more-horizontal" size="sm" class="text-gray-500" />
              其他 SDS 字段
            </h3>
            <div class="grid grid-cols-2 md:grid-cols-3 gap-4">
              <DataField v-for="(val, key) in otherFields" :key="key" :label="String(key)" :value="val" />
            </div>
            <p v-if="Object.keys(otherFields).length === 0" class="text-gray-400 text-sm">无其他字段</p>
          </div>
        </div>

        <!-- Sidebar -->
        <div class="space-y-6">
          <!-- 状态 -->
          <div class="card p-6">
            <h3 class="text-lg font-medium mb-4">系统状态</h3>
            <div class="space-y-3 text-sm">
              <div class="flex justify-between">
                <span class="text-gray-500">status</span>
                <span class="px-2 py-0.5 text-xs rounded-full" :class="product.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'">
                  {{ product.status }}
                </span>
              </div>
              <div class="flex justify-between">
                <span class="text-gray-500">has_detail</span>
                <span :class="product.has_detail ? 'text-green-600' : 'text-orange-500'">
                  {{ product.has_detail ? '✓ 已获取' : '⚠ 待获取' }}
                </span>
              </div>
              <div class="flex justify-between">
                <span class="text-gray-500">synced_at</span>
                <span class="text-xs">{{ formatDate(product.synced_at) }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-gray-500">detail_synced_at</span>
                <span class="text-xs">{{ formatDate(product.detail_synced_at) }}</span>
              </div>
            </div>
          </div>

          <!-- 分类 -->
          <div class="card p-6">
            <h3 class="text-lg font-medium mb-4">分类 (categories)</h3>
            <div v-if="parsedCategories.length" class="space-y-2">
              <div v-for="cat in parsedCategories" :key="cat.id" class="bg-gray-50 p-2 rounded text-sm">
                <div class="font-medium">{{ cat.name }}</div>
                <div class="text-xs text-gray-500">ID: {{ cat.id }}</div>
              </div>
            </div>
            <p v-else class="text-gray-400 text-sm">暂无分类</p>
          </div>

          <!-- 材质 -->
          <div class="card p-6">
            <h3 class="text-lg font-medium mb-4">材质 (texture)</h3>
            <div v-if="parsedTexture" class="space-y-2 text-sm">
              <div v-if="typeof parsedTexture === 'object'">
                <div v-for="(val, key) in parsedTexture" :key="key" class="flex justify-between">
                  <span class="text-gray-500">{{ key }}</span>
                  <span>{{ val }}</span>
                </div>
              </div>
              <p v-else>{{ parsedTexture }}</p>
            </div>
            <p v-else class="text-gray-400 text-sm">暂无材质信息</p>
          </div>

          <!-- 标签 -->
          <div class="card p-6">
            <h3 class="text-lg font-medium mb-4">标签 (tags)</h3>
            <div v-if="parsedTags.length" class="flex flex-wrap gap-2">
              <span v-for="tag in parsedTags" :key="tag" class="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded-full">
                {{ tag }}
              </span>
            </div>
            <p v-else class="text-gray-400 text-sm">暂无标签</p>
          </div>

          <!-- 属性 -->
          <div class="card p-6">
            <h3 class="text-lg font-medium mb-4">属性 (attributes)</h3>
            <div v-if="parsedAttributes.length" class="space-y-2">
              <div v-for="attr in parsedAttributes" :key="attr.name || attr.id" class="text-sm">
                <span class="text-gray-500">{{ attr.name }}:</span>
                <span class="ml-2">{{ attr.value || attr.values?.join(', ') || '-' }}</span>
              </div>
            </div>
            <p v-else class="text-gray-400 text-sm">暂无属性</p>
          </div>
        </div>
      </div>
    </div>

    <div v-else class="text-center py-12 text-gray-500">产品不存在</div>

    <!-- 图片预览 Modal -->
    <div v-if="previewImageUrl" class="fixed inset-0 bg-black/80 z-50 flex items-center justify-center" @click="previewImageUrl = ''">
      <img :src="previewImageUrl" class="max-w-[90vw] max-h-[90vh] object-contain" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { Icon } from '@/components/common';
import ApiStatusIndicator from '@/components/common/ApiStatusIndicator.vue';
import api from '@/services/api';

// DataField 组件
const DataField = {
  props: {
    label: String,
    value: [String, Number, Boolean, Object, Array],
    type: { type: String, default: 'text' },
    highlight: Boolean,
    suffix: String
  },
  template: `
    <div class="bg-gray-50 p-3 rounded-lg">
      <p class="text-xs text-gray-500 mb-1">{{ label }}</p>
      <p class="font-medium" :class="[highlight ? 'text-primary-600' : 'text-gray-900', type === 'mono' ? 'font-mono text-sm' : '']">
        <template v-if="value === null || value === undefined || value === ''">-</template>
        <template v-else-if="type === 'price'">¥{{ Number(value).toFixed(2) }}</template>
        <template v-else-if="type === 'boolean'">{{ value ? '是' : '否' }}</template>
        <template v-else-if="typeof value === 'object'">{{ JSON.stringify(value) }}</template>
        <template v-else>{{ value }}{{ suffix ? ' ' + suffix : '' }}</template>
      </p>
    </div>
  `
};

const route = useRoute();
const loading = ref(true);
const syncing = ref(false);
const product = ref<any>(null);
const showRawData = ref(false);
const previewImageUrl = ref('');

// 已知的主要字段，用于过滤"其他字段"
const knownFields = [
  'id', 'name', 'english_name', 'sku', 'category_id', 'parent_id', 'sort', 'is_hot', 'is_new',
  'cost_price', 'recommended_price', 'current_price', 'original_price', 'retail_price', 'weight', 'volume', 'unit',
  'img_url', 'thumb_img_url', 'images', 'description',
  'subproducts', 'print_areas', 'dimensions', 'categories', 'texture', 'tags', 'attributes'
];

// 合并 raw_list_data 和 raw_detail_data 的所有 SDS 字段
const sdsData = computed(() => {
  if (!product.value) return {};
  let data: any = {};
  
  // 先解析 raw_list_data
  if (product.value.raw_list_data) {
    try {
      const listData = typeof product.value.raw_list_data === 'string' 
        ? JSON.parse(product.value.raw_list_data) 
        : product.value.raw_list_data;
      Object.assign(data, listData);
    } catch {}
  }
  
  // 再解析 raw_detail_data（覆盖列表数据）
  if (product.value.raw_detail_data) {
    try {
      const detailData = typeof product.value.raw_detail_data === 'string' 
        ? JSON.parse(product.value.raw_detail_data) 
        : product.value.raw_detail_data;
      Object.assign(data, detailData);
    } catch {}
  }
  
  // 补充数据库字段
  data.id = data.id || product.value.sds_id;
  data.name = data.name || product.value.name;
  data.english_name = data.english_name || product.value.english_name;
  data.sku = data.sku || product.value.sku;
  data.img_url = data.img_url || product.value.img_url;
  data.thumb_img_url = data.thumb_img_url || product.value.thumb_img_url;
  
  return data;
});

// 其他未知字段
const otherFields = computed(() => {
  const result: Record<string, any> = {};
  for (const [key, val] of Object.entries(sdsData.value)) {
    if (!knownFields.includes(key) && val !== null && val !== undefined && val !== '') {
      // 跳过复杂对象
      if (typeof val !== 'object') {
        result[key] = val;
      }
    }
  }
  return result;
});

const parsedSubproducts = computed(() => {
  try {
    const data = sdsData.value.subproducts;
    if (!data) return [];
    const parsed = typeof data === 'string' ? JSON.parse(data) : data;
    return parsed.items || parsed || [];
  } catch { return []; }
});

const parsedCategories = computed(() => {
  try {
    const data = sdsData.value.categories;
    if (!data) return [];
    return typeof data === 'string' ? JSON.parse(data) : (Array.isArray(data) ? data : []);
  } catch { return []; }
});

const parsedTexture = computed(() => {
  try {
    const data = sdsData.value.texture;
    if (!data) return null;
    return typeof data === 'string' ? JSON.parse(data) : data;
  } catch { return sdsData.value.texture; }
});

const parsedImages = computed(() => {
  try {
    const data = sdsData.value.images;
    if (!data) return [];
    return typeof data === 'string' ? JSON.parse(data) : (Array.isArray(data) ? data : []);
  } catch { return []; }
});

const parsedPrintAreas = computed(() => {
  try {
    const data = sdsData.value.print_areas;
    if (!data) return [];
    return typeof data === 'string' ? JSON.parse(data) : (Array.isArray(data) ? data : []);
  } catch { return []; }
});

const parsedDimensions = computed(() => {
  try {
    const data = sdsData.value.dimensions;
    if (!data) return null;
    return typeof data === 'string' ? JSON.parse(data) : data;
  } catch { return null; }
});

const parsedTags = computed(() => {
  try {
    const data = sdsData.value.tags;
    if (!data) return [];
    if (typeof data === 'string') {
      return data.includes(',') ? data.split(',').map((t: string) => t.trim()) : [data];
    }
    return Array.isArray(data) ? data : [];
  } catch { return []; }
});

const parsedAttributes = computed(() => {
  try {
    const data = sdsData.value.attributes;
    if (!data) return [];
    return typeof data === 'string' ? JSON.parse(data) : (Array.isArray(data) ? data : []);
  } catch { return []; }
});

function formatJson(data: any) {
  if (!data) return '-';
  try {
    const parsed = typeof data === 'string' ? JSON.parse(data) : data;
    return JSON.stringify(parsed, null, 2);
  } catch {
    return data;
  }
}

function formatDate(d: string) {
  if (!d) return '-';
  return new Date(d).toLocaleString('zh-CN');
}

function previewImage(url: string) {
  previewImageUrl.value = url;
}

async function loadProduct() {
  const id = route.params.id;
  try {
    const res: any = await api.get(`/v2/base-products/${id}`);
    if (res.code === 200) {
      product.value = res.data;
    }
  } catch (e) {
    console.error(e);
  }
  loading.value = false;
}

async function syncDetail() {
  if (!product.value?.sds_id) return;
  syncing.value = true;
  try {
    await api.post('/v2/sync/base-products/detail', {
      sdsIds: [product.value.sds_id]
    });
    await loadProduct();
  } finally {
    syncing.value = false;
  }
}

onMounted(() => {
  loadProduct();
});
</script>
