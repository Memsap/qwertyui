<!-- src/components/BaggageCarousel.vue -->
<template>
  <article class="bag-card">
    <header class="bag-head">
      <h3 class="title">Carousel {{ id }}</h3>
      <span class="badge" :class="statusClass">{{ statusText }}</span>
    </header>

    <!-- Progress -->
    <div class="progress">
      <div class="bar" :style="{ width: pct + '%' }"></div>
    </div>
    <p class="muted small">Load: <strong>{{ pct }}%</strong></p>

    <!-- Flights -->
    <section class="flights">
      <h4>Flights</h4>
      <div class="chips">
        <span v-for="f in flightsList" :key="f" class="chip">{{ f }}</span>
        <span v-if="!flightsList.length" class="chip chip-ghost">—</span>
      </div>
    </section>

    <footer class="foot" v-if="lastUpdated">
      <span class="muted small">Updated {{ timeAgo(lastUpdated) }}</span>
    </footer>
  </article>
</template>

<script setup>
import { computed } from 'vue'
import { useBaggageStore } from '@/stores/baggage'

const props = defineProps({
  // kebab-case props in template map to these automatically
  carouselId: { type: String, required: true },

  // Optional — if not provided, we read from the store
  status: { type: String, default: undefined },
  flights: { type: Array,  default: undefined },
  loadPct: { type: Number, default: undefined },
})

const store = useBaggageStore()
const item = computed(() => store.byId(props.carouselId) || {})

const id          = computed(() => props.carouselId)
const statusText  = computed(() => props.status ?? item.value.status ?? 'IDLE')
const flightsList = computed(() => props.flights ?? item.value.flights ?? [])
const pct         = computed(() => {
  const n = props.loadPct ?? item.value.loadPct ?? 0
  return Math.min(100, Math.max(0, Math.round(Number(n) || 0)))
})
const lastUpdated = computed(() => item.value.lastUpdated || null)

const statusClass = computed(() => {
  const s = String(statusText.value || '').toUpperCase()
  return {
    'badge-idle':        s === 'IDLE',
    'badge-loading':     s === 'LOADING',
    'badge-unloading':   s === 'UNLOADING',
    'badge-jam':         s === 'JAM',
    'badge-maintenance': s === 'MAINTENANCE',
  }
})

function timeAgo(iso){
  const d = new Date(iso)
  const diff = (Date.now() - d.getTime())/1000
  if (diff < 60) return 'just now'
  if (diff < 3600) return `${Math.floor(diff/60)}m ago`
  if (diff < 86400) return `${Math.floor(diff/3600)}h ago`
  return d.toLocaleString()
}
</script>

<style scoped>
.bag-card{
  background:#fff;border:1px solid #e5e7eb;border-radius:14px;padding:14px;
  box-shadow:0 4px 10px rgba(0,0,0,.05); transition:transform .12s, box-shadow .12s
}
.bag-card:hover{ transform:translateY(-2px); box-shadow:0 6px 14px rgba(0,0,0,.08) }

.bag-head{ display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:8px }
.title{ margin:0; font-weight:800; color:#0b3d60; font-size:16px }

.badge{
  padding:4px 10px; border-radius:999px; font-size:12px; font-weight:700; border:1px solid transparent
}
.badge-idle{ background:#f8fafc; color:#334155; border-color:#e5e7eb }
.badge-loading{ background:#eef2ff; color:#3730a3; border-color:#c7d2fe }
.badge-unloading{ background:#eff6ff; color:#1d4ed8; border-color:#bfdbfe }
.badge-jam{ background:#fef2f2; color:#991b1b; border-color:#fecaca }
.badge-maintenance{ background:#fffbeb; color:#92400e; border-color:#fde68a }

.progress{ height:8px; background:#f1f5f9; border-radius:999px; overflow:hidden; margin:6px 0 }
.bar{ height:100%; background:#0b3d60; }

.flights h4{ margin:10px 0 6px; font-size:13px; color:#334155; font-weight:800 }
.chips{ display:flex; flex-wrap:wrap; gap:6px }
.chip{ background:#0b3d60;color:#fff;border-radius:999px;padding:4px 10px;font-size:12px }
.chip-ghost{ background:#f8fafc; color:#475569; border:1px solid #e5e7eb }

.foot{ margin-top:10px; display:flex; justify-content:flex-end }
.muted{ color:#64748b }
.small{ font-size:12px }
</style>
