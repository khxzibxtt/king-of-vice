// The metro: one loop around the whole map. Only shapes and the timetable here, no graphics, so the server and the tests use the same numbers.
// Nobody drives the trains: where they are follows from the clock alone. So everybody sees them in the same place, also when you join later, and nothing can stop them for ever.
const { hypot, min, max, abs, floor, round, sin, cos, atan2, PI } = Math;
import { METRO } from './config.js'; export { METRO };
const WAY = [[-240, 0, 40], [-240, -480, 40], [650, -480, 50], [650, -150, 42], [830, -150, 42], [830, -66, 42], [655, -66, 60], [585, -36, 60], [280, -36, 60], [220, 0, 60]]; // corners: x, z, radius
export const STOPS = [{ name: 'Ocean Drive', x: -40, z: 0 }, { name: 'West Side', x: -240, z: -200, at: { 1: 9, '-1': 6 } }, { name: 'North End', x: -40, z: -480 }, { name: 'Village', x: 650, z: -300 }, { name: 'Airport', x: 745, z: -66 }];

/* ---------- the line: a point every 2 metres ---------- */
const STEP = 2, raw = [];
WAY.forEach(([x, z, r], k) => { const [px, pz] = WAY.at(k - 1), [nx, nz] = WAY[(k + 1) % WAY.length], a = hypot(px - x, pz - z), b = hypot(nx - x, nz - z), ux = (px - x) / a, uz = (pz - z) / a, vx = (nx - x) / b, vz = (nz - z) / b, half = Math.acos(ux * vx + uz * vz) / 2, t = r / Math.tan(half), n = max(6, round((PI - half * 2) * r / 1.5)), turn = PI - half * 2, side = Math.sign(-ux * vz + uz * vx); // an arc that touches both lines
  const ax = x + ux * t, az = z + uz * t, cx = ax + side * uz * r * -1 * -1, cz = az - side * ux * r; for (let q = 0; q <= n; q++) { const g = side * turn * q / n, dx = ax - cx, dz = az - cz, c = cos(g), s = sin(g); raw.push([cx + dx * c - dz * s, cz + dx * s + dz * c]); } });
const long = raw.map((p, k) => { const q = raw[(k + 1) % raw.length]; return hypot(q[0] - p[0], q[1] - p[1]); }), total = long.reduce((a, b) => a + b, 0), N = round(total / STEP), D = total / N; export const LENGTH = total;
export const line = []; { let k = 0, at = 0; for (let i = 0; i < N; i++) { const s = i * D; while (s > at + long[k]) at += long[k++]; const p = raw[k], q = raw[(k + 1) % raw.length], u = (s - at) / long[k]; line.push({ x: p[0] + (q[0] - p[0]) * u, z: p[1] + (q[1] - p[1]) * u }); } }
{ const h = line.map(({ x }) => max(METRO.deep, min(METRO.high, METRO.deep + (x - 290) * .1))), w = 6; line.forEach((p, i) => { let y = 0; for (let k = -w; k <= w; k++) y += h[(i + k + N) % N]; p.y = y / (2 * w + 1); }); line.forEach((p, i) => { const a = line[(i + N - 1) % N], b = line[(i + 1) % N]; p.yaw = atan2(b.x - a.x, b.z - a.z); }); }
export function along(s, o = {}) { s = ((s % LENGTH) + LENGTH) % LENGTH / D; const i = floor(s) % N, u = s - floor(s), p = line[i], q = line[(i + 1) % N]; o.x = p.x + (q.x - p.x) * u; o.y = p.y + (q.y - p.y) * u; o.z = p.z + (q.z - p.z) * u; o.i = i; return o; } // the place after s metres
const CS = 16, GN = 192, cell = (v) => max(0, min(GN - 1, floor(v / CS) + GN / 2)), grid = new Map(); line.forEach((p, i) => { for (let a = cell(p.x - 14); a <= cell(p.x + 14); a++) for (let b = cell(p.z - 14); b <= cell(p.z + 14); b++) { const k = a * GN + b, l = grid.get(k); if (l) l.push(i); else grid.set(k, [i]); } });
export function rail(x, z, o) { // the nearest piece of track: s metres along it, d metres to the left of it. False: none within 13 m
  const l = grid.get(cell(x) * GN + cell(z)); if (!l) return false; let best = 169, i = -1; for (const k of l) { const p = line[k], d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < best) { best = d; i = k; } } if (i < 0) return false;
  const p = line[i], q = line[(i + 1) % N], f = [(q.x - p.x) / D, (q.z - p.z) / D], u = (x - p.x) * f[0] + (z - p.z) * f[1]; o.i = i; o.s = i * D + u; o.d = (x - p.x) * f[1] - (z - p.z) * f[0]; o.y = p.y + (q.y - p.y) * u / D; o.yaw = p.yaw; return true;
}

