// src/stores/flights.js
import { defineStore } from 'pinia'
import { FlightsApi } from '@/services/api'

/* ------------ mappers ------------ */
function toFront(row = {}) {
  return {
    id: row.id ?? row.flight_no ?? row.flightNo ?? null,
    flightNo: row.flight_no ?? row.flightNo ?? '',
    airline: row.airline ?? '',
    origin: row.origin ?? '',
    destination: row.destination ?? '',
    dir: row.dir ?? '',
    sched: row.sched ?? '',
    gate: row.gate ?? '',
    terminal: String(row.terminal ?? ''),
    status: row.status ?? 'ON TIME',
    createdAt: row.created_at ?? row.createdAt ?? null,
    updatedAt: row.updated_at ?? row.updatedAt ?? null,
  }
}

function toBack(f = {}) {
  return {
    flight_no: f.flightNo,
    airline: f.airline,
    origin: f.origin,
    destination: f.destination,
    dir: f.dir,
    sched: f.sched,
    gate: f.gate,
    terminal: f.terminal,
    status: f.status,
  }
}

export const useFlightsStore = defineStore('flights', {
  state: () => ({
    flights: /** @type {ReturnType<typeof toFront>[]} */ ([]),
    loading: false,
    saving: false,
    error: null,
  }),

  getters: {
    all: (s) => s.flights,
    byNo: (s) => (no) => s.flights.find(f => String(f.flightNo).toUpperCase() === String(no).toUpperCase()) || null,
  },

  actions: {
    _setError(e){
      this.error =
        e?.message ||
        e?.error ||
        e?.errors?.[0] ||
        e?.response?.data?.message ||
        'Request failed'
    },
    _upsertOne(item) {
      const i = this.flights.findIndex(x => String(x.flightNo).toUpperCase() === String(item.flightNo).toUpperCase())
      if (i === -1) this.flights.unshift(item)
      else this.flights[i] = item
    },

    /* --------- READ --------- */
    async fetchFlights(params = undefined){
      try {
        this.loading = true
        this.error = null
        const data = await FlightsApi.list(params)
        const rows = Array.isArray(data) ? data : (data?.data || [])
        this.flights = rows.map(toFront)
        return this.flights
      } catch (e){
        this._setError(e)
        throw e
      } finally {
        this.loading = false
      }
    },

    async fetchOne(flightNo){
      try {
        this.error = null
        const data = await FlightsApi.show(encodeURIComponent(flightNo))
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

    /* --------- CREATE --------- */
    async createFlight(payload){
      try {
        this.saving = true
        this.error = null

        const exists = this.byNo(payload.flightNo)
        if (exists) throw new Error('Flight number already exists')

        const created = await FlightsApi.create(toBack(payload))
        const item = toFront(created)
        this._upsertOne(item)
        return item.flightNo
      } catch (e){
        this._setError(e)
        throw e
      } finally {
        this.saving = false
      }
    },

    /* --------- UPDATE (supports changing flightNo) --------- */
    async updateFlight(originalFlightNo, payload){
      // optimistic pre-check for collision if flightNo changes
      const newNo = String(payload.flightNo || '').toUpperCase()
      const oldNo = String(originalFlightNo || '').toUpperCase()
      if (newNo && newNo !== oldNo) {
        const clash = this.flights.some(f => String(f.flightNo).toUpperCase() === newNo)
        if (clash) throw new Error('Flight number already exists')
      }

      // keep a snapshot for rollback
      const idx = this.flights.findIndex(f => String(f.flightNo).toUpperCase() === oldNo)
      if (idx === -1) throw new Error('Flight not found')
      const prev = { ...this.flights[idx] }

      try {
        this.saving = true
        this.error = null

        // optimistic local merge
        this.flights[idx] = toFront({ ...prev, ...payload })

        const updated = await FlightsApi.update(encodeURIComponent(originalFlightNo), toBack(payload))
        const item = toFront(updated)

        // if flightNo changed, ensure correct placement
        const afterIdx = this.flights.findIndex(f => String(f.flightNo).toUpperCase() === oldNo)
        if (afterIdx !== -1 && item.flightNo !== prev.flightNo) {
          // remove old slot and upsert fresh
          this.flights.splice(afterIdx, 1)
        }
        this._upsertOne(item)

        return item.flightNo
      } catch (e){
        // rollback
        if (idx !== -1) this.flights[idx] = prev
        this._setError(e)
        throw e
      } finally {
        this.saving = false
      }
    },

    /* --------- DELETE --------- */
    async deleteFlight(flightNo){
      const prev = this.flights.slice()
      this.flights = this.flights.filter(f => String(f.flightNo).toUpperCase() !== String(flightNo).toUpperCase())
      try {
        this.saving = true
        this.error = null
        await FlightsApi.remove(encodeURIComponent(flightNo))
      } catch (e){
        // rollback on failure
        this.flights = prev
        this._setError(e)
        throw e
      } finally {
        this.saving = false
      }
    },
  }
})
