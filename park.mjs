// Who sits where on the rides of one room. The rides themselves follow the clock (public/js/fair.js), so only the seats are kept here.
import { FAIR, LEAP, AIR, TYPES } from './public/js/config.js';
import { LIP } from './public/js/east.js';
import { UNITS, pose } from './public/js/fair.js';
import './public/js/city.js'; // puts the cable cars on the mountain
const { hypot, floor } = Math, SLED = TYPES.indexOf('sled'), NAME = { coaster: 'Roller coaster', wheel: 'Big wheel', cable: 'Cable car' };

export class Park {
  constructor(room, rank) { Object.assign(this, { room, rank }); this.seats = new Map(); this.paid = new Map(); this.o = {}; } // seats: unit * 4 + seat -> {id, lap, at}
  row() { return JSON.stringify({ t: 'fair', s: [...this.seats].map(([k, q]) => [k, q.id]) }); }
  show() { const s = this.row(); for (const p of this.room.values()) p.send(s); }
  hello(p) { p.send(this.row()); }
  of(p) { for (const [k, q] of this.seats) if (q.id === p.id) return k; return -1; }
  off(p) { const k = this.of(p); if (k >= 0) { this.seats.delete(k); this.show(); } return k; }
  bye(p) { this.off(p); }
  ask(p, op, a, _, now = Date.now()) { // board: sit down on seat a. alight: get out
    if (op === 'alight') return void this.off(p);
    const s = p.state; if (op === 'leap') { // a sledge has landed: the server saw it at the edge and measures itself
      if (!s?.[1] || s[2] !== SLED || !(now - p.lip < LEAP.air * 1000)) return 'no'; const d = (s[4] - LIP.x) * LIP.dx + (s[6] - LIP.z) * LIP.dz, off = Math.abs((s[4] - LIP.x) * LIP.dz - (s[6] - LIP.z) * LIP.dx); p.lip = 0; if (!(d > 4) || off > d) return 'no';
      const m = Math.round(Math.min(d, LEAP.most) * 10) / 10, best = m > (this.best?.m || 0); if (best) this.best = { m, n: p.meta?.n }; const own = p.far = Math.max(p.far || 0, m); this.rank?.give(p, { cash: Math.round(m * LEAP.pay), xp: LEAP.xp, why: 'Sledge jump' }); const t = JSON.stringify({ t: 'fair', leap: [p.id, p.meta?.n, m, best ? 1 : 0, this.best.n, this.best.m, own] }); for (const q of this.room.values()) q.send(t); return; }
    if (op === 'land') { // down with a parachute on target a: the server knows how far you came down and measures where you stand
      const f = p.fly, q = AIR.targets[a]; if (!f || !q || !s || s[1] || f.top - s[18] < AIR.drop || now - f.chute > 2500) return 'no'; const d = hypot(s[17] - q[1], s[19] - q[2]); p.fly = null; if (d > AIR.ring + 1) return 'no'; const pts = Math.max(10, Math.round(100 - 90 * Math.max(0, d - .6) / AIR.ring)), best = pts > (this.top || 0); if (best) this.top = pts;
      this.rank?.give(p, { cash: pts * AIR.pay, xp: AIR.xp, why: 'Landing: ' + q[0] }); const t = JSON.stringify({ t: 'fair', land: [p.id, p.meta?.n, pts, Math.round(d * 10) / 10, best ? 1 : 0] }); for (const o of this.room.values()) o.send(t); return; }
    const u = UNITS[floor(a / 4)]; if (!Number.isInteger(a) || !u || !s || s[1] || !(s[25] > 0)) return 'no'; if (this.seats.has(a)) return this.seats.get(a).id === p.id ? undefined : 'taken'; const o = pose(floor(a / 4), now / 1000, this.o);
    if (!o.open || (u.kind === 'coaster' && o.left < FAIR.shut)) return 'shut'; if (hypot(s[17] - o.x, s[18] - o.y, s[19] - o.z) > FAIR.near + 2) return 'far';
    this.off(p); this.seats.set(a, { id: p.id, lap: o.lap, from: o.end }); this.show(); }
  tick(now = Date.now()) { // the ride is over: everybody out, and XP once in a while
    for (const p of this.room.values()) { const s = p.state; if (s?.[1] && s[2] === SLED && hypot(s[4] - LIP.x, s[6] - LIP.z) < 9 && hypot(s[11], s[13]) > 4) p.lip = now; }
    for (const p of this.room.values()) { const s = p.state, a = s && !s[1] ? s[21] : 0; if (a > 21 && a < 25) { const f = p.fly ||= { top: s[18], chute: 0, t: now }; f.top = Math.max(f.top, s[18]); f.t = now; if (a === 24) f.chute = now; } else if (p.fly && now - p.fly.t > 1500) p.fly = null; }
    let news = false; for (const [k, q] of this.seats) { const p = this.room.get(q.id), u = UNITS[floor(k / 4)], o = pose(floor(k / 4), now / 1000, this.o); if (!p || !(p.state?.[25] > 0) || p.state[1]) { this.seats.delete(k); news = true; continue; }
      if (!o.open || o.lap < q.lap + (u.kind === 'wheel' ? FAIR.turns : 1)) continue; this.seats.delete(k); news = true; const key = p.key ?? p.id; if (now - (this.paid.get(key) || 0) > FAIR.wait * 1000) { this.paid.set(key, now); this.rank?.give(p, { xp: FAIR.xp, why: NAME[u.kind] }); } }
    if (news) this.show(); }
}
