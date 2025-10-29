<template>
  <form class="search" @submit.prevent="onSubmit">
    <input v-model.trim="q" type="search" placeholder="Search by flight no, airline, route…" />
    <select v-model="filter.status">
      <option value="">Any status</option>
      <option>ON TIME</option><option>DELAYED</option><option>CANCELLED</option><option>BOARDING</option>
    </select>
    <select v-model="filter.dir">
      <option value="">All</option><option value="DEP">Departures</option><option value="ARR">Arrivals</option>
    </select>
    <button type="submit">Search</button>
  </form>
</template>

<script setup>
import { reactive, ref } from 'vue'
const q = ref('')
const filter = reactive({ status: '', dir: '' })
const emit = defineEmits(['search'])
function onSubmit(){ emit('search', { q: q.value, ...filter }) }
</script>

<style scoped>
.search{display:flex;gap:8px;flex-wrap:wrap}
input,select,button{padding:8px;border:1px solid #d1d5db;border-radius:8px}
button{background:#0b3d60;color:#fff;border:0}
</style>
