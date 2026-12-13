// Pancing Senja — shop.js
// One job: the shop and the catch log — what the day was worth, and
// what the earnings buy. Buying is a pure state change; render.js
// paints the panels, input.js routes the clicks.

import { RODS, LINES, BAITS, rupiah } from './config.js';

// Every buyable item, grouped, with its current state for this player.
export function shopItems(state) {
  const groups = [
    {
      id: 'rod', title: 'Joran',
      items: RODS.map((r) => ({
        ...r, owned: state.owned.rods.includes(r.id),
        equipped: state.gear.rod === r.id,
      })),
    },
    {
      id: 'line', title: 'Senar',
      items: LINES.map((l) => ({
        ...l, owned: state.owned.lines.includes(l.id),
        equipped: state.gear.line === l.id,
      })),
    },
    {
      id: 'bait', title: 'Umpan',
      items: BAITS.map((b) => ({
        ...b, owned: state.owned.baits.includes(b.id),
        equipped: state.gear.bait === b.id,
      })),
    },
  ];
  return groups;
}

// Buy an item (or equip it if already owned). Returns a message for the HUD.
export function buyOrEquip(state, groupId, itemId) {
  const groups = { rod: RODS, line: LINES, bait: BAITS };
  const ownedKey = { rod: 'rods', line: 'lines', bait: 'baits' }[groupId];
  const gearKey = { rod: 'rod', line: 'line', bait: 'bait' }[groupId];
  const table = groups[groupId];
  if (!table) return 'Kelompok barang tidak dikenal.';
  const item = table.find((i) => i.id === itemId);
  if (!item) return 'Barang tidak ditemukan.';
  if (state.owned[ownedKey].includes(item.id)) {
    state.gear[gearKey] = item.id;
    return `${item.name} dipakai.`;
  }
  if (state.money < item.price) {
    return `Uangmu belum cukup untuk ${item.name} (${rupiah(item.price)}).`;
  }
  state.money -= item.price;
  state.owned[ownedKey].push(item.id);
  state.gear[gearKey] = item.id;
  return `${item.name} dibeli dan dipakai!`;
}

// The catch log, newest first, for the summary panel.
export function catchLog(state) {
  return [...state.log].reverse();
}

// The day's best catch, or null when nothing was caught yet.
export function bestCatch(state) {
  if (state.log.length === 0) return null;
  return state.log.reduce((best, c) => (c.value > best.value ? c : best), state.log[0]);
}
