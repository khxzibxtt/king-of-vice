// The island: where everything is, and what you can bump into. No graphics here, so test.mjs can use it too.
import { smooth, eastShore, high, BRIDGES, deckAt, ropeAt, TOWERS, TOP, AIR, EAST, PLATE, PEAK, ROADS, gapTo, pisteGap, LIP } from './east.js';
import { HOMES, BASE, YARD, COURSE } from './config.js';
import { under, rock, hulls, POCKET, METRO, build as buildMetro } from './metro.js';
import { drop, buildSea } from './sea.js';
export * from './east.js';
export const SEA = -1.6, PITCH = 80, RW = 7, WALK = 4, KERB = 0.15;
export const CITY = { x0: -327, x1: 327, z0: -487, z1: 7 };
export const ISLE = { x: 0, z: -205, hx: 400, hz: 320, r: 70 };
export const STAGE = { x: 0, z: 48, r: 5.6 };
export const RUNWAY = { x0: -360, x1: -80, z0: 40, z1: 66 };
export const STUNT = { x0: 150, x1: 360, z0: 20, z1: 62 };
export const COURT = { x0: -50, x1: 50, z0: 10, z1: 80 };
export const HANGARS = [{ x: -68, z: 52.5, hx: 27, hz: 13 }, ...[684, 730, 776].map((x) => ({ x, z: -44, hx: 20, hz: 17 }))]; // these look after planes
export const VILLA = { x0: -46, x1: -26, z0: 28, z1: 58, wall: 45.35, high: 3.05, doors: [[29.2, 35.9], [37.5, 44.2]], front: [46.1, 47.4], slots: [30.45, 33.6, 36.75, 39.9, 43.05], sx: -42.6, sale: [-23.6, 45.2], bed: [-42.4, 53.4], closet: [-44.2, 48], look: 'beach', y: 0, living: 12.65, pass: [-31.4, -29.8], wins: [[48.4, 56.2]], tv: -36.8, out: 11, open: 13 }; // the first house: see house.js
function plot(id, x1, z0, y, { deep = 20, living = 12.65, wins = [[3.05, 10.85]], pass = [5.4, 3.8], tv = 9.2, bed = 8.05, closet = [1.8, 2.65], out = 5, open = 9, clear }) { // a home whose doors look east at x1. Its length follows from the size of the garage
  const n = HOMES.find((h) => h.id === id).cars, long = 4.75 + 3.15 * (n - 1), k = n < 4 ? 1 : n < 8 ? 2 : 3, w = Math.min(6.7, (long - .8 * (k + 1)) / k), gap = (long - w * k) / (k + 1), wall = z0 + long, x0 = x1 - deep, z = (l) => l.map((q) => wall + q);
  return { look: id, x0, x1, z0, z1: wall + Math.max(living, wins.at(-1)[1] + .8), wall, y, high: 3.05, doors: Array.from({ length: k }, (_, i) => [z0 + gap + i * (w + gap), z0 + gap + i * (w + gap) + w]), front: z([.75, 2.05]), wins: wins.map(z), slots: Array.from({ length: n }, (_, i) => z0 + 2.45 + i * 3.15), sx: x0 + 3.4, sale: [x1 + 2.4, wall + 3.7], bed: [x0 + 3.6, wall + bed], closet: closet && [x0 + closet[0], wall + closet[1]], living, pass: pass.map((q) => x1 - q), tv: x0 + tv, out, open, clear };
}
export const HOUSES = [VILLA, // the same order as HOMES in config.js. clear: the old buildings that make room: x0, x1, z0, z1
  plot('flat', -176, -385, KERB, { deep: 15, living: 8.6, wins: [[3.4, 7.6]], pass: [2.6, 1.2], tv: 8.2, bed: 4.95, closet: null, clear: [-200, -167, -393, -360] }),
  plot('town', -256, -134, KERB, { clear: [-280, -247, -153, -87] }),
  plot('coast', 684, -242.5, 0, { out: 9, open: 11, clear: [655, 690, -244, -208] }),
  plot('lux', 304, -467, KERB, { wins: [[3.05, 10.85], [13.8, 19.2]], clear: [247, 313, -473, -407] })];
export const homeAt = (x, z) => HOUSES.findIndex((h) => x > h.x0 && x < h.x1 && z > h.z0 && z < h.z1); // which home is this point in? -1: none
export const PARK = { x0: 60, x1: 142, z0: 14, z1: 76 };
// picture layers used on surfaces, and how many metres one picture covers
import { build as buildFair } from './fair.js';
import { build as buildJail } from './jail.js';
export const L = { asphalt: 0, road: 1, zebra: 2, walk: 3, brick: 4, sand: 5, grass: 6, runway: 7, glass: 8, office: 9, flats: 10, brickwin: 11, shop: 12, roof: 13, plain: 14, hazard: 15, wood: 16, deco: 17, shop2: 18, shop3: 19, rock: 23 };
export const TILE = [[14, 14], [14, 13.5], [14, 6], [4, 4], [3, 3], [12, 12], [9, 9], [26, 26], [12.8, 12.8], [12.8, 12.8], [12.8, 12.8], [12.8, 12.8], [12.8, 4], [10, 10], [5, 5], [4, 4], [3, 3], [12.8, 12.8], [12.8, 4], [12.8, 4]];

export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

/* ---------- ground ---------- */
export function shore(x, z) { // metres to the waterline, negative on land
  const qx = Math.abs(x - ISLE.x) - ISLE.hx + ISLE.r, qz = Math.abs(z - ISLE.z) - ISLE.hz + ISLE.r;
  return Math.min(Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - ISLE.r, eastShore(x, z));
}
export function roadGap(x, z) { // metres past the road edge into a city block (<=0 on a road)
  const fx = Math.abs(x - Math.round(x / PITCH) * PITCH), fz = Math.abs(z - Math.round(z / PITCH) * PITCH);
  return Math.min(fx, fz) - RW;
}
export function terrain(x, z) {
  if (x > 520) return high(x, z);
  const d = shore(x, z);
  if (d <= -36) { if (x <= CITY.x0 || x >= CITY.x1 || z <= CITY.z0 || z >= CITY.z1) return 0; const g = roadGap(x, z); return g <= 0 ? 0 : g < 0.3 ? KERB * g / 0.3 : KERB; }
  if (d < 0) { const t = (d + 36) / 36; return SEA * t * t; }
  return Math.max(SEA - d * 0.13, -13) - drop(d, x, z);
}

/* ---------- things to bump into ---------- */
const CS = 16, GN = 192, cells = Array.from({ length: GN * GN }, () => null);
const ci = (v) => clamp(Math.floor(v / CS) + GN / 2, 0, GN - 1);
export const boxes = [], movers = [], ramps = [];
export function addBox(x0, x1, y0, y1, z0, z1, kind = 'wall') {
  const b = { x0, x1, y0, y1, z0, z1, kind, m: 0 }; boxes.push(b);
  for (let i = ci(x0); i <= ci(x1); i++) for (let j = ci(z0); j <= ci(z1); j++) (cells[i * GN + j] ||= []).push(b);
  return b;
}
export function removeBox(b) { for (let i = ci(b.x0); i <= ci(b.x1); i++) for (let j = ci(b.z0); j <= ci(b.z1); j++) { const c = cells[i * GN + j], k = c ? c.indexOf(b) : -1; if (k >= 0) c.splice(k, 1); } const k = boxes.indexOf(b); if (k >= 0) boxes.splice(k, 1); }
let mark = 0;
export function near(x, z, r, out) { // boxes around a point
  out.length = 0; mark++;
  for (let i = ci(x - r); i <= ci(x + r); i++) for (let j = ci(z - r); j <= ci(z + r); j++) { const c = cells[i * GN + j]; if (c) for (const b of c) if (b.m !== mark) { b.m = mark; if (b.x1 > x - r && b.x0 < x + r && b.z1 > z - r && b.z0 < z + r) out.push(b); } }
  for (const b of movers) if (b.x1 > x - r && b.x0 < x + r && b.z1 > z - r && b.z0 < z + r) out.push(b);
  return out;
}
export const newGround = () => ({ y: 0, nx: 0, ny: 1, nz: 0, vx: 0, vy: 0, vz: 0, on: null });
// Highest surface at (x,z) that is not above `top`
export function ground(x, z, top, g) {
  let y = under(x, z, top, terrain(x, z)), ramp = null, on = null;
  for (const r of ramps) if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1 && (!r.in || r.in(x, z))) { const h = r.h(x, z); if (h <= top && h > y) { y = h; ramp = r; } }
  const c = cells[ci(x) * GN + ci(z)];
  if (c) for (const b of c) if (b.y1 <= top && b.y1 > y && x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && b.kind !== 'side') { y = b.y1; on = b; ramp = null; }
  for (const b of movers) if (b.y1 <= top && b.y1 > y && x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1) { y = b.y1; on = b; ramp = null; }
  g.y = y; g.on = on; g.vx = on?.vx || 0; g.vy = on?.vy || 0; g.vz = on?.vz || 0;
  if (on) { g.nx = 0; g.ny = 1; g.nz = 0; } else {
    const e = 0.4, f = ramp ? ramp.h : terrain, dx = f(x + e, z) - f(x - e, z), dz = f(x, z + e) - f(x, z - e);
    const l = Math.hypot(dx, 2 * e, dz); g.nx = -dx / l; g.ny = 2 * e / l; g.nz = -dz / l;
  }
  return g;
}
// How far a straight line goes before it hits a wall (1 = nothing in the way)
const seg = [];
export function sight(ax, ay, az, bx, by, bz, all) { // sight.box and sight.axis then say which wall it was, and which side of it. all: street furniture counts too (for bullets)
  const dx = bx - ax, dy = by - ay, dz = bz - az; let best = rock(ax, ay, az, bx, by, bz); sight.box = null; sight.axis = 1;
  near((ax + bx) / 2, (az + bz) / 2, Math.max(Math.abs(dx), Math.abs(dz)) / 2 + 0.5, seg);
  for (const b of seg) {
    if (b.kind === 'lamp' && !(all && b.brk)) continue;
    let t0 = 0, t1 = best, n = 0, side = 0;
    for (const [p, d, lo, hi] of [[ax, dx, b.x0, b.x1], [ay, dy, b.y0, b.y1], [az, dz, b.z0, b.z1]]) {
      n++; if (Math.abs(d) < 1e-6) { if (p < lo || p > hi) { t0 = 2; break; } continue; }
      let u = (lo - p) / d, v = (hi - p) / d; if (u > v) [u, v] = [v, u]; if (u > t0) { t0 = u; side = n - 1; } if (v < t1) t1 = v; if (t0 > t1) break;
    }
    if (t0 <= t1 && t0 > 0 && t0 < best) { best = t0; sight.box = b; sight.axis = side; }
  }
  if (ay < 850) for (const h of hulls) { // carriages of the metro: the same question in their standing copy
    const X = ax - h.x, Z = az - h.z, p = [X * h.cos - Z * h.sin, ay - h.y, X * h.sin + Z * h.cos], d = [dx * h.cos - dz * h.sin, dy, dx * h.sin + dz * h.cos]; let t0 = 0, t1 = best; for (const [k, r] of [[0, 2], [2, 9.05]]) { if (Math.abs(d[k]) < 1e-6) { if (Math.abs(p[k]) > r) t1 = -1; continue; } const u = (-r - p[k]) / d[k], v = (r - p[k]) / d[k]; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); } if (t0 >= t1) continue;
    const box = sight.box, axis = sight.axis, o = [POCKET.x - h.n * POCKET.gap, POCKET.y, POCKET.z - (h.k + .5) * METRO.long], at = (t) => { const z = p[2] + d[2] * t; return [o[0] + p[0] + d[0] * t, o[1] + p[1] + d[1] * t - h.up * z, o[2] + z]; }, u = sight(...at(t0), ...at(t1), all); if (u < 1 && t0 + (t1 - t0) * u < best) { best = t0 + (t1 - t0) * u; sight.box = null; sight.axis = 1; } else { sight.box = box; sight.axis = axis; } }
  return best;
}

/* ---------- waves: the same sum of sines the ocean picture uses ---------- */
export const WAVES = [[0.055, 0.034, 1.05, 0.34], [-0.041, 0.083, 1.45, 0.2], [0.17, -0.11, 2.2, 0.09], [0.02, 0.21, 2.6, 0.06]]; // kx, kz, speed, height
export const waveFade = (x, z) => 0.18 + 0.82 * smooth(2, 45, shore(x, z));
export function water(x, z, t) {
  let y = 0; for (const w of WAVES) y += Math.sin(x * w[0] + z * w[1] + t * w[2]) * w[3];
  return SEA + y * waveFade(x, z);
}

