// src/stores/bookings.js
import { defineStore } from 'pinia'
import { BookingsApi } from '@/services/api'

/* ---------- helpers ---------- */
function safeJson(value, fallback) {
  if (value == null) return fallback
  if (Array.isArray(value) || (typeof value === 'object' && !('toJSON' in value))) return value
  try { return JSON.parse(value) } catch { return fallback }
}
function safeNum(v, fallback = 0) {
  const n = typeof v === 'string' ? Number(v) : v
  return Number.isFinite(n) ? n : fallback
}
function safeStr(v, fallback = '') {
  return v == null ? fallback : String(v)
}

/* ---------- shape mappers ---------- */
// API -> UI
function toFront(row = {}) {
  return {
    // identifiers
    id: row.id ?? row.pnr ?? null,
    pnr: safeStr(row.pnr, null),

    // ownership
    userId: row.user_id ?? row.userId ?? null,

    // flight basics
    flightNo: row.flight_no ?? row.flightNo ?? null,
    airline: row.airline ?? null,
    origin: row.origin ?? null,
    destination: row.destination ?? null,
    dir: row.dir ?? row.direction ?? null,          // e.g. ARR/DEP
    sched: row.sched ?? row.scheduled_time ?? null, // "HH:MM"

    // pax / seats / bags
    pax: safeNum(row.pax, 1),
    bags: safeNum(row.bags, 0),
    seats: safeJson(row.seats, []),
    passengers: safeJson(row.passengers, []),

    // contact + money + status
    contact: safeJson(row.contact, {}),
    amount: safeNum(row.amount, 0),
    status: row.status ?? 'CONFIRMED',

    // timestamps
    createdAt: row.created_at ?? row.createdAt ?? null,
    updatedAt: row.updated_at ?? row.updatedAt ?? null,
  }
}

// UI -> API
function toBack(b = {}) {
  return {
    pnr: b.pnr ?? undefined,
    user_id: b.userId ?? undefined,

    flight_no: b.flightNo ?? undefined,
    airline: b.airline ?? undefined,
    origin: b.origin ?? undefined,
    destination: b.destination ?? undefined,
    dir: b.dir ?? undefined,
    sched: b.sched ?? undefined,

    pax: safeNum(b.pax, 1),
    bags: safeNum(b.bags, 0),
    seats: Array.isArray(b.seats) ? b.seats : [],
    passengers: Array.isArray(b.passengers) ? b.passengers : [],

    contact: b.contact ?? {},
    amount: safeNum(b.amount, 0),
    status: b.status ?? 'CONFIRMED',
  }
}

export const useBookingsStore = defineStore('bookings', {
  state: () => ({
    bookings: /** @type {ReturnType<typeof toFront>[]} */ ([]),
    loading: false,
    saving: false,
    error: null,
  }),

  getters: {
    all: (s) => s.bookings,
    byId: (s) => (idOrPnr) =>
      s.bookings.find(
        (b) => String(b.id) === String(idOrPnr) || String(b.pnr) === String(idOrPnr)
      ) || null,
    byFlightNo: (s) => (flightNo) =>
      s.bookings.filter((b) => String(b.flightNo) === String(flightNo)),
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
      const key = (x) => x.id ?? x.pnr
      const i = this.bookings.findIndex((x) => key(x) === key(item))
      if (i === -1) this.bookings.unshift(item)
      else this.bookings[i] = item
    },

    /* =========================
       READ
       For admins: backend returns ALL.
       For regular users: backend returns OWN.
       ========================= */
    async fetch(params = undefined) {
      try {
        this.loading = true
        this.error = null
        const data = await BookingsApi.list(params)
        const rows = Array.isArray(data) ? data : (data?.data || [])
        this.bookings = rows.map(toFront)
        // (optional) newest first if createdAt provided
        this.bookings.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))
        return this.bookings
      } catch (e) {
        this._setError(e)
        throw e
      } finally {
        this.loading = false
      }
    },

    async fetchOne(idOrPnr) {
      try {
        this.error = null
        const data = await BookingsApi.show(encodeURIComponent(idOrPnr))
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
       ========================= */
    async createBooking(payload) {
      try {
        this.saving = true
        this.error = null
        const created = await BookingsApi.create(toBack(payload))
        const item = toFront(created)
        this._upsertOne(item)
        // Return both id and pnr so callers can decide what to use for routing
        return item.pnr || item.id
      } catch (e) {
        this._setError(e)
        throw e
      } finally {
        this.saving = false
      }
    },

    async updateBooking(idOrPnr, patch) {
      const current = this.byId(idOrPnr)
      if (!current) throw new Error('Booking not found')

      // optimistic update
      const prev = { ...current }
      const localNext = toFront({ ...current, ...patch })
      this._upsertOne(localNext)

      try {
        this.saving = true
        this.error = null
        const updated = await BookingsApi.update(
          encodeURIComponent(idOrPnr),
          toBack(localNext)
        )
        const item = toFront(updated)
        this._upsertOne(item)
        return item
      } catch (e) {
        // rollback
        this._upsertOne(prev)
        this._setError(e)
        throw e
      } finally {
        this.saving = false
      }
    },

    async removeBooking(idOrPnr) {
      const prev = this.bookings.slice()
      this.bookings = this.bookings.filter(
        (b) => String(b.id) !== String(idOrPnr) && String(b.pnr) !== String(idOrPnr)
      )
      try {
        this.saving = true
        this.error = null
        await BookingsApi.remove(encodeURIComponent(idOrPnr))
      } catch (e) {
        this.bookings = prev // rollback
        this._setError(e)
        throw e
      } finally {
        this.saving = false
      }
    },
  },
})
