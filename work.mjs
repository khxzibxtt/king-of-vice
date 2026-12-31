// The job system: every job is a list of steps in WORKS (config.js). The server says where to go, watches who is there, keeps the time and pays.
import { WORKS, SHIFT, TYPES, METRO, priceAt } from './public/js/config.js';
import { place, metres, flood } from './public/js/places.js';
import { nearest } from './public/js/roads.js';
import { train } from './public/js/metro.js';
const { hypot, max, min, abs } = Math, NOT = /^(plane|jet|heli|magnet|airliner|boat|sub|sled)$/, TWO = /^(bike|dirt)$/, r1 = (v) => Math.round(v * 10) / 10;
const fits = (w, type) => (w.car ? w.car.split('|').includes(TYPES[type]) : !NOT.test(TYPES[type]) && !(w.seats && TWO.test(TYPES[type])));

export class Work { // one for every room
  constructor(room, crew, rank) { Object.assign(this, { room, crew, rank }); this.list = new Map(); this.next = 1; }
  men(t) { return t.who.map((id) => this.room.get(id)).filter(Boolean); }
  send(o, to) { const s = JSON.stringify(o); for (const p of to) p.send(s); }
  row(t) { return { t: 'work', n: t.n, j: t.j, who: t.who, s: t.s, did: t.did, spots: t.spots.map((q) => [q.id, r1(q.x), r1(q.z), r1(q.px), r1(q.pz), q.yaw, q.name, q.who || 0, r1(q.wet || 0), q.by || 0]), until: t.until, all: t.all, care: r1(t.care * 10) / 10, wet: this.men(t).filter((p) => p.spray).map((p) => p.id), ...(t.plots && { plots: t.plots }), ...(t.brake && { brake: 1 }) }; }
  show(t) { this.send(this.row(t), this.open2(t) ? this.room.values() : this.men(t)); } // friends see jobs they can help with, and what everybody can look at
  open2(t) { const w = WORKS[t.j]; return w.most > 1 || !!w.car; }
  hello(p, now = Date.now()) { for (const t of this.list.values()) { const i = t.lost.findIndex((l) => l.key && l.key === p.key); if (i >= 0) { t.who = t.who.map((id) => (id === t.lost[i].id ? p.id : id)); t.lost.splice(i, 1); p.work = t; this.show(t); } else if (this.open2(t)) this.send(this.row(t), [p]); } }
  bye(p, now = Date.now()) { p.hail = p.spray = 0; const t = p.work; if (!t) return; p.work = null; t.lost.push({ id: p.id, key: p.key, until: now + SHIFT.back * 1000 }); }
  out(t, id, why = '') { t.who = t.who.filter((q) => q !== id); t.lost = t.lost.filter((l) => l.id !== id); const p = this.room.get(id); if (p) { this.empty(t, [p]); p.work = null; p.spray = 0; this.send({ t: 'work', n: t.n, gone: 1, why }, [p]); } if (t.who.length) this.show(t); else this.end(t); }
  empty(t, who) { for (const p of who) if (p.hold && t.items?.has(p.hold[0])) { p.hold = null; this.crew.hands(p); } } // garbage and ore belong to the job: nobody keeps them after it
  end(t, why = '', won = 0) { this.list.delete(t.n); this.empty(t, this.room.values()); for (const id of t.items || []) if (this.crew.drops.has(id)) this.crew.forget(id); if (t.items) for (const c of this.crew.cars.values()) if (c.b.some((q) => t.items.has(q[0]))) { c.b = c.b.filter((q) => !t.items.has(q[0])); this.crew.show(c); } for (const p of this.men(t)) { p.work = null; p.spray = 0; } this.send({ t: 'work', n: t.n, gone: 1, why, won }, this.room.values()); }

