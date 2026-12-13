// Pancing Senja — render.js
// One job: the interface that stays out of the water — the top bar,
// the spot and gear panels, the meters, the banners, the title screen,
// the day summary and the shop. World painting lives in world.js.

import { W, H, WATER_Y, SPOTS, SPECIES, FIGHT, CASTS_PER_DAY, rupiah, kgString } from './config.js';
import { spotOf, timeOf, gearOf, dayValue, dayCaught } from './fishing.js';
import { shopItems, catchLog, bestCatch } from './shop.js';
import { drawFish } from './fish.js';

const PANEL = 'rgba(12, 24, 34, 0.82)';
const PANEL_EDGE = 'rgba(255, 255, 255, 0.16)';
const INK = '#f4efe4';
const MUTED = '#b8c4c4';

function panel(ctx, x, y, w, h, r = 12) {
  ctx.fillStyle = PANEL;
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
  ctx.stroke();
}

function text(ctx, s, x, y, size, color = INK, weight = '600', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

// ---- Top bar ----

export function drawTopBar(ctx, state) {
  ctx.fillStyle = 'rgba(10, 20, 30, 0.78)';
  ctx.fillRect(0, 0, W, 46);
  const part = timeOf(state);
  text(ctx, `HARI ${state.day}`, 18, 30, 18, '#ffd98a', '800');
  text(ctx, part.name.toUpperCase(), 118, 30, 18, INK, '700');
  text(ctx, spotOf(state).name, 210, 30, 16, MUTED);
  text(ctx, `Tangkapan: ${dayCaught(state)}`, 560, 30, 16, INK, '700', 'left');
  text(ctx, `Nilai hari ini: ${rupiah(dayValue(state))}`, 700, 30, 16, '#8fe3a0', '700');
  text(ctx, `Dompet: ${rupiah(state.money)}`, 950, 30, 16, '#ffd98a', '700');
  text(ctx, `Lemparan: ${state.castsLeft}/${CASTS_PER_DAY}`, 1262, 30, 16, state.castsLeft <= 2 ? '#ff9d7a' : MUTED, '700', 'right');
}

// ---- Left panel: spots + gear ----

export function drawSidePanel(ctx, state) {
  panel(ctx, 14, 60, 218, 300);
  text(ctx, 'TEMPAT MEMANCING', 30, 88, 13, '#ffd98a', '800');
  state.spotRects = [];
  SPOTS.forEach((s, i) => {
    const y = 100 + i * 46;
    const active = s.id === state.spotId;
    ctx.fillStyle = active ? 'rgba(255, 217, 138, 0.22)' : 'rgba(255,255,255,0.06)';
    ctx.beginPath();
    ctx.roundRect(26, y, 194, 38, 8);
    ctx.fill();
    if (active) {
      ctx.strokeStyle = '#ffd98a';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    text(ctx, `${s.key}. ${s.name}`, 38, y + 24, 15, active ? '#ffd98a' : INK, '700');
    state.spotRects.push({ x: 26, y, w: 194, h: 38, spot: s.id });
  });
  text(ctx, 'PERALATAN', 30, 300, 13, '#ffd98a', '800');
  const g = gearOf(state);
  text(ctx, `Joran: ${g.rod.name}`, 30, 322, 13, MUTED);
  text(ctx, `Senar: ${g.line.name}`, 30, 340, 13, MUTED);

  // Bait + shop hint, tucked under the gear list.
  panel(ctx, 14, 372, 218, 92);
  text(ctx, 'UMPAN', 30, 398, 13, '#ffd98a', '800');
  text(ctx, g.bait.name, 30, 420, 15, INK, '700');
  text(ctx, 'Toko dibuka di akhir hari', 30, 444, 12, MUTED);
}

// ---- Meters ----

export function drawPowerMeter(ctx, state) {
  if (state.phase !== 'aim') return;
  const x = 420, y = 640, w = 440, h = 20;
  panel(ctx, x - 12, y - 34, w + 24, 62);
  text(ctx, 'KEKUATAN LEMPARAN — lepas SPASI untuk melempar', x, y - 12, 13, '#ffd98a', '700');
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 6);
  ctx.fill();
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, '#7ec850');
  g.addColorStop(0.6, '#ffd23e');
  g.addColorStop(1, '#e2483a');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(x, y, w * state.power, h, 6);
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + w * state.power - 2, y - 3, 4, h + 6);
}

