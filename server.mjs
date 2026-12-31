// KINGS OF VICE server: hands out the game files, connects the players, and makes the invite link.
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { spawn } from 'node:child_process';
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { Crew } from './crew.mjs';
import { Law } from './law.mjs';
import { Prison } from './prison.mjs';
import { Spy } from './spy.mjs';
import { Fishing } from './fish.mjs';
import { Drift } from './drift.mjs';
import { Auction } from './auction.mjs';
import { Team } from './team.mjs';
import { Rank } from './rank.mjs';
import { Work } from './work.mjs';
import { Heist } from './heist.mjs';
import { Salvage } from './salvage.mjs';
import { Park } from './park.mjs';
import { outOf, POCKET, METRO } from './public/js/metro.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PUB = path.join(HERE, 'public');
const PORT = +process.env.PORT || 5173;
const BOOT = Date.now(); // auto-update version changes on every deploy/restart
const TICK = 50;            // 20 updates a second
const MAX_ROOM = 16;
const args = process.argv.slice(2);
const secretFile = path.join(HERE, 'private.json'), { room: ROOM, codes: CODES } = JSON.parse(fs.readFileSync(fs.existsSync(secretFile) ? secretFile : path.join(HERE, 'private.example.json'), 'utf8')); // the phone codes stay on this PC: the page only asks what one number does

/* ---------- game files ---------- */
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8', '.webmanifest': 'application/manifest+json' };
const packed = new Map();   // compressed copies, so the home internet uploads as little as possible

function sendFile(req, res, urlPath) {
  let name;
  try { name = decodeURIComponent(urlPath); } catch { return end(res, 400, 'Bad address'); }
  if (name === '/') name = '/index.html';
  const file = path.normalize(path.join(PUB, name));
  if (name.includes('\0') || !file.startsWith(PUB + path.sep)) return end(res, 403, 'Not allowed');
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) return end(res, 404, 'Not found');
    const ext = path.extname(file).toLowerCase(), tag = `"${st.size.toString(36)}-${st.mtimeMs.toString(36)}"`;
    const head = { 'Content-Type': TYPES[ext] || 'application/octet-stream', ETag: tag, 'Cache-Control': name.startsWith('/lib/') ? 'public, max-age=604800' : 'no-cache', 'X-Content-Type-Options': 'nosniff' };
    if (req.headers['if-none-match'] === tag) { res.writeHead(304, head); return res.end(); }
    const accepts = String(req.headers['accept-encoding'] || ''), how = /\bbr\b/.test(accepts) ? 'br' : /\bgzip\b/.test(accepts) ? 'gzip' : '';
    if (!how || st.size > 12e6 || /\.(png|jpg)$/.test(ext)) {
      res.writeHead(200, { ...head, 'Content-Length': st.size });
      return req.method === 'HEAD' ? res.end() : fs.createReadStream(file).on('error', () => res.destroy()).pipe(res);
    }
    const key = how + file, hit = packed.get(key);
    const reply = (buf) => { res.writeHead(200, { ...head, 'Content-Encoding': how, 'Content-Length': buf.length, Vary: 'Accept-Encoding' }); res.end(req.method === 'HEAD' ? undefined : buf); };
    if (hit && hit.tag === tag) return reply(hit.buf);
    fs.readFile(file, (e, raw) => {
      if (e) return end(res, 500, 'Could not read the file');
      const done = (e2, buf) => { if (e2) return end(res, 500, 'Could not send the file'); packed.set(key, { tag, buf }); reply(buf); };
      if (how === 'br') zlib.brotliCompress(raw, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 } }, done); else zlib.gzip(raw, done);
    });
  });
}
function end(res, code, text) { res.writeHead(code, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end(text); }
function json(res, obj) { res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); }

/* ---------- rooms and players ---------- */
const rooms = new Map();    // room code -> Map(id -> player)
const byToken = new Map();  // players on the slow web fallback
let nextId = 1;
const cleanRoom = (r) => { const c = String(r || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 16); return c && c !== 'main' ? c : ROOM; };
const cleanMeta = (m) => ({
  n: String(m?.n ?? 'Player').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 16) || 'Player',
  c: Number.isInteger(m?.c) ? Math.min(9, Math.max(0, m.c)) : 0,        // character
  l: String(m?.l ?? '').replace(/[^\w,.#-]/g, '').slice(0, 64),         // how the character looks
});
const cleanText = (t) => String(t).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120); // chat
const numbers = (a, max) => Array.isArray(a) && a.length <= max && a.every((v) => typeof v === 'number' && Number.isFinite(v));

