// Spy photos: the server picks the target, knows where they walk, what they see and hear, scores the photo and pays. What it looks like: public/js/spy.js
import { whereIs, notice, score, SPY } from './public/js/target.js';
import * as C from './public/js/city.js';
const { hypot, max, min, round, floor, random } = Math;

export class Spy {
  constructor(room, crew, rank) { Object.assign(this, { room, crew, rank, o: {} }); this.rest = new Map(); }
  tell(p, o) { p.send(JSON.stringify({ t: 'spy', ...o })); }
  row(p) { const q = p.spy; this.tell(p, { b: q.b, from: q.from, who: q.who, alert: round(q.alert * 100) / 100, left: q.left }); }
  me(p) { const s = p.state, o = this.crew.where(p); return s && o && { x: o.x, y: o.y, z: o.z, speed: s[1] ? hypot(s[11], s[13]) + 2 : s[22] || 0, low: s[1] ? 0 : /* the pose the others see */ SPY.crouch.includes(s[21]) ? 1 : SPY.lie.includes(s[21]) ? 2 : 0 }; }
  stop(p, more = {}) { p.spy = null; this.tell(p, { gone: 1, ...more }); }
  bye(p) { p.spy = null; }

  ask(p, op, a, b, now = Date.now()) {
    if (op === 'spy') { // 1: a new target, 0: stop
      if (!a) return void (p.spy && this.stop(p)); const key = p.key || p.id, m = this.me(p); if (!m || !(p.state[25] > 0) || p.team?.on || p.jail) return 'no'; if (now - (this.rest.get(key) ?? -1e9) < SPY.rest * 1000) return 'rest';
      const far = C.blocks.map((q, k) => [k, hypot(q.cx - m.x, q.cz - m.z)]).sort((x, y) => x[1] - y[1]), fit = far.filter((q) => q[1] > SPY.near && q[1] < SPY.far), [k] = fit.length ? fit[floor(random() * fit.length)] : far[floor(random() * 6)];
      p.spy = { b: k, from: now - floor(random() * 6e4), who: floor(random() * SPY.names.length), alert: 0, left: SPY.tries, t: now }; return void this.row(p); }
    const q = p.spy; if (op !== 'snap') return 'no'; if (!q) return; const lens = b % 10, down = floor(b / 10) / 1000 - 1.5; if (!(lens >= 1 && lens <= SPY.lens) || !(Math.abs(down) < 1.4) || now - (q.shot || 0) < 900) return 'no'; q.shot = now; const m = this.me(p); if (!m) return 'no';
    const r = score(whereIs(q.b, q.from, now, this.o), m, a, down, lens, q.alert); if (!r) return void this.tell(p, { miss: 1 }); const sum = r.far + r.focus + r.frame + r.hidden; if (sum < SPY.enough) { q.left--; if (!q.left) { this.rest.set(p.key || p.id, now); return void this.stop(p, { r, sum, over: 1 }); } this.tell(p, { r, sum, left: q.left }); return; }
    this.rest.set(p.key || p.id, now); const cash = sum * SPY.pay; this.stop(p, { r, sum, cash }); this.rank?.give(p, { cash, xp: SPY.xp, why: 'Spy photo' }); }

  tick(now = Date.now()) {
    for (const p of this.room.values()) { const q = p.spy; if (!q) continue; if (!(p.state?.[25] > 0) || p.team?.on || p.jail) { this.stop(p); continue; } const m = this.me(p); if (!m) continue; const dt = min(1, (now - q.t) / 1000), was = q.alert; q.t = now;
      if (hypot(m.x - C.blocks[q.b].cx, m.z - C.blocks[q.b].cz) < 160) q.alert = max(0, min(1, q.alert + notice(whereIs(q.b, q.from, now, this.o), m, dt))); if (q.alert >= 1) { this.rest.set(p.key || p.id, now); this.stop(p, { seen: 1 }); } else if (Math.abs(q.alert - (q.told ?? 0)) > .04 || (!q.alert && was)) { q.told = q.alert; this.row(p); } }
  }
}
