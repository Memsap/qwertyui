<!-- src/components/BookFlightSheet.vue -->
<template>
  <div class="sheet-backdrop" @click.self="emit('close')">
    <aside class="sheet" role="dialog" aria-modal="true" aria-label="Book Flight">
      <header class="sheet-head">
        <h3>Book Flight</h3>
        <button class="close" @click="emit('close')" aria-label="Close">×</button>
      </header>

      <!-- SCROLLABLE BODY -->
      <div
        class="sheet-body"
        ref="scroller"
        role="region"
        aria-label="Booking form scroller"
        tabindex="0"
      >
        <section class="sum card">
          <h4 class="sum-title">{{ flight.flightNo }} — {{ flight.airline }}</h4>
          <p class="meta">
            <strong>{{ flight.origin }}</strong> → <strong>{{ flight.destination }}</strong>
            <span class="dot">•</span> Sched {{ flight.sched }}
            <span class="dot">•</span> Gate {{ flight.gate }} (T{{ flight.terminal }})
            <span class="dot">•</span> {{ flight.status }}
          </p>
        </section>

        <form class="form card" @submit.prevent="submitBooking">
          <div class="grid2">
            <div class="field">
              <label>First Name *</label>
              <input v-model.trim="form.firstName" />
              <small v-if="errors.firstName" class="err">{{ errors.firstName }}</small>
            </div>
            <div class="field">
              <label>Last Name *</label>
              <input v-model.trim="form.lastName" />
              <small v-if="errors.lastName" class="err">{{ errors.lastName }}</small>
            </div>
          </div>

          <div class="grid2">
            <div class="field">
              <label>Email *</label>
              <input v-model.trim="form.email" type="email" />
              <small v-if="errors.email" class="err">{{ errors.email }}</small>
            </div>
            <div class="field">
              <label>Phone *</label>
              <input v-model.trim="form.phone" placeholder="+2547..." />
              <small v-if="errors.phone" class="err">{{ errors.phone }}</small>
            </div>
          </div>

          <div class="grid2">
            <div class="field">
              <label>Passengers *</label>
              <input v-model.number="form.pax" type="number" min="1" max="9" />
              <small v-if="errors.pax" class="err">{{ errors.pax }}</small>
            </div>
            <div class="field">
              <label>Checked Bags (total)</label>
              <input v-model.number="form.bags" type="number" min="0" max="9" />
            </div>
          </div>

          <div class="field">
            <label>Seats</label>
            <p class="hint">Using selected seats from the flight page (if any).</p>
            <div class="chips">
              <span v-for="s in seatList" :key="s" class="chip">{{ s }}</span>
              <span v-if="!seatList.length" class="muted">No seats selected</span>
            </div>
          </div>

          <div class="price card-light">
            <div class="row">
              <span>Base Fare (per pax)</span>
              <strong>KES {{ price.base.toLocaleString() }}</strong>
            </div>
            <div class="row">
              <span>Passengers × {{ form.pax }}</span>
              <strong>KES {{ (price.base * form.pax).toLocaleString() }}</strong>
            </div>
            <div class="row">
              <span>Bags × {{ form.bags }}</span>
              <strong>KES {{ (price.bag * form.bags).toLocaleString() }}</strong>
            </div>
            <div class="row total">
              <span>Total</span>
              <strong>KES {{ totalCost.toLocaleString() }}</strong>
            </div>
          </div>

          <div class="actions">
            <button class="btn" :disabled="loading">
              {{ loading ? 'Processing…' : 'Confirm Booking' }}
            </button>
            <button type="button" class="btn btn-ghost" @click="emit('close')">Cancel</button>
          </div>
        </form>

        <!-- back to top -->
        <button
          v-show="showTop"
          class="back-to-top"
          @click="scrollToTop"
          aria-label="Back to top"
        >
          ↑ Top
        </button>

        <p class="tiny muted bottom-note">
          Note: Payment gateway is stubbed for now—replace with your provider when ready.
        </p>
      </div>
    </aside>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch, onMounted, onBeforeUnmount } from 'vue'
import { useBookingsStore } from '@/stores/bookings'

defineOptions({ name: 'BookFlightSheet' })
const props = defineProps({
  open: { type: Boolean, default: false },
  flight: { type: Object, required: true },
  preselectedSeats: { type: Array, default: () => [] },
})
const emit = defineEmits(['close','booked'])

const store = useBookingsStore()

const form = reactive({
  firstName: '', lastName: '', email: '', phone: '',
  pax: 1, bags: 0, seats: []
})
const errors = reactive({})
const loading = ref(false)

watch(() => props.preselectedSeats, (v) => {
  form.seats = Array.isArray(v) ? [...v] : []
}, { immediate: true })

const seatList = computed(() => form.seats?.slice().sort() ?? [])
const price = reactive({ base: 8500, bag: 1200 })
const totalCost = computed(() => price.base * (form.pax||0) + price.bag * (form.bags||0))

function validate(){
  Object.keys(errors).forEach(k => delete errors[k])
  if(!form.firstName) errors.firstName = 'Required'
  if(!form.lastName) errors.lastName = 'Required'
  if(!form.email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) errors.email = 'Valid email required'
  if(!form.phone || form.phone.length < 9) errors.phone = 'Valid phone required'
  if(!form.pax || form.pax < 1) errors.pax = 'At least 1 passenger'
  return Object.keys(errors).length === 0
}