const posOf = (p) => { const s = p.state; return s ? (s[1] ? [s[4], s[5], s[6]] : [s[17], s[18], s[19]]) : null; }; // driving: car place, on foot: walker place
const near = (a, b) => { const x = posOf(a), y = posOf(b); return !!(x && y && Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) <= 60); }; // voice handshake only between nearby players
class Player {
  constructor(send) { this.id = nextId++; this.send = send; this.meta = cleanMeta(); this.state = null; this.fresh = false; this.seen = Date.now(); this.tokens = 20; this.lastTok = Date.now(); this.talk = 5; this.lastTalk = Date.now(); this.room = null; this.queue = null; this.crew = null; this.key = ''; this.back = this.hold = null; this.look = 0; this.lastLook = 0; this.code8 = ''; this.shut = null; this.voice = false; }
  join(ref, meta, key, acc) { // acc: the save number, which proves whose name it is
    const code = cleanRoom(ref), name = nameFor(cleanMeta(meta).n, acc, null); if (!name) { this.send(JSON.stringify({ t: 'name', no: 1 })); return false; } if (saves.has(acc)) { this.code8 = acc; for (const r of rooms.values()) for (const p of [...r.values()]) if (p.code8 === acc) { if (!key || p.key !== key) p.send(JSON.stringify({ t: 'moved' })); /* the same page coming back needs no message */ p.leave(); p.shut?.(); } } /* the same account again: the old connection makes room */ const room = rooms.get(code) || new Map();
    if (room.size >= MAX_ROOM) { this.send(JSON.stringify({ t: 'full' })); return false; }
    rooms.set(code, room); this.room = room; this.code = code; this.meta = { ...cleanMeta(meta), n: name }; room.set(this.id, this); room.crew ||= new Crew(room); this.crew = room.crew; this.crew.rank = rank; room.law ||= new Law(room); room.team ||= new Team(room, room.crew, rank); room.work ||= new Work(room, room.crew, rank); room.heist ||= new Heist(room, room.crew, room.law, rank); room.park ||= new Park(room, rank); room.salvage ||= new Salvage(room, rank); room.prison ||= new Prison(room, room.crew, room.law, rank); room.spy ||= new Spy(room, room.crew, rank); room.fish ||= new Fishing(room, room.crew, rank); room.drift ||= new Drift(room, room.crew, rank); this.work = null; this.key = typeof key === 'string' ? key.slice(0, 24) : ''; this.crew.hello(this); room.law.hello(this); // the key finds your old seat again after a lost connection
    this.send(JSON.stringify({ t: 'w', id: this.id, now: Date.now(), ref: code, ps: [...room.values()].filter((p) => p !== this).map((p) => ({ id: p.id, m: p.meta, s: p.raw || p.state })), voices: [...room.values()].filter((p) => p.voice).map((p) => p.id), ...this.crew.all() })); this.send(JSON.stringify(room.law.rows(Date.now()))); room.team.hello(this); room.work.hello(this); room.heist.hello(this); room.salvage.hello(this); room.park.hello(this); room.prison.hello(this); room.fish.hello(this); auction.hello(this); rank.tell(this);
    this.others(JSON.stringify({ t: 'j', id: this.id, m: this.meta }));
    return true;
  }
  leave() {
    if (!this.room) return; this.voice = false;
    this.others(JSON.stringify({ t: 'l', id: this.id })); this.crew.bye(this); this.room.delete(this.id); this.room.law.bye(this); this.room.team.bye(this); this.room.work.bye(this); this.room.park.bye(this); this.room.prison.bye(this); this.room.spy.bye(this); this.room.fish.bye(this); this.room.drift.bye(this);
    if (!this.room.size) rooms.delete(this.code);
    this.room = null;
  }
  others(text) { if (this.room) for (const p of this.room.values()) if (p !== this) p.send(text); }
  spend() { // stops one player flooding the room
    const now = Date.now(); this.tokens = Math.min(30, this.tokens + (now - this.lastTok) * 0.02); this.lastTok = now;
    if (this.tokens < 1) return false; this.tokens -= 1; return true;
  }
  chat(t) { // about one message a second
    const now = Date.now(); this.talk = Math.min(5, this.talk + (now - this.lastTalk) * 0.001); this.lastTalk = now; const text = cleanText(t);
    if (text && this.talk >= 1) { this.talk -= 1; this.others(JSON.stringify(['c', this.id, text])); }
  }
  handle(m) {
    this.seen = Date.now();
    if (Array.isArray(m)) {
      if (m[0] === 's') { const s = m.slice(1); if (numbers(s, 96) && s.length > 4) { const old = this.state, now = Date.now() / 1000, at = !s[1] && outOf(s[17], s[18], s[19], s[20], now); this.state = s; this.raw = this.pocket = null; if (at) { /* on a train: the others get the place inside it, the rules in here use the place on the map */ this.raw = s; this.state = s.slice(); [this.state[17], this.state[18], this.state[19], this.state[20]] = [at.x, at.y, at.z, at.yaw]; const back = POCKET.z - s[19]; this.pocket = { n: at.n, k: at.k, back, x: s[17] - POCKET.x + at.n * POCKET.gap, z: (at.k + .5) * METRO.long - back }; } if (this.crew.cheats(this, old)) { this.raw = this.pocket = null; this.state = old; return this.send(JSON.stringify(['n', 'go', 'plane', old[17], old[18], old[19]])); } this.fresh = true; this.crew.state(this, this.seen, old); this.room.drift.feed(this); } }
      else if (m[0] === 'q' && typeof m[1] === 'string' && numbers(m.slice(2), 2) && this.spend()) { const no = (/^(crime|seen|lost|free|bar)$/.test(m[1]) ? this.room.law : /^(plan|join|role|quit|begin|foe|type|tap|hook|grab)$/.test(m[1]) ? this.room.team : /^(shift|help|rest|spray|lever|hail)$/.test(m[1]) ? this.room.work : /^(guard|crack|sack)$/.test(m[1]) ? this.room.heist : /^(board|alight|leap|land)$/.test(m[1]) ? this.room.park : /^(caught|snip)$/.test(m[1]) ? this.room.prison : /^(spy|snap)$/.test(m[1]) ? this.room.spy : /^(cast|strike|reel|pack)$/.test(m[1]) ? this.room.fish : /^(slide|tops)$/.test(m[1]) ? this.room.drift : /^(bid|unbid)$/.test(m[1]) ? auction : m[1] === 'dig' ? this.room.salvage : /^(feat|top|claim)$/.test(m[1]) ? RANKED : this.crew).ask(this, m[1], m[2], m[3]); if (no) this.send(JSON.stringify(['n', m[1], no, m[2] ?? 0])); } // seats, trunks and cargo
      else if (m[0] === 'h' && Number.isInteger(m[1]) && m[1] >= 0 && m[1] < 65536) { const now = Date.now(); if (now - this.lastLook > 50) { this.lastLook = now; this.look = m[1]; this.others(JSON.stringify(['h', this.id, m[1]])); } } // where the head points: two bytes
      else if (m[0] === 'p' && Number.isFinite(m[1])) this.send(JSON.stringify(['p', m[1], Date.now()]));
      else if (m[0] === 'e' && typeof m[1] === 'string' && m[1].length < 12 && numbers(m.slice(2), 16) && this.spend()) this.others(JSON.stringify(['e', this.id, ...m.slice(1)]));
      else if (m[0] === 'c' && typeof m[1] === 'string') this.chat(m[1]);
    } else if (m && m.t === 'voice') { const on = !!m.on; if (on !== this.voice) { this.voice = on; this.others(JSON.stringify({ t: 'voice', id: this.id, on: on ? 1 : 0 })); } }
    else if (m && m.t === 'rtc' && this.voice && Number.isInteger(m.to) && m.d && typeof m.d === 'object') { const to = this.room.get(m.to); if (to && to !== this && to.voice && JSON.stringify(m.d).length < 12000 && (m.d.type !== 'offer' || near(this, to))) to.send(JSON.stringify({ t: 'rtc', from: this.id, d: m.d })); }
    else if (m && m.t === 'acc' && !this.code8 && saves.has(m.a) && this.spend()) { this.code8 = m.a; rank.tell(this); /* a new player just got a saved game: their XP moves into it */ } else if (m && m.t === 'm' && this.spend()) { const n = nameFor(cleanMeta(m.m).n, this.code8, this); this.meta = { ...cleanMeta(m.m), n: n || this.meta.n }; if (!n) this.send(JSON.stringify({ t: 'name' })); this.others(JSON.stringify({ t: 'm', id: this.id, m: this.meta })); }
  }
}

