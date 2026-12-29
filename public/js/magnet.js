// The magnet under the big helicopter. The server says what hangs on it (crew.mjs); every game swings it by itself, straight from the helicopter it sees, so nothing jumps.
import * as THREE from 'three';
import { TYPES, MAGNET, SIZE } from './config.js';
import { SPECS } from './physics.js';
import * as C from './city.js';
const { hypot, max, min, ceil, atan2, sin, cos, abs } = Math, { clamp } = C, UP = new THREE.Vector3(0, 1, 0), U = new THREE.Vector3(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), P = new THREE.Vector3(), g = C.newGround(), hits = [], G0 = 9.81;
const flat = (v) => atan2(v.R[6], v.R[8]), steel = new THREE.MeshStandardMaterial({ color: '#2b2f37', metalness: .6, roughness: .5 }), rope = new THREE.MeshBasicMaterial({ color: '#15171b' }), RODS = new THREE.CylinderGeometry(.035, .035, 1, 6).translate(0, .5, 0), DISC = new THREE.CylinderGeometry(.62, .78, .3, 20).translate(0, .15, 0), TOP = new THREE.CylinderGeometry(.1, .26, .3, 10).translate(0, .42, 0), RIM = new THREE.TorusGeometry(.72, .06, 6, 24).rotateX(Math.PI / 2).translate(0, .16, 0), MARK = new THREE.RingGeometry(1.1, 1.35, 32).rotateX(-Math.PI / 2);

export class Magnets {
  constructor(on) { Object.assign(this, on); this.all = new Map(); this.hung = new Map(); this.wait = 0; } // on: {G, scene, rides, carriers, parked, net(), say, sound}. hung: which car hangs on which magnet
  holds(c) { return this.hung.has(c); }
  offers() { const { G, rides } = this, m = G.driving && G.v.s.magnet && rides.cars.get(G.cid)?.m; return m ? [{ t: m[1] ? 'DROP CAR' : m[0] ? 'MAGNET OFF' : 'MAGNET ON', act: () => { this.net().ask('mag', G.cid, m[0] ? 0 : 1); this.sound.click(); if (!m[0]) this.say('Magnet on. Fly low over a car, the ring shows where it hangs', 3600); } }] : []; }
  hook(v) { return P.set(0, .9 - v.s.cg, -.2).applyQuaternion(Q.set(...v.q)).add(U.set(v.x, v.y, v.z)); }
  rig(v) {
    const root = new THREE.Group(), bar = new THREE.Mesh(RODS, rope), head = new THREE.Group(), lamp = new THREE.MeshBasicMaterial({ color: '#ff3b30' }), ring = new THREE.Mesh(MARK, new THREE.MeshBasicMaterial({ color: '#36e07f', transparent: true, opacity: .75, depthWrite: false })); head.add(new THREE.Mesh(DISC, steel), new THREE.Mesh(TOP, steel), new THREE.Mesh(RIM, lamp)); root.add(bar, head, ring); this.scene.add(root);
    const h = this.hook(v); return { root, bar, head, lamp, ring, L: .5, x: h.x, y: h.y - .5, z: h.z, vx: 0, vy: 0, vz: 0, yaw: 0, spin: 0, held: 0, k: 0 }; }
  car(c) { const o = this.rides.pose(c), rec = this.rides.cars.get(c); return o && rec ? { o, S: SPECS[TYPES[rec.k]] } : null; }