  ask(p, op, a, b, now = Date.now()) { // answers a word when the answer is no
    const t = p.work; if (op === 'rest') return t ? void this.out(t, p.id) : undefined; if (op === 'spray') { if (t) { p.spray = a ? 1 : 0; this.show(t); } return; } if (op === 'lever') return this.lever(p, t, now); if (op === 'hail') return this.hail(p, a, now);
    if (p.team?.on) return 'team'; if (!(p.state?.[25] > 0)) return 'no';
    if (op === 'shift') { if (!WORKS[a]) return 'no'; const o = this.crew.where(p); if (!o) return 'no'; if (t) this.out(t, p.id); p.hail = 0; const n = { n: this.next++, j: a, who: [p.id], lost: [], s: 0, did: 0, spots: [], until: 0, all: 0, ids: 1, care: 1 }; if (WORKS[a].id === 'farm') n.plots = Array(8).fill(0); this.list.set(n.n, n); p.work = n; return void this.step(n, 0, o, now); }
    const n = this.list.get(a); if (!n) return 'over'; if (n === t) return; if (n.who.length >= WORKS[n.j].most) return 'full'; if (t) this.out(t, p.id); n.who.push(p.id); p.work = n; this.open(n, this.crew.where(p) || n.spots[0], now); this.show(n);
  }
  step(t, k, o, now) { t.s = k; t.did = 0; t.spots = []; t.until = 0; if (!k) t.care = 1; const st = WORKS[t.j].steps[k]; if (st.first) t.until = now + st.first * 1000; this.open(t, o, now); this.show(t); }
  open(t, o, now) { // as many places at once as there are players, so friends can split up
    const w = WORKS[t.j], st = w.steps[t.s], ones = st.goto === 'start' || st.hose; while (t.spots.length < (ones ? 1 : min(t.who.length, st.n - t.did))) {
      const free = (i) => !t.spots.some((q) => q.k === i) && !(st.plot && t.plots[i] >= st.plot), q = this.caller(t, w, st) || place(w, st, o, free), air = hypot(q.x - o.x, q.z - o.z), m = st.air ? air : metres(o.x, o.z, flood(q.x, q.z)); Object.assign(q, { id: t.ids++, m, air: st.drive ? 0 : air, born: now, held: 0 }); if (st.time) { q.all = st.time[0] + m / st.time[1]; t.all = q.all; t.until = max(t.until, now) + q.all * 1000; if (st.hose) t.until = now + q.all * 1000; if (w.car && !t.went) t.until += 25e3; t.went = 1; /* time to get the vehicle */ } t.spots.push(q);
    }
  }
  /* ---------- a friend calls a taxi ---------- */
  caller(t, w, st) { if (!w.hail || st.rider !== 'in') return null; for (const p of this.room.values()) if (p.hail && p.state?.[25] > 0 && !t.who.includes(p.id) && !this.crew.carOf(p) && ![...this.list.values()].some((u) => u.spots.some((q) => q.who === p.id))) { const o = this.crew.where(p), s = nearest(o.x, o.z); return { x: s.x, z: s.z, px: o.x, pz: o.z, yaw: 0, name: p.meta?.n || 'a friend', who: p.id }; } return null; }
  hail(p, on, now) {
    if (!on) { p.hail = 0; for (const t of this.list.values()) if (t.spots.some((q) => q.who === p.id)) this.step(t, t.s, this.crew.where(this.men(t)[0] || p) || t.spots[0], now); return; }
    if (this.crew.carOf(p) || p.state?.[1] || p.work) return 'busy'; const l = [...this.list.values()].filter((t) => WORKS[t.j].hail); if (!l.length) return 'none'; p.hail = now; for (const t of l) if (!t.s && !t.spots[0]?.who) { const o = this.men(t)[0] && this.crew.where(this.men(t)[0]); if (o) { this.step(t, 0, o, now); break; } }
  }
  /* ---------- the train: it keeps its timetable, the driver has to hit the moments ---------- */
  lever(p, t, now) {
    const st = t && WORKS[t.j].steps[t.s]; if (!st?.lever) return 'no'; if (!p.pocket || p.pocket.k !== 0) return 'cab'; const o = train(p.pocket.n, now / 1000), leg = p.pocket.n + ':' + (o.at || o.next).name;
    if (!o.at) { if (t.brake) return 'no'; t.brake = { leg, off: abs(o.due - METRO.fast / METRO.push) * METRO.fast }; this.show(t); return; }
    if (t.brake?.leg !== leg || !o.open) return 'soon'; const good = max(0, 1 - max(0, t.brake.off - 8) / 90); t.brake = null; this.pay(t, st.pay[0] + st.best * good, st, WORKS[t.j]); t.did++; if (t.did >= st.n) return this.finish(t, st, o, now); this.show(t);
  }

