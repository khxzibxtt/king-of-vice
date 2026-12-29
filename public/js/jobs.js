// Money, robbing shops, and the bank together with friends. Taxi, deliveries and all other jobs: work.js and work.mjs.
// One job at a time. this.job says what is going on, this.goal where to go: a ring in the world and a line on the map
import * as THREE from 'three';
import { KIT } from './bodykit.js';
import * as C from './city.js';
import { Shape } from './worldmesh.js';
import { bx, cyl } from './breaks.js';
import { PersonView } from './models.js';
import { flood, route } from './roads.js';
import { metres } from './places.js';
import { SPECS } from './physics.js';
import { clock } from './race.js';
import { CASH, HOMES } from './config.js';
const { clamp } = C, rnd = Math.random, g = C.newGround(), K = C.KERB, B = C.BANK;
export const usd = (n) => '$' + Math.round(n).toLocaleString('en-US'), RICH = 999999999;
export const PRICE = { ferrari: 40000, plane: 60000, g2: 1500, g3: 2500, g4: 5000, g5: 15000 }, OLD = Object.keys(PRICE); PRICE.g10 = 12000; // everything else is free. g: a weapon. OLD: what players had before there was money
Object.assign(PRICE, { rims: 3000, neon: 5000, ...Object.fromEntries(HOMES.map((h) => [h.id, h.price])), bike: 12000, dirt: 5000, boat: 20000, sub: 60000, heli: 150000, magnet: 250000, airliner: 400000, ...Object.fromEntries(KIT.map((k, n) => ['kit' + n, k[2]])) }); for (const t of Object.keys(SPECS)) [5000, 15000, 30000].forEach((n, k) => { PRICE['e' + (k + 1) + t] = n; }); // e: an engine for one car
const glow = () => { const c = document.createElement('canvas'), q = c.getContext('2d'), f = q.createLinearGradient(0, 0, 0, 64); c.width = 4; c.height = 64; f.addColorStop(0, 'rgba(255,255,255,0)'); f.addColorStop(.75, 'rgba(255,255,255,.35)'); f.addColorStop(1, 'rgba(255,255,255,.95)'); q.fillStyle = f; q.fillRect(0, 0, 4, 64); return new THREE.CanvasTexture(c); };

/* ---------- the vault: door, drill, and what lies behind it ---------- */
const PILES = [-15, -9.5, -4, 4, 9.5, 15].map((u) => ({ x: B.x + u, z: B.z - 23.6 })), BAG = 12000, STEEL = [.62, .65, .7], DARK = [.16, .17, .2], GOLD = [1.15, .74, .16], NOTE = [.42, .66, .4];
function doorShape() { // hangs on its left edge, so x runs from 0 to 4.4
  const s = new Shape(), disc = (r, t, z, n = 40) => new THREE.CylinderGeometry(r, r, t, n).rotateX(Math.PI / 2).translate(2.2, 2.18, z); s.add(bx(4.36, 4.32, .34, 2.2, 2.18, 0), [.4, .43, .48]).add(disc(2.02, .16, .2), STEEL).add(disc(1.72, .1, .3), [.5, .53, .58]).add(disc(.5, .16, .36, 24), STEEL).add(disc(1.9, .1, -.2), STEEL);
  for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283; s.add(new THREE.CylinderGeometry(.085, .085, .1, 10).rotateX(Math.PI / 2).translate(2.2 + Math.cos(a) * 1.87, 2.18 + Math.sin(a) * 1.87, .31), DARK); } for (let k = 0; k < 5; k++) s.add(new THREE.CylinderGeometry(.045, .045, 1.9, 8).rotateZ(k * Math.PI / 5).translate(2.2, 2.18, .5), GOLD); s.add(new THREE.TorusGeometry(.95, .055, 8, 32).translate(2.2, 2.18, .5), GOLD).add(bx(.5, .7, .14, 3.75, 2.1, .3), DARK).add(bx(.34, .2, .03, 3.75, 2.28, .38), [.2, 1, .4], .9); return s.geo();
}
function pileShape(gold) { const s = new Shape(); s.add(bx(2, .09, 1.1, 0, .72, 0), DARK); for (const x of [-.9, .9]) for (const z of [-.45, .45]) s.add(bx(.07, .7, .07, x, .36, z), STEEL); if (gold) for (let y = 0; y < 4; y++) for (let k = 0; k < 6 - y; k++) for (const z of [-.24, .24]) s.add(new THREE.CylinderGeometry(.095, .15, .13, 4, 1).rotateY(Math.PI / 4).scale(1, 1, 1.9).translate((k - (5 - y) / 2) * .27, .84 + y * .135, z), [[1.2, .78, .18], [.98, .6, .1]][(k + y) % 2]); else for (let y = 0; y < 4; y++) for (let k = 0; k < 6; k++) for (const z of [-.28, .06, .36]) { if (y === 3 && (k + (z > 0)) % 3 === 0) continue; const j = ((k * 7 + y * 5) % 5 - 2) * .006; s.add(bx(.26, .1, .3, (k - 2.5) * .3 + j, .82 + y * .105, z + j), NOTE).add(bx(.264, .102, .07, (k - 2.5) * .3 + j, .82 + y * .105, z + j), [.95, .92, .8]); } return s.geo(); }
const drillShape = () => new Shape().add(bx(.5, .34, .62, 0, 0, .55), [.95, .55, .08]).add(bx(.36, .1, .4, 0, .22, .55), DARK).add(cyl(.11, .11, .3, 0, 0, 0, 14).rotateX(Math.PI / 2).translate(0, 0, .12), STEEL).add(bx(.1, 1.7, .1, -.18, -.95, .7), DARK).add(bx(.1, 1.7, .1, .18, -.95, .7), DARK).add(bx(.12, .06, .02, 0, .08, .87), [1, .15, .1], 1).geo();

