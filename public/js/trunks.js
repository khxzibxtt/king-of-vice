// Open hoods and trunks, what lies in them, what people carry and what lies on the road. The server decides (crew.mjs), this shows it and asks.
import * as THREE from 'three';
import * as C from './city.js';
import { TRUNKS, HOODS, SEATS, CARGO, CASH, TUNE, POUR, CAN, EMPTY, isOpen, lidEnd } from './config.js';
import { Doors } from './doors.js';
import { item } from './engine.js';
import { usd } from './jobs.js';
import { outOf } from './metro.js';
const { min, max, abs, hypot, sin, random } = Math, g = {}, L = new THREE.Vector3(), P = new THREE.Vector3(), $ = (id) => document.getElementById(id);
const nameOf = (q) => (q[2] ? usd(q[2]) + ' BAG' : CARGO[q[1]]?.name.toUpperCase() || 'BAG'), pct = (n) => Math.round(max(0, min(1, n)) * 100);

/* places in a luggage space, the deepest first: a row along the car, the next row beside it, then a second layer */
function places(kinds, [hx, y0, , za, zb], front) { const out = []; let x = -hx, z = za, y = y0, wide = 0, high = 0; for (const k of kinds) { const [a, b, c] = CARGO[k]?.half || CARGO[3].half; if (z + c * 2 > zb + .02) { z = za; x += wide; wide = 0; } if (x + a * 2 > hx + .1) { x = -hx; z = za; y += high; wide = high = 0; } out.push([min(hx - a, x + a), y + b, front ? z + c : za + zb - z - c]); z += c * 2 + .02; wide = max(wide, a * 2 + .02); high = max(high, b * 2); } return out; }

