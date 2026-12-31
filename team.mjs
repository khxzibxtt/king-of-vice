// Missions for two friends or more. The server decides who is in, what is done, who was hit and who gets paid; the players only ask.
import { LEVEL, ROLES, MISSIONS, TEAM, COURSE, YARD, TYPES, SIZE } from './public/js/config.js';
const { hypot, abs, floor, random, max, min } = Math, r1 = (v) => Math.round(v * 10) / 10, AMMO = 6;
const spot = (o, [x, y, z], r = TEAM.touch) => o && hypot(o.x - x, o.z - z) < r && abs(o.y - y) < 2.2;

export class Team { // one for every room
  constructor(room, crew, rank) { this.room = room; this.crew = crew; this.rank = rank; this.list = new Map(); this.next = 1; }
  tell(o, to) { if (to) to.send(JSON.stringify(o)); else { const t = JSON.stringify(o); for (const p of this.room.values()) p.send(t); } }
  men(t) { return t.who.map((id) => this.room.get(id)).filter(Boolean); }
  all(t, o) { for (const p of this.men(t)) this.tell({ t: 'team', n: t.n, ...o }, p); }
  row(t, p) { const st = MISSIONS[t.m].steps[t.s], f = t.foes; return { t: 'team', n: t.n, m: t.m, who: t.who, on: t.on, s: t.s, d: t.d, ...(t.r && { r: t.r }), c: t.car || 0, until: t.until, ...(f.length && { f: f.map((q) => [...q.way, q.at, max(0, Math.round(q.hp))]) }), ...(t.on && { me: this.secret(t, st, p) }) }; }
  secret(t, st, p) { // what only this player may know
    if (st?.k === 'tasks') { const i = st.tasks.findIndex((q, k) => q.k === 'code' && t.r[q.role] === p.id && this.open(t, st, k) && spot(this.crew.where(p), q.at, ROLES.reach)); return i < 0 ? null : { i, hack: 1, show: t.codes[0] }; }
    if (st?.k === 'code') { const i = st.spots.findIndex((s) => spot(this.crew.where(p), s)); return i < 0 ? null : { i, show: t.codes[1 - i] }; } if (st?.k === 'mines') return this.driver(p) || !spot(this.crew.where(p), COURSE.tower, 4.5) ? null : { mines: t.mines }; return null; }
  show(t) { t.old = ''; if (t.on) for (const p of this.men(t)) this.tell(this.row(t, p), p); else this.tell(this.row(t)); }
  hello(p) { for (const t of this.list.values()) { const i = t.lost.findIndex((l) => l.key && l.key === p.key); if (i >= 0) { for (const l of [t.who, t.r || []]) l.forEach((id, k) => { if (id === t.lost[i].id) l[k] = p.id; }); t.bonus[p.id] = t.bonus[t.lost[i].id] || 0; t.lost.splice(i, 1); p.team = t; p.job = 1; this.show(t); } else if (!t.on) this.tell(this.row(t), p); } }
  bye(p, now = Date.now()) { const t = p.team; if (!t) return; p.team = null; if (!t.on) return this.out(t, p.id); t.lost.push({ id: p.id, key: p.key, until: now + TEAM.back * 1000 }); }
  out(t, id) { t.who = t.who.filter((q) => q !== id); if (t.r) { t.r = t.r.map((q) => (q === id ? 0 : q)); t.vacant = Date.now(); } t.lost = t.lost.filter((l) => l.id !== id); const p = this.room.get(id); if (p) { p.team = null; p.job = 0; this.tell({ t: 'team', n: t.n, gone: 1 }, p); } if (!t.who.length || (t.on && t.who.length < 2)) this.end(t, t.on ? { lost: 'Your friend left the mission' } : { gone: 1 }); else this.show(t); }
  end(t, o) { this.list.delete(t.n); this.crates(t); for (const p of this.men(t)) { p.team = null; p.job = 0; this.tell({ t: 'team', n: t.n, ...(typeof o === 'function' ? o(p) : o) }, p); } if (!t.on) this.tell({ t: 'team', n: t.n, gone: 1 }); }
  crates(t) { for (const id of t.crates) if (this.crew.drops.has(id)) this.crew.forget(id); for (const c of this.crew.cars.values()) if (c.b.some((q) => t.crates.has(q[0]))) { c.b = c.b.filter((q) => !t.crates.has(q[0])); this.crew.show(c); } for (const p of this.room.values()) if (p.hold && t.crates.has(p.hold[0])) { p.hold = null; this.crew.hands(p); } t.crates.clear(); }

