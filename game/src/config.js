// Pancing Senja — config.js
// One job: every tunable number, species, spot, gear and day-part definition.
// Nothing here draws or updates; the other modules read these tables.

export const W = 1280;
export const H = 720;
export const WATER_Y = 312; // y where the water surface starts
export const PIER_X = 340; // pier deck ends here; the angler stands near it
export const CASTS_PER_DAY = 8;

// ---- Day parts: the sky, the light and which fish are awake ----
export const DAY_PARTS = [
  {
    id: 'pagi', name: 'Pagi',
    skyTop: '#ffe3a1', skyMid: '#ffb877', skyLow: '#8fc7dd',
    waterTop: '#4fa8a0', waterDeep: '#14586b',
    sun: { x: 1010, y: 120, r: 42, color: '#fff3c4' },
    light: 'rgba(255, 214, 130, 0.25)',
  },
  {
    id: 'siang', name: 'Siang',
    skyTop: '#7ec8ee', skyMid: '#a8dcf0', skyLow: '#d8f0e8',
    waterTop: '#3f9db8', waterDeep: '#0f4d6e',
    sun: { x: 640, y: 84, r: 46, color: '#fffbe0' },
    light: 'rgba(255, 255, 255, 0.18)',
  },
  {
    id: 'senja', name: 'Senja',
    skyTop: '#5a3d7a', skyMid: '#e2703a', skyLow: '#f7b267',
    waterTop: '#7a5a8f', waterDeep: '#2c1f4d',
    sun: { x: 250, y: 150, r: 52, color: '#ff9d5c' },
    light: 'rgba(255, 140, 80, 0.30)',
  },
];

// ---- Fishing spots: where you stand changes what bites ----
export const SPOTS = [
  {
    id: 'dermaga', name: 'Dermaga', key: '1',
    desc: 'Air tenang di samping dermaga. Seimbang.',
    species: ['nila', 'mujair', 'gurame'],
    biteRate: 1.0, depth: 1,
  },
  {
    id: 'rawa', name: 'Rawa', key: '2',
    desc: 'Rumpun eceng gondok. Lele suka bersembunyi di sini.',
    species: ['lele', 'gurame', 'nila'],
    biteRate: 1.15, depth: 1,
  },
  {
    id: 'dangkal', name: 'Dangkal', key: '3',
    desc: 'Air jernih setinggi lutut. Ikan kecil cepat menyambar.',
    species: ['nila', 'mujair'],
    biteRate: 1.35, depth: 0,
  },
  {
    id: 'dalam', name: 'Dalam', key: '4',
    desc: 'Air dalam dan gelap. Ikan besar dan langka di sini.',
    species: ['koi', 'gurame', 'arwana'],
    biteRate: 0.8, depth: 2,
  },
];

// ---- Species: looks, size, value, when and where they bite ----
// value: [min, max] rupiah for a fish at the middle of its weight range.
// rarity: 1 common .. 5 legendary; bait attraction multiplies the rare odds.
export const SPECIES = {
  nila: {
    name: 'Nila', rarity: 1, pattern: 'stripes',
    body: '#6f9e6a', belly: '#d7e8c2', fin: '#4c7a48', tail: '#5d8a58',
    minKg: 0.3, maxKg: 0.9, value: [8000, 15000],
    times: ['pagi', 'siang', 'senja'], depths: [0, 1, 2],
    len: 52, fight: 1.0, desc: 'Ikan sejuta umat. Mudah ditangkap.',
  },
  mujair: {
    name: 'Mujair', rarity: 1, pattern: 'plain',
    body: '#9aa5a0', belly: '#e8ece4', fin: '#6f7d76', tail: '#7d8a83',
    minKg: 0.2, maxKg: 0.6, value: [6000, 12000],
    times: ['pagi', 'siang', 'senja'], depths: [0, 1],
    len: 44, fight: 0.8, desc: 'Lincah dan cepat menyambar umpan.',
  },
  lele: {
    name: 'Lele', rarity: 2, pattern: 'whiskers',
    body: '#4a4a52', belly: '#8d8d96', fin: '#33333a', tail: '#3d3d44',
    minKg: 0.5, maxKg: 1.8, value: [10000, 22000],
    times: ['pagi', 'senja'], depths: [1, 2],
    len: 66, fight: 1.3, desc: 'Berkumis, kuat, suka bersembunyi di rawa.',
  },
  gurame: {
    name: 'Gurame', rarity: 3, pattern: 'scales',
    body: '#b98a4a', belly: '#e8c98f', fin: '#8a6534', tail: '#a37a42',
    minKg: 0.8, maxKg: 2.4, value: [25000, 48000],
    times: ['pagi', 'siang', 'senja'], depths: [1, 2],
    len: 78, fight: 1.6, desc: 'Besar dan tenang, tapi sekali lari sulit dihentikan.',
  },
  koi: {
    name: 'Koi', rarity: 4, pattern: 'patches',
    body: '#e86a2c', belly: '#f7e3c8', fin: '#f2f2f2', tail: '#e8e8e8',
    minKg: 0.6, maxKg: 1.6, value: [40000, 85000],
    times: ['pagi', 'siang'], depths: [1, 2],
    len: 62, fight: 1.4, desc: 'Cantik dan mahal. Hanya di air dalam.',
  },
  arwana: {
    name: 'Arwana', rarity: 5, pattern: 'gold',
    body: '#d4a017', belly: '#f7e08a', fin: '#b8860b', tail: '#c9962e',
    minKg: 1.2, maxKg: 3.2, value: [150000, 320000],
    times: ['senja'], depths: [2],
    len: 92, fight: 2.2, desc: 'Legenda senja. Hanya di air dalam saat matahari terbenam.',
  },
};

