<!-- src/views/HomeView.vue -->
<template>
  <!-- ===== HERO ===== -->
  <section class="hero" aria-label="Airport hero">
    <div class="hero-bg" role="img" aria-label="Aircraft on runway"></div>
    <div class="hero-overlay"></div>

    <div class="hero-content">
      <h1 class="hero-title">Welcome to QFK Airport</h1>
      <p class="hero-subtitle">Real-time operations for flights.</p>

      <div class="hero-actions">
        <button class="btn" @click="scrollToDash">View Dashboard</button>
        <router-link class="btn btn-outline" to="/flights">Browse Flights</router-link>
      </div>
    </div>
  </section>

  <!-- ===== DASHBOARD ===== -->
  <section id="dash" class="page">
    <div class="title-row">
      <h2 class="title">Operations Pulse</h2>

      <div class="title-actions">
        <button class="pill abbr-btn" @click="showAbbr = true" aria-haspopup="dialog" aria-controls="abbr-modal">
          Abbreviations
        </button>

        <!-- Admin-only quick edit toggle -->
        <button v-if="isAdmin" class="pill" @click="editing = !editing">
          {{ editing ? 'Done' : 'Edit Dashboard' }}
        </button>
      </div>
    </div>

    <div class="grid">
      <!-- KPI STRIP -->
      <div class="card kpi">
        <div class="kpi-item">
          <div class="kpi-num">{{ flightsToday }}</div>
          <div class="kpi-label">Flights Today</div>
          <div v-if="editing" class="mini-edit">
            <input type="number" :value="flightsToday" @change="setKpis({flightsToday: $event.target.value})" />
          </div>
        </div>
        <div class="kpi-item">
          <div class="kpi-num">{{ paxToday.toLocaleString() }}</div>
          <div class="kpi-label">Passengers</div>
          <div v-if="editing" class="mini-edit">
            <input type="number" :value="paxToday" @change="setKpis({paxToday: $event.target.value})" />
          </div>
        </div>
        <div class="kpi-item">
          <div class="kpi-num">{{ onTimePct }}%</div>
          <div class="kpi-label">On-Time</div>
          <div v-if="editing" class="mini-edit">
            <input type="number" min="0" max="100" :value="onTimePct" @change="setKpis({onTimePct: $event.target.value})" />
          </div>
        </div>
        <div class="kpi-item">
          <div class="kpi-num">{{ avgDelay }}m</div>
          <div class="kpi-label">Avg Delay</div>
          <div v-if="editing" class="mini-edit">
            <input type="number" min="0" :value="avgDelay" @change="setKpis({avgDelay: $event.target.value})" />
          </div>
        </div>
      </div>

      <!-- CLOCK + OPS SNAPSHOT -->
      <div class="card span-2 ops-clock">
        <div class="time-block">
          <div class="clock">{{ clockLocal }}</div>
          <div class="tz">Local ({{ tz }})</div>
        </div>
        <div class="divider" />
        <div class="time-block">
          <div class="clock">{{ clockUTC }}</div>
          <div class="tz">UTC</div>
        </div>
        <div class="ops-notes">
          <div class="badge good">Systems Nominal</div>
          <div class="meta">APIs: {{ apiLatency }} ms • Queues: {{ queueDepth }} msgs</div>
          <div v-if="editing" class="mini-edit-row">
            <button class="pill" @click="simulateHealth">Simulate</button>
            <label>Latency <input type="number" min="0" :value="apiLatency" @change="setApiLatency($event.target.value)"/></label>
            <label>Queue <input type="number" min="0" :value="queueDepth" @change="setQueueDepth($event.target.value)"/></label>
          </div>
        </div>
      </div>

      <!-- ON-TIME GAUGE -->
      <div class="card gauge">
        <div class="gauge-wrap">
          <svg viewBox="0 0 120 120" class="donut">
            <circle cx="60" cy="60" r="52" class="donut-ring"/>
            <circle
              cx="60" cy="60" r="52"
              class="donut-segment"
              :stroke-dasharray="circumference"
              :stroke-dashoffset="gaugeOffset"
            />
          </svg>
          <div class="gauge-center">
            <div class="gauge-num">{{ onTimePct }}%</div>
            <div class="gauge-label">On-Time</div>
          </div>
        </div>
        <div class="gauge-footer">Target ≥ 85%</div>
      </div>

      <!-- PASSENGER FLOW -->
      <div class="card span-2 pax">
        <header class="card-head">
          <h3>Passenger Flow (per hour)</h3>
          <div class="muted">Arrivals + Departures</div>
        </header>
        <svg class="spark" viewBox="0 0 320 80" preserveAspectRatio="none">
          <polyline class="spark-line" :points="sparkPoints" vector-effect="non-scaling-stroke" />
          <line x1="0" y1="72" x2="320" y2="72" class="spark-axis"/>
        </svg>
        <div class="spark-legend">
          <div>Now: <strong>{{ paxByHour[currentHourIndex] }}</strong> pax/hr</div>
          <div>Peak: <strong>{{ paxPeak }}</strong> at {{ paxPeakHour }}:00</div>
        </div>

        <div v-if="editing" class="mini-edit-row">
          <label v-for="(v,i) in paxByHour" :key="i" class="mini-number">
            <input type="number" min="0" :value="v" @change="editPax(i, $event.target.value)" />
          </label>
        </div>
      </div>

      <!-- SECURITY WAIT ESTIMATOR -->
      <div class="card sec">
        <header class="card-head">
          <h3>Security Wait</h3>
          <button v-if="isAdmin" class="pill" @click="randomizeWaits">Update</button>
        </header>
        <ul class="list">
          <li v-for="lane in security" :key="lane.id">
            <span class="lane">{{ lane.name }}</span>
            <span class="wait" :class="waitClass(lane.wait)">{{ lane.wait }} min</span>
          </li>
        </ul>
        <div v-if="editing" class="mini-edit-col">
          <label v-for="lane in security" :key="lane.id">
            {{ lane.name }}
            <input type="number" min="0" :value="lane.wait" @change="setSecurityWait(lane.id, $event.target.value)" />
          </label>
        </div>
      </div>

      <!-- STAFF SHIFTS -->
      <div class="card shifts">
        <header class="card-head"><h3>Staff Shifts</h3></header>
        <ul class="list">
          <li v-for="p in staff" :key="p.role">
            <span class="lane">{{ p.role }}</span>
            <span class="chip" :class="p.state.toLowerCase()">{{ p.state }}</span>
          </li>
        </ul>
        <div v-if="editing" class="mini-edit-col">
          <label v-for="p in staff" :key="p.role">
            {{ p.role }}
            <select :value="p.state" @change="setStaffState(p.role, $event.target.value)">
              <option>ON</option><option>BREAK</option><option>OFF</option>
            </select>
          </label>
        </div>
      </div>

      <!-- FUEL FARM -->
      <div class="card fuel">
        <header class="card-head"><h3>Fuel Farm</h3></header>
        <div class="bar">
          <span>Jet A-1</span>
          <div class="track"><div class="fill" :style="{ width: fuel.jetA1 + '%' }" /></div>
          <div class="pct">{{ fuel.jetA1 }}%</div>
        </div>
        <div class="bar">
          <span>Avgas</span>
          <div class="track"><div class="fill alt" :style="{ width: fuel.avgas + '%' }" /></div>
          <div class="pct">{{ fuel.avgas }}%</div>
        </div>
        <div class="muted">Reorder at &lt; 35%</div>

        <div v-if="editing" class="mini-edit-row">
          <label>Jet A-1 <input type="number" min="0" max="100" :value="fuel.jetA1" @change="setFuel({ jetA1: $event.target.value })" /></label>
          <label>Avgas  <input type="number" min="0" max="100" :value="fuel.avgas" @change="setFuel({ avgas: $event.target.value })" /></label>
        </div>
      </div>

      <!-- SERVICE HEALTH -->
      <div class="card health">
        <header class="card-head"><h3>Service Health</h3></header>
        <ul class="health-grid">
          <li><span>API</span><span :class="apiLatency < 400 ? 'ok' : 'warn'">{{ apiLatency }} ms</span></li>
          <li><span>Auth</span><span class="ok">OK</span></li>
          <li><span>DB</span><span class="ok">OK</span></li>
          <li><span>Search</span><span class="ok">OK</span></li>
          <li><span>MQ</span><span :class="queueDepth < 120 ? 'ok' : 'warn'">{{ queueDepth }}</span></li>
          <li><span>Caching</span><span class="ok">OK</span></li>
        </ul>
      </div>

      <!-- ADVISORIES -->
      <div class="card span-2 advisories">
        <header class="card-head">
          <h3>Advisories</h3>
          <div class="actions" v-if="isAdmin">
            <button class="pill alt" @click="shuffleAdvisories">Shuffle</button>
            <button class="pill" @click="addQuickAdvisory">+ Add</button>
          </div>
        </header>
        <div class="ticker">
          <div class="tick" v-for="adv in advisories" :key="adv.id">
            <span class="label" :class="adv.type">{{ adv.type }}</span>
            <span class="text">{{ adv.text }}</span>
            <button v-if="editing" class="pill alt" @click="removeAdvisory(adv.id)">Remove</button>
          </div>
        </div>
      </div>

      <!-- DUTY MANAGER NOTES -->
      <div class="card span-2 notes">
        <header class="card-head">
          <h3>Duty Manager Notes</h3>
          <div class="muted">{{ isAdmin ? 'Saves for all users' : 'Read-only' }}</div>
        </header>
        <textarea
          v-model="notesLocal"
          class="note-area"
          placeholder="Key decisions, escalations, irregular ops…"
          :disabled="!isAdmin"
          @input="onNotesInput"
        />
      </div>
    </div>
  </section>

  <!-- ===== ABBREVIATIONS MODAL ===== -->
  <div v-if="showAbbr" id="abbr-modal" class="modal" role="dialog" aria-modal="true" aria-label="Aviation abbreviations" @click.self="showAbbr = false">
    <div class="modal-card" ref="modalCard">
      <header class="modal-head">
        <h3>Common Abbreviations</h3>
        <button class="close" @click="showAbbr = false" aria-label="Close">×</button>
      </header>

      <div class="modal-grid">
        <div v-for="(def, key) in ABBR" :key="key" class="abbr-row">
          <span class="abbr">{{ key }}</span>
          <span class="def">{{ def }}</span>
        </div>
      </div>

      <footer class="modal-foot">
        <button class="pill" @click="showAbbr = false">Close</button>
      </footer>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useOpsStore } from '@/stores/ops'
