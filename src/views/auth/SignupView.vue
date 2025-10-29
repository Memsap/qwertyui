<!-- src/views/auth/SignUpView.vue -->
<template>
  <section class="wrap">
    <h1>Create account</h1>
    <p class="subtitle">Join QFK Airport portal</p>

    <form class="card form" @submit.prevent="submit" :aria-busy="auth.loading">
      <label>Full name
        <input v-model.trim="name" required placeholder="Maryam Nuhu" autocomplete="name" />
      </label>

      <label>Email
        <input v-model.trim="email" type="email" required placeholder="you@company.com" autocomplete="email" />
      </label>

      <label>Password
        <input v-model="password" type="password" minlength="6" required placeholder="min 6 chars" autocomplete="new-password" />
      </label>

      <button class="btn" :disabled="disabled">
        {{ auth.loading ? 'Creating…' : 'Sign up' }}
      </button>

      <p class="hint">
        Have an account? <router-link to="/login">Log in</router-link>
      </p>

      <p v-if="err" class="err">{{ err }}</p>
    </form>
  </section>
</template>

<script setup>
import { ref, computed, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { useAuth } from '@/stores/auth'

const router = useRouter()
const auth = useAuth()

const name = ref('')
const email = ref('')
const password = ref('')
const err = ref('')

const disabled = computed(() => auth.loading || !name.value || !email.value || !password.value)

function normalizeError(e) {
  if (typeof e === 'string') return e
  if (e?.errors && typeof e.errors === 'object') {
    const first = Object.values(e.errors)[0]
    if (Array.isArray(first) && first[0]) return first[0]
  }
  return e?.message || 'Sign up failed'
}

async function submit () {
  err.value = ''
  try {
    // Server sets default role (user); admins are seeded.
    await auth.signup({ name: name.value, email: email.value, password: password.value })

    // Go home (or wherever you want new users to land)…
    await router.replace({ name: 'home' })

    // …then force a full reload so global UI (e.g., NavBar) updates instantly.
    await nextTick()
    window.location.reload()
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
.hint{font-size:14px;color:#64748b}
.err{margin-top:6px;color:#b91c1c;font-weight:700}
</style>
