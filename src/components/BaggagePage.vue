<!-- src/components/BaggagePage.vue -->
<template>
  <section class="wrap">
    <header class="head">
      <div>
        <h1>Baggage Handling</h1>
        <p class="subtitle">Live carousel status and flight allocations</p>
      </div>
      <div class="admin-bar">
        <button class="btn btn-ghost" @click="refresh">↻ Refresh</button>
        <template v-if="isAdmin">
          <button class="btn" @click="openCreate">➕ Add Carousel</button>
          <span class="badge">Admin</span>
        </template>
      </div>
    </header>

    <div class="grid">
      <article v-for="c in carousels" :key="c.id" class="card">
        <div class="card-head">
          <h3 class="title">
            <strong>Carousel {{ c.code || c.id }}</strong>
            <span v-if="c.terminal" class="muted"> (T{{ c.terminal }})</span>
          </h3>

          <div v-if="isAdmin" class="card-actions">
            <button class="btn small" @click="openEdit(c)">Edit</button>
            <button class="btn small btn-danger" @click="confirmDelete(c)">Delete</button>
          </div>
        </div>

        <!-- reads details from store by id -->
        <BaggageCarousel :carousel-id="c.id" />
      </article>

      <div v-if="!carousels.length && !loading" class="card empty">
        <p class="muted">No carousels configured.</p>
      </div>
    </div>

    <!-- ===== Admin modal (create/edit) ===== -->
    <div v-if="showModal" class="modal-backdrop" @click.self="closeModal">
      <aside class="modal" role="dialog" aria-modal="true" :aria-label="isEditing ? 'Edit Carousel' : 'Add Carousel'">
        <header class="modal-head">
          <h3>{{ isEditing ? 'Edit Carousel' : 'Add Carousel' }}</h3>
          <button class="close" @click="closeModal" aria-label="Close">×</button>
        </header>

        <form class="form" @submit.prevent="saveCarousel">
          <div class="grid2">
            <div class="field">
              <label>Code *</label>
              <input v-model.trim="form.code" placeholder="e.g. C3" />
              <small v-if="errors.code" class="err">{{ errors.code }}</small>
            </div>
            <div class="field">
              <label>Terminal</label>
              <input v-model.trim="form.terminal" placeholder="e.g. 1" />
              <small v-if="errors.terminal" class="err">{{ errors.terminal }}</small>
            </div>
          </div>

          <div class="grid2">
            <div class="field">
              <label>Status *</label>
              <select v-model="form.status">
                <option v-for="s in VALID_STATUSES" :key="s" :value="s">{{ s }}</option>
              </select>
              <small v-if="errors.status" class="err">{{ errors.status }}</small>
            </div>

            <div class="field">
              <label>Load % *</label>
              <input type="number" v-model.number="form.loadPct" min="0" max="100" />
              <small v-if="errors.loadPct" class="err">{{ errors.loadPct }}</small>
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
import BaggageCarousel from '@/components/BaggageCarousel.vue'
import { useBaggageStore } from '@/stores/baggage'
import { profile as fetchProfile, isAdmin as isAdminHelper, bootAuthHeader } from '@/services/auth_service'
import { onAuthChange } from '@/services/token_service'

const VALID_STATUSES = ['IDLE', 'LOADING', 'UNLOADING', 'JAM', 'MAINTENANCE']

const store = useBaggageStore()
const { all: carousels, loading } = storeToRefs(store)

/* ---------- Admin detection ---------- */
const isAdmin = ref(false)

async function resolveIsAdmin() {
  try {
    bootAuthHeader()
    const me = await fetchProfile()        // refresh cache
    isAdmin.value = isAdminHelper()        // checks role/role_id/abilities
  } catch {
    // fallback: rely on whatever is cached
    isAdmin.value = isAdminHelper()
  }
}

/* ---------- Lifecycle ---------- */
let unsubscribeAuth = null

onMounted(async () => {
  await resolveIsAdmin()
  refresh()
  unsubscribeAuth = onAuthChange(async () => {
    await resolveIsAdmin()
  })
})

onBeforeUnmount(() => {
  if (typeof unsubscribeAuth === 'function') unsubscribeAuth()
})

function refresh () { store.fetchCarousels?.() }

/* ---------- Modal + form (admin only) ---------- */
const showModal = ref(false)
const isEditing = ref(false)
const currentId = ref(null)
const saving = ref(false)
const form = reactive({ code: '', terminal: '', status: 'IDLE', loadPct: 0, notes: '' })
const errors = reactive({})

