// The treasure of one room: where it lies, what it is worth and who gets it. Only this file decides.
import { DEEP, TYPES } from './public/js/config.js';
import { treasures, roll } from './public/js/sea.js';
import './public/js/city.js'; // puts the wrecks on the sea bed
const { hypot } = Math, SUB = TYPES.indexOf('sub');

export class Salvage {
  constructor(room, rank, random = Math.random) { Object.assign(this, { room, rank, random }); this.items = new Map(); this.later = []; this.id = 1; while (this.items.size < DEEP.loot) this.lay(); }
  lay(not) { const used = new Set([...this.items.values()].map((q) => q.spot)); used.add(not); const free = treasures.map((_, k) => k).filter((k) => !used.has(k)); this.items.set(this.id, { spot: free[Math.floor(this.random() * free.length)], kind: roll(this.random) }); this.id++; } // not: never again at once where the last one lay
  row() { return JSON.stringify({ t: 'wreck', l: [...this.items].map(([id, q]) => [id, q.spot, q.kind]) }); }
  show() { const s = this.row(); for (const p of this.room.values()) p.send(s); }
  hello(p) { p.send(this.row()); }
  ask(p, op, id, _, now = Date.now()) { // dig: pick this one up, with your hands or with the arm of a submarine
    const q = this.items.get(id), s = p.state; if (!q) return 'gone'; if (!s || !(s[25] > 0)) return 'no'; const t = treasures[q.spot], sub = s[1] && s[2] === SUB; if (s[1] && !sub) return 'no';
    const far = sub ? hypot(s[4] - t.x, s[5] - t.y, s[6] - t.z) - DEEP.arm : hypot(s[17] - t.x, s[18] - t.y, s[19] - t.z) - DEEP.hand; if (!(far <= 1.2)) return 'far'; /* 1.2: the news is a little late */ if (sub && hypot(s[11], s[12], s[13]) > DEEP.slow + 1) return 'fast';
    const k = DEEP.kinds[q.kind]; this.items.delete(id); this.later.push({ at: now + DEEP.back * 1000, not: q.spot }); this.rank.give(p, { cash: Math.round((k.pay[0] + this.random() * (k.pay[1] - k.pay[0])) / 50) * 50, xp: DEEP.xp, why: k.n, did: 'dive' }); this.show(); }
  tick(now = Date.now()) { const n = this.later.length; this.later = this.later.filter((q) => { if (now < q.at) return true; this.lay(q.not); return false; }); if (this.later.length < n) this.show(); }
}
