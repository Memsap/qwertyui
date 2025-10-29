// src/router/index.js
import { createRouter, createWebHistory } from 'vue-router'
import { nextTick, unref } from 'vue'

// Core views
import HomeView from '@/views/HomeView.vue'
import AboutView from '@/views/AboutView.vue'

// Feature pages (under /components)
const FlightsPage     = () => import('@/components/FlightsPage.vue')
const GatesPage       = () => import('@/components/GatesPage.vue')
const BaggagePage     = () => import('@/components/BaggagePage.vue')
const MaintenancePage = () => import('@/components/MaintenancePage.vue')

// Bookings pages
const BookingsPage       = () => import('@/components/BookingsPage.vue')
const BookingDetailsPage = () => import('@/components/BookingDetailsPage.vue')

// Admin
const AdminDashboard = () => import('@/views/AdminDashboard.vue')

// Auth pages
const LoginView   = () => import('@/views/auth/LoginView.vue')
const SignupView  = () => import('@/views/auth/SignupView.vue')
const ProfileView = () => import('@/views/auth/ProfileView.vue')

// Auth store
import { useAuth } from '@/stores/auth'

/**
 * Tip: To make a route render edge-to-edge, set meta.edgeFlex = true
 * Then in your CSS:
 * .edge-flex .container { width:100%; max-width:none; padding-inline:0; }
 */

const routes = [
  { path: '/',            name: 'home',        component: HomeView,        meta: { title: 'Dashboard • QFK Airport', edgeFlex: true } },

  // Admin is auth + admin-only
  {
    path: '/admin',
    name: 'admin',
    component: AdminDashboard,
    alias: ['/dashboard'],
    meta: {
      title: 'Admin Dashboard • QFK Airport',
      edgeFlex: true,
      requiresAuth: true,
      requiresAdmin: true,
    }
  },

  { path: '/flights',     name: 'flights',     component: FlightsPage,     meta: { title: 'Flights • QFK Airport', edgeFlex: true } },
  { path: '/gates',       name: 'gates',       component: GatesPage,       meta: { title: 'Gates • QFK Airport', edgeFlex: true } },
  { path: '/baggage',     name: 'baggage',     component: BaggagePage,     meta: { title: 'Baggage • QFK Airport', edgeFlex: true } },
  { path: '/maintenance', name: 'maintenance', component: MaintenancePage, meta: { title: 'Maintenance • QFK Airport', edgeFlex: true } },
  { path: '/about',       name: 'about',       component: AboutView,       meta: { title: 'About • QFK Airport', edgeFlex: true } },

  // Bookings
  { path: '/bookings', name: 'bookings', component: BookingsPage, meta: { title: 'Bookings • QFK Airport', edgeFlex: true } },
  {
    path: '/bookings/:id',
    name: 'bookingDetails',
    component: BookingDetailsPage,
    meta: {
      title: (to) => `Booking ${to.params.id} • QFK Airport`,
      edgeFlex: true
    }
  },

  // Auth
  { path: '/login',   name: 'login',   component: LoginView,   meta: { title: 'Log in • QFK Airport',  edgeFlex: true, guestOnly: true } },
  { path: '/signup',  name: 'signup',  component: SignupView,  meta: { title: 'Sign up • QFK Airport', edgeFlex: true, guestOnly: true } },
  { path: '/profile', name: 'profile', component: ProfileView, meta: { title: 'Profile • QFK Airport', edgeFlex: true, requiresAuth: true } },

  // 404
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: {
      template: '<div style="padding:1.25rem"><h2>404 — Page Not Found</h2><router-link to="/">Go home</router-link></div>'
    },
    meta: { title: '404 • QFK Airport', edgeFlex: true }
  }
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior(to, _from, saved) {
    if (saved) return saved
    if (to.hash) {
      const headerOffset = 72
      const el = document.querySelector(to.hash)
      if (el) {
        const top = el.getBoundingClientRect().top + window.pageYOffset - headerOffset
        return { left: 0, top, behavior: 'smooth' }
      }
    }
    return { left: 0, top: 0 }
  }
})

router.beforeEach(async (to, _from, next) => {
  const auth = useAuth()

  // (Important) Ensure auth state is hydrated before guard checks.
  // Implement auth.init() (or hydrateFromStorage) in your store as a no-op if already initialized.
  if (typeof auth.init === 'function') {
    try { await auth.init() } catch (_) {}
  }

  // Title (string or function)
  const t = to.meta?.title
  const title = typeof t === 'function' ? t(to) : (t || 'QFK Airport')
  await nextTick(() => { document.title = title })

  // Edge-to-edge toggle
  const cls = 'edge-flex'
  if (to.meta?.edgeFlex) {
    document.documentElement.classList.add(cls)
    document.body.classList.add(cls)
  } else {
    document.documentElement.classList.remove(cls)
    document.body.classList.remove(cls)
  }

  // Read getters/refs safely
  const authed = Boolean(unref(auth.isAuthed) ?? auth.isAuthed)
  const admin  = Boolean(unref(auth.isAdmin)  ?? auth.isAdmin)

  // Guards
  if (to.meta?.requiresAuth && !authed) {
    return next({ name: 'login', query: { next: to.fullPath } })
  }
  if (to.meta?.requiresAdmin && !admin) {
    return next({ name: 'home' })
  }
  if (to.meta?.guestOnly && authed) {
    return next(admin ? { name: 'admin' } : { name: 'home' })
  }

  next()
})

export default router
