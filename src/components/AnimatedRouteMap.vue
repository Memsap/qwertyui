<script setup>
import { onMounted, onBeforeUnmount, ref, watch, computed } from 'vue'
import L from 'leaflet'

// Minimal airport dictionary (extend as needed)
const AIRPORTS = {
  NBO: { name: 'Nairobi Jomo Kenyatta', lat: -1.3192, lng: 36.9278 },
  MBA: { name: 'Mombasa Moi', lat: -4.0348, lng: 39.5942 },
  JUB: { name: 'Juba', lat: 4.872, lng: 31.6011 },
  ADD: { name: 'Addis Ababa', lat: 8.9779, lng: 38.7993 },
  DXB: { name: 'Dubai', lat: 25.2532, lng: 55.3657 },
  DOH: { name: 'Doha', lat: 25.2736, lng: 51.6081 },
  LHR: { name: 'London Heathrow', lat: 51.47, lng: -0.4543 },
  CDG: { name: 'Paris CDG', lat: 49.0097, lng: 2.5479 },
  AMS: { name: 'Amsterdam', lat: 52.3105, lng: 4.7683 },
  JFK: { name: 'New York JFK', lat: 40.6413, lng: -73.7781 },
  CPT: { name: 'Cape Town', lat: -33.968, lng: 18.5965 }
}

const props = defineProps({
  // Accept either {lat,lng,code?} or an IATA code string found in AIRPORTS
  origin: { type: [Object, String], required: true },
  destination: { type: [Object, String], required: true },
  waypoints: { type: Array, default: () => [] }, // extra {lat,lng} points
  durationMs: { type: Number, default: 14000 },
  autoStart: { type: Boolean, default: true },
  title: { type: String, default: 'Animated Route Map' }
})

const mapEl = ref(null)
let map, routeLine, progressMarker, animId = null
let pathPoints = []
let cumulative = []

const isAnimating = ref(false)
const progress = ref(0) // 0..1
const prettyProg = computed(() => Math.round(progress.value * 100))

function parsePoint(p) {
  if (typeof p === 'string') {
    const hit = AIRPORTS[p.toUpperCase()]
    if (!hit) throw new Error(`Unknown airport code: ${p}`)
    return { lat: hit.lat, lng: hit.lng, code: p.toUpperCase(), name: hit.name }
  }
  return p
}

function buildPath() {
  const o = parsePoint(props.origin)
  const d = parsePoint(props.destination)
  const pts = [o, ...props.waypoints, d].map(p => L.latLng(p.lat, p.lng))
  // densify path for smooth animation
  const dense = []
  const stepsPerLeg = 180
  for (let i=0; i<pts.length-1; i++) {
    const a = pts[i], b = pts[i+1]
    for (let t=0; t<stepsPerLeg; t++) {
      const f = t/stepsPerLeg
      dense.push(L.latLng(
        a.lat + (b.lat - a.lat)*f,
        a.lng + (b.lng - a.lng)*f
      ))
    }
  }
  dense.push(pts.at(-1))
  pathPoints = dense

  cumulative = [0]
  for (let i=1; i<pathPoints.length; i++) {
    const dist = map.distance(pathPoints[i-1], pathPoints[i])
    cumulative.push(cumulative[i-1] + dist)
  }
}

function km(m) { return m/1000 }

function resetLayers() {
  if (routeLine) routeLine.remove()
  if (progressMarker) progressMarker.remove()

  routeLine = L.polyline(pathPoints, {
    weight: 4,
    opacity: 0.9,
    dashArray: '8,8',
    color: '#2dd4bf'
  }).addTo(map)

  // simple plane icon (emoji)
  const plane = L.divIcon({
    className: 'plane-icon',
    html: '✈️',
    iconSize: [24,24],
    iconAnchor: [12,12]
  })
  progressMarker = L.marker(pathPoints[0], { icon: plane }).addTo(map)

  map.fitBounds(routeLine.getBounds(), { padding: [28,28] })
}

