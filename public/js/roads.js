// The road network: crossings joined by streets, over both islands. Police, routes on the map and races use it.
import { PITCH, BRIDGES, ROADS, clamp, sight, terrain } from './city.js';
export const nodes = [], edges = []; // nodes: {x, z, to: [[node, metres]]}, edges: [node, node]
const node = (x, z) => nodes.push({ x, z, to: [] }) - 1, join = (a, b) => { const p = nodes[a], q = nodes[b], l = Math.hypot(p.x - q.x, p.z - q.z); if (a === b || p.to.some((e) => e[0] === b)) return; p.to.push([b, l]); q.to.push([a, l]); edges.push([a, b]); };
const at = (i, j) => (i + 4) * 7 + j + 6; for (let i = -4; i <= 4; i++) for (let j = -6; j <= 0; j++) node(i * PITCH, j * PITCH);
for (let i = -4; i <= 4; i++) for (let j = -6; j <= 0; j++) { if (i < 4) join(at(i, j), at(i + 1, j)); if (j < 0) join(at(i, j), at(i, j + 1)); }
const roads = ROADS.map((r) => { let last = -1; return r.pts.filter((_, k) => k % 5 === 0 || k === r.pts.length - 1).map((p) => { const n = node(p.x, p.z); if (last >= 0) join(last, n); return (last = n); }); });
const close = (x, z, list) => list.reduce((a, b) => ((nodes[a].x - x) ** 2 + (nodes[a].z - z) ** 2 < (nodes[b].x - x) ** 2 + (nodes[b].z - z) ** 2 ? a : b));
for (const b of BRIDGES) { let last = at(4, Math.round(b.z / PITCH)); for (let x = b.x0; x <= b.x1; x += 39) { const n = node(x, b.z); join(last, n); last = n; } join(last, close(b.x1, b.z, roads[0])); }
for (const r of roads.slice(1)) for (const n of [r[0], r[r.length - 1]]) { const o = close(nodes[n].x, nodes[n].z, roads.filter((q) => q !== r).flat()); if (Math.hypot(nodes[n].x - nodes[o].x, nodes[n].z - nodes[o].z) < 25) join(n, o); }

// the street closest to a place: {a, b: its ends, u: how far along (0..1), x, z: the point on the street, gap: metres away from it}
export function nearest(x, z) {
  let best = null, d = 1e18; for (const [a, b] of edges) { const p = nodes[a], q = nodes[b], ex = q.x - p.x, ez = q.z - p.z, u = clamp(((x - p.x) * ex + (z - p.z) * ez) / (ex * ex + ez * ez), 0, 1), dx = p.x + ex * u - x, dz = p.z + ez * u - z, k = dx * dx + dz * dz; if (k < d) { d = k; best = { a, b, u, x: x + dx, z: z + dz }; } } best.gap = Math.sqrt(d); best.len = Math.hypot(nodes[best.a].x - nodes[best.b].x, nodes[best.a].z - nodes[best.b].z); return best;
}
// metres to a place from every crossing. Follow the smallest number and you get there
export function reach(x, z) { // the closest street you can walk to it from, without a building in between
  const y = terrain(x, z) + 1.4, l = edges.map(([a, b]) => { const p = nodes[a], q = nodes[b], ex = q.x - p.x, ez = q.z - p.z, u = clamp(((x - p.x) * ex + (z - p.z) * ez) / (ex * ex + ez * ez), 0, 1), sx = p.x + ex * u, sz = p.z + ez * u; return { a, b, u, x: sx, z: sz, gap: Math.hypot(sx - x, sz - z), len: Math.hypot(ex, ez) }; }).sort((p, q) => p.gap - q.gap); return l.slice(0, 5).find((s) => sight(s.x, y, s.z, x, y, z) > .97) || l[0];
}
export function flood(x, z) {
  const n = reach(x, z), far = new Float32Array(nodes.length).fill(1e9), open = [n.a, n.b]; far[n.a] = n.len * n.u; far[n.b] = n.len * (1 - n.u); far.at = n;
  while (open.length) { let k = 0; for (let i = 1; i < open.length; i++) if (far[open[i]] < far[open[k]]) k = i; const a = open.splice(k, 1)[0]; for (const [b, l] of nodes[a].to) if (far[a] + l < far[b] - .01) { far[b] = far[a] + l; if (!open.includes(b)) open.push(b); } } return far;
}
export const onward = (n, far) => nodes[n].to.reduce((p, q) => (far[p[0]] + p[1] <= far[q[0]] + q[1] ? p : q))[0]; // the next crossing on the way
export function route(x, z, far) { // the places you pass on the way: [[x, z], ...]
  const s = nearest(x, z), e = far.at, out = [[s.x, s.z]]; if (!((s.a === e.a && s.b === e.b))) { let n = far[s.a] + s.len * s.u <= far[s.b] + s.len * (1 - s.u) ? s.a : s.b; for (let k = 0; k < 400; k++) { out.push([nodes[n].x, nodes[n].z]); if (n === e.a || n === e.b) { const m = n === e.a ? e.b : e.a; if (far[n] <= far[m] + e.len + .01) break; } n = onward(n, far); } } out.push([e.x, e.z]); return out;
}