/* ---------- stations. a: metres along the track from the middle, b: metres to the right of it, where the platform is ---------- */
const R = {}; STOPS.forEach((p, n) => { rail(p.x, p.z, R); const f = [round(sin(R.yaw)), round(cos(R.yaw))]; Object.assign(p, { n, s: R.s, y: line[R.i].y, f, r: [-f[1], f[0]], deep: line[R.i].y < 0, up: line[R.i].y + METRO.floor }); p.stairs = [1, -1].map((dir) => ({ dir, a: p.at?.[dir] ?? 9, p })); });
export const spot = (p, a, b) => [p.x + p.f[0] * a + p.r[0] * b, p.z + p.f[1] * a + p.r[1] * b];
export const rect = (p, a0, a1, b0, b1) => { const [x, z] = spot(p, a0, b0), [X, Z] = spot(p, a1, b1); return { x0: min(x, X), x1: max(x, X), z0: min(z, Z), z1: max(z, Z) }; };
export const PLAT = { a: 37, b0: 1.6, b1: 6.4, s0: 9.4, s1: 11.6, run: 15, land: 3, hole: 5.6 }; // the platform, the strip with the stairs, how long the stairs and the landing are, how long the opening in the street is
const inside = (r, x, z) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1;
export const rooms = [], holes = []; // rooms: floors under the street. holes: openings in the ground, {x0, x1, z0, z1}
for (const p of STOPS) if (p.deep) { rooms.push({ ...rect(p, -PLAT.a, PLAT.a, PLAT.b0, PLAT.b1), y: () => p.up, p });
  for (const q of p.stairs) { const { dir, a } = q, P = PLAT, A = a + P.land, B = A + P.run, h = (x, z) => { const l = ((x - p.x) * p.f[0] + (z - p.z) * p.f[1]) * dir; return p.up + (.15 - p.up) * max(0, min(1, (l - A) / P.run)); }; q.from = A; q.to = B; rooms.push({ ...rect(p, dir * a, dir * A, P.b1, P.s1), y: () => p.up, p }); rooms.push({ ...rect(p, dir * A, dir * B, P.s0, P.s1), y: h, p }); holes.push({ ...rect(p, dir * (B - P.hole), dir * B, P.s0, P.s1), y: h, stairs: q }); } }
