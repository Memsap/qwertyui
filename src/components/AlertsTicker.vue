<!-- src/components/AlertTicker.vue -->
<template>
  <div
    class="ticker"
    :class="[
      'variant-' + variant,
      { 'has-alerts': showing, 'hover-pause': pauseOnHover, 'is-disabled': !enabled }
    ]"
    role="status"
    :aria-live="showing ? 'polite' : 'off'"
    aria-atomic="true"
  >
    <!-- Admin controls -->
    <div v-if="isAdmin" class="admin-bar" aria-label="Ticker admin controls">
      <button class="btn small" type="button" @click="onUpdateClick" title="Update alerts">
        ⟳ Update
      </button>
      <button class="btn small btn-ghost" type="button" @click="toggleEnabled" :aria-pressed="enabled">
        {{ enabled ? 'Turn Off' : 'Turn On' }}
      </button>
    </div>

    <!-- Scrolling lane -->
    <div v-if="showing" class="mask">
      <!-- duplicate group for seamless loop -->
      <div class="lane" :style="laneStyle">
        <div class="group" v-for="n in 2" :key="n">
          <div class="item" v-for="(a, i) in alerts" :key="`${n}-${i}`">
            <span v-if="icon" class="icon" aria-hidden="true">{{ icon }}</span>
            <span class="text">{{ a }}</span>
            <span v-if="i < alerts.length - 1" class="sep" aria-hidden="true">{{ separator }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Empty / disabled states -->
    <div v-else class="empty">
      <span v-if="enabled">No active alerts.</span>
      <span v-else>Alerts are paused.</span>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  alerts:       { type: Array,  default: () => [] },
  icon:         { type: String, default: '⚠️' },   // leading icon
  separator:    { type: String, default: '|' },    // between items
  duration:     { type: Number, default: 18 },     // seconds per full loop
  pauseOnHover: { type: Boolean, default: true },
  variant:      { type: String, default: 'warn' }, // 'warn' | 'info' | 'error' | 'ok'
  isAdmin:      { type: Boolean, default: false }, // show admin toolbar
  enabled:      { type: Boolean, default: true },  // global on/off
})

const emit = defineEmits([
  'update-click',      // admin clicked "Update"
  'update:enabled',    // v-model support for enabled
  'toggled',           // convenience event with new enabled boolean
])

const hasAlerts = computed(() => Array.isArray(props.alerts) && props.alerts.length > 0)
const showing   = computed(() => props.enabled && hasAlerts.value)
const laneStyle = computed(() => ({ '--dur': `${Math.max(6, props.duration)}s` }))

function onUpdateClick(){
  emit('update-click')
}

function toggleEnabled(){
  const next = !props.enabled
  emit('update:enabled', next) // v-model
  emit('toggled', next)
}
</script>

<style scoped>
.ticker{
  position: relative;
  border:1px solid var(--c-border,#fed7aa);
  background: var(--c-bg,#fff7ed);
  color: var(--c-fg,#9a3412);
  padding:8px 10px;
  border-radius:10px;
  font-size:14px;
  line-height:1.4;
}

/* Variants */
.variant-warn { --c-bg:#fff7ed; --c-border:#fed7aa; --c-fg:#9a3412; }
.variant-info { --c-bg:#e0f2fe; --c-border:#bae6fd; --c-fg:#075985; }
.variant-error{ --c-bg:#fef2f2; --c-border:#fecaca; --c-fg:#991b1b; }
.variant-ok   { --c-bg:#ecfdf5; --c-border:#a7f3d0; --c-fg:#065f46; }

.mask{
  overflow:hidden;
  border-radius:inherit;
}

/* Scrolling behavior */
.lane{
  display:flex;
  width:max-content;
  animation: scroll var(--dur) linear infinite;
  will-change: transform;
}
.group{ display:flex; }
@keyframes scroll {
  0%   { transform: translateX(0); }
  100% { transform: translateX(-50%); } /* because content is duplicated */
}
.hover-pause .lane:hover{ animation-play-state: paused; }

/* Admin toolbar */
.admin-bar{
  display:flex;
  gap:8px;
  margin-bottom:8px;
}
.btn{
  background:#0b3d60;
  color:#fff;
  border:0;
  border-radius:10px;
  padding:6px 10px;
  cursor:pointer;
  font-weight:700;
  box-shadow:0 2px 8px rgba(0,0,0,.10);
  transition:transform .12s ease, box-shadow .12s ease, background .12s ease;
}
.btn:hover{ transform:translateY(-1px); box-shadow:0 6px 12px rgba(0,0,0,.14) }
.btn-ghost{ background:transparent; color:#0b3d60; border:1px solid #c3d3e3 }
.small{ font-size:12px; padding:6px 10px; }

.item{
  display:inline-flex;
  align-items:center;
  gap:8px;
  padding:8px 10px;
  white-space:nowrap;
}
.sep{ opacity:.6; margin:0 6px; }

.empty{
  display:flex; align-items:center; justify-content:center;
  min-height: 42px;
  opacity:.8;
}
.is-disabled{ opacity:.8; filter: grayscale(.1); }
</style>