setInterval(() => {
  for (const room of rooms.values()) {
    if (room.size < 2) continue;
    const rows = []; for (const p of room.values()) if (p.fresh && p.state) { rows.push([p.id, `[${p.id},${(p.raw || p.state).join(',')}]`]); p.fresh = false; }
    if (!rows.length) continue;
    for (const p of room.values()) { const mine = rows.filter((r) => r[0] !== p.id); if (mine.length) p.send(`["S",${mine.map((r) => r[1]).join(',')}]`, true); }
  }
}, TICK);

setInterval(() => { for (const room of rooms.values()) room.crew?.tidy(); }, 5000);
setInterval(() => { for (const room of rooms.values()) room.law?.tick(); }, 1000);
setInterval(() => { for (const room of rooms.values()) { room.team?.tick(); room.work?.tick(); room.heist?.tick(); room.salvage?.tick(); room.park?.tick(); room.prison?.tick(); room.spy?.tick(); room.fish?.tick(); room.drift?.tick(); room.crew?.mags(); } }, 250);

/* ---------- web addresses ---------- */
let publicUrl = process.env.GTA_LINK || null; // set when the internet link runs as its own program
const lanUrls = () => Object.values(os.networkInterfaces()).flat().filter((a) => a && a.family === 'IPv4' && !a.internal && !a.address.startsWith('169.254.')).map((a) => `http://${a.address}:${PORT}`);

