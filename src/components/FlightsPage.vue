<!-- src/components/FlightsPage.vue -->
<template>
  <section class="wrap" :class="{ 'booking-open': bookOpen }">
    <header class="head">
      <h1>Flights</h1>

      <!-- Admin-only actions -->
      <div class="admin-bar" v-if="isAdmin">
        <button class="btn" @click="startCreate">➕ Add Flight</button>
        <button class="btn btn-ghost" @click="exportCsv">Export CSV</button>
      </div>
    </header>

    <!-- search + table -->
    <FlightSearch class="card" @search="onSearch" />
    <FlightTable class="card" :flights="filtered" @view="view" />

    <!-- details / editor -->
    <section v-if="selectedFlight || editMode" class="card details">
      <header class="details-header">
        <div class="title">
          <template v-if="!editMode">
            <h2>{{ selectedFlight.flightNo }} — {{ selectedFlight.airline }}</h2>
            <p class="meta">
              <strong>{{ selectedFlight.origin }}</strong>
              <span>→</span>
              <strong>{{ selectedFlight.destination }}</strong>
              <span class="dot">•</span>
              <span>{{ selectedFlight.dir }}</span>
              <span class="dot">•</span>
              <span>Sched {{ selectedFlight.sched }}</span>
              <span class="dot">•</span>
              <span>Gate {{ selectedFlight.gate }} (T{{ selectedFlight.terminal }})</span>
              <span class="dot">•</span>
              <span>Status: {{ selectedFlight.status }}</span>
            </p>
          </template>

          <!-- EDITOR TITLE -->
          <template v-else>
            <h2>{{ isCreating ? 'Create Flight' : 'Edit Flight' }}</h2>
            <p class="meta">Fields with * are required.</p>
          </template>
        </div>

        <!-- actions -->
        <div class="actions" v-if="!editMode">
          <!-- Admin-only edit/delete -->
          <button v-if="isAdmin" class="btn" @click="startEdit">Edit</button>
          <button v-if="isAdmin" class="btn btn-danger" @click="confirmDelete">Delete</button>

          <!-- Book Flight (for everyone; only for departures & not cancelled) -->
          <button
            v-if="selectedFlight?.dir==='DEP' && String(selectedFlight?.status).toUpperCase()!=='CANCELLED'"
            class="btn"
            @click="openBooking"
            title="Book seats on this departure"
          >
            ✈️ Book Flight
          </button>

          <button class="close" @click="closeDetails">×</button>
        </div>
        <div class="actions" v-else>
          <button class="btn" :disabled="saving" @click="save">
            {{ saving ? 'Saving…' : 'Save' }}
          </button>
          <button class="btn btn-ghost" @click="cancelEdit">Cancel</button>
        </div>
      </header>

      <!-- VIEW MODE -->
      <div v-if="!editMode" class="grid">
        <div class="col map-col">
          <AnimatedRouteMap
            v-if="viewOrigin && viewDestination"
            :origin="viewOrigin"
            :destination="viewDestination"
            :duration-ms="16000"
            title="Route"
          />
        </div>

        <div class="col" v-if="selectedFlight?.dir === 'DEP'">
          <PlusCabinMap
            v-model="selectedSeats"
            :rows="18"
            :plus-rows="6"
            :taken="exampleTakenSeats"
            :blocked="['1B','1E']"
            :max-select="4"
            title="Plus Cabin (Rows 1–6)"
          />
          <p class="sel-note">
            <strong>Selected seats:</strong>
            <span v-if="!selectedSeats.length">None</span>
            <span v-else>{{ selectedSeats.sort().join(', ') }}</span>
          </p>
        </div>
      </div>

      <!-- EDIT MODE -->
      <form v-else class="form-grid" @submit.prevent="save">
        <div class="field">
          <label>Flight No *</label>
          <input v-model.trim="form.flightNo" placeholder="e.g. QF123" />
          <small v-if="errors.flightNo" class="err">{{ errors.flightNo }}</small>
        </div>

        <div class="field">
          <label>Airline *</label>
          <input v-model.trim="form.airline" placeholder="e.g. QFK Air" />
          <small v-if="errors.airline" class="err">{{ errors.airline }}</small>
        </div>

        <div class="field">
          <label>Direction *</label>
          <select v-model="form.dir">
            <option value="">Select…</option>
            <option value="ARR">ARR</option>
            <option value="DEP">DEP</option>
          </select>
          <small v-if="errors.dir" class="err">{{ errors.dir }}</small>
        </div>

        <div class="field">
          <label>Origin (IATA) *</label>
          <input v-model.trim="form.origin" placeholder="e.g. NBO" @blur="form.origin = form.origin.toUpperCase()" />
          <small v-if="errors.origin" class="err">{{ errors.origin }}</small>
        </div>

        <div class="field">
          <label>Destination (IATA) *</label>
          <input v-model.trim="form.destination" placeholder="e.g. MBA" @blur="form.destination = form.destination.toUpperCase()" />
          <small v-if="errors.destination" class="err">{{ errors.destination }}</small>
        </div>

        <div class="field">
          <label>Sched (HH:MM) *</label>
          <input v-model.trim="form.sched" placeholder="e.g. 12:45" />
          <small v-if="errors.sched" class="err">{{ errors.sched }}</small>
        </div>

        <div class="field">
          <label>Gate *</label>
          <input v-model.trim="form.gate" placeholder="e.g. A12" />
          <small v-if="errors.gate" class="err">{{ errors.gate }}</small>
        </div>

        <div class="field">
          <label>Terminal *</label>
          <input v-model.trim="form.terminal" placeholder="e.g. 1" />
          <small v-if="errors.terminal" class="err">{{ errors.terminal }}</small>
        </div>

        <div class="field">
          <label>Status *</label>
          <select v-model="form.status">
            <option value="">Select…</option>
            <option>ON TIME</option>
            <option>DELAYED</option>
            <option>CANCELLED</option>
            <option>BOARDING</option>
          </select>
          <small v-if="errors.status" class="err">{{ errors.status }}</small>
        </div>

        <!-- Live route preview while editing -->
        <div class="field field-col-2 map-col">
          <AnimatedRouteMap
            v-if="editOrigin && editDestination"
            :origin="editOrigin"
            :destination="editDestination"
            :duration-ms="14000"
            title="Route Preview"
          />
        </div>
      </form>

      <!-- toast -->
      <div v-if="toast" class="toast">{{ toast }}</div>
    </section>

    <!-- Booking Sheet mount: force on-top stacking -->
    <div v-if="bookOpen && selectedFlight" class="booking-portal">
      <BookFlightSheet
        :open="bookOpen"
        :flight="selectedFlight"
        :preselected-seats="selectedSeats"
        @close="bookOpen=false"
        @booked="onBooked"
      />
    </div>
  </section>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onBeforeUnmount } from 'vue'
