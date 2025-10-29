<script setup>
import { computed, ref, watch } from 'vue'

/**
 * Props:
 * - rows: total rows in this aircraft section
 * - plusRows: rows that belong to the “Plus” cabin (e.g., 1–6)
 * - blocked: array of seat codes that cannot be selected (e.g., ['1B','1E'])
 * - taken: array of seat codes already taken
 * - modelValue: Two-way bound selection array (['2A','2C'])
 * - maxSelect: limit how many seats can be selected at once
 */
const props = defineProps({
  rows: { type: Number, default: 18 },
  plusRows: { type: Number, default: 6 },
  blocked: { type: Array, default: () => ['1B', '1E'] },
  taken: { type: Array, default: () => ['3C', '4D', '10A', '10F'] },
  modelValue: { type: Array, default: () => [] },
  maxSelect: { type: Number, default: 4 },
  title: { type: String, default: 'Plus Cabin Map' }
})
const emit = defineEmits(['update:modelValue'])

const seatLetters = ['A', 'B', 'C', 'D', 'E', 'F'] // 3 + aisle + 3 layout
const selected = ref(new Set(props.modelValue))

watch(
  () => props.modelValue,
  v => { selected.value = new Set(v) }
)

function seatCode(row, letter) {
  return `${row}${letter}`
}
function seatState(row, letter) {
  const code = seatCode(row, letter)
  if (props.blocked.includes(code)) return 'blocked'
  if (props.taken.includes(code)) return 'taken'
  if (selected.value.has(code)) return 'selected'
  return 'available'
}
function seatCabin(row) { return row <= props.plusRows ? 'plus' : 'economy' }

function toggleSeat(row, letter) {
  const code = seatCode(row, letter)
  const state = seatState(row, letter)
  if (state === 'blocked' || state === 'taken') return

  const next = new Set(selected.value)
  if (next.has(code)) next.delete(code)
  else {
    if (next.size >= props.maxSelect) return
    next.add(code)
  }
  selected.value = next
  emit('update:modelValue', Array.from(next))
}

const allSeats = computed(() => {
  const rows = []
  for (let r = 1; r <= props.rows; r++) {
    rows.push({
      row: r,
      cabin: seatCabin(r),
      isExit: r === props.plusRows + 4 || r === props.plusRows + 5
    })
  }
  return rows
})

function clearSelection() {
  selected.value = new Set()
  emit('update:modelValue', [])
}
</script>

<template>
  <div class="cabin-wrap">
    <div class="header">
      <h3>{{ title }}</h3>
      <div class="legend">
        <span class="chip plus">Plus</span>
        <span class="chip economy">Economy</span>
        <span class="chip available">Available</span>
        <span class="chip selected">Selected</span>
        <span class="chip taken">Taken</span>
        <span class="chip blocked">Blocked</span>
        <button class="clear" @click="clearSelection">Clear</button>
      </div>
    </div>

    <div class="fuselage">
      <div
        v-for="row in allSeats"
        :key="row.row"
        class="row"
        :class="[row.cabin, { exit: row.isExit }]"
      >
        <div class="row-num">{{ row.row }}</div>

        <!-- Left block A,B,C -->
        <div class="seats">
          <button
            v-for="L in seatLetters.slice(0,3)"
            :key="L"
            class="seat"
            :class="[seatState(row.row, L), row.cabin]"
            @click="toggleSeat(row.row, L)"
          >
            {{ L }}
          </button>
        </div>

        <div class="aisle" aria-hidden="true"></div>

        <!-- Right block D,E,F -->
        <div class="seats">
          <button
            v-for="L in seatLetters.slice(3)"
            :key="L"
            class="seat"
            :class="[seatState(row.row, L), row.cabin]"
            @click="toggleSeat(row.row, L)"
          >
            {{ L }}
          </button>
        </div>
      </div>

      <div class="nose"></div>
      <div class="tail"></div>
    </div>

    <div class="footer">
      <div class="sel">
        <strong>Selected:</strong>
        <span v-if="!selected.size">None</span>
        <span v-else>{{ Array.from(selected).sort().join(', ') }}</span>
      </div>
      <small class="hint">Max {{ maxSelect }} seat(s)</small>
    </div>
  </div>
