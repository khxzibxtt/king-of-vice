// Who sits in which seat, what is in every trunk and what lies on the road. The server decides; the players only ask.
import * as C from './public/js/city.js';
import { MAGNET, LEVEL, HAUL, needsOpen, CAN, EMPTY, TYPES, SEATS, TRUNKS, CARGO, TUNE, SIZE, HOODS, CASH, isOpen, lidEnd } from './public/js/config.js';

const { CANS } = C, T = { TYPE: 2, X: 4, Y: 5, Z: 6, Q: 7, V: 11, HP: 27, FOOT: 17, CAR: 28 }; // places in a player's numbers, see pack() in players.js
const endless = (c) => TRUNKS[TYPES[c.type]]?.max === Infinity, int = (v) => (Number.isInteger(v) ? v : -1), r2 = (v) => Math.round(v * 100) / 100;

export class Crew { // one for every room
  constructor(room) { this.room = room; this.cars = new Map(); this.drops = new Map(); this.lost = new Map(); this.next = 1; }
  tell(o, to) { const t = JSON.stringify(o); if (to) to.send(t); else for (const p of this.room.values()) p.send(t); }
  /* a car: c its number, h the player whose device moves it, type, o what is open (1 trunk, 2 hood, 4 bonnet flown away), s who sits in every seat, b cargo as [number, kind, dollars] */
  row(car) { return { t: 'v', c: car.c, h: car.h, k: car.type, o: car.o, s: car.s, b: car.b, ...(car.l && { l: car.l.map((q) => q && q.row), r: car.r }), ...(car.m && { m: car.m }), ...(!car.h && { p: this.pack(car.pose) }) }; } // l: the cars on a carrier, r: its ramp (0 up, 1 lower deck, 2 upper deck), p: where it stands while nobody has it
  pack(s) { return [s[T.TYPE], s[3], ...s.slice(T.X, T.V + 3), s[15], s[16], s[T.HP] ?? 100]; }
  decks(car) { const mag = TYPES[car.type] === 'magnet'; if (mag !== !!car.m) { if (car.m) this.letGo(car); car.m = mag ? [0, 0] : undefined; } /* m: is the magnet on, which car hangs on it */ const haul = TYPES[car.type] === 'carrier'; if (haul === !!car.l) return; car.l = haul ? Array(6).fill(null) : undefined; car.r = haul ? 0 : undefined; }
  show(car, to) { this.tell(this.row(car), to); }
  all() { return { cars: [...this.cars.values()].map((c) => this.row(c)), drops: [...this.drops.values()].map((d) => d.row), hands: [...this.room.values()].filter((p) => p.hold).map((p) => [p.id, ...p.hold]), looks: [...this.room.values()].filter((p) => p.look).map((p) => [p.id, p.look]) }; }
  carOf(p) { for (const c of this.cars.values()) if (c.s.includes(p.id)) return c; return null; }
  hosted(p) { return [...this.cars.values()].filter((c) => c.h === p.id); }

