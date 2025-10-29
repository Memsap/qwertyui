<!-- src/components/GateStatus.vue -->
<template>
  <article class="gate-card">
    <header class="gate-head">
      <h3 class="title">
        Gate {{ id }}
        <span v-if="term" class="muted"> (T{{ term }})</span>
      </h3>
      <span class="badge" :class="statusClass">{{ statusText }}</span>
    </header>

    <section class="row">
      <div class="label">Now</div>
      <div class="val">
        <template v-if="currentFlight?.flightNo">
          <strong>{{ currentFlight.flightNo }}</strong>
          <span class="dot">•</span>
          <span class="muted">{{ describeNow }}</span>
        </template>
        <template v-else>—</template>
      </div>
    </section>

    <section class="row">
      <div class="label">Next</div>
      <div class="val">
        <template v-if="nextFlight?.flightNo">
          <strong>{{ nextFlight.flightNo }}</strong>
          <span class="dot">•</span>
          <span class="muted">{{ describeNext }}</span>
        </template>
        <template v-else>—</template>
      </div>
    </section>

    <footer class="foot" v-if="lastUpdated">
      <span class="muted tiny">Updated {{ timeAgo(lastUpdated) }}</span>
    </footer>
  </article>
</template>

<script setup>
import { computed } from 'vue'
import { useGatesStore } from '@/stores/gates'

const props = defineProps({
  gateId:   { type: String, required: true },
  terminal: { type: [String, Number], default: undefined },
  status:   { type: String, default: undefined },
  current:  { type: Object, default: undefined }, // { flightNo, boarding?, dep?, eta? }
  next:     { type: Object, default: undefined },
})

const store = useGatesStore()
const gate = computed(() => store.byId(props.gateId) || {})

const id          = computed(() => props.gateId)
const term        = computed(() => props.terminal ?? gate.value.terminal ?? '')
const statusText  = computed(() => props.status ?? gate.value.status ?? 'IDLE')
const currentFlight = computed(() => props.current ?? gate.value.current ?? null)
const nextFlight    = computed(() => props.next ?? gate.value.next ?? null)
const lastUpdated   = computed(() => gate.value.lastUpdated || null)

const statusClass = computed(() => {
  const s = String(statusText.value || '').toUpperCase()
  return {
    'badge-idle': s === 'IDLE',
    'badge-boarding': s === 'BOARDING',
    'badge-hold': s === 'HOLD',
    'badge-arrival': s === 'ARRIVAL' || s === 'ARRIVED',
    'badge-delayed': s === 'DELAYED',
  }
})

const describeNow = computed(() => humanLine(currentFlight.value))
const describeNext = computed(() => humanLine(nextFlight.value))

function humanLine(obj){
  if(!obj) return '—'
  if(obj.boarding) return `Boarding ${obj.boarding}`
  if(obj.dep)      return `Dep ${obj.dep}`
  if(obj.eta)      return `ETA ${obj.eta}`
  return 'Scheduled'
}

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
.gate-card{
  background:#fff; border:1px solid #e5e7eb; border-radius:14px; padding:16px;
  box-shadow:0 4px 12px rgba(0,0,0,.05); transition:transform .12s, box-shadow .12s
}
.gate-card:hover{ transform:translateY(-2px); box-shadow:0 8px 18px rgba(0,0,0,.08) }

.gate-head{ display:flex; align-items:center; justify-content:space-between; gap:10px; margin-bottom:8px }
.title{ margin:0; font-weight:800; color:#0b3d60; font-size:16px }
.muted{ color:#64748b }
.dot{ margin:0 6px; opacity:.5 }
.tiny{ font-size:12px }

.badge{ padding:4px 10px; border-radius:999px; font-size:12px; font-weight:700; border:1px solid transparent }
.badge-idle{ background:#f8fafc; color:#334155; border-color:#e5e7eb }
.badge-boarding{ background:#eff6ff; color:#1d4ed8; border-color:#bfdbfe }
.badge-hold{ background:#fffbeb; color:#92400e; border-color:#fde68a }
.badge-arrival{ background:#ecfdf5; color:#065f46; border-color:#a7f3d0 }
.badge-delayed{ background:#fef2f2; color:#991b1b; border-color:#fecaca }

.row{ display:flex; gap:10px; align-items:flex-start; margin:8px 0 }
.label{ width:64px; color:#475569; font-size:13px; font-weight:700 }
.val{ flex:1; min-width:0; font-size:14px }
.foot{ margin-top:8px; display:flex; justify-content:flex-end }
</style>