import FlightSearch from '@/components/FlightSearch.vue'
import FlightTable from '@/components/FlightTable.vue'
import PlusCabinMap from '@/components/PlusCabinMap.vue'
import AnimatedRouteMap from '@/components/AnimatedRouteMap.vue'
import BookFlightSheet from '@/components/BookFlightSheet.vue'

/* NEW: use Pinia flights store */
import { useFlightsStore } from '@/stores/flights'

defineOptions({ name: 'FlightsPage' })

/* ========= Store wiring ========= */
const flightsStore = useFlightsStore()
onMounted(() => flightsStore.fetchFlights())

/* ========= Role detection (admin vs user) ========= */
const role = ref('guest')

function readRole() {
  try {
    const u = JSON.parse(localStorage.getItem('user') || 'null')
    role.value = u?.role || 'guest'
  } catch (_) {
    role.value = 'guest'
  }
}
onMounted(() => {
  readRole()
  window.addEventListener('storage', readRole)
})
onBeforeUnmount(() => window.removeEventListener('storage', readRole))

const isAdmin = computed(() => role.value === 'admin')

/** Search/filter */
const filter = reactive({ q:'', status:'', dir:'' })
function onSearch(p){ filter.q=p.q||''; filter.status=p.status||''; filter.dir=p.dir||'' }

const filtered = computed(() => {
  const q = filter.q.toLowerCase()
  const list = flightsStore.all
  return list.filter(f =>
    (!q || [f.flightNo,f.airline,(f.origin+' '+f.destination)].some(s => s.toLowerCase().includes(q))) &&
    (!filter.status || f.status===filter.status) &&
    (!filter.dir || f.dir===filter.dir)
  )
})

/** Selection / details */
const selectedFlight = ref(null)
function view(f){ selectedFlight.value = f; selectedSeats.value = []; editMode.value = false }
function closeDetails(){ selectedFlight.value = null; editMode.value = false }