  /* every position a player sends also says which car they bring along */
  state(p, now = Date.now(), old = null) { // old: what they sent before this
    const s = p.state, cid = p.locked === s[T.CAR] ? 0 : s[T.CAR]; /* a car that was just locked on a carrier is not theirs any more */ this.now = now; if (!Number.isInteger(cid)) return; if (this.hosted(p).some((c) => c.c !== cid && now - (c.given || 0) < TUNE.hold)) return; /* they were just given a car and do not know it yet */ const type = TYPES[s[T.TYPE]] ? s[T.TYPE] : 0; let car = this.cars.get(cid);
    for (const c of this.hosted(p)) if (c.c !== cid) { c.pose = old; this.leaveBehind(c, p); } // it stays where it was, not where the new one is
    if (cid <= 0) return;
    if (car && car.h !== p.id) { // someone else moves this car now
      if (p.back?.c === cid && p.back.until > now && !car.s[0]) { p.back = null; return this.give(car, p); } // the driver is back after losing the connection
      if (now - (p.told || 0) > 700) { p.told = now; this.show(car, p); } return;
    }
    if (car) car.given = 0;
    if (!car) { car = { c: cid, h: p.id, type, o: 0, s: SEATS[TYPES[type]].map(() => 0), b: p.trunk || this.load(type), fell: 0, held: 0 }; p.trunk = null; this.decks(car); this.cars.set(cid, car); if (s[1]) this.leaveSeat(p), car.s[0] = p.id; return this.show(car); }
    let news = false; if (car.type !== type) { car.type = type; const n = SEATS[TYPES[type]].length; car.s = Array.from({ length: n }, (_, k) => car.s[k] || 0); car.o = 0; car.b = this.load(type); this.decks(car); news = true; }
    if (s[1] && car.s[0] !== p.id) { if (!car.s[0]) { this.leaveSeat(p); car.s[0] = p.id; news = true; } } else if (!s[1] && car.s[0] === p.id && now - car.held > TUNE.hold) { car.s[0] = 0; news = true; }
    if (p.hold && (s[1] || s[25] <= 0) && !(s[25] > 0 && this.stow(p, p.hold, car))) this.putDown(p); // nobody drives or dies with a bag in the arms
    if ((car.b.length || car.l?.some(Boolean)) && s[T.HP] <= 0) { car.b = []; car.o = 0; if (car.l) car.l.fill(null); news = true; } // it burnt
    if (news) this.show(car);
  }
  load(type) { return (TRUNKS[TYPES[type]]?.load || []).map((k) => [this.next++, k]); }
  leaveSeat(p) { const c = this.carOf(p); if (!c) return null; c.s = c.s.map((id) => (id === p.id ? 0 : id)); this.show(c); return c; }
  /* the car stays with the people in it when its owner goes away with another one */
  leaveBehind(car, p) { const next = car.s.map((id) => (id !== p.id ? this.room.get(id) : null)).find(Boolean); if (next) { car.s = car.s.map((id) => (id === p.id ? 0 : id)); this.give(car, next); } else if (!this.stay(car)) { this.cars.delete(car.c); this.tell({ t: 'v', c: car.c, gone: 1 }); } }
  stay(car) { // a carrier that is left alone stays in the world with everything on it
    if (!car.l || !car.pose || car.pose[T.HP] <= 0 || car.pose[T.Y] < 0 /* in the sea */) return false; car.h = 0; car.s = car.s.map(() => 0); car.left = this.now; this.show(car); const old = [...this.cars.values()].filter((c) => !c.h).sort((a, b) => a.left - b.left); if (old.length > HAUL.most) this.clear(old[0]); return true; }
  clear(car) { this.cars.delete(car.c); this.tell({ t: 'v', c: car.c, gone: 1 }); }
  give(car, p) { // from now on this player's device moves the car. pose: where it is right now
    const s = car.pose || this.room.get(car.h)?.state, pose = s ? this.pack(s) : null; car.pose = null; car.given = this.now; car.h = p.id; /* first, so a chain of handovers always ends */ for (const c of this.hosted(p)) if (c !== car) this.leaveBehind(c, p); this.show(car); if (pose) this.tell({ t: 'yours', c: car.c, pose }, p);
  }
  /* distances, from what everybody sent last */
  where(p) { const c = this.carOf(p), s = p.state; if (c) { const o = this.pose(c); if (o) return o; } return s ? { x: s[T.FOOT], y: s[T.FOOT + 1], z: s[T.FOOT + 2] } : null; }
  pose(car) { const s = car.h ? this.room.get(car.h)?.state : car.pose; if (!s || s[T.CAR] !== car.c) return null; const [x, y, z, w] = s.slice(T.Q, T.Q + 4), fx = 2 * (x * z + y * w), fz = 1 - 2 * (x * x + y * y), l = Math.hypot(fx, fz) || 1; return { x: s[T.X], y: s[T.Y], z: s[T.Z], fx: fx / l, fz: fz / l, v: [s[T.V], s[T.V + 1], s[T.V + 2]], speed: Math.hypot(s[T.V], s[T.V + 1], s[T.V + 2]), hp: s[T.HP] ?? 100 }; }
  gap(car, p) { const o = this.pose(car), w = p.state && { x: p.state[T.FOOT], y: p.state[T.FOOT + 1], z: p.state[T.FOOT + 2] }; if (!o || !w) return 1e9; const [hx, hz] = SIZE[TYPES[car.type]], dx = w.x - o.x, dz = w.z - o.z, a = Math.abs(dx * o.fz - dz * o.fx), b = Math.abs(dx * o.fx + dz * o.fz); return Math.hypot(Math.max(0, a - hx), Math.max(0, b - hz), Math.max(0, Math.abs(w.y - o.y) - 4)); }
  atTrunk(car, p, hood) { const o = this.pose(car), z = lidEnd(TYPES[car.type], hood), s = p.state; if (!o || z === null || !s) return false; return Math.hypot(s[T.FOOT] - o.x - o.fx * z, s[T.FOOT + 2] - o.z - o.fz * z) < TUNE.trunkNear + 1.3 && Math.abs(s[T.FOOT + 1] - o.y) < 4; }

