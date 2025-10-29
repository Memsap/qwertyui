<template>
  <article class="card" @click="$emit('open', flight)">
    <header>
      <h3>{{ flight.airline }} • {{ flight.flightNo }}</h3>
      <FlightStatusBadge :status="flight.status" />
    </header>
    <section class="meta">
      <div><strong>From:</strong> {{ flight.origin }} → <strong>To:</strong> {{ flight.destination }}</div>
      <div><strong>Gate:</strong> {{ flight.gate }} • <strong>Terminal:</strong> {{ flight.terminal }}</div>
      <div><strong>Sched:</strong> {{ flight.sched }} • <strong>ETA:</strong> {{ flight.eta || '—' }}</div>
    </section>
  </article>
</template>

<script setup>
import FlightStatusBadge from './FlightStatusBadge.vue'
/** @typedef {{flightNo:string, airline:string, origin:string, destination:string, gate:string, terminal:string, sched:string, eta?:string, status:string}} Flight */
const props = defineProps({ flight: { type: Object, required: true } })
defineEmits(['open'])
</script>

<style scoped>
.card{border:1px solid #e5e7eb;border-radius:12px;padding:12px;cursor:pointer;background:#fff}
header{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px}
.meta div{margin:2px 0}
</style>
