<!-- src/views/AdminDashboard.vue -->
<template>
  <section class="wrap">
    <header class="head">
      <div>
        <h1>Admin Dashboard</h1>
        <p class="subtitle">Operational snapshot across flights, gates, baggage, bookings, and maintenance</p>
      </div>
      <div class="admin-bar">
        <button class="btn btn-ghost" @click="refreshAll" :disabled="loadingAny">↻ Refresh</button>
      </div>
    </header>

    <!-- KPI cards -->
    <div class="kpi-grid">
      <div class="kpi card">
        <div class="kpi-label">Flights</div>
        <div class="kpi-value">{{ flights.length }}</div>
        <div class="kpi-sub">DEP {{ depCount }} • ARR {{ arrCount }}</div>
      </div>

      <div class="kpi card">
        <div class="kpi-label">On-Time</div>
        <div class="kpi-value">{{ onTimeCount }}</div>
        <div class="kpi-sub">Delayed {{ delayedCount }} • Cancelled {{ cancelledCount }}</div>
      </div>

      <div class="kpi card">
        <div class="kpi-label">Bookings</div>
        <div class="kpi-value">{{ bookings.length }}</div>
        <div class="kpi-sub">Today / upcoming</div>
      </div>

      <div class="kpi card">
        <div class="kpi-label">Gates Active</div>
        <div class="kpi-value">{{ gates.length }}</div>
        <div class="kpi-sub">Boarding {{ gatesBoarding }} • Delayed {{ gatesDelayed }}</div>
      </div>

      <div class="kpi card">
        <div class="kpi-label">Baggage</div>
        <div class="kpi-value">{{ carousels.length }}</div>
        <div class="kpi-sub">Jams {{ jams }}</div>
      </div>

      <div class="kpi card">
        <div class="kpi-label">Maint. Open</div>
        <div class="kpi-value">{{ maint.length }}</div>
        <div class="kpi-sub">High {{ maintHigh }} • Med {{ maintMed }}</div>
      </div>
    </div>

    <!-- Two-up panels -->
    <div class="panels">
      
      <div class="panel card">
        <div class="panel-head">
          <h3>Upcoming Gate Activity</h3>
          <router-link class="link" :to="{ name: 'gates' }">View gates →</router-link>
        </div>
        <ul class="list" v-if="gates.length">
          <li v-for="g in gates.slice(0,6)" :key="g.id" class="row">
            <strong>Gate {{ g.id }}</strong>
            <span class="muted">T{{ g.terminal }}</span>
            <span class="dot">•</span>
            <span class="pill" :class="statusClass(g.status)">{{ g.status }}</span>
            <span class="muted" v-if="g.current?.flightNo"> — Now: {{ g.current.flightNo }}</span>
            <span class="muted" v-if="!g.current?.flightNo && g.next?.flightNo"> — Next: {{ g.next.flightNo }}</span>
          </li>
        </ul>
        <p v-else class="muted">No gates configured.</p>
      </div>

      <div class="panel card">
        <div class="panel-head">
          <h3>Recent Maintenance</h3>
          <router-link class="link" :to="{ name: 'maintenance' }">View log →</router-link>
        </div>
        <ul class="list" v-if="maint.length">
          <li v-for="m in maintSorted.slice(0,6)" :key="m.id" class="row">
            <span class="pill" :class="sevClass(m.severity)">{{ m.severity }}</span>
            <strong class="truncate">{{ m.asset }}</strong>
            <span class="muted truncate">— {{ m.issue }}</span>
            <span class="time">{{ timeAgo(m.time) }}</span>
          </li>
        </ul>
        <p v-else class="muted">No maintenance items.</p>
      </div>
    </div>
  </section>
</template>

<script setup>
import { onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useAdminStore } from '@/stores/admin'

const admin = useAdminStore()
const {
  // collections
  flights, carousels, gates, maint, bookings,
  // kpis
  depCount, arrCount, onTimeCount, delayedCount, cancelledCount,
  jams, gatesBoarding, gatesDelayed,
  maintHigh, maintMed, maintSorted,
  // flags
  loadingAny
} = storeToRefs(admin)

