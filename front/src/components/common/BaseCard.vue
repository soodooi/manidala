<script setup lang="ts">
interface Props {
  hover?: boolean
  padding?: boolean
}

withDefaults(defineProps<Props>(), {
  hover: true,
  padding: true
})
</script>

<template>
  <div 
    class="bg-white rounded-xl transition-all duration-300"
    :class="[
      hover ? 'hover:shadow-lg hover:-translate-y-1 cursor-pointer' : '',
      padding ? 'p-4' : ''
    ]"
  >
    <slot />
  </div>
</template>