/** Admin edit/create/delete */
const editMode = ref(false)
const isCreating = ref(false)
const saving = ref(false)
const form = reactive({
  flightNo: '', airline:'', origin:'', destination:'', dir:'', sched:'', gate:'', terminal:'', status:''
})
const errors = reactive({})
const toast = ref('')

function startEdit(){
  if(!selectedFlight.value || !isAdmin.value) return
  isCreating.value = false
  editMode.value = true
  Object.assign(form, JSON.parse(JSON.stringify(selectedFlight.value)))
}
function startCreate(){
  if(!isAdmin.value) return
  selectedFlight.value = null
  isCreating.value = true
  editMode.value = true
  Object.assign(form, { flightNo:'', airline:'', origin:'', destination:'', dir:'', sched:'', gate:'', terminal:'', status:'' })
}

function validate(){
  Object.keys(errors).forEach(k => delete errors[k])
  const req = ['flightNo','airline','origin','destination','dir','sched','gate','terminal','status']
  req.forEach(k => { if(!String(form[k]||'').trim()) errors[k] = 'Required' })
  if(form.flightNo && !/^[A-Z0-9]{2,4}\d{1,4}$/i.test(form.flightNo)) errors.flightNo = 'Use format e.g. QF123'
  if(form.dir && !['ARR','DEP'].includes(form.dir)) errors.dir = 'Choose ARR or DEP'
  if(form.origin && form.origin.length !== 3) errors.origin = '3-letter IATA code'
  if(form.destination && form.destination.length !== 3) errors.destination = '3-letter IATA code'
  if(form.sched && !/^\d{2}:\d{2}$/.test(form.sched)) errors.sched = 'HH:MM'

  const exists = flightsStore.all.some(f =>
    f.flightNo.toUpperCase() === String(form.flightNo).toUpperCase() &&
    (isCreating.value || f.flightNo !== selectedFlight.value?.flightNo)
  )
  if(!errors.flightNo && exists) errors.flightNo = 'Flight number already exists'
  return Object.keys(errors).length === 0
}

async function save(){
  if(!isAdmin.value) return
  if(!validate()) return
  saving.value = true
  try{
    if(isCreating.value){
      await flightsStore.createFlight({ ...form })
      toastNow('Flight created')
      selectedFlight.value = flightsStore.byNo(form.flightNo) || flightsStore.all[0]
      editMode.value = false
      isCreating.value = false
    }else{
      await flightsStore.updateFlight(selectedFlight.value.flightNo, { ...form })
      const updated = flightsStore.byNo(form.flightNo)
      selectedFlight.value = updated || null
      toastNow('Changes saved')
      editMode.value = false
    }
  } finally {
    saving.value = false
  }
}

function cancelEdit(){
  editMode.value = false
  isCreating.value = false
  if(!selectedFlight.value) closeDetails()
}

function confirmDelete(){
  if(!selectedFlight.value || !isAdmin.value) return
  const ok = window.confirm(`Delete flight ${selectedFlight.value.flightNo}? This cannot be undone.`)
  if(!ok) return
  flightsStore.deleteFlight(selectedFlight.value.flightNo)
  selectedFlight.value = null
  toastNow('Flight deleted')
}

/** Export CSV using store data (admin only) */
function exportCsv(){
  if(!isAdmin.value) return
  const headers = ['flightNo','airline','origin','destination','dir','sched','gate','terminal','status']
  const rows = [headers.join(',')]
  flightsStore.all.forEach(f => rows.push(headers.map(h => `"${String(f[h]??'').replace(/"/g,'""')}"`).join(',')))
  const csv = rows.join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url; a.download = 'flights.csv'; a.click()
  URL.revokeObjectURL(url)
}

/** Seats + maps */
const selectedSeats = ref([])
const exampleTakenSeats = ref(['3C','4D','10A','10F'])

/** Airports (extend as needed) */
const AIRPORTS = {
  NBO: { name: 'Nairobi Jomo Kenyatta', lat: -1.3192, lng: 36.9278 },
  MBA: { name: 'Mombasa Moi',          lat: -4.0348, lng: 39.5942 },
  KIS: { name: 'Kisumu',               lat: -0.0861, lng: 34.7272 },
}

/** Route points for view mode (selectedFlight) */
const viewOrigin = computed(() => pointFromCode(selectedFlight.value?.origin))
const viewDestination = computed(() => pointFromCode(selectedFlight.value?.destination))

