import { createRouter, createWebHistory } from 'vue-router'
import { useAuth } from '@/stores/auth'
import { useDemo } from '@/stores/demo'
import { useWallet } from '@/stores/wallet'
import { mountUser } from '@/stores/session'
import LandingPage from '@/pages/LandingPage.vue'

export const router = createRouter({
  history: createWebHistory(),
  scrollBehavior(to, _from, saved) {
    if (saved) return saved
    if (to.hash) return { el: to.hash, behavior: 'smooth', top: 72 }
    return { top: 0 }
  },
  routes: [
    { path: '/', name: 'landing', component: LandingPage },
    { path: '/how-it-works', name: 'architecture', component: () => import('@/pages/ArchitecturePage.vue') },
    { path: '/login', name: 'login', component: () => import('@/pages/LoginPage.vue'), meta: { guestOnly: true } },
    { path: '/register', name: 'register', component: () => import('@/pages/RegisterPage.vue'), meta: { guestOnly: true } },
    {
      path: '/demo',
      name: 'demo',
      component: LandingPage,
      beforeEnter: () => {
        const auth = useAuth()
        const user = auth.loginDemo()
        mountUser(user)
        const wallet = useWallet()
        if (wallet.balance < 20) wallet.setDemoBalance(100)
        useDemo().start()
        return { name: 'dashboard' }
      },
    },
    {
      path: '/app',
      component: () => import('@/pages/AppShell.vue'),
      meta: { requiresAuth: true },
      children: [
        { path: '', name: 'dashboard', component: () => import('@/pages/DashboardPage.vue') },
        { path: 'wallet', name: 'wallet', component: () => import('@/pages/WalletPage.vue') },
        { path: 'settings', name: 'settings', component: () => import('@/pages/SettingsPage.vue') },
      ],
    },
    { path: '/app/computer', name: 'workspace', component: () => import('@/pages/WorkspacePage.vue'), meta: { requiresAuth: true } },
    { path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('@/pages/NotFoundPage.vue') },
  ],
})

router.beforeEach((to) => {
  const auth = useAuth()
  if (to.meta.requiresAuth && !auth.isAuthenticated) return { name: 'login', query: { next: to.fullPath } }
  if (to.meta.guestOnly && auth.isAuthenticated) return { name: 'dashboard' }
})

router.afterEach((to) => {
  const demo = useDemo()
  if (to.name === 'dashboard') {
    demo.mark('dashboard')
    if (demo.completed.has('stop')) demo.mark('back')
  }
})
