// Sitting in anybody's vehicle. The server says who sits where (crew.mjs); this puts you and everyone else into those seats.
import * as THREE from 'three';
import { TYPES, SEATS, SIZE, TUNE, needsOpen } from './config.js';
import { SPECS } from './physics.js';
import { SEA } from './city.js';
const { hypot, abs, sign, atan2, max, min } = Math, P = new THREE.Vector3(), Q = new THREE.Quaternion(), D = new THREE.Vector3();
const NO = { taken: 'That seat was just taken', far: 'Go closer to the car', fast: 'It is moving too fast', burnt: 'That car is burnt out', gone: 'That car is gone', busy: 'Get out first', shut: 'Open it first', full: 'No room for that', cops: 'Lose the police first', empty: 'There is nothing to hand over', sitter: 'Somebody is sitting on the tailgate', slot: 'No free place there', ramp: 'Put the ramp down first', big: 'That does not fit on the carrier', people: 'Somebody is still in the car', heavy: 'The magnet cannot lift that', safe: 'Not here. This is a safe place', plane: "You can't teleport to a plane during a mission." };

export class Rides {
  constructor(on) { Object.assign(this, on); this.cars = new Map(); this.seats = new Map(); this.asked = this.lost = this.sentAt = 0; this.sent = -1; this.n = 0; } // on: {G, cam, say, net(), seated(), adopt(pose), away(), out(), travel(id), back(x, y, z)}
  get id() { return this.net().id; }

  /* ---------- what the server says ---------- */
  heard(m) {
    if (m.t === 'w') { this.told = 0; this.cars.clear(); for (const c of m.cars || []) this.cars.set(c.c, c); for (const [id, b] of m.looks || []) this.look(id, b); if (!this.cars.has(this.G.cid)) this.G.cid = 0; this.sort(); const r = this.G.ride; if (r) setTimeout(() => this.G.ride === r && this.ask(r.c, r.k), 500); /* back after a lost connection: the server kept the seat */ }
    else if (m.t === 'v') { if (m.gone) this.cars.delete(m.c); else this.cars.set(m.c, m); this.sort(); this.settle(); }
    else if (m.t === 'yours') { const me = this.seats.get(this.id); this.G.ride = me?.k ? me : null; this.G.driving = me?.k === 0; this.adopt(m.pose, m.c); this.seated(); }
    else if (m[0] === 'h') this.look(m[1], m[2]); else if (m[0] === 'go') this.travel(m[1]);
    else if (m[0] === 'n') { this.asked = 0; if (m[1] === 'go' && m.length > 4) this.back(m[3], m[4], m[5]); if (NO[m[2]]) this.say(NO[m[2]], 2200); const me = this.seats.get(this.id); if (m[1] === 'sit' && me && !me.k && me.c === this.G.cid) { this.G.ride = null; this.G.driving = true; this.seated(); } this.settle(); }
  }
  look(id, b) { const f = this.G.friends.get(id); if (f) f.head = [((b >> 8) / 255 * 2 - 1) * TUNE.headYaw, ((b & 255) / 255 * 2 - 1) * TUNE.headPitch]; }
  sort() { this.seats.clear(); for (const c of this.cars.values()) c.s.forEach((id, k) => { if (id) this.seats.set(id, { c: c.c, k }); }); }
  settle() { // makes this game agree with the server
    const { G } = this, me = this.seats.get(this.id), mine = this.cars.get(G.cid); if (mine && mine.h !== this.id) this.away(); // somebody else drives it now
    if (me && (me.k || me.c !== G.cid)) { if (!G.ride || G.ride.c !== me.c || G.ride.k !== me.k) { if (me.k || this.cars.get(me.c).h !== this.id) { G.driving = false; G.ride = me; this.lost = 0; this.seated(); } } this.asked = 0; }
    else if (G.ride && !me && performance.now() - this.asked > 1500) this.leave(true);
  }