  /* what a player asks for. Answers a word when the answer is no */
  ask(p, op, a, b, now = Date.now()) {
    const t = p.team;
    if (op === 'plan') { if (!MISSIONS[a]) return 'no'; if (t?.on) return 'busy'; if (t) this.out(t, p.id); const n = { n: this.next++, m: a, who: [p.id], on: 0, s: 0, d: {}, until: now + TEAM.wait * 1000, lost: [], foes: [], crates: new Set(), car: 0, rate: 1, bonus: {}, ...(MISSIONS[a].roles && { r: [0, 0, 0, 0] }) }; this.list.set(n.n, n); p.team = n; return void this.show(n); }
    if (op === 'join') { const o = this.list.get(a); if (!o || o.on) return 'gone'; if (o === t) return; if (o.who.length >= TEAM.most) return 'full'; if (t?.on) return 'busy'; if (t) this.out(t, p.id); o.who.push(p.id); p.team = o; return void this.show(o); }
    if (!t) return 'gone'; if (op === 'quit') return void this.out(t, p.id);
    if (op === 'role') { // take a job, or give it back before the start. In a running mission only a job that nobody does
      if (!t.r || !(a in t.r)) return 'no'; const q = this.room.get(t.r[a]), there = q && q.team === t && !(t.on && q.state?.[25] <= 0); if (there && q !== p) return 'taken'; if (q === p) { if (t.on) return; t.r[a] = 0; } else { if (!t.on && t.who.length >= ROLES.one) t.r = t.r.map((id) => (id === p.id ? 0 : id)); t.r[a] = p.id; } return void this.show(t); }
    if (op === 'begin') { if (t.on || t.who[0] !== p.id) return 'no'; if (t.who.length < 2) return 'alone'; if (t.r) { if (t.who.length >= ROLES.one) t.r = t.r.map((id, k) => (t.r.indexOf(id) === k ? id : 0)); this.fill(t); } t.on = 1; t.until = now + TEAM.long * 1000; for (const q of this.men(t)) q.job = 1; for (const q of this.room.values()) if (!t.who.includes(q.id)) this.tell({ t: 'team', n: t.n, gone: 1 }, q); return void this.step(t, 0, now); }
    const st = t.on && MISSIONS[t.m].steps[t.s]; if (!st || p.state?.[25] <= 0) return 'no';
    if (op === 'foe') { const f = t.foes[a], o = this.crew.where(p); if (!f || f.hp <= 0 || now < f.at || !(b > 0) || !o) return 'no'; f.hp -= min(b, TEAM.hit) * (t.r?.[2] === p.id ? ROLES.strong : 1); t.awake = true; if (f.hp <= 0) this.show(t); else this.all(t, { hurt: [a, max(1, Math.round(f.hp))] }); return; }
    if (op === 'type' && st.k === 'code') { const i = st.spots.findIndex((s) => spot(this.crew.where(p), s)); if (i < 0) return 'far'; if (a !== t.codes[i]) return 'wrong'; t.d.ok = t.d.ok.map((v, k) => (k === i ? 1 : v)); if (t.d.ok.every(Boolean)) { t.d.r++; if (t.d.r >= st.rounds) return void this.step(t, t.s + 1, now); this.fresh(t); } return void this.show(t); }
    if (op === 'type' && st.k === 'tasks') { const i = this.secret(t, st, p)?.i; if (i === undefined) return 'far'; if (a !== t.codes[0]) return 'wrong'; t.d.p[i] = (t.d.p[i] || 0) + 1; if (t.d.p[i] >= st.tasks[i].rounds) this.did(t, i, p.id); this.fresh(t, now); return void this.show(t); }
    if (op === 'tap' && st.k === 'sync') { const i = st.spots.findIndex((s) => spot(this.crew.where(p), s)); if (i < 0 || !t.d.at || t.taps[i] !== undefined || abs(now - t.d.at) > 3500) return 'no'; t.taps[i] = max(-3, min(3, a / 1000)); return; }
    if (op === 'hook' && st.k === 'crane') { if (t.d.op !== p.id) return 'no'; const [x0, x1, z0, z1] = YARD.reach; t.d.x = r1(max(x0, min(x1, a))); t.d.z = r1(max(z0, min(z1, b))); return; }
    if (op === 'grab' && st.k === 'crane') return this.grab(t, st, p, now);
    return 'no';
  }
  /* jobs: who has which, what is open, and the bonus for it */
  fill(t) { for (let k = 0; k < t.r.length; k++) if (!t.who.includes(t.r[k])) t.r[k] = [...t.who].sort((x, y) => t.r.filter((q) => q === x).length - t.r.filter((q) => q === y).length)[0]; }
  open(t, st, i) { const q = st.tasks[i]; return !t.d.did[i] && (q.after === undefined || !!t.d.did[q.after]); }
  extra(t, id) { if (id) t.bonus[id] = (t.bonus[id] || 0) + 1; }
  did(t, i, id) { t.d.did[i] = id; this.extra(t, id); }
  fresh(t, now = 0) { t.changed = now; t.codes = [0, 0].map(() => 1000 + floor(random() * 9000)); t.d.ok = [0, 0]; }
  driver(p) { const c = this.crew.carOf(p); return !!c && c.s[0] === p.id; }
  grab(t, st, p, now) { // the hook takes a car, or puts it down
    const { d } = t; if (d.op !== p.id) return 'no'; if (d.held < 0) { const k = d.cars.findIndex((c) => c && hypot(c[0] - d.x, c[1] - d.z) < 1.7); if (k < 0) return 'miss'; d.held = k; return void this.show(t); }
    const car = this.crew.cars.get(t.car), o = car && this.crew.pose(car); if (!car?.l || !o) return 'gone'; const dx = d.x - o.x, dz = d.z - o.z, back = -(dx * o.fx + dz * o.fz), side = abs(dx * o.fz - dz * o.fx); if (o.speed > .4) return 'moves'; if (side > 1.5 || back < -6 || back > 10) return 'over'; const k = [3, 4, 5, 0, 1, 2].find((i) => !car.l[i]); if (k === undefined) return 'full';
    car.l[k] = { row: [TYPES.indexOf(YARD.cars[d.held][2]), k * 2, 0, 100], b: [] }; d.cars[d.held] = null; d.held = -1; this.crew.show(car); if (d.cars.every((c) => !c)) return void this.step(t, t.s + 1, now); this.show(t);
  }

