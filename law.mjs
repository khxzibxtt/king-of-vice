// The police of one room: who is wanted and how badly, and how many units may be out. The players' games only drive the units this file hands out.
import { LAW } from './public/js/config.js';
const CRIMES = Object.keys(LAW.crimes), KINDS = Object.keys(LAW.units), SLOTS = 6, int = (n) => (Number.isInteger(n) ? n : -1), S = 1000;
const at = (p) => (p.state ? [p.state[17], p.state[19]] : [1e7, 1e7]), gap = (p, q) => { const a = at(p), b = at(q); return Math.hypot(a[0] - b[0], a[1] - b[1]); };

export class Law {
  constructor(room) { this.room = room; this.chases = []; this.back = new Map(); this.was = ''; } // a chase: {host: the player whose game drives the units, who: everybody they are after}
  hello(p) { p.law = { heat: 0, stars: 0, rose: 0, crime: 0, seen: 0, t: 0, chase: null }; p.units = Array(SLOTS).fill(null); p.again = 0; const b = this.back.get(p.key); this.back.delete(p.key); if (b && b.until > Date.now()) { Object.assign(p.law, b.law, { chase: null, seen: Date.now() + LAW.arrive * S }); if (p.law.stars) this.join(p); } }
  bye(p) { if (p.key && p.law?.stars) { const { heat, stars, rose } = p.law; this.back.set(p.key, { law: { heat, stars, rose }, until: Date.now() + 60 * S }); } p.units = Array(SLOTS).fill(null); this.out(p); this.show(p); }
  get all() { let n = 0; for (const p of this.room.values()) n += p.units?.filter(Boolean).length || 0; return n; }
  kind(k) { let n = 0; for (const p of this.room.values()) for (const u of p.units || []) if (u?.kind === k) n++; return n; }
  tell(p, ...m) { p.send(JSON.stringify(['l', ...m])); }

  /* ---------- wanted level ---------- */
  crime(p, name, now) {
    const l = p.law, w = LAW.crimes[name]; if (!w) return 'no'; if (!l.stars) l.heat = Math.max(0, l.heat - (now - l.t) / S * LAW.cool); l.t = now; l.crime = now; l.heat = Math.min(l.heat + w, LAW.stars[Math.min(4, l.stars)]); /* heat for more than the next star is not kept */ if (l.stars) l.seen = Math.max(l.seen, now); this.rise(p, now); this.show(); }
  rise(p, now) { const l = p.law; if (l.stars > 4 || l.heat < LAW.stars[l.stars] || now - l.rose < LAW.between[l.stars] * S || now - l.crime > LAW.fresh * S) return; l.stars++; l.rose = now; if (l.stars === 1) l.seen = now + LAW.arrive * S; if (!l.chase) this.join(p); }
  wanted(p, n, now) { const l = p.law; if (!l || l.stars >= n) return; Object.assign(l, { stars: n, heat: LAW.stars[n - 1], rose: now, crime: now, t: now, seen: now + LAW.arrive * S }); if (!l.chase) this.join(p); this.show(null, now); } // at once, without collecting heat
  join(p) { const c = this.chases.find((c) => [...c.who].some((q) => gap(p, q) < LAW.join)); if (c) c.who.add(p); else this.chases.push({ host: p, who: new Set([p]) }); p.law.chase = c || this.chases.at(-1); }
  out(p) { const l = p.law, c = l?.chase; if (!l) return; Object.assign(l, { heat: 0, stars: 0, chase: null }); if (!c) return; c.who.delete(p); if (!c.who.size) this.chases = this.chases.filter((q) => q !== c); else if (c.host === p) c.host = [...c.who][0]; }
  phase(l, now) { return now - l.seen > LAW.lose * S ? 1 : 0; } // 1: nobody sees you, the stars flash