function resetForm(){
  form.code = ''
  form.terminal = ''
  form.status = 'IDLE'
  form.loadPct = 0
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
function openEdit(c){
  if (!isAdmin.value || !c) return
  isEditing.value = true
  currentId.value = c.id
  form.code = c.code || ''
  form.terminal = String(c.terminal ?? '')
  form.status = String(c.status || 'IDLE').toUpperCase()
  form.loadPct = Number(c.loadPct ?? 0)
  form.notes = c.notes || ''
  Object.keys(errors).forEach(k => delete errors[k])
  showModal.value = true
}
function closeModal(){ showModal.value = false }

function validate(){
  Object.keys(errors).forEach(k => delete errors[k])
  if(!String(form.code || '').trim()) errors.code = 'Required'
  if(!String(form.status || '').trim()) errors.status = 'Required'
  if(isNaN(Number(form.loadPct)) || Number(form.loadPct) < 0 || Number(form.loadPct) > 100) {
    errors.loadPct = '0–100 required'
  }
  return Object.keys(errors).length === 0
}

async function saveCarousel(){
  if (!isAdmin.value) return
  if (!validate()) return
  saving.value = true
  try{
    const payload = {
      code: form.code,
      // these two are required by your backend controller:
      status: String(form.status).toUpperCase(),
      loadPct: Number(form.loadPct),
      // extras (optional / ignored by API if not supported)
      terminal: form.terminal || null,
      notes: form.notes || null,
    }
    if (isEditing.value && currentId.value) {
      await store.updateCarousel?.(currentId.value, payload)
    } else {
      await store.createCarousel?.(payload)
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

async function confirmDelete(c){
  if (!isAdmin.value || !c?.id) return
  const ok = window.confirm(`Delete carousel ${c.code || c.id}? This cannot be undone.`)
  if (!ok) return
  try {
    // store method name is removeCarousel (not deleteCarousel)
    await store.removeCarousel?.(c.id)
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
/* (unchanged styles) */
.wrap { max-width: 1160px; margin: 0 auto; padding: 16px 12px; }
.head{ display:flex; align-items:flex-end; justify-content:space-between; gap:12px; }
h1 { margin: 6px 0 2px; font-size: 24px; font-weight: 800; color: #0b3d60; }
.subtitle { margin: 0 0 12px; color: #475569; font-size: 14px; }
.admin-bar{ display:flex; gap:8px; flex-wrap:wrap; align-items:center }
.btn{ background:#0b3d60;color:#fff;border:0;border-radius:10px;padding:8px 12px;cursor:pointer;font-weight:700;
  box-shadow:0 4px 10px rgba(0,0,0,.12);transition:transform .12s ease, box-shadow .12s ease, background .12s ease }
.btn:hover{ transform:translateY(-2px); box-shadow:0 8px 16px rgba(0,0,0,.18) }
.btn-ghost{ background:transparent; color:#0b3d60; border:1px solid #c3d3e3 }
.badge{ background:#eef6ff;color:#0b3d60;border:1px solid #c3d3e3; padding:4px 8px;border-radius:999px;font-weight:700;font-size:12px }
.grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 16px; }
.card { background: #ffffff; border: 1px solid #e5e7eb; border-radius: 14px; padding: 14px;
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.05); transition: transform 0.12s ease, box-shadow 0.12s ease; }
.card:hover { transform: translateY(-2px); box-shadow: 0 8px 18px rgba(0, 0, 0, 0.08); }
.card-head{ display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:10px; }
.title{ margin:0; font-size:16px }
.card-actions{ display:flex; gap:8px; align-items:center }
.small{ font-size:12px; padding:6px 10px }
.btn-danger{ background:#b91c1c }
.empty{ display:flex; align-items:center; justify-content:center; min-height:120px }
.muted{ color:#64748b; text-align:center }
.modal-backdrop{ position:fixed; inset:0; background:rgba(0,0,0,.35); display:flex; justify-content:center; align-items:center; z-index:50; }
.modal{ width:min(520px, 100%); background:#fff; border-radius:14px; border:1px solid #e5e7eb; padding:14px;
  box-shadow:0 12px 28px rgba(0,0,0,.18); }
.modal-head{ display:flex; align-items:center; justify-content:space-between; margin-bottom:10px; }
.close{ border:1px solid #e5e7eb;background:#f8fafc;border-radius:8px;cursor:pointer;width:34px;height:34px; font-size:18px;line-height:1 }
.form{ display:flex; flex-direction:column; gap:12px }
.grid2{ display:grid; gap:10px; grid-template-columns:1fr 1fr }
.field{ display:flex; flex-direction:column; gap:6px }
.field input, .field select{ padding:10px;border:1px solid #d1d5db;border-radius:10px;outline:none }
.field input:focus, .field select:focus{ border-color:#0b3d60; box-shadow:0 0 0 2px #cfe9ff }
.actions{ display:flex; gap:8px; flex-wrap:wrap }
.err{ color:#b91c1c; font-size:12px }
@media (max-width: 520px){ .grid2{ grid-template-columns:1fr } }
</style>
