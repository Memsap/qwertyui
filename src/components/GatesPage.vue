<!-- src/components/GatesPage.vue -->
<template>
  <section class="wrap">
    <header class="head">
      <div>
        <h1>Gate Overview</h1>
        <p class="subtitle">Live gate assignments and upcoming flight activity</p>
      </div>

      <div class="admin-bar">
        <button class="btn btn-ghost" @click="refresh">↻ Refresh</button>
        <template v-if="isAdmin">
          <button class="btn" @click="openCreate">➕ Add Gate</button>
          <span class="badge">Admin</span>
        </template>
      </div>
    </header>

    <div class="grid">
      <!-- Render gates from the store -->
      <article v-for="g in gates" :key="g.id" class="card gate-card">
        <div class="card-head">
          <h3 class="gate-title">
            <strong>{{ g.code || ('Gate ' + g.id) }}</strong>
            <span v-if="g.terminal" class="muted"> (T{{ g.terminal }})</span>
          </h3>

          <!-- Admin card actions -->
          <div v-if="isAdmin" class="card-actions">
            <button class="btn small" @click="openEdit(g)">Edit</button>
            <button class="btn small btn-danger" @click="confirmDelete(g)">Delete</button>
          </div>
        </div>

        <!-- Existing status widget -->
        <GateStatus :gate-id="g.id" />
      </article>

      <!-- Fallback -->
      <div v-if="!gates.length && !loading" class="card empty">
        <p class="muted">No gates configured.</p>
      </div>
    </div>

    <!-- ===== Admin: modal (create/edit) ===== -->
    <div v-if="showModal" class="modal-backdrop" @click.self="closeModal">
      <aside class="modal" role="dialog" aria-modal="true" :aria-label="isEditing ? 'Edit Gate' : 'Add Gate'">
        <header class="modal-head">
          <h3>{{ isEditing ? 'Edit Gate' : 'Add Gate' }}</h3>
          <button class="close" @click="closeModal" aria-label="Close">×</button>
        </header>

        <form class="form" @submit.prevent="saveGate">
          <div class="grid2">
            <div class="field">
              <label>Code *</label>
              <input v-model.trim="form.code" placeholder="e.g. A12" />
              <small v-if="errors.code" class="err">{{ errors.code }}</small>
            </div>
            <div class="field">
              <label>Terminal *</label>
              <input v-model.trim="form.terminal" placeholder="e.g. 1" />
              <small v-if="errors.terminal" class="err">{{ errors.terminal }}</small>
            </div>
          </div>

          <div class="field">
            <label>Notes</label>
            <input v-model.trim="form.notes" placeholder="Optional note" />
          </div>

          <div class="actions">
            <button class="btn" :disabled="saving">
              {{ saving ? 'Saving…' : (isEditing ? 'Update' : 'Create') }}
            </button>
            <button type="button" class="btn btn-ghost" @click="closeModal">Cancel</button>
          </div>
        </form>
      </aside>
    </div>
  </section>
</template>

<script setup>
import { onMounted, onBeforeUnmount, ref, reactive } from 'vue'
import { storeToRefs } from 'pinia'
import GateStatus from '@/components/GateStatus.vue'
import { useGatesStore } from '@/stores/gates'
import { AuthApi } from '@/services/api'
import { onAuthChange } from '@/services/token_service'

const store = useGatesStore()
const { all: gates, loading } = storeToRefs(store)

/** ---- Admin detection ---- */
const isAdmin = ref(false)

async function resolveIsAdmin() {
  // Try API (fresh, authoritative)
  try {
    const profile = await AuthApi.profile()
    isAdmin.value = String(profile?.role || '').toLowerCase() === 'admin'
    // keep local cache up to date
    const cached = JSON.parse(localStorage.getItem('user') || 'null') || {}
    localStorage.setItem('user', JSON.stringify({ ...cached, role: profile?.role }))
    return
  } catch {
    // Fall back to cached role (works when not logged in or token expired)
    try {
      const u = JSON.parse(localStorage.getItem('user') || 'null')
      isAdmin.value = String(u?.role || '').toLowerCase() === 'admin'
    } catch {
      isAdmin.value = false
    }
  }
}

/** ---- Lifecycle ---- */
let unsubscribeAuth = null

onMounted(async () => {
  await resolveIsAdmin()
  refresh()
  // react to login/logout or token changes (cross-tab too)
  unsubscribeAuth = onAuthChange(async () => {
    await resolveIsAdmin()
  })
})

onBeforeUnmount(() => {
  if (typeof unsubscribeAuth === 'function') unsubscribeAuth()
})

function refresh () {
  // public GET; no auth needed
  store.fetchGates?.()
}

/** ---- Modal + form (admin only) ---- */
const showModal = ref(false)
const isEditing = ref(false)
const currentId = ref(null)
const saving = ref(false)
const form = reactive({ code: '', terminal: '', notes: '' })
const errors = reactive({})

function resetForm() {
  form.code = ''
  form.terminal = ''
  form.notes = ''
  Object.keys(errors).forEach(k => delete errors[k])
}

