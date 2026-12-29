// The car carrier: a truck with a ramp and two decks for six cars. The server keeps the list of cars on it (crew.mjs), this draws them and lets you drive on.
import * as THREE from 'three';
import { TYPES, HAUL } from './config.js';
import { SPECS, Vehicle } from './physics.js';
import { CarView } from './models.js';
import * as C from './city.js';
const { abs, min, max, hypot, sign } = Math, P = new THREE.Vector3(), Q = new THREE.Quaternion(), L = new THREE.Vector3(), STILL = [0, 1, 2, 3].map(() => ({ spin: 0, comp: .13 }));
const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const steel = new THREE.MeshStandardMaterial({ color: '#4a4d55', metalness: .7, roughness: .45 }), dark = new THREE.MeshStandardMaterial({ color: '#1b1d22', metalness: .5, roughness: .6 });

export class Carriers {
  constructor(on) { Object.assign(this, on); this.all = new Map(); this.stands = new Map(); } // on: {G, scene, rides, parked, net(), say, sound, release(row, x, z, yaw), lose()}
  /* a carrier nobody drives stays where it was left. The server sends its place with it */
  stand(c) {
    const rec = this.rides.cars.get(c); if (!rec?.p) return null; let s = this.stands.get(c); if (!s) { const v = new Vehicle(TYPES[rec.k]), view = new CarView(this.scene, true); view.set(v.type, rec.p[1]); this.stands.set(c, s = { v, view, stand: true }); }
    if (s.row !== rec.p.join()) { s.row = rec.p.join(); const [, , x, y, z, a, b, d, e] = rec.p; Object.assign(s.v, { x, y, z, q: [a, b, d, e], vx: 0, vy: 0, vz: 0, hp: rec.p[14] }); s.v.axes(); } return s;
  }
  idle(c, o, dt, soft) { // draws it, and you bump into it
    const { G } = this; o.view.update({ x: o.v.x, y: o.v.y, z: o.v.z, q: o.v.q, steer: 0, wheels: STILL, brake: 0, lever: 0 }, dt); this.shadow(o.v, o.v.s, o.v.yaw); if (!soft && !G.menu && !this.open(c, G.v) && hypot(G.v.x - o.v.x, G.v.z - o.v.z) < 16) { G.v.smash(o.v, .2); o.v.vx = o.v.vy = o.v.vz = o.v.wx = o.v.wy = o.v.wz = 0; o.v.hits.length = 0; } }
  local(v, x, z) { const dx = x - v.x, dz = z - v.z, l = hypot(v.R[6], v.R[8]) || 1, sn = v.R[6] / l, cs = v.R[8] / l; return [dx * cs - dz * sn, dx * sn + dz * cs]; }
  world(v, lx, lz) { const l = hypot(v.R[6], v.R[8]) || 1, sn = v.R[6] / l, cs = v.R[8] / l; return [v.x + lx * cs + lz * sn, v.z - lx * sn + lz * cs]; }
  foot(mode) { return HAUL.back - HAUL.ramp[mode]; } // the z where the ramp touches the road
  height(mode, lz) { const h = HAUL.deck[mode], t = this.foot(mode); return lz < t - 1 || lz > HAUL.front + 1 ? null : lz < HAUL.back ? /* a little past both ends, so the slope is right at the edge too */ h * (lz - t) / HAUL.ramp[mode] : h; }
  open(o, v) { // is this car or person on the ramp or on a deck of that carrier? Then they do not bump into it
    const e = o && this.all.get(o); if (!e?.on) return false; const [lx, lz] = this.local(e.o.v, v.x, v.z); return abs(lx) < 1.7 && lz > this.foot(e.r) - 4 && lz < HAUL.front && (lz < HAUL.back + 1 || v.y - (v.s ? v.s.cg : 0) > e.o.v.y - e.o.v.s.cg + .5); }
  onIt(v, w) { for (const [c, e] of this.all) if (e.o?.v === v) return this.open(c, w); return false; }
  skip(on) { for (const e of this.all.values()) for (const r of e.decks || []) r.off = on && e.own; } // the truck itself does not stand on its own ramp