function sync(req, res) { // used only when a friend's network blocks WebSockets (4 times a second)
  let body = '', big = false;
  req.on('data', (d) => { body += d; if (body.length > 8192) { big = true; req.destroy(); } });
  req.on('end', () => {
    if (big) return;
    let m; try { m = JSON.parse(body); } catch { return end(res, 400, 'Bad message'); }
    let p = byToken.get(m.tok);
    if (!p) {
      if (byToken.size > 64) return end(res, 503, 'Busy');
      p = new Player((text, state) => { if (!state && p.queue.length < 60) p.queue.push(text); }); p.queue = []; p.tok = randomBytes(12).toString('hex');
      p.shut = () => byToken.delete(p.tok); if (!p.join(m.ref, m.m, m.k, m.a)) return json(res, p.queue.some((x) => x.includes('"name"')) ? { name: true } : { full: true });
      byToken.set(p.tok, p);
    }
    if (Array.isArray(m.q)) for (const x of m.q.slice(0, 12)) p.handle(x);
    p.seen = Date.now();
    const rows = [...(p.room?.values() || [])].filter((o) => o !== p && o.state).map((o) => `[${o.id},${(o.raw || o.state).join(',')}]`);
    const out = p.queue.splice(0); if (rows.length) out.push(`["S",${rows.join(',')}]`);
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(`{"tok":"${p.tok}","q":[${out.join(',')}]}`);
  });
}
setInterval(() => { for (const [tok, p] of byToken) if (Date.now() - p.seen > 8000) { p.leave(); byToken.delete(tok); } }, 2000);