  tick(now = Date.now()) {
    for (const t of [...this.list.values()]) {
      for (const l of [...t.lost]) if (now > l.until) this.out(t, l.id); if (!this.list.has(t.n)) continue; for (const p of this.men(t)) if (p.team?.on || p.state?.[25] <= 0) this.out(t, p.id, p.team?.on ? '' : 'Job over'); if (!this.list.has(t.n)) continue;
      const w = WORKS[t.j], st = w.steps[t.s], dt = min(1, (now - (t.ran || now)) / 1000); t.ran = now; if (t.brake) { const p = this.men(t)[0], o = p?.pocket?.k === 0 && train(p.pocket.n, now / 1000); if (!o || (!o.at && t.brake.leg !== p.pocket.n + ':' + o.next.name)) { t.brake = null; this.show(t); } }
      if (st.strict && t.until && now > t.until) { if (w.again) { const p = this.men(t)[0]; if (p) { this.send(['n', 'late', w.again], [p]); this.step(t, 0, this.crew.where(p) || t.spots[0], now); } } else this.end(t, st.strict); continue; }
      const vans = st.van ? [...this.crew.cars.values()].filter((c) => fits(w, c.type)).map((c) => ({ c, o: this.crew.pose(c) })).filter((c) => c.o && c.o.hp > 0) : [], van = (x, z) => vans.some((c) => hypot(c.o.x - x, c.o.z - z) < st.van);
      if (w.care) this.drive(t, w, now);
      for (const q of [...t.spots]) {
        if (st.lever) break; if (q.who && !this.room.get(q.who)?.hail) { this.step(t, t.s, this.crew.where(this.men(t)[0]) || q, now); break; }
        if (st.foot) { if (this.foot(t, q, st, vans, van, dt, now)) break; continue; }
        const p = this.men(t).find((m) => { const c = this.crew.carOf(m), o = c && c.s[0] === m.id && fits(w, c.type) && this.crew.pose(c); return o && o.hp > 0 && (st.drive ? abs(o.x - q.x) < st.r && abs(o.z - q.z) < 14 : hypot(o.x - q.x, o.z - q.z) < st.r + 1.5 && o.speed < 1.8 && abs(o.y - (q.y ?? o.y)) < 6) && now - q.born > q.air * 9 /* nobody drives 400 km/h in a straight line */ && (!q.who || c.s.includes(q.who)) && (q.o = o) && (q.c = c); });
        q.held = p ? q.held + dt : 0; if (p && (q.who || q.held >= st.stay)) { this.reach(t, q, st, q.o, now); break; }
      }
    }
  }
  drive(t, w, now) { // hard braking and crashes: a passenger does not like it, and a pizza even less
    const p = this.men(t)[0], c = p && this.crew.carOf(p), o = c && c.s[0] === p.id && this.crew.pose(c); if (!o) return void (t.ride = null); const v = o.v, u = t.ride; t.ride = { c: c.c, v, now }; if (!u || u.c !== c.c || now - u.now > 600) return; const jolt = hypot(v[0] - u.v[0], v[2] - u.v[2]) + max(0, abs(v[1] - u.v[1]) - 3); if (jolt < 5) return; t.care = max(0, t.care - w.care * (jolt > 9 ? 3 : 1)); this.show(t);
  }
  foot(t, q, st, vans, van, dt, now) { // on foot: dig, carry, put out a fire
    const on = this.men(t).filter((m) => m.state && !m.state[1] && !this.crew.carOf(m) && hypot(m.state[17] - q.px, m.state[19] - q.pz) < st.r);
    if (q.item) { const p = this.room.get(q.by), c = p?.hold?.[0] === q.item && vans.find((k) => this.crew.gap(k.c, p) < 2.6); if (c) { c.c.b.push(p.hold); p.hold = null; this.crew.hands(p); this.crew.show(c.c); } if (c || [...this.crew.cars.values()].some((k) => k.b.some((b) => b[0] === q.item))) { this.reach(t, q, st, this.crew.where(p || this.men(t)[0]) || q, now); return true; } if (p?.hold?.[0] === q.item) return false; q.item = q.by = 0; q.held = 0; this.show(t); return false; }
    if (st.hose) { const n = on.filter((m) => m.spray && (Math.sin(m.state[20]) * (q.px - m.state[17]) + Math.cos(m.state[20]) * (q.pz - m.state[19])) > .75 * hypot(q.px - m.state[17], q.pz - m.state[19])).length, was = Math.floor((q.wet || 0) * 8); if (!n || !van(q.px, q.pz)) return false; q.wet = (q.wet || 0) + dt * (n + (n - 1) * .3) / st.hose; if (q.wet >= 1) { for (const m of this.men(t)) m.spray = 0; this.reach(t, q, st, this.crew.where(on[0]) || q, now); return true; } if (Math.floor(q.wet * 8) !== was) this.show(t); return false; }
    const m = on.find((p) => !p.hold && !t.spots.some((s) => s.by === p.id)); q.held = m && van(q.px, q.pz) ? q.held + dt : 0; if (!m || q.held < st.stay) return false; q.by = m.id; m.hold = [q.item = this.crew.next++, st.carry, 0]; (t.items ??= new Set()).add(q.item); this.crew.hands(m); this.show(t); return false;
  }
  pay(t, cash, st, w) { const mates = this.men(t).length > 1, share = 1 + SHIFT.more * (t.who.length - 1); for (const p of this.men(t)) { if (st.pay && !st.drive /* a row of the field is a small thing */) { this.rank.did(p, 'work'); if (w.id !== 'trash' || st.carry) this.rank.did(p, w.id); if (mates) this.rank.did(p, 'mate'); } this.rank.give(p, { cash: cash * share, xp: st.xp, why: st.done }); } }
  reach(t, q, st, o, now) {
    const w = WORKS[t.j], left = (t.until - now) / 1000; let load = 1; if (st.take) { const own = q.c.b.filter((b) => b[1] === st.take).length; if (!own) return this.end(t, 'There is nothing in the vehicle. The load is lost'); load = min(1, own / w.steps[t.s - 1].n); q.c.b = q.c.b.filter((b) => b[1] !== st.take); this.crew.show(q.c); }
    t.spots = t.spots.filter((s) => s !== q); t.did++; if (st.plot) t.plots[q.k] = st.plot; if (st.rider === 'in') { t.hp = max(1, o.hp); t.care = 1; t.real = q.who || 0; const p = this.room.get(q.who); if (p) p.hail = 0; }
    let pay = st.pay ? st.pay[0] + q.m * st.pay[1] : 0; if (st.board) pay += st.board * (2 + q.id % 5) + (this.friends(q.c, t) * 200); if (st.price) pay *= priceAt(now); pay *= load; if (t.real && st.rider === 'out') { pay *= 1.3; t.real = 0; }
    if (st.tip && left > 0) pay *= 1 + st.tip * min(1, left / q.all * 1.6) * max(.2, min(1, o.hp / (t.hp || 250))) * (w.care ? t.care : 1); if (pay || st.xp) this.pay(t, pay, st, w); if (w.care && st.tip) t.care = 1;
    if (t.did < st.n) { this.open(t, o, now); return this.show(t); } this.finish(t, st, o, now);
  }
  friends(c, t) { return c ? c.s.filter((id) => id && !t.who.includes(id)).length : 0; } // real players on the bus
  finish(t, st, o, now) {
    const w = WORKS[t.j], share = 1 + SHIFT.more * (t.who.length - 1); if (w.steps[t.s + 1]) return void this.step(t, t.s + 1, o, now); if (w.loop) return void this.step(t, 0, o, now);
    for (const p of this.men(t)) this.rank.give(p, { cash: w.bonus * share, xp: w.xp, why: w.name + ': all done' }); this.end(t, w.name + ': all done!', 1);
  }
}
