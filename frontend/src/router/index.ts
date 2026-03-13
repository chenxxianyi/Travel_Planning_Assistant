import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'
import MobileLayout from '../layouts/MobileLayout.vue'
import HomeView from '../views/HomeView.vue'
import PlanView from '../views/PlanView.vue'
import ProfileView from '../views/ProfileView.vue'
import ErrorView from '../views/ErrorView.vue'
import LoginView from '../views/LoginView.vue'
import { useTravelStore } from '../stores/travel'
import { useAuthStore } from '../stores/auth'
import { pinia } from '../stores/pinia'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    component: MobileLayout,
    children: [
      {
        path: '',
        name: 'explore',
        component: HomeView,
      },
      {
        path: 'plan',
        name: 'plan',
        component: PlanView,
      },
      {
        path: 'profile',
        name: 'profile',
        component: ProfileView,
      },
    ],
  },
  {
    path: '/login',
    name: 'login',
    component: LoginView,
  },
  {
    path: '/error',
    name: 'error',
    component: ErrorView,
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: {
      path: '/error',
      query: {
        code: '404',
        message: '页面不存在。',
      },
    },
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

router.beforeEach(async (to) => {
  if (to.name === 'error') {
    return true
  }

  const authStore = useAuthStore(pinia)
  if (!authStore.initialized) {
    await authStore.initialize()
  }

  if (to.name === 'login') {
    if (authStore.isAuthenticated) {
      return '/'
    }
    return true
  }

  if (!authStore.isAuthenticated) {
    return {
      name: 'login',
      query: {
        redirect: to.fullPath,
      },
    }
  }

  const travelStore = useTravelStore(pinia)
  if (!travelStore.initialized && !travelStore.bootstrapping) {
    await travelStore.initializeAppData()
  }

  if (travelStore.appError) {
    if (/HTTP 401|HTTP 403|Unauthorized|Session expired/i.test(travelStore.appError)) {
      authStore.clearSession()
      travelStore.$reset()
      return {
        name: 'login',
        query: {
          redirect: to.fullPath,
        },
      }
    }
    return {
      name: 'error',
      query: {
        code: '500',
        message: travelStore.appError,
      },
    }
  }

  return true
})

export default router
