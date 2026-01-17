import { defineStore } from 'pinia'

export const useAppStore = defineStore('app', {
  state: () => ({
    sidebarOpen: false,
    loading: false,
    theme: 'light' as 'light' | 'dark'
  }),
  actions: {
    toggleSidebar() {
      this.sidebarOpen = !this.sidebarOpen
    },
    setLoading(loading: boolean) {
      this.loading = loading
    },
    setTheme(theme: 'light' | 'dark') {
      this.theme = theme
      document.documentElement.classList.toggle('dark', theme === 'dark')
    }
  },
  persist: {
    key: 'manidala-app',
    paths: ['theme']
  }
})