</template>

<style scoped>
.cabin-wrap {
  background: #0a0f14;
  border-radius: 16px;
  padding: 16px;
  color: #e7f1f7;
  box-shadow: 0 10px 30px rgba(0,0,0,.35);
}
.header { display:flex; align-items:center; justify-content:space-between; gap: 12px; flex-wrap: wrap; }
.header h3 { margin: 0; font-weight: 800; }
.legend { display:flex; gap:8px; align-items:center; flex-wrap: wrap; }
.chip {
  font-size: 12px; padding: 4px 8px; border-radius: 999px;
  border: 1px solid rgba(255,255,255,.12); background: rgba(255,255,255,.06);
}
.chip.plus { border-color:#28c76f; }
.chip.economy { border-color:#39c; }
.chip.available { border-color:#a0aec0; }
.chip.selected { border-color:#ffd54f; }
.chip.taken { border-color:#ef5350; }
.chip.blocked { border-color:#b0bec5; text-decoration: line-through; opacity:.8; }
.clear {
  margin-left: 4px; background: transparent; color: #99e;
  border: 1px dashed #99e; border-radius: 10px; padding: 4px 10px; cursor:pointer;
}

.fuselage {
  position: relative;
  background: radial-gradient(120% 60% at 50% 50%, #0e1520, #090d12);
  border: 1px solid rgba(255,255,255,.08);
  border-radius: 22px;
  margin-top: 12px;
  padding: 18px 14px 28px;
  overflow: hidden;
}
.row {
  display:grid;
  grid-template-columns: 36px 1fr 24px 1fr;
  align-items:center;
  gap: 8px;
  padding: 6px 0;
  position:relative;
}
.row.exit::after {
  content: 'EXIT ROW';
  position:absolute; inset-inline:0; top:-2px;
  text-align:center; font-size:10px; letter-spacing:.2em;
  color:#ff8a65;
}
.row.plus { background: linear-gradient(to right, rgba(40,199,111,.08), rgba(40,199,111,.02)); }
.row.economy { background: linear-gradient(to right, rgba(51,153,204,.06), rgba(51,153,204,.02)); }
.row-num { text-align:center; font-weight:700; opacity:.7; }
.seats { display:grid; grid-template-columns: repeat(3, minmax(38px, 48px)); gap: 8px; }
.aisle { width: 24px; height: 100%; border-inline: 2px dashed rgba(255,255,255,.08); }
.seat {
  height: 44px; border-radius: 10px; border: 1px solid transparent;
  background: #111722; color: #e7f1f7; font-weight: 700;
  box-shadow: inset 0 1px 0 rgba(255,255,255,.06);
  cursor: pointer; transition: transform .12s ease, box-shadow .12s ease, border-color .12s ease;
}
.seat.plus { background: linear-gradient(180deg, #13231a, #0e1a14); }
.seat.economy { background: linear-gradient(180deg, #121a23, #0d141b); }
.seat.available:hover { transform: translateY(-2px); box-shadow: 0 6px 16px rgba(0,0,0,.3); }
.seat.selected { border-color: #ffd54f; box-shadow: 0 0 0 2px rgba(255,213,79,.25); }
.seat.taken { background: #2a2f3a; color: #99a; cursor:not-allowed; position:relative; }
.seat.taken::after { content:'×'; position:absolute; inset:0; display:grid; place-items:center; opacity:.45; font-size:20px; }
.seat.blocked { background: repeating-linear-gradient(45deg, #2b313a, #2b313a 6px, #232933 6px, #232933 12px); color:#99a; cursor:not-allowed; }
.nose, .tail { display:none; }

.footer { display:flex; justify-content:space-between; align-items:center; margin-top: 10px; }
.sel { display:flex; gap:6px; align-items:baseline; }
.hint { opacity:.7; }

@media (max-width: 720px){
  .row { grid-template-columns: 28px 1fr 18px 1fr; gap:6px; }
  .seats { grid-template-columns: repeat(3, minmax(32px, 40px)); gap:6px; }
  .seat { height: 40px; }
}
</style>
