// The drift contest: the server measures the slides itself from where the car really went, so nobody can send a score. What it looks like: public/js/drift.js
import { DRIFT, TYPES } from './public/js/config.js';
import * as C from './public/js/city.js';
const { hypot, atan2, sin, cos, abs, min, max, round, floor, PI } = Math, wrap = (a) => atan2(sin(a), cos(a)), g = C.newGround(), DAY = 864e5;
export const days = (now) => [floor(now / DAY), floor((now / DAY + 3) / 7), 0]; // today, this week (from Monday), for ever
export const zoneAt = (x, z, more = 0) => DRIFT.zones.findIndex((q) => x > q.x0 - more && x < q.x1 + more && z > q.z0 - more && z < q.z1 + more);
export const times = (len) => min(DRIFT.most, 1 + floor(len / DRIFT.step) * .5); // the longer the slide, the more it counts

export class Drift {
  constructor(room, crew, rank) { Object.assign(this, { room, crew, rank, runs: new Map() }); }
  tell(p, o) { p.send(JSON.stringify({ t: 'drift', ...o })); }
  bye(p) { this.runs.delete(p.id); }
  fit(p) { const s = p.state, c = this.crew.carOf(p); return s && s[1] && s[25] > 0 && !p.team?.on && !p.jail && c && c.s[0] === p.id && DRIFT.cars.includes(TYPES[s[2]]) ? c : null; } // the driver of a car that may take part

  ask(p, op, a, _, now = Date.now()) {
    if (op === 'tops') return void this.tell(p, { tops: this.tops(now) }); if (op !== 'slide') return 'no'; const r = this.runs.get(p.id); if (!a) return void (r && this.end(p, r, 'stop', now)); if (r) return;
    const s = p.state, z = this.fit(p) ? zoneAt(s[4], s[6]) : -1; if (z < 0) return 'no'; if (now - (p.slid || 0) < DRIFT.rest * 1000) return 'soon';
    this.runs.set(p.id, { z, until: now + DRIFT.time * 1000, sum: 0, base: 0, len: 0, calm: 0, at: now, x: s[4], y: s[5], z0: s[6], hp: s[27], v: 0, far: 0, sec: now, out: 0, told: 0 }); this.tell(p, { go: z, until: now + DRIFT.time * 1000 }); }

  feed(p, now = Date.now()) { // every time a player's position arrives
    const r = this.runs.get(p.id); if (!r) return; const s = p.state, dt = (now - r.at) / 1000; if (dt < .03) return; if (!this.fit(p)) return this.end(p, r, 'car', now);
    const dx = s[4] - r.x, dz = s[6] - r.z0, d = hypot(dx, dz), v = d / dt; r.far += d; if (now - r.sec > 1500) { r.far = d; r.sec = now; } if (r.far > DRIFT.fastest * 1.5) return this.end(p, r, 'odd', now); // nobody jumps from place to place
    const [qx, qy, qz, qw] = s.slice(7, 11), head = atan2(2 * (qx * qz + qy * qw), 1 - 2 * (qx * qx + qy * qy)), said = hypot(s[11], s[13]), y = C.ground(s[4], s[6], s[5] + 1, g).y, low = s[5] - y < 2.2, angle = d > .15 ? abs(wrap(atan2(dx, dz) - head)) : 0;
    if ((s[27] < r.hp - .5) || r.v - said > DRIFT.crash) { if (r.base > 60) this.tell(p, { crash: round(r.base * times(r.len)) }); r.base = r.len = 0; } // bumped into something: the running slide is lost
    r.hp = s[27]; r.v = said; r.at = now; r.x = s[4]; r.y = s[5]; r.z0 = s[6]; if (now > r.until) return this.end(p, r, 'time', now);
    const isIn = zoneAt(s[4], s[6], 4) === r.z; r.out = isIn ? 0 : r.out + dt; if (r.out > DRIFT.away) return this.end(p, r, 'zone', now);
    if (isIn && low && angle > DRIFT.least && angle < DRIFT.spin && said > DRIFT.slow && v < DRIFT.fastest) { const m = min(d, DRIFT.fast * dt, said * dt * 1.6); r.base += m * min(angle, DRIFT.full) * DRIFT.points; r.len += m; r.calm = 0; } else if (r.base && (r.calm += dt) > DRIFT.calm) this.bank(p, r);
    if (now - r.told > 200) { r.told = now; this.row(p, r); } }
  bank(p, r) { const n = round(r.base * times(r.len)); if (n > 0) { r.sum += n; if (n > 100) this.tell(p, { bank: n }); } r.base = r.len = r.calm = 0; }
  row(p, r) { const t = JSON.stringify({ t: 'drift', id: p.id, sum: r.sum, run: round(r.base), x: times(r.len), until: r.until }); for (const q of this.room.values()) q.send(t); }
  tick(now = Date.now()) { for (const [id, r] of [...this.runs]) { const p = this.room.get(id); if (!p) this.runs.delete(id); else if (now > r.until + 300 || now - r.at > 5000) this.end(p, r, 'time', now); } }

  end(p, r, why, now) {
    this.bank(p, r); this.runs.delete(p.id); const gone = JSON.stringify({ t: 'drift', id: p.id, off: 1 }); for (const q of this.room.values()) q.send(gone); if (why === 'odd') return void this.tell(p, { end: 0, why }); p.slid = now;
    const n = r.sum, D = days(now), my = (this.rank.of(p).drift ||= [[0, 0], [0, 0], [0, 0]]), lead = this.tops(now)[0][0]?.[1] || 0, best = n > my[2][1]; D.forEach((d, k) => { if (my[k][0] !== d) my[k] = [d, 0]; if (n > my[k][1]) my[k][1] = n; });
    const cash = min(DRIFT.top, round(n * DRIFT.pay)); this.tell(p, { end: n, why, best, cash }); if (n > DRIFT.enough) { this.rank.give(p, { cash, xp: min(DRIFT.xp, 10 + round(n / 100)), why: 'Drift run', did: cash > 0 ? 'drift' : '' }); if (n > lead) { const t = JSON.stringify({ t: 'drift', lead: [p.id, p.meta?.n, n] }); for (const q of this.room.values()) q.send(t); } } }
  tops(now = Date.now()) { // [today, this week, all time], each a list of [name, points]
    const all = [...this.rank.saves.values()].filter((s) => s.rank?.drift).map((s) => [s.data?.name || 'Player', s.rank.drift]); for (const p of this.room.values()) if (p.rank?.drift) all.push([p.meta?.n || 'Player', p.rank.drift]); // guests without a saved game
    return days(now).map((d, k) => all.filter((q) => q[1][k][0] === d && q[1][k][1] > 0).map((q) => [q[0], q[1][k][1]]).sort((a, b) => b[1] - a[1]).slice(0, DRIFT.places)); }
}
