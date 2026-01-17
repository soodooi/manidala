<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { RouterLink, useRoute } from 'vue-router'

const route = useRoute()
const isScrolled = ref(false)
const isMobileMenuOpen = ref(false)

const navItems = [
  { path: '/', label: '首页', icon: 'home' },
  { path: '/products', label: '产品', icon: 'cube' },
  { path: '/designs', label: '成品', icon: 'palette' },
  { path: '/images', label: '灵感', icon: 'photo' },
  { path: '/designer', label: '设计器', icon: 'pencil' }
]

function handleScroll() {
  isScrolled.value = window.scrollY > 20
}

function toggleMobileMenu() {
  isMobileMenuOpen.value = !isMobileMenuOpen.value
}

onMounted(() => {
  window.addEventListener('scroll', handleScroll)
})

onUnmounted(() => {
  window.removeEventListener('scroll', handleScroll)
})
</script>

<template>
  <header 
    class="fixed top-0 left-0 right-0 z-50 transition-all duration-300 thin-border"
    :class="[
      isScrolled 
        ? 'bg-white/95 backdrop-blur-md shadow-sm' 
        : 'bg-transparent'
    ]"
  >
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div class="flex items-center justify-between h-16">
        <!-- Logo -->
        <RouterLink to="/" class="flex items-center space-x-2">
          <div class="w-10 h-10 rounded-lg bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center">
            <span class="text-white font-bold text-xl">M</span>
          </div>
          <span class="text-xl font-bold" :class="isScrolled ? 'text-text' : 'text-text'">
            ManiDala<span class="text-primary-500">POD</span>
          </span>
        </RouterLink>

        <!-- Desktop Navigation -->
        <nav class="hidden md:flex items-center space-x-1">
          <RouterLink
            v-for="item in navItems"
            :key="item.path"
            :to="item.path"
            class="px-4 py-2 rounded text-sm font-medium transition-colors thin-border"
            :class="[
              route.path === item.path
                ? 'thin-border-active bg-primary-50/50 text-primary-500'
                : 'text-gray-600 hover:text-gray-900 thin-border-hover'
            ]"
          >
            {{ item.label }}
          </RouterLink>
        </nav>

        <!-- Search Bar (Desktop) -->
        <div class="hidden md:flex items-center flex-1 max-w-md mx-8">
          <div class="relative w-full">
            <input
              type="text"
              placeholder="搜索产品、设计、图片..."
              class="w-full px-4 py-2 pl-10 bg-gray-50 border-0 rounded text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 thin-border"
            />
            <svg class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
        </div>

        <!-- Right Actions -->
        <div class="flex items-center space-x-4">
          <!-- Login Button -->
          <button class="btn btn-outline hidden sm:inline-flex text-sm">
            登录
          </button>
          
          <!-- Mobile Menu Button -->
          <button 
            @click="toggleMobileMenu"
            class="md:hidden p-2 rounded hover:bg-gray-100 thin-border"
          >
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path v-if="!isMobileMenuOpen" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
              <path v-else stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>
    </div>

    <!-- Mobile Menu -->
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0 -translate-y-2"
      enter-to-class="opacity-100 translate-y-0"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100 translate-y-0"
      leave-to-class="opacity-0 -translate-y-2"
    >
      <div 
        v-if="isMobileMenuOpen"
        class="md:hidden absolute top-full left-0 right-0 bg-white border-t shadow-lg"
      >
        <nav class="px-4 py-4 space-y-2">
          <RouterLink
            v-for="item in navItems"
            :key="item.path"
            :to="item.path"
            @click="isMobileMenuOpen = false"
            class="block px-4 py-2 rounded text-sm font-medium thin-border"
            :class="[
              route.path === item.path
                ? 'thin-border-active bg-primary-50/50 text-primary-500'
                : 'text-gray-600 hover:bg-gray-50 thin-border-hover'
            ]"
          >
            {{ item.label }}
          </RouterLink>
          <div class="pt-4 border-t">
            <button class="btn btn-outline w-full text-sm">
              登录
            </button>
          </div>
        </nav>
      </div>
    </Transition>
  </header>
</template>