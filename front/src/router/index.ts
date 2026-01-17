import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'Home',
    component: () => import('@/views/home/index.vue')
  },
  {
    path: '/designer',
    name: 'Designer',
    component: () => import('@/views/designer/index.vue')
  },
  {
    path: '/products',
    name: 'Products',
    component: () => import('@/views/products/index.vue')
  },
  {
    path: '/products/:id',
    name: 'ProductDetail',
    component: () => import('@/views/products/[id].vue')
  },
  {
    path: '/designs',
    name: 'Designs',
    component: () => import('@/views/designs/index.vue')
  },
  {
    path: '/designs/:id',
    name: 'DesignDetail',
    component: () => import('@/views/designs/[id].vue')
  },
  {
    path: '/images',
    name: 'Images',
    component: () => import('@/views/images/index.vue')
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    component: () => import('@/views/not-found/index.vue')
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) {
      return savedPosition
    } else {
      return { top: 0 }
    }
  }
})

export default router