/* ---------- the city ---------- */
export const solids = [], signs = [], palms = [], trees = [], lamps = [], blocks = [], cylinders = [];
const NEON = [[0, .9, 1], [1, .15, .75], [1, .5, .05], [.5, .2, 1], [.1, 1, .5], [1, .85, .2], [1, .25, .25], [.25, .85, 1]];
const R = rng(20257), pick = (a) => a[Math.floor(R() * a.length)], cell = (v) => Math.max(3.2, Math.round(v / 3.2) * 3.2);
let seedNo = 1;
export function solid(x0, x1, y0, y1, z0, z1, o = {}) {
  solids.push({ x0, x1, y0, y1, z0, z1, side: o.side ?? L.plain, top: o.top ?? L.roof, tint: o.tint || [1, 1, 1], topTint: o.topTint, seed: o.seed ?? (seedNo = (seedNo * 37 + 11) % 251), emis: o.emis || 0, tile: o.tile });
  if (o.hit !== false) return addBox(x0, x1, y0, y1, z0, z1, o.kind);
}
const mid = (cx, cz, w, d, y0, y1, o) => solid(cx - w / 2, cx + w / 2, y0, y1, cz - d / 2, cz + d / 2, o);
function neonEdges(cx, cz, w, d, y0, y1, c, ring = true) {
  const s = 0.35, o = { side: L.plain, top: L.plain, tint: c, emis: 1, hit: false };
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) mid(cx + sx * w / 2, cz + sz * d / 2, s, s, y0, y1, o);
  if (ring) { for (const sz of [-1, 1]) mid(cx, cz + sz * d / 2, w, s, y1 - s, y1, o); for (const sx of [-1, 1]) mid(cx + sx * w / 2, cz, s, d, y1 - s, y1, o); }
}
function roofBits(cx, cz, w, d, y, tall) {
  for (let k = 0; k < 2; k++) mid(cx + (R() - .5) * w * .5, cz + (R() - .5) * d * .5, 2 + R() * 4, 2 + R() * 4, y, y + 1.5 + R() * 2.5, { tint: [.62, .63, .66], hit: false });
  if (tall) { mid(cx, cz, .6, .6, y, y + 16 + R() * 14, { tint: [.5, .5, .55], hit: false }); mid(cx, cz, 1, 1, y + 15.4, y + 16.4, { tint: [1, .05, .05], emis: 1, hit: false }); }
}
const shopRow = (cx, cz, w, d, tint = [1, 1, 1]) => mid(cx, cz, w + .3, d + .3, KERB, 4.15, { side: [L.shop, L.shop2, L.shop3][seedNo % 3], tint: tint.map((v) => Math.min(1, v * .3 + .75)) });
function tower(cx, cz, w, d, h) {
  w = cell(w); d = cell(d); const side = pick([L.glass, L.glass, L.office]), t = .75 + R() * .4, tint = side === L.glass ? pick([[.8 * t, .95 * t, 1.1 * t], [.7 * t, 1.05 * t, 1 * t], [1.05 * t, .92 * t, .85 * t]]) : [t, t * .97, t * .92], c = pick(NEON), pod = cell(9) + 4;
  mid(cx, cz, w + 6.4, d + 6.4, 0, pod, { side: L.office, tint: [.85, .85, .88] }); shopRow(cx, cz, w + 6.4, d + 6.4);
  const step = h > 70 && R() < .6, h1 = step ? h * .62 : h; mid(cx, cz, w, d, pod, h1, { side, tint }); neonEdges(cx, cz, w, d, pod, h1, c);
  if (step) { const w2 = cell(w * .7), d2 = cell(d * .7); mid(cx, cz, w2, d2, h1, h, { side, tint }); neonEdges(cx, cz, w2, d2, h1, h, c); roofBits(cx, cz, w2, d2, h, true); } else roofBits(cx, cz, w, d, h, h > 85);
  if (R() < .5) signs.push({ x: cx, y: pod + 5, z: cz + d / 2 + .4, w: Math.min(w, 13), ry: 0, i: Math.floor(R() * 8) });
  return { w: w + 6.4, d: d + 6.4 };
}
function midRise(cx, cz, w, d, h) {
  w = cell(w); d = cell(d); h = Math.round(h / 3.2) * 3.2 + 4; const side = pick([L.flats, L.brickwin, L.office, L.flats]), t = .8 + R() * .35, tint = pick([[t, t * .95, t * .88], [t, t * .85, t * .75], [t * .85, t * .92, t], [t, t, t]]);
  mid(cx, cz, w, d, 0, h, { side, tint }); if (R() < .75) shopRow(cx, cz, w, d, tint); mid(cx, cz, w + .6, d + .6, h, h + .7, { tint: [.8, .79, .76] }); roofBits(cx, cz, w, d, h + .7, false);
  if (R() < .35) signs.push({ x: cx, y: h * .55 + 2, z: cz + d / 2 + .3, w: Math.min(w * .8, 10), ry: 0, i: Math.floor(R() * 8) });
  if (R() < .3) neonEdges(cx, cz, w + .5, d + .5, h, h + .8, pick(NEON));
}
function hotel(cx, cz, w, d, h, n) { // pastel seaside hotels
  w = cell(w); d = cell(d); h = Math.round(h / 3.2) * 3.2 + 4; const tint = [[1, .72, .74], [.68, .93, .9], [1, .9, .62], [.78, .8, 1], [.98, .8, .62], [.8, 1, .8]][n % 6], c = NEON[n % 6];
  mid(cx, cz, w, d, 0, h, { side: L.deco, tint }); shopRow(cx, cz, w, d, tint);
  mid(cx, cz, cell(w * .4), d + 1.4, 0, h + 6.4, { side: L.deco, tint: tint.map((v) => Math.min(1.1, v * 1.08)) });
  for (const y of [4.3, h, h + 6.6]) { const ww = y > h + 1 ? cell(w * .4) : w; mid(cx, cz, ww + .9, d + (y > h + 1 ? 2.2 : .9), y, y + .3, { tint: c, emis: .9, hit: false }); }
  mid(cx, cz + d / 2 + 1.6, 1, 1.8, 6, h + 10, { tint: [.95, .95, .98], hit: false }); mid(cx, cz + d / 2 + 2.55, .5, .15, 6.5, h + 9.5, { tint: c, emis: 1, hit: false });
  signs.push({ x: cx + (n % 2 ? 1 : -1) * w * .32, y: h - 2.5, z: cz + d / 2 + .5, w: Math.min(10, w * .34), ry: 0, i: n % 8 });
}
function house(cx, cz, n) {
  const w = cell(11 + R() * 4), d = cell(10 + R() * 4), h = 6.4 + (R() < .4 ? 3.2 : 0), t = .8 + R() * .3; mid(cx, cz, w, d, 0, h, { side: n % 2 ? L.brickwin : L.flats, tint: [t, t * .94, t * .86] });
  mid(cx, cz, w + 1, d + 1, h, h + .5, { tint: [.7, .36, .28], top: L.brick, topTint: [.8, .42, .32] }); mid(cx + w * .2, cz, w * .5, d * .6, h + .5, h + 2, { tint: [.75, .4, .3], top: L.brick, topTint: [.8, .42, .32], hit: false });
  trees.push({ x: cx + w / 2 + 3, z: cz + 4, s: .8 + R() * .5 }, { x: cx - w / 2 - 3, z: cz - 5, s: .7 + R() * .5 });
}
function landmark(n, cx, cz) {
  if (n === 0) { // stepped classic skyscraper
    const t = [1.05, .95, .8]; shopRow(cx, cz, 44.8, 44.8); for (const [w, a, b] of [[44.8, 0, 28], [35.2, 28, 60], [25.6, 60, 108], [16, 108, 128], [9.6, 128, 140]]) { mid(cx, cz, w, w, a, b, { side: L.office, tint: t }); neonEdges(cx, cz, w, w, b - .4, b, [1, .7, .15]); }
    mid(cx, cz, 2, 2, 140, 158, { tint: [.8, .8, .85], hit: false }); mid(cx, cz, .7, .7, 158, 176, { tint: [1, .75, .2], emis: 1, hit: false });
  } else if (n === 1) { // twin towers with a sky bridge
    mid(cx, cz, 51.2, 32, 0, 8, { side: L.office, tint: [.9, .9, .95] }); shopRow(cx, cz, 51.2, 32);
    for (const s of [-1, 1]) { mid(cx + s * 15, cz, 16, 19.2, 8, 112, { side: L.glass, tint: [.6, .95, 1.1] }); neonEdges(cx + s * 15, cz, 16, 19.2, 8, 112, [0, .9, 1]); mid(cx + s * 15, cz, 9.6, 9.6, 112, 122, { side: L.glass, tint: [.6, .95, 1.1] }); mid(cx + s * 15, cz, .6, .6, 122, 142, { tint: [.8, .8, .9], hit: false }); }
    mid(cx, cz, 14, 6.4, 62, 69, { side: L.glass, tint: [.8, 1, 1.1] }); mid(cx, cz, 14, 7, 61.4, 62, { tint: [0, .9, 1], emis: 1, hit: false });
  } else if (n === 2) { // round glass tower with a helipad
    mid(cx, cz, 48, 48, 0, 7, { side: L.office, tint: [.95, .92, .9] }); shopRow(cx, cz, 48, 48); cylinders.push({ x: cx, z: cz, r: 17, y0: 7, y1: 118, side: L.glass, tint: [.95, .8, 1.05], seed: 9 }, { x: cx, z: cz, r: 18, y0: 118, y1: 119.4, side: L.plain, tint: [1, .15, .75], emis: 1 }, { x: cx, z: cz, r: 11, y0: 119.4, y1: 122, side: L.plain, tint: [.6, .6, .65] });
    addBox(cx - 17, cx + 17, 7, 118, cz - 7, cz + 7); addBox(cx - 7, cx + 7, 7, 118, cz - 17, cz + 17); addBox(cx - 12, cx + 12, 7, 122, cz - 12, cz + 12);
  } else { // stacked shifted blocks
    shopRow(cx, cz, 38.4, 38.4); for (let k = 0; k < 9; k++) { const o = [[0, 0], [3.2, 0], [0, 3.2], [-3.2, 0], [0, -3.2]][k % 5], w = 38.4 - k * 1.6; mid(cx + o[0], cz + o[1], cell(w), cell(w), k * 11.2, k * 11.2 + 11.2, { side: k % 2 ? L.flats : L.glass, tint: k % 2 ? [1, .95, .9] : [.9, 1, 1.05] }); mid(cx + o[0], cz + o[1], cell(w) + .5, cell(w) + .5, k * 11.2 + 10.9, k * 11.2 + 11.25, { tint: [1, .5, .05], emis: .9, hit: false }); }
  }
}
/* ---------- petrol stations: pumps under a roof in front, a repair shop with two bays and a little store behind. They face south ---------- */
export const stations = [], paints = [], STORES = [], LIFTS = [], HELIPADS = [], panes = [], rails = []; /* panes: see-through glass, rails: thin round bars [from, to, how thick, colour]. Both are drawn by uptown.js */
export const pane = (x0, x1, y0, y1, z0, z1) => { panes.push([x0, x1, y0, y1, z0, z1]); addBox(x0, x1, y0, y1, z0, z1); };
export function pierce(put, along, a0, a1, c0, c1, y0, y1, holes, up = 0) { // a wall with openings. holes: [from, to, low, high, glass]. put(x0, x1, y0, y1, z0, z1) builds one piece, up: how high the house stands
  const box = (a, b, lo, hi) => b - a > .01 && hi - lo > .01 && (along === 'x' ? put(a, b, lo, hi, c0, c1) : put(c0, c1, lo, hi, a, b)), m = (c0 + c1) / 2; let at = a0;
  for (const [a, b, lo, hi, glass] of [...holes].sort((p, q) => p[0] - q[0])) { box(at, a, y0, y1); box(a, b, y0, lo); box(a, b, hi, y1); if (glass) along === 'x' ? pane(a, b, lo + up, hi + up, m - .03, m + .03) : pane(m - .03, m + .03, lo + up, hi + up, a, b); at = b; } box(at, a1, y0, y1);
}
function store(kind, x0, x1, z0, z1, y, top) { // a shop to walk into. Its door looks south. What stands inside: shops.js
  const m = (x0 + x1) / 2, wall = (a, b, c, d, e, f) => solid(a, b, c, d, e, f, { tint: [.9, .9, .88], emis: .14 }), look = { mart: [L.plain, [.86, .88, .9]], clothes: [L.wood, [.8, .62, .46]], guns: [L.walk, [.42, .44, .48]], parts: [L.walk, [.6, .62, .66]] }[kind];
  solid(x0, x1, y, y + .03, z0, z1, { top: look[0], topTint: look[1], tint: look[1], emis: .16 }); wall(x0, x1, y, top, z0, z0 + .25); wall(x0, x0 + .2, y, top, z0 + .25, z1 - .25); wall(x1 - .2, x1, y, top, z0 + .25, z1 - .25);
  pierce(wall, 'x', x0, x1, z1 - .25, z1, y, top, [[x0 + .8, m - 1.5, y + .5, y + 3, true], [m - 1.2, m + 1.2, y, y + 2.75], [m + 1.5, x1 - .8, y + .5, y + 3, true]]);
  for (const k of [.25, .5, .75]) solid(x0 + (x1 - x0) * k - .12, x0 + (x1 - x0) * k + .12, top - .1, top - .02, z0 + 1.5, z1 - 1.5, { tint: [1, .98, .94], emis: 1, hit: false }); solid(x1 - 2.5, x1 - 1.8, y, y + 1.02, z1 - 5.8, z1 - 2.9, { tint: [.2, .24, .32], top: L.plain, topTint: [.9, .9, .9] });
  STORES.push({ kind, x0, x1, z0, z1, y, door: [m - 1.2, m + 1.2], till: [x1 - 3.3, z1 - 4.3], clerk: [x1 - 1.05, z1 - 4.3] });
} // paints: what is painted on the ground
function station(cx, cz) { // u: metres to the east of the middle, w: to the south
  const S = (u0, u1, y0, y1, w0, w1, o) => solid(cx + u0, cx + u1, y0, y1, cz + w0, cz + w1, o), line = (u0, u1, w0, w1, layer = L.plain, tint = [.95, .95, .95]) => paints.push({ x0: cx + u0, x1: cx + u1, z0: cz + w0, z1: cz + w1, layer, tint });
  const K = KERB, wall = { tint: [.9, .9, .88] }, navy = { tint: [.07, .14, .3] }, light = { tint: [1, .98, .92], emis: .95, hit: false }, pink = { tint: [1, .12, .5], emis: .75, hit: false }, hedge = { tint: [.32, .55, .25], top: L.grass, topTint: [.8, 1, .8] }, s = { cx, cz, bays: [], pumps: [] };
  S(-29, -10, K, 5.2, -29, -28.6, wall); S(-29, -28.6, K, 5.2, -28.6, -15.6, wall); S(-10.4, -10, K, 5.2, -28.6, -15.6, wall); for (const u of [-29, -20, -11]) S(u, u + 1, K, 5.2, -15.6, -15, wall); S(-28, -11, K, 1.05, -28.6, -27.9, { tint: [.3, .32, .37] });
  S(-29.3, -9.7, 5.2, 5.7, -29.3, -14.9, { tint: [.8, .81, .84] }); S(-29.3, -9.7, 4.6, 6.9, -15.3, -14.6, navy); S(-29.4, -9.6, 6.9, 7.05, -15.4, -14.5, { tint: [1, .5, .05], emis: 1, hit: false });
  for (const u of [-24, -15]) { for (const k of [-2.9, 2.9]) S(u + k - .16, u + k + .16, K, 3.3, -22.2, -21.8, { tint: [.97, .72, .08] }); S(u - .35, u + .35, 5.08, 5.2, -27, -17, light); for (const k of [-2.35, 2.2]) line(u + k, u + k + .15, -27.4, -15.8, L.plain, [1, .78, .1]); line(u - 4, u + 4, -15, -14.3, L.hazard, [1, 1, 1]); s.bays.push({ x: cx + u, back: cz - 27.9, front: cz - 15.3 }); }
  store('mart', cx + .7, cx + 13.5, cz - 28.8, cz - 16, K, 4.9); store(['clothes', 'guns', 'parts'][stations.length % 3], cx + 13.5, cx + 26.3, cz - 28.8, cz - 16, K, 4.9); mid(cx + 13.5, cz - 22.4, 26.2, 13.4, 4.9, 5.7, navy); mid(cx + 13.5, cz - 22.4, 26.4, 13.6, 5.7, 5.84, pink);
  S(-10, 16, 5.2, 6.1, -4, 11, { tint: [.96, .96, .96], topTint: [.85, .85, .87] }); S(-10.12, 16.12, 5.42, 5.74, -4.12, 11.12, pink); for (const u of [-8, -1, 7, 14]) S(u - .8, u + .8, 5.12, 5.2, -2.5, 9.5, light);
  for (const u of [-5, 3, 11]) { S(u - .65, u + .65, K, K + .16, -1.4, 8.4, { tint: [.88, .88, .85], top: L.walk }); S(u - .25, u + .25, K + .16, 5.2, 3.25, 3.75, { tint: [.92, .92, .94] }); for (const k of [-1.05, .9]) line(u + k, u + k + .15, -1.4, 8.4); for (const w of [.6, 6.4]) s.pumps.push([cx + u, cz + w]); }
  S(23.7, 26.3, K, 7, 22.7, 25.3, navy); S(23.6, 26.4, 7, 7.15, 22.6, 25.4, pink); for (const u of [-29, 28.2]) S(u, u + .8, K, .95, -3, 20, hedge);
  for (let k = 0; k < 7; k++) line(21, 27.6, -11 + k * 3.3, -10.88 + k * 3.3); for (let k = 0; k < 7; k++) line(2 + k * 3.3, 2.12 + k * 3.3, -15.6, -10.2); // parking places
  for (const u of [-16, 4]) line(u, u + 12, 29, 33, L.asphalt, [1.1, 1.1, 1.12]); for (const u of [-33, 29]) line(u, u + 4, -14, -4, L.asphalt, [1.1, 1.1, 1.12]); stations.push(s);
}
export const CANS = []; // filled at the end of this file
/* ---------- police station and bank. Both face south, u: metres to the east of the middle, w: to the south ---------- */
export const HQ = { x: -120, z: -40 }, BANK = { x: 120, z: -120, door: [120, -138.4], out: [120, -92] };
function civic(cx, cz) { const K = KERB; return { S: (u0, u1, y0, y1, w0, w1, o) => solid(cx + u0, cx + u1, K + y0, K + y1, cz + w0, cz + w1, o), line: (u0, u1, w0, w1, layer = L.plain, tint = [.95, .95, .95]) => paints.push({ x0: cx + u0, x1: cx + u1, z0: cz + w0, z1: cz + w1, layer, tint }), post: (u, w, r, y0, y1, tint, emis = 0) => { cylinders.push({ x: cx + u, z: cz + w, r, y0: K + y0, y1: K + y1, side: L.plain, tint, emis }); if (!emis && y0 < 3) addBox(cx + u - r * .8, cx + u + r * .8, K + y0, K + y1, cz + w - r * .8, cz + w + r * .8, 'lamp'); } }; }
function police(cx, cz) {
  const { S, line, post } = civic(cx, cz), wall = { side: L.office, tint: [.86, .92, 1], top: L.roof }, navy = { tint: [.05, .11, .3] }, blue = { tint: [.12, .42, 1], emis: .95, hit: false }, pale = { tint: [.93, .94, .96] };
  S(-22.4, 22.4, 0, 12.8, -30.4, -8, wall); S(-22.7, 22.7, 9.2, 11.6, -30.7, -7.7, navy); S(-22.8, 22.8, 11.6, 11.8, -30.8, -7.6, blue); S(-22.8, 22.8, 12.8, 13.4, -30.8, -7.6, pale); S(-6.4, 6.4, 0, 4.6, -8, -4.4, { side: L.glass, tint: [.75, .95, 1.1] }); S(-8, 8, 4.6, 5.3, -8.4, -2.6, navy); S(-8.1, 8.1, 5.3, 5.42, -8.4, -2.5, blue);
  for (const u of [-7.2, 7.2]) { post(u, -3.4, .32, 0, 4.6, [.93, .94, .96]); S(u + Math.sign(u) * 3.6 - .16, u + Math.sign(u) * 3.6 + .16, 0, 2.6, -3.6, -3.28, navy); post(u + Math.sign(u) * 3.6, -3.44, .3, 2.6, 3.2, [.2, .5, 1], .95); }
  S(-22, -12, 0, .9, -6.6, -5.4, { tint: [.32, .55, .25], top: L.grass, topTint: [.8, 1, .8] }); S(12, 22, 0, .9, -6.6, -5.4, { tint: [.32, .55, .25], top: L.grass, topTint: [.8, 1, .8] });
  line(-26, 26, 1, 24, L.asphalt, [1.1, 1.1, 1.12]); line(-26, -18, 24, 33, L.asphalt, [1.1, 1.1, 1.12]); line(18, 26, 24, 33, L.asphalt, [1.1, 1.1, 1.12]); for (let k = 0; k < 10; k++) line(-15.1 + k * 3.35, -14.98 + k * 3.35, 1.4, 7); post(-28.5, 4, .09, 0, 11, [.9, .9, .92]); post(-28.5, 4, .18, 11, 11.3, [1, .8, .2]); S(-28.4, -25.2, 8.7, 10.7, 3.96, 4.04, { tint: [.1, .25, .75], hit: false }); S(-28.4, -25.2, 9.5, 9.9, 3.95, 4.05, { tint: [.95, .95, .95], hit: false });
}
function bank(cx, cz) { // you can walk in: a hall with counters, and the vault behind a round door (see bank.js)
  const { S, line, post } = civic(cx, cz), stone = { tint: [.95, .92, .85], top: L.walk }, dark = { tint: [.32, .22, .15], top: L.wood, topTint: [.6, .42, .3] }, gold = { tint: [1, .72, .2] }, lamp = { tint: [1, .96, .86], emis: 1, hit: false };
  for (let k = 0; k < 3; k++) S(-13 - k * .5, 13 + k * .5, 0, .54 - k * .18, -2, 3 + k * .55, stone); S(-18, 18, .4, .54, -26, -2, { tint: [.9, .88, .84], top: L.walk, topTint: [1.05, .98, .88] });
  S(-18.8, -18, 0, 9.4, -26.8, -1.2, stone); S(18, 18.8, 0, 9.4, -26.8, -1.2, stone); S(-18, 18, 0, 9.4, -26.8, -26, stone); for (const s of [-1, 1]) S(s > 0 ? 3.6 : -18, s > 0 ? 18 : -3.6, 0, 9.4, -2, -1.2, stone); S(-3.6, 3.6, 5.2, 9.4, -2, -1.2, stone); S(-3.8, 3.8, 5.2, 5.5, -2.1, -1.1, gold);
  S(-19.6, 19.6, 9.4, 10.2, -27.4, 3.4, stone); S(-19.9, 19.9, 10.2, 10.6, -27.6, 3.7, { tint: [1, .97, .9] }); for (let k = 0; k < 6; k++) S(-14 + k * 2.3, 14 - k * 2.3, 10.6 + k * .62, 11.22 + k * .62, 1.6, 3.2, stone); S(-14, 14, 10.6, 11, -20, 1.6, stone); S(-14.4, 14.4, 9.25, 9.4, 3.3, 3.5, { ...lamp, tint: [1, .72, .25] });
  for (const u of [-11.4, -7, 7, 11.4]) { post(u, 1.6, .62, .54, 9.4, [.98, .96, .9]); for (const [y, r] of [[.54, .85], [8.95, .85]]) cylinders.push({ x: cx + u, z: cz + 1.6, r, y0: KERB + y, y1: KERB + y + .45, side: L.plain, tint: [.98, .96, .9] }); }
  for (const s of [-1, 1]) { S(s > 0 ? 2.2 : -18, s > 0 ? 18 : -2.2, .54, 9.4, -19, -18.4, stone); S(s > 0 ? 6 : -14, s > 0 ? 14 : -6, .54, 1.65, -13.4, -12.5, dark); S(s > 0 ? 5.9 : -14.1, s > 0 ? 14.1 : -5.9, 1.65, 1.72, -13.5, -12.4, gold); for (let k = 0; k < 4; k++) S(s * (6.6 + k * 2.4) - .05, s * (6.6 + k * 2.4) + .05, 1.72, 3, -13.1, -13, { tint: [.8, .66, .3] }); S(s * 10 - 2.6, s * 10 + 2.6, .54, 1.02, -6, -4.9, dark); S(s * 9 - 3, s * 9 + 3, 9.24, 9.4, -14, -4, lamp); } S(-2.2, 2.2, 4.9, 9.4, -19, -18.4, stone); S(-1.6, 1.6, 9.24, 9.4, -24.4, -20.4, lamp);
  line(-16, 16, 9, 26, L.brick, [.95, .95, 1]); for (const s of [-1, 1]) for (const w of [10, 20]) { S(s * 20 - 1.6, s * 20 + 1.6, 0, .7, w - 1.6, w + 1.6, stone); trees.push({ x: cx + s * 20, z: cz + w, s: .8 }); }
}
const PLAN = ['RRMMSRRR', 'RMDDDMPR', 'MDLDDLMR', 'SDDLDDMM', 'RMDDLBPR', 'HHCPHSHH']; // north to south
let hotels = 0, marks = 0;
for (let j = 0; j < 6; j++) for (let i = 0; i < 8; i++) {
  const x0 = (i - 4) * PITCH + RW, z0 = (j - 6) * PITCH + RW, cx = x0 + 33, cz = z0 + 33, zone = PLAN[j][i];
  blocks.push({ x0, z0, x1: x0 + 66, z1: z0 + 66, cx, cz, zone });
  if (zone === 'D') {
    const h = 60 + 75 * (1 - Math.min(1, Math.hypot(cx, cz + 240) / 260)) + R() * 35;
    if (R() < .45) tower(cx, cz, 30 + R() * 8, 30 + R() * 8, h * 1.15); else { tower(cx - 14, cz - 13, 16 + R() * 3, 18, h); tower(cx + 14, cz + 13, 16 + R() * 3, 18, h * (.55 + R() * .4)); midRise(cx + 15, cz - 15, 20, 18, 16 + R() * 18); midRise(cx - 15, cz + 15, 20, 18, 14 + R() * 14); }
  } else if (/[MSCB]/.test(zone)) { const n = solids.length, m = signs.length, old = boxes.length; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) midRise(cx + a * 14.5, cz + b * 14.5, 21 + R() * 5, 21 + R() * 5, 12 + R() * 28);
    if (zone !== 'M') { solids.length = n; signs.length = m; for (const b of boxes.slice(old)) removeBox(b); ({ S: station, C: police, B: bank })[zone](cx, cz); } } // the houses are planned first and then make room: that way the rest of the city stays the same
  else if (zone === 'R') for (const [a, b, n] of [[-1, -1, 0], [1, -1, 1], [-1, 1, 2], [1, 1, 3]]) house(cx + a * 14, cz + b * 14, n);
  else if (zone === 'H') { hotel(cx - 14, cz + 14, 24, 19, 16 + R() * 12, hotels++); hotel(cx + 14, cz + 14, 24, 19, 14 + R() * 16, hotels++); midRise(cx - 14, cz - 15, 24, 18, 14 + R() * 8); midRise(cx + 14, cz - 15, 24, 18, 12 + R() * 10); }
  else if (zone === 'L') landmark(marks++, cx, cz);
  else { // park with a fountain
    for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, r = 15 + (k % 3) * 5; trees.push({ x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r, s: .9 + R() * .6 }); }
    cylinders.push({ x: cx, z: cz, r: 5, y0: .1, y1: .9, side: L.walk, tint: [.95, .95, 1] }, { x: cx, z: cz, r: 4.4, y0: .9, y1: .93, side: L.plain, tint: [.12, .5, .65] }, { x: cx, z: cz, r: 1, y0: .9, y1: 3, side: L.walk, tint: [1, 1, 1] }); addBox(cx - 4, cx + 4, 0, .9, cz - 4, cz + 4); addBox(cx - 1, cx + 1, 0, 3, cz - 1, cz + 1);
  }
}
/* ---------- bridges to the second island ---------- */
const RED = [.8, .2, .11];
for (const b of BRIDGES) {
  ramps.push({ x0: b.x0, x1: b.x1, z0: b.z - 8, z1: b.z + 8, H: b.H, dir: 1, axis: 'x', deck: true, h: (x) => deckAt(b, x) + .03 });
  for (let x = b.x0; x < b.x1; x += 6) { const h = deckAt(b, x + 3); if (h > .5) for (const s of [-1, 1]) addBox(x, x + 6, h - 1.6, h + 1.1, b.z + s * 7.65 - .2, b.z + s * 7.65 + .2, 'side'); if (h > 3) addBox(x, x + 6, h - 1.6, h - .7, b.z - 7.4, b.z + 7.4, 'side'); }
  for (const x of TOWERS) { for (const s of [-1, 1]) solid(x - 1.3, x + 1.3, -13, 45, b.z + s * 9.6 - 1.3, b.z + s * 9.6 + 1.3, { tint: RED, top: L.plain }); for (const y of [6.4, 25, 42]) solid(x - .9, x + .9, y - (y < 9 ? .2 : 0), y + 1.6, b.z - 9, b.z + 9, { tint: RED, top: L.plain }); }
}

