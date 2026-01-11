import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import api from '@/services/api';

interface User {
  id: number;
  email: string;
  name: string;
  avatar?: string;
}

export const useUserStore = defineStore('user', () => {
  // State
  const user = ref<User | null>(null);
  const token = ref<string | null>(null);
  const loading = ref(false);

  // Getters
  const isLoggedIn = computed(() => !!token.value);
  const userName = computed(() => user.value?.name || 'Admin');

  // Actions
  async function login(email: string, password: string) {
    loading.value = true;
    try {
      const res = await api.post<{ token: string; user: User }>('/auth/login', {
        email,
        password,
      });

      token.value = res.data.token;
      user.value = res.data.user;
      localStorage.setItem('token', res.data.token);

      return { success: true };
    } catch (error: any) {
      return { success: false, message: error.message };
    } finally {
      loading.value = false;
    }
  }

  function logout() {
    token.value = null;
    user.value = null;
    localStorage.removeItem('token');
  }

  function initAuth() {
    const storedToken = localStorage.getItem('token');
    if (storedToken) {
      token.value = storedToken;
      // 可以在这里调用获取用户信息的接口
    }
  }

  return {
    user,
    token,
    loading,
    isLoggedIn,
    userName,
    login,
    logout,
    initAuth,
  };
});