/* ---------- saved games: money, cars and codes, kept under an 8-digit number, so they survive a new link ---------- */
const SAVES = process.env.GTA_SAVES || path.join(HERE, 'saves.json'), saves = new Map(); let writing = null, asks = 20;
try { for (const [k, s] of Object.entries(JSON.parse(fs.readFileSync(SAVES, 'utf8')))) saves.set(k, s); } catch (e) { if (e.code !== 'ENOENT') { console.error('saves.json could not be read. It is kept as saves.bad'); fs.renameSync(SAVES, SAVES + '.bad'); } }
setInterval(() => { asks = Math.min(20, asks + 1); }, 3000);
const rank = new Rank(saves, () => writeSaves()), RANKED = { ask: (p, op, a) => (op === 'feat' ? rank.feat(p, a) : op === 'claim' ? rank.claim(p, a) : CODES[a]?.[0] === 'top' ? void rank.top(p) : 'no') }, auction = new Auction(rank, rooms); setInterval(() => auction.tick(), 250); // top: a phone code
function writeSaves() { writing ||= setTimeout(() => { writing = null; fs.writeFile(SAVES + '.new', JSON.stringify(Object.fromEntries(saves)), (e) => { if (e) return console.error('Could not save the games:', e.message); fs.rename(SAVES + '.new', SAVES, (e2) => e2 && console.error('Could not save the games:', e2.message)); }); }, 1500); }
/* names: one owner each. Capitals and extra spaces do not make a different name */
const plain = (n) => String(n ?? '').normalize('NFKC').toLowerCase().replace(/[\u200b-\u200f\s]+/g, ' ').trim(), names = new Map(), rich = (s) => (s.data.own?.length || 0) * 1e5 + (+s.data.cash || 0);
for (const [code, s] of [...saves].sort(([, a], [, b]) => (a.c ?? 0) - (b.c ?? 0) || (a.c ? 0 : rich(b) - rich(a)))) { const n = plain(s.data.name); if (!n) continue; if (names.has(n)) s.rename = 1; else { names.set(n, code); delete s.rename; } } // accounts from before had no birthday: the one that got furthest counts as the oldest. The others keep everything and pick a new name
const ALL_CODES = Object.keys(CODES);
function unlockAllCodes(s) { // Khxzi2 owner account: every phone code discovered in his phone
  if (!s?.data || plain(s.data.name) !== 'khxzi2') return false;
  const before = (s.data.found || []).length;
  s.data.found = [...ALL_CODES];
  return before !== ALL_CODES.length;
}
for (const s of saves.values()) if (unlockAllCodes(s)) writeSaves();
function nameFor(want, acc, me) { // the name somebody may use right now, or nothing
  const n = plain(want), owner = names.get(n); if (owner) return owner === acc ? want : ''; if (saves.has(acc)) return claim(acc, want) ? want : ''; let name = want; const used = (q) => names.has(plain(q)) || [...rooms.values()].some((r) => [...r.values()].some((p) => p !== me && plain(p.meta.n) === plain(q))); for (let k = 2; used(name); k++) name = want.slice(0, 12) + ' ' + k; return name; } // guests without an account never get a name that belongs to somebody