/* ---------- second island: airport, village, lighthouse, woods (its ground and roads: see east.js) ---------- */
export const jets = [], glows = []; // glows: x, y, z, colour of the lights beside the runway
{ const Q = rng(9090), white = { tint: [.95, .96, .98], top: L.plain }, big = (x0, x1, z0, z1, layer, tint, y = -.014) => paints.push({ x0, x1, z0, z1, y, layer, tint, big: true }), line = (x0, x1, z0, z1, tint = [.95, .95, .93], y = .012) => paints.push({ x0, x1, z0, z1, y, layer: L.plain, tint }), YEL = [1, .74, .08];
  // aprons, taxiway, runway marks
  big(798, 1218, -84, -12, L.walk, [.8, .8, .82]); big(660, 798, -66, -12, L.walk, [.8, .8, .82]); big(690, 1248, -12, 0, L.asphalt, [1.1, 1.1, 1.12]); for (const x of [690, 960, 1224]) { big(x, x + 24, 0, 18, L.asphalt, [1.1, 1.1, 1.12]); line(x + 11.8, x + 12.2, -6, 24, YEL); } line(690, 1248, -6.2, -5.8, YEL);
  big(AIR.x0, AIR.x1, AIR.z0, AIR.z1, L.runway, [1, 1, 1]); big(PLATE.x0, PLATE.x1, PLATE.z0, PLATE.z1, L.asphalt, [1.1, 1.1, 1.12], PLATE.y - .014);
  for (const e of [AIR.x0 + 6, AIR.x1 - 30]) for (let k = 0; k < 10; k++) line(e, e + 24, 21.6 + k * 3.7, 23.4 + k * 3.7); for (const e of [AIR.x0 + 90, AIR.x0 + 130, AIR.x1 - 114, AIR.x1 - 154]) for (const z of [27, 47]) line(e, e + 24, z, z + 4);
  for (const x of [900, 960, 1020, 1160]) { line(x - .2, x + .2, -74, -12, YEL); line(x - 3, x + 3, -66.2, -65.8, YEL); }
  for (let x = AIR.x0; x <= AIR.x1; x += 31) for (const z of [AIR.z0 - .9, AIR.z1 + .9]) glows.push([x, .35, z, [1, .9, .66]]); for (let z = AIR.z0 + 2; z < AIR.z1; z += 4.4) glows.push([AIR.x0 - 1, .3, z, [.2, 1, .35]], [AIR.x1 + 1, .3, z, [1, .14, .1]]); for (let x = 704; x < 1240; x += 36) glows.push([x, .25, .8, [.2, .45, 1]], [x, .25, -12.8, [.2, .45, 1]]);
  for (const b of BRIDGES) for (const s of [-1, 1]) { for (let x = b.x0 + 9; x < b.x1; x += 9) glows.push([x, ropeAt(b, x) + .4, b.z + s * 9.6, [1, .8, .48]]); for (const x of TOWERS) glows.push([x, TOP + 1, b.z + s * 9.6, [1, .1, .06]]); }
  // terminal
  solid(860, 1060, 0, 11, -108, -86, { side: L.glass, tint: [.72, .98, 1.1], top: L.plain }); solid(854, 1066, 11, 12.2, -113, -80, white); solid(925, 995, 12.2, 18.4, -106, -88, { side: L.glass, tint: [.72, .98, 1.1] }); solid(920, 1000, 18.4, 19.5, -111, -83, white);
  for (const z of [-113.1, -80]) solid(854, 1066, 11.3, 11.7, z, z + .1, { tint: [0, .85, 1], emis: .9, hit: false }); for (let x = 862; x <= 1058; x += 14) for (const z of [-111.6, -82]) solid(x - .4, x + .4, 0, 11, z - .4, z + .4, white);
  for (let x = 868; x < 1056; x += 47) solid(x, x + 40, 0, .35, -112.5, -110.4, { side: L.walk, top: L.walk, tint: [.8, .8, .8], hit: false }); solid(946, 974, 20.4, 29.4, -97.3, -96.7, { tint: [.05, .07, .12], top: L.plain }); for (const x of [950, 970]) solid(x - .3, x + .3, 19.5, 20.4, -97.3, -96.7, white); signs.push({ x: 960, y: 24.9, z: -96.5, w: 27, ry: 0, i: 7 }, { x: 960, y: 24.9, z: -97.5, w: 27, ry: Math.PI, i: 7 });
  for (const x of [900, 960, 1020]) { solid(x + 5.4, x + 8.6, 3.6, 6.8, -86, -60, { side: L.glass, tint: [.95, .98, 1], top: L.plain }); solid(x + 2.4, x + 8.6, 3.6, 6.8, -60, -56.8, white); solid(x + 6.6, x + 7.4, 0, 3.6, -59, -58, { tint: [.4, .42, .46] }); }
  for (const [x, z, n] of [[900, -46, 0], [960, -46, 1], [1020, -46, 2], [1160, -46, 3]]) { jets.push({ x, z, n }); addBox(x - 2, x + 2, 2, 6.3, z - 19, z + 17); addBox(x - 17, x + 17, 2.9, 3.7, z - 1, z + 7); addBox(x - .3, x + .3, 6.3, 12.4, z + 13, z + 19); addBox(x - 6.4, x + 6.4, 6, 6.5, z + 15, z + 19); addBox(x - 3.2, x + 3.2, 0, 2.6, z + 2, z + 4.6, 'lamp'); addBox(x - .4, x + .4, 0, 2.4, z - 15, z - 13.8, 'lamp'); }
  // control tower, hangars, fuel tanks
  cylinders.push({ x: 1128, z: -98, r: 3.2, y0: 0, y1: 33, side: L.plain, tint: [.93, .94, .96] }, { x: 1128, z: -98, r: 6.6, y0: 33, y1: 34.4, side: L.plain, tint: [.85, .25, .16] }, { x: 1128, z: -98, r: 6, y0: 34.4, y1: 39, side: L.glass, tint: [.7, 1, 1.05] }, { x: 1128, z: -98, r: 7, y0: 39, y1: 40.2, side: L.plain, tint: [.93, .94, .96] }, { x: 1128, z: -98, r: .25, y0: 40.2, y1: 50, side: L.plain, tint: [.9, .2, .15] }); addBox(1125.4, 1130.6, 0, 33, -100.6, -95.4); addBox(1123, 1133, 33, 40.2, -103, -93); solid(1118, 1138, 0, 5, -111, -103, { side: L.office, tint: [.95, .95, .98] }); glows.push([1128, 50.4, -98, [1, .1, .05]]);
  for (const [k, x] of [684, 730, 776].entries()) { const w = { tint: [.82, .85, .9], top: L.plain }; solid(x - 20, x - 19, 0, 11, -59, -29, w); solid(x + 19, x + 20, 0, 11, -59, -29, w); solid(x - 19, x + 19, 0, 11, -59, -58, w); solid(x - 21, x + 21, 11, 12.4, -60, -27.5, { tint: [[.85, .22, .16], [.15, .42, .75], [.95, .62, .1]][k], top: L.plain }); solid(x - 14, x + 14, 10.7, 11, -52, -50, { tint: [1, .97, .9], emis: .9, hit: false }); }
  for (const [x, z] of [[1240, -40], [1262, -40], [1251, -62]]) { cylinders.push({ x, z, r: 8.4, y0: 0, y1: 10, side: L.plain, tint: [.94, .95, .96] }, { x, z, r: 8.5, y0: 7.6, y1: 8.4, side: L.plain, tint: [.9, .3, .12] }); addBox(x - 6.6, x + 6.6, 0, 10, z - 6.6, z + 6.6); }
  for (let x = 800; x <= 1120; x += 40) lamps.push({ x, z: -119, dx: 0, dz: -1 }); for (const z of [-150, -215, -330]) lamps.push({ x: 697, z, dx: 1, dz: 0 });
  // village with its own petrol station
  station(747, -267); [[671, -182], [671, -226], [671, -270], [671, -314], [743, -186], [743, -326]].forEach(([x, z], n) => house(x, z, n));
  // lighthouse
  const lx = 664, lz = -520, ly = high(lx, lz) - .3; for (let k = 0; k < 7; k++) cylinders.push({ x: lx, z: lz, r: 4.4 - k * .27, y0: ly + k * 4.4, y1: ly + k * 4.4 + 4.4, side: L.plain, tint: k % 2 ? [.9, .16, .12] : [.97, .97, .96] }); cylinders.push({ x: lx, z: lz, r: 3.6, y0: ly + 30.8, y1: ly + 31.4, side: L.plain, tint: [.2, .2, .22] }, { x: lx, z: lz, r: 1.9, y0: ly + 31.4, y1: ly + 34.6, side: L.plain, tint: [1, .93, .66], emis: .95 }, { x: lx, z: lz, r: 2.6, y0: ly + 34.6, y1: ly + 35.6, side: L.plain, tint: [.9, .16, .12] }); addBox(lx - 3.2, lx + 3.2, ly, ly + 31, lz - 3.2, lz + 3.2); glows.push([lx, ly + 33, lz, [1, .92, .6]]);
  // the top of the mountain: a round place with a wall and a jump
  const py = PEAK.y; for (let k = 0; k < 9; k++) { const a = -2.5 + k * .36, x = PEAK.x + Math.cos(a) * 17, z = PEAK.z + Math.sin(a) * 17; solid(x - 1.4, x + 1.4, high(x, z) - .6, high(x, z) + .8, z - 1.4, z + 1.4, { side: L.walk, top: L.walk, tint: [.8, .77, .72] }); }
  // woods
  for (let k = 0, n = 0; k < 2600 && n < 260; k++) { const x = 640 + Q() * 640, z = -565 + Q() * 460, y = high(x, z); if (eastShore(x, z) > -48 || (x < 796 && z > -350 && z < -90) || z > -165 || y > 50 || pisteGap(x, z) < 17 || Math.hypot(high(x + 2, z) - y, high(x, z + 2) - y) > 1.25 || Math.sin(x * .031) + Math.sin(z * .04 + 1) + Q() * 1.6 < .5 || gapTo(x, z) < 12.5) continue; trees.push({ x, z, s: .95 + Q() * .8 }); n++; }
}
for (const { clear: q } of HOUSES) if (q) { const on = (x, z) => x > q[0] && x < q[1] && z > q[2] && z < q[3], gone = (l, x, z) => { for (let k = l.length; k--;) if (on(x(l[k]), z(l[k]))) l.splice(k, 1); }; for (const l of [trees, signs]) gone(l, (o) => o.x, (o) => o.z); gone(solids, (o) => (o.x0 + o.x1) / 2, (o) => (o.z0 + o.z1) / 2); for (const b of boxes.slice()) if (on((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2)) removeBox(b); }
for (const t of trees) { const y = terrain(t.x, t.z); addBox(t.x - .3, t.x + .3, y, y + 4, t.z - .3, t.z + .3, 'lamp'); }

/* ---------- street lamps ---------- */
for (let i = -4; i <= 4; i++) for (let j = -6; j < 0; j++) for (const [k, s] of [[22, 1], [58, -1]]) lamps.push({ x: i * PITCH + s * (RW + 1), z: j * PITCH + k, dx: -s, dz: 0 });
for (let j = -6; j <= 0; j++) for (let i = -4; i < 4; i++) for (const [k, s] of [[22, 1], [58, -1]]) if (!(j === 0 && s > 0)) lamps.push({ x: i * PITCH + k, z: j * PITCH + s * (RW + 1), dx: 0, dz: -s });
for (const [x, z] of [[-18, 24], [18, 24], [-14, 70], [18, 70], [44, 24], [44, 70]]) lamps.push({ x, z, dx: x > 30 ? -1 : 0, dz: x > 30 ? 0 : z < 40 ? 1 : -1 });
/* ---------- things that break. e: kilojoules a car spends on breaking it, hp: how much shooting or punching it takes, hard: how much it dents the car ---------- */
export const THINGS = { // w, h, d: how wide, high and deep in metres
  lamp: { w: .28, h: 7, d: .28, e: 60, hp: 900, hard: .2 }, hydrant: { w: .36, h: .8, d: .36, e: 22, hp: 60, hard: .1 }, bin: { w: .58, h: 1, d: .58, e: .8, hp: 40 }, bench: { w: 1.7, h: .9, d: .56, e: 6, hp: 80, hard: .03 }, mail: { w: .54, h: 1.28, d: .5, e: 10, hp: 120, hard: .05 },
  meter: { w: .16, h: 1.4, d: .16, e: 3.5, hp: 70 }, sign: { w: .1, h: 2.75, d: .1, e: 4, hp: 70 }, news: { w: .5, h: 1.06, d: .44, e: .8, hp: 40 }, stop: { w: 4.2, h: 2.5, d: 1.2, e: 22, hp: 150, hard: .06 }, booth: { w: .96, h: 2.4, d: .96, e: 11, hp: 110, hard: .04 },
  fence: { w: 2.9, h: 1, d: .1, e: 1.4, hp: 34 }, table: { w: 1, h: 2.5, d: .8, e: .8, hp: 30 }, sunbed: { w: .8, h: 2.3, d: 1.7, e: .7, hp: 30 }, boxes: { w: 1.5, h: 1.35, d: 1, e: .3, hp: 22 }, pump: { w: .95, h: 1.95, d: .5, e: 14, hp: 55, hard: .08 },
};
export const BREAKS = [], broken = []; // broken: what has just been hit, for the picture (see breaks.js)
export function mend(k) { k.gone = false; k.hp = THINGS[k.type].hp; k.box = addBox(...k.at); k.box.brk = k; }
export function snap(k, vx, vz, quiet) { if (k.gone) return false; k.gone = true; removeBox(k.box); broken.push([k, vx, vz, quiet]); return true; }
function thing(type, x, z, yaw = 0, up = 0) { const s = THINGS[type], turned = Math.abs(Math.sin(yaw)) > .5, a = (turned ? s.d : s.w) / 2, b = (turned ? s.w : s.d) / 2, y = terrain(x, z) + up, k = { type, x, y, z, yaw, n: BREAKS.length, at: [x - a, x + a, y, y + s.h, z - b, z + b, 'lamp'] }; BREAKS.push(k); mend(k); return k; }
for (const l of lamps) thing('lamp', l.x, l.z, Math.atan2(l.dx, l.dz)); // lamps come first, so both lists have the same numbers

/* ---------- seaside strip ---------- */
const palm = (x, z, s = 1) => { palms.push({ x, z, s: s * (.85 + R() * .35), r: R() * 6.28 }); addBox(x - .22, x + .22, -1, 6, z - .22, z + .22, 'lamp'); };
for (let x = -310; x <= 310; x += 24) { if (Math.abs(x) < 14) continue; palm(x, 9.4); }
for (let x = -340; x <= 340; x += 26) palm(x + R() * 8, 82 + R() * 6, 1.1);
for (let a = 0; a < 6.28; a += .11) { let r = 250; while (eastShore(EAST.x + Math.cos(a) * r, EAST.z + Math.sin(a) * r) < -27) r += 4; const x = EAST.x + Math.cos(a) * r, z = EAST.z + Math.sin(a) * r; if (gapTo(x, z) > 14 && !(z > -20 && z < 92 && (x < 700 || x > 1240))) palm(x, z, 1.05); }
for (const z of [22, 34, 62, 74]) { palm(-48.5, z); palm(48.5, z); } for (const x of [-12, 12]) { palm(x, 16); palm(x, 76); }
const W = [1, .985, .95], G = [.1, .16, .2];
solid(-46, -24, 3.6, 3.95, 27, 58, { tint: [.92, .9, .86], top: L.wood, topTint: [1, .85, .65] });

solid(-31.9, -26, 3.3, 3.55, 58, 58.15, { tint: [1, .15, .75], emis: 1, hit: false }); solid(-26, -25.8, 3.3, 3.5, 28, 58, { tint: [0, .9, 1], emis: 1, hit: false }); solid(-46.5, -30.95, 7.35, 7.5, 58.3, 58.36, { tint: [1, .5, .05], emis: 1, hit: false });
solid(-42, -28, 0, .35, 61, 73, { tint: [.96, .95, .92], top: L.walk }); solid(-41, -29, .35, .4, 62, 72, { tint: [.1, .62, .78], top: L.plain, topTint: [.1, .62, .78], hit: false });
for (const [a, b] of [[-50, -34], [-32, -10], [10, 32], [34, 50]]) { solid(a, b, 0, 1.3, 11, 11.6, { side: L.brick, top: L.walk, tint: [1, .95, .9] }); } for (const x of [-33, -9, 9, 33]) { solid(x - .7, x + .7, 0, 2.6, 10.6, 12, { side: L.brick, top: L.walk, tint: [1, .9, .85] }); solid(x - .35, x + .35, 2.6, 3.1, 11, 11.7, { tint: [1, .85, .5], emis: .8, hit: false }); }
signs.push({ x: -36, y: 9.6, z: 54.8, w: 13, ry: 0, i: 0 });
/* ---------- homes. The furniture has the numbers of the beach house; the other homes use the same pieces, moved to their own place ---------- */
{ let ox = 0, oy = 0, oz = 0, p = null; // where the piece that is being built goes, and the home's colours
const soft = (x0, x1, y0, y1, z0, z1, tint, o) => solid(x0 + ox, x1 + ox, y0 + oy, y1 + oy, z0 + oz, z1 + oz, { tint, top: L.plain, ...o }), ground = (x0, x1, z0, z1, layer, tint, y = .02) => paints.push({ x0: x0 + ox, x1: x1 + ox, z0: z0 + oz, z1: z1 + oz, y: y + oy, layer, tint });
const round = (...l) => cylinders.push(...l.map((c) => ({ ...c, x: c.x + ox, z: c.z + oz, y0: c.y0 + oy, y1: c.y1 + oy }))), hit = (x0, x1, y0, y1, z0, z1, kind) => addBox(x0 + ox, x1 + ox, y0 + oy, y1 + oy, z0 + oz, z1 + oz, kind), oak = { top: L.wood, topTint: [1, .82, .6] }, lamp = { emis: 1, hit: false }, D = VILLA.wall, cloth = (c) => (p.sofa ? p.sofa.map((v) => v * c[2] * 2.1) : c);
const PIECES = {
  shop() { soft(-38.6, -33.6, 0, .92, 28.35, 28.95, [.75, .1, .09], { top: L.plain, topTint: [.5, .52, .56] }); for (let k = 0; k < 4; k++) soft(-38.5 + k * 1.24, -37.42 + k * 1.24, .12 + 0, .8, 28.95, 28.98, [.6, .07, .06], { hit: false }); soft(-38.6, -33.6, 1.3, 2.3, 28.3, 28.36, [.3, .32, .37], { hit: false }); for (let k = 0; k < 9; k++) soft(-38.3 + k * .55, -38.2 + k * .55, 2.15 - .3 - (k * 7 % 4) * .12, 2.15, 28.36, 28.4, [[.6, .62, .66], [.95, .7, .1], [.8, .1, .08]][k % 3], { hit: false }); for (const x of [-32.6, -31.8]) round(...[0, 1, 2].map((k) => ({ x, z: 28.95, r: .36, y0: .02 + k * .24, y1: .24 + k * .24, side: L.plain, tint: [.07, .07, .08] }))); hit(-33, -31.4, 0, .75, 28.4, 29.3); },
  tv() { ground(-39.8, -33.8, 47.2, 51.6, L.plain, [.2, .23, .32], .03); ground(-39.5, -34.1, 47.5, 51.3, L.plain, p.rug, .04); soft(-38.3, -35.3, .95, 2.65, D + .15, D + .22, [.03, .035, .05], { hit: false }); soft(-39.5, -34.1, .28, .62, D + .15, D + .65, [.16, .12, .1], oak); // the screen itself: see house.js
  },
  sofa() { soft(-39.4, -34.2, .02, .42, 50.3, 51.3, cloth([.22, .3, .46])); soft(-39.4, -34.2, .42, .86, 51.02, 51.34, cloth([.2, .27, .42])); for (const x of [-39.7, -34.24]) soft(x, x + .34, .02, .62, 50.3, 51.34, cloth([.18, .25, .4])); for (let k = 0; k < 3; k++) soft(-39.3 + k * 1.72, -37.66 + k * 1.72, .42, .54, 50.3, 51, cloth([.27, .36, .54]), { hit: false }); soft(-38.9, -38.45, .54, .92, 50.75, 51, [1, .72, .2], { hit: false }); soft(-35.2, -34.75, .54, .92, 50.75, 51, [.95, .2, .5], { hit: false });
    soft(-37.7, -35.9, .34, .4, 48.4, 49.3, [.5, .35, .24], oak); for (const x of [-37.6, -36.08]) for (const z of [48.45, 49.17]) soft(x, x + .08, 0, .34, z, z + .08, [.12, .12, .13], { hit: false }); },
  kitchen() { soft(-35.6, -27.4, 0, .9, 57.05, 57.7, p.kitchen); soft(-35.7, -27.3, .9, .96, 57, 57.7, [.16, .17, .19], { hit: false }); soft(-35.6, -27.4, 1.55, 2.35, 57.33, 57.7, p.kitchen, { hit: false }); soft(-35.5, -27.5, 1.5, 1.55, 57.36, 57.6, [1, .92, .75], lamp); soft(-36.6, -35.75, 0, 2.05, 56.95, 57.7, [.7, .72, .76]); soft(-31.9, -31, .96, .98, 57.1, 57.6, [.03, .03, .04], { hit: false }); },
  island() { soft(-34, -29.4, 0, .92, 53.9, 54.9, [.24, .27, .34]); soft(-34.15, -29.25, .92, .98, 53.75, 55.05, [.95, .95, .94], { hit: false }); for (const x of [-33.2, -31.7, -30.2]) { round({ x, z: 53.2, r: .2, y0: .62, y1: .7, side: L.plain, tint: [.85, .3, .15] }, { x, z: 53.2, r: .04, y0: 0, y1: .62, side: L.plain, tint: [.3, .3, .33] }); soft(x - .1, x + .1, 2.35, 2.6, 54.3, 54.5, [1, .85, .5], lamp); soft(x - .01, x + .01, 2.6, 3.6, 54.39, 54.41, [.1, .1, .1], { hit: false }); } },
  bed() { ground(-45.4, -41.2, 51.9, 57.2, L.plain, p.mat, .03); soft(-45.6, -43.1, .05, .42, 53.6, 55.8, [.4, .28, .2]); soft(-45.55, -43.15, .42, .62, 53.65, 55.75, [.96, .95, .93], { hit: false }); soft(-44.75, -43.1, .5, .68, 53.6, 55.8, p.bed, { hit: false }); soft(-45.7, -45.58, .1, 1.25, 53.4, 56, [.35, .24, .17]); for (const z of [53.85, 54.85]) soft(-45.5, -44.95, .62, .76, z, z + .75, [1, 1, 1], { hit: false }); for (const z of [52.9, 56.2]) { soft(-45.6, -45.1, 0, .5, z, z + .45, [.35, .24, .17], oak); soft(-45.45, -45.25, .5, .85, z + .12, z + .33, [1, .85, .55], lamp); } },
  closet() { soft(-45.7, -45.05, 0, 2.4, 46.2, 49.8, [.42, .29, .2]); for (let k = 0; k < 4; k++) soft(-45.06, -45.03, .06, 2.34, 46.23 + k * .9, 47.07 + k * .9, k === 1 ? [.75, .85, .95] : [.55, .4, .28], { hit: false }); soft(-45.68, -45.64, 1.55, 2.5, 53.9, 55.5, [1, .45, .2], { emis: .35, hit: false }); soft(-40.6, -40.56, 1.2, 2.4, 53.6, 56.4, [.1, .6, .7], { emis: .3, hit: false }); },
  plants() { for (const [x, z] of p.plants) { round({ x, z, r: .24, y0: 0, y1: .5, side: L.plain, tint: [.92, .92, .9] }); hit(x - .2, x + .2, 0, 1.4, z - .2, z + .2, 'lamp'); for (let k = 0; k < 7; k++) { const a = k * 2.4, r = .08 + (k % 3) * .1; soft(x + Math.cos(a) * r - .13, x + Math.cos(a) * r + .13, .5 + k * .09, .78 + k * .12, z + Math.sin(a) * r - .13, z + Math.sin(a) * r + .13, [.12 + (k % 2) * .06, .42 + (k % 3) * .08, .16], { hit: false }); } } },
  lights() { for (const [x, z] of p.lights) soft(x - .55, x + .55, 3.52, 3.59, z - .55, z + .55, [1, .95, .85], lamp); },
  lounge() { // only the luxury villa: a pool table, a bar, a fish tank and a running machine
    ground(-45.7, -26, 57.7, 65.1, L.wood, [.62, .42, .3]); ground(-36.4, -29.6, 59.4, 63.9, L.plain, [.13, .12, .16], .03);
    soft(-34.6, -31.4, .5, .82, 60.7, 62.5, [.32, .18, .1]); soft(-34.45, -31.55, .82, .86, 60.85, 62.35, [.05, .5, .3], { hit: false }); for (const x of [-34.5, -31.7]) for (const z of [60.8, 62.2]) soft(x, x + .2, 0, .5, z, z + .2, [.24, .13, .08], { hit: false }); for (const [x, z, t] of [[-33.6, 61.3, [1, .8, .1]], [-33.3, 61.8, [.85, .1, .1]], [-32.4, 61.5, [.95, .95, .95]], [-32.9, 61.2, [.1, .3, .8]], [-32.2, 62, [.08, .08, .1]]]) round({ x, z, r: .05, y0: .86, y1: .95, side: L.plain, tint: t }); soft(-34, -32, 2.3, 2.45, 61.4, 61.8, [1, .9, .65], lamp);
    soft(-45.7, -45.2, 0, 2.5, 58.6, 62.4, [.2, .13, .1]); for (let k = 0; k < 14; k++) for (const y of [1.15, 1.75]) soft(-45.2, -45.05, y, y + .34, 58.8 + k * .25, 58.9 + k * .25, [[.2, .6, .3], [.8, .5, .1], [.7, .1, .15], [.6, .8, .9]][(k + (y > 1.5 ? 1 : 0)) % 4], { hit: false }); soft(-45.2, -45.1, 1.05, 1.1, 58.7, 62.3, [1, .3, .7], lamp); soft(-43.6, -42.9, 0, 1.08, 58.6, 62.4, [.16, .12, .13]); soft(-43.75, -42.75, 1.08, 1.14, 58.5, 62.5, [.92, .9, .86], { hit: false }); for (const z of [59.3, 60.5, 61.7]) round({ x: -42.2, z, r: .2, y0: .7, y1: .78, side: L.plain, tint: [.7, .1, .2] }, { x: -42.2, z, r: .04, y0: 0, y1: .7, side: L.plain, tint: [.8, .7, .4] });
    soft(-41, -38, 0, .7, 64.4, 65.1, [.1, .1, .12]); soft(-41, -38, .7, 1.7, 64.4, 65.1, [.1, .55, .8], { emis: .55 }); soft(-41.05, -37.95, 1.7, 1.78, 64.35, 65.1, [.1, .1, .12], { hit: false }); for (const [x, y, t] of [[-40.4, 1.1, [1, .5, .1]], [-39.6, 1.4, [1, .85, .2]], [-38.7, 1, [1, .3, .5]]]) soft(x, x + .22, y, y + .12, 64.37, 64.4, t, lamp);
    soft(-28.2, -27.3, 0, .22, 62.2, 64.2, [.12, .12, .14]); soft(-28.2, -27.3, .22, 1.35, 64.1, 64.2, [.2, .2, .24]); soft(-28, -27.5, 1.1, 1.4, 64.05, 64.1, [.2, .9, 1], lamp); for (const x of [-37.5, -29]) soft(x - .55, x + .55, 3.52, 3.59, 60.9, 62, [1, .95, .85], lamp);
  },
};
const flight = (x0, x1, from, dir, y0, y1, along = 'z') => { // stairs. from: where the first step starts, dir: which way they go up. Answers where they end
  const n = Math.round((y1 - y0) / .2), run = .28, wood = { ...oak, top: L.wood }, side = along === 'z' ? [x1 - .06, x1 + .02] : [x0 + .06, x0 - .02]; for (let k = 0; k < n; k++) { const a = from + dir * k * run, b = a + dir * run, y = y0 + (y1 - y0) * (k + 1) / n, lo = Math.min(a, b), hi = Math.max(a, b); along === 'z' ? soft(x0, x1, Math.max(y0, y - .5), y, lo, hi, [.9, .88, .84], wood) : soft(lo, hi, y0, y, x0, x1, [.9, .88, .84], wood); if (along === 'z') { rails.push([[side[0] + ox, y + oy, (a + b) / 2 + oz], [side[0] + ox, y + oy + .95, (a + b) / 2 + oz], .012, 0]); if (k % 2) hit(side[0], side[1], y - .2, y + 1, Math.min(a, b) - run, Math.max(a, b), 'lamp'); } } const end = from + dir * n * run;
  if (along === 'z') rails.push([[side[0] + ox, y0 + oy + 1.02, from + oz], [side[0] + ox, y1 + oy + 1.02, end + oz], .03, 1]); return end;
};
const fence = (x0, z0, x1, z1, y) => { // glass with a handrail, so that nobody walks over the edge. You can still climb over it
  const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / 2)), at = (k) => [x0 + (x1 - x0) * k / n + ox, z0 + (z1 - z0) * k / n + oz]; for (let k = 0; k <= n; k++) { const [x, z] = at(k); rails.push([[x, y + oy, z], [x, y + oy + 1.02, z], .02, 0]); } const [a, b] = [at(0), at(n)]; rails.push([[a[0], y + oy + 1.04, a[1]], [b[0], y + oy + 1.04, b[1]], .032, 1]);
  const t = Math.abs(x1 - x0) > Math.abs(z1 - z0) ? [0, .02] : [.02, 0], q = [Math.min(x0, x1) - t[0], Math.max(x0, x1) + t[0], Math.min(z0, z1) - t[1], Math.max(z0, z1) + t[1]]; panes.push([q[0] + ox, q[1] + ox, y + oy + .1, y + oy + .94, q[2] + oz, q[3] + oz]); hit(q[0] - .03, q[1] + .03, y, y + 1.05, q[2] - .03, q[3] + .03, 'lamp');
};
const pad = (x, y, z, r, name) => { HELIPADS.push({ x: x + ox, y: y + oy, z: z + oz, r, name }); };
// The floor above. U: x0, x1, z0 (its south wall is the south wall of the house), y: floor, high: ceiling, stair: where the staircase stands, roof: [x0, x1, z0, z1], step: stairs to the roof
function storey(V, U) {
  const { x0, x1, z0, y, high, stair: s } = U, z1 = V.z1, top = y + high, put = (a, b, c, d, e, f) => soft(a, b, c, d, e, f, p.wall.tint, { side: p.wall.side, top: L.roof }), T = y + 2.9, white = [.96, .95, .92], w = { hit: false };
  /* the staircase stands against the south wall */
  soft(s, s + 1.4, 0, .03, z1 - .3, z1 + 1.6, [.8, .62, .46], oak); flight(z1, z1 + 1.6, s + 1.4, 1, 0, y, 'x'); soft(s + 6.99, s + 8.35, y - .3, y, z1, z1 + 1.6, white, oak); put(s - .25, s, 0, T, z1, z1 + 1.85); put(s + 8.35, s + 8.6, 0, T, z1, z1 + 1.85); pierce(put, 'x', s, s + 8.35, z1 + 1.6, z1 + 1.85, 0, T, [[s + 1.9, s + 3.5, 1.9, 3.3, true], [s + 5.2, s + 7.9, y + .9, y + 2.4, true]], oy); soft(s - .35, s + 8.7, T, T + .2, z1, z1 + 1.95, white); soft(s + 3.4, s + 4.6, T - .07, T, z1 + .5, z1 + 1.1, [1, .95, .85], lamp); rails.push([[s + 1.4 + ox, 1.05 + oy, z1 + 1.54 + oz], [s + 6.9 + ox, y + 1.05 + oy, z1 + 1.54 + oz], .025, 1]);
  /* walls, windows, the way to the terrace */
  const mid = (a, b) => (a + b) / 2, wx = mid(x0, x1), wz = [z0 + 1.2, Math.min(z0 + 5.4, z1 - 11.6)]; pierce(put, 'x', x0, x1, z1 - .25, z1, y, top, [[s + 7.05, s + 8.25, y, y + 2.3]]); pierce(put, 'x', x0 + .25, x1 - .25, z0, z0 + .25, y, top, [[wx - 4.6, wx - .4, y + .7, y + 2.6, true], [wx + .4, wx + 4.6, y + .7, y + 2.6, true]], oy);
  pierce(put, 'z', z0, z1 - .25, x0, x0 + .25, y, top, [[z1 - 13.6, z1 - 10.9, y + .8, y + 2.4, true]].filter((h) => h[0] > z0 + 1), oy); pierce(put, 'z', z0, z1 - .25, x1 - .25, x1, y, top, [[...wz, y + .4, y + 2.7, true], [z1 - 4.2, z1 - 2.6, y, y + 2.35]].filter((h) => h[1] - h[0] > 1), oy);
  soft(x0 + .25, x1 - .25, y, y + .02, z0 + .25, z1 - .25, p.floor, { top: L.wood, topTint: p.floor }); if (U.roof) { const [a, b, c, d] = U.roof; soft(a, b, top, top + .35, c, d, white, { top: L.walk, topTint: [.9, .9, .92] }); }
  for (let k = z1 - 2.6; k > z0 + 1; k -= 5.2) for (const x of [x0 + 3.4, x1 - 3.4]) soft(x - .5, x + .5, top - .08, top, k - .5, k + .5, [1, .95, .85], lamp);
  /* lounge with a television on a half wall, bed, wardrobe, desk, weights */
  const Z = z1 - 10.4, keep = [ox, oy, oz], move = (x, z) => { ox = keep[0] + x; oy = keep[1] + y + .02; oz = keep[2] + z; }, home = () => { [ox, oy, oz] = keep; }; put(x0 + 3.6, x0 + 10.2, y, y + 2.5, Z - .15, Z);
  move(x0 + 6.8 + 36.8, Z - D - .15); PIECES.tv(); PIECES.sofa(); move(x0 + .3 + 45.7, z1 - 9 - 53.6); PIECES.bed(); home(); const Y = y + .02;
  soft(x0 + .28, x0 + .95, Y, Y + 2.3, z1 - 5.4, z1 - 1.8, [.42, .29, .2]); for (let k = 0; k < 4; k++) soft(x0 + .95, x0 + .98, Y + .06, Y + 2.24, z1 - 5.37 + k * .9, z1 - 4.53 + k * .9, k === 1 ? [.75, .85, .95] : [.55, .4, .28], w);
  soft(x0 + 5, x0 + 7.4, Y + .7, Y + .76, Z - .95, Z - .15, [.5, .35, .24], oak); for (const x of [5.05, 7.25]) soft(x0 + x, x0 + x + .1, Y, Y + .7, Z - .9, Z - .2, [.12, .12, .13], w); soft(x0 + 5.6, x0 + 6.8, Y + .9, Y + 1.5, Z - .3, Z - .24, [.03, .03, .04], w); soft(x0 + 5.65, x0 + 6.75, Y + .95, Y + 1.45, Z - .31, Z - .3, [.2, .6, 1], lamp); soft(x0 + 5.8, x0 + 6.5, Y + .76, Y + .79, Z - .8, Z - .55, [.1, .1, .11], w); soft(x0 + 5.9, x0 + 6.5, Y + .38, Y + .48, Z - 1.7, Z - 1.15, [.1, .1, .12]); soft(x0 + 5.9, x0 + 6.5, Y + .48, Y + 1.15, Z - 1.76, Z - 1.68, [.1, .1, .12], w);
  if (Z - z0 > 5) { const gx = x1 - 3.2, gz = z0 + 3; soft(gx - .25, gx + .25, Y + .35, Y + .45, gz - .9, gz + .7, [.12, .12, .13]); for (const k of [-.55, .55]) soft(gx + k - .04, gx + k + .04, Y, Y + 1.05, gz - .75, gz - .67, [.7, .1, .1], w); rails.push([[gx - .95 + ox, Y + 1.08 + oy, gz - .71 + oz], [gx + .95 + ox, Y + 1.08 + oy, gz - .71 + oz], .022, 0]); for (const k of [-.85, .85]) soft(gx + k - .05, gx + k + .05, Y + .87, Y + 1.29, gz - .92, gz - .5, [.1, .1, .11], w); soft(x0 + .3, x0 + .65, Y, Y + 2.1, z0 + 1, z0 + 4.2, [.35, .24, .17], oak); for (let k = 0; k < 22; k++) soft(x0 + .62, x0 + .7, Y + .3 + (k % 4) * .48, Y + .62 + (k % 4) * .48, z0 + 1.1 + Math.floor(k / 4) * .5 + (k % 4) * .07, z0 + 1.22 + Math.floor(k / 4) * .5 + (k % 4) * .07, [[.75, .2, .15], [.15, .35, .6], [.9, .75, .3], [.2, .5, .3]][k % 4], w); }
  if (U.step) { const e = flight(x1 + .02, x1 + 1.15, z1 - 5.6, -1, y, top + .35); fence(x1 + 1.1, e, x1 + .1, e - .05, y); }
  V.beds.push([x0 + .3 + 45.7 - 42.4, y, z1 - 9 - 53.6 + 53.4]); V.closets.push([x0 + 1.8, y, z1 - 3.6]); V.tvs.push([x0 + 6.8, y + 1.82, Z + .085]); for (const x of [-38.45, -36.8, -35.1]) V.sofas.push([x + x0 + 43.6, y, Z - D - .15 + 50.72, 1]);
}
const ABOVE = { // where the floor above stands
  beach: (V) => ({ x0: -45, x1: -31, z0: 31, y: 3.95, high: 3.3, stair: -40.6, roof: [-46.5, -30.98, 29.5, 58.3], step: true }),
  town: (V) => ({ x0: V.x0, x1: V.x1, z0: V.z0, y: 3.95, high: 3.2, stair: V.x0 + 5.4 }),
  coast: (V) => ({ x0: V.x0, x1: V.x1 - 2, z0: V.wall - 5, y: 3.95, high: 3.2, stair: V.x0 + 5.4, roof: [V.x0 - .3, V.x1 - 1.98, V.wall - 5.3, V.z1 + .3], step: true }),
  lux: (V) => ({ x0: V.x0 + 1, x1: V.x1 - 2.5, z0: V.z0 + 5, y: 4, high: 3.65, stair: V.x0 + 8.6, roof: [V.x0 - .2, V.x1 - 2.48, V.z0 + 3.6, V.z1 + .3], step: true }),
};
const LOOKS = { // colours, and which pieces stand where: [piece, moved along x, moved along z]
  beach: { wall: { tint: W }, floor: [1.05, .85, .62], rug: [.78, .74, .68], kitchen: [.93, .93, .92], bed: [.16, .36, .55], mat: [.62, .3, .34], plants: [[-27.1, 56.9], [-40, 46.1], [-32.4, 46.1]], lights: [[-42.9, 49.5], [-37, 48.9], [-30.5, 50.5]] },
  flat: { wall: { side: L.brick, tint: [1, .9, .82] }, floor: [.8, .62, .46], rug: [.55, .5, .42], sofa: [.62, .34, .2], kitchen: [.62, .7, .66], bed: [.75, .55, .2], mat: [.3, .32, .4], plants: [[-41.4, 46.1]], lights: [[-43, 50], [-36, 49.4]], pieces: [['tv', -1, 0], ['sofa', -1, 0], ['kitchen', -3.95, -4.05], ['bed', 0, -3.1]] },
  town: { wall: { side: L.brick, tint: [1, .72, .62] }, floor: [.92, .66, .44], rug: [.5, .16, .16], sofa: [.2, .5, .34], kitchen: [.3, .42, .38], bed: [.55, .15, .2], mat: [.75, .7, .6] },
  coast: { wall: { side: L.wood, tint: [1.15, 1.25, 1.3] }, floor: [1.15, 1, .82], rug: [.3, .55, .66], sofa: [.85, .82, .74], kitchen: [.55, .78, .86], bed: [.2, .62, .66], mat: [.9, .88, .8] },
  lux: { wall: { tint: [.97, .96, .95] }, floor: [.5, .36, .27], rug: [.16, .16, .2], sofa: [.9, .88, .84], kitchen: [.12, .13, .16], bed: [.5, .1, .3], mat: [.85, .7, .4] },
};
function home(V) {
  p = { ...LOOKS.beach, ...LOOKS[V.look] }; const at = (x, z) => { ox = V.x0 + 46 + x; oy = V.y; oz = V.wall - D + z; }, { x0, x1, z0, z1, wall: M } = V, H = 3.6, wall = (a, b, c, d, e, f) => soft(a, b, c, d, e, f, p.wall.tint, { side: p.wall.side, top: L.roof }); ox = oz = 0; oy = V.y;
  /* the walls, with openings for the garage doors, the front door, the windows and the way between the rooms */
  wall(x0, x0 + .3, 0, H, z0, z1); wall(x0 + .3, x1 - .3, 0, H, z0, z0 + .3); const U = ABOVE[V.look]?.(V); pierce(wall, 'x', x0 + .3, x1 - .3, z1 - .3, z1, 0, H, U ? [[U.stair + .15, U.stair + 1.35, 0, 2.3]] : []); wall(x0 + .3, V.pass[0], 0, H, M - .15, M + .15); wall(V.pass[1], x1 - .3, 0, H, M - .15, M + .15); wall(...V.pass, 2.3, H, M - .15, M + .15);
  const holes = [...V.doors.map((d) => [...d, 0, V.high]), [...V.front, 0, 2.3], ...V.wins.map((w) => [...w, .45, 3.05])]; let z = z0; for (const [a, b, lo, hi] of holes) { wall(x1 - .3, x1, 0, H, z, a); if (lo) wall(x1 - .3, x1, 0, lo, a, b); wall(x1 - .3, x1, hi, H, a, b); z = b; } wall(x1 - .3, x1, 0, H, z, z1); for (const [a, b] of V.wins) for (const k of [1, 2]) soft(x1 - .2, x1 - .1, .45, 3.05, a + (b - a) / 3 * k - .04, a + (b - a) / 3 * k + .04, [.12, .13, .15]);
  /* garage */
  ground(x0 + .3, x1, z0 + .3, M - .15, L.walk, [.62, .64, .68]); for (const s of [V.slots[0] - 1.575, ...V.slots.map((s) => s + 1.575)]) ground(x0 + .6, x0 + 6.6, s - .05, s + .05, L.plain, [.95, .95, .95], .03); for (const [a, b] of V.doors) ground(x1 - .6, x1 + .1, a, b, L.hazard, [1, 1, 1], .03); for (const x of [3, 10, 16]) if (x0 + x < x1 - 2) for (let s = z0 + 4.5; s < M - 2.9; s += 8.4) soft(x0 + x - .12, x0 + x + .12, 3.5, 3.58, s - 2.4, s + 2.4, [1, .98, .94], lamp); soft(x0 + .32, x0 + .38, 2.55, 2.7, z0 + .6, M - .35, [.1, .75, 1], lamp);
  at(0, z0 - V.wall + 17.35); PIECES.shop(); ox = oz = 0; ground(x0 + .3, x1, M + .15, M + V.living - .3, L.wood, p.floor);
  for (const [name, x, z] of p.pieces || [['tv', 0, 0], ['sofa', 0, 0], ['kitchen', 0, 0], ['island', 0, 0], ['bed', 0, 0], ['closet', 0, 0]]) { at(x, z); PIECES[name](); } at(0, 0); if (!p.pieces) wall(-40.75, -40.6, 0, H, 52.6, 57.7); PIECES.plants(); PIECES.lights();
  if (V.look === 'lux') { PIECES.lounge(); wall(-45.7, -40.3, 0, H, 57.7, 58); wall(-36.9, -26.3, 0, H, 57.7, 58); wall(-40.3, -36.9, 2.3, H, 57.7, 58); }
  ox = oz = 0; const put = (x, z, y = 0) => [x + V.x0 + 46, y, z + V.wall - D], off = (name) => (p.pieces || []).find((q) => q[0] === name) || ['', 0, 0], [, kx, kz] = off('kitchen'), [, sx, sz] = off('sofa');
  V.stove = put(-31.45 + kx, 56.4 + kz); V.fridge = put(-36.2 + kx, 56.35 + kz); V.beds = [[V.bed[0], 0, V.bed[1]]]; V.closets = V.closet ? [[V.closet[0], 0, V.closet[1]]] : []; V.tvs = [[V.tv, 1.8, V.wall + .235]]; V.sofas = [-38.45, -36.8, -35.1].map((x) => [...put(x + sx, 50.72 + sz), 1]); V.stools = p.pieces ? [] : [-33.2, -31.7, -30.2].map((x) => [...put(x, 53.2), 0]); // where you cook, sleep, sit and change
  if (U) storey(V, U); OUTSIDE[V.look]?.(V, z0, z1, M);
  /* air conditioners, gutters and rain pipes */
  if (V.look !== 'flat') for (const k of [3, 9]) { soft(x0 - .55, x0, 2.3, 3.1, z0 + k, z0 + k + 1.1, [.88, .88, .87]); soft(x0 - .57, x0 - .54, 2.42, 2.98, z0 + k + .1, z0 + k + .75, [.16, .17, .19], { hit: false }); } for (const [x, z] of [[x0 + .4, z0 - .09], [x1 - .4, z0 - .09]]) round({ x, z, r: .05, y0: 0, y1: 3.6, side: L.plain, tint: [.72, .72, .74] }); soft(x0, x1, 3.42, 3.56, z0 - .16, z0, [.72, .72, .74], { hit: false });
}
const HEDGE = { side: L.grass, top: L.grass, topTint: [.8, 1, .8] }, tree = (x, z, s) => { trees.push({ x, z, s }); const y = terrain(x, z); addBox(x - .3, x + .3, y, y + 4, z - .3, z + .3, 'lamp'); };
const OUTSIDE = { // what the homes look like from the street
  beach(V) { fence(-24.1, 27.1, -24.1, 57.9, 3.95); fence(-32, 57.9, -24.1, 57.9, 3.95); fence(-45.9, 27.1, -24.1, 27.1, 3.95); fence(-45.9, 27.1, -45.9, 31, 3.95); pad(-38.7, 7.6, 43.5, 6, 'Beach House');
    for (const z of [33, 36.5]) { soft(-27.2, -25.2, 3.95, 4.28, z, z + .75, [.95, .93, .88]); soft(-25.5, -25.2, 4.28, 4.75, z, z + .75, [.95, .93, .88], { hit: false }); } soft(-26.4, -25.2, 3.95, 4.85, 53.2, 53.9, [.12, .12, .13]); soft(-26.35, -25.25, 4.85, 4.9, 53.22, 53.88, [.5, .5, .52], { hit: false }); },
  drive(V, to) { for (const [a, b] of V.doors) ground(V.x1 + .1, to, a, b, L.asphalt, [1.12, 1.12, 1.14]); ground(V.x1, to, V.front[0] - .2, V.front[1] + .2, L.brick, [.95, .9, .86], .03); soft(V.x1, V.x1 + .12, 2.45, 2.75, V.front[0] + .4, V.front[1] - .4, [1, .85, .5], lamp); },
  flat(V, z0, z1, M) { const { x0, x1 } = V; this.drive(V, x1 + 9); soft(x0 - .1, x1 + .1, 3.6, 3.95, z0 - .1, z1 + .1, [.85, .82, .78]); soft(x0, x1, 3.95, 19.95, z0, z1, [1, .93, .85], { side: L.brickwin, top: L.roof }); soft(x0 - .35, x1 + .35, 19.95, 20.6, z0 - .35, z1 + .35, [.82, .78, .72], { top: L.roof });
    for (let k = 0; k < 5; k++) for (const z of [z0 + 4.2, z1 - 4.2]) { const y = 4 + k * 3.2; soft(x1, x1 + 1.3, y, y + .16, z - 1.6, z + 1.6, [.7, .7, .72], { hit: false }); soft(x1 + 1.24, x1 + 1.3, y + .16, y + 1.05, z - 1.6, z + 1.6, [.14, .16, .2], { hit: false }); if ((k + (z > M ? 1 : 0)) % 2) soft(x1 + .9, x1 + 1.2, y + .16, y + .6, z - 1.3, z + 1.1, [.2, .5, .22], { hit: false }); } soft(x1, x1 + 1.4, 2.85, 3, M + .3, M + 2.6, [.1, .42, .34], { hit: false });
    soft(x0 + 3, x0 + 6.4, 20.6, 23, z0 + 3, z0 + 6.4, [.72, .7, .68], { hit: false }); round({ x: x0 + 10, z: z1 - 4, r: 1.7, y0: 21.8, y1: 24.8, side: L.wood, tint: [.75, .55, .4] }, { x: x0 + 10, z: z1 - 4, r: 1.85, y0: 24.8, y1: 25.2, side: L.plain, tint: [.3, .3, .33] }); for (const x of [-1.1, 1.1]) for (const z of [-1.1, 1.1]) soft(x0 + 10 + x - .1, x0 + 10 + x + .1, 20.6, 21.8, z1 - 4 + z - .1, z1 - 4 + z + .1, [.3, .3, .33], { hit: false }); tree(x1 + 3.6, z1 + 3, .8); },
  town(V, z0, z1, M) { const { x0, x1 } = V, pale = [.95, .93, .88], red = { top: L.brick, topTint: [.55, .3, .26] }; this.drive(V, x1 + 9); soft(x0 - .25, x1 + .25, 3.6, 3.95, z0 - .25, z1 + .25, pale); soft(x0, x1, 7.15, 10.35, z0, z1, [1, .72, .62], { side: L.brickwin }); soft(x1, x1 + 1.7, 3.75, 3.95, z1 - 6.5, z1 - 1.4, pale, { top: L.wood }); fence(x1 + 1.62, z1 - 6.45, x1 + 1.62, z1 - 1.45, 3.95); fence(x1 + .05, z1 - 6.45, x1 + 1.62, z1 - 6.45, 3.95); fence(x1 + .05, z1 - 1.45, x1 + 1.62, z1 - 1.45, 3.95); soft(x0 - .3, x1 + .3, 7, 7.2, z0 - .3, z1 + .3, pale, { hit: false }); soft(x0 - .6, x1 + .6, 10.35, 10.85, z0 - .6, z1 + .6, pale); for (let k = 0; k < 5; k++) soft(x0 + .4 + k * 1.7, x1 - .4 - k * 1.7, 10.85 + k * .62, 11.47 + k * .62, z0 + .4 + k * 1.7, z1 - .4 - k * 1.7, [.56, .31, .27], red); soft(x0 + 4, x0 + 5.4, 10.85, 15.4, z0 + 5, z0 + 6.4, [.72, .36, .28], { side: L.brick });
    soft(x1, x1 + 1.6, 2.85, 3.05, M + .2, M + 2.7, [.1, .2, .16], { hit: false }); for (const z of [M + .3, M + 2.45]) soft(x1 + 1.35, x1 + 1.5, 0, 2.85, z, z + .15, pale); soft(x1 + .2, x1 + 1, 0, .8, V.wins[0][0] + 1.9, z1 - .3, [.32, .55, .25], HEDGE); tree(x1 + 4, z1 + 3, 1); tree(x1 + 4, z0 - 4, .9); for (const [z, x] of [[z0 - .4, x0 + 2], [z1 + .4, x0 + 14.6]]) soft(x, x1 - 1, 0, .9, z - .35, z + .35, [.32, .55, .25], HEDGE); },
  coast(V, z0, z1, M) { const { x0, x1 } = V, white = [.96, .98, 1], teal = [.16, .46, .52]; this.drive(V, x1 + 16); soft(x0 - .3, x1 + .3, 3.6, 3.95, z0 - .3, z1 + .3, white, { top: L.wood, topTint: [1, .86, .66] }); soft(x1 + .3, x1 + 3, 3.65, 3.9, M + .1, z1 + .3, white); for (const z of [M + .2, M + 6.4, z1]) soft(x1 + 2.6, x1 + 2.85, 0, 3.65, z - .12, z + .12, white); soft(x0 - .34, x1 - 1.97, 7.2, 7.44, M - 5.34, M - 5.3, teal, { hit: false }); pad((x0 + x1 - 2) / 2, 7.5, M + 3.8, 6, 'Village House'); fence(x1 + 2.9, M + .2, x1 + 2.9, z1 + .2, 3.95); fence(x1 - .8, z1 + .2, x1 + 2.9, z1 + .2, 3.95); fence(x1 + .2, M + .2, x1 + 2.9, M + .2, 3.95); fence(x0 - .2, z0, x0 - .2, M - 5, 3.95);
    soft(x1 - .1, x1 + .1, 3.95, 4.9, z0, M + .15, white); soft(x0, x1, 3.95, 4.9, z0 - .1, z0 + .1, white); for (const [x, z, t] of [[x0 + 6, z0 + 5, [1, .8, .3]], [x0 + 12, z0 + 9, [.95, .4, .4]]]) { round({ x, z, r: .05, y0: 3.95, y1: 6.2, side: L.plain, tint: white }, { x, z, r: 1.5, y0: 6.2, y1: 6.36, side: L.plain, tint: t }); soft(x - 1.9, x - .7, 3.95, 4.35, z - .9, z + .9, [.9, .86, .78]); } palm(x1 + 4.4, z1 + 1.4); palm(x1 + 5, z0 - 2.4); palm(x0 - 2.6, M); },
  lux(V, z0, z1, M) { const { x0, x1 } = V, white = [.97, .96, .95], gold = [1, .72, .22], Q = (z0 + z1) / 2, glass = { side: L.glass, hit: false }; this.drive(V, x1 + 9); soft(x0 - .6, x1 + 2.4, 3.6, 4, z0 - .6, z1 + .6, white, { top: L.walk }); soft(x1 + 2.4, x1 + 2.5, 3.7, 3.9, z0 - .6, z1 + .6, gold, lamp); for (const z of [V.doors[0][0] - 1.4, (V.doors[0][1] + V.doors[1][0]) / 2, (V.doors[1][1] + V.doors[2][0]) / 2, V.doors[2][1] + 1.2, z1 - .4]) { round({ x: x1 + 1.7, z, r: .26, y0: 0, y1: 3.6, side: L.plain, tint: white }); hit(x1 + 1.5, x1 + 1.9, 0, 3.6, z - .2, z + .2, 'lamp'); }
    soft(x0 - .24, x1 - 2.48, 7.75, 7.9, z0 + 3.56, z0 + 3.6, gold, lamp); fence(x0 - .1, z0 + 3.7, x1 - 2.55, z0 + 3.7, 8); fence(x0 - .1, z0 + 3.7, x0 - .1, z1 + .2, 8); fence(x0 - .1, z1 + .2, x1 - 2.55, z1 + .2, 8); fence(x1 - 2.55, z0 + 3.7, x1 - 2.55, z1 - 11.6, 8); fence(x1 - 2.55, z1 - 5.7, x1 - 2.55, z1 + .2, 8); fence(x0 - .5, z0 - .5, x1 + 2.25, z0 - .5, 4); fence(x0 - .5, z0 - .5, x0 - .5, z1, 4); fence(x0 + 17.4, z1 + .5, x1 + 2.25, z1 + .5, 4); flight(x1 - 6.98, x1 - 5.85, Q + 5, -1, 8, 11.6); pad(x0 + 7.5, 11.6, Q, 5.2, 'Luxury Villa'); soft(x0 + 3, x1 - 7, 8, 11.2, Q - 9, Q + 9, [.75, .95, 1.1], { side: L.glass }); soft(x0 + 2, x1 - 7, 11.2, 11.6, Q - 10.4, Q + 10.4, white, { top: L.walk }); fence(x1 + 2.25, z0 - .5, x1 + 2.25, z1 + .5, 4);
    soft(x0 - 18, x0 - 3, 0, .35, Q - 12, Q + 12, white, { top: L.walk }); soft(x0 - 16.6, x0 - 5.4, .35, .4, Q - 10, Q + 10, [.1, .62, .78], { hit: false }); for (const z of [Q - 14, Q - 5, Q + 5, Q + 14]) palm(x0 - 20.4, z); for (const z of [z0 - 1, z1 + 1]) palm(x1 + 3.4, z, 1.1); soft(x0 - 21.6, x0 - 20.8 - .4, 0, 1.3, z0 - 1, z1 + 2, [.32, .55, .25], HEDGE); soft(x1 + .3, x1 + 1.1, 0, .7, V.wins[0][0] + 2.6, V.wins[0][1], [.32, .55, .25], HEDGE); },
};
HOUSES.forEach(home); ox = oy = oz = 0;
/* lifts: at: the door in the street, top: the little house on the roof. The last number is the way you look when you step out */
const at = (i, j) => blocks[j * 8 + i], round2 = at(3, 3), step = at(2, 2), stack = at(4, 4), F = HOUSES[1];
LIFTS.push({ name: 'City Apartment roof', at: [F.x1 - 3, KERB, F.z0 - .15, Math.PI], top: [F.x1 - 3, 20.6, F.z0 + 2.6, 0] }, { name: 'Police station roof', at: [HQ.x - 22.55, KERB, HQ.z - 20, -Math.PI / 2], top: [HQ.x - 19, KERB + 13.4, HQ.z - 28, 0] }, { name: 'Round Tower, 122 m up', at: [round2.cx + 18, KERB, round2.cz + 24.3, 0], top: [round2.cx, 122, round2.cz - 9, 0] }, { name: 'Golden Tower terrace, 28 m up', at: [step.cx + 14, KERB, step.cz + 22.6, 0], top: [step.cx + 14, 28, step.cz + 17.8, 0] }, { name: 'Sky Blocks roof, 101 m up', at: [stack.cx + 10, KERB, stack.cz + 19.4, 0], top: [stack.cx - 11, 100.8 + .05, stack.cz - 9, 0] });
pad(HQ.x + 6, KERB + 13.4, HQ.z - 19.2, 6.5, 'Police station'); pad(round2.cx, 122, round2.cz + 2, 6, 'Round Tower'); pad(stack.cx - 3.2, 100.85, stack.cz, 7, 'Sky Blocks');
for (const l of LIFTS) { const [x, y, z, a] = l.top, s = Math.sin(a), c = Math.cos(a), hx = c ? 1.3 : .9, hz = c ? .9 : 1.3; solid(x - s * .92 - hx, x - s * .92 + hx, y, y + 2.7, z - c * .92 - hz, z - c * .92 + hz, { tint: [.8, .82, .86], top: L.roof }); } }
// runway hangar
paints.push({ x0: -80, x1: -57, z0: 41, z1: 64, y: .01, layer: L.asphalt, tint: [1.15, 1.15, 1.18] });
solid(-76, -56, 0, 9, 64, 65, { tint: [.8, .83, .88] }); solid(-76, -56, 0, 9, 40, 41, { tint: [.8, .83, .88] }); solid(-57, -56, 0, 9, 41, 64, { tint: [.75, .78, .84] }); solid(-77, -55.5, 9, 9.8, 39.5, 65.5, { tint: [.9, .25, .2] }); signs.push({ x: -77.4, y: 11.6, z: 52.5, w: 12, ry: -Math.PI / 2, i: 7 });

