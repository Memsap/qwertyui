<!-- src/components/MaintenanceLog.vue -->
<template>
  <div class="log">
    <!-- Admin-only: Add new item -->
    <div v-if="isAdmin" class="add-row">
      <button class="btn" @click="openNew = !openNew">{{ openNew ? 'Close' : '+ Add Item' }}</button>
    </div>

    <form v-if="isAdmin && openNew" class="row editor" @submit.prevent="create">
      <input v-model.trim="draft.asset" placeholder="Asset (e.g., Tug-14)" />
      <input v-model.trim="draft.issue" placeholder="Issue (e.g., Oil leak)" />
      <select v-model="draft.severity">
        <option>LOW</option><option>MEDIUM</option><option>HIGH</option>
      </select>
      <button class="btn small">Create</button>
      <button type="button" class="btn btn-ghost small" @click="resetDraft">Cancel</button>
    </form>

    <div v-if="!items.length" class="empty muted">No maintenance items.</div>

    <ul v-else class="list">
      <li v-for="it in items" :key="it.id" class="row">
        <div class="main">
          <div class="title">
            <strong>{{ it.asset }}</strong>
            <span class="muted">— {{ it.severity }}</span>
          </div>
          <div class="sub">{{ it.issue }}</div>
        </div>

        <!-- Admin-only per item actions -->
        <div v-if="isAdmin" class="actions">
          <button class="btn small" @click="beginEdit(it)">Edit</button>
          <button class="btn small btn-danger" @click="del(it.id)">Delete</button>
        </div>
      </li>
    </ul>

    <!-- Inline editor for admin -->
    <form v-if="isAdmin && editingId" class="row editor" @submit.prevent="update">
      <input v-model.trim="edit.asset" placeholder="Asset" />
      <input v-model.trim="edit.issue" placeholder="Issue" />
      <select v-model="edit.severity">
        <option>LOW</option><option>MEDIUM</option><option>HIGH</option>
      </select>
      <button class="btn small">Save</button>
      <button type="button" class="btn btn-ghost small" @click="cancelEdit">Cancel</button>
    </form>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue'

const props = defineProps({
  items: { type: Array, default: () => [] },
  isAdmin: { type: Boolean, default: false },
  readonly: { type: Boolean, default: true },
})

const emit = defineEmits(['create', 'update', 'delete'])

/* new item */
const openNew = ref(false)
const draft = reactive({ asset: '', issue: '', severity: 'LOW' })
function resetDraft(){
  draft.asset=''; draft.issue=''; draft.severity='LOW'; openNew.value=false
}
function create(){
  if (!props.isAdmin || props.readonly) return
  if (!draft.asset || !draft.issue) return
  emit('create', { ...draft })
  resetDraft()
}

/* edit item */
const editingId = ref(null)
const edit = reactive({ asset:'', issue:'', severity:'LOW' })

function beginEdit(it){
  if (!props.isAdmin || props.readonly) return
  editingId.value = it.id
  edit.asset = it.asset
  edit.issue = it.issue
  edit.severity = it.severity || 'LOW'
}
function cancelEdit(){ editingId.value = null }
function update(){
  if (!props.isAdmin || props.readonly || !editingId.value) return
  emit('update', { id: editingId.value, patch: { ...edit } })
  editingId.value = null
}

/* delete */
function del(id){
  if (!props.isAdmin || props.readonly) return
  emit('delete', id)
}
</script>

<style scoped>
.log { display:flex; flex-direction:column; gap:10px; }
.add-row { display:flex; justify-content:flex-end; }

.list { list-style:none; margin:0; padding:0; display:flex; flex-direction:column; gap:8px; }
.row { display:flex; align-items:center; justify-content:space-between; gap:10px; padding:10px; border:1px solid #eef2f6; border-radius:10px; }
.main { min-width:0; }
.title { font-size:14px; }
.sub { font-size:13px; color:#334155; }

.editor { display:grid; grid-template-columns: 1fr 1fr 160px auto auto; gap:8px; }
@media (max-width: 680px){
  .editor { grid-template-columns: 1fr; }
}

.actions { display:flex; gap:8px; }

.btn{ background:#0b3d60; color:#fff; border:0; border-radius:10px; padding:8px 12px; cursor:pointer; font-weight:700; }
.btn-ghost{ background:transparent; color:#0b3d60; border:1px solid #c3d3e3 }
.btn-danger{ background:#b91c1c }
.small{ font-size:12px; padding:6px 10px }
.empty{ text-align:center; padding:10px 0; }
.muted{ color:#64748b }
</style>
