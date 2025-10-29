// src/services/token_service.js

/* -----------------------
   Storage keys (primary)
----------------------- */
export const LS_TOKEN = 'qfk_token'
export const LS_USER  = 'qfk_user'

/* -----------------------
   Legacy mirrors (compat)
----------------------- */
const LEGACY_TOKEN_KEYS = ['auth_token', 'token']
const LEGACY_USER_KEYS  = ['user']

/* -----------------------
   Internal utils
----------------------- */
function dispatch(type, detail = undefined) {
  try { window.dispatchEvent(new CustomEvent(type, { detail })) } catch {}
}
function tryJSONparse(s) {
  try { return JSON.parse(s) } catch { return null }
}

/* -----------------------
   Token helpers
----------------------- */
export function getToken() {
  const t = localStorage.getItem(LS_TOKEN)
  if (t) return t
  // fallback to legacy keys if present
  for (const k of LEGACY_TOKEN_KEYS) {
    const v = localStorage.getItem(k)
    if (v) return v
  }
  return ''
}

export function saveToken(token) {
  if (token) {
    const t = String(token)
    localStorage.setItem(LS_TOKEN, t)
    // mirror to legacy for any older code paths still reading them
    for (const k of LEGACY_TOKEN_KEYS) localStorage.setItem(k, t)
  } else {
    clearToken()
  }
  dispatch('auth:change', { token: getToken(), user: getUser() })
}

export const setToken = saveToken

export function clearToken() {
  localStorage.removeItem(LS_TOKEN)
  for (const k of LEGACY_TOKEN_KEYS) localStorage.removeItem(k)
  dispatch('auth:change', { token: '', user: getUser() })
}

/* -----------------------
   User helpers
----------------------- */
export function getUser() {
  const raw = localStorage.getItem(LS_USER)
  if (raw) return tryJSONparse(raw)
  // legacy fallbacks
  for (const k of LEGACY_USER_KEYS) {
    const v = localStorage.getItem(k)
    if (v) return tryJSONparse(v)
  }
  return null
}

export function saveUser(user) {
  if (user && typeof user === 'object') {
    const s = JSON.stringify(user)
    localStorage.setItem(LS_USER, s)
    for (const k of LEGACY_USER_KEYS) localStorage.setItem(k, s)
  } else {
    clearUser()
  }
  dispatch('auth:change', { token: getToken(), user: getUser() })
}

export const setUser = saveUser

export function clearUser() {
  localStorage.removeItem(LS_USER)
  for (const k of LEGACY_USER_KEYS) localStorage.removeItem(k)
  dispatch('auth:change', { token: getToken(), user: null })
}

/* -----------------------
   Convenience combos
----------------------- */
export function setAuth({ user, token }) {
  saveUser(user)
  saveToken(token)
  dispatch('auth:login', { user, token })
}

export function clearAuth() {
  const prev = { user: getUser(), token: getToken() }
  clearUser()
  clearToken()
  dispatch('auth:logout', prev)
}

/* -----------------------
   Derived helpers
----------------------- */
export function isAuthed() {
  return !!getToken()
}

export function isAdmin() {
  const role = String(getUser()?.role || '').toLowerCase()
  return role === 'admin'
}

export function getAuth() {
  return { user: getUser(), token: getToken() }
}

export function getAuthHeader() {
  const t = getToken()
  return t ? { Authorization: `Bearer ${t}` } : {}
}

/* -----------------------
   Cross-tab sync helpers
----------------------- */
/**
 * Subscribe to auth changes across tabs/windows AND same-tab custom events.
 * Returns an unsubscribe function.
 */
export function onAuthChange(cb) {
  if (typeof cb !== 'function') return () => {}

  const storageHandler = (e) => {
    if ([LS_TOKEN, LS_USER, ...LEGACY_TOKEN_KEYS, ...LEGACY_USER_KEYS].includes(e.key)) {
      try { cb(getAuth()) } catch {}
    }
  }
  const eventHandler = () => {
    try { cb(getAuth()) } catch {}
  }

  window.addEventListener('storage', storageHandler)
  window.addEventListener('auth:change', eventHandler)
  window.addEventListener('auth:login', eventHandler)
  window.addEventListener('auth:logout', eventHandler)

  return () => {
    window.removeEventListener('storage', storageHandler)
    window.removeEventListener('auth:change', eventHandler)
    window.removeEventListener('auth:login', eventHandler)
    window.removeEventListener('auth:logout', eventHandler)
  }
}

/* -----------------------
   One-time hydration
----------------------- */
export function hydrateAuth() {
  return getAuth()
}