import { useAuth } from '@/stores/auth'

/* ---------- Auth / Admin ---------- */
const auth = useAuth()
const isAdmin = computed(() => !!auth.isAdmin)

/* ---------- Store ---------- */
const ops = useOpsStore()
ops.hydrate()
watch(() => [
  ops.flightsToday, ops.paxToday, ops.onTimePct, ops.avgDelay,
  ops.apiLatency, ops.queueDepth, ops.paxByHour,
  ops.security, ops.staff, ops.fuel, ops.advisories, ops.notes
], () => ops.persist(), { deep: true })

const {
  flightsToday, paxToday, onTimePct, avgDelay,
  apiLatency, queueDepth,
  paxByHour, security, staff, fuel, advisories,
  notes: notesStore
} = storeToRefs(ops)

const { setKpis, simulateHealth, setApiLatency, setQueueDepth, setPaxSeries,
        randomizeWaits, setSecurityWait, setStaffState, setFuel,
        shuffleAdvisories, addAdvisory, removeAdvisory, setNotes } = ops

/* ---------- HERO ACTION ---------- */
function scrollToDash() {
  const el = document.getElementById('dash')
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

/* ---------- CLOCK ---------- */
const tz = 'Africa/Nairobi'
const clockLocal = ref('--:--:--')
const clockUTC = ref('--:--:--')
let timer
function tick() {
  const now = new Date()
  clockLocal.value = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: tz })
  clockUTC.value   = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'UTC' })
}
onMounted(() => { tick(); timer = setInterval(tick, 1000) })
onBeforeUnmount(() => clearInterval(timer))