export const trench = []; // where the train comes out of the ground: open cuttings on both sides of the city
{ let run = null; for (let i = 0; i <= N; i++) { const p = line[i % N], open = p.x > 320 && p.x < 420 && p.y + METRO.top > -.25 && p.y - .3 < -.1; if (open) (run ||= []).push(p); else if (run) { const xs = run.map((q) => q.x), z = run[0].z; trench.push({ x0: min(...xs), x1: max(...xs), z0: z - METRO.wall, z1: z + METRO.wall, y: null }); run = null; } } }
const T = {}; export const known = (x, z) => grid.has(cell(x) * GN + cell(z));
export function under(x, z, top, y) { // what you stand on here. y: the ground without the metro
  if (!known(x, z)) return y; for (const h of holes) if (inside(h, x, z)) return h.y(x, z); const near = rail(x, z, T), bed = T.y - .3; if (near) for (const h of trench) if (inside(h, x, z)) return min(y, bed);
  if (top < -1.3) { for (const r of rooms) if (inside(r, x, z)) return r.y(x, z); return near && abs(T.d) <= METRO.wall && bed < y - 2 ? bed : y; }
  /* a car already down on the track (tunnel slope, trench or viaduct) stays on the rail bed:
     without this the street terrain above the tunnel pops it back up to the surface */
  if (near && abs(T.d) <= METRO.wall && bed <= top && bed > top - 3) return bed;
  return near && bed > y && bed <= top && abs(T.d) < 2.3 ? bed : y;
}
export function onRail(x, y, z) { return known(x, z) && rail(x, z, T) && abs(T.d) <= METRO.wall && y > T.y - 1.6 && y < T.y + 2.4; } // down on the metro track, tunnel or viaduct
export function railSqueeze(v, hx, hz, baseY, topY) { // tunnel walls / viaduct guardrail for a vehicle: keeps a car driving in the tunnel or on the metro rail
  if (!known(v.x, v.z) || !rail(v.x, v.z, T)) return; const bed = T.y - .3; if (baseY < bed - 1.2 || baseY > bed + 2 || abs(T.d) > 6) return;
  const diff = v.yaw - T.yaw, aligned = abs(sin(diff)) < .65; if (!aligned && bed > -2) return; // crossing the track at street level is still allowed
  const extent = abs(sin(diff)) * hz + abs(cos(diff)) * hx, far = T.d < 0 ? max(.3, 1.55 - extent) : max(.45, METRO.wall - extent); // platforms sit on the negative side, 1.6 m from the centre
  if (abs(T.d) > far) { const k = T.d - Math.sign(T.d) * far, gx = cos(T.yaw), gz = -sin(T.yaw); v.x -= gx * k; v.z -= gz * k; const lat = v.vx * gx + v.vz * gz; if (lat * Math.sign(T.d) > 0) { v.vx -= gx * lat; v.vz -= gz * lat; } }
  const ceil = T.y + METRO.top; if (ceil < -.2 && topY > ceil) { v.y -= topY - ceil; v.vy = min(0, v.vy); } // tunnel ceiling
}
export const below = (x, y, z) => y < -1.3 && known(x, z) && (rooms.some((r) => inside(r, x, z)) || (rail(x, z, T) && abs(T.d) < METRO.wall + .1 && T.y < -1)); // in a tunnel or a station under the street
export function squeeze(w, r = .34) { // the walls and the ceiling of the tunnel. The walls of the stations are ordinary boxes
  if (w.y > 1 || !known(w.x, w.z) || rooms.some((q) => inside(q, w.x, w.z)) || !rail(w.x, w.z, T) || w.y > -1.3 && !trench.some((h) => inside(h, w.x, w.z))) return; const far = METRO.wall - r; if (abs(T.d) > far && abs(T.d) < 6) { const k = T.d - Math.sign(T.d) * far; w.x -= cos(T.yaw) * k; w.z += sin(T.yaw) * k; } if (T.y + METRO.top < -.2 && w.y + w.tall > T.y + METRO.top) { w.y = T.y + METRO.top - w.tall; w.vy = min(0, w.vy); } }
export function rock(ax, ay, az, bx, by, bz) { // how far a straight line goes before it ends in the ground or in the wall of a tunnel (1: all the way)
  if ((ay > -1.3 && by > -1.3) || !(known(ax, az) || known(bx, bz))) return 1; const n = 14, free = (x, y, z) => y > -.1 || holes.some((h) => inside(h, x, z)) || trench.some((h) => inside(h, x, z)) || rooms.some((r) => inside(r, x, z)) || (rail(x, z, T) && abs(T.d) < METRO.wall && y < T.y + METRO.top); if (!free(ax, ay, az)) return 1;
  let from = 0; for (let k = 1; k <= n; k++) { const u = k / n; if (!free(ax + (bx - ax) * u, ay + (by - ay) * u, az + (bz - az) * u)) { let a = from, b = u; for (let q = 0; q < 4; q++) { const m = (a + b) / 2; if (free(ax + (bx - ax) * m, ay + (by - ay) * m, az + (bz - az) * m)) a = m; else b = m; } return a; } from = u; } return 1;
}