/* ---------- stunt ramps ---------- */
function ramp(x0, x1, z0, z1, H, dir, axis = 'x', pow = 1.9) {
  const len = axis === 'x' ? x1 - x0 : z1 - z0, h = (x, z) => { const u = axis === 'x' ? (x - x0) / len : (z - z0) / len; return H * Math.pow(clamp(dir > 0 ? u : 1 - u, 0, 1), pow); };
  ramps.push({ x0, x1, z0, z1, h, H, dir, axis });
  const N = Math.ceil(len / 3); // walls down both sides and at the tall end
  for (let k = 0; k < N; k++) { const a = k / N, b = (k + 1) / N, top = H * Math.pow(Math.max(0, (dir > 0 ? a : 1 - b) - 3 / len), pow) - .3; // kept low, so a tilted car on the ramp never touches them
    if (top < .5) continue;
    if (axis === 'x') { addBox(x0 + a * len, x0 + b * len, 0, top, z0, z0 + .6, 'side'); addBox(x0 + a * len, x0 + b * len, 0, top, z1 - .6, z1, 'side'); } else { addBox(x0, x0 + .6, 0, top, z0 + a * len, z0 + b * len, 'side'); addBox(x1 - .6, x1, 0, top, z0 + a * len, z0 + b * len, 'side'); } }
  const e = .6, t = H * Math.pow(1 - Math.min(.5, 4 / len), pow) - .4; if (axis === 'x') dir > 0 ? addBox(x1 - e, x1, 0, t, z0, z1, 'side') : addBox(x0, x0 + e, 0, t, z0, z1, 'side'); else dir > 0 ? addBox(x0, x1, 0, t, z1 - e, z1, 'side') : addBox(x0, x1, 0, t, z0, z0 + e, 'side');
}
ramp(236, 284, 30, 52, 15, 1); ramp(206, 215, 56, 61, 1.9, 1, 'x', 1.4); ramp(-100, -91, 22, 28, 2, -1, 'x', 1.4); ramp(37, 43, 34, 43, 1.8, 1, 'z', 1.4);

