// Talks to the server: sends where you are, receives where your friends are, and smooths their movement.
const KEY = Math.random().toString(36).slice(2) + Date.now().toString(36); // finds your seat again after a lost connection
const LATE = 60000; // a friend's old positions are dropped after a minute

export class Net {
  constructor(on) { this.on = on; this.id = 0; this.players = new Map(); this.mode = 'off'; this.offset = 0; this.best = 1e9; this.ping = 0; this.tries = 0; this.queue = []; this.full = false; }
  now() { return Date.now() + this.offset; } // the server's clock, so everyone sees platforms and traffic in the same place
  start(ref, meta) { this.ref = ref; this.meta = meta; this.full = false; this.tries = 0; this.open(); this.timer ||= setInterval(() => this.beat(), 2000); }
  open() {
    const ws = this.ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`); let ok = false;
    const slow = setTimeout(() => { if (!ok) ws.close(); }, 7000);
    ws.onopen = () => ws.send(JSON.stringify({ t: 'hi', ref: this.ref, m: this.meta, k: KEY, a: this.on.acc?.() }));
    ws.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch { return; } if (!ok) { ok = true; clearTimeout(slow); this.tries = 0; this.mode = 'ws'; this.beat(); } this.read(m); };
    ws.onclose = () => { clearTimeout(slow); this.clear(); if (this.full) return; this.mode = 'off'; this.on.link?.(false); if (!ok && ++this.tries >= 2) return this.poll(); setTimeout(() => this.open(), Math.min(8000, 800 * (this.tries + 1))); };
  }
  async poll() { // some networks block WebSockets: ask 4 times a second instead
    this.mode = 'http'; let tok = '', bad = 0;
    while (this.mode === 'http') {
      const q = this.queue.splice(0, 11); if (this.last) q.push(this.last);
      try { const r = await fetch('./api/sync', { method: 'POST', body: JSON.stringify({ tok, ref: this.ref, m: this.meta, q, k: KEY, a: this.on.acc?.() }) }).then((x) => x.json()); if (r.name) { this.stop(); this.on.taken?.(); return; } if (r.full) { this.full = true; this.on.full?.(); return; } if (tok && r.tok !== tok) this.clear(); tok = r.tok; bad = 0; for (const m of r.q) this.read(m); } catch { if (++bad > 6) { this.clear(); this.tries = 0; this.mode = 'off'; this.on.link?.(false); setTimeout(() => this.open(), 3000); return; } }
      await new Promise((r) => setTimeout(r, 250));
    }
  }
  stop() { this.full = true; this.mode = 'off'; } // no new tries until start() is called again
  clear() { for (const id of [...this.players.keys()]) this.drop(id); }
  drop(id) { const p = this.players.get(id); if (p) { this.players.delete(id); this.on.leave?.(p); } }
  join(id, meta, s, quiet) { let p = this.players.get(id); if (!p) { p = { id, meta, buf: [], delay: 130, gap: 50, last: 0 }; this.players.set(id, p); this.on.join?.(p, quiet); } else { p.meta = meta; this.on.meta?.(p); } if (s) this.state(p, s); }
  state(p, s) {
    const at = performance.now(), b = p.buf, prev = b[b.length - 1]; if (prev && s[0] <= prev[0]) { if (prev[0] - s[0] < LATE) return; b.length = 0; }
    const late = this.now() % 1e8 - s[0]; p.lag = p.lag === undefined ? late : p.lag + (late - p.lag) * (late > p.lag ? .25 : .02); // how old positions are when they arrive, slowly forgetting bad moments
    if (p.last) p.gap += (Math.min(400, at - p.last) - p.gap) * .1; p.last = at; b.push(s); if (b.length > 40) b.shift();
  }
  read(m) {
    if (Array.isArray(m)) {
      if (m[0] === 'S') { for (let k = 1; k < m.length; k++) { const p = this.players.get(m[k][0]); if (p) this.state(p, m[k].slice(1)); } }
      else if (m[0] === 'e') { const p = this.players.get(m[1]); if (p) this.on.event?.(p, m[2], m.slice(3)); }
      else if (m[0] === 'c') { const p = this.players.get(m[1]); if (p) this.on.chat?.(p, String(m[2])); }
      else if (/^(k|d|g|h|n|go|l|paid|locked|car)$/.test(m[0])) this.on.crew?.(m); // seats, trunks, things on the ground
      else if (m[0] === 'p') { const rtt = performance.now() - m[1]; this.ping = this.ping ? this.ping + (rtt - this.ping) * .3 : rtt; if (rtt < this.best + 8) { this.best = Math.min(this.best, rtt); this.offset = m[2] + rtt / 2 - Date.now(); } else this.best += 2; }
    } else if (m.t === 'w') { this.id = m.id; this.ref = m.ref; if (Math.abs(this.offset) < 1) this.offset = m.now - Date.now(); for (const p of m.ps) this.join(p.id, p.m, p.s, true); this.on.voice?.({ t: 'voices', ids: m.voices || [] }); this.on.crew?.(m); this.on.link?.(true); } else if (['v', 'yours', 'law', 'team', 'rank', 'work', 'train', 'wreck', 'fair', 'jail', 'yard', 'spy', 'fish', 'drift', 'auction'].includes(m.t)) this.on.crew?.(m); else if (m.t === 'name') { if (m.no) this.stop(); this.on.taken?.(m.no); } else if (m.t === 'moved') { this.stop(); this.on.moved?.(); }
    else if (m.t === 'voice') this.on.voice?.(m); else if (m.t === 'rtc') this.on.rtc?.(m.from, m.d); else if (m.t === 'j') this.join(m.id, m.m); else if (m.t === 'l') this.drop(m.id); else if (m.t === 'm') this.join(m.id, m.m); else if (m.t === 'full') { this.full = true; this.on.full?.(); }
  }
  say(m) { if (this.mode === 'ws' && this.ws.readyState === 1) { if (!(m[0] === 's' && this.ws.bufferedAmount > 16384)) this.ws.send(JSON.stringify(m)); } else if (this.mode === 'http') { if (m[0] === 's') this.last = m; else if (this.queue.length < 30) this.queue.push(m); } }
  send(state) { this.say(['s', Math.round(this.now() % 1e8), ...state]); }
  ask(op, a = 0, b = 0) { this.say(['q', op, a, b]); } // the server answers, see crew.mjs
  event(type, ...nums) { this.say(['e', type, ...nums.map((v) => Math.round(v * 100) / 100)]); }
  rename(meta) { this.meta = meta; this.say({ t: 'm', m: meta }); }
  beat() { if (this.mode === 'ws') this.say(['p', performance.now()]); else if (this.mode === 'http') this.queue.push(['p', performance.now()]); }
  /* Where was this friend a moment ago? Returns [older, newer, how far between, seconds between] */
  sample(p) {
    const b = p.buf; if (!b.length) return null; const want = Math.min(700, Math.max(90, (p.lag || 0) + p.gap * 1.6)); p.delay += Math.max(-2, Math.min(4, want - p.delay)); // never jumps, so nobody stutters
    const t = this.now() % 1e8 - p.delay; let k = b.length - 1; while (k > 0 && b[k][0] > t) k--; const a = b[k], c = b[k + 1]; if (!c) return [a, a, 0, Math.max(0, Math.min(.3, (t - a[0]) / 1000)), b[k - 1]]; if (k > 2) b.splice(0, k - 2);
    return [a, c, Math.max(0, Math.min(1, (t - a[0]) / (c[0] - a[0] || 1))), (c[0] - a[0]) / 1000];
  }
}
