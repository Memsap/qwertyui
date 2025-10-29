// src/stores/admin.js
import { defineStore, storeToRefs } from 'pinia'
import { computed } from 'vue'

import { useFlightsStore } from './flights'
import { useBaggageStore } from './baggage'
import { useGatesStore } from './gates'
import { useMaintenanceStore } from './maintenance'
import { useBookingsStore } from './bookings' // may be absent; handled below

function pickRef(obj, keys, fallback = []) {
  for (const k of keys) {
    if (obj?.[k]?.value !== undefined) return obj[k]
  }
  return { value: fallback }
}
function pickRefScalar(obj, keys, fallback = null) {
  for (const k of keys) {
    if (obj?.[k]?.value !== undefined) return obj[k]
  }
  return { value: fallback }
}
const norm = (v) => String(v ?? '').trim().toUpperCase()

export const useAdminStore = defineStore('admin', () => {
  // Child stores (assumed to exist except bookings)
  const flightsStore = useFlightsStore()
  const baggageStore = useBaggageStore()
  const gatesStore   = useGatesStore()
  const maintStore   = useMaintenanceStore()
  const bookingsStore = (typeof useBookingsStore === 'function') ? useBookingsStore() : null

  // Reactive refs from child stores (tolerant to different shapes)
  const fr = storeToRefs(flightsStore)
  const br = storeToRefs(baggageStore)
  const gr = storeToRefs(gatesStore)
  const mr = storeToRefs(maintStore)
  const kr = bookingsStore ? storeToRefs(bookingsStore) : null

  const flights        = pickRef(fr, ['all', 'items', 'flights'], [])
  const flightsLoading = pickRefScalar(fr, ['loading', 'isLoading'], false)
  const flightsError   = pickRefScalar(fr, ['error', 'err'], null)

  const carousels        = pickRef(br, ['all', 'items', 'carousels'], [])
  const baggageLoading   = pickRefScalar(br, ['loading', 'isLoading'], false)
  const baggageError     = pickRefScalar(br, ['error', 'err'], null)

  const gates            = pickRef(gr, ['all', 'items', 'gates'], [])
  const gatesLoading     = pickRefScalar(gr, ['loading', 'isLoading'], false)
  const gatesError       = pickRefScalar(gr, ['error', 'err'], null)

  const maint            = pickRef(mr, ['items', 'all', 'records'], [])
  const maintLoading     = pickRefScalar(mr, ['loading', 'isLoading'], false)
  const maintError       = pickRefScalar(mr, ['error', 'err'], null)

  let bookings, bookingsLoading, bookingsError
  if (kr) {
    bookings        = pickRef(kr, ['all', 'bookings', 'items'], [])
    bookingsLoading = pickRefScalar(kr, ['loading', 'isLoading'], false)
    bookingsError   = pickRefScalar(kr, ['error', 'err'], null)
  } else {
    bookings        = { value: [] }
    bookingsLoading = { value: false }
    bookingsError   = { value: null }
  }

  // ---------- KPIs ----------
  const depCount       = computed(() => flights.value.filter(f => norm(f.dir) === 'DEP').length)
  const arrCount       = computed(() => flights.value.filter(f => norm(f.dir) === 'ARR').length)
  const onTimeCount    = computed(() => flights.value.filter(f => norm(f.status) === 'ON TIME' || norm(f.status) === 'ONTIME').length)
  const delayedCount   = computed(() => flights.value.filter(f => norm(f.status) === 'DELAYED').length)
  const cancelledCount = computed(() => flights.value.filter(f => norm(f.status) === 'CANCELLED' || norm(f.status) === 'CANCELED').length)

  const jams          = computed(() => carousels.value.filter(c => norm(c.status) === 'JAM').length)
  const gatesBoarding = computed(() => gates.value.filter(g => norm(g.status) === 'BOARDING').length)
  const gatesDelayed  = computed(() => gates.value.filter(g => norm(g.status) === 'DELAYED').length) // keep if your API can emit DELAYED

  const maintHigh   = computed(() => maint.value.filter(m => norm(m.severity) === 'HIGH').length)
  const maintMed    = computed(() => maint.value.filter(m => norm(m.severity) === 'MEDIUM').length)
  const maintSorted = computed(() => {
    const copy = Array.isArray(maint.value) ? [...maint.value] : []
    return copy.sort((a, b) => (Number(b.time) || 0) - (Number(a.time) || 0))
  })

  // Combined loading & errors
  const loadingAny = computed(() =>
    !!(flightsLoading.value || baggageLoading.value || gatesLoading.value || maintLoading.value || bookingsLoading.value)
  )

  const errors = computed(() => {
    const out = []
    const toMsg = (e) => (typeof e === 'string' ? e : (e?.message || JSON.stringify(e)))
    if (flightsError.value)  out.push({ area: 'flights',     message: toMsg(flightsError.value) })
    if (baggageError.value)  out.push({ area: 'baggage',     message: toMsg(baggageError.value) })
    if (gatesError.value)    out.push({ area: 'gates',       message: toMsg(gatesError.value) })
    if (maintError.value)    out.push({ area: 'maintenance', message: toMsg(maintError.value) })
    if (bookingsError.value) out.push({ area: 'bookings',    message: toMsg(bookingsError.value) })
    return out
  })

  // Pull everything (each child store hits the API)
  async function refreshAll () {
    const tasks = [
      flightsStore.fetchFlights?.(),
      baggageStore.fetchCarousels?.(),
      gatesStore.fetchGates?.(),
      maintStore.fetchItems?.(),
      bookingsStore?.fetch?.(),
    ].filter(Boolean)

    if (!tasks.length) return
    await Promise.allSettled(tasks)
  }

  return {
    // collections
    flights, carousels, gates, maint, bookings,
    // KPIs
    depCount, arrCount, onTimeCount, delayedCount, cancelledCount,
    jams, gatesBoarding, gatesDelayed,
    maintHigh, maintMed, maintSorted,
    // status
    loadingAny, errors,
    // actions
    refreshAll,
  }
})
