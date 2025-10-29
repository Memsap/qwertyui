<!-- src/App.vue -->
<template>
  <div id="app">
    <!-- Full-width nav bar area -->
    <div class="nav-rail">
      <NavBar />
    </div>

    <!-- Admin controls (only if isAdmin) -->
    <div v-if="isAdmin" class="container alerts-admin">
      <button class="btn" @click="toggleAlerts">
        {{ alertsEnabled ? 'Disable' : 'Enable' }} Alerts
      </button>
      <button class="btn alt" @click="editAlerts">Edit Alerts</button>
      <button class="btn danger" @click="clearAlerts">Clear Alerts</button>
      <span class="hint">(<code>localStorage.isAdmin = 'true'</code> to show controls)</span>
    </div>

    <!-- Global alert ticker -->
    <div
      v-if="alertsEnabled && alerts.length"
      class="container alerts-wrap"
      aria-live="polite"
      aria-atomic="true"
    >
      <AlertsTicker :alerts="alerts" />
    </div>

    <!-- Routed content -->
    <main class="container main">
      <router-view />
    </main>

    <footer class="footer">
      © 2025 QFK Airport Management System
    </footer>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import NavBar from '@/components/NavBar.vue'
import AlertsTicker from '@/components/AlertsTicker.vue'

/**
 * Admin visibility:
 *   Set localStorage.isAdmin = 'true' to reveal the admin toolbar in this shell.
 */
const isAdmin = ref(localStorage.getItem('isAdmin') === 'true')

/** Alerts state with localStorage persistence */
const alerts = ref([
  'Runway 2 maintenance 14:00–16:00',
  'Possible delays due WX'
])
const alertsEnabled = ref(true)

onMounted(() => {
  // Load persisted values if present
  try {
    const raw = localStorage.getItem('qfk_alerts')
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) alerts.value = parsed
    }
  } catch (_) {}
  const en = localStorage.getItem('qfk_alerts_enabled')
  if (en !== null) alertsEnabled.value = en === 'true'
})

watch(alerts, v => {
  localStorage.setItem('qfk_alerts', JSON.stringify(v))
}, { deep: true })

watch(alertsEnabled, v => {
  localStorage.setItem('qfk_alerts_enabled', String(v))
})

/** Admin handlers */
function toggleAlerts() {
  alertsEnabled.value = !alertsEnabled.value
}
function editAlerts() {
  const current = alerts.value.join('\n')
  const input = window.prompt(
    'Edit alert messages (separate by comma or new line):',
    current
  )
  if (input === null) return
  const list = input
    .split(/[\n,]/)
    .map(s => s.trim())
    .filter(Boolean)
  alerts.value = list
}
function clearAlerts() {
  if (!alerts.value.length) return
  if (confirm('Clear all alert messages?')) {
    alerts.value = []
  }
}
</script>

<style>
:root{
  --brand:#0b3d60;
  --bg:#f6f8fa;
  --card:#fff;
  --ring:#e5e7eb;
  --text:#111827;

  /* alerts palette (red) */
  --alert-bg-1:#fff1f2;   /* rose-50 */
  --alert-bg-2:#ffe4e6;   /* rose-100 */
  --alert-border:#fecdd3; /* rose-200 */
  --alert-ink:#b91c1c;    /* red-700 */
}

html, body { height: 100%; }
* { box-sizing: border-box; }
html { scroll-behavior: smooth; }

#app{
  min-height: 100dvh; /* better on mobile browsers */
  display:flex; flex-direction:column;
  background:var(--bg); color:var(--text);
  font-family:system-ui, Segoe UI, Roboto, Helvetica, Arial, sans-serif;
}

/* full-width bar to visually anchor the navbar */
.nav-rail{
  background: var(--brand);
  box-shadow: inset 0 -1px 0 rgba(255,255,255,.06);
}

/* Center content and keep it fluid */
.container{
  width: min(1200px, 100% - 24px);
  margin: 16px auto;
  padding-inline: 0;
}

/* Admin toolbar */
.alerts-admin{
  display:flex; gap:10px; align-items:center; flex-wrap:wrap;
  margin-top: 12px;
}
.alerts-admin .btn{
  height: 34px; padding: 0 12px; border-radius: 10px; cursor: pointer;
  border: 1px solid var(--ring); background:#0b3d60; color:#fff; font-weight: 800;
}
.alerts-admin .btn.alt{ background:#334155; }
.alerts-admin .btn.danger{ background:#b91c1c; }
.alerts-admin .hint{ color:#64748b; font-size:12px }

/* Main area grows to push footer down */
.main{ flex:1; margin-top: 4px; }

/* -------- Alerts: bold, stylish red -------- */
.alerts-wrap{ margin-top: 12px; }

/* The AlertsTicker uses .ticker internally; style it up here */
.alerts-wrap .ticker{
  background: linear-gradient(180deg, var(--alert-bg-1), var(--alert-bg-2));
  border: 1px solid var(--alert-border);
  color: var(--alert-ink);
  padding: 12px 14px;
  border-radius: 14px;
  box-shadow:
    0 12px 24px rgba(185, 28, 28, .15),
    inset 0 1px 0 rgba(255,255,255,.7);
  /* Bold + stylish display stack (no external fetch) */
  font-weight: 900;
  letter-spacing: .3px;
  font-family: "Oswald", "Impact", "Arial Black", "Segoe UI Black", system-ui, sans-serif;
}

/* small accent bar on the left for visual pop */
.alerts-wrap .ticker::before{
  content:"";
  display:inline-block;
  width:6px;height:100%;
  background: linear-gradient(180deg, #dc2626, #ef4444);
  border-radius: 8px;
  margin-right: 10px;
  vertical-align: middle;
}

/* fine-tune marquee text spacing (component uses <marquee>) */
.alerts-wrap .ticker marquee{
  display:block;
  padding-left: 4px;
  line-height: 1.4;
}
.alerts-wrap .ticker span{
  margin-right: 16px; /* space around separators */
  text-transform: uppercase;
}

/* Footer */
.footer{
  background:var(--brand);
  color:#fff;
  text-align:center;
  padding:14px;
}

/* Small tweaks on narrow screens */
@media (max-width: 640px){
  .container{ width: min(100%, 100% - 16px); margin: 12px auto; }
  .alerts-wrap .ticker{ padding: 10px 12px; border-radius: 12px; }
}
</style>

