<!-- src/components/BookingsPage.vue -->
<template>
  <section class="wrap">
    <header class="head">
      <h1>Bookings</h1>
      <div class="admin-bar">
        <router-link to="/" class="btn btn-ghost">← Back to Flights</router-link>
        <span v-if="isAdmin" class="badge">Admin View</span>
      </div>
    </header>

    <div class="card">
      <div class="table-scroller" role="region" aria-label="Bookings table">
        <table class="tbl">
          <thead>
            <tr>
              <th>PNR</th>
              <th>Flight</th>
              <th>Route</th>
              <th>Sched</th>
              <th>Pax</th>
              <th>Seats</th>
              <th>Total (KES)</th>
              <th>Passenger</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>

          <tbody>
            <tr v-for="b in bookings" :key="b.pnr">
              <td><strong>{{ b.pnr }}</strong></td>
              <td>{{ b.flightNo }} — {{ b.airline }}</td>
              <td>{{ b.origin }} → {{ b.destination }}</td>
              <td>{{ b.sched }}</td>
              <td>{{ b.pax }}</td>
              <td>{{ (b.seats||[]).join(', ') || '—' }}</td>
              <td>{{ Number(b.amount||0).toLocaleString() }}</td>
              <td>
                <template v-if="b.contact">
                  {{ fullName(b.contact) || '—' }}
                </template>
                <template v-else>—</template>
              </td>
              <td>
                <span
                  class="status"
                  :class="{ ok: b.status === 'CONFIRMED', bad: b.status === 'CANCELLED' }"
                >
                  {{ b.status || '—' }}
                </span>
              </td>

              <td class="actions">
                <router-link class="link" :to="{ name:'bookingDetails', params:{ id:b.pnr } }">View</router-link>

                <!-- Admin-only actions -->
                <template v-if="isAdmin">
                  <button
                    v-if="b.status !== 'CONFIRMED'"
                    class="btn small"
                    :disabled="savingId===b.pnr"
                    @click="confirmBooking(b)"
                    title="Mark booking as CONFIRMED"
                  >
                    {{ savingId===b.pnr && savingType==='confirm' ? 'Saving…' : 'Confirm' }}
                  </button>

                  <button
                    v-if="b.status !== 'CANCELLED'"
                    class="btn small btn-danger"
                    :disabled="savingId===b.pnr"
                    @click="declineBooking(b)"
                    title="Mark booking as CANCELLED"
                  >
                    {{ savingId===b.pnr && savingType==='decline' ? 'Saving…' : 'Decline' }}
                  </button>
                </template>
              </td>
            </tr>

            <tr v-if="!bookings.length && !loading">
              <td colspan="10" class="muted">No bookings yet.</td>
            </tr>
            <tr v-if="loading">
              <td colspan="10" class="muted">Loading…</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </section>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { useBookingsStore } from '@/stores/bookings'
import { AuthApi } from '@/services/api'

defineOptions({ name: 'BookingsPage' })

const store = useBookingsStore()
const { bookings } = storeToRefs(store)

const loading = ref(true)
const savingId = ref(null)
const savingType = ref(null) // 'confirm' | 'decline' | null
const isAdmin = ref(false)

// Resolve role from /profile (truth) with localStorage fallback
async function resolveIsAdmin() {
  try {
    const profile = await AuthApi.profile() // { id, name, email, role, ... }
    isAdmin.value = String(profile?.role || '').toLowerCase() === 'admin'
    // keep local cache in case of later refresh
    const cached = JSON.parse(localStorage.getItem('user') || 'null') || {}
    localStorage.setItem('user', JSON.stringify({ ...cached, role: profile?.role }))
  } catch {
    // fallback to localStorage if profile not reachable
    try {
      const u = JSON.parse(localStorage.getItem('user') || 'null')
      isAdmin.value = String(u?.role || '').toLowerCase() === 'admin'
    } catch { isAdmin.value = false }
  }
}

onMounted(async () => {
  try {
    await resolveIsAdmin()
    await store.fetch() // backend: admin → ALL, user → OWN
  } catch (e) {
    console.error('Failed to load bookings:', e?.message || e)
  } finally {
    loading.value = false
  }
})

function fullName(contact = {}) {
  const fn = [contact.firstName, contact.lastName].filter(Boolean).join(' ').trim()
  return fn || contact.name || ''
}

async function confirmBooking(b){
  if (!b?.pnr) return
  const ok = window.confirm(`Confirm booking ${b.pnr}?`)
  if (!ok) return
  savingId.value = b.pnr
  savingType.value = 'confirm'
  try{
    await store.updateBooking(b.pnr, { status: 'CONFIRMED' })
  } catch (e) {
    const msg =
      e?.message ||
      Object.entries(e?.errors || {}).map(([k,v]) => `${k}: ${[].concat(v).join(', ')}`).join('\n') ||
      'Update failed'
    alert(msg)
  } finally {
    savingId.value = null
    savingType.value = null
  }
}

async function declineBooking(b){
  if (!b?.pnr) return
  const ok = window.confirm(`Decline (cancel) booking ${b.pnr}?`)
  if (!ok) return
  savingId.value = b.pnr
  savingType.value = 'decline'
  try{
    await store.updateBooking(b.pnr, { status: 'CANCELLED' })
  } catch (e) {
    const msg =
      e?.message ||
      Object.entries(e?.errors || {}).map(([k,v]) => `${k}: ${[].concat(v).join(', ')}`).join('\n') ||
      'Update failed'
    alert(msg)
  } finally {
    savingId.value = null
    savingType.value = null
  }
}
</script>

<style scoped>
.wrap{max-width:1160px;margin:0 auto;padding:12px}
.head{display:flex;align-items:center;justify-content:space-between;gap:12px}
.admin-bar{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.badge{
  background:#eef6ff;color:#0b3d60;border:1px solid #c3d3e3;
  padding:4px 8px;border-radius:999px;font-weight:700;font-size:12px
}

.card{background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:12px;margin-top:12px}
.table-scroller{overflow:auto; max-height: calc(100vh - 200px); -webkit-overflow-scrolling:touch}
.tbl{ width:100%; border-collapse:collapse; min-width:900px }
th, td{ text-align:left; padding:10px; border-bottom:1px solid #eef2f6; font-size:14px; vertical-align:middle }
thead th{ position:sticky; top:0; background:#f8fafc; z-index:1; font-weight:800; border-bottom:1px solid #e5e7eb }

.link{ color:#0b3d60; font-weight:700; margin-right:8px }
.muted{ color:#64748b; text-align:center }
.btn{ background:#0b3d60;color:#fff;border:0;border-radius:10px;padding:8px 12px;cursor:pointer;font-weight:700 }
.btn-ghost{ background:transparent; color:#0b3d60; border:1px solid #c3d3e3 }
.small{ font-size:12px; padding:6px 10px }
.btn-danger{ background:#b91c1c }

.actions{ display:flex; align-items:center; gap:8px }

.status{ font-weight:800 }
.status.ok{ color:#065f46 }
.status.bad{ color:#b91c1c }
</style>
