// Fishing in numbers: which fish live where and when, and how the line behaves. The server decides with it (fish.mjs), your screen shows the same (fish.js).
import * as C from './city.js';
import { FISH } from './config.js';
import { hash, hourAt, skyFor } from './hours.js'; export { FISH };
const { min, max, sin, cos, floor } = Math;
export function water(x, z, yaw, boat) { // is there water to fish in, in front of you? Where the float goes and what kind of place it is
  let best = null; for (const d of boat ? [6, 9] : FISH.reach) { const fx = x + sin(yaw) * d, fz = z + cos(yaw) * d, deep = C.SEA - C.terrain(fx, fz); if (deep > FISH.least && (!best || deep > best.deep)) best = { x: fx, z: fz, deep }; } if (!best) return null;
  best.kind = best.deep > FISH.deep && boat ? 'd' : best.deep > FISH.shallow ? 'p' : 's'; return best; }
export function chances(kind, sec) { // [number of the fish, chance], all together 1
  const h = hourAt(sec), night = h < 6 || h > 19.5, wet = skyFor(sec) > 0, l = FISH.list.map((f, k) => [k, f.in.includes(kind) && (!f.when || f.when === (night ? 'night' : 'day')) && (!f.rain || wet) ? FISH.rare[f.rare].often : 0]).filter((q) => q[1]), all = l.reduce((a, q) => a + q[1], 0); return l.map(([k, v]) => [k, v / all]); }
export const pick = (l, r) => { for (const [k, v] of l) if ((r -= v) < 0) return k; return l.at(-1)[0]; };
export const weight = (k, r) => { const [a, b] = FISH.list[k].kg; return Math.round((a + (b - a) * r * r) * 10) / 10; }; // big ones are seldom
export const pull = (q, t) => { const k = floor(t / FISH.beat), u = t / FISH.beat - k, a = hash(q.seed + k) < q.power * .75 ? 1 : 0, b = hash(q.seed + k + 1) < q.power * .75 ? 1 : 0; return .15 + (a + (b - a) * max(0, u * 3 - 2)) * q.power * .85; }; // the fish swims away in bursts
export function run(q, to) { // the line until second 'to' of the fight. q: {seed, power, t, near, tight, hold}. near 1: landed, 0: gone, tight 1: the line breaks
  while (q.t < to - 1e-6 && !q.end) { const dt = min(.05, to - q.t), f = pull(q, q.t); q.t += dt; if (q.hold) { q.near += dt * FISH.reel * (1 - .7 * f); q.tight += dt * (.12 + .95 * f * f); } else { q.near -= dt * FISH.lose * f; q.tight -= dt * .6; } q.tight = max(0, q.tight); if (q.near >= 1) q.end = 'in'; else if (q.near <= 0) q.end = 'gone'; else if (q.tight >= 1) q.end = 'snap'; } return q; }
