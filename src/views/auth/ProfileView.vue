<template>
  <section class="wrap">
    <h1>Profile</h1>
    <p class="subtitle">Manage your account details</p>

    <div class="grid">
      <!-- Account card -->
      <div class="card">
        <h3 class="h3">Account</h3>
        <div class="row">
          <span class="label">Name</span>
          <span class="val">{{ user?.name }}</span>
        </div>
        <div class="row">
          <span class="label">Email</span>
          <span class="val">{{ user?.email }}</span>
        </div>
        <div class="row">
          <span class="label">Role</span>
          <span class="val">
            <span class="chip" :class="user?.role">{{ user?.role }}</span>
          </span>
        </div>
      </div>

      <!-- Edit card -->
      <form class="card form" @submit.prevent="save" :aria-busy="auth.loading">
        <h3 class="h3">Edit</h3>
        <label>Display name
          <input v-model.trim="name" placeholder="Your name" />
        </label>

        <button class="btn" :disabled="disabled">
          {{ auth.loading ? 'Saving…' : 'Save' }}
        </button>

        <p v-if="msg" class="ok">{{ msg }}</p>
        <p v-if="err" class="err">{{ err }}</p>
      </form>

      <!-- Sign out -->
      <div class="card danger">
        <h3 class="h3">Sign out</h3>
        <p class="muted">End your session on this device.</p>
        <button class="btn danger-btn" @click="logoutAndGo">Log out</button>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useAuth } from '@/stores/auth'

const router = useRouter()
const auth = useAuth()
const { user, loading } = storeToRefs(auth)

const name = ref(user.value?.name || '')
const msg = ref('')
const err = ref('')

onMounted(() => {
  // Ensure we have the latest profile from server
  auth.refreshProfile?.().catch(() => {})
})

watch(
  () => user.value?.name,
  (n) => { if (typeof n === 'string' && !loading.value) name.value = n || '' },
  { immediate: true }
)

const disabled = computed(() =>
  loading.value || !name.value || name.value === (user.value?.name || '')
)

function normalizeError(e) {
  if (typeof e === 'string') return e
  if (e?.errors && typeof e.errors === 'object') {
    const first = Object.values(e.errors)[0]
    if (Array.isArray(first) && first[0]) return first[0]
  }
  return e?.message || 'Update failed'
}

async function save () {
  err.value = ''
  msg.value = ''
  try {
    await auth.updateProfile({ name: name.value })
    msg.value = 'Saved'
    setTimeout(() => (msg.value = ''), 1500)
  } catch (e) {
    err.value = normalizeError(e)
  }
}

function logoutAndGo () {
  auth.logout()
  router.replace('/login')
}
</script>

<style scoped>
.wrap{max-width:900px;margin:0 auto;padding:16px}
h1{margin:6px 0 4px;font-size:26px;font-weight:900;color:#0b3d60}
.subtitle{color:#475569;margin-bottom:12px}

.grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
@media (max-width:720px){ .grid{grid-template-columns:1fr} }

.card{background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:14px;box-shadow:0 4px 10px rgba(0,0,0,.06)}
.h3{margin:0 0 8px;font-size:16px;font-weight:800}

.row{display:flex;justify-content:space-between;align-items:center;border:1px solid #eef2f7;border-radius:10px;padding:8px 10px;margin:6px 0}
.label{color:#64748b}
.val{font-weight:800;color:#0f172a}

.chip{padding:2px 8px;border-radius:999px;font-weight:800;text-transform:uppercase;font-size:12px;border:1px solid #e5e7eb}
.chip.admin{background:#fee2e2;color:#b91c1c;border-color:#fecaca}
.chip.user{background:#e6f7ef;color:#0f9d58;border-color:#bfead3}

.form{display:grid;gap:10px}
input{height:40px;padding:8px 10px;border:1px solid #e5e7eb;border-radius:10px}
.btn{height:40px;border:0;border-radius:10px;background:#0b3d60;color:#fff;font-weight:800;cursor:pointer}
.btn[disabled]{opacity:.6;cursor:not-allowed}

.danger{border-color:#fecaca;background:#fff5f5}
.danger-btn{background:#b91c1c}
.muted{color:#64748b}

.ok{margin-top:6px;color:#0f9d58;font-weight:700}
.err{margin-top:6px;color:#b91c1c;font-weight:700}
</style>