export class Jobs {
  constructor(scene, on) { // on: {G, plain, sound, dust, say, police, fight, net, keep, saved, show}
    Object.assign(this, on); this.scene = scene; this.job = null; this.goal = null; this.bag = 0; this.path = []; this.tick = this.beep = this.tip = 0; this.money = on.saved.cash ?? 1000; this.log = on.saved.log || []; this.own = new Set(on.saved.own || (on.saved.plays ? OLD : [])); if (!on.saved.own) on.keep({ own: [...this.own] }); this.shops = C.STORES.filter((s) => s.kind === 'mart').map((s) => ({ x: s.till[0], z: s.till[1], kx: s.clerk[0], kz: s.clerk[1], rest: 0 }));
    const ring = this.ring = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 40, 1, true).translate(0, .5, 0), new THREE.MeshBasicMaterial({ map: glow(), color: 0xffd23a, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false })); ring.renderOrder = 6; const arrow = this.arrow = new THREE.Mesh(new THREE.ConeGeometry(.62, 1.3, 4).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: 0xffd23a, toneMapped: false, fog: false })); ring.visible = arrow.visible = false; scene.add(ring, arrow);
    /* the bank */
    const door = this.door = new THREE.Mesh(doorShape(), on.plain), drill = this.drill = new THREE.Mesh(drillShape(), on.plain), geos = [pileShape(true), pileShape(false)]; door.position.set(B.door[0] - 2.2, K + .54, B.door[1] + .02); drill.position.set(B.x + .9, K + 2.5, B.door[1] + .36); drill.visible = false; this.piles = PILES.map((p, k) => { const m = new THREE.Mesh(geos[k % 2], on.plain); m.position.set(p.x, K + .54, p.z); m.scale.setScalar(1.4); m.visible = false; scene.add(m); C.addBox(p.x - 1.4, p.x + 1.4, 0, K + 1.6, p.z - .8, p.z + .8); return m; }); scene.add(door, drill);
    this.vault = { p: 0, open: 0, rest: 0, turn: 0, quiet: 0, sent: 0, crew: new Map(), take: 0, box: this.wall() }; this.sign(); this.safes();
  }
  wall() { return C.addBox(B.x - 2.2, B.x + 2.2, 0, K + 5, B.door[1] - .6, B.door[1] + .1); }
  safes() { // little safes all along the walls of the vault
    const c = document.createElement('canvas'), q = c.getContext('2d'); c.width = c.height = 256; q.fillStyle = '#4d545e'; q.fillRect(0, 0, 256, 256); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const X = x * 64, Y = y * 64, f = q.createLinearGradient(X, Y, X + 64, Y + 64); f.addColorStop(0, '#b9c0ca'); f.addColorStop(1, '#868e9a'); q.fillStyle = f; q.fillRect(X + 3, Y + 3, 58, 58); q.strokeStyle = '#d9dee6'; q.strokeRect(X + 7, Y + 7, 50, 50); q.fillStyle = '#c99a2e'; q.beginPath(); q.arc(X + 46, Y + 34, 5, 0, 7); q.fill(); q.fillStyle = '#23262c'; q.fillRect(X + 45, Y + 32, 2, 5); q.fillStyle = '#e9e4d2'; q.fillRect(X + 16, Y + 14, 22, 9); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; const m = new THREE.MeshBasicMaterial({ map: t }), put = (w, x, z, turn) => { const p = new THREE.PlaneGeometry(w, 5.6), uv = p.attributes.uv; for (let k = 0; k < 4; k++) uv.setXY(k, uv.getX(k) * Math.round(w / 2.8), uv.getY(k) * 2); const o = new THREE.Mesh(p, m); o.position.set(x, K + .54 + 2.8, z); o.rotation.y = turn; this.scene.add(o); }; put(35.8, B.x, B.z - 25.96, 0); put(6.9, B.x - 17.96, B.z - 22.5, Math.PI / 2); put(6.9, B.x + 17.96, B.z - 22.5, -Math.PI / 2);
  }
  sign() { const c = document.createElement('canvas'), q = c.getContext('2d'); c.width = 1024; c.height = 128; q.fillStyle = '#e9b949'; q.font = '700 104px Georgia,"Times New Roman",serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('BANK OF VICE', 512, 68, 980); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(13, 1.6), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false })); m.position.set(B.x, K + 7.2, B.z - 1.13); this.scene.add(m); }

  /* ---------- money ---------- */
  get cash() { return this.G.boss ? RICH : this.money; }
  has(k) { return !PRICE[k] || !!this.G.boss || this.own.has(k) || !!this.perk?.has(k); } // perk: what the code for the top level lends you
  feat(k) { this.net.ask('feat', k); } // XP for something your own game saw, see LEVEL.feats
  earn(n, why, log = why) { n = Math.round(n); if (!n) return; this.money = Math.max(0, this.money + n); this.log.unshift([n, (log || (n > 0 ? 'Earned' : 'Paid')).replace(/:$/, '')]); this.log.length = Math.min(25, this.log.length); this.keep({ cash: this.money, log: this.log }); this.gain = { n, t: 2.6 }; if (n > 0) this.sound.cash(); if (why) this.say(`${why} ${usd(Math.abs(n))}`, 3600); }
  buy(k, name) { const n = PRICE[k]; if (this.has(k)) return true; if (this.money < n) { this.say(`You need ${usd(n - this.money)} more. Open the phone, then Jobs, and take one`, 4200); return false; } this.own.add(k); this.keep({ own: [...this.own] }); this.earn(-n, '', 'Bought ' + (name || 'something')); this.sound.cash(); return true; }
  busted(stars) { this.bag = 0; const n = Math.min(this.money, 250 * stars); if (n && !this.G.boss) setTimeout(() => this.earn(-n, 'You paid a fine of'), 3800); }

  /* ---------- where to go ---------- */
  to(x, z, r = 4, y) { this.goal = { x, z, r, y: y ?? C.ground(x, z, 40, g).y, far: flood(x, z) }; this.tick = 0; return this.goal; }
  get me() { return this.G.driving ? this.G.v : this.G.w; }
  at(slow = true) { const { goal: o, me } = this; return !!o && Math.hypot(me.x - o.x, me.z - o.z) < o.r + (this.G.driving ? 1.5 : 0) && Math.abs(me.y - o.y) < 4 && (!slow || Math.hypot(me.vx, me.vz) < 1.8); }
  stop(text) { if (this.job?.work) { this.net.ask('rest'); this.work.t = null; } if (this.job?.kind === 'bags') this.skip = this.trunks.cash(); if (text) this.say(text, 3400); this.job = this.goal = null; this.path = []; this.bag = 0; this.vault.take = 0; if (this.rider) this.rider.on = false; }
  start(kind) { // from the phone. The same job again stops it
    if (this.job?.kind === kind) return this.stop('Job stopped'); if (this.fight.dead) return; this.stop(); const { me } = this; if (this.work.start(kind)) return;
    if (kind === 'shop') { const s = this.shops.filter((q) => q.rest <= 0).sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z))[0]; if (!s) return this.say('Every shop was just robbed. Try again in a few minutes', 3600); this.job = { kind, step: 'go', text: 'Go to the shop on foot, with a gun in your hand' }; this.to(s.x, s.z, 1.6); }
    else { if (this.vault.rest > 0) return this.say(`The vault is empty. Come back in ${Math.ceil(this.vault.rest / 60)} min`, 3600); this.job = { kind, step: 'go', text: 'Go into the bank, with a gun in your hand' }; this.to(B.x, B.z - 6, 2.4); } this.sound.radio2();
  }

  walker(x, z, yaw) { const r = this.rider ||= { view: new PersonView(this.scene) }; r.view.dress('random'); Object.assign(r, { on: true, x, z, yaw, tx: null, act: 16, t: 0 }); return r; }
  /* ---------- robberies ---------- */
  rob(dt) { // the shops: stand in front of the shopkeeper with a gun
    const { G, fight } = this, w = G.w, on = !G.driving && !G.menu && !fight.dead; for (const s of this.shops) s.rest -= dt; const s = this.shops.reduce((a, b) => (Math.hypot(a.x - this.me.x, a.z - this.me.z) < Math.hypot(b.x - this.me.x, b.z - this.me.z) ? a : b)), d = Math.hypot(s.x - this.me.x, s.z - this.me.z), k = this.keeper, near = d < 70 && s.rest < 175;
    if (near && !k) (this.keeper = { view: new PersonView(this.scene) }).view.dress('random'); if (k) { k.on = near; k.x = s.kx; k.z = s.kz; k.yaw = -Math.PI / 2; k.act = s.held > 0 ? 11 : s.rest > 0 ? 10 : 0; } if (s.held > 0) s.held -= dt; if (!on || d > 2.4 || s.rest > 0) { if (s.got) this.leave(s); if (on && d < 2.4 && !s.got) this.hint('This shop was just robbed'); return; }
    if (!fight.gun) return; /* a customer */ s.held = 1.2; if (!s.got) { s.got = 1; s.t = 0; if (this.job?.kind !== 'shop') this.stop(); this.job = { kind: 'shop', step: 'fill' }; this.goal = null; this.path = []; this.police.crime('shop'); }
    s.t += dt; this.bag += dt * (480 + 160 * Math.sin(s.t * 3)); this.job.text = `Filling the bag: ${usd(this.bag)}. Leave when you want`; if ((this.beep -= dt) < 0) { this.beep = .35; this.sound.click(); } if (s.t > 9) { this.leave(s); this.say('The till is empty. Run!', 2600); }
  }
  leave(s) { s.got = 0; s.rest = 180; if (this.job?.kind === 'shop' && this.bag > 0) this.run(); }
  over() { if (this.bag > CASH.pocket) { this.trunks.bag(this.bag - CASH.pocket); this.bag = CASH.pocket; } } // what does not fit in your pockets goes into duffel bags
  bags() { // robbery money in your arms or in your car: bring it to the safe house
    const n = this.trunks.cash(), D = CASH.drop; if (!n) { if (this.job) this.stop(); this.skip = 0; return; } if (!this.job) { if (n === this.skip) return; this.job = { kind: 'bags' }; this.to(D.x, D.z, D.r); } this.job.text = `${this.police.stars ? 'Lose the police, then bring' : 'Bring'} ${usd(n)} to ${D.name}`; }
  run() { this.over(); Object.assign(this.job, { step: 'run', time: null }); this.goal = null; this.path = []; this.job.at = performance.now(); this.police.crime(this.job.kind === 'bank' ? 'bank' : 'shop'); }
  escape() { this.job.text = `Lose the police to keep ${usd(this.bag + this.trunks.cash())}`; if (!this.police.stars && performance.now() - this.job.at > 4000) { if (this.bag > 0) this.feat(this.job.kind === 'bank' ? 3 : 2); this.earn(this.bag, 'You got away with'); this.stop(); } }
  hint(text) { if (this.tip > 0) return; this.tip = 5; this.say(text, 2600); }

  /* ---------- the bank ---------- */
  bank(dt) {
    const { vault: a, G, fight, net, police } = this, w = G.w, on = !G.driving && !G.menu && !fight.dead, now = performance.now(), inHall = on && Math.abs(w.x - B.x) < 18.2 && w.z < B.z - 1 && w.z > B.z - 27, j = this.job; a.rest -= dt; const drilling = [...a.crew.values()].filter((t) => now - t < 1700).length;
    const crew = j?.kind === 'team'; if (inHall && !crew && !fight.gun && a.rest <= 0 && a.open <= 0) this.hint('Take out a gun first'); const mine = inHall && !crew && fight.gun > 0 && a.open <= 0 && a.rest <= 0 && Math.abs(w.x - B.x) < 3 && w.z < B.door[1] + 3.2;
    if (mine) { if (this.job?.kind !== 'bank') this.stop(); this.job ||= { kind: 'bank' }; const q = this.job; q.step = 'drill'; this.goal = null; this.path = []; q.text = `Drilling the vault: ${Math.floor(a.p * 100)}%${drilling ? `, ${drilling + 1} drills` : ''}`; if (a.p > .4) police.crime('alarm'); if ((a.sent -= dt) < 0) { a.sent = .8; net.event('bank', 1, a.p); } } else if (j?.step === 'drill' && a.open <= 0) { j.text = `Go back to the vault door: ${Math.floor(a.p * 100)}%`; if (!inHall && Math.hypot(this.me.x - B.x, this.me.z - B.z) > 70) this.stop('You left the bank'); }
    const n = (mine ? 1 : 0) + drilling; if (n && a.open <= 0) { a.quiet = 0; a.p += dt / 42 * (1 + (n - 1) * .8); if ((a.tick = (a.tick || 0) - dt) < 0) { a.tick = .16; const loud = fight.far(B.x, B.door[1]); this.dust.burst('spark', B.x + .9, K + 2.5, B.door[1] + .2, 3, 0, 5); if (rnd() < .5) this.sound.drill(loud * .7); } if (a.p >= 1 && mine) { net.event('bank', 2, 150); this.unlock(150); } } else if (a.p > 0 && a.open <= 0 && (a.quiet += dt) > 8) a.p = Math.max(0, a.p - dt / 20); this.drill.visible = n > 0 && a.open <= 0;
    if (a.open > 0) { // everybody inside fills their own bag
      a.open -= dt; if (a.host && (a.sent -= dt) < 0) { a.sent = 6; net.event('bank', 2, a.open); } if (inHall && !crew && w.z < B.door[1] - .4) { const k = this.piles.findIndex((m) => m.visible && Math.abs(m.position.x - w.x) < 1.9 && Math.abs(m.position.z - w.z) < 2.1); if (this.job?.kind !== 'bank') { this.stop(); this.job = { kind: 'bank' }; } const q = this.job; q.step = 'grab'; if (k >= 0) { if (a.take <= 0) police.crime('alarm'); a.take += dt; if ((this.beep -= dt) < 0) { this.beep = .2; this.sound.click(); } if (a.take > 2) { a.take = .01; this.piles[k].visible = false; this.bag += BAG * (1 + .25 * Math.min(4, a.team || 0)); this.over(); this.sound.cash(); } } q.text = this.piles.some((m) => m.visible) ? `In your bag: ${usd(this.bag)}. Walk to the gold and the money` : `${usd(this.bag)}! Get out of here`; }
      else if (this.job?.step === 'grab' && !inHall) { if (this.bag > 0) this.run(); else this.stop(); } else if (this.job?.kind === 'bank' && /go|drill/.test(this.job.step)) this.job.text = 'The vault is open. Go in'; if (a.open <= 0) this.lock(); }
    if (this.bag > 0 && this.job?.kind === 'bank' && inHall) police.crime('alarm'); a.turn += ((a.open > 0 || a.free ? 1 : 0) - a.turn) * Math.min(1, dt * 1.6); this.door.rotation.y = -a.turn * 1.9;
    if ((n && a.p > .4) || a.open > 0) { if ((a.bell = (a.bell || 0) - dt) < 0) { a.bell = .42; const l = fight.far(B.x, B.z) * .16; if (l > .004) this.sound.tone(l, .3, 'square', 940, 700); } }
  }
  free(on) { const a = this.vault; if (!!a.free === on) return; a.free = on; if (on) { C.removeBox(a.box); this.sound.clang(this.fight.far(B.x, B.z), .35); } else if (a.open <= 0) this.shut(); } // the door during the big heist of a crew
  shut() { const a = this.vault, w = this.G.w; if (!this.G.driving && Math.abs(w.x - B.x) < 18.2 && w.z < B.door[1] + .8 && w.z > B.z - 27) w.place(B.x, K + .6, B.door[1] + 1.6, 0); C.removeBox(a.box); a.box = this.wall(); }
  unlock(secs, host = true) { const a = this.vault; if (a.open > 0) return; a.open = secs; a.host = host; a.p = 0; a.take = 0; a.team = [...this.G.friends.values()].filter((f) => f.at && Math.hypot(f.at[0] - B.x, f.at[2] - B.z) < 45).length; C.removeBox(a.box); for (const m of this.piles) m.visible = true; const loud = this.fight.far(B.x, B.z); this.sound.clang(loud, .35); this.sound.boom(loud * .3); if (Math.hypot(this.me.x - B.x, this.me.z - B.z) < 60) this.say(a.team ? `The vault is open! ${a.team + 1} robbers: everyone gets ${25 * Math.min(4, a.team)}% more` : 'The vault is open! Fill your bag', 4200); }
  lock() { const a = this.vault; a.open = 0; a.rest = 240; a.host = false; a.crew.clear(); for (const m of this.piles) m.visible = false; if (!a.free) this.shut(); if (this.job?.kind === 'bank' && this.job.step !== 'run') { if (this.bag > 0) this.run(); else this.stop('The vault closed'); } }
  heard(id, a) { const [what, x] = a; if (what === 1) { this.vault.crew.set(id, performance.now()); if (this.vault.open <= 0 && this.vault.rest <= 0 && x < 1) this.vault.p = Math.max(this.vault.p, x); } else if (what === 2 && x > 0 && x <= 150 && this.vault.rest <= 0) this.unlock(x, false); }

  /* ---------- every frame ---------- */
  person(r, dt) { // the passenger and the shopkeeper
    if (!r) return; const see = r.on && r.view.kind !== -1 && Math.hypot(r.x - this.me.x, r.z - this.me.z) < 120; let sp = 0; if (r.on && r.tx != null) { const dx = r.tx - r.x, dz = r.tz - r.z, d = Math.hypot(dx, dz); if (d > .1) { sp = Math.min(2.6, d / dt); r.x += dx / d * sp * dt; r.z += dz / d * sp * dt; r.yaw = Math.atan2(dx, dz); } r.act = d > .3 ? 1 : 0; } r.view.root.visible = see; if (see) { const y = C.ground(r.x, r.z, C.terrain(r.x, r.z) + 1.2, g).y; r.view.update(r.x, y, r.z, r.yaw, r.act, sp, dt); this.shadows.add(r.x, y, r.z, 0, .95, .95, .45, 1); }
  }
  update(dt, t, shadows) {
    const { G, fight, me } = this; this.shadows = shadows; this.tip -= dt; if (this.gain && (this.gain.t -= dt) < 0) this.gain = null; if (fight.dead > 0 && this.job && this.job.kind !== 'team') this.stop(this.bag > 0 ? 'You lost the money' : ''); this.rob(dt); this.bank(dt); const j = this.job; if (j && !G.menu) { if (j.kind === 'bags') this.bags(); else if (j.step === 'run') this.escape(); else if (j.work) this.work.run(dt); else if (this.race.on) this.race.run(dt); } else if (!j && !G.menu && !(fight.dead > 0)) this.bags();
    this.person(this.rider, dt); this.person(this.keeper, dt); const o = this.goal; if (o && (this.tick -= dt) < 0) { this.tick = .5; const p = route(me.x, me.z, o.far); this.path = Math.hypot(me.x - o.x, me.z - o.z) < 40 ? [[o.x, o.z]] : [...p, [o.x, o.z]]; const m = Math.hypot(me.x - o.x, me.z - o.z); o.m = m < 60 ? m : Math.max(m, metres(me.x, me.z, o.far)); }
    this.ring.visible = this.arrow.visible = !!o && !G.menu; if (o) { const b = Math.sin(t * 3); this.ring.position.set(o.x, o.y + .03, o.z); this.ring.scale.set(o.r, 1.5 + b * .15, o.r); this.arrow.position.set(o.x, o.y + 4.4 + b * .3, o.z); this.arrow.rotation.y = t * 2; const k = clamp(Math.hypot(me.x - o.x, me.z - o.z) / 45, 1, 4); this.arrow.scale.setScalar(k); this.arrow.position.y += (k - 1) * 1.6; }
  }
  get line() { const j = this.job, o = this.goal; if (!j) return null; const m = o?.m; return { text: j.hint || j.text || '', far: j.hint || !m ? '' : m > 950 ? (m / 1000).toFixed(1) + ' km' : Math.round(m / 10) * 10 + ' m', info: j.info || '', time: j.time == null ? '' : j.up ? clock(j.time) : Math.floor(j.time / 60) + ':' + String(Math.floor(j.time % 60)).padStart(2, '0'), low: !j.up && j.time != null && j.time < 10 }; }
}
