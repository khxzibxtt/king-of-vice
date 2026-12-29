// The person a spy follows: where they walk and what they see. Only numbers, no graphics: the server and every screen work it out from the same clock.
import * as C from './city.js';
import { SPY } from './config.js'; export { SPY };
const W = SPY.walk, ROUND = W.go + W.stand, o = {}, { sin, atan2, hypot, abs, min, max, tan, atan, PI } = Math, wrap = (a) => atan2(sin(a), Math.cos(a));
export function whereIs(b, from, now, out = {}) { // block number, start (ms), now (ms)
  const s = max(0, now - from) / 1000, n = Math.floor(s / ROUND), u = s - n * ROUND, k = min(u, W.go); C.loopAt(C.blocks[b], W.off, W.bend, (n * W.go + k) * W.speed, o); out.x = o.x; out.z = o.z; out.y = C.KERB; out.go = u < W.go ? W.speed : 0;
  const t = u - W.go; out.yaw = o.yaw + (t > 0 ? sin(min(1, t / W.stand) * 2 * PI) * W.look : 0); return out; } // now and then they stop and look left and right
export const clear = (t, x, y, z) => C.sight(x, y, z, t.x, t.y + 1.3, t.z) > .97; // no wall in between
export function notice(t, p, dt) { // how much more suspicious in dt seconds. p: {x, y, z, speed, low: 0 standing 1 crouching 2 lying, car}
  const dx = p.x - t.x, dz = p.z - t.z, d = hypot(dx, dz); if (abs(p.y - t.y) > 30) return 0; let up = 0;
  if (d < SPY.see && abs(wrap(atan2(dx, dz) - t.yaw)) < SPY.cone && clear(t, p.x, p.y + [1.5, 1, .4][p.low], p.z)) up += (1.15 - d / SPY.see) * SPY.quick * [1, .55, .3][p.low];
  if (d < SPY.hear && p.speed > SPY.quiet) up += SPY.noise * (1 - d / SPY.hear * .6); if (d < SPY.touch) up += SPY.quick; return up ? up * dt : -SPY.calm * dt; }
export const fov = (lens) => 2 * atan(tan(31 * PI / 180) / lens); // how much the phone sees from top to bottom
export function score(t, p, yaw, down, lens, alert) { // p: where the photographer stands. Four times 25 points, or null when the target is not on the photo
  const y = p.y + [1.6, 1.1, .45][p.low], dx = t.x - p.x, dz = t.z - p.z, dy = t.y + .95 - y, d = hypot(dx, dz), f = fov(lens), side = abs(wrap(atan2(dx, dz) - yaw)) / f, up = abs(atan2(dy, d) + down) / f; if (side > .8 || up > .5 || !clear(t, p.x, y, p.z)) return null;
  const tall = 2 * atan(.9 / max(1, d)) / f, r = (v) => Math.round(25 * max(0, min(1, v))); // tall: part of the photo that the person fills
  return { far: r(d / SPY.best), focus: r((p.speed > .4 ? .35 : 1) * min(1, tall / .3)), frame: r(1.15 - 1.4 * max(side, up)), hidden: r(1 - alert), d: Math.round(d) }; }
