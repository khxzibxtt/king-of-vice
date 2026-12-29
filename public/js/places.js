// Places on the streets: used by the jobs, on the server and in the game (so nothing here may need a screen).
import * as C from './city.js';
import { nodes, edges, nearest, flood } from './roads.js';
import { FARM, MINE } from './config.js';
import { STOPS } from './metro.js';
const rnd = Math.random, any = (l) => l[Math.floor(rnd() * l.length)];
const EAST = ['North Street', 'Flamingo Street', 'Neon Street', 'Coral Street', 'Sunset Street', 'Palm Street', 'Ocean Drive'], nth = (n) => n + (['th', 'st', 'nd', 'rd'][n] || 'th');
const PLACES = [['the beach', 40, 5.2], ['the police station', -120, -5.2], ['the bank', 120, -85.2], ['the airport', 940, -124.5], ['the big stunt ramp', 200, 5.2], ['the beach runway', -200, 5.2]], CITY = edges.filter(([a, b]) => a < 63 && b < 63);
const streetOf = (a, b) => { const p = nodes[a], q = nodes[b]; return p.z === q.z ? EAST[p.z / C.PITCH + 6] : nth(p.x / C.PITCH + 5) + ' Avenue'; };
export const metres = (x, z, far) => { const s = nearest(x, z), e = far.at; return s.a === e.a && s.b === e.b ? Math.abs(s.u - e.u) * s.len : Math.min(far[s.a] + s.len * s.u, far[s.b] + s.len * (1 - s.u)); }; // by road
export function corner(x, z, near, far) { // a place at the side of a street, so many metres away: where to stop, and where somebody can stand
  for (let k = 0; k < 200; k++) { const [a, b] = any(CITY), p = nodes[a], q = nodes[b], u = .25 + rnd() * .5, s = rnd() < .5 ? 1 : -1, l = Math.hypot(q.x - p.x, q.z - p.z), dx = (q.x - p.x) / l, dz = (q.z - p.z) / l, mx = p.x + dx * l * u, mz = p.z + dz * l * u, d = Math.hypot(mx - x, mz - z); if (d < near || (d > far && k < 120)) continue;
    const at = (o) => [mx - dz * s * o, mz + dx * s * o], [cx, cz] = at(5), [px, pz] = at(8.8); if (C.sight(cx, 1, cz, px, 1, pz, true) < 1) continue; return { x: cx, z: cz, px, pz, yaw: Math.atan2(cx - px, cz - pz), name: streetOf(a, b) }; } return { x: 40, z: 5.2, px: 40, pz: 8.8, yaw: Math.PI, name: 'Ocean Drive' };
}
const spot = (x, z, name) => ({ x, z, px: x, pz: z, yaw: 0, name });
export const anywhere = (x, z, near, far) => { const l = rnd() < .45 ? PLACES.filter((p) => Math.hypot(p[1] - x, p[2] - z) > near) : []; if (!l.length) return corner(x, z, near, far); const [name, a, b] = any(l); return spot(a, b, name); };
export const starts = (w) => (w.starts === 'marts' ? C.stations.map((s) => [s.cx + 12, s.cz + 17]) : w.starts); // where a job begins
export const closest = (w, x, z) => { const [a, b] = starts(w).reduce((p, q) => (Math.hypot(p[0] - x, p[1] - z) < Math.hypot(q[0] - x, q[1] - z) ? p : q)); return spot(a, b, 'the start'); };
export const plotAt = (i) => [FARM.x + (i - (FARM.rows - 1) / 2) * FARM.wide, FARM.z]; // the middle of a row of the field
export const rockAt = (i) => { const a = i / MINE.rocks * Math.PI * 2 + .3, r = MINE.r * (i % 2 ? 1 : .68); return [MINE.x + Math.cos(a) * r, MINE.z + Math.sin(a) * r]; };
const least = (l, x, z) => l.reduce((p, q) => (Math.hypot(p[0] - x, p[1] - z) < Math.hypot(q[0] - x, q[1] - z) ? p : q));
export const AIRPORTS = [[-150, 53, 'the beach runway'], [1190, 39, 'the big airport']];
export function place(w, st, o, free) { // where the next stop of a job is. free(i): is this row or rock still to do
  const { goto: k } = st; if (Array.isArray(k)) return spot(...least(k, o.x, o.z)); if (k === 'start') return closest(w, o.x, o.z); if (k === 'row' || k === 'mine') { const l = Array.from({ length: k === 'row' ? FARM.rows : MINE.rocks }, (_, i) => i).filter(free), i = k === 'row' ? l[0] : any(l), at = k === 'row' ? plotAt : rockAt; return { ...spot(...at(i), k === 'row' ? 'row ' + (i + 1) : 'the mine'), k: i }; }
  if (k === 'fix') return spot(...least(C.stations.map((s) => [s.cx - 19.5, s.cz - 7, 'the repair shop']), o.x, o.z)); if (k === 'plane') { const a = least(AIRPORTS, o.x, o.z); return spot(...(st.far ? AIRPORTS.find((q) => q !== a) : a)); } if (k === 'station') { const s = STOPS.reduce((p, q) => (Math.hypot(p.x - o.x, p.z - o.z) < Math.hypot(q.x - o.x, q.z - o.z) ? p : q)); return spot(s.x, s.z, s.name); }
  return (k === 'any' ? anywhere : corner)(o.x, o.z, st.near, st.far);
}
export { flood };
