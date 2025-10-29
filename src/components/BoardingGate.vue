<template>
  <div class="gate">
    <header>Boarding at Gate {{ gate }}</header>
    <p><strong>Flight:</strong> {{ flightNo }} (Group {{ group || 'All' }})</p>
    <p><strong>Boarding Now:</strong> {{ boarding ? 'Yes' : 'No' }}</p>
    <div class="actions">
      <button @click="$emit('announce', 'Start boarding group A')">Announce</button>
      <button @click="$emit('complete')">Complete</button>
    </div>
  </div>
</template>

<script setup>
const props = defineProps({
  gate: { type: String, required: true },
  flightNo: { type: String, required: true },
  group: { type: String, default: '' },
  boarding: { type: Boolean, default: false }
})
defineEmits(['announce','complete'])
</script>

<style scoped>
.gate{background:#f0f9ff;border:1px solid #bae6fd;border-radius:12px;padding:12px}
.actions{display:flex;gap:8px;margin-top:8px}
button{padding:6px 10px;border-radius:8px;border:1px solid #0b3d60;background:#0b3d60;color:#fff}
</style>
