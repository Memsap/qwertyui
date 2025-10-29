<template>
  <span :class="['badge', status.toLowerCase()]">{{ status }}</span>
</template>

<script setup>
const props = defineProps({ status: { type: String, default: 'ON TIME' } })
</script>

<style scoped>
.badge{padding:2px 8px;border-radius:999px;font-size:12px;color:#fff}
.on\ time{background:#16a34a}
.delayed{background:#f59e0b}
.cancelled{background:#ef4444}
.boarding{background:#2563eb}
</style>
