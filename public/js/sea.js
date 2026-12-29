// The deep sea: how deep it gets, the sunken ships and the places where treasure can lie. No graphics here, the server uses it too.
import { DEEP } from './config.js';
const { min, max, sin, cos } = Math, smooth = (a, b, v) => { const t = min(1, max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const drop = (d, x, z) => (d < 95 ? 0 : (smooth(95, 265, d) * 43 + smooth(95, 140, d) * (1.2 + sin(x * .031) * cos(z * .027) + .5 * sin(x * .09 + z * .07))) * smooth(470, 330, x)); // how much deeper than the shallow water, d metres from the beach. Flat again near the big bridges

/* along: the way the ship lies. hold: the open part in the middle, from and to along the ship */
export const WRECKS = [
  { n: 'Fishing boat', kind: 'boat', x: -60, z: 224, along: 'x', len: 17, wide: 5.4, high: 2.7, hold: [-2.5, 3.5] },
  { n: 'Cargo plane', kind: 'plane', x: -250, z: 252, along: 'x', len: 26, wide: 3.4, high: 3.3 },
  { n: 'Old freighter', kind: 'ship', x: 70, z: 304, along: 'x', len: 48, wide: 10, high: 6.4, hold: [-6, 13] },
  { n: 'Galleon', kind: 'wood', x: -575, z: -150, along: 'z', len: 34, wide: 8.4, high: 6.4, hold: [-5, 6] },
  { n: 'Yacht', kind: 'boat', x: 120, z: -664, along: 'x', len: 26, wide: 6.6, high: 4.6, hold: [-3, 4] },
  { n: 'Ocean liner', kind: 'ship', x: -650, z: -470, along: 'z', len: 62, wide: 12, high: 8.4, hold: [-8, 16] }, // deeper than a submarine likes
];
export const treasures = []; // {x, y, z, w: number of the wreck}
export function buildSea({ addBox, terrain }) {
  WRECKS.forEach((s, w) => {
    const X = s.along === 'x', at = (a, b) => (X ? [s.x + a, s.z + b] : [s.x + b, s.z + a]), bed = (a, b) => terrain(...at(a, b)), y = s.y = min(...[-.5, 0, .5].flatMap((k) => [-.5, 0, .5].map((j) => bed(k * s.len, j * s.wide)))) - .3, L = s.len / 2, B = s.wide / 2, box = (a0, a1, b0, b1, y0, y1) => { const [p, q] = at(a0, b0), [r, t] = at(a1, b1); addBox(min(p, r), max(p, r), y0, y1, min(q, t), max(q, t)); }, put = (a, b, h) => { const [x, z] = at(a, b); treasures.push({ x, z, w, y: h ?? terrain(x, z) }); }, top = y + s.high; s.at = at; s.top = top;
    if (s.hold) { const [p, q] = s.hold, f = s.floor = max(y + .8, ...[p, q].flatMap((a) => [-B, 0, B].map((b) => bed(a, b) + .15))); /* no sand on the floor of the hold */ box(q, L * .9, -B * .8, B * .8, y, top); box(-L, p, -B, B, y, top); box(p, q, -B, -B + .5, y, top); box(p, q, B - .5, B, y, top); box(p, q, -B, B, y, f); box(-L + 1.6, -L + 1.6 + s.len * .17, -B * .62, B * .62, top, top + s.high * .55); put(p + 1.4, B * .35, f); put(q - 1.6, -B * .35, f); put(q + (L * .9 - q) * .45, 0, top); put((p - L + 1.6 + s.len * .17) / 2, 0, top); }
    else { box(-L, L * .9, -B, B, y, top); box(1, 6, -15, -B, y + .4, y + 1.2); box(1, 6, B, 12, y + .4, y + 1.2); put(-3, 0, top); put(9, -B - 2.4); put(-8, B + 2.6); put(3.5, 8, y + 1.2); }
    put(L * .4, B + 3); put(-L * .55, -B - 3.2);
  });
}
export const roll = (r = Math.random) => { let u = r() * DEEP.kinds.reduce((a, k) => a + k.odds, 0); return max(0, DEEP.kinds.findIndex((k) => (u -= k.odds) < 0)); }; // which kind of treasure
