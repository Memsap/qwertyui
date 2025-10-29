// src/stores/auth.js
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { AuthApi, setSession as apiSetSession, clearSession as apiClearSession } from '@/services/api'
import { getToken } from '@/services/token_service' // still used to read existing token

const LS_USER = 'qfk_auth_user'

export const useAuth = defineStore('auth', () => {
  const user     = ref(JSON.parse(localStorage.getItem(LS_USER) || 'null'))
  const loading  = ref(false)
  const error    = ref(null)
  const ready    = ref(false) // becomes true after init()

  const isAuthed = computed(() => !!getToken() && !!user.value)
  const isAdmin  = computed(() => String(user.value?.role || '').toLowerCase() === 'admin')

  function persistUser() {
    if (user.value) {
      localStorage.setItem(LS_USER, JSON.stringify(user.value))
    } else {
      localStorage.removeItem(LS_USER)
    }
  }

  // Hydrate from storage + gently verify with /profile when token exists
  async function init() {
    try {
      const t = getToken()
      if (t && !user.value) {
        // we have a token but no user in memory—try to fetch
        loading.value = true
        const u = await AuthApi.profile()
        user.value = u
        persistUser()
      }
    } catch {
      // token invalid or backend down — clear local user but leave token mgmt to api interceptor
      user.value = null
      persistUser()
    } finally {
      loading.value = false
      ready.value = true
    }
  }

  async function signup({ name, email, password, role = 'user' }) {
    loading.value = true; error.value = null
    try {
      const { user: u, token } = await AuthApi.signup({ name, email, password, role })
      user.value = u
      apiSetSession(u, token) // sets token + header + fires auth:login
      persistUser()
      return u
    } catch (e) {
      error.value = e; throw e
    } finally {
      loading.value = false
    }
  }

  async function login({ email, password }) {
    loading.value = true; error.value = null
    try {
      const { user: u, token } = await AuthApi.login({ email, password })
      user.value = u
      apiSetSession(u, token)
      persistUser()
      return u
    } catch (e) {
      error.value = e; throw e
    } finally {
      loading.value = false
    }
  }

  async function refresh() {
    try {
      if (!getToken()) return
      const u = await AuthApi.profile()
      user.value = u
      persistUser()
    } catch {
      // ignore; api interceptor will clear session on 401s
    }
  }

  // Tries PUT first (RESTful), falls back to PATCH if needed
  async function updateProfile(payload) {
    loading.value = true; error.value = null
    try {
      let u
      try {
        u = await (await import('@/services/api')).default.put('/profile', payload).then(r => r.data)
      } catch {
        u = await (await import('@/services/api')).default.patch('/profile', payload).then(r => r.data)
      }
      user.value = u
      persistUser()
      return u
    } catch (e) {
      error.value = e; throw e
    } finally {
      loading.value = false
    }
  }

  async function logout() {
    try {
      await AuthApi.logout() // backend may invalidate the token; ignore errors
    } catch {}
    apiClearSession()        // clears token + header + fires auth:logout
    user.value = null
    persistUser()
  }

  // Cross-tab sync for user object (the token/header are already synced by services/api)
  window.addEventListener('storage', (e) => {
    if (e.key === LS_USER) {
      try { user.value = JSON.parse(e.newValue || 'null') } catch { user.value = null }
    }
  })

  return {
    // state
    user, loading, error, ready,
    // derived
    isAuthed, isAdmin,
    // actions
    init, signup, login, refresh, updateProfile, logout,
  }
})