/* ---------- the timetable ---------- */
const { fast: V, push: A, stop: STOP } = METRO, ROLL = V * V / A; // metres to speed up and brake again
export const LEGS = []; let clock = 0; STOPS.forEach((p, k) => { const q = STOPS[(k + 1) % STOPS.length], d = ((q.s - p.s) % LENGTH + LENGTH) % LENGTH; LEGS.push({ t: clock, d, go: (d - ROLL) / V + 2 * V / A, from: p, to: q }); clock += STOP + LEGS[k].go; });
export const ROUND = clock; // seconds for the whole loop
export function train(n, t, o = {}) { // t: seconds of the shared clock. s: how far its nose is along the line, v: speed, at: the station it stands in, left: seconds until it leaves
  t = (((t + n * ROUND / METRO.trains) % ROUND) + ROUND) % ROUND; let k = LEGS.length - 1; while (LEGS[k].t > t) k--; const l = LEGS[k], q = t - l.t - STOP, nose = METRO.cars * METRO.long / 2; o.n = n; o.next = l.to; o.from = l.from; if (q <= 0) { o.s = l.from.s + nose; o.v = 0; o.at = l.from; o.here = q + STOP; o.left = -q; o.open = o.here > METRO.open[0] && o.here < METRO.open[1]; o.due = l.go - q; return o; }
  const b = V / A, w = l.go - q; let d; if (q < b) { d = A * q * q / 2; o.v = A * q; } else if (w < b) { d = l.d - A * w * w / 2; o.v = A * w; } else { d = ROLL / 2 + (q - b) * V; o.v = V; } o.s = (l.from.s + nose + d) % LENGTH; o.at = null; o.open = false; o.here = 0; o.left = 0; o.due = w; return o; }
const F = {}, B = {}; export function carriage(s, k, o = {}) { // carriage k of a train with its nose at s: the middle at rail height, where it points, and how steep it is
  along(s - k * METRO.long, F); along(s - (k + 1) * METRO.long, B); const dx = F.x - B.x, dy = F.y - B.y, dz = F.z - B.z; o.x = (F.x + B.x) / 2; o.y = (F.y + B.y) / 2; o.z = (F.z + B.z) / 2; o.yaw = atan2(dx, dz); o.up = dy / hypot(dx, dz); o.sin = sin(o.yaw); o.cos = cos(o.yaw); return o; }

/* ---------- the pocket: a straight copy of every train, high above the sea where nobody comes. Walking on a train is worked out there, standing still, and then put onto the moving one.
   People on a train also send these places to the others, so a friend next to you never lags behind the train ---------- */
export const POCKET = { x: -700, z: -150, y: 900, gap: 14 };
export const row = (x, y) => (y > 850 && y < 990 && x < -680 && x > -800 ? round((POCKET.x - x) / POCKET.gap) : -1); // which train a pocket place belongs to
const O = {}, CAR = {}; export function outOf(x, y, z, yaw, t, o = {}) { const n = row(x, y); if (n < 0) return null; train(n, t, O); const back = POCKET.z - z, k = max(0, min(METRO.cars - 1, floor(back / METRO.long))), lz = -back + (k + .5) * METRO.long, lx = x - POCKET.x + n * POCKET.gap; carriage(O.s, k, CAR); o.n = n; o.k = k; o.v = O.v; o.sin = CAR.sin; o.cos = CAR.cos; o.x = CAR.x + CAR.cos * lx + CAR.sin * lz; o.z = CAR.z - CAR.sin * lx + CAR.cos * lz; o.y = CAR.y + CAR.up * lz + y - POCKET.y; o.yaw = yaw + CAR.yaw; o.turn = CAR.yaw; return o; } // pocket -> world
export function into(x, y, z, n, t, o = {}) { // world -> pocket, for the nearest carriage of train n. Null: further than 60 m away
  train(n, t, O); let best = 3600, q = -1; for (let k = 0; k < METRO.cars; k++) { carriage(O.s, k, CAR); const d = (CAR.x - x) ** 2 + (CAR.z - z) ** 2; if (d < best) { best = d; q = k; } } if (q < 0) return null; carriage(O.s, q, CAR); const dx = x - CAR.x, dz = z - CAR.z; o.k = q; o.n = n; o.v = O.v; o.at = O.at; o.open = O.open; o.lx = dx * CAR.cos - dz * CAR.sin; o.lz = dx * CAR.sin + dz * CAR.cos; o.ly = y - CAR.y - CAR.up * o.lz; o.turn = CAR.yaw; o.sin = CAR.sin; o.cos = CAR.cos; o.x = POCKET.x - n * POCKET.gap + o.lx; o.y = POCKET.y + o.ly; o.z = POCKET.z - (q + .5) * METRO.long + o.lz; return o; }
