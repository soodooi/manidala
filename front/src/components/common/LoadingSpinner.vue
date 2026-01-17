<script setup lang="ts">
interface Props {
  size?: 'sm' | 'md' | 'lg'
  text?: string
}

withDefaults(defineProps<Props>(), {
  size: 'md',
  text: ''
})

const sizeClasses = {
  sm: 'w-4 h-4',
  md: 'w-8 h-8',
  lg: 'w-12 h-12'
}
</script>

<template>
  <div class="flex flex-col items-center justify-center py-8" v-if="$slots.default || text">
    <div 
      class="animate-spin rounded-full border-2 border-gray-200 border-t-primary-600"
      :class="sizeClasses[size]"
    ></div>
    <p v-if="text" class="mt-3 text-sm text-gray-500">{{ text }}</p>
    <slot />
  </div>
</template>