export function drawTensionMeter(ctx, state) {
  if (state.phase !== 'fight' || !state.fish) return;
  const f = state.fish;
  const x = 1210, y = 180, w = 34, h = 300;
  panel(ctx, x - 44, y - 44, 112, h + 88);
  text(ctx, 'TEGANGAN', x + 13, y - 20, 12, '#ffd98a', '800', 'center');
  // Green safe zone.
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 6);
  ctx.fill();
  const gy = y + h * (1 - FIGHT.greenHigh);
  const gh = h * (FIGHT.greenHigh - FIGHT.greenLow);
  ctx.fillStyle = 'rgba(126, 200, 80, 0.55)';
  ctx.fillRect(x, gy, w, gh);
  // Red snap zone at the top.
  ctx.fillStyle = 'rgba(226, 72, 58, 0.55)';
  ctx.fillRect(x, y, w, h * 0.12);
  // The needle.
  const ny = y + h * (1 - f.tension);
  ctx.fillStyle = f.tension > 0.85 ? '#ff5a48' : '#fff';
  ctx.beginPath();
  ctx.moveTo(x - 8, ny);
  ctx.lineTo(x + w + 8, ny);
  ctx.lineTo(x + w + 8, ny + 5);
  ctx.lineTo(x - 8, ny + 5);
  ctx.closePath();
  ctx.fill();
  // Distance to the fish.
  const prog = 1 - f.distance / f.startDistance;
  text(ctx, `Jarak ${Math.max(0, Math.ceil(f.distance))} m`, x + 17, y + h + 24, 12, INK, '700', 'center');
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.beginPath();
  ctx.roundRect(x - 30, y + h + 34, w + 60, 10, 5);
  ctx.fill();
  ctx.fillStyle = '#8fe3a0';
  ctx.beginPath();
  ctx.roundRect(x - 30, y + h + 34, (w + 60) * prog, 10, 5);
  ctx.fill();
  if (f.tell) text(ctx, f.tell, 640, 120, 20, '#ffb347', '800', 'center');
}

// ---- Prompts, banners, messages ----

export function drawPrompt(ctx, state) {
  if (state.screen !== 'play' || state.banner) return;
  let s = '';
  if (state.phase === 'idle') s = 'SPASI / klik: lempar umpan    •    1–4: ganti tempat';
  else if (state.phase === 'aim') s = 'Lepas SPASI / klik untuk melempar';
  else if (state.phase === 'wait') s = 'Menunggu… jangan berkedip. Pelampung akan tenggelam saat ikan menyambar.';
  else if (state.phase === 'bite') s = 'STRIKE!  Tekan SPASI / klik SEKARANG!';
  else if (state.phase === 'fight') s = 'Tahan SPASI / klik untuk menggulung — lepas saat tegangan memerah!';
  if (!s) return;
  ctx.font = '800 16px system-ui, -apple-system, "Segoe UI", sans-serif';
  const w = ctx.measureText(s).width + 44;
  panel(ctx, (W - w) / 2, H - 56, w, 38, 19);
  text(ctx, s, W / 2, H - 30, 16, state.phase === 'bite' ? '#ffcf5c' : INK, '800', 'center');
}