/* ---------- parkour: x, y(top), z, width, depth, kind, [move dx,dy,dz,seconds,phase] ---------- */
export const PADS = [
  [66, .6, 68, 5, 5, 'start'], [72.5, 1.4, 68, 3, 3], [78, 2.2, 67, 3, 3], [83.5, 3, 65, 3, 3], [89, 3.8, 62, 3, 3], [96, 4.4, 60, 3.4, 3.4, 'move', [2.6, 0, 0, 5, 0]], [103, 5, 60, 3, 3], [108, 5.8, 57, 3, 3],
  [113, 6.4, 53, 3.4, 3.4, 'bounce'], [116, 13.4, 47, 5, 5], [111, 14.2, 41, 3, 3], [104, 14.8, 38, 3.4, 3.4, 'move', [0, 0, 3, 5.5, 1]], [97, 15.4, 36, 3, 3], [91, 16.2, 34, 2.6, 2.6], [85.5, 17, 33, 2.6, 2.6], [79, 17.6, 34, 3.4, 3.4, 'move', [2.4, .8, 0, 6, 2]],
  [72.5, 18.2, 36, 3.2, 3.2, 'bounce'], [70, 25.6, 42, 4, 4], [74, 26.4, 47.5, 2.6, 2.6], [80, 27, 51, 7, 7, 'finish'],
  [62.5, .5, 30, 4, 4, 'bounce'], [128, .5, 66, 4, 4, 'bounce'],
].map(([x, y, z, w, d, kind = 'step', mv]) => ({ x, y, z, w, d, kind, mv, x0: x - w / 2, x1: x + w / 2, y0: y - .6, y1: y, z0: z - d / 2, z1: z + d / 2, vx: 0, vy: 0, vz: 0, m: 0, cx: x, cy: y, cz: z }));
for (const p of PADS) if (p.mv) movers.push(p); else { const b = addBox(p.x0, p.x1, p.y0, p.y1, p.z0, p.z1, p.kind); b.pad = p; }
for (const p of movers) p.pad = p;
export function movePads(t) { // everyone uses the server clock, so friends see platforms in the same place
  for (const p of movers) {
    const [dx, dy, dz, T, ph] = p.mv, w = Math.PI * 2 / T, s = Math.sin(t * w + ph), c = Math.cos(t * w + ph) * w;
    p.cx = p.x + dx * s; p.cy = p.y + dy * s; p.cz = p.z + dz * s; p.vx = dx * c; p.vy = dy * c; p.vz = dz * c;
    p.x0 = p.cx - p.w / 2; p.x1 = p.cx + p.w / 2; p.y1 = p.cy; p.y0 = p.cy - .6; p.z0 = p.cz - p.d / 2; p.z1 = p.cz + p.d / 2;
  }
}
movePads(0);