  /* what a player asks for. Answers a word when the answer is no */
  ask(p, op, a, b, now = Date.now()) {
    const s = p.state; this.now = now; if (!s) return 'wait'; const car = this.cars.get(int(a)), sit = this.carOf(p);
    if (op === 'sit') {
      if (!car) return 'gone'; b = int(b); if (b < 0 || b >= car.s.length) return 'seat'; if (car.s[b] === p.id) { if (!b) car.held = now; return; } if (car.s[b]) return 'taken'; if (needsOpen(SEATS[TYPES[car.type]][b].role) && !(car.o & 1)) return 'shut'; const o = this.pose(car); if (!o) return 'gone'; if (o.hp <= 0) return 'burnt';
      if (sit !== car) { const back = p.back?.c === car.c && p.back.until > now; if (!back) { if (sit || s[1]) return 'busy'; if (this.gap(car, p) > TUNE.reach) return 'far'; if (o.speed > TUNE.boardSpeed + 1.5) return 'fast'; } }
      if (p.hold && !this.stow(p, p.hold, car)) this.putDown(p); if (sit) { sit.s = sit.s.map((id) => (id === p.id ? 0 : id)); if (sit !== car) this.show(sit); } p.back = null; car.s[b] = p.id; if (!b) { car.held = now; if (car.h !== p.id) return void this.give(car, p); } return void this.show(car);
    }
    if (op === 'out') return void this.leaveSeat(p);
    if (op === 'trunk' || op === 'hood') { const hood = op === 'hood', bit = hood ? 2 : 1; if (!car || !(hood ? HOODS : TRUNKS)[TYPES[car.type]] || (hood && car.o & 4)) return 'gone'; /* flown-away bonnet: repair only */ const o = this.pose(car); const inBed = !hood && sit === car && /bed|gate/.test(SEATS[TYPES[car.type]][car.s.indexOf(p.id)]?.role); /* people in the bed can reach the tailgate too */ if (!o || (!inBed && (sit || s[1] || !this.atTrunk(car, p, hood)))) return 'far'; if (!hood && !b && car.s.some((id, k) => id && SEATS[TYPES[car.type]][k].role === 'gate')) return 'sitter'; if (o.speed > TUNE.trunkSpeed && !inBed) return 'fast'; if (o.hp <= 0) return 'burnt'; const now2 = b ? car.o | bit : car.o & ~bit; if (car.o !== now2) { car.o = now2; this.show(car); } return; }
    if (op === 'pop') { b = int(b) & 3; if (!car || car.h !== p.id || !b || now - (car.popped || 0) < 3000) return 'no'; car.popped = now; const t = TYPES[car.type], o = car.o | (b & 1 && TRUNKS[t]?.cut.length ? 1 : 0) | (b & 2 && HOODS[t] && !(car.o & 4) ? 2 : 0); if (o !== car.o) { car.o = o; this.show(car); } return; } // a crash threw it open. Only the device that moves the car may say so
    if (op === 'bonnet') { if (!car || car.h !== p.id || !(car.o & 2) || car.o & 4) return 'no'; const o = this.pose(car); if (!o || o.speed < TUNE.slam - 4) return 'slow'; car.o = (car.o & ~2) | 4; this.show(car); return; } // open bonnet + fast driving: it flies away
    if (op === 'bonnetfix') { if (!car || car.h !== p.id || !(car.o & 4)) return 'no'; const o = this.pose(car); if (!o || o.speed > 2) return 'fast'; const inBay = C.stations.some((q) => q.bays.some((bay) => Math.abs(o.x - bay.x) < 3 && o.z < bay.front + 1 && o.z > bay.back - 2)); if (!inBay) return 'far'; car.o &= ~4; this.show(car); return; } // new bonnet, only in a repair bay (the client charges TUNE.bonnetCost)
    if (op === 'bag') { // money from a robbery that does not fit in your pockets
      a = int(a); if (a < 1 || a > CASH.most) return 'no'; p.bags = (p.bags || []).filter((t) => now - t < CASH.every); if (p.bags.length >= CASH.bags) return 'no'; p.bags.push(now); const q = [this.next++, 3, a], me = this.where(p), far = (c) => { const o = this.pose(c); return o && o.hp > 0 ? Math.hypot(o.x - me.x, o.z - me.z) : 1e9; }, big = [...this.cars.values()].filter((c) => far(c) < CASH.near && endless(c)).sort((x, y) => (y.h === p.id) - (x.h === p.id) || far(x) - far(y))[0]; if (this.stow(p, q, big)) return; if (p.hold || sit || s[1]) this.lay(q, s[T.FOOT], s[T.FOOT + 1] + .6, s[T.FOOT + 2], 0, 0, 0); else { p.hold = q; this.hands(p); } return; }
    if (op === 'deliver') { // at the safe house: the bag in your hands and every bag in the car next to you
      const D = CASH.drop, near = (o, r) => o && Math.hypot(o.x - D.x, o.z - D.z) < D.r + r, me = this.where(p); if (!near(me, 4)) return 'far'; if (p.law?.stars) return 'cops'; let sum = 0; if (p.hold?.[2]) { sum += p.hold[2]; p.hold = null; this.hands(p); }
      for (const c of this.cars.values()) if (c.b.some((q) => q[2]) && near(this.pose(c), 6) && (c.h === p.id || c.s.includes(p.id) || this.gap(c, p) < 6)) { for (const q of c.b) sum += q[2] || 0; c.b = c.b.filter((q) => !q[2]); this.show(c); } if (!sum) return 'empty';
      const crew = [...this.room.values()].filter((f) => f.state && f.state[25] > 0 && near(this.where(f), CASH.share)); if (!crew.includes(p)) crew.push(p); for (const f of crew) { this.tell(['paid', Math.round(sum / crew.length), sum, crew.length], f); this.rank?.give(f, { xp: LEVEL.bags, why: 'Bags delivered' }); } return;
    }
    if (op === 'take') { // out of a trunk, or from the ground
      if (p.hold) return 'full'; if (sit || s[1]) return 'busy'; const d = this.drops.get(a); if (d) { const s = d.row[3] > 850 && p.raw ? p.raw : p.state; if (Math.hypot(d.row[2] - s[T.FOOT], d.row[4] - s[T.FOOT + 2]) > 6 + Math.hypot(d.row[5], d.row[7]) * .8 /* it slid on from where it fell */ || Math.abs(d.row[3] - s[T.FOOT + 1]) > 8) return 'far'; this.drops.delete(a); this.tell(['g', a]); p.hold = [a, d.row[1], d.row[8] || 0]; return void this.hands(p); }
      for (const c of this.cars.values()) { const i = c.b.findIndex((q) => q[0] === a); if (i < 0) continue; if (!isOpen(TYPES[c.type], c.o)) return 'shut'; if (!this.atTrunk(c, p)) return 'far'; p.hold = c.b.splice(i, 1)[0]; this.show(c); return void this.hands(p); } return 'gone';
    }
    if (op === 'put') { if (!p.hold) return 'empty'; if (!car || !isOpen(TYPES[car.type], car.o)) return 'shut'; if (!this.atTrunk(car, p)) return 'far'; if (car.b.length >= TRUNKS[TYPES[car.type]].max) return 'full'; car.b.push(p.hold); p.hold = null; this.show(car); return void this.hands(p); }
    if (op === 'can') { // a full petrol can from a shelf, or your empty one is filled
      if (sit || s[1]) return 'busy'; if (p.hold && p.hold[1] !== EMPTY) return 'full'; if (now - (p.canned || 0) < 1500 || !CANS.some((c) => Math.hypot(c.x - s[T.FOOT], c.z - s[T.FOOT + 2]) < 5)) return 'far'; p.canned = now; p.hold = [p.hold?.[0] || this.next++, CAN, 0]; return void this.hands(p); }
    if (op === 'poured') { if (p.hold?.[1] !== CAN) return 'empty'; p.hold = [p.hold[0], EMPTY, 0]; return void this.hands(p); }
    if (op === 'drop') return p.hold ? void this.putDown(p) : 'empty';
    if (op === 'fall') { // cargo that slid out while driving. Only the device that moves the car may say so
      if (!car || car.h !== p.id || !isOpen(TYPES[car.type], car.o) || now - car.fell < TUNE.fallGap) return 'no'; const i = car.b.findIndex((q) => q[0] === int(b)), o = this.pose(car); if (i < 0 || !o) return 'no'; car.fell = now; const [q] = car.b.splice(i, 1), t = TRUNKS[TYPES[car.type]], z = lidEnd(TYPES[car.type]) + (t.front ? .3 : -.4); this.show(car); return void this.lay(q, o.x + o.fx * z, o.y + .2, o.z + o.fz * z, ...o.v.map((v) => v * .75));
    }
    if (op === 'ramp' || op === 'lock' || op === 'winch' || op === 'unlock') return this.haul(op, car, p, int(b), now, sit);
    if (op === 'mag' || op === 'lift') return this.magnet(op, car, p, b);
    if (op === 'job') { p.job = a ? 1 : 0; return; } // on a mission or a robbery
    if (op === 'go') { // may I travel to this player? During a mission never into the air
      const f = this.room.get(int(a)); if (!f?.state) return 'gone'; if (p.job && this.flies(f)) return 'plane'; p.pass = now + 6000; return void this.tell(['go', f.id], p); }
    return 'no';
  }
  /* the magnet helicopter. The server decides what hangs on it, every game hangs it there by itself (magnet.js) */
  heldBy(cid) { for (const c of this.cars.values()) if (c.m?.[1] === cid) return c; return null; }
  magnet(op, car, p, b) {
    const o = car?.m && this.pose(car); if (!o || o.hp <= 0) return 'gone'; if (car.s[0] !== p.id) return 'busy'; if (op === 'mag') { car.m = [b ? 1 : 0, b ? car.m[1] : (this.letGo(car), 0)]; return void this.show(car); }
    if (!car.m[0] || car.m[1]) return 'no'; b = int(b); let q = this.cars.get(b), at = q && this.pose(q), type = q ? q.type : Math.floor((-b - 1) / 100); if (b >= 0 && !at) return 'gone'; if (!MAGNET.lifts(TYPES[type])) return 'heavy'; if (q && (q === car || this.heldBy(q.c))) return 'taken'; const R = MAGNET.rope + 7;
    if (!q) at = { x: o.x, y: o.y, z: o.z }; if (Math.hypot(at.x - o.x, at.z - o.z) > R || o.y - at.y > R + 3 || at.y > o.y + 1) return 'far'; if (MAGNET.safe.some(([x, z, r]) => Math.hypot(at.x - x, at.z - z) < r) || C.HOUSES.some((h) => at.x > h.x0 - 3 && at.x < h.x1 + 3 && at.z > h.z0 - 3 && at.z < h.z1 + 3)) return 'safe';
    if (!q) { const s = Array(29).fill(0), cid = 1e9 + this.next++; s[T.TYPE] = type; s[3] = (-b - 1) % 100 === 99 ? -1 : (-b - 1) % 100; s[T.X] = o.x; s[T.Y] = o.y - MAGNET.rope; s[T.Z] = o.z; s[T.Q + 3] = 1; s[T.HP] = 100; s[T.CAR] = cid; q = { c: cid, h: 0, type, o: 0, s: SEATS[TYPES[type]].map(() => 0), b: this.load(type), fell: 0, held: 0, pose: s, left: this.now }; this.cars.set(cid, q); this.show(q); } // a parked car: from now on it is one everybody shares
    car.m = [1, q.c]; if (b < 0) this.tell(['lifted', car.c], p); this.show(car); }
  letGo(car) { // a car without a driver is put on the ground below. All others fall by themselves
    const q = this.cars.get(car.m[1]), o = this.pose(car); car.m[1] = 0; if (!q || q.h) return; const s = q.pose, y0 = (o?.y ?? s[T.Y]) - MAGNET.rope * .5, g = C.newGround(); if (o) { s[T.X] = o.x; s[T.Z] = o.z; [s[T.Q], s[T.Q + 1], s[T.Q + 2], s[T.Q + 3]] = [0, Math.sin(Math.atan2(o.fx, o.fz) / 2), 0, Math.cos(Math.atan2(o.fx, o.fz) / 2)]; } C.ground(s[T.X], s[T.Z], y0, g);
    if (C.shore(s[T.X], s[T.Z]) > -6 && g.y < C.SEA + 1) return void this.clear(q); /* into the sea */ s[T.Y] = g.y + .55; q.left = this.now || Date.now(); this.show(q); const old = [...this.cars.values()].filter((c) => !c.h && !c.l && !this.heldBy(c.c)).sort((a, b) => a.left - b.left); if (old.length > HAUL.most) this.clear(old[0]); }
  mags(now = Date.now()) { this.now = now; for (const c of this.cars.values()) { if (!c.m || !(c.m[0] || c.m[1])) continue; const o = this.pose(c), q = this.cars.get(c.m[1]); if (o && o.hp > 0 && c.s[0] && (!c.m[1] || (q && (!q.h || (this.pose(q)?.hp ?? 100) > 0)))) continue; const off = !(o && o.hp > 0 && c.s[0]); this.letGo(c); if (off) c.m[0] = 0; this.show(c); } }
  haul(op, car, p, b, now, sit) { // the car carrier: its ramp, and cars on and off
    const o = car?.l && this.pose(car), s = p.state; if (!o || o.hp <= 0) return 'gone'; if (o.speed > 1.8 && !(op === 'ramp' && !b && car.h === p.id)) return 'fast'; /* the driver can always pull the ramp up */ const dx = s[T.X] - o.x, dz = s[T.Z] - o.z, back = -(dx * o.fx + dz * o.fz), aside = Math.abs(dx * o.fz - dz * o.fx);
    if (op === 'ramp') { if (b < 0 || b > 2) return 'no'; if (sit !== car && (s[1] || this.gap(car, p) > TUNE.reach)) return 'far'; car.r = b; return void this.show(car); } if (!car.r) return 'ramp';
    if (op === 'lock') { const mine = this.hosted(p).find((c) => c.c === s[T.CAR]); if (!mine || mine === car || !s[1]) return 'no'; if (!HAUL.fits(TYPES[mine.type])) return 'big'; if (mine.s.some((id) => id && id !== p.id)) return 'people'; if (aside > 3 || back > 13 || back < -9) return 'far'; if (b < 0 || b > 5 || car.l[b]) return 'slot'; car.l[b] = { row: [mine.type, s[3], s[15] & ~7, s[T.HP] ?? 100], b: mine.b }; p.locked = mine.c; this.clear(mine); this.show(car); return void this.tell(['locked', car.c, b], p); }
    if (sit || s[1]) return 'busy'; if (this.gap(car, p) > TUNE.reach) return 'far';
    if (op === 'winch') { const type = Math.floor(b / 100), deck = car.r === 2 ? 3 : 0; if (!HAUL.fits(TYPES[type])) return 'big'; let k = -1; for (let i = deck + 2; i >= deck && !car.l[i]; i--) k = i; if (k < 0) return 'slot'; car.l[k] = { row: [type, b % 100, 0, 100], b: this.load(type) }; return void this.show(car); }
    const q = car.l[b]; if (!q) return 'gone'; car.l[b] = null; p.trunk = q.b; this.show(car); this.tell(['car', car.c, ...q.row], p); // the car stands behind the ramp and is theirs
  }
  flies(f) { const c = this.carOf(f), t = TYPES[c ? c.type : f.state[1] ? f.state[T.TYPE] : -1]; return /^(plane|jet|heli|magnet|airliner)$/.test(t); }
  cheats(p, old) { // jumped to an aircraft in the middle of a mission without asking
    const s = p.state; if (!p.job || !old || Math.hypot(s[T.FOOT] - old[T.FOOT], s[T.FOOT + 2] - old[T.FOOT + 2]) < 90) return false; return [...this.room.values()].some((f) => f !== p && f.state && this.flies(f) && Math.hypot(f.state[T.X] - s[T.FOOT], f.state[T.Z] - s[T.FOOT + 2]) < 30); }
  stow(p, q, car) { // into a trunk without an end, open or not. False: that car has none
    if (!car || !endless(car)) return false; car.b.push(q); if (p.hold === q) { p.hold = null; this.hands(p); } this.show(car); return true; }
  fill(p, cash) { p.hold = [this.next++, 3, cash]; this.hands(p); } // a full duffel bag, see heist.mjs
  hands(p) { this.tell(['k', p.id, ...(p.hold || [0, 0, 0])]); }
  putDown(p) { const s = p.raw || p.state, /* on a train it stays on the train */ yaw = s[20] || 0, q = p.hold; p.hold = null; this.hands(p); this.lay(q, s[T.FOOT] + Math.sin(yaw) * .8, s[T.FOOT + 1] + .6, s[T.FOOT + 2] + Math.cos(yaw) * .8, 0, 0, 0); }
  lay([id, kind, cash = 0], x, y, z, vx, vy, vz) { const row = [...[id, kind, x, y, z, vx, vy, vz].map(r2), cash]; this.drops.set(id, { row, t: Date.now() }); this.tell(['d', ...row]); while (this.drops.size > TUNE.drops) this.forget(this.drops.keys().next().value); }
  forget(id) { this.drops.delete(id); this.tell(['g', id]); }
  tidy(now = Date.now()) { for (const [id, d] of this.drops) if (now - d.t > TUNE.dropLife) this.forget(id); for (const [k, l] of this.lost) if (now - l.until > 0) this.lost.delete(k); for (const c of [...this.cars.values()]) if (!c.h && !this.heldBy(c.c) && now - c.left > HAUL.keep * 60000) this.clear(c); }

  /* somebody's connection ended: the car goes to the people in it, and the seat is kept for a minute */
  bye(p) {
    this.now = Date.now(); const c = this.carOf(p), mine = this.hosted(p); if (p.key && c) this.lost.set(p.key, { c: c.c, until: Date.now() + TUNE.back }); if (p.hold && p.state) this.putDown(p);
    if (c) { c.s = c.s.map((id) => (id === p.id ? 0 : id)); if (c.h !== p.id) this.show(c); } for (const m of mine) { m.pose = p.state; m.h = 0; const next = m.s.map((id) => this.room.get(id)).find((q) => q && q !== p); if (next) this.give(m, next); else if (!this.stay(m)) { this.cars.delete(m.c); this.tell({ t: 'v', c: m.c, gone: 1 }); } }
  }
  hello(p) { const l = p.key && this.lost.get(p.key); if (l) { this.lost.delete(p.key); p.back = l; } }
}
export const CARGO_KINDS = CARGO.length;
