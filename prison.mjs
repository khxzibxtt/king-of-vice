// The prison of one room. The server counts the sentence, decides who is out, and pays the friends who help. What it looks like: public/js/prison.js
import { JAIL as J, LAW } from './public/js/config.js';
import { inside, watched } from './public/js/jail.js';
const { hypot, min, max, floor, random, round } = Math, back = new Map(); // key -> sentence of somebody who lost the connection, in any room of this server

export class Prison {
  constructor(room, crew, law, rank) { Object.assign(this, { room, crew, law, rank, open: 0, dark: 0, cut: 0, was: '', helped: new Map(), paid: new Map() }); }
  tell(p, o) { p.send(JSON.stringify({ t: 'jail', ...o })); }
  row() { return JSON.stringify({ t: 'yard', open: this.open, dark: this.dark, cut: round(this.cut * 100) / 100, who: [...this.room.values()].filter((p) => p.jail).map((p) => p.id) }); }
  show() { const r = this.row(); if (r === this.was) return; this.was = r; for (const p of this.room.values()) p.send(r); }
  mine(p, more) { const j = p.jail; this.tell(p, { left: round(j.left), at: j.at, p: round(j.p * 100) / 100, snip: p.snip ? p.snip[0] + 1 : 0, ...more }); }
  hello(p) { const key = p.code8 || p.key, b = key && back.get(key); p.snip = null; if (b) { back.delete(key); if (b.until > Date.now()) { p.jail = { ...b.jail, in: 0, since: 0, out: 0 }; this.mine(p, { put: this.cell() }); } } p.send(this.row()); this.show(); }
  bye(p) { const key = p.code8 || p.key; if (p.jail && key) back.set(key, { jail: p.jail, until: Date.now() + J.keep * 1000 }); p.jail = p.snip = null; this.show(); }
  cell() { return floor(random() * J.cells.length); }
  job(j) { let k; do k = floor(random() * J.chores.length); while (k === j.at); j.at = k; j.p = 0; }

  ask(p, op, a, _, now = Date.now()) {
    const s = p.state; if (op === 'caught') { const n = p.law?.stars; if (!n || p.jail) return 'no'; p.jail = { left: min(J.most, J.base + J.star * n), at: -1, p: 0, in: 0, since: now, out: 0 }; this.job(p.jail); p.snip = null; this.law.out(p); this.law.show(); this.mine(p, { put: this.cell(), new: 1 }); return void this.show(); }
    if (op !== 'snip') return 'no'; if (a < 0) { p.snip = null; if (p.jail) this.mine(p); return; } if (!s || s[1] || !(s[25] > 0)) return 'no'; if (![...this.room.values()].some((q) => q.jail)) return 'empty'; if (a ? this.dark > now : this.open > now) return 'done';
    const at = this.spot(p, a); if (!at || hypot(s[17] - at[0], s[19] - at[1]) > J.reach) return 'far'; p.snip = [a ? 1 : 0, 0]; if (p.jail) this.mine(p); }
  spot(p, a) { return a ? (p.jail ? null : J.box) : p.jail ? J.fence.in : J.fence.out; } // where you stand for it
  pull(p, now) { this.open = now + J.open * 1000; this.cut = 0; for (const q of this.room.values()) if (q.snip && !q.snip[0]) q.snip = null; if (!p.jail) this.thank(p, now); this.show(); }
  thank(p, now) { this.helped.set(p.id, now); this.law.wanted(p, 1, now); }
  free(p, how, now) { p.jail = p.snip = null; if (how === 'out') { this.law.wanted(p, J.stars, now); const s = p.state; for (const [id, t] of this.helped) { const q = this.room.get(id); if (!q || q === p || now - t > J.open * 1000 + 6e4) continue; const key = q.key || q.id; if (now - (this.paid.get(key) ?? -1e9) < J.keep * 1000) continue; this.paid.set(key, now); this.rank?.give(q, { cash: J.pay, xp: J.xp, why: 'Prison break' }); } } this.tell(p, { free: how }); this.show(); }

  tick(now = Date.now()) {
    const dt = min(1, (now - (this.ran || now)) / 1000); this.ran = now; let any = false;
    for (const p of this.room.values()) {
      const s = p.state, j = p.jail; if (p.snip) this.snip(p, s, now, dt); if (!j) continue; any = true; const o = this.crew.where(p); if (!o || !(s?.[25] > 0)) continue; if (!j.since) j.since = now;
      if (inside(o.x, o.z, .8)) { j.in = 1; j.out = 0; } else if (j.in || now - j.since > 25000) { j.out += dt; if (j.out > 1) { this.free(p, 'out', now); continue; } } // 25 s: you never came. That is running away too
      j.left -= dt; const [x, z] = J.chores[j.at]; if (j.in && !p.snip && hypot(o.x - x, o.z - z) < 1.7 && !s[1]) { j.p += dt / J.chore.secs; if (j.p >= 1) { j.left -= J.chore.off; this.job(j); this.mine(p, { work: 1 }); } else this.mine(p); }
      if (j.left <= 0) { this.free(p, 'served', now); continue; } if (now - (j.told || 0) > 1000) { j.told = now; this.mine(p); } }
    if (any && this.open < now) for (const c of this.crew.cars.values()) { const o = c.h && this.crew.pose(c), f = J.fence; if (o && o.speed > J.ram && o.x > f.x0 - .5 && o.x < f.x1 + .5 && Math.abs(o.z - J.z1) < 6.5) { const p = this.room.get(c.h); this.pull(p, now); for (const q of this.room.values()) this.tell(q, { crash: 1 }); break; } }
    if (!any && this.cut) this.cut = 0; this.show();
  }
  snip(p, s, now, dt) { // cutting the fence, or switching the camera off
    const [a] = p.snip, at = this.spot(p, a); if (!at || !s || s[1] || !(s[25] > 0) || hypot(s[17] - at[0], s[19] - at[1]) > J.reach + .4 || (a ? this.dark : this.open) > now) { p.snip = null; if (p.jail) this.mine(p); return; }
    if (a) { p.snip[1] += dt / J.power; if (p.snip[1] >= 1) { p.snip = null; this.dark = now + J.dark * 1000; this.thank(p, now); this.show(); } return; }
    if (p.jail && this.dark < now && watched(now)) { p.snip = null; this.cut = max(0, this.cut - J.loses); p.jail.left = min(J.most, p.jail.left + J.seen); this.mine(p, { seen: J.seen }); return this.show(); }
    this.cut += dt / (p.jail ? J.slow : J.quick); if (this.cut >= 1) this.pull(p, now); }
}
