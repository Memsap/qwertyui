// src/stores/maintenance.js
import { defineStore } from 'pinia'
import { MaintenanceApi } from '@/services/api'

/* ---------------- mappers ---------------- */
function toFront(row = {}) {
  const reported =
    row.time ??
    row.reported_at ??
    row.reportedAt ??
    row.created_at ??
    row.createdAt ??
    Date.now()

  return {
    id: String(row.id ?? row.uuid ?? row._id ?? ''),
    asset: row.asset ?? '',
    issue: row.issue ?? '',
    severity: String(row.severity ?? 'LOW').toUpperCase(), // LOW | MEDIUM | HIGH
    time: typeof reported === 'number' ? reported : Date.parse(reported) || Date.now(),
    createdAt: row.created_at ?? row.createdAt ?? null,
    updatedAt: row.updated_at ?? row.updatedAt ?? null,
  }
}

function toBack(item = {}) {
  // Send both `time` and `reported_at` for widest compatibility
  const iso = item.time ? new Date(item.time).toISOString() : undefined
  return {
    asset: item.asset,
    issue: item.issue,
    severity: String(item.severity ?? 'LOW').toUpperCase(),
    time: item.time ?? undefined,
    reported_at: iso,
  }
}

export const useMaintenanceStore = defineStore('maintenance', {
  state: () => ({
    items: /** @type {ReturnType<typeof toFront>[]} */ ([]),
    loading: false,
    saving: false,
    error: null,
  }),

  getters: {
    all: (s) => s.items,
    byId: (s) => (id) => s.items.find(i => String(i.id) === String(id)) || null,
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
      const i = this.items.findIndex(x => String(x.id) === String(item.id))
      if (i === -1) this.items.unshift(item)
      else this.items[i] = item
    },

    /* ---------- READ ---------- */
    async fetchItems(params = undefined) {
      try {
        this.loading = true
        this.error = null
        const data = await MaintenanceApi.list(params)
        const rows = Array.isArray(data) ? data : (data?.data || [])
        this.items = rows.map(toFront)
        return this.items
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
        const data = await MaintenanceApi.show(encodeURIComponent(id))
        const row = Array.isArray(data) ? data[0] : data
        if (!row) return null
        const item = toFront(row)
        this._upsertOne(item)
        return item
      } catch (e) {
        this._setError(e)
        throw e
      }
    },

    /* ---------- CREATE ---------- */
    async createItem(payload) {
      try {
        this.saving = true
        this.error = null
        if (!payload?.asset || !payload?.issue)
          throw new Error('Asset and issue are required')
        const body = toBack(payload)
        const created = await MaintenanceApi.create(body)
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

    /* ---------- UPDATE ---------- */
    async updateItem(id, patch) {
      // optimistic update
      const idx = this.items.findIndex(x => String(x.id) === String(id))
      if (idx === -1) throw new Error('Item not found')
      const prev = { ...this.items[idx] }
      const merged = { ...prev, ...patch }
      this.items[idx] = merged

      try {
        this.saving = true
        this.error = null
        const updated = await MaintenanceApi.update(encodeURIComponent(id), toBack(merged))
        const item = toFront(updated)
        this.items[idx] = item
        return item.id
      } catch (e) {
        this.items[idx] = prev // rollback
        this._setError(e)
        throw e
      } finally {
        this.saving = false
      }
    },

    /* ---------- DELETE ---------- */
    async removeItem(id) {
      const prev = this.items.slice()
      this.items = this.items.filter(i => String(i.id) !== String(id))
      try {
        this.saving = true
        this.error = null
        await MaintenanceApi.remove(encodeURIComponent(id))
      } catch (e) {
        this.items = prev // rollback
        this._setError(e)
        throw e
      } finally {
        this.saving = false
      }
    },

    /* ---------- Helpers ---------- */
    async setSeverity(id, severity) {
      return this.updateItem(id, { severity: String(severity ?? 'LOW').toUpperCase() })
    },

    async addDemo() {
      const samples = [
        { asset: 'Gate A12 jetway', issue: 'Hydraulic leak observed', severity: 'HIGH' },
        { asset: 'T1 HVAC',        issue: 'Filter replacement due',  severity: 'LOW' },
        { asset: 'Stand 6 GPU',    issue: 'Voltage fluctuation',     severity: 'MEDIUM' },
      ]
      const pick = samples[Math.floor(Math.random() * samples.length)]
      return this.createItem({ ...pick, time: Date.now() })
    },
  }
})
