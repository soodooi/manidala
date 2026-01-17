<template>
  <Teleport to="body">
    <Transition name="modal">
      <div
        v-if="visible"
        class="fixed inset-0 z-50 overflow-y-auto"
        @click="handleMaskClick"
      >
        <!-- Mask -->
        <div class="fixed inset-0 bg-black bg-opacity-50 transition-opacity" />

        <!-- Modal -->
        <div class="flex min-h-full items-center justify-center p-4">
          <div
            class="relative bg-white rounded-lg shadow-xl transform transition-all"
            :class="[sizeClass]"
            @click.stop
          >
            <!-- Header -->
            <div
              v-if="title || $slots.header"
              class="flex items-center justify-between px-6 py-4 border-b border-gray-200"
            >
              <slot name="header">
                <h3 class="text-lg font-medium text-gray-900">{{ title }}</h3>
              </slot>
              <button
                v-if="closable"
                type="button"
                class="text-gray-400 hover:text-gray-500"
                @click="handleClose"
              >
                <span class="sr-only">关闭</span>
                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <!-- Body -->
            <div class="px-6 py-4">
              <slot />
            </div>

            <!-- Footer -->
            <div
              v-if="$slots.footer"
              class="flex items-center justify-end space-x-3 px-6 py-4 border-t border-gray-200"
            >
              <slot name="footer" />
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, watch } from 'vue';

interface Props {
  visible: boolean;
  title?: string;
  width?: string | number;
  closable?: boolean;
  maskClosable?: boolean;
  size?: 'small' | 'medium' | 'large' | 'xlarge' | 'full';
}

const props = withDefaults(defineProps<Props>(), {
  closable: true,
  maskClosable: true,
  size: 'medium',
});

const emit = defineEmits<{
  (e: 'update:visible', value: boolean): void;
  (e: 'close'): void;
}>();

const sizeClass = computed(() => {
  const sizes = {
    small: 'w-full max-w-sm',
    medium: 'w-full max-w-lg',
    large: 'w-full max-w-2xl',
    xlarge: 'w-full max-w-5xl',
    full: 'w-full max-w-[95vw]',
  };
  return sizes[props.size];
});

function handleClose() {
  emit('update:visible', false);
  emit('close');
}

function handleMaskClick() {
  if (props.maskClosable) {
    handleClose();
  }
}

watch(
  () => props.visible,
  (val) => {
    if (val) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
  }
);
</script>

<style scoped>
.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.3s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

.modal-enter-active .relative,
.modal-leave-active .relative {
  transition: transform 0.3s ease;
}

.modal-enter-from .relative,
.modal-leave-to .relative {
  transform: scale(0.95);
}
</style>
