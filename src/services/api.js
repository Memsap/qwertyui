// src/services/api.js
// Axios instance with global Authorization header + endpoints.
// Works with Sanctum PAT/JWT sent as:  Authorization: Bearer <token>

import axios from 'axios'

/* ----------------------------------
   Token helpers (with graceful fallback)
   ---------------------------------- */
let _getToken = null
let _setToken = null
let _clearToken = null

// prefer token_service, fallback to localStorage
try {
  const mod = await import('./token_service') // must be ESM
  _getToken   = mod.getToken   ?? (() => localStorage.getItem('auth_token') || localStorage.getItem('token') || '')
  _setToken   = mod.setToken   ?? ((t) => (t ? localStorage.setItem('auth_token', t) : localStorage.removeItem('auth_token')))
  _clearToken = mod.clearToken ?? (() => { localStorage.removeItem('auth_token'); localStorage.removeItem('token') })
} catch {
  _getToken   = () => localStorage.getItem('auth_token') || localStorage.getItem('token') || ''
  _setToken   = (t) => (t ? localStorage.setItem('auth_token', t) : localStorage.removeItem('auth_token'))
  _clearToken = () => { localStorage.removeItem('auth_token'); localStorage.removeItem('token') }
}

// Base URL
const API_BASE = (import.meta.env.VITE_API_BASE || 'http://127.0.0.1:8000').replace(/\/+$/, '')

const api = axios.create({
  baseURL: `${API_BASE}/api`,
  timeout: 15000,
  headers: {
    Accept: 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  },
})

/* ----------------------------------
   Authorization header management
   ---------------------------------- */
function currentToken() {
  try { return _getToken?.() || '' } catch { return '' }
}

function setAuthHeader(token) {
  if (token) {
    api.defaults.headers.common.Authorization = `Bearer ${token}`
  } else {
    delete api.defaults.headers.common.Authorization
  }
}

// Initialize header at load
setAuthHeader(currentToken())

// Keep Authorization in sync across tabs / code paths
window.addEventListener('storage', (e) => {
  if (e.key === 'auth_token' || e.key === 'token') {
    setAuthHeader(e.newValue)
  }
})

/* ----------------------------------
   Public helpers for session handling
   ---------------------------------- */
export function setSession(user, token) {
  try {
    _setToken?.(token)
    localStorage.setItem('token', token || '') // mirror
    if (user) localStorage.setItem('user', JSON.stringify(user))
    else localStorage.removeItem('user')
  } finally {
    setAuthHeader(token)
    window.dispatchEvent(new CustomEvent('auth:login', { detail: { user } }))
  }
}

export function clearSession() {
  try {
    _clearToken?.()
    localStorage.removeItem('user')
  } finally {
    setAuthHeader(null)
    window.dispatchEvent(new CustomEvent('auth:logout'))
  }
}

// If you only want to touch the header:
export function attachAuth(token) { setAuthHeader(token) }
export function detachAuth() { setAuthHeader(null) }

/* ----------------------------------
   Interceptors
   ---------------------------------- */
api.interceptors.request.use((config) => {
  const token = currentToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const status = err?.response?.status
    if (status === 401) {
      clearSession()
      window.dispatchEvent(new CustomEvent('auth:unauthenticated'))
    }
    const payload = err?.response?.data ?? { message: err?.message || 'Request failed' }
    return Promise.reject(payload)
  }
)

/* ----------------------------------
   Helpers
   ---------------------------------- */
const unwrap = (r) => (r?.data?.data ?? r?.data)

/**
 * Normalize an id to a safe path segment:
 * - Accepts numbers, strings like "12:3", or objects { id: "12:3" }
 * - Strips anything after ":" and trims whitespace
 * - Throws if missing after normalization
 */
function idParam(value) {
  let raw = value
  if (raw && typeof raw === 'object' && 'id' in raw) raw = raw.id
  raw = String(raw ?? '').trim()
  if (!raw) throw new Error('Missing id')
  const clean = raw.split(':')[0].trim()
  if (!clean) throw new Error('Invalid id')
  return encodeURIComponent(clean)
}

/* ----------------------------------
   Auth endpoints (token mode)
   ---------------------------------- */
export const AuthApi = {
  signup:  (payload) => api.post('/signup',  payload).then(unwrap),   // { user, token }
  login:   (payload) => api.post('/login',   payload).then(unwrap),   // { user, token }
  profile: ()         => api.get('/profile').then(unwrap),
  logout:  ()         => api.post('/logout').then(unwrap),
}

/* ----------------------------------
   Flights
   ---------------------------------- */
export const FlightsApi = {
  list:   (params)      => api.get('/flights', { params }).then(unwrap),
  show:   (id)          => api.get(`/flights/${idParam(id)}`).then(unwrap),
  create: (payload)     => api.post('/flights', payload).then(unwrap),
  update: (id, payload) => api.put(`/flights/${idParam(id)}`, payload).then(unwrap),
  remove: (id)          => api.delete(`/flights/${idParam(id)}`).then(unwrap),
}

/* ----------------------------------
   Bookings (auth required)
   ---------------------------------- */
export const BookingsApi = {
  list:   (params)      => api.get('/bookings', { params }).then(unwrap),
  show:   (id)          => api.get(`/bookings/${idParam(id)}`).then(unwrap),
  create: (payload)     => api.post('/bookings', payload).then(unwrap),
  update: (id, payload) => api.put(`/bookings/${idParam(id)}`, payload).then(unwrap),
  remove: (id)          => api.delete(`/bookings/${idParam(id)}`).then(unwrap),
}

/* ----------------------------------
   Gates
   ---------------------------------- */
export const GatesApi = {
  list:   (params)      => api.get('/gates', { params }).then(unwrap),
  show:   (id)          => api.get(`/gates/${idParam(id)}`).then(unwrap),
  create: (payload)     => api.post('/gates', payload).then(unwrap),
  update: (id, payload) => api.put(`/gates/${idParam(id)}`, payload).then(unwrap),
  remove: (id)          => api.delete(`/gates/${idParam(id)}`).then(unwrap),
}

/* ----------------------------------
   Baggage carousels
   ---------------------------------- */
export const BaggageApi = {
  list:   (params)      => api.get('/baggage-carousels', { params }).then(unwrap),
  show:   (id)          => api.get(`/baggage-carousels/${idParam(id)}`).then(unwrap),
  create: (payload)     => api.post('/baggage-carousels', payload).then(unwrap),
  update: (id, payload) => api.put(`/baggage-carousels/${idParam(id)}`, payload).then(unwrap),
  remove: (id)          => api.delete(`/baggage-carousels/${idParam(id)}`).then(unwrap),
}

/* ----------------------------------
   Maintenance items
   ---------------------------------- */
export const MaintenanceApi = {
  list:   (params)      => api.get('/maintenance-items', { params }).then(unwrap),
  show:   (id)          => api.get(`/maintenance-items/${idParam(id)}`).then(unwrap),
  create: (payload)     => api.post('/maintenance-items', payload).then(unwrap),
  update: (id, payload) => api.put(`/maintenance-items/${idParam(id)}`, payload).then(unwrap),
  remove: (id)          => api.delete(`/maintenance-items/${idParam(id)}`).then(unwrap),
}

export default api