onMounted(() => admin.refreshAll())
function refreshAll(){ admin.refreshAll() }

/* UI helpers */
function statusClass(s){
  const v = String(s||'').toUpperCase()
  return {
    'pill-blue': v === 'BOARDING',
    'pill-yellow': v === 'HOLD',
    'pill-green': v === 'ARRIVAL' || v === 'ARRIVED',
    'pill-red': v === 'DELAYED',
    'pill-slate': !['BOARDING','HOLD','ARRIVAL','ARRIVED','DELAYED'].includes(v),
  }
}
function sevClass(s){
  return {
    'pill-green': s === 'LOW',
    'pill-yellow': s === 'MEDIUM',
    'pill-red': s === 'HIGH',
  }
}
function timeAgo(t){
  const s = Math.floor((Date.now() - Number(t))/1000)
  if (s < 60) return `${s}s ago`
  const m = Math.floor(s/60); if (m < 60) return `${m}m ago`
  const h = Math.floor(m/60); if (h < 24) return `${h}h ago`
  const d = Math.floor(h/24); return `${d}d ago`
}
</script>

<style scoped>
/* (same styles you had) */
.wrap{ max-width:1160px; margin:0 auto; padding:16px 12px; }
.head{ display:flex; align-items:flex-end; justify-content:space-between; gap:12px; }
h1{ margin:6px 0 4px; font-size:24px; font-weight:800; color:#0b3d60; }
.subtitle{ margin:0 0 12px; color:#475569; font-size:14px; }

.admin-bar{ display:flex; gap:8px; flex-wrap:wrap }
.btn{
  background:#0b3d60;color:#fff;border:0;border-radius:10px;padding:8px 12px;cursor:pointer;font-weight:700;
  box-shadow:0 4px 10px rgba(0,0,0,.12);transition:transform .12s ease, box-shadow .12s ease, background .12s ease
}
.btn:hover{ transform:translateY(-2px); box-shadow:0 8px 16px rgba(0,0,0,.18) }
.btn-ghost{ background:transparent; color:#0b3d60; border:1px solid #c3d3e3 }

.card{ background:#fff; border:1px solid #e5e7eb; border-radius:14px; padding:14px; box-shadow:0 4px 10px rgba(0,0,0,.05) }

.kpi-grid{
  display:grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap:12px; margin-bottom:12px;
}
.kpi-label{ font-size:12px; color:#64748b; font-weight:700 }
.kpi-value{ font-size:28px; font-weight:900; color:#0b3d60; line-height:1.1 }
.kpi-sub{ color:#475569; font-size:12px; margin-top:4px }

.panels{ display:grid; grid-template-columns: 1fr 1fr; gap:12px }
.panel-head{ display:flex; align-items:center; justify-content:space-between; margin-bottom:8px }
.panel-head h3{ margin:0; font-size:16px; font-weight:800; color:#0b3d60 }
.link{ color:#0b3d60; font-weight:700; text-decoration:none; border-bottom:1px dashed #c3d3e3 }
.link:hover{ opacity:.85 }

.list{ list-style:none; margin:0; padding:0; display:grid; gap:8px }
.row{ display:flex; align-items:center; gap:8px; padding:10px 12px; border:1px solid #eef2f7; border-radius:12px; background:#f9fafb }
.truncate{ overflow:hidden; text-overflow:ellipsis; white-space:nowrap }
.muted{ color:#64748b }
.dot{ opacity:.5 }
.time{ margin-left:auto; color:#64748b; font-size:12px }

.pill{ font-size:12px; padding:3px 8px; border-radius:999px; border:1px solid transparent; font-weight:800 }
.pill-blue{ background:#eff6ff; color:#1d4ed8; border-color:#bfdbfe }
.pill-yellow{ background:#fffbeb; color:#92400e; border-color:#fde68a }
.pill-green{ background:#ecfdf5; color:#065f46; border-color:#a7f3d0 }
.pill-red{ background:#fef2f2; color:#991b1b; border-color:#fecaca }
.pill-slate{ background:#f8fafc; color:#334155; border-color:#e5e7eb }

@media (max-width: 900px){
  .panels{ grid-template-columns: 1fr }
}
</style>
