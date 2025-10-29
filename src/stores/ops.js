// src/stores/ops.js
import { defineStore } from 'pinia'

const LS_KEY = 'qfk_ops_store_v1'

function load() {
  try { return JSON.parse(localStorage.getItem(LS_KEY) || '{}') } catch { return {} }
}
function save(state) {
  localStorage.setItem(LS_KEY, JSON.stringify(state))
}

export const useOpsStore = defineStore('ops', {
  state: () => ({
    // KPIs
    flightsToday: 148,
    paxToday: 23840,
    onTimePct: 87,  // %
    avgDelay: 11,   // minutes

    // Health
    apiLatency: 186,
    queueDepth: 64,

    // Pax per hour sparkline (12 samples)
    paxByHour: [420, 680, 820, 760, 540, 610, 920, 1180, 1340, 1280, 1220, 1100],

    // Security lanes
    security: [
      { id: 's1', name: 'T1 — North',  wait: 7  },
      { id: 's2', name: 'T1 — South',  wait: 11 },
      { id: 's3', name: 'T2 — Central', wait: 19 },
    ],

    // Staff shifts
    staff: [
      { role: 'Duty Manager',         state: 'ON'    },
      { role: 'Apron Control',        state: 'ON'    },
      { role: 'Customer Desk',        state: 'BREAK' },
      { role: 'Ramp Lead',            state: 'ON'    },
      { role: 'Catering Coordinator', state: 'OFF'   },
    ],

    // Fuel
    fuel: { jetA1: 72, avgas: 44 },

    // Advisories
    advisories: [
      { id: 1, type: 'INFO',   text: 'Peak arrival wave expected 18:00–20:00.' },
      { id: 2, type: 'WARN',   text: 'High crosswinds forecast after 16:00.' },
      { id: 3, type: 'NOTICE', text: 'New stand allocation policy effective today.' },
      { id: 4, type: 'INFO',   text: 'Curbside pick-up trial in T1 continues.' },
    ],

    // Duty notes (admin-controlled)
    notes: '',
  }),

  getters: {
    paxPeak: (s) => Math.max(...s.paxByHour),
    paxPeakHour: (s) => s.paxByHour.indexOf(Math.max(...s.paxByHour)),
  },

  actions: {
    hydrate() {
      const data = load()
      if (!data || typeof data !== 'object') return
      Object.assign(this, data)
    },
    persist() { save({
      flightsToday: this.flightsToday,
      paxToday: this.paxToday,
      onTimePct: this.onTimePct,
      avgDelay: this.avgDelay,
      apiLatency: this.apiLatency,
      queueDepth: this.queueDepth,
      paxByHour: this.paxByHour,
      security: this.security,
      staff: this.staff,
      fuel: this.fuel,
      advisories: this.advisories,
      notes: this.notes,
    })},

    // KPI setters
    setKpis({ flightsToday, paxToday, onTimePct, avgDelay }) {
      if (flightsToday != null) this.flightsToday = Number(flightsToday)
      if (paxToday != null)     this.paxToday     = Number(paxToday)
      if (onTimePct != null)    this.onTimePct    = Math.max(0, Math.min(100, Number(onTimePct)))
      if (avgDelay != null)     this.avgDelay     = Math.max(0, Number(avgDelay))
      this.persist()
    },

    // Health
    setApiLatency(v) { this.apiLatency = Math.max(0, Number(v)); this.persist() },
    setQueueDepth(v) { this.queueDepth = Math.max(0, Number(v)); this.persist() },
    simulateHealth() {
      this.apiLatency = 150 + Math.round(Math.random() * 180)
      this.queueDepth = 50 + Math.round(Math.random() * 120)
      this.persist()
    },

    // Pax series
    setPaxSeries(arr) {
      if (Array.isArray(arr) && arr.length) {
        this.paxByHour = arr.map(n => Math.max(0, Number(n) || 0))
        this.persist()
      }
    },

    // Security waits
    randomizeWaits() {
      this.security = this.security.map(l => ({ ...l, wait: 5 + Math.round(Math.random() * 20) }))
      this.persist()
    },
    setSecurityWait(id, wait) {
      const lane = this.security.find(l => l.id === id)
      if (lane) { lane.wait = Math.max(0, Number(wait) || 0); this.persist() }
    },

    // Staff
    setStaffState(role, state) {
      const p = this.staff.find(x => x.role === role)
      if (p) { p.state = String(state).toUpperCase(); this.persist() }
    },

    // Fuel
    setFuel({ jetA1, avgas }) {
      if (jetA1 != null) this.fuel.jetA1 = Math.max(0, Math.min(100, Number(jetA1)))
      if (avgas != null) this.fuel.avgas = Math.max(0, Math.min(100, Number(avgas)))
      this.persist()
    },

    // Advisories
    addAdvisory({ type = 'INFO', text = '' }) {
      const id = Date.now()
      this.advisories.unshift({ id, type: String(type).toUpperCase(), text })
      this.persist()
      return id
    },
    removeAdvisory(id) {
      this.advisories = this.advisories.filter(a => a.id !== id)
      this.persist()
    },
    shuffleAdvisories() {
      this.advisories.sort(() => Math.random() - 0.5)
      this.persist()
    },

    // Notes
    setNotes(v) { this.notes = v ?? ''; this.persist() },
  },
})
