// The second island: hills, a mountain, its roads and the two big bridges. Only shapes and heights here, no graphics.
const SEA = -1.6;
export const EAST = { x: 960, z: -240, hx: 360, hz: 360, r: 130 };
export const AIR = { x0: 690, x1: 1248, z0: 18, z1: 60 }; // the long runway
export const PEAK = { x: 1015, z: -425, y: 92 };
export const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const round = (I, x, z) => { const qx = Math.abs(x - I.x) - I.hx + I.r, qz = Math.abs(z - I.z) - I.hz + I.r; return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - I.r; };
export const eastShore = (x, z) => round(EAST, x, z);

/* ---------- bridges: x from, x to, z ---------- */
export const BRIDGES = [-80, -400].map((z) => ({ x0: 345, x1: 657, z, H: 9.5 }));
const RISE = 88;
export const deckAt = (b, x) => b.H * Math.min(smooth(b.x0, b.x0 + RISE, x), smooth(b.x1, b.x1 - RISE, x));
export const TOWERS = [432, 570], TOP = 45;
export function ropeAt(b, x) { const [A, B] = TOWERS, side = (t) => .8 + (TOP - .8) * (t * t * .55 + t * .45); if (x < A) return side((x - b.x0) / (A - b.x0)); if (x > B) return side((b.x1 - x) / (b.x1 - B)); const t = (x - (A + B) / 2) / ((B - A) / 2); return 13.5 + (TOP - 13.5) * t * t; } // height of the big cables

/* ---------- roads: x, z, height. A smooth curve runs through these points ---------- */
const PATHS = {
  south: [[651, -80, 0], [676, -82, 0], [704, -96, 0], [736, -122, 0], [780, -128, 0], [870, -128, 0], [960, -128, 0], [1050, -128, 0], [1130, -128, 0], [1196, -140, 0], [1240, -180, 1], [1256, -235, 3], [1257, -300, 4], [1250, -380, 6], [1225, -460, 7], [1165, -512, 7], [1080, -536, 5], [960, -540, 4], [850, -530, 4], [768, -496, 3], [712, -440, 1], [682, -406, 0], [651, -400, 0]],
  west: [[704, -96, 0], [706, -140, 0], [706, -200, 0], [706, -270, 0], [706, -330, 0], [708, -385, .5], [712, -440, 1]],
  summit: [[1257, -300, 4], [1232, -300, 5], [1195, -297, 10], [1130, -296, 19], [1060, -303, 28], [990, -320, 37], [935, -360, 46], [913, -418, 55], [932, -474, 63], [988, -505, 70], [1048, -490, 77], [1076, -442, 83], [1056, -402, 88], [1018, -398, 91], [1008, -420, 92]],
};
function curve(P, step = 5) { // evenly spaced points with a height and a direction
  const out = [], at = (k) => P[Math.min(P.length - 1, Math.max(0, k))]; for (let k = 0; k < P.length - 1; k++) { const [a, b, c, d] = [at(k - 1), at(k), at(k + 1), at(k + 2)], n = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / step)); for (let q = 0; q < n; q++) { const t = q / n, m = (j) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); out.push({ x: m(0), z: m(1), y: Math.max(0, m(2)) }); } } const e = P[P.length - 1]; out.push({ x: e[0], z: e[1], y: e[2] });
  out.forEach((p, k) => { const a = out[Math.max(0, k - 1)], b = out[Math.min(out.length - 1, k + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; p.dx = (b.x - a.x) / l; p.dz = (b.z - a.z) / l; p.up = (b.y - a.y) / l; }); return out;
}
export const ROADS = Object.entries(PATHS).map(([name, p]) => ({ name, pts: curve(p) }));
/* the sledge run: from the top station of the cable cars, over the road, down to the lower station */
export const PISTE = curve([[994, -431, 95], [978, -434, 87.5], [962, -436, 78.5], [948, -436, 70.5], [938, -435.4, 65], [930, -434.5, 61.2], [922, -432.6, 58.4], [914, -430, 57], [898, -422, 53], [880, -411, 48], [858, -396, 42], [838, -380, 34], [818, -367, 24], [798, -358, 13], [778, -353, 4.5], [758, -349, .8], [738, -347, .2]]), run = new Map();
export const pisteGap = (x, z) => { let d = 1e9; for (const p of PISTE) d = Math.min(d, (p.x - x) ** 2 + (p.z - z) ** 2); return Math.sqrt(d); };
export const LIP = { ...PISTE.reduce((a, p) => (Math.hypot(p.x - 846, p.z + 387) < Math.hypot(a.x - 846, a.z + 387) ? p : a)), long: 14, wide: 4.5, high: 3.8 }; // the big jump: where its edge is
export const gapTo = (x, z) => { let best = 1e9; for (const r of ROADS) for (const p of r.pts) { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < best) best = d; } return Math.sqrt(best); }; // metres to the middle of the nearest road. Slow: only for building the map