  /* ---------- the swing: a weight on a rope ---------- */
  swing(e, v, S, dt) {
    const h = this.hook(v), hx = h.x, hy = h.y, hz = h.z, low = S ? S.top + .2 : .05, r = S ? S.hz * .75 : .7; C.ground(e.x, e.z, e.y + .6, g); const floor = max(g.y, C.shore(e.x, e.z) > 0 ? C.SEA : -1e9) + low;
    e.L += clamp(clamp(hy - floor - .1, .55, MAGNET.rope) - e.L, -5 * dt, 4 * dt); /* the winch keeps it off the ground */ const n = max(1, ceil(dt * 90)), d = dt / n, far = hypot(e.x - hx, e.y - hy, e.z - hz); if (far > MAGNET.rope + 25) { e.x = hx; e.y = hy - e.L; e.z = hz; e.vx = v.vx; e.vy = v.vy; e.vz = v.vz; } // it was moved somewhere else
    for (let i = 0; i < n; i++) {
      const back = (i + 1) / n - 1, ax = hx + v.vx * back * dt, ay = hy + v.vy * back * dt, az = hz + v.vz * back * dt, k = MAGNET.damp * d; e.vx += (v.vx * .55 - e.vx) * k; e.vz += (v.vz * .55 - e.vz) * k; e.vy -= G0 * d; e.x += e.vx * d; e.y += e.vy * d; e.z += e.vz * d;
      let dx = e.x - ax, dy = e.y - ay, dz = e.z - az; const l = hypot(dx, dy, dz) || 1; if (l > e.L) { dx /= l; dy /= l; dz /= l; const s = e.L; e.x = ax + dx * s; e.y = ay + dy * s; e.z = az + dz * s; const out = (e.vx - v.vx) * dx + (e.vy - v.vy) * dy + (e.vz - v.vz) * dz; if (out > 0) { e.vx -= dx * out; e.vy -= dy * out; e.vz -= dz * out; } }
      if (e.y < floor) { e.y = floor; if (e.vy < 0) e.vy = 0; const f = min(1, (S ? 3 : 6) * d); e.vx -= e.vx * f; e.vz -= e.vz * f; } }
    C.near(e.x, e.z, 2, hits); for (const b of hits) { if (b.y1 < e.y - low + .5 || b.y0 > e.y + .3) continue; const qx = clamp(e.x, b.x0, b.x1), qz = clamp(e.z, b.z0, b.z1); let dx = e.x - qx, dz = e.z - qz; const l = hypot(dx, dz); if (l >= r || l < 1e-3) continue; dx /= l; dz /= l; e.x = qx + dx * r; e.z = qz + dz * r; const s = e.vx * dx + e.vz * dz; if (s < 0) { e.vx -= dx * s * 1.3; e.vz -= dz * s * 1.3; } } // it bumps into walls and does not go through
    if (abs(e.x) + abs(e.y) + abs(e.z) < 1e6) return; e.x = hx; e.y = hy - e.L; e.z = hz; e.vx = e.vy = e.vz = 0; }