function claim(code, name) { const n = plain(name), s = saves.get(code), owner = names.get(n); if (!n || !s || (owner && owner !== code)) return false; if (names.get(plain(s.data.name)) === code) names.delete(plain(s.data.name)); names.set(n, code); s.data.name = name; delete s.rename; writeSaves(); return true; }
function newSave(data) { let code; do code = String(10000000 + randomBytes(4).readUInt32LE() % 90000000); while (saves.has(code)); saves.set(code, { t: Date.now(), c: Date.now(), data }); return code; }
/* accounts: a name and a PIN of 4 or 6 digits. The PIN itself is never kept, only a scrambled form of it */
const scramble = (pin, salt) => new Promise((ok, no) => scrypt(pin, salt, 32, { N: 4096 }, (e, k) => (e ? no(e) : ok(k)))), goodPin = (p) => typeof p === 'string' && /^(\d{4}|\d{6})$/.test(p), online = (code) => [...rooms.values()].some((r) => [...r.values()].some((p) => p.code8 === code)), wrong = new Map(); // wrong: name -> {n: tries, until}
const empty = (s) => !s.pin && !s.rank?.x && !(s.data.cash > 0) && !['own', 'found', 'garage'].some((k) => s.data[k] && Object.keys(s.data[k]).length) && !(s.data.best && Object.keys(s.data.best).length);
function vacate(name, code) { const n = plain(name), owner = names.get(n), s = saves.get(owner); if (!owner || owner === code || !s || !empty(s) || Date.now() - s.t < 36e5 || online(owner)) return; names.delete(n); delete s.data.name; } // a name on an account with nothing in it, no PIN and nobody there for an hour is free again
const atHome = (req) => /^(::1|127\.0\.0\.1|::ffff:127\.0\.0\.1)$/.test(req.socket.remoteAddress) && /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host || '') && !req.headers['cf-connecting-ip'] && !req.headers['cf-ray']; // on this very PC, not through the internet link
function account(req, res) { // {do: 'new', name, pin, code} {do: 'in', name, pin} {do: 'pin', code, pin}
  let body = ''; req.on('data', (d) => { body += d; if (body.length > 1024) req.destroy(); }); req.on('end', async () => { try {
    let m; try { m = JSON.parse(body); } catch { return end(res, 400, 'Bad message'); } if (!m || !goodPin(m.pin)) return end(res, 400, 'Bad PIN'); const known = typeof m.code === 'string' && saves.has(m.code);
    if (m.do === 'pin') { if (!known) return end(res, 404, 'Not found'); const want = cleanMeta({ n: m.name }).n; if (plain(m.name) && plain(want) !== plain(saves.get(m.code).data.name)) { vacate(want, m.code); if (!claim(m.code, want)) return end(res, 409, 'Taken'); } const salt = randomBytes(12).toString('hex'), k = await scramble(m.pin, salt); if (!saves.has(m.code)) return end(res, 404, 'Not found'); saves.get(m.code).pin = [salt, k.toString('hex')]; writeSaves(); return json(res, { code: m.code, name: saves.get(m.code)?.data.name }); }
    if (!plain(m.name)) return end(res, 400, 'No name'); const name = cleanMeta({ n: m.name }).n, n = plain(name);
    if (m.do === 'in') { // after 5 wrong PINs a minute's rest, then two, then four...
      const w = wrong.get(n) || { n: 0, until: 0 }; if (Date.now() < w.until) return end(res, 429, String(Math.ceil((w.until - Date.now()) / 1000))); const code = names.get(n), s = saves.get(code); if (!s) return end(res, 404, 'Not found'); if (!s.pin) { if (!atHome(req)) return end(res, 403, 'No PIN yet'); const salt = randomBytes(12).toString('hex'), k = await scramble(m.pin, salt); s.pin ||= [salt, k.toString('hex')]; writeSaves(); } // the owner of the PC gives an old account its PIN
      if (++w.n % 5 === 0) w.until = Date.now() + 6e4 * Math.min(60, 2 ** (w.n / 5 - 1)); wrong.set(n, w); /* counted before the check, so many tries at once do not help */ const k = await scramble(m.pin, s.pin[0]); if (!timingSafeEqual(k, Buffer.from(s.pin[1], 'hex'))) return end(res, 401, 'Wrong PIN'); wrong.delete(n); if (unlockAllCodes(s)) writeSaves(); return json(res, { code, name: s.data.name, data: s.data }); }
    if (m.do !== 'new') return end(res, 400, 'Bad message'); if (asks < 1) return end(res, 429, '60'); asks -= .5; const salt = randomBytes(12).toString('hex'), k = await scramble(m.pin, salt); let code = known && !saves.get(m.code).pin ? m.code : ''; vacate(name, code); const owner = names.get(n); if (owner && owner !== code) return end(res, 409, 'Taken'); code ||= newSave({}); claim(code, name); saves.get(code).pin = [salt, k.toString('hex')]; writeSaves(); json(res, { code, name }); // what you did before you had an account stays yours
  } catch (e) { console.error('Account:', e.message); if (!res.headersSent) end(res, 500, 'Error'); } });
}
function askName(req, res) { // {name, code}: keep this name for this account, or make a new account with it. One step, so two people can never both get it
  let body = ''; req.on('data', (d) => { body += d; if (body.length > 1024) req.destroy(); }); req.on('end', () => { let m; try { m = JSON.parse(body); } catch { return end(res, 400, 'Bad message'); } const name = m?.name === undefined ? '' : cleanMeta({ n: m.name }).n, known = saves.has(m?.code); if (!plain(m?.name)) return end(res, 400, 'No name'); vacate(name, m.code); const owner = names.get(plain(name)); if (owner && owner !== m.code) return end(res, 409, 'Taken'); if (!known && asks < 1) return end(res, 429, 'Too many tries'); if (!known) asks -= .5; const code = known ? m.code : newSave({}); claim(code, name); json(res, { code, name, pin: !!saves.get(code).pin }); });
}
const misses = new Map(); setInterval(() => misses.clear(), 6e4).unref(); // wrong numbers per address: 30 a minute, so nobody can try them all
function askCode(req, res) { // {nums: ['1234']} gives {total, codes: {1234: [kind, name, extra]}} for the numbers that exist
  let body = ''; req.on('data', (d) => { body += d; if (body.length > 2048) req.destroy(); }); req.on('end', () => { let m; try { m = JSON.parse(body); } catch { return end(res, 400, 'Bad message'); } if (!Array.isArray(m?.nums) || m.nums.length > 99) return end(res, 400, 'Bad message'); const who = req.headers['cf-connecting-ip'] || req.socket.remoteAddress, codes = {}; for (const n of m.nums) { if ((misses.get(who) || 0) >= 30) return end(res, 429, 'Too many tries'); if (typeof n === 'string' && Object.hasOwn(CODES, n)) codes[n] = CODES[n]; else misses.set(who, (misses.get(who) || 0) + 1); } json(res, { total: Object.keys(CODES).length, codes }); });
}
function saveGame(req, res, load) { // load: {code} gives {data} back. Otherwise {code, data} is kept, and {code} comes back (a new one if it was not known)
  let body = ''; req.on('data', (d) => { body += d; if (body.length > 4096) req.destroy(); }); req.on('end', () => {
    let m; try { m = JSON.parse(body); } catch { return end(res, 400, 'Bad message'); } let code = /^\d{8}$/.test(m?.code) ? String(m.code) : ''; if (load) { if (asks < 1) return end(res, 429, 'Too many tries'); asks--; if (saves.has(code) && unlockAllCodes(saves.get(code))) writeSaves(); return saves.has(code) ? json(res, { data: saves.get(code).data, pin: !!saves.get(code).pin }) : end(res, 404, 'Not found'); }
    if (!m?.data || typeof m.data !== 'object' || Array.isArray(m.data)) return end(res, 400, 'Bad message'); const old = saves.get(code), want = m.data.name; if (!old) code = newSave({}); const birth = old ? old.c : Date.now(); m.data.name = old?.data.name; if (plain(m.data.name) === 'khxzi2') m.data.found = [...ALL_CODES]; saves.delete(code); saves.set(code, { t: Date.now(), ...(birth && { c: birth }), ...(old?.rename && { rename: 1 }), ...(old?.pin && { pin: old.pin }), ...(old?.rank && { rank: old.rank }), data: m.data }); rank.arrived(saves.get(code)); if (want && plain(want) !== plain(m.data.name)) claim(code, want); if (saves.size > 2000) { const k = [...saves].find(([, s]) => !s.pin)?.[0] ?? saves.keys().next().value, n = plain(saves.get(k).data.name); if (names.get(n) === k) names.delete(n); saves.delete(k); } writeSaves(); json(res, { code });
  });
}

