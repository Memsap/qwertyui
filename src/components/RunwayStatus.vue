<template>
  <div class="runway">
    <header>Runway {{ id }}</header>
    <p><strong>State:</strong> {{ state }}</p>
    <p><strong>Wind:</strong> {{ wind }} kts • <strong>Visibility:</strong> {{ vis }} km</p>
  </div>
</template>

<script setup>
/** @typedef {'OPEN'|'CLOSED'|'IN USE'|'MAINTENANCE'} State */
const props = defineProps({
  id: { type: String, required: true },
  state: { type: String, default: 'OPEN' },
  wind: { type: Number, default: 0 },
  vis: { type: Number, default: 10 }
})
</script>

<style scoped>
.runway{border:1px solid #e5e7eb;border-radius:12px;padding:12px;background:#fff}
header{font-weight:700;margin-bottom:6px}
</style>
