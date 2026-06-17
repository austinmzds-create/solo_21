import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'

const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/Login.vue'),
    meta: { title: '登录' },
  },
  {
    path: '/',
    component: () => import('@/layout/index.vue'),
    redirect: '/dashboard',
    children: [
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: () => import('@/views/dashboard/index.vue'),
        meta: { title: '运营概览', icon: 'DataLine' },
      },
      {
        path: 'parking',
        name: 'Parking',
        meta: { title: '车位诱导', icon: 'Location' },
        redirect: '/parking/list',
        children: [
          {
            path: 'list',
            name: 'ParkingList',
            component: () => import('@/views/parking/ParkingList.vue'),
            meta: { title: '车位列表' },
          },
          {
            path: 'detail/:id',
            name: 'ParkingDetail',
            component: () => import('@/views/parking/ParkingDetail.vue'),
            meta: { title: '车位详情' },
          },
          {
            path: 'stats',
            name: 'ParkingStats',
            component: () => import('@/views/parking/ParkingStats.vue'),
            meta: { title: '车位统计' },
          },
        ],
      },
      {
        path: 'coupon',
        name: 'Coupon',
        meta: { title: '商户减免券', icon: 'Discount' },
        redirect: '/coupon/list',
        children: [
          {
            path: 'list',
            name: 'CouponList',
            component: () => import('@/views/coupon/CouponList.vue'),
            meta: { title: '减免券列表' },
          },
          {
            path: 'detail/:id',
            name: 'CouponDetail',
            component: () => import('@/views/coupon/CouponDetail.vue'),
            meta: { title: '减免券详情' },
          },
          {
            path: 'stats',
            name: 'CouponStats',
            component: () => import('@/views/coupon/CouponStats.vue'),
            meta: { title: '使用统计' },
          },
        ],
      },
      {
        path: 'billing',
        name: 'Billing',
        meta: { title: '收费对账', icon: 'Wallet' },
        redirect: '/billing/list',
        children: [
          {
            path: 'list',
            name: 'BillingList',
            component: () => import('@/views/billing/BillingList.vue'),
            meta: { title: '订单列表' },
          },
          {
            path: 'detail/:id',
            name: 'BillingDetail',
            component: () => import('@/views/billing/BillingDetail.vue'),
            meta: { title: '订单详情' },
          },
          {
            path: 'stats',
            name: 'BillingStats',
            component: () => import('@/views/billing/BillingStats.vue'),
            meta: { title: '对账统计' },
          },
        ],
      },
    ],
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

router.beforeEach((to, _from, next) => {
  document.title = `${to.meta.title || '云湾智慧停车场'} - 运营后台`
  const token = localStorage.getItem('yunwan_parking_token')
  if (to.path === '/login') {
    if (token) {
      next('/dashboard')
    } else {
      next()
    }
  } else {
    if (token) {
      next()
    } else {
      next('/login')
    }
  }
})

export default router
