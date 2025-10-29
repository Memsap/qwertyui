// src/services/auth_service.js
// Full auth service: signup, login, profile (read/update), logout, helpers.

import api from './api'
import { setAuth, clearAuth, getUser, setUser } from './token_service'

/* ---------- helpers ---------- */
function normalizeError(e) {
  // Axios-style error
  if (e?.response) {
    const data = e.response.data || {}
    if (data.errors && typeof data.errors === 'object') {
      const first = Object.values(data.errors)[0]
      if (Array.isArray(first) && first[0]) return first[0]
    }
    if (data.message) return data.message
    return `HTTP ${e.response.status || ''} error`
  }
  // Non-Axios fallbacks
  if (typeof e === 'string') return e
  if (e?.errors && typeof e.errors === 'object') {
    const first = Object.values(e.errors)[0]
    if (Array.isArray(first) && first[0]) return first[0]
  }
  return e?.message || 'Request failed'
}

function installAuthHeader(token) {
  if (token) {
    api.defaults.headers.common.Authorization = `Bearer ${token}`
  } else {
    delete api.defaults.headers.common.Authorization
  }
}

/* ---------- auth calls ---------- */
/** POST /signup -> { user, token } */
export async function signup({ name, email, password }) {
  try {
    const { data } = await api.post('/signup', { name, email, password })
    const user = data?.user
    const token = data?.token || data?.access_token || data?.accessToken || data?.token?.plainTextToken
    if (!user || !token) throw new Error('Invalid signup response')
    setAuth({ user, token })
    installAuthHeader(token)
    return user
  } catch (e) {
    throw new Error(normalizeError(e))
  }
}

/** POST /login -> { user, token } */
export async function login({ email, password }) {
  try {
    const { data } = await api.post('/login', { email, password })
    const user = data?.user
    const token = data?.token || data?.access_token || data?.accessToken || data?.token?.plainTextToken
    if (!user || !token) throw new Error('Invalid login response')
    setAuth({ user, token })
    installAuthHeader(token)
    return user
  } catch (e) {
    throw new Error(normalizeError(e))
  }
}

/** GET /profile -> user (refresh local cache) */
export async function profile() {
  try {
    const { data: user } = await api.get('/profile')
    if (user) setUser(user)
    return user
  } catch (e) {
    throw new Error(normalizeError(e))
  }
}

/**
 * PATCH /profile -> user
 * Send any subset of: { name?, email?, password?, password_confirmation? }
 */
export async function updateProfile(payload = {}) {
  try {
    const body = {}
    if (payload.name != null)  body.name = payload.name
    if (payload.email != null) body.email = payload.email
    if (payload.password) {
      body.password = payload.password
      body.password_confirmation =
        payload.password_confirmation ?? payload.password
    }
    const { data: user } = await api.patch('/profile', body)
    if (user) setUser(user)
    return user
  } catch (e) {
    throw new Error(normalizeError(e))
  }
}

/** POST /logout (best-effort) + clear local storage */
export async function logout() {
  try { await api.post('/logout') } catch {}  // ignore server errors
  clearAuth()
  installAuthHeader(null)
}

/* ---------- exported helpers ---------- */
export function currentUser() { return getUser() }
export function isAuthed()    { return !!getUser() }
export function isAdmin()     { return String(getUser()?.role || '').toLowerCase() === 'admin' }

/**
 * Call this once at app boot (e.g., in main.js) and anywhere you need
 * to ensure the Authorization header is present after a hard refresh.
 */
export function bootAuthHeader() {
  try {
    const u = getUser()
    const token = u?.token || u?.access_token || u?.accessToken || u?.api_token
    installAuthHeader(token || null)
  } catch {
    installAuthHeader(null)
  }
}
