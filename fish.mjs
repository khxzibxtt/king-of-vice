// Fishing: the server checks the place, chooses the fish, works out the line and pays. Your screen shows the same line with the same numbers (public/js/fishes.js).
import { water, chances, pick, weight, run, FISH } from './public/js/fishes.js';
import { TYPES } from './public/js/config.js';
const { hypot, random, max, round } = Math, BOATS = ['boat'];

export class Fishing {
  constructor(room, crew, rank) { Object.assign(this, { room, crew, rank, list: new Map() }); } // player -> {st: 0 waiting 1 bites 2 on the line, x, z: the float}
  row(id, q) { return JSON.stringify({ t: 'fish', id, st: q ? q.st : -1, ...(q && { x: round(q.x * 10) / 10, z: round(q.z * 10) / 10 }) }); }
  show(id, q) { const r = this.row(id, q); for (const p of this.room.values()) p.send(r); }
  mine(p, o) { p.send(JSON.stringify({ t: 'fish', me: 1, ...o })); }
  log(p) { return this.rank.of(p).fish || {}; }
  hello(p) { for (const [id, q] of this.list) p.send(this.row(id, q)); this.mine(p, { log: this.log(p) }); }
  bye(p) { if (this.list.delete(p.id)) this.show(p.id); }
  stop(p, why) { if (!this.list.delete(p.id)) return; this.show(p.id); this.mine(p, { over: why || 1 }); }
  where(p) { const s = p.state, c = this.crew.carOf(p), o = this.crew.where(p); if (!s || !o || !(s[25] > 0)) return null; if (c) return BOATS.includes(TYPES[c.type]) && o.speed < FISH.still ? { x: o.x, z: o.z, yaw: Math.atan2(o.fx, o.fz), boat: 1 } : null; return s[1] || s[18] > FISH.high || s[18] < -1.2 ? null : { x: o.x, z: o.z, yaw: s[20] || 0 }; }

  ask(p, op, a, _, now = Date.now()) {
    const q = this.list.get(p.id); if (op === 'pack') return void this.stop(p);
    if (op === 'cast') { if (q) return 'no'; const o = this.where(p); if (!o || p.jail) return 'no'; const w = water(o.x, o.z, o.yaw, o.boat); if (!w) return 'dry'; const n = { st: 0, x: w.x, z: w.z, from: [o.x, o.z], kind: w.kind, bite: now + (FISH.wait[0] + random() * (FISH.wait[1] - FISH.wait[0])) * 1000 }; this.list.set(p.id, n); this.show(p.id, n); return; }
    if (!q) return 'no'; if (op === 'strike') { if (q.st === 2) return; if (q.st !== 1) return void this.stop(p, 'early'); const f = FISH.list[q.k]; q.st = 2; q.t0 = now; Object.assign(q, { seed: Math.floor(random() * 9999), power: f.power, t: 0, near: .3, tight: 0, hold: 0 }); this.show(p.id, q); return void this.line(p, q); }
    if (op === 'reel') { if (q.st !== 2) return 'no'; run(q, (now - q.t0) / 1000); q.hold = a ? 1 : 0; if (!this.done(p, q)) this.line(p, q); return; } return 'no'; }
  line(p, q) { this.mine(p, { line: [q.seed, q.power, q.t0, q.t, round(q.near * 1e3) / 1e3, round(q.tight * 1e3) / 1e3, q.hold] }); }
  done(p, q) {
    if (!q.end) return false; if (q.end !== 'in') { this.stop(p, q.end); return true; } const f = FISH.list[q.k], r = FISH.rare[f.rare], cash = round(q.kg * f.price), log = (this.rank.of(p).fish ||= {}), old = log[q.k], best = !old || q.kg > old[1]; log[q.k] = [(old?.[0] || 0) + 1, max(old?.[1] || 0, q.kg)];
    this.list.delete(p.id); this.show(p.id); this.mine(p, { got: [q.k, q.kg, cash, old ? 0 : 1, best ? 1 : 0], log }); this.rank.give(p, { cash, xp: r.xp, why: f.name, did: 'fish' }); if (f.rare >= FISH.news) { const t = JSON.stringify({ t: 'fish', news: [p.id, p.meta?.n, q.k, q.kg] }); for (const o of this.room.values()) if (o !== p) o.send(t); } return true; }

  tick(now = Date.now()) {
    for (const [id, q] of [...this.list]) { const p = this.room.get(id), o = p && this.where(p); if (!p) { this.list.delete(id); continue; } if (!o || hypot(o.x - q.from[0], o.z - q.from[1]) > (o.boat ? 12 : 2.5)) { this.stop(p, 'left'); continue; }
      if (q.st === 0 && now >= q.bite) { q.st = 1; q.k = pick(chances(q.kind, now / 1000), random()); q.kg = weight(q.k, random()); q.until = now + FISH.hook * 1000; this.show(id, q); this.mine(p, { bite: q.until }); } else if (q.st === 1 && now > q.until + 400) this.stop(p, 'late'); else if (q.st === 2) { run(q, (now - q.t0) / 1000); this.done(p, q); } }
  }
}
