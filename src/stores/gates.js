// src/stores/gates.js
import { defineStore } from 'pinia'
import { GatesApi } from '@/services/api'

/* ---------------- utils ---------------- */
function isAdminNow() {
  try {
    const u = JSON.parse(localStorage.getItem('user') || 'null')
    return String(u?.role || '').toLowerCase() === 'admin'
  } catch { return false }
}
function assertAdmin() {
  if (!isAdminNow()) {
    const err = new Error('Forbidden: admin privileges required')
    err.status = 403
    throw err
  }
}
function clean(obj) {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined))
}

/* ---------------- mappers ---------------- */
// API -> UI
function toFront(row = {}) {
  return {
    id: row.id ?? row.gate_id ?? row.gateId ?? '',
    code: row.code ?? row.id ?? '',                 // visible code/label
    terminal: String(row.terminal ?? ''),
    status: row.status ?? 'IDLE',
    current: row.current ?? null,                   // JSON from API
    next: row.next ?? null,                         // JSON from API
    lastUpdated: row.updated_at ?? row.last_updated ?? row.lastUpdated ?? null,
    createdAt: row.created_at ?? row.createdAt ?? null,
    updatedAt: row.updated_at ?? row.updatedAt ?? null,
  }
}
// UI -> API  (IMPORTANT: do NOT include id in body)
function toBack(g = {}) {
  return clean({
    code: g.code,
    terminal: g.terminal,
    status: g.status,
    current: g.current ?? null,
    next: g.next ?? null,
  })
}

export const useGatesStore = defineStore('gates', {
  state: () => ({
    gates: /** @type {ReturnType<typeof toFront>[]} */ ([]),
    loading: false,
    saving: false,
    error: null,
  }),

  getters: {
    all: (s) => s.gates,
    byId: (s) => (id) =>
      s.gates.find(g => String(g.id).toUpperCase() === String(id).toUpperCase()) || null,
    byCode: (s) => (code) =>
      s.gates.find(g => String(g.code).toUpperCase() === String(code).toUpperCase()) || null,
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
      const idx = this.gates.findIndex(
        g => String(g.id).toUpperCase() === String(item.id).toUpperCase()
      )
      if (idx === -1) this.gates.unshift(item)
      else this.gates[idx] = item
    },

    /* ------------ READ ------------ */
    async fetchGates(params = undefined) {
      try {
        this.loading = true
        this.error = null
        const data = await GatesApi.list(params)
        const rows = Array.isArray(data) ? data : (data?.data || [])
        this.gates = rows.map(toFront)
        return this.gates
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
        const data = await GatesApi.show(encodeURIComponent(id))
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

    /* ------------ CREATE (admin only) ------------ */
    async createGate(payload) {
      assertAdmin()
      try {
        this.saving = true
        this.error = null

        // prevent duplicate id/code locally
        if (payload.id && this.byId(payload.id)) throw new Error('Gate ID already exists')
        if (payload.code && this.byCode(payload.code)) throw new Error('Gate code already exists')

        const created = await GatesApi.create(toBack(payload))
        const item = toFront(created)
        this._upsertOne(item)
        return item.id
      } catch (e) {
        this._setError(e)
        throw e
      } finally {
        this.saving = false
      }
    },

    /* ------------ UPDATE (admin only) ------------ */
    async updateGate(id, patch) {
      assertAdmin()

      // optimistic update with rollback
      const idx = this.gates.findIndex(
        g => String(g.id).toUpperCase() === String(id).toUpperCase()
      )
      if (idx === -1) throw new Error('Gate not found')

      // Check for code conflicts if changing code
      if (patch?.code) {
        const conflict = this.gates.find(
          g => String(g.code).toUpperCase() === String(patch.code).toUpperCase() &&
               String(g.id).toUpperCase() !== String(id).toUpperCase()
        )
        if (conflict) throw new Error('Another gate already uses this code')
      }

      const prev = { ...this.gates[idx] }
      const merged = { ...prev, ...patch }
      this.gates[idx] = merged

      try {
        this.saving = true
        this.error = null
        const updated = await GatesApi.update(encodeURIComponent(id), toBack(merged))
        const item = toFront(updated)
        this.gates[idx] = item
        return item.id
      } catch (e) {
        // rollback
        this.gates[idx] = prev
        this._setError(e)
        throw e
      } finally {
        this.saving = false
      }
    },

    /* ------------ DELETE (admin only) ------------ */
    async deleteGate(id) {
      assertAdmin()
      const prev = this.gates.slice()
      this.gates = this.gates.filter(
        g => String(g.id).toUpperCase() !== String(id).toUpperCase()
      )
      try {
        this.saving = true
        this.error = null
        await GatesApi.remove(encodeURIComponent(id))
      } catch (e) {
        this.gates = prev // rollback
        this._setError(e)
        throw e
      } finally {
        this.saving = false
      }
    },

    /* ------------ Convenience updaters (admin only; call API under the hood) ------------ */
    async setStatus(id, status) {
      assertAdmin()
      const g = this.byId(id); if (!g) throw new Error('Gate not found')
      const next = String(status || 'IDLE').toUpperCase()
      return this.updateGate(id, { status: next })
    },

    async setTerminal(id, terminal) {
      assertAdmin()
      const g = this.byId(id); if (!g) throw new Error('Gate not found')
      return this.updateGate(id, { terminal: String(terminal ?? '') })
    },

    async setCurrent(id, details) {
      assertAdmin()
      const g = this.byId(id); if (!g) throw new Error('Gate not found')
      return this.updateGate(id, { current: { ...(details || {}) } })
    },

    async setNext(id, details) {
      assertAdmin()
      const g = this.byId(id); if (!g) throw new Error('Gate not found')
      return this.updateGate(id, { next: { ...(details || {}) } })
    },

    async clearGate(id) {
      assertAdmin()
      const g = this.byId(id); if (!g) throw new Error('Gate not found')
      return this.updateGate(id, { status: 'IDLE', current: null })
    },

    async rotateFlights(id) {
      assertAdmin()
      const g = this.byId(id); if (!g) throw new Error('Gate not found')
      const nextCurrent = g.next || null
      const nextStatus = nextCurrent ? 'BOARDING' : 'IDLE'
      return this.updateGate(id, { current: nextCurrent, next: null, status: nextStatus })
    },
  }
})