function setMarkerAtFraction(f) {
  f = Math.max(0, Math.min(1, f))
  const target = cumulative.at(-1) * f
  // binary search for segment
  let lo = 0, hi = cumulative.length-1
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    if (cumulative[mid] < target) lo = mid
    else hi = mid
  }
  const segLen = cumulative[hi] - cumulative[lo] || 1
  const segF = (target - cumulative[lo]) / segLen
  const A = pathPoints[lo], B = pathPoints[hi]
  const lat = A.lat + (B.lat - A.lat) * segF
  const lng = A.lng + (B.lng - A.lng) * segF
  progressMarker.setLatLng([lat, lng])

  // rotate plane roughly toward motion
  const dx = (B.lng - A.lng), dy = (B.lat - A.lat)
  const angle = Math.atan2(dy, dx) * 180 / Math.PI
  const el = progressMarker.getElement()
  if (el) el.style.transform = `rotate(${angle}deg)`
}

function animate(startTs, fromF=0) {
  isAnimating.value = true
  const run = (ts) => {
    const elapsed = ts - startTs
    const f = fromF + Math.min(1, elapsed / props.durationMs)
    progress.value = Math.min(1, f)
    setMarkerAtFraction(progress.value)

    if (progress.value < 1) {
      animId = requestAnimationFrame(run)
    } else {
      isAnimating.value = false
    }
  }
  animId = requestAnimationFrame(run)
}

function start() {
  if (isAnimating.value) return
  if (progress.value >= 1) progress.value = 0
  animate(performance.now(), progress.value)
}
function pause() {
  if (!isAnimating.value) return
  cancelAnimationFrame(animId)
  isAnimating.value = false
}
function reset() {
  pause()
  progress.value = 0
  setMarkerAtFraction(0)
}

function refreshRoute() {
  pause()
  buildPath()
  resetLayers()
  progress.value = 0
  if (props.autoStart) start()
}

onMounted(() => {
  map = L.map(mapEl.value, {
    center: [0, 20],
    zoom: 3,
    worldCopyJump: true
  })
  L.tileLayer(
    'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    { attribution: '&copy; OpenStreetMap contributors' }
  ).addTo(map)

  refreshRoute()
})

onBeforeUnmount(() => {
  pause()
  if (map) map.remove()
})

watch(() => [props.origin, props.destination, props.waypoints], refreshRoute, { deep: true })
</script>

<template>
  <div class="route-wrap">
    <div class="toolbar">
      <h3>{{ title }}</h3>
      <div class="spacer"></div>
      <div class="stats" v-if="cumulative && cumulative.length">
        <span>{{ (km(cumulative.at(-1))).toFixed(0) }} km</span>
        <span>•</span>
        <span>{{ Math.round(progress * 100) }}%</span>
      </div>
      <div class="controls">
        <button @click="start" :disabled="isAnimating">Play</button>
        <button @click="pause" :disabled="!isAnimating">Pause</button>
        <button @click="reset">Reset</button>
      </div>
    </div>
    <div ref="mapEl" class="map"></div>
  </div>
</template>

<style scoped>
.route-wrap {
  background: #0a0f14;
  color: #e7f1f7;
  border-radius: 16px;
  overflow: hidden;
  box-shadow: 0 10px 30px rgba(0,0,0,.35);
}
.toolbar {
  display:flex; align-items:center; gap:12px;
  padding: 12px 14px; border-bottom: 1px solid rgba(255,255,255,.08);
  background: linear-gradient(180deg, rgba(255,255,255,.04), rgba(255,255,255,0));
}
.toolbar h3 { margin:0; font-weight:800; }
.toolbar .spacer { flex:1 1 auto; }
.toolbar .stats { display:flex; gap:8px; align-items:center; opacity:.8; }
.controls { display:flex; gap:8px; }
.controls button {
  background:#121a22; color:#e7f1f7; border:1px solid rgba(255,255,255,.12);
  border-radius:10px; padding:6px 10px; cursor:pointer;
}
.controls button:disabled { opacity:.5; cursor:not-allowed; }
.map { width:100%; height: 420px; }
.plane-icon { font-size: 22px; filter: drop-shadow(0 2px 3px rgba(0,0,0,.45)); }
</style>