  /* ---------- buttons ---------- */
  offers() {
    const { G, rides } = this, ask = (...a) => () => this.net().ask(...a), out = []; if (G.driving && G.v.type === 'carrier') { const r = rides.cars.get(G.cid); return r && abs(G.v.fwd) < 1.2 ? [{ t: r.r ? 'RAMP UP' : 'RAMP DOWN', act: ask('ramp', G.cid, r.r ? 0 : 1) }] : []; }
    if (G.driving) { const at = this.aboard(G.v); if (!at || G.v.speed > 1.6) return []; const k = this.free(at.e, at.top ? 2 : 1); return [k < 0 ? { t: 'DECK IS FULL', act: () => {} } : { t: 'LOCK CAR', act: ask('lock', at.c, k) }]; }
    if (G.seated) return []; const n = rides.near(); if (n?.o.v.type !== 'carrier' || n.lz > -5.5) return []; const r = rides.cars.get(n.c); if (!r?.l) return [];
    out.push({ t: ['RAMP DOWN', 'RAMP TO TOP', 'RAMP UP'][r.r], act: ask('ramp', n.c, (r.r + 1) % 3) }); if (r.r) { const deck = r.r === 2 ? [5, 4, 3] : [2, 1, 0], k = deck.find((k) => r.l[k]); if (k !== undefined) out.push({ t: 'UNLOAD CAR', act: ask('unlock', n.c, k) }); const s = this.spot(n.o.v, r.r), f = this.free({ l: r.l }, r.r); if (s && f >= 0) out.push({ t: 'WINCH CAR', act: () => { this.parked.take(s); this.net().ask('winch', n.c, TYPES.indexOf(s.type) * 100 + s.paint); } }); }
    return out; }
  free(e, mode) { const a = mode === 2 ? 3 : 0; let k = -1; for (let i = a + 2; i >= a; i--) { if (e.l[i]) break; k = i; } return k; } // the place farthest in front that can still be reached
  spot(v, mode) { const [x, z] = this.world(v, 0, this.foot(mode) - 3); return this.parked.list.filter((s) => !s.taken && !s.house && !s.guest && HAUL.fits(s.type) && hypot(s.x - x, s.z - z) < HAUL.winch).sort((a, b) => hypot(a.x - x, a.z - z) - hypot(b.x - x, b.z - z))[0]; }
  aboard(v) { for (const [c, e] of this.all) { if (!e.on || e.own || !HAUL.fits(v.type)) continue; const [lx, lz] = this.local(e.o.v, v.x, v.z), up = v.y - v.s.cg - (e.o.v.y - e.o.v.s.cg); if (abs(lx) < 1.2 && lz > HAUL.back && lz < HAUL.front && up > .6) return { c, e, lz, top: up > 2 }; } return null; }

  /* ---------- the server's answers ---------- */
  heard(m) {
    if (m[0] === 'locked') { const e = this.all.get(m[1]), v = this.G.v; if (e) { e.from = { k: m[2], z: this.local(e.o.v, v.x, v.z)[1] }; const [x, z] = this.world(e.o.v, 2.6, HAUL.back - 1); this.lose(); this.G.w.place(x, C.ground(x, z, v.y + 1, C.newGround()).y, z, e.o.v.yaw); } this.sound.thud(.5); this.sound.click(); this.say('Locked. Walk to the front to drive the carrier', 3200); }
    else if (m[0] === 'car') { const [, c, ...row] = m, o = this.rides.pose(c); if (!o) return; const [x, z] = this.world(o.v, 0, this.foot(this.rides.cars.get(c)?.r || 1) - 3.4); this.release(row, x, z, o.v.yaw + Math.PI); } }

