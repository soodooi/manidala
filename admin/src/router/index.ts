import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router';

const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/login/index.vue'),
    meta: { public: true },
  },
  {
    path: '/',
    component: () => import('@/components/layout/MainLayout.vue'),
    children: [
      {
        path: '',
        name: 'Dashboard',
        component: () => import('@/views/dashboard/index.vue'),
        meta: { title: '仪表盘', icon: 'home' },
      },
      {
        path: 'base-products',
        name: 'BaseProducts',
        component: () => import('@/views/base-products/index.vue'),
        meta: { title: '产品管理', icon: 'cube' },
      },
      {
        path: 'base-products/:id',
        name: 'BaseProductDetail',
        component: () => import('@/views/base-products/detail.vue'),
        meta: { title: '产品详情', hidden: true },
      },
      {
        path: 'end-products',
        name: 'EndProducts',
        component: () => import('@/views/end-products/index.vue'),
        meta: { title: '成品管理', icon: 'cube' },
      },
      {
        path: 'orders',
        name: 'Orders',
        component: () => import('@/views/orders/index.vue'),
        meta: { title: '订单管理', icon: 'shopping-cart' },
      },
      {
        path: 'customers',
        name: 'Customers',
        component: () => import('@/views/customers/index.vue'),
        meta: { title: '客户管理', icon: 'users' },
      },
      {
        path: 'collections',
        name: 'Collections',
        component: () => import('@/views/collections/index.vue'),
        meta: { title: '集合管理', icon: 'collection' },
      },
      {
        path: 'images',
        name: 'Images',
        component: () => import('@/views/images/index.vue'),
        meta: { title: '图片管理', icon: 'photograph' },
      },
      {
        path: 'recommendations',
        name: 'Recommendations',
        component: () => import('@/views/recommendations/index.vue'),
        meta: { title: '推荐系统', icon: 'sparkles' },
      },
      {
        path: 'system-monitor',
        name: 'SystemMonitor',
        component: () => import('@/views/system-monitor/index.vue'),
        meta: { title: '系统监控', icon: 'chart-bar' },
      },
      {
        path: 'settings',
        name: 'Settings',
        component: () => import('@/views/settings/api-keys.vue'),
        meta: { title: '系统设置', icon: 'cog' },
      },
    ],
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    component: () => import('@/views/not-found/index.vue'),
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

// 路由守卫 - 开发阶段跳过认证
router.beforeEach((to, _from, next) => {
  // 直接跳过认证（开发阶段）
  next();
});

export default router;