export const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/api/sync' && req.method === 'POST') return sync(req, res);
  if (url.pathname === '/api/account' && req.method === 'POST') return account(req, res);
  if (url.pathname === '/api/code' && req.method === 'POST') return askCode(req, res);
  if (url.pathname === '/api/name' && req.method === 'POST') return askName(req, res);
  if (/^\/api\/(save|load)$/.test(url.pathname) && req.method === 'POST') return saveGame(req, res, url.pathname === '/api/load');
  if (req.method !== 'GET' && req.method !== 'HEAD') return end(res, 405, 'Not allowed');
  if (url.pathname === '/api/version') { let v = BOOT; try { for (const f of ['index.html','js/main.js','js/update.js','sw.js']) v = Math.max(v, fs.statSync(path.join(PUB, f)).mtimeMs); } catch {} res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); return res.end(JSON.stringify({ version: String(Math.floor(v)) })); }
  if (url.pathname === '/api/info') {
    const viaInternet = !!req.headers['cf-connecting-ip'];   // home network addresses are only shown at home
    return json(res, { public: publicUrl, tunnel: tunnelState, lan: viaInternet ? [] : lanUrls(), models: fs.readdirSync(path.join(PUB, 'models')).filter((f) => /\.glb$/i.test(f)) });
  }
  sendFile(req, res, url.pathname);
});

