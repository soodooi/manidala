<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const searchQuery = ref('')

function handleSearch() {
  if (searchQuery.value.trim()) {
    router.push({ path: '/images', query: { q: searchQuery.value } })
  }
}
</script>

<template>
  <section 
    class="relative h-[80vh] min-h-[600px] flex items-center justify-center overflow-hidden"
    :style="{
      backgroundImage: `linear-gradient(rgba(0,0,0,0.4), rgba(0,0,0,0.6)), url('https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=1920&q=80')`,
      backgroundSize: 'cover',
      backgroundPosition: 'center'
    }"
  >
    <!-- Content -->
    <div class="relative z-10 text-center px-4 max-w-4xl mx-auto">
      <h1 
        class="text-4xl sm:text-5xl md:text-6xl font-bold text-white mb-6 animate-fade-in"
        v-motion
        :initial="{ opacity: 0, y: 30 }"
        :enter="{ opacity: 1, y: 0, transition: { duration: 600 } }"
      >
        Create Your Unique Artwork
      </h1>
      
      <p 
        class="text-lg sm:text-xl text-gray-200 mb-8 max-w-2xl mx-auto animate-fade-in stagger-1"
        v-motion
        :initial="{ opacity: 0, y: 30 }"
        :enter="{ opacity: 1, y: 0, transition: { duration: 600, delay: 100 } }"
      >
        Personalized designs that make every product a unique artwork
      </p>
      
      <!-- Search Box -->
      <div 
        class="max-w-xl mx-auto mb-8 animate-fade-in stagger-2"
        v-motion
        :initial="{ opacity: 0, y: 30 }"
        :enter="{ opacity: 1, y: 0, transition: { duration: 600, delay: 200 } }"
      >
        <form @submit.prevent="handleSearch" class="flex gap-2">
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Search artwork, styles, colors..."
            class="flex-1 px-6 py-4 rounded-full text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
          <button
            type="submit"
            class="btn btn-primary px-8 py-4 rounded-full"
          >
            Search
          </button>
        </form>
      </div>
      
      <div 
        class="flex flex-col sm:flex-row items-center justify-center gap-4 animate-fade-in stagger-3"
        v-motion
        :initial="{ opacity: 0, y: 30 }"
        :enter="{ opacity: 1, y: 0, transition: { duration: 600, delay: 300 } }"
      >
        <RouterLink to="/designer" class="btn btn-primary px-8 py-3 text-lg">
          Start Designing
        </RouterLink>
        <RouterLink to="/images" class="btn bg-white/20 backdrop-blur-sm text-white border border-white/40 px-8 py-3 text-lg hover:bg-white/30">
          Browse Gallery
        </RouterLink>
      </div>
    </div>

    <!-- Scroll Indicator -->
    <div 
      class="absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce"
      v-motion
      :initial="{ opacity: 0 }"
      :enter="{ opacity: 1, transition: { delay: 800 } }"
    >
      <svg class="w-6 h-6 text-white/70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 14l-7 7m0 0l-7-7m7 7V3" />
      </svg>
    </div>
  </section>
</template>
