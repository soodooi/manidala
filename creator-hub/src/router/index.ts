import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    redirect: '/dashboard'
  },
  {
    path: '/dashboard',
    name: 'Dashboard',
    component: () => import('@/views/Dashboard.vue'),
    meta: { title: '仪表盘' }
  },
  {
    path: '/arts',
    name: 'Arts',
    component: () => import('@/views/Arts.vue'),
    meta: { title: '我的作品' }
  },
  {
    path: '/arts/create',
    name: 'CreateArt',
    component: () => import('@/views/CreateArt.vue'),
    meta: { title: '创建作品' }
  },
  {
    path: '/arts/:id',
    name: 'ArtDetail',
    component: () => import('@/views/ArtDetail.vue'),
    meta: { title: '作品详情' }
  },
  {
    path: '/images',
    name: 'Images',
    component: () => import('@/views/Images.vue'),
    meta: { title: '素材库' }
  },
  {
    path: '/revenue',
    name: 'Revenue',
    component: () => import('@/views/Revenue.vue'),
    meta: { title: '收益管理' }
  },
  {
    path: '/affiliate',
    name: 'Affiliate',
    component: () => import('@/views/Affiliate.vue'),
    meta: { title: '推广链接' }
  },
  {
    path: '/profile',
    name: 'Profile',
    component: () => import('@/views/Profile.vue'),
    meta: { title: '个人资料' }
  },
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/Login.vue'),
    meta: { title: '登录', public: true }
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    component: () => import('@/views/NotFound.vue'),
    meta: { title: '页面未找到', public: true }
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// Navigation guard - disabled for development
// router.beforeEach((to, from, next) => {
//   const isAuthenticated = localStorage.getItem('auth_token')
//
//   if (!to.meta.public && !isAuthenticated) {
//     next('/login')
//   } else if (to.path === '/login' && isAuthenticated) {
//     next('/dashboard')
//   } else {
//     next()
//   }
// })

export default router