/* ---------- Edit mode (admin only UI switches) ---------- */
const editing = ref(false)

/* ---------- GAUGE ---------- */
const circumference = 2 * Math.PI * 52
const gaugeOffset = computed(() => {
  const pct = Math.max(0, Math.min(100, onTimePct.value))
  return circumference - (circumference * pct) / 100
})

/* ---------- Sparkline ---------- */
const currentHourIndex = new Date().getHours() % paxByHour.value.length
const paxPeak = computed(() => Math.max(...paxByHour.value))
const paxPeakHour = computed(() => paxByHour.value.indexOf(paxPeak.value))
const sparkPoints = computed(() => {
  const w = 320, h = 80, pad = 8
  const max = Math.max(...paxByHour.value) || 1
  const step = w / (paxByHour.value.length - 1)
  return paxByHour.value.map((v, i) => {
    const x = i * step
    const y = h - pad - (v / max) * (h - 2 * pad)
    return `${x},${y}`
  }).join(' ')
})
function editPax(i, val) {
  const arr = [...paxByHour.value]
  arr[i] = Math.max(0, Number(val) || 0)
  setPaxSeries(arr)
}

/* ---------- Security waits ---------- */
function waitClass(m) {
  if (m <= 8) return 'good'
  if (m <= 15) return 'warn'
  return 'bad'
}