export class Trunks {
  constructor(on) { Object.assign(this, on); this.lids = new Map(); this.load = new Map(); this.hands = new Map(); this.drops = new Map(); this.held = new Map(); this.check = this.told = this.fell = this.late = 0; this.of = this.pour = null; this.left = new Map(); this.flow = new THREE.Mesh(new THREE.CylinderGeometry(.011, .016, 1, 7).translate(0, .5, 0).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#d99a2b', transparent: true, opacity: .8 })); this.flow.visible = false; this.scene.add(this.flow); for (const c of C.CANS) for (let k = 0; k < 3; k++) { const m = this.mesh(CAN, this.scene); m.position.set(c.x + (k - 1) * .3, c.y + .22, c.z); m.rotation.y = .1 * (k - 1); } } // on: {G, rides, scene, plain, net(), say, sound, fight(), person, shut(open)}
  get mine() { return this.hands.get(this.net().id); }
  mesh(kind, to) { const m = new THREE.Mesh(item(kind), this.plain); to.add(m); return m; }

  /* ---------- what the server says ---------- */
  heard(m) {
    if (m.t === 'w') { for (const d of this.drops.values()) d.mesh.removeFromParent(); this.drops.clear(); this.hands.clear(); for (const r of m.drops || []) this.lay(r, true); for (const [id, ...q] of m.hands || []) this.hands.set(id, q); }
    else if (m[0] === 'k') { const [, id, n, kind, cash] = m; if (n) this.hands.set(id, [n, kind, cash || 0]); else this.hands.delete(id); if (id === this.net().id) { this.sound.thud(.25); const f = this.fight(); if (n && f.gun > 1) f.pick(1); } }
    else if (m[0] === 'd') this.lay(m.slice(1)); else if (m[0] === 'g') { this.drops.get(m[1])?.mesh.removeFromParent(); this.drops.delete(m[1]); }
    else if (m[0] === 'paid') this.paid(m[1], m[2], m[3]);
  }
  lay([id, kind, x, y, z, vx, vy, vz, cash = 0], still) { this.drops.get(id)?.mesh.removeFromParent(); const mesh = this.mesh(kind, this.scene); mesh.rotation.y = id * 1.7; this.drops.set(id, { id, kind, cash, x, y, z, vx, vy, vz, rest: 0, mesh, h: CARGO[kind]?.half[1] || .15 }); if (still) this.fall(this.drops.get(id), 2); }
  fall(d, dt) { // the same sums on every device, so it lands in the same place
    for (let t = 0; t < dt && d.rest < .4; t += 1 / 60) { d.vy -= 12 / 60; d.x += d.vx / 60; d.y += d.vy / 60; d.z += d.vz / 60; const y = C.ground(d.x, d.z, d.y + .6, g).y + d.h; if (d.y <= y) { d.y = y; if (d.vy < -2.5) { this.sound.thud(min(.4, -d.vy / 14) * this.fight().far(d.x, d.z)); d.vy *= -.3; } else d.vy = 0; d.vx *= .9; d.vz *= .9; if (hypot(d.vx, d.vz) < .3 && !d.vy) d.rest += 1 / 60; } d.mesh.rotation.x = d.rest ? 0 : d.mesh.rotation.x + hypot(d.vx, d.vz) * .02; }
    d.mesh.position.set(d.x, d.y, d.z); if (d.rest) d.mesh.rotation.x = 0; }

  /* ---------- buttons ---------- */
  end(n, hood) { const z = lidEnd(n.o.v.type, hood), i = n.o.v.s.heli ? 1.2 : 0; return z === null ? 9 : hypot(max(0, abs(n.lx) - .8 - i), n.lz - z); } // how far you are from that end of the vehicle
  offers() { // things to do with your hands, most useful first
    const { G, rides } = this, w = G.w, out = [], h = this.mine, ask = (...a) => () => this.net().ask(...a), n = rides.near(), rec = n && rides.cars.get(n.c); let near = null, far = 2.3; if (G.seated) { const r = G.ride, q = r && rides.cars.get(r.c), type = q && rides.pose(r.c)?.v.type; if (q && /bed|gate/.test(SEATS[type]?.[r.k]?.role)) out.push({ t: (q.o & 1 ? 'CLOSE' : 'OPEN') + ' TAILGATE', act: ask('trunk', r.c, q.o & 1 ? 0 : 1) }); return out; }
    if (this.pour) return [{ t: 'STOP', act: () => { this.pour = null; } }]; if (h?.[1] === CAN && n && n.hp > 0 && this.cap(n.o.v, w) < POUR.near) out.push({ t: 'FILL UP', act: () => this.begin(n, h) }); if (!h || h[1] === EMPTY) for (const c of C.CANS) if (hypot(c.x - w.x, c.z - w.z) < 2.1 && abs(c.y - w.y) < 2) out.push({ t: (h ? 'FILL CAN ' : 'PETROL CAN ') + (c.home ? '' : usd(POUR.price)), act: () => { if (!c.home && !this.pay(POUR.price)) return this.say('You need ' + usd(POUR.price), 1800); ask('can')(); } });
    if (rec && n.hp > 0) { const type = n.o.v.type, T = TRUNKS[type], a = T ? this.end(n, false) : 9, b = HOODS[type] ? this.end(n, true) : 9;
      if (a < 1.9 && a <= b) { if (isOpen(type, rec.o)) { if (h) out.push(rec.b.length < T.max ? { t: 'PUT IN', act: ask('put', n.c) } : { t: 'FULL', act: () => this.say('There is no room left in there', 1800) }); else if (rec.b.length) { const q = rec.b.find((q) => q[2]) || rec.b[rec.b.length - 1]; out.push({ t: 'TAKE ' + nameOf(q), act: ask('take', q[0]) }); } } if (!h && T.kind === 'bed') { const S = SEATS[type], k = n.free.find((k) => S[k].role === (rec.o & 1 ? 'gate' : 'bed')) || n.free.find((k) => S[k].role === 'bed'); if (k) out.push({ t: S[k].role === 'gate' ? 'SIT ON TAILGATE' : 'RIDE IN BED', act: () => rides.sit({ k, n }) }); } if (T.cut.length) out.push({ t: (rec.o & 1 ? 'CLOSE ' : 'OPEN ') + ({ barn: 'DOORS', bed: 'TAILGATE' }[T.kind] || 'TRUNK'), act: ask('trunk', n.c, rec.o & 1 ? 0 : 1) }); }
      else if (b < 1.9) out.push({ t: rec.o & 2 ? 'CLOSE HOOD' : 'OPEN HOOD', act: ask('hood', n.c, rec.o & 2 ? 0 : 1) }, { t: 'INSPECT', act: () => this.inspect(n.c) });
      else if (!HOODS[type] && !h) out.push({ t: 'INSPECT', act: () => this.inspect(n.c), last: true }); }
    if (!h) for (const d of this.drops.values()) { const p = d.mesh.position, e = hypot(p.x - w.x, p.z - w.z) + abs(p.y - w.y) * .4; if (e < far) { far = e; near = d; } } if (near) out.unshift({ t: 'PICK UP ' + nameOf([0, near.kind, near.cash]), act: ask('take', near.id) });
    if (h) out.push({ t: 'DROP', act: ask('drop') }); return out; }

  /* ---------- pouring petrol ---------- */
  capAt(v, side, out = P) { const R = v.R, x = side * (v.s.hx + .06), y = v.s.top * .56 - v.s.cg, z = -v.s.hz * .6; return out.set(v.x + R[0] * x + R[3] * y + R[6] * z, v.y + R[1] * x + R[4] * y + R[7] * z, v.z + R[2] * x + R[5] * y + R[8] * z); } // the fuel cap, on the side you stand
  side(v, w) { return (w.x - v.x) * v.R[0] + (w.z - v.z) * v.R[2] < 0 ? -1 : 1; }
  cap(v, w) { const p = this.capAt(v, this.side(v, w)); return hypot(p.x - w.x, p.z - w.z); }
  begin(n, h) { const own = !n.o.f; if (own && this.G.fuel > .985) return this.say('The tank is full', 1600); this.pour = { c: n.c, id: h[0], own, fuel: own ? this.G.fuel : null, sent: 0, tick: 0 }; if (!own) this.net().event('iq', n.c); }
  gas(c, n) { if (c === this.G.cid && !this.G.away && n > 0 && n < .2) this.G.fuel = min(1, this.G.fuel + n); } // a friend pours into your tank
  pouring(dt) {
    const q = this.pour, box = $('pour'), { G } = this; box.hidden = !q; if (!q) return; const o = this.rides.pose(q.c), w = G.w, h = this.mine; if (!o || !h || h[0] !== q.id || G.seated || this.cap(o.v, w) > POUR.near + .3 || hypot(o.v.vx, o.v.vz) > 1.2 || w.fall > 0) { this.pour = null; return; }
    const p = this.capAt(o.v, this.side(o.v, w)), can = this.left.get(q.id) ?? 1, n = min(can, dt / POUR.time), add = n * POUR.tank; w.yaw = Math.atan2(p.x - w.x, p.z - w.z); this.left.set(q.id, can - n); if (q.own) q.fuel = G.fuel = min(1, G.fuel + add); else { q.sent += add; if (q.fuel !== null) q.fuel = min(1, q.fuel + add); }
    if ((q.tick -= dt) < 0) { q.tick = .3; this.sound.blow(.07, .34, 'lowpass', 520 + random() * 200, 240); this.sound.tone(.02, .12, 'sine', 380 + random() * 160, 300); if (q.sent) { this.net().event('gas', q.c, q.sent); q.sent = 0; } } box.querySelector('b').textContent = q.fuel === null ? 'Tank' : 'Tank ' + pct(q.fuel) + '%'; box.querySelector('i').style.transform = `scaleX(${q.fuel ?? 0})`; box.querySelector('em').textContent = 'Can ' + pct(can - n) + '%';
    if (can - n <= 0) { this.left.delete(q.id); if (q.sent) this.net().event('gas', q.c, q.sent); this.net().ask('poured'); this.pour = null; this.say('The can is empty. Fill it again at a petrol station or in your garage', 3200); } else if (q.fuel >= 1) { this.pour = null; if (q.sent) this.net().event('gas', q.c, q.sent); this.sound.win(); this.say('Tank full', 1800); }
  }
  tilt(h, person, on) { // the can tips over and the petrol runs out of its spout. h: the thing in somebody's hands
    const m = h.mesh, k = h.u = max(0, min(1, (h.u || 0) + (on ? .09 : -.09))); m.position.set(0, 1.02 + k * .16, .34 + k * .12); m.rotation.x = k * 1.15; if (!on || k < .9) return false; m.updateWorldMatrix(true, false); L.set(0, .19, .13).applyMatrix4(m.matrixWorld); return true; }

  /* ---------- inspect ---------- */
  report(c) { const o = this.rides.pose(c); if (!o) return null; const v = o.v, own = !o.f, hp = own ? v.hp : o.f.chp, worn = own ? v.worn || [0, 0, 0, 0] : [0, 0, 0, 0]; return { c, type: v.type, name: v.s.name, hp, body: 1 - min(1, (v.crush || []).reduce((a, b) => a + b, 0) / 1.6), fuel: own ? this.G.fuel : null, tyres: (own ? v.wheels : o.f.wheels || []).map((q, k) => (q?.gone ? 0 : 1 - min(.95, worn[k] || 0))) }; }
  inspect(c) { const r = this.report(c); if (!r) return; this.of = r; if (this.rides.pose(c).f) this.net().event('iq', c); this.sound.click(); this.draw(); }
  heardOf(from, type, a) { if (type === 'iq') { if (a[0] === this.G.cid && !this.G.away) { const r = this.report(a[0]); if (r) this.net().event('ia', r.c, r.hp, r.body, r.fuel, ...r.tyres); } } else if (this.of?.c === a[0] && a.length > 3) { const [, hp, body, fuel, ...tyres] = a; Object.assign(this.of, { hp, body, fuel, tyres }); this.draw(); } if (type === 'ia' && this.pour?.c === a[0]) this.pour.fuel = a[3]; }
  draw() { // the panel. Built from numbers and our own words only
    const r = this.of, box = $('inspect'); box.hidden = !r; if (!r) return; const wheels = r.tyres.length === 2 ? ['Front tyre', 'Rear tyre'] : ['Front left', 'Front right', 'Rear left', 'Rear right'], word = (n, kind) => (n <= .02 ? { t: 'Gone', f: 'Empty', e: 'Destroyed', b: 'Wrecked' }[kind] : n < .3 ? 'Bad' : n < .7 ? 'Worn' : 'Good'), bar = (label, n, kind) => (n === null ? '' : `<li class="${n < .3 ? 'bad' : n < .7 ? 'mid' : ''}"><span>${label}</span><em>${pct(n) === 0 || kind === 't' ? word(n, kind) : pct(n) + '%'}</em><i><b style="width:${pct(n)}%"></b></i></li>`);
    box.innerHTML = `<header><h2>${r.name}</h2><button type="button" aria-label="Close">✕</button></header><p>${HOODS[r.type]?.name || 'Sealed engine'}</p><ul>${bar('Engine', r.hp / 100, 'e')}${bar('Body', r.body, 'b')}${bar('Fuel', r.fuel, 'f')}</ul><h3>Tyres</h3><ul class="two">${r.tyres.map((n, k) => bar(wheels[k] || 'Tyre', n, 't')).join('')}</ul><p>${r.hp < 60 || r.body < .6 || r.tyres.some((n) => n < .3) ? 'A repair shop makes it new again.' : 'Everything runs well.'}</p>`; box.querySelector('button').onclick = () => { this.of = null; this.draw(); }; }

  /* ---------- robbery money ---------- */
  cash() { const { G } = this, h = this.mine, at = (c) => (this.rides.cars.get(c)?.b || []).reduce((s, q) => s + (q[2] || 0), 0); return (h?.[2] || 0) + (G.away ? 0 : at(G.cid)) + (G.ride && G.ride.c !== G.cid ? at(G.ride.c) : 0); } // in your hands and in the car you use
  bag(n) { for (let left = Math.round(n); left > 0; left -= CASH.most) this.net().ask('bag', min(CASH.most, left)); const w = this.G.w, big = [...this.rides.cars.keys()].some((c) => { const o = this.rides.pose(c); return o && TRUNKS[o.v.type]?.max === Infinity && hypot(o.v.x - w.x, o.v.z - w.z) < CASH.near; }); this.say(big ? 'Your pockets are full. The rest went into the Land Cruiser' : 'Your pockets are full. The rest is in bags: carry them to a car', 4200); }

  /* ---------- every frame, after everybody has moved ---------- */
  hold(who, q, person, act) { // the thing in somebody's arms
    let h = this.held.get(who); if (h && (!q || h.n !== q[0] || h.mesh.parent !== person.root)) { h.mesh.removeFromParent(); this.held.delete(who); h = null; } if (!q || !person?.root) return; if (!h) { this.held.set(who, h = { n: q[0], mesh: this.mesh(q[1], person.root) }); h.mesh.position.set(0, 1.02, .34); }
    const B = person.bones; if (!B?.LeftHand || !person.root.visible) return; const w = CARGO[q[1]]?.half[0] || .3; person.root.updateMatrixWorld(true); if (q[1] === CAN && this.tilt(h, person, act === 21)) { const y = person.root.position.y + .82; this.flow.visible = true; this.flow.position.copy(L); P.set(L.x + sin(person.root.rotation.y) * .08, y, L.z + Math.cos(person.root.rotation.y) * .08); this.flow.lookAt(P); this.flow.scale.set(.85 + random() * .3, .85 + random() * .3, max(.05, L.distanceTo(P))); } const up = (h.u || 0) * .16, ahead = (h.u || 0) * .12; for (const [n, s] of [['Left', 1], ['Right', -1]]) person.reach(B[n + 'Arm'], B[n + 'ForeArm'], B[n + 'Hand'], person.root.localToWorld(L.set(s * w * .85, .92 + up, .3 + ahead)), person.root.localToWorld(P.set(s * .7, .7, -.3))); }
  car(rec, dt) {
    const o = this.rides.pose(rec.c); if (!o?.view.wheels) return; const { v, view } = o, type = v.type, far = o.f ? o.f.dist : 0, u = this.lids.get(rec.c) || this.lids.set(rec.c, { t: 0, h: 0, x: 1 }).get(rec.c); if (rec.k !== undefined && view.type !== type) return;
    const to = (a, b) => (far > 160 ? b : a + max(-dt * 1.9, min(dt * 1.9, b - a))), t0 = u.t, h0 = u.h; u.t = to(u.t, TRUNKS[type]?.cut.length && rec.o & 1 ? 1 : 0); u.h = to(u.h, HOODS[type] && rec.o & 2 ? 1 : 0); if (far < 40 && ((t0 > 0 && !u.t) || (h0 > 0 && !u.h))) this.sound.thud(.5 * this.fight().far(v.x, v.z)); const keep = this.G.ride?.c === rec.c && SEATS[type]?.[this.G.ride.k]?.role === 'bay', some = u.t > 0 || u.h > 0 || keep;
    if ((some || view.lids) && !view.burnt && far < 160) { const speed = hypot(v.vx, v.vz), k = max(0, min(1, (speed - TUNE.rattle) / (TUNE.slam - TUNE.rattle))), wide = speed > TUNE.slam ? 1.14 : 1; u.x += (wide - u.x) * min(1, dt * 6); if (some && !view.lids) view.lids = new Doors(view, this.plain); const D = view.lids; if (D) { u.p = (u.p || 0) + dt * (22 + k * 20); D.lid = u.t; D.hood = u.h; D.keep = keep; D.lidX = u.x + k * .05 * sin(u.p) + k * .03 * sin(u.p * 2.3); D.hoodX = u.x - k * .05 * sin(u.p * 1.1) + k * .03 * sin(u.p * 1.9); D.apply(); if (some && k > .1 && far < 40 && random() < dt * 5 * k) this.sound.clang(.12 * k, .6); } }
    /* what is inside */
    const T = TRUNKS[type], see = !!T && rec.b.length > 0 && far < 90 && !view.burnt && (u.t > .02 || isOpen(type, 0)); let c = this.load.get(rec.c); if (!see) { if (c) { c.root.removeFromParent(); this.load.delete(rec.c); } return; } const key = type + rec.b.map((q) => q[0]).join();
    if (!c || c.key !== key || c.root.parent !== view.root) { c?.root.removeFromParent(); const root = new THREE.Group(), seen = rec.b.slice(0, T.show), at = places(seen.map((q) => q[1]), T.put || T.box, T.front); root.position.y = (view.lift || 0) - v.s.cg; seen.forEach((q, i) => { const m = this.mesh(q[1], root); m.position.set(...at[i]); m.userData.y = at[i][1]; }); view.root.add(root); this.load.set(rec.c, c = { key, root, vy: v.vy, up: 0 }); }
    c.up = max(0, c.up * (1 - dt * 7) + min(.14, abs(v.vy - c.vy) * .05)); c.vy = v.vy; c.root.children.forEach((m, i) => { m.position.y = m.userData.y + c.up * abs(sin(performance.now() * .013 + i * 1.9)); }); }
  update(dt) {
    const { G, rides } = this, id = this.net().id, v = G.v; this.flow.visible = false; this.pouring(dt); G.carry = !!this.mine && !G.seated;
    for (const rec of rides.cars.values()) this.car(rec, dt); for (const c of this.lids.keys()) if (!rides.cars.has(c)) { this.lids.delete(c); this.load.get(c)?.root.removeFromParent(); this.load.delete(c); }
    for (const d of this.drops.values()) { if (d.rest < .4) this.fall(d, dt); const o = outOf(d.x, d.y, d.z, 0, this.net().now() / 1000); /* it lies on a train */ if (o) d.mesh.position.set(o.x, o.y, o.z); d.mesh.visible = this.fight().far(d.mesh.position.x, d.mesh.position.z) > .02; }
    this.hold(id, G.carry ? this.mine : null, this.person, this.pour ? 21 : 0); for (const f of G.friends.values()) this.hold(f.id, !f.driving && !f.riding && this.hands.get(f.id), f.person, f.s?.[21]); for (const k of this.held.keys()) if (k !== id && !G.friends.has(k)) { this.held.get(k).mesh.removeFromParent(); this.held.delete(k); }
    /* your own vehicle: worn tyres, open lids, things that slide out */
    v.worn ||= [0, 0, 0, 0]; if (G.driving) v.wheels.forEach((q, k) => { if (q.on) v.worn[k] = min(.95, (v.worn[k] || 0) + dt * (v.speed * .000004 + max(0, q.slip - 1.5) * .0006)); }); const rec = rides.cars.get(G.cid), speed = hypot(v.vx, v.vz);
    if (rec && rec.h === id && !G.away) { const o = rec.o, bed = isOpen(v.type, 0), up = v.R[4]; if (G.driving && o && speed > 9 && !this.told && !rec.s.some((q, k) => q && SEATS[v.type][k]?.role === 'gate')) { this.told = 1; this.say(`Your ${o & 2 ? 'hood' : bed ? 'tailgate' : 'trunk'} is open! Stop and close it`, 3200); } if (!o || speed < 2) this.told = 0; if (rec.b.length && isOpen(v.type, o) && (this.fell -= dt) < 0) { const loose = bed && !(o & 1) ? up < .45 : up < .45 || speed > TUNE.rattle; this.fell = loose ? .5 + random() * 1.6 : .3; if (loose && random() < .75) this.net().ask('fall', G.cid, rec.b[rec.b.length - 1][0]); } }
    /* the safe house */
    const D = CASH.drop, me = G.seated ? G.car : G.w; if ((this.late -= dt) < 0) { this.late = 1.4; if (hypot(me.x - D.x, me.z - D.z) < D.r + 2 && this.cash() && !this.police.stars) this.net().ask('deliver'); }
    if (this.of && (this.check -= dt) < 0) { this.check = .5; const o = rides.pose(this.of.c); if (G.seated || G.menu || !o || hypot(o.v.x - G.w.x, o.v.z - G.w.z) > 7) { this.of = null; this.draw(); } } }
}
