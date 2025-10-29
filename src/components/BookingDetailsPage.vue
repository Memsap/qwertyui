<!-- src/components/BookingDetailsPage.vue -->
<template>
  <section class="wrap">
    <header class="head">
      <h1>Booking {{ id }}</h1>
      <div class="admin-bar">
        <router-link to="/bookings" class="btn btn-ghost">← Back</router-link>
        <button class="btn" @click="printTicket">🖨️ Print / Save PDF</button>
      </div>
    </header>

    <div class="card" v-if="b">
      <h2 class="title">{{ b.flightNo }} — {{ b.airline }}</h2>
      <p class="meta">
        {{ b.origin }} → {{ b.destination }}
        <span class="dot">•</span> Sched {{ b.sched }}
        <span class="dot">•</span> {{ b.dir }}
        <span class="dot">•</span> Status {{ b.status }}
      </p>

      <div class="grid">
        <div class="col">
          <h3>Passenger</h3>
          <p><strong>{{ b.contact.firstName }} {{ b.contact.lastName }}</strong></p>
          <p>{{ b.contact.email }}</p>
          <p>{{ b.contact.phone }}</p>
        </div>

        <div class="col">
          <h3>Booking</h3>
          <p>PNR: <strong>{{ b.pnr }}</strong></p>
          <p>Passengers: {{ b.pax }}</p>
          <p>Bags: {{ b.bags }}</p>
          <p>Seats: {{ (b.seats||[]).join(', ') || '—' }}</p>
          <p>Total: <strong>KES {{ b.amount.toLocaleString() }}</strong></p>
        </div>
      </div>
    </div>

    <p v-else class="muted card">Booking not found.</p>
  </section>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useBookingsStore } from '@/stores/bookings'

defineOptions({ name: 'BookingDetailsPage' })
const route = useRoute()
const id = computed(() => route.params.id)
const store = useBookingsStore()
const b = computed(() => store.byId(id.value))

function printTicket(){ window.print() }
</script>

<style scoped>
.wrap{max-width:1160px;margin:0 auto;padding:12px}
.head{display:flex;align-items:center;justify-content:space-between;gap:12px}
.card{background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:12px;margin-top:12px}
.title{ margin:0 0 6px; font-size:18px; font-weight:800 }
.meta{ margin:0 0 8px; color:#334155; font-size:13px; display:flex; gap:8px; flex-wrap:wrap; align-items:center }
.meta .dot{ opacity:.6 }
.grid{ display:grid; gap:12px; grid-template-columns:1fr 1fr }
.col h3{ margin:0 0 6px; font-size:15px; font-weight:800 }
.muted{ color:#64748b }
.btn{ background:#0b3d60;color:#fff;border:0;border-radius:10px;padding:8px 12px;cursor:pointer;font-weight:700 }
.btn-ghost{ background:transparent; color:#0b3d60; border:1px solid #c3d3e3 }
@media (max-width: 800px){
  .grid{ grid-template-columns:1fr }
}
@media print{
  .head, .btn, .btn-ghost { display:none !important }
  .wrap{ padding:0 }
  .card{ border:0; box-shadow:none }
}
</style>
