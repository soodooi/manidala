<template>
  <div class="glass-card rounded-lg p-4 space-y-3">
    <!-- Markets (checkboxes) -->
    <div v-if="markets.length > 0" class="flex items-center gap-4 flex-wrap pb-3 border-b border-slate-200">
      <span class="text-xs text-slate-500 font-medium">Market:</span>
      <label v-for="market in markets" :key="market.id" class="flex items-center gap-1.5 cursor-pointer">
        <input 
          type="checkbox" 
          :checked="selectedMarkets.includes(market.id)"
          @change="toggleMarket(market.id)"
          class="w-4 h-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
        />
        <span class="text-sm" :class="selectedMarkets.includes(market.id) ? 'text-primary-700 font-medium' : 'text-slate-600'">
          {{ market.name }} ({{ market.count || 0 }})
        </span>
      </label>
    </div>

    <!-- Level 1 Categories -->
    <div class="flex items-center gap-2 flex-wrap">
      <span class="text-xs text-slate-500 font-medium mr-1">Category:</span>
      <button 
        @click="selectCategory(null)"
        class="px-3 py-1.5 rounded-lg text-sm font-medium transition-all"
        :class="!selectedCategory ? 'bg-primary-600 text-white shadow-md' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'"
      >
        All
      </button>
      <button 
        v-for="cat in level1Categories" 
        :key="cat.id"
        @click="selectCategory(cat)"
        class="px-3 py-1.5 rounded-lg text-sm font-medium transition-all"
        :class="selectedCategory?.id === cat.id ? 'bg-primary-600 text-white shadow-md' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'"
      >
        {{ cat.name }} ({{ cat.totalCount || cat.count || 0 }})
      </button>
    </div>
    
    <!-- Level 2 Categories -->
    <div v-if="level2Categories.length > 0" class="flex items-center gap-2 flex-wrap pt-2 border-t border-slate-100">
      <span class="text-xs text-slate-400 mr-1">{{ selectedCategory?.name }}:</span>
      <button 
        @click="selectSubCategory(null)"
        class="px-2.5 py-1 rounded text-xs font-medium transition-all"
        :class="!selectedSubCategory ? 'bg-blue-500 text-white' : 'bg-blue-50 text-blue-700 hover:bg-blue-100'"
      >
        All
      </button>
      <button 
        v-for="sub in level2Categories" 
        :key="sub.id"
        @click="selectSubCategory(sub)"
        class="px-2.5 py-1 rounded text-xs font-medium transition-all"
        :class="selectedSubCategory?.id === sub.id ? 'bg-blue-500 text-white' : 'bg-blue-50 text-blue-700 hover:bg-blue-100'"
      >
        {{ sub.name }} ({{ sub.totalCount || sub.count || 0 }})
      </button>
    </div>
    
    <!-- Level 3 Categories -->
    <div v-if="level3Categories.length > 0" class="flex items-center gap-2 flex-wrap pt-2 border-t border-slate-100">
      <span class="text-xs text-slate-400 mr-1">{{ selectedSubCategory?.name }}:</span>
      <button 
        @click="selectThirdCategory(null)"
        class="px-2 py-0.5 rounded text-xs transition-all"
        :class="!selectedThirdCategory ? 'bg-green-500 text-white' : 'bg-green-50 text-green-700 hover:bg-green-100'"
      >
        All
      </button>
      <button 
        v-for="third in level3Categories" 
        :key="third.id"
        @click="selectThirdCategory(third)"
        class="px-2 py-0.5 rounded text-xs transition-all"
        :class="selectedThirdCategory?.id === third.id ? 'bg-green-500 text-white' : 'bg-green-50 text-green-700 hover:bg-green-100'"
      >
        {{ third.name }} ({{ third.count || 0 }})
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'

interface Category {
  id: number
  name: string
  count?: number
  totalCount?: number
  children?: Category[]
}

interface Market {
  id: number
  name: string
  count?: number
}

interface Props {
  categories: Category[]
  markets?: Market[]
  modelValue?: { categoryId?: number; marketIds?: number[] }
}

const props = withDefaults(defineProps<Props>(), {
  markets: () => [],
  modelValue: () => ({})
})

const emit = defineEmits<{
  'update:modelValue': [value: { categoryId?: number; marketIds?: number[] }]
  change: [value: { categoryId?: number; marketIds?: number[] }]
}>()

// State
const selectedCategory = ref<Category | null>(null)
const selectedSubCategory = ref<Category | null>(null)
const selectedThirdCategory = ref<Category | null>(null)
const selectedMarkets = ref<number[]>(props.modelValue?.marketIds || [])

// Computed
const level1Categories = computed(() => props.categories)
const level2Categories = computed(() => selectedCategory.value?.children || [])
const level3Categories = computed(() => selectedSubCategory.value?.children || [])

// Methods
function toggleMarket(id: number) {
  const idx = selectedMarkets.value.indexOf(id)
  if (idx >= 0) {
    selectedMarkets.value.splice(idx, 1)
  } else {
    selectedMarkets.value.push(id)
  }
  emitChange()
}

function selectCategory(cat: Category | null) {
  selectedCategory.value = cat
  selectedSubCategory.value = null
  selectedThirdCategory.value = null
  emitChange()
}

function selectSubCategory(cat: Category | null) {
  selectedSubCategory.value = cat
  selectedThirdCategory.value = null
  emitChange()
}

function selectThirdCategory(cat: Category | null) {
  selectedThirdCategory.value = cat
  emitChange()
}

function emitChange() {
  const value = {
    categoryId: selectedThirdCategory.value?.id || selectedSubCategory.value?.id || selectedCategory.value?.id,
    marketIds: selectedMarkets.value.length > 0 ? [...selectedMarkets.value] : undefined
  }
  emit('update:modelValue', value)
  emit('change', value)
}

// Watch for external changes
watch(() => props.modelValue, (val) => {
  if (val?.marketIds) {
    selectedMarkets.value = [...val.marketIds]
  }
}, { deep: true })
</script>
