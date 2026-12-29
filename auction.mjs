// The car auction: one for the whole server, at fixed times. The server keeps the bids, gives money back and hands over the car. The page and the stage: public/js/auction.js
// A bid's money leaves the player's game first and is written down there with a number. The server says yes or no to that number exactly once, so no money gets lost or doubled when a connection breaks.
import { AUCTION, lotAt, stepOf } from './public/js/config.js';
const { max, min, floor } = Math, EVERY = AUCTION.every * 1000;

export class Auction {
  constructor(rank, rooms, now = Date.now()) { Object.assign(this, { rank, rooms }); this.n = floor(now / EVERY); this.high = null; this.ends = this.n * EVERY + AUCTION.time * 1000; this.over = now > this.ends; this.told = -1;
    let any = false; for (const s of rank.saves.values()) if (s.rank?.held) { any = true; this.back(s.rank, 'Auction stopped, money back'); } if (any) rank.write(); } // the server was restarted in the middle of an auction
  get start() { return this.n * EVERY; } get lot() { return lotAt(this.n); } get least() { return this.high ? this.high.sum + stepOf(this.high.sum) : this.lot.start; }
  *all() { for (const room of this.rooms.values()) yield* room.values(); }
  who(code) { for (const p of this.all()) if (p.code8 === code) return p; }
  row(p) { p.send(JSON.stringify({ t: 'auction', n: this.n, ends: this.ends, over: this.over ? 1 : 0, least: this.least, seen: this.rank.saves.get(p.code8)?.rank?.bid?.[1] || 0, high: this.high && [this.high.name, this.high.sum, this.high.code === p.code8 ? 1 : 0] })); }
  show() { for (const p of this.all()) this.row(p); }
  tell(p, o) { p.send(JSON.stringify({ t: 'auction', ...o })); }
  back(r, why) { const n = r.held; r.held = 0; if (n > 0) this.rank.owe(r, 'cash', n, why); }
  hello(p) { this.row(p); }

  ask(p, op, a, b, now = Date.now()) {
    const save = this.rank.saves.get(p.code8), id = op === 'bid' ? b : a; if (!Number.isSafeInteger(id) || id < 1) return 'no'; if (!save) return void this.tell(p, { no: id, why: 'guest' }); const r = this.rank.of(p), [yes, seen] = r.bid || [0, 0];
    if (op === 'unbid') { if (id === yes) return void this.tell(p, r.held && this.high?.code === p.code8 ? { ok: id } : { done: id }); r.bid = [yes, max(seen, id)]; this.rank.write(); return void this.tell(p, { no: id, why: 'lost' }); } // after a lost connection: did that bid arrive? From now on the answer cannot change
    if (op !== 'bid') return 'no'; if (id <= seen) return id === yes ? void this.tell(p, { ok: id }) : void this.tell(p, { no: id, why: 'lost' }); r.bid = [yes, id]; const no = (why) => { this.rank.write(); this.tell(p, { no: id, why }); };
    if (this.over || now < this.start || now >= this.ends) return no('closed'); if (this.high?.code === p.code8) return no('yours'); if (!Number.isSafeInteger(a) || a < this.least || a > AUCTION.most) return no('low');
    const old = this.high; r.bid = [id, id]; r.held = a; this.high = { code: p.code8, name: p.meta?.n || 'Player', sum: a }; if (this.ends - now < AUCTION.late * 1000) this.ends = min(now + AUCTION.late * 1000, this.start + EVERY - AUCTION.quiet * 1000); // a late bid gives the others time to answer
    if (old) { const s = this.rank.saves.get(old.code); if (s?.rank) this.back(s.rank, 'Outbid, money back'); const q = this.who(old.code); if (q) { this.tell(q, { out: 1, by: this.high.name, sum: a }); this.rank.tell(q); } }
    this.rank.write(); this.tell(p, { ok: id }); this.show(); }

  tick(now = Date.now()) {
    if (!this.over && now >= this.ends) { this.over = true; const h = this.high, lot = this.lot; if (h) { const r = this.rank.saves.get(h.code)?.rank; if (r?.held) { r.held = 0; this.rank.owe(r, 'car', [lot.type, lot.color, lot.engine], lot.name); this.rank.write(); } } for (const p of this.all()) this.tell(p, { sold: h ? [h.name, h.sum, h.code === p.code8 ? 1 : 0] : 0, n: this.n }); const p = h && this.who(h.code); if (p) this.rank.tell(p); this.show(); }
    const n = floor(now / EVERY); if (n > this.n && this.over) { this.n = n; this.high = null; this.ends = this.start + AUCTION.time * 1000; this.over = now >= this.ends; this.show(); if (!this.over) for (const p of this.all()) this.tell(p, { open: n }); }
    const soon = n + 1; if (this.over && this.told !== soon && soon * EVERY - now < AUCTION.warn * 1000) { this.told = soon; for (const p of this.all()) this.tell(p, { soon }); } }
}