function openCreate(){
  if (!isAdmin.value) return
  isEditing.value = false
  currentId.value = null
  resetForm()
  showModal.value = true
}
function openEdit(g){
  if (!isAdmin.value || !g) return
  isEditing.value = true
  currentId.value = g.id
  form.code = g.code || ''
  form.terminal = String(g.terminal ?? '')
  form.notes = g.notes || ''
  Object.keys(errors).forEach(k => delete errors[k])
  showModal.value = true
}
function closeModal(){ showModal.value = false }

function validate(){
  Object.keys(errors).forEach(k => delete errors[k])
  if(!String(form.code || '').trim()) errors.code = 'Required'
  if(!String(form.terminal || '').trim()) errors.terminal = 'Required'
  return Object.keys(errors).length === 0
}

async function saveGate(){
  if(!isAdmin.value) return
  if(!validate()) return
  saving.value = true
  try{
    const payload = {
      code: form.code,
      terminal: form.terminal,
      notes: form.notes || null,
    }
    if(isEditing.value && currentId.value){
      await store.updateGate?.(currentId.value, payload)
    }else{
      await store.createGate?.(payload)
    }
    showModal.value = false
    refresh()
  } catch (e) {
    const msg =
      e?.message ||
      Object.entries(e?.errors || {}).map(([k,v]) => `${k}: ${[].concat(v).join(', ')}`).join('\n') ||
      'Save failed'
    alert(msg)
  } finally {
    saving.value = false
  }
}

async function confirmDelete(g){
  if(!isAdmin.value || !g?.id) return
  const ok = window.confirm(`Delete gate ${g.code || g.id}? This cannot be undone.`)
  if(!ok) return
  try {
    await store.deleteGate?.(g.id)
    refresh()
  } catch (e) {
    const msg =
      e?.message ||
      Object.entries(e?.errors || {}).map(([k,v]) => `${k}: ${[].concat(v).join(', ')}`).join('\n') ||
      'Delete failed'
    alert(msg)
  }
}
</script>

<style scoped>
.wrap {
  max-width: 1160px;
  margin: 0 auto;
  padding: 16px 12px;
}

.head{ display:flex; align-items:flex-end; justify-content:space-between; gap:12px; }
h1 { margin: 6px 0 4px; font-size: 24px; font-weight: 800; color: #0b3d60; }
.subtitle { margin: 0 0 12px; color: #475569; font-size: 14px; }

.admin-bar{ display:flex; gap:8px; flex-wrap:wrap; align-items:center }
.btn{
  background:#0b3d60;color:#fff;border:0;border-radius:10px;padding:8px 12px;cursor:pointer;font-weight:700;
  box-shadow:0 4px 10px rgba(0,0,0,.12);transition:transform .12s ease, box-shadow .12s ease, background .12s ease
}
.btn:hover{ transform:translateY(-2px); box-shadow:0 8px 16px rgba(0,0,0,.18) }
.btn-ghost{ background:transparent; color:#0b3d60; border:1px solid #c3d3e3 }
.badge{
  background:#eef6ff;color:#0b3d60;border:1px solid #c3d3e3;
  padding:4px 8px;border-radius:999px;font-weight:700;font-size:12px
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
  gap: 16px;
}
.card {
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 14px;
  padding: 16px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
  transition: transform 0.12s ease, box-shadow 0.12s ease;
}
.card:hover { transform: translateY(-2px); box-shadow: 0 8px 18px rgba(0, 0, 0, 0.08); }

.gate-card .card-head{
  display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:10px;
}
.gate-title{ margin:0; font-size:16px }
.card-actions{ display:flex; gap:8px; align-items:center }
.small{ font-size:12px; padding:6px 10px }
.btn-danger{ background:#b91c1c }

.empty{ display:flex; align-items:center; justify-content:center; min-height:120px }
.muted{ color:#64748b; text-align:center }

/* Modal */
.modal-backdrop{
  position:fixed; inset:0; background:rgba(0,0,0,.35); display:flex; justify-content:center; align-items:center; z-index:50;
}
.modal{
  width:min(520px, 100%); background:#fff; border-radius:14px; border:1px solid #e5e7eb; padding:14px;
  box-shadow:0 12px 28px rgba(0,0,0,.18);
}
.modal-head{
  display:flex; align-items:center; justify-content:space-between; margin-bottom:10px;
}
.close{
  border:1px solid #e5e7eb;background:#f8fafc;border-radius:8px;cursor:pointer;width:34px;height:34px;
  font-size:18px;line-height:1
}
.form{ display:flex; flex-direction:column; gap:12px }
.grid2{ display:grid; gap:10px; grid-template-columns:1fr 1fr }
.field{ display:flex; flex-direction:column; gap:6px }
.field input{ padding:10px;border:1px solid #d1d5db;border-radius:10px;outline:none }
.field input:focus{ border-color:#0b3d60; box-shadow:0 0 0 2px #cfe9ff }
.actions{ display:flex; gap:8px; flex-wrap:wrap }
.err{ color:#b91c1c; font-size:12px }

@media (max-width: 520px){
  .grid2{ grid-template-columns:1fr }
}
</style>