const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 32768 });
wss.on('connection', (ws) => {
  const p = new Player((text, state) => { if (ws.readyState === 1 && !(state && ws.bufferedAmount > 32768)) ws.send(text); }); // a slow line skips old positions instead of lagging
  p.shut = () => ws.close(); ws.isAlive = true; ws.on('pong', () => { ws.isAlive = true; });
  ws.on('message', (d) => {
    let m; try { m = JSON.parse(d); } catch { return; }
    if (!p.room) { if (m?.t === 'hi' && !p.join(m.ref, m.m, m.k, m.a)) ws.close(); return; }
    p.handle(m);
  });
  ws.on('close', () => p.leave()); ws.on('error', () => {});
});
setInterval(() => { for (const ws of wss.clients) { if (!ws.isAlive) { ws.terminate(); continue; } ws.isAlive = false; ws.ping(); } }, 10000);

/* ---------- internet link (Cloudflare quick tunnel, no account needed) ---------- */
let tunnel = null, tunnelState = publicUrl ? 'on' : 'off', tries = 0;
function startTunnel() {
  const exe = [path.join(HERE, 'tools', 'cloudflared.exe'), path.join(HERE, '..', 'tools', 'cloudflared.exe'), path.join(HERE, 'tools', 'cloudflared')].find((f) => fs.existsSync(f));
  if (!exe) { tunnelState = 'missing'; return; }
  tunnelState = 'starting';
  tunnel = spawn(exe, ['tunnel', '--no-autoupdate', '--url', `http://localhost:${PORT}`], { windowsHide: true });
  let log = '';
  tunnel.stderr.on('data', (d) => {
    log = (log + d).slice(-6000);
    const m = log.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/);
    if (m && !publicUrl && /Registered tunnel connection/.test(log)) { publicUrl = m[0]; tunnelState = 'on'; tries = 0; banner(); }
  });
  tunnel.on('error', () => { tunnelState = 'failed'; });
  tunnel.on('exit', () => { publicUrl = null; tunnel = null; tunnelState = 'failed'; if (++tries < 20) setTimeout(startTunnel, Math.min(60, 5 * tries) * 1000); });
}
const stop = () => { tunnel?.removeAllListeners('exit'); tunnel?.kill(); process.exit(0); };
process.on('SIGINT', stop); process.on('SIGTERM', stop); process.on('SIGHUP', stop); process.on('exit', () => tunnel?.kill());

function openGame() {
  const url = `http://localhost:${PORT}/`;
  const app = [`${process.env.ProgramFiles}\\Google\\Chrome\\Application\\chrome.exe`, `${process.env['ProgramFiles(x86)']}\\Google\\Chrome\\Application\\chrome.exe`, `${process.env['ProgramFiles(x86)']}\\Microsoft\\Edge\\Application\\msedge.exe`].find((f) => fs.existsSync(f));
  if (app) spawn(app, [`--app=${url}`, '--start-maximized'], { detached: true, stdio: 'ignore' }).unref(); else spawn('cmd', ['/c', 'start', '', url], { detached: true, stdio: 'ignore' }).unref();
}
function banner() {
  console.log('\n  ==================================================');
  console.log('   KINGS OF VICE is running. Keep this window open!');
  console.log('  ==================================================');
  console.log(`   Play on this PC:       http://localhost:${PORT}/`);
  for (const u of lanUrls()) console.log(`   Same Wi-Fi friends:    ${u}/?ref=${ROOM}`);
  console.log(publicUrl ? `   Friends ANYWHERE:      ${publicUrl}/?ref=${ROOM}` : tunnelState === 'starting' ? '   Friends ANYWHERE:      making your link, wait a few seconds...' : '   Friends ANYWHERE:      not available right now');
  console.log('\n   Close this window to stop the game for everyone.\n');
}

server.on('error', (e) => {
  if (e.code !== 'EADDRINUSE') throw e;
  console.log('The game is already running, so I just opened it.'); if (args.includes('--open')) openGame(); setTimeout(() => process.exit(0), 1500);
});
server.listen(PORT, '0.0.0.0', () => { if (args.includes('--online')) startTunnel(); banner(); if (args.includes('--open')) openGame(); });