  /* ---------- where things are ---------- */
  pose(c) { // the car with this number: how it moves and what it looks like
    const { G } = this; if (c && c === G.cid && !G.away) return { v: G.v, view: G.view }; const f = G.friends.get(this.cars.get(c)?.h); return f?.s && f.s[28] === c ? { v: f.body, view: f.car, f } : this.stand?.(c) || null; }
  eye(o, k, to = P) { const s = o.v.s, e = (k ? null : o.view.cabin?.eye) || SEATS[o.v.type][k]?.at || [0, s.top * .8, 0]; if (o.view.lean) o.view.pose(o.v, D, Q); else Q.set(...o.v.q); return to.set(e[0], e[1] - s.cg + (o.view.lift || 0), e[2]).applyQuaternion(Q).add(D.set(o.v.x, o.v.y, o.v.z)); }
  near() { // the vehicle you stand next to, with the seats that are free
    const { G } = this, w = G.w; let best = null; const test = (c, o, own) => { const v = o.v, [hx, hz] = SIZE[v.type], dx = w.x - v.x, dz = w.z - v.z, lx = dx * v.R[0] + dz * v.R[2], lz = dx * v.R[6] + dz * v.R[8], far = hypot(max(0, abs(lx) - hx), max(0, abs(lz) - hz)); if (far > TUNE.near || w.y > v.y - v.s.cg + v.s.top + 1 || w.y + 2.6 < v.y - v.s.cg || (best && best.far <= far)) return; const s = this.cars.get(c)?.s, free = SEATS[v.type].map((_, k) => k).filter((k) => !s?.[k]); best = { c, o, own, far, lx, lz, free, hp: o.f ? o.f.chp : v.hp }; };
    if (!G.away) test(G.cid, { v: G.v, view: G.view }, true); for (const f of G.friends.values()) if (f.s && f.s[28]) test(f.s[28], { v: f.body, view: f.car, f }, false); for (const [c, r] of this.cars) if (r.p) { const o = this.stand?.(c); if (o) test(c, o, false); } return best; }
  shows(o, k) { return !o.view.solo || /bay|roof/.test(SEATS[o.v.type]?.[k]?.role) || o.v.type === 'airliner'; } // behind dark windows nobody is drawn, on the benches in the back they are
  offers() { // what the buttons say: the first one is F, the second one V
    const n = this.near(); if (!n || n.hp <= 0) return []; const online = this.cars.has(n.c), drive = n.free.includes(0) && this.may(n.o.v.type) && { t: 'DRIVE', k: 0, n }, shut = !(this.cars.get(n.c)?.o & 1), S = SEATS[n.o.v.type], rest = online ? n.free.filter((k) => k && !(shut && needsOpen(S[k].role))) : [], at = (k) => { const a = SEATS[n.o.v.type][k].at; return hypot(a[0] * 2 - n.lx, a[2] - n.lz) + (S[k].role === 'roof' ? 9 : 0); /* the roof comes last */ }, k = rest.sort((a, b) => at(a) - at(b))[0], ride = k && { t: SPECS[n.o.v.type].bike ? 'BACK SEAT' : { bed: 'RIDE IN BED', bay: 'RIDE IN BACK', gate: 'SIT ON TAILGATE', roof: 'SIT ON ROOF' }[S[k].role] || 'PASSENGER', k, n };
    return (n.own || !ride || (drive && n.lx > 0 && at(0) < at(k)) ? [drive, ride] : [ride, drive]).filter(Boolean); }
  sit(o) { // into this seat of this very car. Never makes a new one
    const { G } = this; if (hypot(o.n.o.v.vx, o.n.o.v.vz) > TUNE.boardSpeed) return this.say(NO.fast, 1600); if (o.n.own) { if (!o.k) { G.driving = true; G.ride = null; } else { G.ride = { c: o.n.c, k: o.k }; this.ask(o.n.c, o.k); } return this.seated(); } this.ask(o.n.c, o.k); }
  ask(c, k) { this.asked = performance.now(); this.net().ask('sit', c, k); }
  swap() { // the next free seat in the same car
    const { G } = this, c = G.ride?.c || (G.driving && G.cid), rec = this.cars.get(c), o = rec && this.pose(c); if (!o) return this.say('No other seat here', 1500); const now = G.ride?.k || 0, n = rec.s.length; for (let i = 1; i < n; i++) { const k = (now + i) % n; if (rec.s[k] || (!k && !this.may(o.v.type)) || (needsOpen(SEATS[o.v.type][k].role) && !(rec.o & 1))) continue; if (!k && c === G.cid) { G.ride = null; G.driving = true; this.asked = 0; return this.seated(); } if (c === G.cid) { G.driving = false; G.ride = { c, k }; this.seated(); } this.ask(c, k); return this.say(k ? 'Seat ' + (k + 1) + ' of ' + n : 'You take the wheel', 1300); } this.say('Every other seat is taken', 1500); }
  leave(quiet) { // out of a passenger seat, onto the ground beside the car
    const { G } = this, r = G.ride; if (!r) return; const o = this.pose(r.c); G.ride = null; this.asked = 0; if (!quiet) this.net().ask('out'); this.full(null); if (o) this.out(o, SEATS[o.v.type][r.k] || SEATS[o.v.type][0]); this.seated(); }
  full(f) { // the friend whose car you sit in gets the detailed model, with a real inside
    if (f === this.host) return; const was = this.host; this.host = f; if (was?.car) { was.car.lite = true; if (was.type) was.car.set(was.type, was.color, true); } if (f) { f.car.lite = false; f.car.set(f.type, f.color, true); } }

