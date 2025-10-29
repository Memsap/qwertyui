<template>
  <table class="tbl">
    <thead>
      <tr>
        <th>#</th><th>Airline</th><th>Flight</th><th>Route</th><th>Sched</th><th>Gate</th><th>Term</th><th>Status</th><th></th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="(f,i) in flights" :key="f.flightNo">
        <td>{{ i+1 }}</td>
        <td>{{ f.airline }}</td>
        <td>{{ f.flightNo }}</td>
        <td>{{ f.origin }} → {{ f.destination }}</td>
        <td>{{ f.sched }}</td>
        <td>{{ f.gate }}</td>
        <td>{{ f.terminal }}</td>
        <td><FlightStatusBadge :status="f.status" /></td>
        <td><button @click="$emit('view', f)">View</button></td>
      </tr>
      <tr v-if="!flights.length"><td colspan="9" class="empty">No flights found.</td></tr>
    </tbody>
  </table>
</template>

<script setup>
import FlightStatusBadge from './FlightStatusBadge.vue'
const props = defineProps({ flights: { type: Array, default: () => [] } })
defineEmits(['view'])
</script>

<style scoped>
.tbl{width:100%;border-collapse:separate;border-spacing:0 6px}
thead th{font-size:12px;text-transform:uppercase;color:#6b7280;text-align:left}
tbody tr{background:#fff}
tbody td{padding:10px;border-top:1px solid #e5e7eb;border-bottom:1px solid #e5e7eb}
tbody tr td:first-child{border-left:1px solid #e5e7eb;border-top-left-radius:8px;border-bottom-left-radius:8px}
tbody tr td:last-child{border-right:1px solid #e5e7eb;border-top-right-radius:8px;border-bottom-right-radius:8px}
.empty{text-align:center;color:#6b7280}
button{padding:6px 10px;border-radius:8px;border:1px solid #0b3d60;background:#0b3d60;color:#fff}
</style>