/* ---------- Advisories ---------- */
function addQuickAdvisory() {
  const text = prompt('Advisory text?')
  if (!text) return
  const type = (prompt('Type (INFO/WARN/NOTICE)?', 'INFO') || 'INFO').toUpperCase()
  addAdvisory({ type, text })
}

/* ---------- Notes ---------- */
const notesLocal = ref('')
notesLocal.value = notesStore.value || ''
watch(notesStore, v => { if (!isAdmin.value) notesLocal.value = v || '' })
function onNotesInput() {
  if (isAdmin.value) setNotes(notesLocal.value)
}

/* ---------- Abbreviations ---------- */
const showAbbr = ref(false)
const ABBR = {
  WX:'Weather', PAX:'Passengers', RWY:'Runway', VIS:'Visibility', RVR:'Runway Visual Range',
  QNH:'Altimeter setting (MSL)', CAVOK:'Ceiling And Visibility OK', METAR:'Routine weather report',
  TAF:'Terminal aerodrome forecast', ETA:'Estimated Time of Arrival', ETD:'Estimated Time of Departure',
  AIBT:'Actual In-Block Time', AOBT:'Actual Off-Block Time', TOBT:'Target Off-Block Time',
  TSAT:'Target Start-up Approval Time', GPU:'Ground Power Unit', APU:'Auxiliary Power Unit',
  'JET A-1':'Kerosene jet fuel', AVGAS:'Aviation gasoline', UTC:'Coordinated Universal Time'
}
</script>

<style scoped>
/* (styles unchanged from your version; only small admin edit helpers added) */
/* ... keep all your existing CSS ... */