/* ---------- ground: worked out once every 6 metres, then read from the list ---------- */
export const G = 6, X0 = 516, Z0 = -684, NX = 149, NZ = 149, HIGH = new Float32Array(NX * NZ), NEARBY = new Float32Array(NX * NZ).fill(999); // NEARBY: metres to a road
const LEVEL = [[660, 1278, -152, 84], [650, 786, -340, -100]]; // flat land: airport, village
export const PLATE = { x0: 714, x1: 780, z0: -300, z1: -234, y: .15 }; // the petrol station stands on this
const hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = smooth(0, 1, x - i), v = smooth(0, 1, z - j); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };
const CRAGS = [[838, -438, 62, 74], [1160, -408, 74, 82], [1100, -352, 34, 44], [872, -330, 30, 62], [1010, -250, 26, 70]]; // rocky peaks: x, z, height, width
const hills = (x, z) => { const d = eastShore(x, z), r = Math.hypot(x - PEAK.x, z - PEAK.z), rough = noise(x / 34, z / 34) * .6 + noise(x / 15, z / 15) * .4; let flat = 1; for (const [a, b, c, e] of LEVEL) flat = Math.min(flat, smooth(0, 46, Math.max(a - x, x - b, c - z, z - e))); const peak = 104 * Math.exp(-((r / 122) ** 2)) * (1 + (rough - .5) * .34 * smooth(20, 70, r)), rocks = CRAGS.reduce((s, [a, b, h, w]) => { const q = Math.hypot(x - a, z - b) / w; return Math.max(s, h * Math.max(0, 1 - q) ** 1.25 * (.72 + .56 * noise(x / 21 + a, z / 21) + .2 * noise(x / 8, z / 8 + b))); }, 0); return (Math.min(peak, PEAK.y + (peak - PEAK.y) * .12) + rocks + (2 + 11 * noise(x / 90 + 7, z / 90) + 3 * rough) * smooth(200, 90, Math.abs(r - 150) * .4 + 80)) * smooth(-40, -120, d) * flat; };
{ const samples = ROADS.flatMap((r) => r.pts.filter((_, k) => k % 2 === 0)), bed = new Float32Array(NX * NZ); // nearest road for every spot, only looking close to each road point
  for (const p of samples) { const R = 48, i0 = Math.max(0, Math.ceil((p.x - R - X0) / G)), i1 = Math.min(NX - 1, Math.floor((p.x + R - X0) / G)), j0 = Math.max(0, Math.ceil((p.z - R - Z0) / G)), j1 = Math.min(NZ - 1, Math.floor((p.z + R - Z0) / G)); for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const d = Math.hypot(X0 + i * G - p.x, Z0 + j * G - p.z), k = i * NZ + j; if (d < NEARBY[k]) { NEARBY[k] = d; bed[k] = p.y + p.up * Math.min(9, Math.max(-9, (X0 + i * G - p.x) * p.dx + (Z0 + j * G - p.z) * p.dz)); } } }
  for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) { const x = X0 + i * G, z = Z0 + j * G, k = i * NZ + j, d = eastShore(x, z), t = (d + 36) / 36; let y = d >= 0 ? Math.max(SEA - d * .13, -13) : d > -36 ? SEA * t * t : hills(x, z); if (d < -36) { y += (bed[k] - y) * (1 - smooth(13, 46, NEARBY[k])); if (x >= PLATE.x0 && x <= PLATE.x1 && z >= PLATE.z0 && z <= PLATE.z1) y = PLATE.y; } HIGH[k] = y; }
  for (const p of PISTE) { const R = 26, i0 = Math.ceil((p.x - R - X0) / G), i1 = Math.floor((p.x + R - X0) / G), j0 = Math.ceil((p.z - R - Z0) / G), j1 = Math.floor((p.z + R - Z0) / G); for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = i * NZ + j, d = Math.hypot(X0 + i * G - p.x, Z0 + j * G - p.z); if (d < R && !(d >= run.get(k)?.d)) run.set(k, { d, y: p.y + ((X0 + i * G - p.x) * p.dx + (Z0 + j * G - p.z) * p.dz) * p.up }); } }
  for (const [k, q] of run) HIGH[k] += (q.y - HIGH[k]) * (1 - smooth(9, 26, q.d)) * smooth(9, 17, NEARBY[k]); }
export function high(x, z) { const u = Math.min(NX - 1.001, Math.max(0, (x - X0) / G)), v = Math.min(NZ - 1.001, Math.max(0, (z - Z0) / G)), i = u | 0, j = v | 0, a = u - i, b = v - j, k = i * NZ + j; return (HIGH[k] * (1 - a) + HIGH[k + NZ] * a) * (1 - b) + (HIGH[k + 1] * (1 - a) + HIGH[k + NZ + 1] * a) * b; }