/* ---------- smashable props: type, x, y, z ---------- */
export const PROPS = [];
for (let k = 0; k < 7; k++) { PROPS.push(['cone', 162 + k * 10, 0, 27], ['cone', 162 + k * 10, 0, 55]); } for (const [x, z] of [[14, 20], [-14, 20], [20, 60], [22, 56]]) PROPS.push(['cone', x, 0, z]);
for (const [x, z] of [[290, 28], [291.4, 28.8], [290.2, 30.2], [290, 54], [291.4, 53.2], [56, 40], [57.2, 41], [55.4, 41.6], [-84, 36], [-85.4, 36.6], [-84.6, 37.8]]) PROPS.push(['barrel', x, 0, z]);
for (const [x, y, z] of [[30, 0, 62], [31.3, 0, 62], [32.6, 0, 62], [30.7, 1.2, 62], [31.9, 1.2, 62], [31.3, 2.4, 62], [54, 0, 64], [55.3, 0, 64.2], [54.6, 1.2, 64], [-52, 0, 36], [-52, 0, 34.6], [300, 0, 40], [300, 0, 41.4], [300, 1.2, 40.7]]) PROPS.push(['crate', x, y, z]);

/* ---------- street furniture. People walk 2 m from the kerb, so it stands closer to the road than that, or right at the houses ---------- */
{ const Q = rng(4242), side = (b, n, s, off) => [[b.x0 + s, b.z0 + off, Math.PI], [b.x1 - off, b.z0 + s, Math.PI / 2], [b.x0 + s, b.z1 - off, 0], [b.x0 + off, b.z0 + s, -Math.PI / 2]][n]; // sides: north, east, south, west. It looks at the road
  const put = (b, n, type, s, off = .85, chance = 1) => { if (Q() < chance) { const [x, z, yaw] = side(b, n, s, off); if (!HOUSES.some((h) => x > h.x1 && x < h.x1 + 10 && [...h.doors, h.front].some(([p, q]) => z > p - 1.6 && z < q + 1.6))) thing(type, x, z, yaw); } }; // not in front of a garage
  for (const b of blocks) { const z = b.zone; put(b, 0, 'sign', 2.4, .9); put(b, 2, 'sign', 63.6, .9); put(b, 0, 'hydrant', 8, .8); put(b, 2, 'hydrant', 57.5, .8, .7);
    if (z === 'R') { for (const n of [0, 2]) for (let k = 0; k < 9; k++) { put(b, n, 'fence', 5.85 + k * 2.92, 4.2); put(b, n, 'fence', 36.8 + k * 2.92, 4.2); } put(b, 0, 'bin', 37, .9); put(b, 2, 'bin', 29, .9); put(b, 1, 'bench', 33, .9, .6); continue; } if (z === 'S') { put(b, 0, 'bin', 24.2, .85); put(b, 2, 'bin', 33, .9); put(b, 1, 'bench', 40, .9); put(b, 3, 'news', 40, .8); continue; }
    put(b, 0, 'bench', 22, .9, .8); put(b, 0, 'bin', 24.2, .85); put(b, 0, 'mail', 44, .8, .7); put(b, 2, 'bench', 40, .9, .8); put(b, 2, 'bin', 37.8, .85); put(b, 1, 'bin', 57, .85); put(b, 3, 'bin', 9, .85); if (z === 'P') { for (const [x, y, a] of [[9, 0, -Math.PI / 2], [-9, 0, Math.PI / 2], [0, 9, Math.PI], [0, -9, 0], [3, 12, -Math.PI / 2], [-3, 12, Math.PI / 2], [3, -12, -Math.PI / 2], [-3, -12, Math.PI / 2]]) thing('bench', b.cx + x, b.cz + y, a); for (const s of [-1, 1]) thing('bin', b.cx + 3 * s, b.cz + 14 * s); continue; }
    for (let k = 0; k < 6; k++) { put(b, 1, 'meter', 18 + k * 6, .5, .85); put(b, 3, 'meter', 21 + k * 6, .5, .85); } put(b, 2, 'news', 20, .8, .8); put(b, 2, 'news', 20.7, .8, .5); if (z === 'M') put(b, 2, 'booth', 11, .85, .7); else put(b, 1, 'stop', 9.5, .85); put(b, 3, 'boxes', 60, 3.35, .7); put(b, 0, 'boxes', 58, 3.35, .4);
    if (z === 'H') for (const s of [9, 15, 22, 28, 38, 44, 50, 56]) put(b, 2, 'table', s, 6.6); }
  for (const s of stations) { s.pumps = s.pumps.map(([x, z]) => thing('pump', x, z, Math.PI / 2, .16)); for (const w of [-1.1, 8.1]) for (const u of [-5, 3, 11]) thing('bin', s.cx + u, s.cz + w, 0, .16); thing('boxes', s.cx - 8.6, s.cz - 17, 0); }
  for (const x of [-40, -27, 27]) thing('bench', x, 13, 0); for (const x of [-34, -24, 4, 24, 34]) thing('bench', x, 77.6, 0); for (const [x, z] of [[-24.5, 13], [24.5, 13], [-14, 77.6], [27, 77.6]]) thing('bin', x, z); for (const [x, z] of [[-23, 63], [-23, 68.5], [26, 19], [31, 19], [28.5, 23.5]]) thing('table', x, z); for (const [x, z] of [[35, 66], [36.8, 66.3], [-54, 38], [-54, 40]]) thing('boxes', x, z);
  for (let x = 880; x <= 1040; x += 32) { thing('bench', x, -114.4, Math.PI); thing('bin', x + 3, -114.4); } for (const [x, z] of [[812, -30], [814, -31], [1100, -70], [1102, -70.5], [1101, -72]]) thing('boxes', x, z);
  for (let k = 0; k < 7; k++) thing('boxes', 222, 33.2 + k * 2.6, Math.PI / 2); // burst through these on the way to the mega ramp
  for (let x = -300; x <= 300; x += 15) thing('sunbed', x + Q() * 5, 94 + Q() * 4, 0); }

