<template>
  <div class="min-h-screen flex items-center justify-center bg-gray-100">
    <div class="max-w-md w-full">
      <div class="text-center mb-8">
        <h1 class="text-3xl font-bold text-primary-600">ManiDala</h1>
        <p class="text-gray-500 mt-2">POD 管理后台</p>
      </div>

      <div class="card p-8">
        <form @submit.prevent="handleLogin" class="space-y-6">
          <div>
            <label for="email" class="label">邮箱地址</label>
            <input
              id="email"
              v-model="form.email"
              type="email"
              required
              class="input"
              placeholder="admin@manidala.com"
            />
          </div>

          <div>
            <label for="password" class="label">密码</label>
            <input
              id="password"
              v-model="form.password"
              type="password"
              required
              class="input"
              placeholder="请输入密码"
            />
          </div>

          <div v-if="error" class="text-red-600 text-sm text-center">
            {{ error }}
          </div>

          <button
            type="submit"
            class="w-full btn btn-primary py-3"
            :disabled="loading"
          >
            <span v-if="loading">登录中...</span>
            <span v-else>登录</span>
          </button>
        </form>

        <div class="mt-6 text-center text-sm text-gray-500">
          <p>演示账号: admin@manidala.com / admin123</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue';
import { useRoute, useRouter } from 'vue-router';

const route = useRoute();
const router = useRouter();

const form = reactive({
  email: '',
  password: '',
});

const loading = ref(false);
const error = ref('');

async function handleLogin() {
  loading.value = true;
  error.value = '';

  try {
    // Simulate login
    await new Promise((resolve) => setTimeout(resolve, 1000));

    // Demo validation
    if (form.email === 'admin@manidala.com' && form.password === 'admin123') {
      localStorage.setItem('token', 'demo-token');
      const redirect = route.query.redirect as string;
      router.push(redirect || '/');
    } else {
      error.value = '邮箱或密码错误';
    }
  } catch (e) {
    error.value = '登录失败，请重试';
  } finally {
    loading.value = false;
  }
}
</script>
