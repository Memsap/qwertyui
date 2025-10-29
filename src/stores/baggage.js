// src/stores/baggage.js
import { defineStore } from 'pinia'
import { BaggageApi } from '@/services/api'

/* ---------------- admin guard (lightweight client-side) ---------------- */
function isAdminNow () {
  try {
    const u = JSON.parse(localStorage.getItem('qfk_user') || 'null')
    return String(u?.role || '').toLowerCase() === 'admin'
  } catch { return false }
}
function assertAdmin () {
  if (!isAdminNow()) {
    const err = new Error('Forbidden: admin privileges required')
    err.status = 403
    throw err
  }
}

/* ---------------- constants + mappers ---------------- */
const VALID_STATUSES = ['IDLE', 'LOADING', 'UNLOADING', 'JAM']

// API -> UI
function toFront(row = {}) {
  return {
    id: row.id ?? row.carousel_id ?? '',
    code: row.code ?? row.id ?? '', // visible label/code if your API returns it
    terminal: row.terminal ?? null, // keep if backend exposes terminal
    status: String(row.status ?? 'IDLE').toUpperCase(),
    flights: Array.isArray(row.flights) ? row.flights : [],
    loadPct: Number(row.load_pct ?? row.loadPct ?? 0),
    lastUpdated: row.last_updated ?? row.updated_at ?? row.created_at ?? null,
  }
}

// UI -> API
function toBack(item = {}) {
  return {
    id: item.id,                                  // primary key / path param
    code: item.code ?? item.id,                   // send if your API supports it
    terminal: item.terminal ?? null,              // send if your API supports it
    status: item.status,
    flights: Array.isArray(item.flights) ? item.flights : [],
    load_pct: typeof item.loadPct === 'number' ? item.loadPct : Number(item.loadPct ?? 0),
  }
}

export const useBaggageStore = defineStore('baggage', {
  state: () => ({
    carousels: /** @type {Array<ReturnType<typeof toFront>>} */ ([]),
    loading: false,
    saving: false,
    error: null,
  }),

  getters: {
    all: (s) => s.carousels,
    byId: (s) => (id) => s.carousels.find((c) => String(c.id) === String(id)) || null,
    isAdmin: () => isAdminNow(),
  },

  actions: {
    _setError(e) {
      this.error =
        e?.message ||
        e?.error ||
        e?.errors?.[0] ||
        e?.response?.data?.message ||
        'Request failed'
    },
    _upsertOne(item) {
      const i = this.carousels.findIndex((x) => String(x.id) === String(item.id))
      if (i === -1) this.carousels.push(item)
      else this.carousels[i] = item
    },

    /* =========================
       READ (public)
       ========================= */
    async fetchCarousels(params = undefined) {
      try {
        this.loading = true
        this.error = null
        const data = await BaggageApi.list(params) // array or { data: [] }
        const rows = Array.isArray(data) ? data : (data?.data || [])
        this.carousels = rows.map(toFront)
        return this.carousels
      } catch (e) {
        this._setError(e)
        throw e
      } finally {
        this.loading = false
      }
    },

    async fetchOne(id) {
      try {
        this.error = null
        const data = await BaggageApi.show(encodeURIComponent(id))
        const row = Array.isArray(data) ? data[0] : data
        if (row) {
          const item = toFront(row)
          this._upsertOne(item)
          return item
        }
        return null
      } catch (e) {
        this._setError(e)
        throw e
      }
    },

    /* =========================
       CREATE / UPDATE / DELETE
       (admin only; API also enforces)
       ========================= */
    async createCarousel(payload) {
      assertAdmin()
      try {
        this.saving = true
        this.error = null
        const created = await BaggageApi.create(toBack(payload))
        const item = toFront(created)
        this._upsertOne(item)
        return item
      } catch (e) {
        this._setError(e)
        throw e
      } finally {
        this.saving = false
      }
    },

    async updateCarousel(id, patch) {
      assertAdmin()

      const existing = this.byId(id)
      if (!existing) throw new Error(`Carousel ${id} not found`)

      // Optimistic update (local)
      const prev = { ...existing }
      const mergedLocal = { ...existing, ...patch, id }
      const optimistic = toFront({ ...toBack(mergedLocal) })
      this._upsertOne(optimistic)

      try {
        this.saving = true
        this.error = null
        const updated = await BaggageApi.update(encodeURIComponent(id), toBack(mergedLocal))
        const item = toFront(updated)
        this._upsertOne(item)
        return item
      } catch (e) {
        // Rollback on error
        this._upsertOne(prev)
        this._setError(e)
        throw e
      } finally {
        this.saving = false
      }
    },

    async removeCarousel(id) {
      assertAdmin()

      const prev = this.carousels.slice()
      this.carousels = this.carousels.filter((c) => String(c.id) !== String(id))
      try {
        this.saving = true
        this.error = null
        await BaggageApi.remove(encodeURIComponent(id))
      } catch (e) {
        // rollback on error
        this.carousels = prev
        this._setError(e)
        throw e
      } finally {
        this.saving = false
      }
    },

    /* =========================
       Convenience mutators
       (admin only; call updateCarousel)
       ========================= */
    async setStatus(id, status) {
      assertAdmin()
      const v = String(status || 'IDLE').toUpperCase()
      if (!VALID_STATUSES.includes(v)) throw new Error(`Invalid status: ${status}`)
      return this.updateCarousel(id, { status: v })
    },

    async setLoadPct(id, pct) {
      assertAdmin()
      const v = Math.min(100, Math.max(0, Math.round(Number(pct) || 0)))
      return this.updateCarousel(id, { loadPct: v })
    },

    async assignFlights(id, flights) {
      assertAdmin()
      const arr = Array.isArray(flights) ? flights.slice(0, 6) : []
      return this.updateCarousel(id, { flights: arr })
    },

    async addFlight(id, flightNo) {
      assertAdmin()
      const c = this.byId(id)
      if (!c) throw new Error(`Carousel ${id} not found`)
      if (!c.flights.includes(flightNo)) {
        const arr = c.flights.concat(flightNo).slice(0, 6)
        return this.updateCarousel(id, { flights: arr })
      }
      return c // nothing changed
    },

    async removeFlight(id, flightNo) {
      assertAdmin()
      const c = this.byId(id)
      if (!c) throw new Error(`Carousel ${id} not found`)
      const arr = c.flights.filter((f) => f !== flightNo)
      return this.updateCarousel(id, { flights: arr })
    },

    async resolveJam(id) {
      assertAdmin()
      return this.setStatus(id, 'IDLE')
    },

    /* =========================
       Optional sim helpers
       (admin only; still persist to API)
       ========================= */
    async tickUnload(id, step = 5) {
      assertAdmin()
      const c = this.byId(id)
      if (!c) throw new Error(`Carousel ${id} not found`)
      const next = Math.max(0, c.loadPct - step)
      const nextStatus = next === 0 && c.status === 'UNLOADING' ? 'IDLE' : c.status
      return this.updateCarousel(id, { loadPct: next, status: nextStatus })
    },

    async tickLoad(id, step = 5) {
      assertAdmin()
      const c = this.byId(id)
      if (!c) throw new Error(`Carousel ${id} not found`)
      const next = Math.min(100, c.loadPct + step)
      const nextStatus = next > 0 && c.status === 'IDLE' ? 'LOADING' : c.status
      return this.updateCarousel(id, { loadPct: next, status: nextStatus })
    },
  },
})