  /* one step after the other */
  spawn(t, list, now) { if (t.foes.every((f) => f.hp <= 0)) t.foes = []; for (const [x, z, tx, tz, wait] of list) t.foes.push({ way: [x, z, tx, tz], at: now + wait * 1000, hp: 250 }); }
  step(t, k, now) {
    const M = MISSIONS[t.m], st = M.steps[k]; if (!st) return this.win(t); t.s = k; t.d = {}; t.shut = 0; t.lastCar = now; t.start = now; t.sprung = new Set(); t.held = 0;
    if (st.foes && !st.near) this.spawn(t, st.foes, now); if (st.k === 'load') { this.crates(t); for (let i = 0; i < st.n; i++) { const id = this.crew.next++; t.crates.add(id); this.crew.lay([id, st.item || AMMO, 0], st.at[0] + (i % 3) * .9, .4, st.at[1] + floor(i / 3) * .9, 0, 0, 0); const d = this.crew.drops.get(id); if (d) d.t = Infinity; } t.d.n = 0; const h = st.open && this.crew.cars.get(t.car); if (h) { h.o |= 1; this.crew.show(h); } /* the doors open by themselves */ }
    if (st.k === 'tasks') { t.d = { did: st.tasks.map(() => 0), p: st.tasks.map(() => 0) }; this.fresh(t, now); t.d.did = st.tasks.map(() => 0); delete t.d.ok; } if (t.r) t.d.eye = t.eye || 0;
    if (st.k === 'code') { this.fresh(t); t.d.r = 0; } if (st.k === 'sync') { t.d.r = 0; t.taps = []; } if (st.k === 'pair') t.d.on = [0, 0];
    if (st.k === 'mines') { t.mines = []; let hole = COURSE.x0 + 6 + random() * 14; for (let r = 0; r < COURSE.rows; r++) { if (r) hole = max(COURSE.x0 + 4, min(COURSE.x1 - 4, hole + (random() < .5 ? -1 : 1) * (2 + random() * 3) /* a car has 10 m to get to the next gap */)); for (let x = COURSE.x0 + 1; x <= COURSE.x1 - 1; x += 2) if (abs(x - hole) > COURSE.hole / 2) t.mines.push([r1(x), COURSE.first - r * COURSE.gap]); } t.d.row = 0; }
    if (st.k === 'crane') t.d = { x: YARD.bay[0], z: -294, held: -1, op: 0, cars: YARD.cars.map(([x, z]) => [x, z]) };
    this.show(t);
  }
  win(t) { const pay = Math.round(MISSIONS[t.m].pay * t.rate / 100) * 100; for (const p of this.men(t)) this.rank?.give(p, { xp: LEVEL.mission * t.rate + (t.bonus[p.id] || 0) * ROLES.xp, why: MISSIONS[t.m].name, did: t.rate > 0 ? 'mission' : '' }); this.end(t, (p) => { const more = (t.bonus[p.id] || 0) * ROLES.pay; return { won: pay + more, m: t.m, rate: Math.round(t.rate * 100), ...(more && { more }) }; }); }
  tick(now = Date.now()) { for (const t of [...this.list.values()]) { if (now > t.until) { this.end(t, { lost: t.on ? 'Too late. The mission is over' : '', gone: t.on ? 0 : 1 }); continue; } for (const l of [...t.lost]) if (now > l.until) this.out(t, l.id); if (t.on && this.list.has(t.n)) this.run(t, now); } }
  run(t, now) {
    const st = MISSIONS[t.m].steps[t.s], men = this.men(t).map((p) => ({ p, o: this.crew.where(p), up: !(p.state?.[25] <= 0), foot: !this.crew.carOf(p) })).filter((m) => m.o), near = ([x, z, r], m) => hypot(m.o.x - x, m.o.z - z) < r, dt = min(1, (now - (t.ran || now)) / 1000), next = () => this.step(t, t.s + 1, now), was = JSON.stringify(t.d) + t.foes.length; t.ran = now; if (!men.length) return;
    const on = (spots) => { const used = new Set(); return spots.map((s) => { const m = men.find((q) => q.up && q.foot && !used.has(q.p.id) && spot(q.o, s)); if (m) used.add(m.p.id); return m ? m.p.id : 0; }); };
    if (t.r) { // the lookout on the roof, and jobs without anybody
      const post = MISSIONS[t.m].steps[1].tasks.find((q) => q.role === 3).at, eye = men.some((m) => m.up && m.foot && t.r[3] === m.p.id && hypot(m.o.x - post[0], m.o.z - post[2]) < 16 && abs(m.o.y - post[1]) < 3) ? 1 : 0; t.eye = eye; if (t.d.eye !== eye) t.d.eye = eye;
      if (t.r.includes(0) && now - (t.vacant || 0) > ROLES.empty * 1000) { this.fill(t); this.show(t); } }
    const wave = (list) => list?.forEach(([when, foes], i) => { const s = (now - t.start) / 1000 - (t.sprung.has('w' + i) ? ROLES.warn / 2 : 0); if (t.r && t.eye && s > when - ROLES.warn && !t.sprung.has(i + 1) && !t.sprung.has('w' + i)) { t.sprung.add('w' + i); this.extra(t, t.r[3]); this.all(t, { warn: foes.length }); return; } if (s > when && !t.sprung.has(i + 1)) { t.sprung.add(i + 1); this.spawn(t, foes, now); } });
    if (st.near && !t.sprung.has(0) && men.some((m) => near(st.near, m))) { t.sprung.add(0); this.spawn(t, st.foes, now); }
    if (t.car && st.k !== 'car') { const c = this.crew.cars.get(t.car), o = c && this.crew.pose(c); if (o) { t.lastCar = now; if (o.hp <= 0 || o.y < -3) return this.end(t, { lost: 'The vehicle is destroyed' }); } else if (now - t.lastCar > 9000) return this.end(t, { lost: 'You lost the vehicle' }); t.pose = o; }
    if (st.k === 'go') { if (men.length === t.who.length && men.every((m) => m.up && near(st.at, m))) return next(); }
    else if (st.k === 'pair') { t.d.on = on(st.spots); t.held = t.d.on.every(Boolean) ? t.held + dt : 0; if (t.held >= st.secs) return next(); }
    else if (st.k === 'car') { const type = TYPES.indexOf(st.type), mine = men.find((m) => { const c = this.crew.carOf(m.p); return c && c.type === type && c.s[0] === m.p.id && (!t.r || t.r[st.role] === m.p.id) && near([st.at[0], st.at[1], 14], m) && t.given === m.p.id; }); if (mine) { t.car = this.crew.carOf(mine.p).c; t.given = 0; return next(); } if (now > t.shut) { const m = men.find((q) => q.up && q.foot && (!t.r || t.r[st.role] === q.p.id) && near([st.at[0], st.at[1], 3.4], q)); if (m) { t.given = m.p.id; t.shut = now + 6000; this.tell({ t: 'team', n: t.n, car: type, at: st.at }, m.p); } } }
    else if (st.k === 'tasks') { if (now - t.changed > ROLES.code * 1000) { t.codes = [1000 + floor(random() * 9000), 0]; t.changed = now; }
      st.tasks.forEach((q, i) => { if (!this.open(t, st, i)) return; const m = men.find((o) => o.p.id === t.r[q.role]); if (q.k === 'park') { if (t.pose && hypot(t.pose.x - q.at[0], t.pose.z - q.at[1]) < q.at[2] && t.pose.speed < 1.5) this.did(t, i, t.r[q.role]); } else if (q.k === 'foes') { if (t.foes.every((f) => f.hp <= 0)) this.did(t, i, t.r[q.role]); } else if (q.k === 'hold' && m?.up && m.foot && spot(m.o, q.at, ROLES.reach)) { t.d.p[i] = Math.round(min(1, t.d.p[i] + dt / q.secs) * 100) / 100; if (t.d.p[i] >= 1) this.did(t, i, m.p.id); } }); if (t.d.did.every(Boolean)) return next(); }
    else if (st.k === 'load') { wave(st.waves); const c = this.crew.cars.get(t.car); t.d.n = c ? c.b.filter((q) => t.crates.has(q[0])).length : 0; const left = [...t.crates].filter((id) => this.crew.drops.has(id) || [...this.crew.cars.values()].some((q) => q.b.some((x) => x[0] === id)) || men.some((m) => m.p.hold?.[0] === id)).length; if (t.d.n && t.d.n >= min(st.n, left)) return next(); }
    else if (st.k === 'bring') { const o = t.pose; if (o) { st.ambush?.forEach((a, i) => { if (!t.sprung.has(i + 1) && hypot(o.x - a.near[0], o.z - a.near[1]) < a.near[2]) { t.sprung.add(i + 1); this.spawn(t, a.foes, now); } }); if (hypot(o.x - st.at[0], o.z - st.at[1]) < st.at[2] && (st.fast || o.speed < 2.5)) { if (t.r) this.extra(t, t.r[0]); if (!st.fast) t.rate *= max(.4, o.hp / 250); if (st.crates) t.rate *= max(.2, this.crew.cars.get(t.car).b.filter((q) => t.crates.has(q[0])).length / max(1, t.crates.size)); return next(); } } }
    else if (st.k === 'foes') { if ((!st.near || t.sprung.has(0)) && t.foes.every((f) => f.hp <= 0)) return next(); }
    else if (st.k === 'stay') { wave(st.waves); if (men.some((m) => m.up && near(st.at, m))) t.held += dt; t.d.p = floor(t.held / st.secs * 100); if (t.held >= st.secs) return next(); }
    else if (st.k === 'sync') { const both = on(st.spots); t.d.on = both; if (!t.d.at) { if (both.every(Boolean) && now > t.shut) { t.d.at = now + 2800; t.taps = []; } } else if ((t.taps[0] !== undefined && t.taps[1] !== undefined) || now > t.d.at + 1300) { const ok = [0, 1].every((i) => t.taps[i] !== undefined && abs(t.taps[i]) <= TEAM.tap); t.d.last = ok ? 1 : 2; t.d.r = ok ? t.d.r + 1 : max(0, t.d.r - 1); t.d.at = 0; t.shut = now + 900; if (t.d.r >= st.rounds) return next(); } }
    else if (st.k === 'code') { t.d.on = on(st.spots); }
    else if (st.k === 'mines') this.field(t, men, now, next);
    else if (st.k === 'crane') { const up = men.find((m) => m.up && m.foot && spot(m.o, YARD.cabin, 2.6)); t.d.op = up ? up.p.id : 0; }
    if (this.list.has(t.n) && t.s === MISSIONS[t.m].steps.indexOf(st)) { const eyes = /^(code|mines|tasks)$/.test(st.k) ? men.map((m) => { const x = this.secret(t, st, m.p); return x ? (x.hack ? x.show : 1) : 0; }).join() : ''; if (JSON.stringify(t.d) + t.foes.length !== was || eyes !== t.old) { this.show(t); t.old = eyes; } }
  }
  field(t, men, now, next) { // somebody drives through the mines
    for (const { p } of men) { const c = this.crew.carOf(p); if (!c || c.s[0] !== p.id || /plane|jet|heli|airliner|tank|boat/.test(TYPES[c.type])) continue; const o = this.crew.pose(c); if (!o || o.x < COURSE.x0 - 2 || o.x > COURSE.x1 + 2 || o.y > 4) continue; const [hx, hz] = SIZE[TYPES[c.type]], row = floor((COURSE.first + 4 - o.z) / COURSE.gap); if (o.z > COURSE.start[1] - 8) { t.run = 0; continue; }
      if (now > t.shut) { const i = t.mines.findIndex(([x, z]) => { const dx = x - o.x, dz = z - o.z; return abs(dx * o.fz - dz * o.fx) < hx + .15 && abs(dx * o.fx + dz * o.fz) < hz + .15; }); if (i >= 0) { t.shut = now + 2500; t.run = 0; t.d.hits = (t.d.hits || 0) + 1; t.rate = max(.5, 1 - t.d.hits * .08); this.all(t, { boom: t.mines[i], who: p.id, at: COURSE.start }); return; } }
      if (now > t.shut && row > (t.run || 0)) t.run = row > (t.run || 0) + 2 ? t.run : row; /* nobody jumps over the rows */ if (hypot(o.x - COURSE.end[0], o.z - COURSE.end[1]) < 14 && o.z < COURSE.end[1] + 6 && (t.run || 0) >= COURSE.rows - 1) return next(); }
  }
}
