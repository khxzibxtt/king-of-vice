// The drift contest on your screen: start button, points, and the boards in the phone. The server measures the points: drift.mjs
import { DRIFT } from './config.js';
import { usd } from './jobs.js';
const { hypot, round } = Math, $ = (id) => document.getElementById(id), num = (n) => n.toLocaleString('en-US'), KIND = 'drift', WHY = { stop: 'You stopped', car: 'You left your car', zone: 'You left the drift zone', time: 'Time is up' };

export class DriftRun {
  constructor(on) { Object.assign(this, on); this.r = null; this.others = new Map(); this.tops = [[], [], []]; this.tab = 0; } // on: {G, net(), say, sound, jobs, free(), mark(place)}
  get ok() { const { G } = this; return G.driving && DRIFT.cars.includes(G.v.type) && !G.v.soar; }
  zone(more = 0) { const { x, z } = this.G.v; return DRIFT.zones.findIndex((q) => x > q.x0 - more && x < q.x1 + more && z > q.z0 - more && z < q.z1 + more); }
  offers() { return !this.r && this.ok && this.free() && hypot(this.G.v.vx, this.G.v.vz) < 7 && this.zone() >= 0 ? [{ t: 'START DRIFT RUN', act: () => this.net().ask('slide', 1) }] : []; }
  heard(m) {
    if (m.t === 'w') { this.done(); this.others.clear(); return; } if (m[0] === 'n' && m[1] === 'slide') return this.say(m[2] === 'soon' ? 'Let your tyres cool down for a few seconds' : 'Drive a car into a drift zone first', 2200); if (m.t !== 'drift') return; const { G } = this;
    if (m.tops) { this.tops = m.tops; this.board(); return; } if (m.go !== undefined) { this.jobs.stop(); this.r = { z: m.go, until: m.until, sum: 0, run: 0, x: 1, old: G.v.drift }; G.v.drift = true; this.sound.win(); this.say(`Go! ${DRIFT.time} seconds. Slide with the DRIFT button. Longer slides count more. Do not hit anything`, 4600); return; }
    if (m.id !== undefined) { if (m.id === this.net().id) { if (this.r && !m.off) Object.assign(this.r, { sum: m.sum, run: m.run, x: m.x }); } else if (m.off) this.others.delete(m.id); else this.others.set(m.id, m.sum + round(m.run * m.x)); return; }
    if (m.lead) return m.lead[0] === this.net().id ? null : this.say(`${m.lead[1]} leads the drift board today: ${num(m.lead[2])} points`, 4600); if (m.bank) { this.sound.ping(1); return this.flash('+' + num(m.bank), 'good'); } if (m.crash) { this.sound.thud(.5); return this.flash(`Crash! ${num(m.crash)} lost`, 'bad'); }
    if (m.end !== undefined) { this.done(); if (m.why === 'odd') return this.say('That run did not count', 2600); this.say(`${WHY[m.why]}. ${num(m.end)} points${m.best && m.end ? ', your best ever' : ''}${m.cash && m.end > DRIFT.enough ? '. ' + usd(m.cash) : ''}`, 5200); if (m.best && m.end) this.sound.win(); } }
  done() { if (!this.r) return; this.G.v.drift = this.r.old; this.r = null; $('combo').textContent = ''; if (this.jobs.job?.kind === KIND) this.jobs.stop(); }
  stop() { this.net().ask('slide', 0); }
  flash(text, how) { const e = $('combo'); e.textContent = text; e.className = how; this.hold = 1.1; }
  update(dt) {
    const { r, jobs } = this; if (this.hold > 0) this.hold -= dt; if (!r) { if (this.hold <= 0 && $('combo').textContent) $('combo').textContent = ''; return; } if (jobs.job && jobs.job.kind !== KIND) { this.stop(); return void this.done(); }
    const j = jobs.job ||= { kind: KIND }, isIn = this.zone(4) === r.z, top = [...this.others].map(([id, n]) => `${this.G.friends.get(id)?.p.meta.n || 'Friend'} ${num(n)}`)[0]; j.time = Math.max(0, (r.until - this.net().now()) / 1000); j.text = isIn ? `Drift points: ${num(r.sum)}` : 'Go back to the drift zone!'; j.info = top || '';
    if (!(this.hold > 0)) { const e = $('combo'), t = r.run > 20 ? `${num(r.run)} × ${r.x}` : ''; if (e.textContent !== t) { e.className = ''; e.textContent = t; } } }
  board() { const make = (tag, text, cls) => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; return e; }, l = this.tops[this.tab], tabs = make('div', '', 'acts'); ['Today', 'This week', 'All time'].forEach((n, k) => { const b = make('button', n, k === this.tab ? 'on' : ''); b.type = 'button'; b.onclick = () => { this.tab = k; this.board(); }; tabs.append(b); });
    const go = DRIFT.zones.map((q) => { const b = make('button', '', ''); b.type = 'button'; b.append(make('b', q.name), make('span', 'Show the way')); b.onclick = () => this.mark({ x: (q.x0 + q.x1) / 2, z: (q.z0 + q.z1) / 2, name: 'Drift zone: ' + q.name }); return b; });
    $('drifts').replaceChildren(...go, tabs, ...(l.length ? l.map((q, k) => { const d = make('p', '', 'place'); d.append(make('b', `${k + 1}. ${q[0]}`), make('span', num(q[1]))); return d; }) : [make('p', 'No runs yet. Be the first!')])); }
  fill() { this.net().ask('tops'); this.board(); }
}
