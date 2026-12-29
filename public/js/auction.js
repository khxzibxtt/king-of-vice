// The car auction on your screen: the stage with the car, the page in the phone and your bid. The rules: auction.mjs on the server
import * as THREE from 'three';
import * as C from './city.js';
import { AUCTION, lotAt, stepOf } from './config.js';
import { CarView, PAINTS } from './models.js';
import { SPECS } from './physics.js';
import { Shape, at } from './worldmesh.js';
import { usd } from './jobs.js';
const $ = (id) => document.getElementById(id), { max, floor, hypot, PI } = Math, [X, Z] = AUCTION.at, TOP = .4, two = (n) => String(n).padStart(2, '0'), clock = (s) => { s = max(0, Math.ceil(s)); return `${floor(s / 60)}:${two(s % 60)}`; };
const NO = { guest: 'Your game is not saved yet. Try again in a few seconds', closed: 'The auction is closed. Your money is back', yours: 'You already have the highest bid', low: 'Somebody was faster. Your money is back', lost: 'That bid did not arrive. Your money is back' };

export class Hall {
  constructor(scene, on) { Object.assign(this, on); this.scene = scene; this.a = null; this.tick = 0; } // on: {G, cam, plain, net(), say, sound, jobs, saved, keep, homes(), owned(type, color, engine)}
  get now() { return this.net().now(); } get open() { const a = this.a; return !!a && !a.over && this.now < a.ends; } get next() { return (floor(this.now / 1000 / AUCTION.every) + 1) * AUCTION.every * 1000; } get lot() { return lotAt(this.open ? this.a.n : floor(this.now / 1000 / AUCTION.every) + 1); }
  heard(m) {
    if (m.t === 'w') { this.check = true; return; } if (m.t !== 'auction') return; const h = this.saved.hold;
    if (m.no) { if (h?.id === m.no) { this.keep({ hold: 0 }); this.jobs.earn(h.sum, '', 'Bid not taken, money back'); this.say(NO[m.why] || NO.lost, 3000); } return; }
    if (m.ok || m.done) { if (h?.id === m.done) this.keep({ hold: 0 }); if (m.ok) { this.sound.ping(1); this.say('You have the highest bid!', 2200); } return; }
    if (m.out) { this.keep({ hold: 0 }); this.sound.thud(.5); return this.say(`${m.by} bids ${usd(m.sum)}. Your money is back`, 3600); }
    if (m.sold !== undefined) { const l = lotAt(m.n), name = SPECS[l.type].name; if (h) this.keep({ hold: 0 }); if (m.sold) { this.sound.win(); this.say(m.sold[2] ? `Sold to you! The ${name} is yours` : `Sold! ${m.sold[0]} gets the ${name} for ${usd(m.sold[1])}`, 5000); } return; }
    if (m.soon) { this.sound.beep(8); return this.say(`Car auction in one minute: ${SPECS[lotAt(m.soon).type].name}. Open the phone, then Auction`, 5000); } if (m.open) { this.sound.win(); return this.say(`The auction is open: ${SPECS[lotAt(m.open).type].name}, from ${usd(lotAt(m.open).start)}`, 5000); }
    if (m.least !== undefined) { this.a = m; if (this.check) { this.check = false; if (h) this.net().ask('unbid', h.id); } this.paint(); } }
  bid(more = 0) {
    const a = this.a, sum = a && a.least + more; if (!this.open) return this.say('The auction is closed', 1600); if (a.high?.[2]) return this.say(NO.yours, 1800); if (this.saved.hold) return this.net().ask('unbid', this.saved.hold.id); if (this.jobs.money < sum) return this.say(`You need ${usd(sum - this.jobs.money)} more${this.G.boss ? '. Boss money does not count here' : ''}`, 2600);
    const id = this.id = max((this.id || 0) + 1, a.seen + 1, floor(this.now)); this.keep({ hold: { id, sum } }); this.jobs.earn(-sum, '', 'Auction bid'); this.net().ask('bid', sum, id); } // the money goes out first and is written down, see auction.mjs
  won([type, color, engine]) { // called by work.js exactly once
    this.owned(type, color, engine); const where = this.place(type); this.say(`Your ${SPECS[type].name} with the race engine is ${where ? 'in the garage of ' + where : 'yours. ' + this.full()}`, 6000); }
  full() { return this.homes().mine().length ? 'Your garages are full: move a car out, then it parks there by itself' : 'Call it in the phone, Garage. It gets a parking place when you have a home'; }
  place(type) { const l = this.homes().mine(), old = l.find((h) => h.slots.includes(type)); if (old) return old.home.name; for (const h of l) { const k = h.slots.indexOf(null); if (k >= 0) { h.put(k, type); return h.home.name; } } const kept = this.saved.kept || []; if (!kept.includes(type)) this.keep({ kept: [...kept, type] }); return ''; }
  offers() { return this.open && !this.a.high?.[2] && !this.G.seated && this.near < 9 ? [{ t: `BID ${usd(this.a.least)}`, act: () => this.bid() }] : []; }
  /* ---------- the stage ---------- */
  build() {
    const s = new Shape(), n = [.13, .14, .18], y = C.terrain(X, Z); this.y = y; s.add(new THREE.CylinderGeometry(4.2, 4.5, TOP, 48), n, 0, at(0, TOP / 2, 0)); s.add(new THREE.TorusGeometry(4.2, .06, 8, 64).rotateX(PI / 2), [1, .75, .15], .9, at(0, TOP, 0)); for (const x of [-3.2, 3.2]) s.add(new THREE.BoxGeometry(.18, 5.2, .18), n, 0, at(x, 2.6, 4.9)); s.add(new THREE.BoxGeometry(6.8, 1.9, .14), n, 0, at(0, 4.3, 4.92)); this.stage = new THREE.Mesh(s.geo(), this.plain); this.stage.position.set(X, y, Z);
    const c = this.c = document.createElement('canvas'); c.width = 1024; c.height = 256; this.map = new THREE.CanvasTexture(c); this.map.colorSpace = THREE.SRGBColorSpace; const sign = (z, turn) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 1.65).rotateY(turn), new THREE.MeshBasicMaterial({ map: this.map, toneMapped: false })); m.position.set(0, 4.3, z); this.stage.add(m); }; sign(4.84, PI); sign(5, 0);
    this.scene.add(this.stage); this.view = new CarView(this.scene, true); C.addBox(X - 3, X + 3, y, y + TOP, Z - 3, Z + 3); C.addBox(X - 1.5, X + 1.5, y, y + 1.8, Z - 1.5, Z + 1.5); C.addBox(X - 3.4, X + 3.4, y, y + 5.2, Z + 4.8, Z + 5.05); }
  words() { const { a, lot } = this, name = SPECS[lot.type].name; return this.open ? [name + ', race engine', a.high ? `${a.high[0]}: ${usd(a.high[1])}` : `From ${usd(lot.start)}`, clock((a.ends - this.now) / 1000)] : ['Next: ' + name, `From ${usd(lot.start)}`, clock((this.next - this.now) / 1000)]; }
  update(dt, t) {
    const { G } = this, me = G.seated ? G.car : G.w; this.near = hypot(me.x - X, me.z - Z); const near = hypot(this.cam.position.x - X, this.cam.position.z - Z) < 150; if (near && !this.stage) this.build(); if (this.stage) { this.stage.visible = near; if (this.view.root.visible !== near) this.view.root.visible = near; }
    if (near) { const l = this.lot, s = SPECS[l.type], v = this.view; if (v.type !== l.type || v.color !== l.color) v.set(l.type, l.color); v.root.position.set(X, this.y + TOP + s.cg, Z); v.root.rotation.set(0, t * .35, 0); }
    if ((this.tick -= dt) > 0) return; this.tick = .5; if (near) { const w = this.words(), key = w.join(); if (key !== this.drawn) { this.drawn = key; const q = this.c.getContext('2d'); q.fillStyle = '#0d1018'; q.fillRect(0, 0, 1024, 256); q.textBaseline = 'middle'; q.textAlign = 'left'; q.fillStyle = '#ffd23a'; q.font = '800 40px system-ui,sans-serif'; q.fillText('CAR AUCTION', 40, 48); q.fillStyle = '#fff'; q.font = '800 62px system-ui,sans-serif'; q.fillText(w[0], 40, 124, 944); q.fillStyle = '#5cf08a'; q.font = '800 58px system-ui,sans-serif'; q.fillText(w[1], 40, 205, 680); q.textAlign = 'right'; q.fillStyle = '#ffd23a'; q.fillText(w[2], 984, 205); this.map.needsUpdate = true; } }
    if (this.page?.isConnected && this.page.offsetParent) this.paint(); const kept = this.saved.kept; if (kept?.length && this.homes().mine().some((h) => h.slots.includes(null))) { const [type, ...rest] = kept; this.keep({ kept: rest }); const where = this.place(type); if (where) this.say(`Your ${SPECS[type].name} from the auction is now in the garage of ${where}`, 4600); } }
  /* ---------- the page in the phone ---------- */
  fill(box) { this.page = box; this.paint(true); }
  paint(all) {
    const box = this.page; if (!box || !(all || (box.isConnected && box.offsetParent))) return; const { a, lot, open } = this, w = this.words(), make = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
    const key = open + '|' + a?.n + '|' + a?.least + '|' + (a?.high?.[2] || 0) + '|' + lot.type + (this.saved.kept || ''); if (key !== this.made || !box.firstChild) { this.made = key; const card = make('div', '', 'home mine'), swatch = make('i', '', 'dot'); swatch.style.background = PAINTS[lot.color][1]; const name = make('b', SPECS[lot.type].name); name.prepend(swatch); this.bits = [make('span'), make('small'), make('small')]; card.append(name, ...this.bits); const acts = make('div', '', 'acts');
      if (open && a.high?.[2]) card.append(make('small', 'You have the highest bid. Your money is held until somebody bids more.')); else if (open) { const step = stepOf(a.least); [0, step * 2, step * 6].forEach((more) => { const b = make('button', usd(a.least + more)); b.type = 'button'; b.setAttribute('aria-label', 'Bid ' + usd(a.least + more)); b.onclick = () => this.bid(more); acts.append(b); }); card.append(make('small', 'Tap to bid:'), acts); } const kept = this.saved.kept || []; box.replaceChildren(card, ...(kept.length ? [make('p', `Waiting for a place in a garage: ${kept.map((k) => SPECS[k].name).join(', ')}. ${this.full()}.`)] : []), make('p', 'You win this car with this paint and the race engine. If somebody bids more, your money comes back at once. A bid in the last seconds adds time. The stage is at the start plaza.')); }
    this.bits[0].textContent = w[2]; this.bits[1].textContent = `${PAINTS[lot.color][0]}, race engine`; this.bits[2].textContent = open ? (a.high ? `Highest bid: ${w[1]}` : `No bids yet. ${w[1]}`) : `Starts in ${w[2]}. ${w[1]}`; }
}