/** Route points while editing (form) */
const editOrigin = computed(() => pointFromCode(form.origin))
const editDestination = computed(() => pointFromCode(form.destination))

function pointFromCode(code){
  if(!code) return null
  const key = String(code).toUpperCase()
  return AIRPORTS[key] ? { ...AIRPORTS[key], code: key } : null
}

/** tiny toast */
function toastNow(msg){
  toast.value = msg
  setTimeout(() => { toast.value = '' }, 1800)
}

/* Booking Sheet controls */
const bookOpen = ref(false)
function openBooking(){
  if(!selectedFlight.value) return
  if(selectedFlight.value.dir !== 'DEP'){ return toastNow('Only departures can be booked') }
  if(String(selectedFlight.value.status).toUpperCase() === 'CANCELLED'){ return toastNow('This flight is cancelled') }
  bookOpen.value = true
}
function onBooked(pnr){
  bookOpen.value = false
  toastNow(`Booking confirmed: ${pnr}`)
  // router.push({ name: 'bookingDetails', params: { id: pnr } })
}
</script>

<style scoped>
.wrap{max-width:1160px;margin:0 auto;padding:12px}
.card{background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:12px;margin-top:12px}
h1{margin:6px 0 8px;font-size:22px;font-weight:800}

.head{display:flex;align-items:center;justify-content:space-between;gap:12px}
.admin-bar{display:flex;gap:8px;flex-wrap:wrap}
.btn{
  background:#0b3d60;color:#fff;border:0;border-radius:10px;padding:8px 12px;cursor:pointer;font-weight:700;
  box-shadow:0 4px 10px rgba(0,0,0,.12);transition:transform .12s ease, box-shadow .12s ease, background .12s ease
}
.btn:hover{ transform:translateY(-2px); box-shadow:0 8px 16px rgba(0,0,0,.18) }
.btn:active{ transform:translateY(0) }
.btn-ghost{ background:transparent; color:#0b3d60; border:1px solid #c3d3e3 }
.btn-danger{ background:#b91c1c }

.details{position:relative}
.details-header{
  display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:8px
}
.details-header .title h2{margin:0 0 6px;font-size:18px;font-weight:800}
.meta{margin:0;color:#334155;font-size:13px;display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.meta .dot{opacity:.6}
.actions{display:flex;gap:8px;align-items:center}
.close{
  border:1px solid #e5e7eb;background:#f8fafc;border-radius:8px;cursor:pointer;width:34px;height:34px;
  font-size:18px;line-height:1
}

.grid{display:grid;gap:12px;grid-template-columns:1fr 1fr}
.col{min-width:0}
.sel-note{margin-top:8px;color:#334155;font-size:13px}

/* ---- editor form ---- */
.form-grid{
  display:grid; gap:12px; grid-template-columns: repeat(4, minmax(0, 1fr)); margin-top:4px
}
.field{display:flex;flex-direction:column;gap:6px}
.field input, .field select{
  padding:10px;border:1px solid #d1d5db;border-radius:10px;outline:none
}
.field input:focus, .field select:focus{ border-color:#0b3d60; box-shadow:0 0 0 2px #cfe9ff }
.field-col-2{ grid-column: span 2 }

.err{ color:#b91c1c; font-size:12px }

/* toast */
.toast{
  position:absolute; bottom:-10px; right:12px; transform:translateY(100%);
  background:#0b3d60; color:#fff; padding:8px 10px; border-radius:10px;
  box-shadow:0 6px 14px rgba(0,0,0,.18)
}

/* ===== Map layering fixes ===== */
/* Ensure map sits beneath overlays */
.map-col { position: relative; z-index: 0; }
/* Reach into child component’s canvas/SVG (scoped) */
.map-col :deep(canvas),
.map-col :deep(svg),
.map-col :deep(.route-map),
.map-col :deep(.map-root) {
  position: relative;
  z-index: 0;
}

/* Booking portal should always be on top */
.booking-portal{
  position: fixed;
  inset: 0;
  z-index: 1000;
}

/* While booking is open, disable map interactions just in case */
.booking-open .map-col :deep(canvas),
.booking-open .map-col :deep(svg){
  pointer-events: none;
}

@media (max-width: 960px){
  .grid{grid-template-columns:1fr}
  .form-grid{ grid-template-columns: 1fr 1fr }
  .field-col-2{ grid-column: 1 / -1 }
}
@media (max-width: 520px){
  .form-grid{ grid-template-columns: 1fr }
}
</style>