export const seats = []; { const m = METRO; for (let k = 0; k < m.cars; k++) if (k !== m.cash) for (const s of [1, -1]) for (const z of [-7.4, -3.5, -2.1, 2.1, 3.5, 7.4]) seats.push([k, s * 1.02, z]); } // carriage, left, forward
export const cashAt = [0, 1, 2, 3, 4, 5].map((i) => [i % 2 ? .95 : -.95, -6.6 + floor(i / 2) * .9]); // where the bags lie in the last carriage

/* ---------- low things above the roof ---------- */
export const beams = []; { let run = 0, was = false; for (let i = 0; i <= N; i++) { const p = line[i % N], dark = p.y + METRO.top < -.2; if (dark && !was) run = 0; if (dark) { const a = run; run += D; for (const [m, room] of METRO.low) for (const off of [0, 760]) if (a <= m + off && run > m + off) beams.push({ s: i * D, room }); } was = dark; } for (const b of beams) b.at = along(b.s, {}); }
export const clear = (s) => { along(s, F); if (F.y + METRO.top >= -.2) return 9; return METRO.top - METRO.roof; }; // room above the roof of a train here

/* ---------- walls you can bump into. Called once by city.js ---------- */
export const benches = [], posts = [], hulls = []; // hulls: the carriages close to you, so that walls, bullets and the camera can feel them (city.js asks)
export const PILLARS = [], locks = [], gates = []; // gates: the doors of every train, locks: the door of the money carriage
export function build({ addBox, terrain, gapTo, ramps }) {
  const M = METRO, P = PLAT, box = (p, a0, a1, b0, b1, y0, y1, kind) => { const q = rect(p, a0, a1, b0, b1); return addBox(q.x0, q.x1, y0, y1, q.z0, q.z1, kind); };
  for (const p of STOPS) { const y = p.up, top = p.y + M.top; for (const a of [-31, -24, 0, 24, 31]) { benches.push({ p, a }); box(p, a - 1.1, a + 1.1, 5.75, 6.3, y, y + .45); }
    if (p.deep) { const back = (a, b) => box(p, a, b, P.b1, P.b1 + .3, y - 1, top), [q, w] = p.stairs; back(-P.a, -w.a - P.land); back(-w.a, q.a); back(q.a + P.land, P.a); for (const e of [-1, 1]) box(p, e * P.a, e * (P.a + .3), P.b0, P.b1 + .3, y - 1, top); box(p, -P.a, P.a, P.b0, P.b1 + .3, top, top + .3);
      for (const { dir, a, from, to } of p.stairs) { const f = (u, v, b0, b1, y0, y1) => box(p, dir * u, dir * v, b0, b1, y0, y1); f(a, from, P.b1, P.s1, top, top + .3); f(a - .3, a, P.b1, P.s1, y - 1, top); f(a, from, P.s1, P.s1 + .3, y - 1, top); f(from, from + .3, P.b1, P.s0, y - 1, top); f(from, to, P.s1, P.s1 + .15, y - 1, 1.1); f(from, to, P.s0 - .15, P.s0, y - 1, -.02); f(to - P.hole, to, P.s0 - .12, P.s0, -.05, 1.1); f(to - P.hole - .15, to - P.hole, P.s0 - .12, P.s1 + .15, -.05, 1.1); } }
    else { box(p, -P.a, P.a, P.b0, P.b1, y - .5, y); for (const e of [-1, 1]) box(p, e * P.a, e * (P.a + .12), P.b0, P.b1, y, y + 1.1); const [q, w] = p.stairs, rim = (a, b) => box(p, a, b, P.b1, P.b1 + .12, y, y + 1.1); rim(-P.a, -w.a - P.land); rim(-w.a, q.a); rim(q.a + P.land, P.a); for (const a of [-30, -15, 0, 15, 30]) { const [x, z] = spot(p, a, 4); if (gapTo(x, z) > 9) { box(p, a - .35, a + .35, 3.65, 4.35, terrain(x, z) - 1, y - .5); posts.push({ x, z, y0: terrain(x, z) - 1, y1: y - .5 }); } }
      for (const s of p.stairs) { const { dir, a } = s, A0 = a + P.land, [gx, gz] = spot(p, dir * (A0 + 17), 8.2), g = terrain(gx, gz), B0 = A0 + (y - g) * 1.7, h = (x, z) => { const l = ((x - p.x) * p.f[0] + (z - p.z) * p.f[1]) * dir; return y + (g - y) * max(0, min(1, (l - A0) / (B0 - A0))); }; s.from = A0; s.to = B0; s.y = g; box(p, dir * a, dir * A0, P.b1, 9.2, y - .4, y); box(p, dir * (a - .12), dir * a, P.b1, 9.2, y, y + 1.1); box(p, dir * a, dir * A0, 9.2, 9.32, y, y + 1.1); box(p, dir * (A0 - .1), dir * A0, P.b1, 7, y, y + 1.1); ramps.push({ ...rect(p, dir * A0, dir * B0, 7, 9.2), h, deck: true, H: 0 }); for (const b of [6.94, 9.2]) for (let u = 0; u < 8; u++) { const l0 = A0 + (B0 - A0) * u / 8, l1 = A0 + (B0 - A0) * (u + 1) / 8, y0 = y + (g - y) * (u + 1) / 8, y1 = y + (g - y) * u / 8; box(p, dir * l0, dir * l1, b, b + .06, y0 + .1, y1 + 1, 'lamp'); } } } }
  for (const h of trench) for (const [z0, z1] of [[h.z0 - .3, h.z0], [h.z1, h.z1 + .3]]) addBox(h.x0 - .3, h.x1, -7, .95, z0, z1); for (const h of trench) addBox(h.x0 - .4, h.x0, -.35, .95, h.z0 - .3, h.z1 + .3);
  for (let i = 0; i < line.length; i += 11) { const p = line[i], g = terrain(p.x, p.z); if (p.y - g < 2.4 || gapTo(p.x, p.z) < 10) continue; const q = { x: p.x, z: p.z, y0: g - .5, y1: p.y - 1, yaw: p.yaw }; PILLARS.push(q); addBox(p.x - .7, p.x + .7, g - .5, p.y - 1.1, p.z - .7, p.z + .7); }
  /* the copies of the trains */
  for (let n = 0; n < M.trains; n++) { const X = POCKET.x - n * POCKET.gap, Y = POCKET.y, put = (k, x0, x1, y0, y1, z0, z1) => { const z = POCKET.z - (k + .5) * M.long; return addBox(X + min(x0, x1), X + max(x0, x1), Y + y0, Y + y1, z + min(z0, z1), z + max(z0, z1)); }, f = M.floor, w = M.half, set = []; for (let k = 0; k < M.cars; k++) { const cash = k === M.cash; put(k, -w, w, f - .2, f, -9, 9); put(k, -w, w, 3.4, M.roof, -9, 9); put(k, w - .08, w, f, 3.4, -9, 9);
      const cuts = cash ? [] : M.doors; let z = -9; for (const d of cuts) { put(k, -w, -w + .08, f, 3.4, z, d - M.door); set.push(put(k, -w, -w + .08, f, 3.4, d - M.door, d + M.door)); put(k, -w - .3, -w, f - .2, f, d - M.door, d + M.door); /* the step to the platform */ z = d + M.door; } put(k, -w, -w + .08, f, 3.4, z, 9); for (const e of [-1, 1]) { const end = (k === 0 && e > 0) || (k === M.cars - 1 && e < 0); if (end) put(k, -w, w, f, 3.4, e * 8.5, e * 8.6); else for (const s of [-1, 1]) put(k, s * .48, s * w, f, 3.4, e * 8.5, e * 9); }
      if (cash) { locks[n] = put(k, -.48, .48, f, 3.4, 8.5, 8.6); put(k, -1.4, 1.4, f, f + .02, -8, -4); for (const s of [-1, 1]) put(k, s * .72, s * 1.37, f, f + .45, -7.1, -4.4); } else for (const s of [-1, 1]) for (const [a, b] of [[-8.4, -6.5], [-4.7, -.9], [.9, 4.7], [6.5, 8.4]]) put(k, s * .86, s * 1.37, f, f + .45, a, b); } gates[n] = set; }
}
