<!-- src/views/auth/LoginView.vue -->
<template>
  <section class="wrap">
    <h1>Log in</h1>
    <p class="subtitle">Welcome back</p>

    <form class="card form" @submit.prevent="submit" :aria-busy="auth.loading">
      <label>Email
        <input v-model.trim="email" type="email" required placeholder="you@company.com" />
      </label>

      <label>Password
        <input v-model="password" type="password" required placeholder="your password" />
      </label>

      <button class="btn" :disabled="disabled">
        {{ auth.loading ? 'Logging in…' : 'Log in' }}
      </button>

      <p class="hint">
        New here? <router-link to="/signup">Create account</router-link>
      </p>

      <p v-if="err" class="err">{{ err }}</p>
    </form>
  </section>
</template>

<script setup>
import { ref, computed, nextTick } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuth } from '@/stores/auth'

const router = useRouter()
const route = useRoute()
const auth = useAuth()

const email = ref('')
const password = ref('')
const err = ref('')

const disabled = computed(() => auth.loading || !email.value || !password.value)

function normalizeError(e) {
  if (typeof e === 'string') return e
  if (e?.errors && typeof e.errors === 'object') {
    const first = Object.values(e.errors)[0]
    if (Array.isArray(first) && first[0]) return first[0]
  }
  return e?.message || 'Invalid email or password'
}

async function submit () {
  err.value = ''
  try {
    await auth.login({ email: email.value, password: password.value })

    // Role-based default destination
    const roleDest = auth.isAdmin ? { name: 'admin' } : { name: 'home' }

    // Respect ?next= if present and safe
    const next = typeof route.query.next === 'string' ? route.query.next : null
    const dest = next
      ? (!auth.isAdmin && next.startsWith('/admin') ? roleDest : next)
      : roleDest

    // Navigate first, then force a full reload so global UI reflects auth immediately
    await router.replace(dest)
    await nextTick()
    window.location.reload() // ⚡️ auto-refresh after login
  } catch (e) {
    err.value = normalizeError(e)
  }
}
</script>

<style scoped>
.wrap{max-width:560px;margin:0 auto;padding:16px}
h1{margin:6px 0 4px;font-size:26px;font-weight:900;color:#0b3d60}
.subtitle{color:#475569;margin-bottom:12px}
.card{background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:14px;box-shadow:0 4px 10px rgba(0,0,0,.06)}
.form{display:grid;gap:10px}
label{display:grid;gap:6px;font-weight:700;color:#334155}
input{height:40px;padding:8px 10px;border:1px solid #e5e7eb;border-radius:10px}
.btn{height:40px;border:0;border-radius:10px;background:#0b3d60;color:#fff;font-weight:800;cursor:pointer}
.btn[disabled]{opacity:.6;cursor:not-allowed}
.hint{font-size:14px;color:#64748b}
.err{margin-top:6px;color:#b91c1c;font-weight:700}
</style>