export function drawBanner(ctx, state) {
  const b = state.banner;
  if (!b) return;
  const w = 560, h = b.kind === 'catch' ? 196 : 150;
  const x = (W - w) / 2, y = 140;
  const pop = 1 + Math.max(0, b.timer - 2.2) * 0.06;
  ctx.save();
  ctx.translate(W / 2, y + h / 2);
  ctx.scale(pop, pop);
  ctx.translate(-W / 2, -(y + h / 2));
  panel(ctx, x, y, w, h, 16);
  text(ctx, b.title, W / 2, y + 50, 30, b.kind === 'catch' ? '#8fe3a0' : '#ff9d7a', '800', 'center');
  if (b.kind === 'catch' && b.species) {
    drawFish(ctx, b.species, W / 2, y + 96, 72, 0.5, 1, false);
  }
  const linesY = b.kind === 'catch' ? y + 140 : y + 92;
  for (const [i, line] of b.lines.entries()) {
    text(ctx, line, W / 2, linesY + i * 26, 17, INK, '600', 'center');
  }
  if (b.kind === 'catch') {
    text(ctx, `Tangkapan hari ini: ${dayCaught(state)}  •  ${rupiah(dayValue(state))}`, W / 2, y + 172, 14, MUTED, '600', 'center');
  }
  ctx.restore();
}

export function drawMessage(ctx, state) {
  if (!state.message || state.phase === 'bite') return;
  ctx.font = '600 16px system-ui, -apple-system, "Segoe UI", sans-serif';
  const w = ctx.measureText(state.message).width + 36;
  ctx.fillStyle = 'rgba(10, 20, 30, 0.55)';
  ctx.beginPath();
  ctx.roundRect((W - w) / 2, 78, w, 32, 16);
  ctx.fill();
  text(ctx, state.message, 640, 100, 16, 'rgba(244, 239, 228, 0.95)', '600', 'center');
}

// ---- The hooked fish, on the line at the surface ----

export function drawHookedFish(ctx, state, t) {
  const f = state.fish;
  if (!f || state.phase !== 'fight') return;
  const b = state.bobber;
  const thrash = f.thrash > 0 ? Math.sin(t * 22) * 8 : Math.sin(t * 4) * 2;
  const fx = b.x + 26;
  const fy = b.y + 14 + thrash * 0.4;
  drawFish(ctx, f.species, fx, fy, SPECIES[f.species].len * 1.15, t, 1, false);
  // A ring where it breaks the surface.
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(fx, b.y + 8, 34 + Math.sin(t * 9) * 5, 9, 0, 0, Math.PI * 2);
  ctx.stroke();
}

// ---- Title screen ----

export function drawTitle(ctx, state, t) {
  ctx.fillStyle = 'rgba(8, 16, 26, 0.45)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'PANCING SENJA', W / 2, 210, 84, '#ffe9b0', '800', 'center');
  text(ctx, 'Memancing di tepi danau saat matahari turun — baca airnya, jaga senarmu.', W / 2, 256, 20, INK, '600', 'center');
  const bob = Math.sin(t * 2) * 4;
  panel(ctx, W / 2 - 210, 300 + bob, 420, 58, 14);
  text(ctx, 'Klik atau tekan SPASI untuk mulai', W / 2, 336 + bob, 20, '#ffd98a', '800', 'center');
  panel(ctx, W / 2 - 330, 400, 660, 150, 14);
  const lines = [
    '1–4  Pilih tempat: Dermaga, Rawa, Dangkal, Dalam — tiap tempat ikannya beda.',
    'SPASI  Tahan untuk mengisi kekuatan, lepas untuk melempar.',
    'SPASI  Saat pelampung tenggelam — STRIKE! Lalu tahan untuk menggulung,',
    '        lepas saat tegangan memerah. Terlalu tegang: senar putus. Terlalu kendur: lepas.',
    'T  Buka toko di akhir hari. Beli joran, senar, dan umpan dari hasil tangkapanmu.',
  ];
  lines.forEach((l, i) => text(ctx, l, W / 2, 430 + i * 24, 15, MUTED, '600', 'center'));
  text(ctx, 'M  bisu   •   Setiap hari 8 lemparan — Pagi, Siang, lalu Senja.', W / 2, 590, 14, MUTED, '600', 'center');
}

// ---- Day summary + shop ----