  /* ---------- once a second ---------- */
  tick(now = Date.now()) {
    for (const p of this.room.values()) { const l = p.law; if (!l) continue; if (l.stars) this.rise(p, now); if (l.stars && now - l.seen > (LAW.lose + LAW.hide[l.stars]) * S) { this.out(p); this.tell(p, 'away'); } }
    this.split(); for (const a of this.chases) for (const b of this.chases) if (a !== b && a.who.size && b.who.size && [...a.who].some((p) => [...b.who].some((q) => gap(p, q) < LAW.join / 2))) { for (const q of b.who) { a.who.add(q); q.law.chase = a; } b.who.clear(); } this.chases = this.chases.filter((c) => c.who.size); // two crews that meet share one response
    for (const p of this.room.values()) if (p.units?.some(Boolean) && p.law.chase?.host !== p) this.send(p, p.units.map((u, k) => k)); for (const c of this.chases) this.staff(c, now); this.show(null, now);
  }
  send(p, slots) { for (const k of slots) if (p.units[k] && !p.units[k].leave) { p.units[k].leave = true; this.tell(p, 'leave', k); } }
  level(c) { return LAW.levels[Math.max(...[...c.who].map((p) => p.law.stars))]; }
  split() { for (const c of this.chases) for (const p of [...c.who]) if (p !== c.host && gap(p, c.host) > 400) { c.who.delete(p); p.law.chase = null; this.join(p); } } // far away from the others: a chase of their own
  staff(c, now) { // sends weaker units home, then hands out at most one new unit
    const h = c.host, L = this.level(c), n = {}; h.units.forEach((u, k) => { if (!u || u.leave || u.bar) return; n[u.kind] = (n[u.kind] || 0) + 1; if (n[u.kind] > (L.mix[u.kind] || 0)) { this.send(h, [k]); n[u.kind]--; } });
    if (now < h.again || h.units.filter(Boolean).length >= L.cap || this.all >= LAW.server) return; const kind = Object.keys(L.mix).find((k) => (n[k] || 0) < L.mix[k] && this.kind(k) < (LAW.units[k].world || 99)); if (!kind) return; this.give(h, kind); h.again = now + LAW.gap * S; }
  give(h, kind, bar) { const k = h.units.indexOf(null); h.units[k] = { kind, bar }; if (!bar) this.tell(h, 'go', k, KINDS.indexOf(kind)); return k; }

  /* ---------- what players ask and report ---------- */
  ask(p, op, a, b, now = Date.now()) {
    const l = p.law, c = l.chase; if (op === 'crime') return this.crime(p, CRIMES[int(a)], now);
    if (op === 'seen') { const q = this.room.get(int(a)); if (!q || !c || c.host !== p || !c.who.has(q)) return; const was = this.phase(q.law, now); q.law.seen = Math.max(q.law.seen, now); if (was) this.show(null, now); return; }
    if (op === 'lost') { const u = p.units[int(a)]; if (!u) return; p.units[a] = null; p.again = Math.max(p.again, now + (b ? LAW.again : LAW.refill) * S); return; }
    if (op === 'free') { if (!l.stars) return; if (a && now >= l.seen && now - l.seen < 1300) return 'watched'; this.out(p); this.tell(p, a ? 'paint' : 'over'); return this.show(null, now); }
    if (op === 'bar') { if (!c || c.host !== p) return; const L = this.level(c), n = p.units.filter(Boolean).length; if (!L.block || n + 2 > L.cap || this.all + 2 > LAW.server || now - (c.bar || 0) < L.block * S) return; c.bar = now; return void this.tell(p, 'bar', this.give(p, 'police', true), this.give(p, 'police', true)); }
    return 'no'; }
  rows(now) { return { t: 'law', c: this.chases.map((c) => [c.host.id, [...c.who].map((p) => [p.id, p.law.stars, this.phase(p.law, now)])]) }; }
  show(not = null, now = Date.now()) { const s = JSON.stringify(this.rows(now)); if (s === this.was) return; this.was = s; for (const p of this.room.values()) if (p !== not) p.send(s); }
}