// ---- Gear: bought in the shop with the day's earnings ----
// Rod power stretches the cast; line strength raises the snap limit;
// bait attraction lifts the odds of rare species.
export const RODS = [
  { id: 'bambu', name: 'Joran Bambu', price: 0, power: 1.0, strength: 1.0, desc: 'Warisan kakek. Pendek, lentur, setia.' },
  { id: 'fiber', name: 'Joran Fiber', price: 35000, power: 1.35, strength: 1.45, desc: 'Lebih jauh lemparannya, lebih kuat tarikannya.' },
  { id: 'karbon', name: 'Joran Karbon', price: 95000, power: 1.7, strength: 2.1, desc: 'Ringan dan kaku. Untuk ikan yang tak kenal ampun.' },
];
export const LINES = [
  { id: 'nilon', name: 'Senar Nilon', price: 0, strength: 1.0, desc: 'Senar biasa. Jangan paksa saat ikan besar lari.' },
  { id: 'pe', name: 'Senar PE', price: 28000, strength: 1.7, desc: 'Jalinan kuat. Tahan sentakan Arwana.' },
];
export const BAITS = [
  { id: 'cacing', name: 'Cacing', price: 0, attract: 1.0, desc: 'Umpan sejuta umat.' },
  { id: 'udang', name: 'Udang', price: 12000, attract: 1.6, desc: 'Aromanya memanggil ikan dari jauh.' },
  { id: 'pelet', name: 'Pelet Spesial', price: 30000, attract: 2.4, desc: 'Racikan toko. Ikan langka tak bisa menolak.' },
];

// ---- Fight tuning ----
export const FIGHT = {
  reelGain: 0.55, // tension per second while holding reel
  relaxLoss: 0.5, // tension per second while not reeling
  greenLow: 0.25, greenHigh: 0.75, // the safe tension band
  snapAt: 0.88, // tension above this starts snapping the line
  snapTime: 0.7, // seconds over snapAt before the line breaks
  slackAt: 0.12, // tension below this while the fish runs lets it escape
  slackTime: 1.3,
  reelSpeed: 15, // distance per second reeled in while in the green
  runChance: 0.55, // chance a run starts each second of the fight
  runLength: [0.8, 1.6],
  runTension: 0.5, // tension per second added while the fish runs
  runDistance: 9, // distance per second gained by a running fish
};

// ---- Misc ----
export const BITE_WINDOW = 1.25; // seconds to strike after the bobber dips
export const WAIT_MIN = 2.5; // seconds before the first nibble can come
export const WAIT_MAX = 7.0;
export const START_MONEY = 0;

export function rupiah(n) {
  return 'Rp ' + Math.round(n).toLocaleString('id-ID');
}
export function kgString(kg) {
  return kg.toFixed(1).replace('.', ',') + ' kg';
}