async function submitBooking(){
  if(!validate()) return
  loading.value = true
  try{
    const payload = {
      flightNo: props.flight.flightNo,
      airline: props.flight.airline,
      origin: props.flight.origin,
      destination: props.flight.destination,
      sched: props.flight.sched,
      dir: props.flight.dir,
      // status omitted (backend will default to CONFIRMED)
      pax: form.pax,
      bags: form.bags,
      seats: seatList.value,
      contact: {
        firstName: form.firstName,
        lastName: form.lastName,
        email: form.email,
        phone: form.phone,
      },
      amount: totalCost.value,
    }
    const pnr = await store.createBooking(payload)
    emit('booked', pnr)
  } catch (e) {
    const msg =
      e?.message ||
      Object.entries(e?.errors || {}).map(([k,v]) => `${k}: ${[].concat(v).join(', ')}`).join('\n') ||
      'Booking failed'
    alert(msg)
  } finally {
    loading.value = false
  }
}

/* ===== Scroll helpers ===== */
const scroller = ref(null)
const showTop = ref(false)
function onScroll(){
  if(!scroller.value) return
  showTop.value = scroller.value.scrollTop > 160
}
function scrollToTop(){
  if(!scroller.value) return
  scroller.value.scrollTo({ top: 0, behavior: 'smooth' })
}
onMounted(() => {
  if(scroller.value){
    scroller.value.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
  }
})
onBeforeUnmount(() => {
  if(scroller.value) scroller.value.removeEventListener('scroll', onScroll)
})
</script>

<style scoped>
/* Backdrop */
.sheet-backdrop{
  position:fixed; inset:0; background:rgba(0,0,0,.35);
  display:flex; justify-content:flex-end; z-index:1000;
}

/* Sheet layout */
.sheet{
  width:min(520px, 100%); height:100%;
  background:#fff; box-shadow:-8px 0 22px rgba(0,0,0,.18);
  display:flex; flex-direction:column;
}

/* Sticky header */
.sheet-head{
  position: sticky; top: 0; z-index: 2;
  display:flex; align-items:center; justify-content:space-between;
  padding:14px;
  background:#fff; border-bottom:1px solid #e5e7eb;
}
.sheet-head h3{ margin:0; font-size:18px; font-weight:800 }
.close{
  border:1px solid #e5e7eb;background:#f8fafc;border-radius:8px;cursor:pointer;width:34px;height:34px;
  font-size:18px;line-height:1
}

/* Scrollable body */
.sheet-body{
  flex:1;
  padding:14px;
  overflow-y:auto; overflow-x:hidden;
  -webkit-overflow-scrolling: touch;
  scroll-behavior: smooth;
}

/* Form styles */
.card{ border:1px solid #e5e7eb; border-radius:12px; padding:10px; margin-bottom:12px }
.card-light{ border:1px dashed #d7dee7; border-radius:12px; padding:10px; background:#f8fbff; margin-bottom:12px }
.sum-title{ margin:0 0 6px; font-size:16px; font-weight:800 }
.meta{ margin:0; color:#334155; font-size:13px; display:flex; gap:8px; flex-wrap:wrap; align-items:center }
.meta .dot{ opacity:.6 }
.form .grid2{ display:grid; gap:10px; grid-template-columns:1fr 1fr }
.field{ display:flex; flex-direction:column; gap:6px }
.field input{ padding:10px;border:1px solid #d1d5db;border-radius:10px;outline:none }
.field input:focus{ border-color:#0b3d60; box-shadow:0 0 0 2px #cfe9ff }
.hint{ font-size:12px; color:#64748b; margin:2px 0 6px }
.chips{ display:flex; flex-wrap:wrap; gap:6px }
.chip{ background:#0b3d60; color:#fff; border-radius:999px; padding:4px 10px; font-size:12px }
.muted{ color:#64748b }
.price .row{ display:flex; justify-content:space-between; margin:6px 0 }
.price .total{ border-top:1px solid #e5e7eb; padding-top:8px; font-size:15px }
.actions{ display:flex; gap:8px; margin-top:8px; flex-wrap:wrap }
.btn{
  background:#0b3d60;color:#fff;border:0;border-radius:10px;padding:8px 12px;cursor:pointer;font-weight:700;
  box-shadow:0 4px 10px rgba(0,0,0,.12);transition:transform .12s ease, box-shadow .12s ease, background .12s ease
}
.btn:hover{ transform:translateY(-2px); box-shadow:0 8px 16px rgba(0,0,0,.18) }
.btn-ghost{ background:transparent; color:#0b3d60; border:1px solid #c3d3e3 }
.err{ color:#b91c1c; font-size:12px }
.tiny{ font-size:12px }

/* Back-to-top button */
.back-to-top{
  position: sticky;
  bottom: 10px;
  margin-top: 16px;
  margin-left: auto;
  display:inline-flex; align-items:center;
  background:#0b3d60; color:#fff; border:0; border-radius:999px;
  padding:8px 12px; cursor:pointer; font-weight:800;
  box-shadow:0 6px 14px rgba(0,0,0,.18);
}

.bottom-note{ margin-top:16px }

@media (max-width: 520px){
  .form .grid2{ grid-template-columns:1fr }
}
</style>
