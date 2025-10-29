<template>
  <section class="wrap">
    <h3>Check-in Counters</h3>
    <ul>
      <li v-for="c in counters" :key="c.id">
        <strong>Counter {{ c.id }}</strong> — {{ c.airline }} •
        <span :class="['state', c.state.toLowerCase()]">{{ c.state }}</span>
        <button @click="$emit('toggle', c)">{{ c.state === 'OPEN' ? 'Close' : 'Open' }}</button>
      </li>
    </ul>
  </section>
</template>

<script setup>
/** @typedef {{id:string, airline:string, state:'OPEN'|'CLOSED'}} Counter */
const props = defineProps({ counters: { type: Array, default: () => [] } })
defineEmits(['toggle'])
</script>

<style scoped>
.wrap{background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:12px}
ul{list-style:none;padding:0;margin:0}
li{display:flex;gap:10px;align-items:center;padding:8px 0;border-bottom:1px dashed #eee}
li:last-child{border-bottom:0}
.state{padding:2px 8px;border-radius:999px;color:#fff;font-size:12px}
.open{background:#16a34a}.closed{background:#ef4444}
button{margin-left:auto;padding:6px 10px;border:1px solid #0b3d60;border-radius:8px;background:#0b3d60;color:#fff}
</style>