  /* ---------- every frame, after all the cars have moved ---------- */
  update(dt) {
    const job = this.job() ? 1 : 0; if (job !== this.told && this.id) { this.told = job; this.net().ask('job', job); } // the server refuses some things during a mission
    const { G } = this, w = G.w, r = G.ride; if (!G.cid && this.id && !G.away) G.cid = this.id * 1000 + ++this.n; let o = r && this.pose(r.c); G.rideCar = G.rideView = null; G.eyeAt = null;
    if (r) { if (!o) { if ((this.lost += dt) > 4) this.leave(); } else { this.lost = 0; if (o.f) { this.full(o.f); G.rideCar = o.v; G.rideView = o.view; const s = o.v.s, k = abs(o.f.fwd) * 3.6; let n = 0; while (n < 5 && k > s.gears[n]) n++; o.v.gear = o.f.fwd < -1 ? -1 : n + 1; o.v.rpm = 900 + 6700 * min(1, k / s.gears[n]); o.v.lever = o.f.power || 0; o.v.hp = o.f.chp; o.v.boost = !!(o.f.flags & 2); o.v.steer = o.f.steer; } else this.full(null); }
      if (o) { const e = this.eye(o, r.k); w.x = e.x; w.y = o.v.y - o.v.s.cg + .1; w.z = e.z; w.vx = o.v.vx; w.vy = 0; w.vz = o.v.vz; w.yaw = o.v.yaw; w.fall = 0; w.swim = false; w.ground = true; if (o.v.y < SEA - 2.4 && !o.v.s.sub) { this.leave(); this.say('Swim up!', 2000); } else if (o.f && o.f.chp <= 0) { this.leave(); w.vy = 6; this.fight().take(200); } } }
    if (G.driving) o = { v: G.v, view: G.view }; if (o && (G.driving || G.ride)) { const k = G.ride?.k || 0; G.eyeAt = this.eye(o, k, this.at ||= new THREE.Vector3()); const S = SEATS[o.v.type][k]; G.seatEye = k ? S?.at : null; G.seatYaw = S?.yaw || 0; G.shut = S?.role === 'bay' && !(this.cars.get(G.ride?.c)?.o & 1); this.nod(o.v); }
    for (const f of G.friends.values()) { if (!f.riding) continue; const c = this.pose(f.riding.c); f.person.root.visible = !!c?.view.cabin && this.shows(c, f.riding.k) && f.dist < 90 && f.person.kind !== -1 && (f.person.turn(f.head, dt), f.person.sit(c.v, c.view, dt, f.riding.k)); }
  }
  nod(v) { // which way you look, seen from the car: two bytes, only when it changed
    const d = this.cam.getWorldDirection(D), R = v.R; if (this.G.selfie) d.negate(); /* look into the camera */ const y0 = atan2(d.x * R[0] + d.y * R[1] + d.z * R[2], d.x * R[6] + d.y * R[7] + d.z * R[8]) - (this.G.seatYaw || 0), y = atan2(Math.sin(y0), Math.cos(y0)), p = Math.asin(max(-1, min(1, d.x * R[3] + d.y * R[4] + d.z * R[5]))), lim = (a, m) => max(-m, min(m, a)); this.head = [lim(y, TUNE.headYaw), lim(p + .12, TUNE.headPitch)]; const b = Math.round((this.head[0] / TUNE.headYaw + 1) * 127.5) << 8 | Math.round((this.head[1] / TUNE.headPitch + 1) * 127.5), now = performance.now(); if (now - this.sentAt < 1000 / TUNE.headHz || (abs((b >> 8) - (this.sent >> 8)) < 3 && abs((b & 255) - (this.sent & 255)) < 4)) return; this.sentAt = now; this.sent = b; this.net().say(['h', b]); }
}
