// XP, levels and rewards. Kept next to the saved game, where the game itself cannot write, so nobody can make up a level.
// Every reward has its own number and waits in `due` until the saved game says that it arrived (data.paid): so it comes exactly once, also after a lost connection.
import { LEVEL, TASKS, levelOf, prizesOf } from './public/js/config.js';
import { hash } from './public/js/hours.js';
import { days } from './drift.mjs';
const pick = (kind, when) => { const l = TASKS[kind], a = Math.floor(hash(when * 3 + 1) * l.length); let b = Math.floor(hash(when * 7 + 2) * (l.length - 1)); if (b >= a) b++; const m = TASKS[kind + 'Mates']; return [l[a], l[b], m[when % m.length]]; }; // the same for everybody
export const tasksOf = (now) => days(now).slice(0, 2).map((d, k) => pick(k ? 'week' : 'day', d));
const fresh = () => ({ x: 0, got: 1, on: 0, id: 0, due: [] }); // got: the last level that paid its prize, on: code for the top level, id: the last reward's number

export class Rank {
  constructor(saves, write) { this.saves = saves; this.write = write; }
  of(p) { // players without a saved game keep it in memory until they have one
    const s = this.saves.get(p.code8); if (!s) return (p.rank ||= fresh()); const r = (s.rank ||= fresh());
    if (p.rank) { const g = p.rank; p.rank = null; g.due = g.due.filter((d) => d[0] > (+s.data.paid || 0)); if (r.x || r.id) { r.x += g.x; for (const d of g.due) if (!d[4]) this.owe(r, d[1], d[2], d[3]); this.climb(r); } else Object.assign(r, g); this.write(); } /* what they already got is not paid again */ r.id = Math.max(r.id, Math.min(+s.data?.paid || 0, Date.now() + 864e5)); return r;
  }
  owe(r, kind, what, why, level = 0) { r.id = Math.max(Date.now(), r.id + 1); r.due.push([r.id, kind, what, why, level]); } // shortcut: a guest's list only gets shorter once they have a saved game, which happens within 8 seconds
  climb(r) { if (r.on) return; for (const top = levelOf(r.x).l; r.got < top;) { r.got++; for (const [kind, what, name] of prizesOf(r.got)) if (kind !== 'off') this.owe(r, kind, what, name || `Level ${r.got} prize`, r.got); } } // while the top level code is on, real prizes wait
  tasks(r, now = Date.now()) { days(now).slice(0, 2).forEach((d, k) => { const t = (r.tk ||= [])[k]; if (t?.[0] !== d) r.tk[k] = [d, [0, 0, 0], 0]; }); return r.tk; } // [which day or week, how far, what was collected (bits)]
  did(p, k, n = 1, now = Date.now()) { const r = this.of(p), tk = this.tasks(r, now); tasksOf(now).forEach((l, w) => l.forEach((t, i) => { if (t[0] === k) tk[w][1][i] = Math.min(t[1], tk[w][1][i] + n); })); }
  claim(p, a, now = Date.now()) { const w = a > 2 ? 1 : 0, i = a - w * 3, t = tasksOf(now)[w]?.[i], q = this.tasks(this.of(p), now)[w]; if (!t || q[1][i] < t[1] || q[2] >> i & 1) return 'no'; q[2] |= 1 << i; const [cash, xp] = TASKS.prize[w ? 'week' : 'day']; this.give(p, { cash, xp, why: t[2] }); } // once for everybody, also after a restart
  give(p, { xp = 0, cash = 0, why = '', did }) { const r = this.of(p); if (did) this.did(p, did); r.x += Math.max(0, Math.round(xp)); if (cash > 0) this.owe(r, 'cash', Math.round(cash), why); this.climb(r); this.write(); this.tell(p, xp, why); }
  tell(p, plus = 0, why = '') { const r = this.of(p); p.send(JSON.stringify({ t: 'rank', x: r.x, on: r.on, due: r.due, tk: this.tasks(r).map((q, w) => tasksOf(Date.now())[w].map((t, i) => [t[2], t[1], q[1][i], q[2] >> i & 1])), ...(plus && { plus, why }) })); }
  top(p) { const r = this.of(p); r.on = r.on ? 0 : 1; this.climb(r); this.write(); this.tell(p); } // the real XP is never touched, so there is nothing to put back
  arrived(s) { const n = +s.data.paid || 0; if (s.rank) s.rank.id = Math.max(s.rank.id, Math.min(n, Date.now() + 864e5)); /* also when the computer's clock was set back: the next reward has a higher number */ if (s.rank?.due.length) s.rank.due = s.rank.due.filter((d) => d[0] > n); }
  feat(p, k, now = Date.now()) { const f = LEVEL.feats[k]; if (!f) return 'no'; const last = (p.feats ||= []); if (now - (last[k] ?? -1e12) < f[2] * 1000) return 'soon'; last[k] = now; this.give(p, { xp: f[1], why: f[0], did: ['race', 'jump', 'shop', 'bank'][k] }); }
}