/* Small admin edit helpers */
.mini-edit { margin-top: 6px; }
.mini-edit input { width: 110px; height: 28px; padding: 4px 8px; border:1px solid #e5e7eb; border-radius:8px; }
.mini-edit-row { display:flex; gap:8px; align-items:center; margin-top:8px; flex-wrap:wrap; }
.mini-edit-row input, .mini-edit-col input, .mini-edit-col select { height: 30px; padding: 4px 8px; border:1px solid #e5e7eb; border-radius:8px; }
.mini-edit-col { display:grid; gap:8px; margin-top:10px; }
.mini-number { display:inline-block; }
.title-actions { display:flex; gap:8px; align-items:center; }

/* ===== HERO (unchanged) ===== */
.hero{
  position: relative;
  min-height: 360px;
  border-radius: 16px;
  overflow: hidden;
  margin: 12px 0 16px;
}
.hero-bg{
  position:absolute; inset:0;
  background: url('/images/Jumbo.jpg') center/cover no-repeat; /* file in /public/images */
  transform: scale(1.02);
}
.hero-overlay{
  position:absolute; inset:0;
  background: linear-gradient(180deg, rgba(0,0,0,.25), rgba(0,0,0,.55));
}
.hero-content{
  position:relative;
  z-index:1;
  height:100%;
  display:flex; flex-direction:column; justify-content:center;
  padding: 28px 18px;
  color:#fff;
  text-shadow: 0 1px 2px rgba(0,0,0,.35);
}
.hero-title{
  font-size: clamp(24px, 3.3vw, 40px);
  font-weight: 800;
  margin: 4px 0 8px;
}
.hero-subtitle{
  font-size: clamp(14px, 1.4vw, 18px);
  opacity:.95;
  max-width: 840px;
}
.hero-actions{
  display:flex; gap:10px; flex-wrap:wrap; margin-top:14px;
}
.btn{
  background:#0b3d60; color:#fff; border:0; cursor:pointer;
  padding:10px 14px; border-radius:10px; font-weight:700;
  box-shadow: 0 6px 14px rgba(0,0,0,.25), inset 0 1px 0 rgba(255,255,255,.1);
  transition: transform .12s ease, box-shadow .12s ease, background .12s ease;
}
.btn:hover{ transform: translateY(-2px); box-shadow:0 10px 20px rgba(0,0,0,.3) }
.btn:active{ transform: translateY(0); box-shadow:0 6px 12px rgba(0,0,0,.25) }
.btn.btn-outline{
  background:transparent; border:2px solid #fff; color:#fff;
  box-shadow:none;
}
.btn.btn-outline:hover{ background:rgba(255,255,255,.12) }

/* ===== PAGE ===== */
.page { padding-block: 8px 24px; }
.title { font-size: 22px; font-weight: 800; margin: 8px 0 12px; }

/* Title row */
.title-row{
  display:flex; align-items:center; justify-content:space-between; gap:12px;
}

/* ===== GRID & CARDS ===== */
.grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}
.card {
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  padding: 12px;
  box-shadow: 0 4px 10px rgba(0,0,0,.06);
}
.span-2 { grid-column: span 2; }

/* KPI */
.kpi { display:flex; gap:12px; align-items:stretch; grid-column: 1 / -1; }
.kpi-item {
  flex:1; background: linear-gradient(180deg,#0a0f14,#0e1722);
  color:#e7f1f7; border-radius:10px; border:1px solid rgba(255,255,255,.06);
  padding:12px; display:flex; flex-direction:column; justify-content:center; align-items:center;
}
.kpi-num { font-size: 28px; font-weight: 900; letter-spacing:.5px; }
.kpi-label { opacity:.85; font-size: 12px; }

/* Ops Clock */
.ops-clock { display:flex; align-items:center; gap:16px; }
.time-block { flex: 1 1 0; text-align:center; }
.clock { font-weight: 900; font-size: 28px; }
.tz { font-size: 12px; opacity:.7; }
.divider { width:1px; background:#e5e7eb; align-self:stretch; }
.ops-notes { flex:1 1 0; text-align:center; }
.badge { display:inline-block; padding:6px 10px; border-radius:999px; font-weight:700; font-size:12px; }
.badge.good { background:#e6f7ef; color:#0f9d58; border:1px solid #bfead3; }
.meta { margin-top:8px; color:#475569; font-size:12px; }

/* Gauge */
.gauge .gauge-wrap { position:relative; width: 160px; margin: 0 auto; }
.donut { width:160px; height:160px; transform: rotate(-90deg); }
.donut-ring { fill: transparent; stroke: #e5e7eb; stroke-width: 12; }
.donut-segment { fill: transparent; stroke: #22c55e; stroke-width: 12; stroke-linecap: round; transition: stroke-dashoffset .6s ease; }
.gauge-center {
  position:absolute; inset:0; display:grid; place-items:center; text-align:center; transform: rotate(90deg);
}
.gauge-num { font-size: 28px; font-weight: 900; }
.gauge-label { font-size:12px; color:#475569; margin-top:-6px; }
.gauge-footer { text-align:center; color:#64748b; font-size:12px; margin-top:8px; }

/* Pax Sparkline */
.card-head { display:flex; align-items:baseline; justify-content:space-between; gap:8px; }
.card-head h3 { margin:0; font-size:16px; font-weight:800; }
.muted { color:#64748b; font-size:12px; }
.spark { width:100%; height: 80px; }
.spark-line { fill:none; stroke:#6366f1; stroke-width:3; }
.spark-axis { stroke:#e5e7eb; stroke-width:1; }
.spark-legend { display:flex; justify-content:space-between; color:#334155; font-size:12px; margin-top:6px; }

/* Security */
.sec .pill, .advisories .pill, .advisories .pill.alt {
  border-radius:999px; padding:6px 10px; font-weight:700; font-size:12px; cursor:pointer; border:1px solid #e5e7eb; background:#f8fafc;
}
.wait { font-weight:800; }
.wait.good { color:#16a34a; }
.wait.warn { color:#d97706; }
.wait.bad  { color:#dc2626; }
.list { list-style:none; margin:0; padding:0; display:grid; gap:8px; }
.list li { display:flex; align-items:center; justify-content:space-between; padding:8px 10px; border:1px solid #e5e7eb; border-radius:10px; }
.lane { color:#334155; }

/* Shifts */
.shifts .chip {
  font-size:12px; padding:4px 10px; border-radius:999px; font-weight:800;
}
.shifts .chip.on { background:#e6f7ef; color:#0f9d58; border:1px solid #bfead3; }
.shifts .chip.break { background:#fff7ed; color:#c2410c; border:1px solid #fed7aa; }
.shifts .chip.off { background:#eef2ff; color:#4338ca; border:1px solid #c7d2fe; }

/* Fuel */
.fuel .bar { display:grid; grid-template-columns: 70px 1fr 42px; gap:10px; align-items:center; margin-bottom:8px; }
.track { height:10px; background:#eef2f7; border-radius:999px; overflow:hidden; border:1px solid #e5e7eb; }
.fill { height:100%; background:#0ea5e9; }
.fill.alt { background:#a78bfa; }
.pct { text-align:right; font-weight:800; color:#334155; }

/* Health */
.health-grid { display:grid; grid-template-columns: 1fr 1fr; gap:8px; list-style:none; margin:0; padding:0; }
.health-grid li { display:flex; align-items:center; justify-content:space-between; padding:8px 10px; border:1px solid #e5e7eb; border-radius:10px; }
.ok { color:#16a34a; font-weight:800; }
.warn { color:#d97706; font-weight:800; }

/* Advisories */
.advisories .ticker { display:grid; gap:8px; }
.tick { display:flex; gap:10px; align-items:center; padding:8px 10px; border:1px dashed #e5e7eb; border-radius:10px; background:#fafafa; }
.label { font-size:11px; padding:4px 8px; border-radius:999px; font-weight:800; }
.label.INFO { background:#e0f2fe; color:#0369a1; }
.label.WARN { background:#fef3c7; color:#975a16; }
.label.NOTICE { background:#e9d5ff; color:#6b21a8; }
.text { color:#334155; }

/* Notes */
.note-area {
  width:100%; min-height:120px; border:1px solid #e5e7eb; border-radius:10px;
  padding:10px; font: inherit; resize: vertical; background:#fffdf8;
}

/* Abbreviations button */
.pill {
  border-radius:999px; padding:6px 12px; font-weight:800; font-size:12px;
  border:1px solid #e5e7eb; background:#f8fafc; cursor:pointer;
}
.abbr-btn { color:#0b3d60; }

/* Modal */
.modal {
  position: fixed; inset: 0; background: rgba(15, 23, 42, .45);
  display: grid; place-items: center; z-index: 50; padding: 16px;
}
.modal-card{
  width: min(760px, 100%);
  background: #ffffff; border: 1px solid #e5e7eb; border-radius: 14px;
  box-shadow: 0 24px 64px rgba(0,0,0,.25);
  padding: 14px;
  max-height: 80vh; overflow: hidden; display:flex; flex-direction:column; gap:12px;
}
.modal-head{
  display:flex; align-items:center; justify-content:space-between;
}
.modal-head h3{ margin:0; font-size:18px; font-weight:800; color:#0b3d60 }
.close{
  width:34px; height:34px; border-radius:10px; border:1px solid #e5e7eb;
  background:#f8fafc; cursor:pointer; font-size:18px;
}
.modal-grid{
  overflow:auto; padding-right:4px;
  display:grid; grid-template-columns: 1fr 2fr; gap:8px 12px;
  border:1px dashed #eef2f7; border-radius:12px; padding:12px;
  background:#f9fafb;
}
.abbr{
  font-weight:900; color:#111827; letter-spacing:.3px;
}
.def{
  color:#334155;
}
.modal-foot{ display:flex; justify-content:flex-end }

/* Responsive */
@media (max-width: 1024px){
  .grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .kpi { grid-column: 1 / -1; }
}
@media (max-width: 640px){
  .grid { grid-template-columns: 1fr; }
  .span-2 { grid-column: auto; }
  .modal-grid{ grid-template-columns: 1fr; }
}
</style>
