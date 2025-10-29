<!-- src/components/MaintenancePage.vue -->
<template>
  <section class="wrap">
    <h1>Maintenance</h1>
    <p class="subtitle">Track issues, prioritize by severity, and log fixes</p>

    <!-- Error banner -->
    <div v-if="error" class="card alert">
      <strong>Couldn’t load maintenance items.</strong>
      <span class="muted"> {{ error }} </span>
      <button class="btn btn-ghost" @click="refresh" :disabled="loading">Try again</button>
    </div>

    <!-- Toolbar -->
    <div class="toolbar card">
      <div class="field">
        <label for="search">Search</label>
        <input id="search" v-model.trim="search" type="text" placeholder="Search asset or issue…" />
      </div>

      <div class="field">
        <label for="sev">Severity</label>
        <select id="sev" v-model="sev">
          <option value="">All</option>
          <option value="LOW">LOW</option>
          <option value="MEDIUM">MEDIUM</option>
          <option value="HIGH">HIGH</option>
        </select>
      </div>

      <div class="actions">
        <button class="btn btn-ghost" @click="clearFilters" :disabled="!search && !sev">Clear</button>
        <button class="btn btn-ghost" @click="refresh" :disabled="loading">↻ Refresh</button>
        <!-- Admin-only quick add -->

      </div>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="card loading">
      <div class="shim"></div>
      <div class="shim"></div>
      <div class="shim short"></div>
    </div>

    <!-- Log -->
    <MaintenanceLog
      v-else
      class="card"
      :items="filteredItems"
      :is-admin="isAdmin"
      :readonly="!isAdmin"
      @create="onCreate"
      @update="onUpdate"
      @delete="onDelete"
    />
  </section>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import MaintenanceLog from '@/components/MaintenanceLog.vue'
import { useMaintenanceStore } from '@/stores/maintenance'
import { AuthApi } from '@/services/api'

const store = useMaintenanceStore()
const { items, loading, error } = storeToRefs(store)

/** admin detection (profile → fallback to cached user) */
const isAdmin = ref(false)
async function resolveIsAdmin() {
  try {
    const profile = await AuthApi.profile()
    isAdmin.value = String(profile?.role || '').toLowerCase() === 'admin'
    const cached = JSON.parse(localStorage.getItem('qfk_user') || 'null') || {}
    localStorage.setItem('qfk_user', JSON.stringify({ ...cached, role: profile?.role }))
  } catch {
    try {
      const u = JSON.parse(localStorage.getItem('qfk_user') || 'null')
      isAdmin.value = String(u?.role || '').toLowerCase() === 'admin'
    } catch { isAdmin.value = false }
  }
}

/** lifecycle */
onMounted(async () => {
  await resolveIsAdmin()
  store.fetchItems()
})
function refresh(){ store.fetchItems() }

/** toolbar state */
const search = ref('')
const sev = ref('') // '', LOW, MEDIUM, HIGH
function clearFilters(){ search.value=''; sev.value='' }

/** child events (guarded) */
async function onCreate(it) {
  if (!isAdmin.value) { alert('Only admins can create maintenance items.'); return }
  try { await store.createItem(it) } catch (e) { alert(e?.message || 'Create failed') }
}
async function onUpdate({ id, patch }) {
  if (!isAdmin.value) { alert('Only admins can edit maintenance items.'); return }
  try { await store.updateItem(id, patch) } catch (e) { alert(e?.message || 'Update failed') }
}
async function onDelete(id) {
  if (!isAdmin.value) { alert('Only admins can delete maintenance items.'); return }
  const ok = window.confirm('Delete this item? This cannot be undone.')
  if (!ok) return
  try { await store.removeItem(id) } catch (e) { alert(e?.message || 'Delete failed') }
}

/** demo add (admin only) */
function addDemo() {
  if (!isAdmin.value) return
  store.addDemo()
}

/** filtering */
const filteredItems = computed(() => {
  const q = search.value.toLowerCase()
  const s = sev.value
  return items.value.filter(it => {
    const matchQ =
      !q ||
      (it.asset && it.asset.toLowerCase().includes(q)) ||
      (it.issue && it.issue.toLowerCase().includes(q))
    const matchS = !s || it.severity === s
    return matchQ && matchS
  })
})
</script>

<style scoped>
.wrap { max-width: 1160px; margin: 0 auto; padding: 16px 12px; }
h1 { margin: 6px 0 4px; font-size: 24px; font-weight: 800; color: #0b3d60; }
.subtitle { margin-bottom: 12px; color: #475569; font-size: 14px; }

/* cards */
.card { background:#fff; border:1px solid #e5e7eb; border-radius:14px; padding:14px; box-shadow:0 4px 10px rgba(0,0,0,.05); }

/* alert */
.alert{ display:flex; align-items:center; gap:10px; justify-content:space-between; border-color:#fecaca; background:#fef2f2; color:#7f1d1d; }
.alert .muted{ color:#7f1d1d; opacity:.8; }

/* toolbar */
.toolbar { display:grid; grid-template-columns: 1.2fr 0.6fr auto; gap:12px; align-items:end; margin-bottom:12px; }
.actions{ display:flex; gap:10px; align-items:center; justify-content:flex-end; }
.field{ display:grid; gap:6px; }
.field label{ font-size:12px; color:#64748b; font-weight:700; }
.field input,.field select{ height:38px; padding:8px 10px; border:1px solid #e5e7eb; border-radius:10px; background:#fff; font:inherit; }

.btn{ height:38px; padding:0 12px; border-radius:10px; border:1px solid #e5e7eb; background:#0b3d60; color:#fff; font-weight:700; cursor:pointer; box-shadow:0 2px 8px rgba(0,0,0,.08); transition: transform .12s, box-shadow .12s, background .12s; }
.btn:hover{ transform: translateY(-1px); box-shadow: 0 6px 14px rgba(0,0,0,.1); }
.btn-ghost{ background:transparent; color:#0b3d60; border:1px solid #c3d3e3 }

.muted{ color:#64748b }

/* loading shim */
.loading .shim{ height:16px; border-radius:8px; background: linear-gradient(90deg,#f1f5f9,#e2e8f0,#f1f5f9); background-size:200% 100%; animation:pulse 1.4s ease-in-out infinite; margin-bottom:10px; }
.loading .shim.short{ width:60% }
@keyframes pulse { 0%{background-position:200% 0} 100%{background-position:-200% 0} }

@media (max-width: 720px) {
  .toolbar { grid-template-columns: 1fr; }
  .actions { justify-content: flex-start; }
}
</style>