  /* ---------- every frame ---------- */
  update(dt) {
    const { G, rides } = this; for (const [c, e] of this.all) if (!rides.cars.get(c)?.l || !rides.pose(c)) { this.drop(e); this.all.delete(c); } for (const [c, s] of this.stands) if (!rides.cars.get(c)?.p) { s.view.root.removeFromParent(); this.stands.delete(c); }
    for (const [c, rec] of rides.cars) {
      if (!rec.l) continue; const o = rides.pose(c); if (!o) continue; if (o.stand) this.idle(c, o, dt);
      let e = this.all.get(c); if (!e) { e = { l: rec.l, cars: [], k: rec.r ? 1 : 0, mode: rec.r || 1, ramp: this.tracks() }; e.seen = rec.l.map((q) => !!q); this.all.set(c, e); } e.o = o; e.own = c === G.cid && !G.away; e.l = rec.l; e.r = rec.r;
      /* the ramp swings down, or up again */
      const want = rec.r && rec.r === e.mode ? 1 : 0; if (e.k !== want) { if (e.k === 0 || e.k === 1) this.sound.blow(.12, 1.2, 'bandpass', 220, 300, 3); e.k = max(0, min(1, e.k + sign(want - e.k) * dt / HAUL.swing)); if (e.k === 1 || !e.k) this.sound.thud(.35); } if (!e.k && rec.r) e.mode = rec.r;
      const v = o.v, still = hypot(v.vx, v.vz) < .5; Q.set(...v.q); const h = HAUL.deck[e.mode], len = HAUL.ramp[e.mode], up = 1.45, down = -Math.asin(min(.9, h / len)), u = e.k * e.k * (3 - 2 * e.k), short = 1.9; e.ramp.position.copy(P.set(0, h - v.s.cg, HAUL.back).applyQuaternion(Q)).add(L.set(v.x, v.y, v.z)); e.ramp.quaternion.copy(Q).multiply(new THREE.Quaternion().setFromAxisAngle(L.set(1, 0, 0), up + (down - up) * u)); e.ramp.children[0].scale.z = e.ramp.children[1].scale.z = short + (hypot(len, h) - short) * u;
      e.on = e.k === 1 && !!rec.r && still; if (e.on && !e.decks) this.lay(e); else if (!e.on && e.decks) this.lift(e);
      /* the cars on it */
      for (let k = 0; k < 6; k++) { const q = rec.l[k]; let s = e.cars[k]; if (!q) { if (s) { s.view.root.removeFromParent(); e.cars[k] = null; } e.seen[k] = false; continue; }
        if (!s || s.key !== q.join()) { s?.view.root.removeFromParent(); s = e.cars[k] = { key: q.join(), view: new CarView(this.scene, true), z: e.seen[k] ? HAUL.slots[k % 3] : e.from?.k === k ? e.from.z : this.foot(rec.r || 1) - 3 }; e.from = null; e.seen[k] = true; s.view.set(TYPES[q[0]], q[1]).then?.(() => s.view.tune(q[2] >> 6 & 7, q[2] >> 9 & 15, 0, q[2] >> 14 & 65535)); }
        const to = HAUL.slots[k % 3], S = SPECS[TYPES[q[0]]], mode = k > 2 ? 2 : 1; if (s.z !== to) { s.z = min(to, s.z + dt * 3); } const at = (z) => this.height(mode, z) ?? 0, y = at(s.z), slope = s.z < HAUL.back + 1 ? Math.atan2(at(s.z + 1) - at(s.z - 1), 2) : 0; P.set(0, y + S.cg - v.s.cg, s.z).applyQuaternion(Q); const q2 = Q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(L.set(1, 0, 0), -slope)); s.view.update({ x: v.x + P.x, y: v.y + P.y, z: v.z + P.z, q: q2.toArray(), steer: 0, wheels: STILL, brake: 0, lever: 0 }, dt); }
    }
    this.guide(G.v);
    if (G.driving && G.v.type === 'carrier' && abs(G.v.fwd) > 2.5 && rides.cars.get(G.cid)?.r && !(this.wait > G.t)) { this.wait = G.t + 1.5; this.net().ask('ramp', G.cid, 0); }
  }
  guide(v) { // side rails keep the wheels on the deck, and the car in front stops you
    if (!this.G.driving) return; for (const e of this.all.values()) { if (!e.on || e.own) continue; const c = e.o.v, [lx, lz] = this.local(c, v.x, v.z), up = v.y - v.s.cg - (c.y - c.s.cg); if (abs(lx) > 1.4 || lz < this.foot(e.r) + 1 || lz > HAUL.front || up < .12) continue; const top = up > 2, side = max(.06, 1.32 - v.s.hx), l = hypot(c.R[6], c.R[8]) || 1, fx = c.R[6] / l, fz = c.R[8] / l; const push = (dx, dz, d) => { const vn = v.vx * dx + v.vz * dz; if (vn > 0) { v.vx -= dx * vn; v.vz -= dz * vn; } v.x -= dx * d; v.z -= dz * d; };
      if (abs(lx) > side) { const s = sign(lx); push(fz * s, -fx * s, abs(lx) - side); } const a = top ? 3 : 0; let end = HAUL.front - .1; for (let k = a; k < a + 3; k++) if (e.l[k]) end = HAUL.slots[k - a] - SPECS[TYPES[e.l[k][0]]].hz - .1; const over = lz + v.s.hz - end; if (over > 0 && over < 3) push(fx, fz, over); } }
  lay(e) { // from now on wheels and feet find the ramp and the deck under them
    const v = e.o.v, base = v.y - v.s.cg, mode = e.r, pts = [[-1.6, this.foot(mode)], [1.6, this.foot(mode)], [-1.6, HAUL.front], [1.6, HAUL.front]].map(([a, b]) => this.world(v, a, b)), xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]);
    e.decks = [mode].map((m) => { const r = { x0: min(...xs), x1: max(...xs), z0: min(...zs), z1: max(...zs), off: false, h: (x, z) => { if (r.off) return -1e9; const [lx, lz] = this.local(v, x, z), h = abs(lx) < 1.36 ? this.height(m, lz) : null; return h === null ? -1e9 : base + h; } }; C.ramps.push(r); return r; }); }
  lift(e) { for (const r of e.decks || []) { const i = C.ramps.indexOf(r); if (i >= 0) C.ramps.splice(i, 1); } e.decks = null; }
  drop(e) { this.lift(e); e.ramp.removeFromParent(); for (const s of e.cars) s?.view.root.removeFromParent(); }
  tracks() { const g = new THREE.Group(); for (const s of [1, -1]) { const t = new THREE.Group(); t.add(new THREE.Mesh(box(.62, .07, 1, s * .78, -.035, -.5), dark), new THREE.Mesh(box(.05, .13, 1, s * 1.1, -.03, -.5), steel), new THREE.Mesh(box(.05, .13, 1, s * .46, -.03, -.5), steel)); for (let k = 0; k < 14; k++) t.add(new THREE.Mesh(box(.56, .03, .012, s * .78, .012, -(k + .5) / 14), steel)); g.add(t); } this.scene.add(g); return g; }
}
