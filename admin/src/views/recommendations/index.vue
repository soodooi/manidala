<template>
  <div class="space-y-6">
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <!-- User Segments -->
      <div class="card p-6">
        <h3 class="text-lg font-medium mb-4">用户分群</h3>
        <div class="space-y-4">
          <div
            v-for="segment in segments"
            :key="segment.id"
            class="flex items-center justify-between p-4 bg-gray-50 rounded-lg"
          >
            <div>
              <p class="font-medium text-gray-900">{{ segment.name }}</p>
              <p class="text-sm text-gray-500">{{ segment.description }}</p>
            </div>
            <span class="text-2xl font-bold text-primary-600">{{ segment.count }}</span>
          </div>
        </div>
      </div>

      <!-- Recommendation Rules -->
      <div class="card p-6">
        <div class="flex items-center justify-between mb-4">
          <h3 class="text-lg font-medium">推荐规则</h3>
          <button class="btn btn-primary text-sm">+ 添加规则</button>
        </div>
        <div class="space-y-3">
          <div
            v-for="rule in rules"
            :key="rule.id"
            class="p-4 border border-gray-200 rounded-lg"
          >
            <div class="flex items-center justify-between">
              <p class="font-medium text-gray-900">{{ rule.name }}</p>
              <span
                class="px-2 py-1 text-xs font-medium rounded-full"
                :class="rule.enabled ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'"
              >
                {{ rule.enabled ? '启用' : '禁用' }}
              </span>
            </div>
            <p class="text-sm text-gray-500 mt-1">{{ rule.description }}</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Analytics -->
    <div class="card p-6">
      <h3 class="text-lg font-medium mb-4">推荐效果分析</h3>
      <div class="h-64 bg-gray-50 rounded-lg flex items-center justify-center">
        <p class="text-gray-500">推荐效果图表（待集成图表库）</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';

const segments = ref([
  { id: 1, name: '新用户', description: '注册7天内的用户', count: 1250 },
  { id: 2, name: '活跃用户', description: '30天内有购买行为', count: 3420 },
  { id: 3, name: '高价值用户', description: '累计消费>$100', count: 890 },
  { id: 4, name: '流失风险', description: '60天未活跃', count: 567 },
]);

const rules = ref([
  { id: 1, name: '相似产品推荐', description: '基于浏览历史的相似产品推荐', enabled: true },
  { id: 2, name: '销量排行', description: '展示销量最高的产品', enabled: true },
  { id: 3, name: '新品推荐', description: '展示最近30天新上架的产品', enabled: false },
]);
</script>
