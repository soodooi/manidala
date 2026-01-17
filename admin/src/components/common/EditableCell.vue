<template>
  <div 
    class="editable-cell cursor-pointer min-h-[24px] px-1 py-0.5 rounded hover:bg-blue-50 transition-colors"
    :class="{ 'bg-blue-100': editing }"
    @click="startEdit"
  >
    <template v-if="!editing">
      <span :class="displayClass">{{ displayValue }}</span>
    </template>
    <input
      v-else
      ref="inputRef"
      v-model="editValue"
      :type="inputType"
      class="w-full bg-transparent outline-none text-sm"
      :class="displayClass"
      @blur="save"
      @keyup.enter="save"
      @keyup.escape="cancel"
      @click.stop
    />
  </div>
</template>

<script setup lang="ts">
import { ref, nextTick, computed } from 'vue'

interface Props {
  value: string | number | null | undefined
  type?: 'text' | 'number' | 'password'
  prefix?: string
  suffix?: string
  displayClass?: string
  emptyText?: string
  placeholder?: string
}

const props = withDefaults(defineProps<Props>(), {
  type: 'text',
  prefix: '',
  suffix: '',
  displayClass: '',
  emptyText: '-'
})

const emit = defineEmits<{
  save: [value: string | number]
}>()

const editing = ref(false)
const editValue = ref<string | number>('')
const inputRef = ref<HTMLInputElement>()

// 使用 text 类型输入，避免 number 类型的上下箭头
const inputType = computed(() => 'text')

const displayValue = computed(() => {
  if (props.value === null || props.value === undefined || props.value === '') {
    return props.emptyText
  }
  const val = props.type === 'number' ? Number(props.value).toFixed(2) : props.value
  return `${props.prefix}${val}${props.suffix}`
})

function startEdit() {
  if (editing.value) return
  // 编辑时显示原始值，不带前缀后缀
  editValue.value = props.value ?? ''
  editing.value = true
  nextTick(() => {
    inputRef.value?.focus()
    inputRef.value?.select()
  })
}

function save() {
  if (!editing.value) return
  editing.value = false
  
  // 检查值是否有变化
  const newVal = props.type === 'number' ? parseFloat(String(editValue.value)) || 0 : editValue.value
  const oldVal = props.type === 'number' ? parseFloat(String(props.value)) || 0 : props.value
  
  if (newVal !== oldVal) {
    emit('save', newVal)
  }
}

function cancel() {
  editing.value = false
}
</script>

<style scoped>
.editable-cell {
  display: inline-block;
  min-width: 40px;
}
</style>
