<!-- src/components/NavBar.vue -->
<template>
  <header class="nav" role="navigation">
    <router-link class="brand" to="/">
      <span class="logo">QFK</span> Airport
    </router-link>

    <nav class="links">
      <router-link
        v-for="l in navLinks"
        :key="l.to"
        :to="l.to"
        class="link"
        :class="{ active: isActive(l.to) }"
      >
        <i v-if="l.icon" :class="l.icon" />
        {{ l.label }}
      </router-link>
    </nav>

    <div class="actions">
      <template v-if="!isAuthed">
        <router-link to="/login" class="btn small">Log in</router-link>
        <router-link to="/signup" class="btn small btn-outline">Sign up</router-link>
      </template>
      <template v-else>
        <router-link to="/profile" class="btn small">Profile</router-link>
        <button class="btn small btn-outline" @click="logoutAndGo">Logout</button>
      </template>
    </div>
  </header>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useAuth } from '@/stores/auth'

const route = useRoute()
const router = useRouter()

// ✅ Keep reactivity by using storeToRefs
const auth = useAuth()
const { isAuthed, isAdmin } = storeToRefs(auth)
const { logout } = auth

/** Build links reactively so Admin appears only for admins */
const navLinks = computed(() => {
  const base = [
    { label: 'Dashboard',  to: '/' },
    { label: 'Flights',    to: '/flights' },
    { label: 'Bookings',   to: '/bookings' },
    { label: 'Gates',      to: '/gates' },
    { label: 'Baggage',    to: '/baggage' },
    { label: 'Maintenance',to: '/maintenance' },
    { label: 'About',      to: '/about' }
  ]
  return (isAuthed.value && isAdmin.value)
    ? [{ label: 'Admin', to: '/admin' }, ...base]
    : base
})

function isActive(path) {
  if (path === '/') return route.path === '/'
  return route.path.startsWith(path)
}

function logoutAndGo(){
  logout()
  router.push('/login')
}
</script>

<style scoped>
.nav{
  display:flex;align-items:center;justify-content:space-between;
  padding:12px 16px;background:#0b3d60;color:#fff;
  flex-wrap:wrap;gap:10px;
}
.brand{ color:#fff;text-decoration:none;font-weight:800;font-size:18px;transition:transform .12s ease; }
.brand:hover{ transform:translateY(-1px) }
.logo{ background:#fff;color:#0b3d60;border-radius:6px;padding:2px 6px;margin-right:6px;font-weight:900 }

.links{ display:flex;gap:16px;margin-left:56px;flex:1 1 auto; }
.actions{ display:flex; gap:8px; align-items:center; }

.link{
  position:relative;color:#fff;text-decoration:none;opacity:.85;
  padding:6px 10px;border-radius:8px;
  transition:transform .12s ease, box-shadow .12s ease, background .12s ease, opacity .12s ease;
  box-shadow:
    inset 0 1px 0 rgba(255,255,255,.06),
    inset 0 -1.5px 0 rgba(0,0,0,.25),
    0 2px 6px rgba(0,0,0,.18);
  background:transparent;
}
.link:hover{
  opacity:1; transform:translateY(-2px);
  background:rgba(255,255,255,.10);
  box-shadow:
    inset 0 1px 0 rgba(255,255,255,.10),
    inset 0 -2px 0 rgba(0,0,0,.30),
    0 8px 16px rgba(0,0,0,.28);
}
.link:active{
  transform:translateY(0);
  box-shadow:
    inset 0 3px 6px rgba(0,0,0,.45),
    0 4px 10px rgba(0,0,0,.22);
}
.link.active{
  opacity:1; background:rgba(255,255,255,.10);
  box-shadow:
    inset 0 2px 6px rgba(0,0,0,.35),
    0 6px 12px rgba(0,0,0,.24);
}
.link:focus-visible{
  outline:none;
  box-shadow:
    0 0 0 2px rgba(255,255,255,.45),
    inset 0 1px 0 rgba(255,255,255,.10),
    inset 0 -2px 0 rgba(0,0,0,.30);
}

.btn{
  background:#ffffff; color:#0b3d60; border:0; cursor:pointer;
  padding:6px 10px; border-radius:8px; font-weight:800;
  box-shadow: inset 0 1px 0 rgba(255,255,255,.3), 0 2px 6px rgba(0,0,0,.18);
  transition: transform .12s ease, box-shadow .12s ease, background .12s ease, color .12s ease;
  text-decoration:none;
}
.btn:hover{ transform: translateY(-2px); box-shadow:0 8px 16px rgba(0,0,0,.28) }
.btn.small{ padding:6px 10px; font-size:13px }
.btn.btn-outline{ background:transparent; color:#fff; border:1px solid rgba(255,255,255,.55); }

@media (max-width: 920px){
  .links{ margin-left:0; flex-wrap:wrap; justify-content:center; width:100%; order:3 }
  .actions{ width:100%; justify-content:center; order:2 }
}
</style>