  /* ---------- every frame: after all vehicles moved, before people are put into their seats ---------- */
  update(dt) {
    const { G, rides } = this; dt = min(dt, .1); this.hung.clear(); this.wait -= dt; for (const [c, e] of this.all) if (!rides.cars.get(c)?.m || !rides.pose(c)) { this.scene.remove(e.root); this.all.delete(c); }
    if (G.v.s.magnet) { G.v.load = 0; G.v.hang = 0; G.v.pull = null; }
    for (const [c, rec] of rides.cars) { if (!rec.m) continue; const o = rides.pose(c); if (!o) continue; let e = this.all.get(c); if (!e) this.all.set(c, e = this.rig(o.v)); const v = o.v, mine = c === G.cid && G.driving, q = rec.m[1] && this.car(rec.m[1]);
      if (q && e.held !== rec.m[1]) { e.held = rec.m[1]; e.k = e.first ? 0 : 1; const w = q.o.v; if (e.held >= 1e9 && !mine) this.gone(TYPES[rides.cars.get(e.held).k], v); /* the parked car it was */ if (e.spot) { e.from = e.spot; e.spot = null; } else e.from = { x: w.x, y: w.y, z: w.z, q: [...w.q], yaw: flat(w) }; e.yaw = e.from.yaw; e.off = e.yaw - flat(v); e.spin = 0; this.sound.thud(.6); if (mine) this.say(q.S.name + ' is on the magnet', 1800); } else if (!rec.m[1] && e.held) { e.held = 0; this.sound.click(); } e.first = true;
      this.swing(e, v, q?.S, dt); const h = this.hook(v), dx = h.x - e.x, dy = h.y - e.y, dz = h.z - e.z, l = hypot(dx, dy, dz) || 1; e.root.visible = o.view.root.visible !== false; e.bar.position.set(e.x, e.y + .5, e.z); e.bar.quaternion.setFromUnitVectors(UP, U.set(dx, dy, dz).normalize()); e.bar.scale.y = max(.05, l - .5); U.lerp(UP, .35).normalize(); Q.setFromUnitVectors(UP, U); e.head.position.set(e.x, e.y, e.z); e.head.quaternion.copy(Q); e.lamp.color.set(rec.m[0] ? '#36e07f' : '#ff3b30');
      e.ring.visible = mine && !!rec.m[0] && !rec.m[1]; if (e.ring.visible) { C.ground(e.x, e.z, e.y, g); e.ring.position.set(e.x, max(g.y, C.shore(e.x, e.z) > 0 ? C.SEA : g.y) + .08, e.z); e.ring.material.color.set(e.y - g.y < MAGNET.reach + 1.6 ? '#36e07f' : '#ffd21f'); }
      if (q) { const S = q.S; let turn = e.yaw - (q.o.f ? q.o.f.yaw : flat(v) + e.off); turn = atan2(sin(turn), cos(turn)); if (q.o.f) e.yaw -= turn * min(1, dt * 5); else { e.spin += (-turn * 2.2 - e.spin * .9) * dt; e.yaw += e.spin * dt; } e.k = min(1, e.k + dt / .6); const k = e.k * e.k * (3 - 2 * e.k); Q.multiply(Q2.setFromAxisAngle(UP, e.yaw)); P.set(0, -(S.top - S.cg) - .02, 0).applyQuaternion(Q).add(U.set(e.x, e.y, e.z)); if (k < 1) { P.lerp(U.set(e.from.x, e.from.y, e.from.z), 1 - k); Q.slerp(Q2.set(...e.from.q), 1 - k); } this.put(q.o, e, rec.m[1], dt); this.hung.set(rec.m[1], e); }
      if (mine) { if (q) { v.load = q.S.mass; v.hang = q.S.top + .9; } const f = G0 * (q ? min(.55, q.S.mass / (v.s.mass + q.S.mass)) : .03); v.pull = e.L > 1.5 ? [-dx / l * f, -dz / l * f] : null; if (rec.m[0] && !rec.m[1] && this.wait <= 0) this.grab(c, e); } }
    for (const [c, rec] of rides.cars) if (rec.p && !rec.l && !rec.m) this.idle(c, rec, dt);
  }
  put(o, e, c, dt) { // hangs it there. The people inside follow by themselves
    const v = o.v; v.x = P.x; v.y = P.y; v.z = P.z; v.vx = e.vx; v.vy = e.vy; v.vz = e.vz; v.wx = v.wy = v.wz = 0; for (let i = 0; i < 4; i++) v.q[i] = Q.getComponent ? Q.getComponent(i) : [Q.x, Q.y, Q.z, Q.w][i]; v.axes(); v.air = 0; v.hits.length = 0;
    if (o.f) { const f = o.f; f.x = v.x; f.y = v.y; f.z = v.z; f.vx = v.vx; f.vy = v.vy; f.vz = v.vz; for (let i = 0; i < 4; i++) f.q[i] = v.q[i]; f.car.root.position.copy(P); f.car.root.quaternion.copy(Q); if (f.driving && f.person.root.visible && f.car.cabin) f.person.sit(f, f.car, 0); } else if (o.stand) o.last = { x: v.x, y: v.y, z: v.z, vy: min(0, v.vy), t: 0 }; }
  idle(c, rec, dt) { // a car nobody has: on the magnet, falling, or standing where it was dropped
    const o = this.carriers.stand(c); if (!o) return; const v = o.v, held = this.hung.has(c); if (!held && o.last) { const l = o.last, [, , x, y, z] = rec.p; l.t += dt; l.vy -= 14 * dt; l.y += l.vy * dt; const k = min(1, l.t * 1.6); v.x = l.x + (x - l.x) * k; v.z = l.z + (z - l.z) * k; v.y = max(y, l.y); if (l.y <= y && k === 1) { o.last = null; const w = this.G.w; this.sound.thud(max(0, .7 - hypot(w.x - x, w.z - z) / 90)); } } this.carriers.idle(c, o, dt, held); }
  gone(type, v) { const s = this.parked.list.filter((s) => s.type === type && !s.taken && !s.house && hypot(s.x - v.x, s.z - v.z) < MAGNET.rope + 8).sort((a, b) => hypot(a.x - v.x, a.z - v.z) - hypot(b.x - v.x, b.z - v.z))[0]; if (s) this.parked.take(s); }
  grab(c, e) { // is a roof right under the magnet?
    const { rides, parked } = this, over = (x, z, yaw, S, y) => { const dx = e.x - x, dz = e.z - z; return abs(dx * cos(yaw) - dz * sin(yaw)) < S.hx + .5 && abs(dx * sin(yaw) + dz * cos(yaw)) < S.hz * .7 + .4 && abs(e.y - y) < MAGNET.reach; };
    for (const [n, r] of rides.cars) { if (n === c || !MAGNET.lifts(TYPES[r.k]) || this.hung.has(n)) continue; const q = this.car(n); if (q && over(q.o.v.x, q.o.v.z, flat(q.o.v), q.S, q.o.v.y - q.S.cg + q.S.top)) { this.wait = 1.4; return this.net().ask('lift', c, n); } }
    for (const s of parked.list) { if (s.taken || s.house || s.guest || !MAGNET.lifts(s.type) || abs(s.x - e.x) > 5 || abs(s.z - e.z) > 5) continue; const S = SPECS[s.type]; if (!over(s.x, s.z, s.yaw, S, s.body ? s.body.y - S.cg + S.top : s.box[3])) continue; this.wait = 1.4; this.asked = s; return this.net().ask('lift', c, -(TYPES.indexOf(s.type) * 100 + (s.paint < 0 ? 99 : s.paint)) - 1); } }
  heard(m) { if (m[0] !== 'lifted' || !this.asked) return; const s = this.asked, e = this.all.get(m[1]), S = SPECS[s.type], b = s.body; this.asked = null; if (e) e.spot = { x: s.x, y: b ? b.y : s.box[2] + S.cg, z: s.z, q: b ? [...b.q] : [0, sin(s.yaw / 2), 0, cos(s.yaw / 2)], yaw: s.yaw }; this.parked.take(s); } // the parked car I asked for hangs on my magnet now
}