/* ---------- the west beach: a walled base, a crane yard and an obstacle course, for missions with friends (team.js) ---------- */
{ const wall = { tint: [.62, .64, .66], side: L.brick, top: L.walk }, dark = { tint: [.2, .22, .26] }, white = { tint: [.94, .94, .92] }, yellow = { tint: [1, .72, .08] }, red = { tint: [.85, .14, .1] }, light = { tint: [1, .96, .86], emis: 1, hit: false }, line = (x0, x1, z0, z1, tint = [1, .78, .1], layer = L.plain) => paints.push({ x0, x1, z0, z1, y: .035, layer, tint });
  const crate = (x, z, w, d, h, tint, y = 0) => solid(x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2, { tint, side: L.plain, top: L.plain }), steps = (x0, x1, z, dir, h) => { const n = Math.round(h / .2); for (let k = 0; k < n; k++) { const a = z + dir * k * .3, b = a + dir * .3; solid(x0, x1, 0, (k + 1) * .2, Math.min(a, b), Math.max(a, b), { tint: [.5, .52, .56] }); } return z + dir * n * .3; };
  const tower = (x, z, h, dir) => { solid(x - 2.2, x + 2.2, h - .25, h, z - 2.2, z + 2.2, { tint: [.5, .52, .56], top: L.walk }); for (const u of [-2, 2]) for (const w of [-2, 2]) solid(x + u - .12, x + u + .12, 0, h - .25, z + w - .12, z + w + .12, yellow); const s = steps(x - .7, x + .7, z + dir * (2.2 + h * 1.5), -dir, h); for (const [a, b, c, d] of [[-2.2, 2.2, -dir * 2.2, -dir * 2.2], [-2.2, -2.2, -2.2, 2.2], [2.2, 2.2, -2.2, 2.2]]) { solid(x + a - .05, x + b + .05, h, h + 1, z + Math.min(c, d) - .05, z + Math.max(c, d) + .05, { hit: false, tint: [1, .72, .08], tile: [1, 1], side: L.hazard }); addBox(x + a - .05, x + b + .05, h, h + 1.05, z + Math.min(c, d) - .05, z + Math.max(c, d) + .05, 'lamp'); } return s; };
  /* the base */
  { const { x0, x1, z0, z1, gate } = BASE; line(x0, x1, z0, z1, [.5, .5, .52], L.walk); solid(x0, x1, 0, 3.4, z0, z0 + .4, wall); solid(x0, x1, 0, 3.4, z1 - .4, z1, wall); solid(x0, x0 + .4, 0, 3.4, z0, z1, wall); solid(x1 - .4, x1, 0, 3.4, z0, gate[0], wall); solid(x1 - .4, x1, 0, 3.4, gate[1], z1, wall); for (const z of gate) solid(x1 - .8, x1 + .4, 0, 4.2, z - .5, z + .5, { ...dark, kind: 'lamp' }); solid(x1 - .5, x1 + .1, 4.2, 4.9, gate[0] - .5, gate[1] + .5, dark); for (const [x, z] of [[x0 + 1, z0 + 1], [x1 - 1, z0 + 1], [x0 + 1, z1 - 1], [x1 - 1, z1 - 1]]) { solid(x - .15, x + .15, 0, 6, z - .15, z + .15, dark); solid(x - .5, x + .5, 5.8, 6, z - .5, z + .5, light); }
    crate(-343, -392, 6, 2.5, 2.6, [.75, .28, .16]); crate(-343, -366.5, 6, 2.5, 2.6, [.16, .36, .6]); crate(-352, -377, 2.4, 1.2, 1.2, [.5, .4, .26]); crate(-352, -383.5, 2.4, 1.2, 1.2, [.5, .4, .26]); crate(-361, -386, 1.2, 3, 1.2, [.5, .4, .26]); crate(-361, -374, 1.2, 3, 1.2, [.5, .4, .26]); crate(-362, -380, 5, 4, 3, [.55, .58, .5]); crate(-362, -380, 5.6, 4.6, .2, [.3, .32, .3], 3); crate(-346, -398 + 2.5, 1.2, 1.2, 1.1, [.32, .4, .24]); crate(-368, -363.5, 1.6, 1.2, 1.1, [.32, .4, .24]);
    for (const [x, , z] of BASE.terminals) { solid(x - 2.1, x - 1.1, 0, 1, z - .7, z + .7, dark); solid(x - 1.82, x - 1.7, 1.05, 1.75, z - .55, z + .55, { tint: [.15, .9, .55], emis: .9, hit: false }); } for (const [x, , z] of BASE.pads) { solid(x - .5, x - .3, 0, 1.3, z + .95, z + 1.25, dark); solid(x - .3, x - .27, .9, 1.25, z + .97, z + 1.23, { tint: [.2, .9, 1], emis: 1, hit: false }); } }
  /* the crane yard and the depot */
  { const [bx, bz] = YARD.bay; line(-376, -332, -308, -248, [.52, .52, .54], L.walk); for (const [a, b, c, d] of [[bx - 12, bx + 12, bz - 2.4, bz - 2.2], [bx - 12, bx + 12, bz + 2.2, bz + 2.4], [bx - 12, bx - 11.8, bz - 2.4, bz + 2.4], [bx + 11.8, bx + 12, bz - 2.4, bz + 2.4]]) paints.push({ x0: a, x1: b, z0: c, z1: d, y: .05, layer: L.plain, tint: [1, .78, .1] }); for (const x of [-376, -331.5]) for (const z of [-306, -275.5]) { const o = { ...yellow }; solid(x - .35, x + .35, 0, 9, z - .35, z + .35, o); } for (const z of [-306, -275.5]) solid(-377, -330.5, 9, 9.7, z - .4, z + .4, { ...yellow, side: L.hazard, tile: [1.4, 1.4] });
    tower(YARD.cabin[0], YARD.cabin[2], 4, 1); for (const [x, z] of [[-346, -262.5], [-337, -262.5], [-346, -253], [-337, -253]]) solid(x - .12, x + .12, 0, 3.6, z - .12, z + .12, dark); solid(-346.6, -336.4, 3.6, 3.85, -263, -252.5, { tint: [.72, .3, .18] }); crate(-345, -261.6, 1.6, 1.2, 1.2, [.5, .4, .26]); crate(-372, -254, 6, 2.5, 2.6, [.2, .5, .36]); crate(-372, -254, 6, 2.5, 2.6, [.78, .6, .16], 2.6); crate(-363, -251, 6, 2.5, 2.6, [.75, .28, .16]); crate(-356, -270, 2.6, 1.2, 1.1, [.5, .4, .26]); }
  /* the obstacle course */
  { const { x0, x1, start, end, tower: t } = COURSE; for (const x of [x0 - .3, x1 + .3]) for (let z = -227; z < -128; z += 9) solid(x - .2, x + .2, 0, .9, z, z + 9, { side: L.hazard, tint: [1, 1, 1], top: L.plain, topTint: [.95, .95, .92], tile: [1, 1] }); line(x0, x1, start[1] - 6.5, start[1] - 5.6, [.95, .95, .95], L.hazard); line(x0, x1, end[1] + 6, end[1] + 6.9, [.95, .95, .95], L.hazard); for (const [z, tint] of [[start[1] - 6, [.1, .7, .3]], [end[1] + 6.4, [.85, .14, .1]]]) { for (const x of [x0 - 1, x1 + 1]) solid(x - .2, x + .2, 0, 5.2, z - .2, z + .2, dark); solid(x0 - 1.2, x1 + 1.2, 5.2, 6.3, z - .15, z + .15, { tint, emis: .5 }); } tower(t[0], t[2], 4, 1); }
}