export function drawSummary(ctx, state) {
  ctx.fillStyle = 'rgba(8, 16, 26, 0.6)';
  ctx.fillRect(0, 0, W, H);
  const x = 190, y = 50, w = 900, h = 620;
  panel(ctx, x, y, w, h, 18);
  text(ctx, `LAPORAN HARI ${state.day}`, x + 36, y + 48, 30, '#ffd98a', '800');
  text(ctx, 'Hasil memancingmu hari ini:', x + 36, y + 76, 16, MUTED);
  const log = catchLog(state);
  const best = bestCatch(state);
  const shown = log.length > 4 ? log.slice(0, 3) : log.slice(0, 4);
  const listH = 160;
  panel(ctx, x + 36, y + 96, w - 72, listH, 10);
  if (log.length === 0) {
    text(ctx, 'Belum ada ikan hari ini. Danau masih menyimpan rahasianya.', x + 56, y + 150, 16, MUTED);
  } else {
    text(ctx, 'IKAN', x + 56, y + 122, 13, '#ffd98a', '800');
    text(ctx, 'BERAT', x + 420, y + 122, 13, '#ffd98a', '800');
    text(ctx, 'NILAI', x + 560, y + 122, 13, '#ffd98a', '800', 'right');
    shown.forEach((c, i) => {
      const yy = y + 150 + i * 28;
      drawFish(ctx, c.species, x + 66, yy - 4, 28, 0.5, 1, false);
      text(ctx, SPECIES[c.species].name, x + 92, yy + 5, 15, INK, '700');
      text(ctx, kgString(c.kg), x + 420, yy + 5, 15, INK);
      text(ctx, rupiah(c.value), x + 560, yy + 5, 15, '#8fe3a0', '700', 'right');
    });
    if (log.length > 4) text(ctx, `…dan ${log.length - 3} tangkapan lagi`, x + 56, y + 150 + 3 * 28, 14, MUTED);
  }
  text(ctx, `Total tangkapan: ${dayCaught(state)} ekor   •   Nilai hari ini: ${rupiah(dayValue(state))}`, x + 36, y + 292, 19, INK, '800');
  const bestLine = best
    ? `Ikan terbaik: ${SPECIES[best.species].name} — ${kgString(best.kg)} — ${rupiah(best.value)}   •   Dompet: ${rupiah(state.money)}`
    : `Dompetmu sekarang: ${rupiah(state.money)}`;
  text(ctx, bestLine, x + 36, y + 320, 16, '#ffd98a', '700');

  // The shop, on the same screen: the day's worth becomes gear.
  const sy = y + 348;
  text(ctx, 'TOKO — beli perlengkapan untuk hari esok', x + 36, sy, 16, '#ffd98a', '800');
  state.shopRects = [];
  const groups = shopItems(state);
  groups.forEach((g, gi) => {
    const gy = sy + 20 + gi * 58;
    text(ctx, g.title, x + 36, gy + 20, 14, MUTED, '800');
    g.items.forEach((item, ii) => {
      const ix = x + 130 + ii * 240;
      const owned = item.owned;
      const equipped = item.equipped;
      ctx.fillStyle = equipped ? 'rgba(143, 227, 160, 0.22)' : owned ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.04)';
      ctx.beginPath();
      ctx.roundRect(ix, gy, 224, 48, 10);
      ctx.fill();
      ctx.strokeStyle = equipped ? '#8fe3a0' : PANEL_EDGE;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      text(ctx, item.name, ix + 12, gy + 19, 14, INK, '700');
      const tag = equipped ? 'DIPAKAI' : owned ? 'Dimiliki — klik untuk pakai' : rupiah(item.price);
      text(ctx, tag, ix + 12, gy + 38, 12, equipped ? '#8fe3a0' : MUTED);
      state.shopRects.push({ x: ix, y: gy, w: 224, h: 48, group: g.id, item: item.id });
    });
  });
  text(ctx, 'ENTER / klik “Hari Berikutnya” untuk lanjut ke hari esok', x + 36, y + h - 28, 14, MUTED, '600');
  // Next-day button.
  ctx.fillStyle = '#c96f2e';
  ctx.beginPath();
  ctx.roundRect(x + w - 260, y + h - 56, 224, 40, 10);
  ctx.fill();
  text(ctx, 'Hari Berikutnya →', x + w - 148, y + h - 30, 16, '#fff', '800', 'center');
  state.nextDayRect = { x: x + w - 260, y: y + h - 56, w: 224, h: 40 };
}
