<template>
  <div class="base-chart" ref="chartRef" :style="{ height: height, width: '100%' }">
    <div v-if="loading" class="flex items-center justify-center h-full">
      <span class="text-gray-500">加载中...</span>
    </div>
    <div v-else-if="!hasData" class="flex items-center justify-center h-full">
      <span class="text-gray-500">暂无数据</span>
    </div>
    <slot v-else />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch } from 'vue';

interface Props {
  loading?: boolean;
  height?: string;
}

withDefaults(defineProps<Props>(), {
  loading: false,
  height: '300px',
});

const chartRef = ref<HTMLElement | null>(null);
const hasData = ref(true);

// TODO: 集成 ECharts 或 Chart.js
// 示例用法:
// import * as echarts from 'echarts';
// const chart = echarts.init(chartRef.value);
// chart.setOption({ ... });

function resize() {
  // window.addEventListener('resize', () => chart.resize());
}

onMounted(() => {
  resize();
});

onUnmounted(() => {
  // chart.dispose();
});
</script>

<style scoped>
.base-chart {
  position: relative;
}
</style>