/* ---------- loops for traffic (keep right, right turns only, so they never cross) ---------- */
export function loopAt(b, off, r, s, o) { // point at distance s along a rounded rectangle around block b
  const x0 = b.x0 - off, x1 = b.x1 + off, z0 = b.z0 - off, z1 = b.z1 + off, w = x1 - x0 - 2 * r, d = z1 - z0 - 2 * r, q = Math.PI * r / 2, P = 2 * (w + d) + 4 * q; s = ((s % P) + P) % P;
  const arc = (cx, cz, a) => { o.x = cx + Math.cos(a) * r; o.z = cz + Math.sin(a) * r; o.yaw = Math.atan2(-Math.sin(a), Math.cos(a)); }; // moving with rising angle
  if (s < w) { o.x = x0 + r + s; o.z = z0; o.yaw = Math.PI / 2; return P; } s -= w; if (s < q) { arc(x1 - r, z0 + r, -Math.PI / 2 + s / r); return P; } s -= q;
  if (s < d) { o.x = x1; o.z = z0 + r + s; o.yaw = 0; return P; } s -= d; if (s < q) { arc(x1 - r, z1 - r, s / r); return P; } s -= q;
  if (s < w) { o.x = x1 - r - s; o.z = z1; o.yaw = -Math.PI / 2; return P; } s -= w; if (s < q) { arc(x0 + r, z1 - r, Math.PI / 2 + s / r); return P; } s -= q;
  if (s < d) { o.x = x0; o.z = z1 - r - s; o.yaw = Math.PI; return P; } s -= d; arc(x0 + r, z0 + r, Math.PI + s / r); return P;
}
export const BERTHS = [{ x: 12.9, z: 134, yaw: 0, from: 92 }, { x: 942.9, z: 139, yaw: 0, from: 97 }]; // speedboats wait here, next to a wooden pier
for (const b of BERTHS) { const x0 = b.x - 4.9, x1 = b.x - 1.9, end = b.z + 8, o = { side: L.wood, top: L.wood, tint: [.62, .5, .38], hit: false }; addBox(x0, x1, -2.6, .05, b.from, end); solid(x0, x1, -.16, .05, b.from, end, o); for (let z = b.from + 8; z <= end; z += 8.4) for (const x of [x0 + .1, x1 - .1]) solid(x - .13, x + .13, terrain(x, z) - .4, .75, z - .13, z + .13, { ...o, tint: [.4, .32, .25], hit: true }); }
export const SPOTS = { // where parked vehicles wait: type, x, z, heading
  parked: [['ferrari', 24, 46, -Math.PI / 2], ['truck', 45, 52, Math.PI], ['bike', 24, 50.6, -Math.PI / 2], ['dirt', 14.5, 86, .5], ['fortuner', 24, 55, -Math.PI / 2], ['plane', -88, 53, -Math.PI / 2], ['plane', 730, -45, 0], ['airliner', 830, -6, Math.PI / 2], ['lexus', 900, -117.2, Math.PI / 2], ['ferrari', 1020, -117.2, Math.PI / 2], ['truck', 1206, -70, Math.PI], ['sub', 6.1, 137, 0], ['magnet', 40, 90, 0], ...[0, 1, 2, 3, 4].map((k) => ['sled', 996 - (k > 2 ? 3 : 0), -424 - k % 3 * 2.4, -Math.PI / 2])],
  start: [[7, 48], [9, 44], [9, 52], [5, 56], [-7, 48], [-9, 44], [-9, 52], [5, 38]],
};

for (const s of stations) CANS.push({ x: s.cx - 1.2, y: KERB, z: s.cz - 15.2 }, { x: s.cx + 3, y: KERB + .16, z: s.cz + 2.6 }); for (const h of HOUSES) CANS.push({ x: h.x1 - 8, y: h.y + .04, z: h.wall - .45, home: true });

buildMetro({ addBox, terrain, gapTo, ramps }); { const { x, z, dx, dz, long, wide, high: H } = LIP, h = (a, b) => { const u = Math.min(0, Math.max(-long, (a - x) * dx + (b - z) * dz)); return terrain(a, b) + H * (1 + u / long) ** 1.6; }; ramps.push({ x0: x - 15, x1: x + 15, z0: z - 15, z1: z + 15, H, dir: 1, axis: 'x', deck: true, h, in: (a, b) => { const u = (a - x) * dx + (b - z) * dz, w = (a - x) * dz - (b - z) * dx; return u <= 0 && u >= -long && Math.abs(w) <= wide; } }); } /* the sledge jump */
buildSea({ addBox, terrain }); buildFair({ addBox, terrain, solid, ramps, L }); buildJail({ solid, paints, L });
