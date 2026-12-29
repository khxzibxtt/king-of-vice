// The train robbery of one room. Which guards stand, whether the lock is open and which bags are gone: only this file decides.
import { METRO, TEAM } from './public/js/config.js';
import { cashAt } from './public/js/metro.js';
const { min, max, hypot, floor } = Math;

export class Heist {
  constructor(room, crew, law, rank) { Object.assign(this, { room, crew, law, rank }); this.trains = Array.from({ length: METRO.trains }, () => this.fresh()); }
  fresh() { return { until: 0, open: 0, took: 0, hp: METRO.guards.map(() => METRO.hp), crack: new Map(), bad: new Set() }; } // until: when there is money again. 0: nothing has happened yet
  row(n) { const t = this.trains[n]; return { t: 'train', n, until: t.until, open: t.open, took: t.took, hp: t.hp }; }
  show(n) { const s = JSON.stringify(this.row(n)); for (const p of this.room.values()) p.send(s); }
  hello(p) { this.trains.forEach((t, n) => { if (t.until) p.send(JSON.stringify(this.row(n))); }); }
  alarm(p, t, now) { if (!t.until) t.until = now + METRO.cool * 1000; if (!t.bad.has(p.id)) { t.bad.add(p.id); this.law.crime(p, 'bank', now); } }
  ask(p, op, a, b, now = Date.now()) { // guard: a shot hits a guard, crack: the lock (b 0: start, 1: finished), sack: take a bag. a: train * 10 + which one
    const n = floor(a / 10), i = a % 10, t = this.trains[n], me = p.pocket; if (!t || !Number.isInteger(a) || !(p.state?.[25] > 0)) return 'no'; if (me?.n !== n) return 'far';
    if (op === 'guard') { if (!(t.hp[i] > 0) || !(b > 0)) return 'no'; t.hp[i] = max(0, Math.round(t.hp[i] - min(b, TEAM.hit))); this.alarm(p, t, now); return void this.show(n); }
    if (op === 'crack') { if (t.open) return 'no'; if (me.k < 2 || me.back < 50 || me.back > 58) return 'far'; if (!b) { t.crack.set(p.id, now); this.alarm(p, t, now); return void this.show(n); } if (!(now - t.crack.get(p.id) >= METRO.lock * 1000 - 400)) return 'soon'; t.open = 1; for (const q of this.room.values()) if (q.pocket?.n === n) this.rank?.give(q, { xp: METRO.xp, why: 'Train robbed' }); return void this.show(n); }
    if (op === 'sack') { if (!t.open || !(i < METRO.bags) || t.took & 1 << i) return 'gone'; const [x, z] = cashAt[i]; if (me.k !== METRO.cash || hypot(me.x - x, me.z - z) > 2.4) return 'far'; if (p.hold) return 'full'; t.took |= 1 << i; this.alarm(p, t, now); this.crew.fill(p, METRO.bag); return void this.show(n); }
    return 'no'; }
  tick(now = Date.now()) { this.trains.forEach((t, n) => { if (t.until && now > t.until) { this.trains[n] = this.fresh(); this.show(n); } }); }
}
