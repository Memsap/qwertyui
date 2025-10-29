<template>
  <div class="wx">
    <header>Airport Weather</header>
    <div class="grid">
      <div><strong>{{ temp }}°C</strong><div>Temp</div></div>
      <div><strong>{{ cond }}</strong><div>Condition</div></div>
      <div><strong>{{ wind }} kts</strong><div>Wind</div></div>
      <div><strong>{{ vis }} km</strong><div>Visibility</div></div>
    </div>
  </div>
</template>

<script setup>
const props = defineProps({
  temp: { type: Number, default: 24 },
  cond: { type: String, default: 'Clear' },
  wind: { type: Number, default: 5 },
  vis: { type: Number, default: 10 }
})
</script>

<style scoped>
.wx{background:#0b3d60;color:#fff;border-radius:12px;padding:12px}
.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
strong{font-size:18px}
</style>
