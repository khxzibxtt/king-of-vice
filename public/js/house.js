// Your homes: each has a garage that keeps cars, and rooms to live in. Where they stand: HOUSES in city.js, what they cost: HOMES in config.js
import * as THREE from 'three';
import * as C from './city.js';
import { usd } from './jobs.js';
import { HOMES, TYPES } from './config.js';
import { SPECS } from './physics.js';
const near = (w, p, r) => Math.hypot(w.x - p[0], w.z - p[1]) < r, by = (w, V, list, r) => list.some((p) => Math.hypot(w.x - p[0], w.z - p[2]) < r && Math.abs(w.y - V.y - p[1]) < 1.6); // by: next to one of these places, on the same floor
const fits = (s) => !s.fly && !s.boat && !s.track && s.hz < 2.95 && s.top < 2.6;
const pic = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return [c.getContext('2d'), t]; }, type = (g, text, x, y, n, col, wide) => { g.font = `900 ${n}px "Arial Black","Segoe UI Black",Roboto,Arial,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(text, x, y, wide); };

let roll = null; // the picture on every garage door
class House {
  constructor(world, on, V, n) { // on: see Homes
    Object.assign(this, on); this.V = V; this.n = n; this.home = HOMES[n]; const X = V.x1 - .15, Y = V.y, scene = this.root = new THREE.Group(); world.add(scene); this.X = X; this.pals = []; this.slots = V.slots.map((_, k) => (n ? on.saved.garages?.[this.home.id] : on.saved.garage)?.[k] || null); this.spots = []; this.word = ''; this.wait = this.tv = 0; this.own = null;
    if (!roll) { const [g, slats] = pic(512, 256); for (let k = 0; k < 13; k++) { const y = k * 20, f = g.createLinearGradient(0, y, 0, y + 20); f.addColorStop(0, '#5c636e'); f.addColorStop(.12, '#f1f2f3'); f.addColorStop(1, '#c9cdd3'); g.fillStyle = f; g.fillRect(0, y, 512, 20); } roll = new THREE.MeshLambertMaterial({ map: slats, side: THREE.DoubleSide }); }
    this.doors = V.doors.map(([a, b]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(b - a, V.high).rotateY(Math.PI / 2), roll); m.position.set(X, Y + V.high, (a + b) / 2); scene.add(m); return { a, b, m, u: 1, wall: () => C.addBox(X - .16, X + .16, Y, Y + V.high, a, b) }; });
    const wood = new THREE.MeshLambertMaterial({ color: 0x6b3f22 }), brass = new THREE.MeshLambertMaterial({ color: 0xe0b050 }), [a, b] = V.front, leaf = new THREE.Group(), slab = new THREE.Mesh(new THREE.BoxGeometry(.07, 2.28, b - a - .02).translate(0, 1.15, (b - a) / 2), wood); leaf.add(slab); for (const s of [-1, 1]) { const k = new THREE.Mesh(new THREE.BoxGeometry(.05, .3, .04).translate(s * .07, 1.1, b - a - .14), brass); leaf.add(k); } leaf.position.set(X, Y, a); scene.add(leaf); this.doors.push({ a, b, leaf, u: 1, wall: () => C.addBox(X - .16, X + .16, Y, Y + 2.3, a, b) }); for (const d of this.doors) { d.box = d.wall(); this.move(d); }
    for (const [a, b] of V.wins) { const pane = new THREE.Mesh(new THREE.PlaneGeometry(b - a, 2.6).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x9fd4e6, transparent: true, opacity: .16, side: THREE.DoubleSide, depthWrite: false })); pane.position.set(X, Y + 1.75, (a + b) / 2); pane.renderOrder = 7; scene.add(pane); C.addBox(X - .05, X + .05, Y + .45, Y + 3.05, a, b); }
    [this.show2, this.screen] = pic(256, 144); const glow = new THREE.MeshBasicMaterial({ map: this.screen, toneMapped: false }); for (const [x, y, z] of V.tvs) { const tv = new THREE.Mesh(new THREE.PlaneGeometry(2.86, 1.58), glow); tv.position.set(x, Y + y, z); scene.add(tv); }
    const [q, board] = pic(512, 256), [sx, sz] = V.sale, sign = new THREE.Mesh(new THREE.BoxGeometry(.07, 1.05, 2.1), [0, 1, 2, 3, 4, 5].map((k) => (k < 2 ? new THREE.MeshBasicMaterial({ map: board }) : new THREE.MeshLambertMaterial({ color: 0x3a2a1c })))), post = new THREE.MeshLambertMaterial({ color: 0x3a2a1c }); this.q = q; this.board = board; sign.position.set(sx, Y + 1.75, sz); scene.add(sign); for (const s of [-.9, .9]) { const p = new THREE.Mesh(new THREE.BoxGeometry(.08, 2.3, .08), post); p.position.set(sx - .02, Y + 1.15, sz + s); scene.add(p); } C.addBox(sx - .1, sx + .1, Y, Y + 2.3, sz - 1.05, sz + 1.05, 'lamp');
  }
  inside(o) { const { V } = this; return o.x > V.x0 && o.x < V.x1 && o.z > V.z0 && o.z < V.z1; } inGarage(o) { return this.inside(o) && o.z < this.V.wall; }
  paint() { const { q, guest, G, home } = this, own = this.own || guest, who = this.own ? G.name : guest?.name; q.fillStyle = own ? '#0f2a44' : '#c8202c'; q.fillRect(0, 0, 512, 256); q.strokeStyle = '#ffffff'; q.lineWidth = 8; q.strokeRect(12, 12, 488, 232); if (own) { type(q, (who || 'YOUR').toUpperCase() + (who ? "'S" : ''), 256, 92, 70, '#ffd23a', 450); type(q, 'HOUSE', 256, 176, 70, '#ffffff', 450); } else { type(q, 'FOR SALE', 256, 66, 76, '#ffffff', 450); type(q, usd(home.price), 256, 140, 64, '#ffd23a', 450); type(q, `GARAGE FOR ${this.slots.length} CARS`, 256, 204, 34, '#ffffff', 450); } this.board.needsUpdate = true; }
  move(d) { // puts a door where it belongs. u: how far it is shut
    if (d.leaf) { d.leaf.rotation.y = -(1 - d.u) * 1.75; return; } const { position: p, uv } = d.m.geometry.attributes; for (const k of [2, 3]) p.setY(k, -this.V.high * d.u); for (const k of [0, 1]) { p.setY(k, 0); uv.setY(k, d.u); } p.needsUpdate = uv.needsUpdate = true; d.m.geometry.computeBoundingSphere(); d.m.visible = d.u > .02;
  }
  swing(d, open, dt) { const u = C.clamp(d.u + (open ? -dt : dt) / (d.leaf ? .45 : .9), 0, 1); if (u === d.u) return; if (open && d.u === 1) { if (d.leaf) this.sound.click(); else this.sound.clang(.16, .5); } d.u = u; this.move(d); /* the solid part is always exactly as big as the door you see */ if (d.leaf) { if (u < .9 && d.box) { C.removeBox(d.box); d.box = null; } else if (u >= .9 && !d.box) d.box = d.wall(); } else if (u <= .02) { if (d.box) C.removeBox(d.box); d.box = null; } else { d.box ||= d.wall(); d.box.y0 = this.V.y + (u > .985 ? 0 : this.V.high * (1 - u) - .06); } }

  /* ---------- the cars in the garage. A car that lives here is standing in its place whenever you drive another one ---------- */
  park() { // you got out in here: this is the car's place from now on
    const { G, slots, V } = this, v = G.v; if (!this.own || !this.inGarage(v)) return; if (!fits(v.s)) return this.say('This one is too big to live in the garage', 3000); let k = slots.indexOf(v.type); if (k < 0) { const s = slots.map((t, n) => [Math.abs(V.slots[n] - v.z), n, t]).sort((a, b) => a[0] - b[0]).find((q) => !q[2]); if (!s) return this.say('This garage is full. Open the phone, then Homes, to move a car out', 4200); k = s[1]; this.put(k, v.type); this.sound.win(); }
    const hurt = v.hp < 249 || G.view.skin; this.say(`Your ${v.s.name} is saved in your garage.${hurt ? ' Tap FIX CAR to repair it.' : ''} ${slots.filter(Boolean).length} of ${slots.length} places used`, 3800);
  }
  put(k, type) { this.homes.forget(type); this.slots[k] = type; this.homes.store(); } // a car lives in one garage only
  out(k) { const s = this.spots[k]; if (s) this.parked.remove(s); this.spots[k] = null; }
  cars() {
    const { G, spots, guest, V } = this, me = G.seated ? G.car : G.w, close = Math.hypot(me.x - V.x0, me.z - V.wall) < 170, own = close && (this.own || !!guest), v = this.own ? G.v : { x: 1e6, z: 0 }; /* far away the cars are put out of the way, a friend's garage shows the friend's cars */ this.slots.forEach((mine, k) => { const [t, c] = this.own ? [mine] : guest?.cars[k] || [null], s = spots[k], z = V.slots[k]; if (s && (s.type !== t || s.color !== c || !own || (v.type === t && !G.away))) return this.out(k); if (!t || !own || (v.type === t && !G.away)) return; if (s && !s.taken && !s.body) return this.dress(s); if (s?.body && (Math.hypot(me.x - V.sx, me.z - z) < 60)) return; // pushed around: put back when you are away
      if (Math.abs(v.z - z) < 2.3 && Math.abs(v.x - V.sx) < 5.2) return; if (s) this.out(k); const q = spots[k] = this.parked.add(t, V.sx, z, Math.PI / 2, true); q.color = c; q.guest = !this.own; this.dress(q); });
  }

  /* ---------- things to do ---------- */
  use() { // F or the round button. Answers whether it did something
    if (this.word === 'BUY') { this.buy(this.home); return true; } if (this.word === 'SLEEP') { this.sleep(); return true; } if (this.word === 'CLOTHES') { this.clothes(); return true; } return false;
  }
  sleep() { if (this.asleep) return; this.asleep = true; document.body.classList.add('dark'); setTimeout(() => { this.fight.hp = 250; this.day = this.night(); this.save(); }, 950); setTimeout(() => { document.body.classList.remove('dark'); this.asleep = false; this.say(this.day ? 'Good morning! You feel great' : 'Good evening! You feel great', 3000); }, 1700); }
  door() { const { V } = this; return this.G.driving ? [V.x1 + V.out, (V.doors[0][0] + V.doors[0][1]) / 2, -Math.PI / 2] : [V.x1 + 2.2, (V.front[0] + V.front[1]) / 2, -Math.PI / 2]; } // where you arrive when you go home
  update(dt) {
    const { G, V, X } = this, me = G.seated ? G.car : G.w, own = G.owns(this.home.id), far = Math.hypot(me.x - V.x0 - 10, me.z - (V.z0 + V.z1) / 2); if (this.guest && (own || G.t > this.guest.until)) this.guest = null; const sign = (own ? G.name : this.guest?.name || '') + own; if (this.signed !== sign) { this.own = own; this.signed = sign; this.paint(); } this.root.visible = Math.hypot(this.cam.position.x - V.x1, this.cam.position.z - V.wall) < 260;
    if ((this.wait -= dt) < 0) { this.wait = .4; this.cars(); } if (far > 120) return this.tell(''); const pals = [...G.friends.values()].filter((f) => f.at).map((f) => ({ x: f.at[0], z: f.at[2], car: f.driving })), can = own || this.guest || pals.some((o) => this.inside(o)), all = [{ x: me.x, z: me.z, car: G.driving }, { x: G.v.x, z: G.v.z, still: true, off: G.away }, ...pals];
    for (const d of this.doors) this.swing(d, (d.u < 1 && all.some((o) => !o.off && Math.abs(o.x - V.x1) < (o.car || o.still ? 3.4 : .9) && o.z > d.a - 1 && o.z < d.b + 1)) /* never comes down on somebody */ || can && all.some((o) => { const dx = o.x - V.x1, dz = Math.max(d.a - o.z, o.z - d.b, 0); return o.still ? !d.leaf && Math.abs(dx) < G.v.s.hz + .7 && dz < 1 : o.car ? !d.leaf && dx < V.open && dx > -17 && dz < 2.2 : Math.abs(dx) < (d.leaf ? 2.7 : 7.5) && dz < (d.leaf ? .8 : .6); }), dt);
    const open = this.doors.some((d) => !d.leaf && d.u < 1) || this.inside(me) || this.inside({ x: this.cam.position.x, z: this.cam.position.z }); for (const s of this.spots) if (s) s.hide = !open; const w = G.w, foot = !G.seated && !G.menu && !this.fight.dead; if (!this.asleep) this.tell(!foot ? '' : !own ? (!this.guest && (near(w, V.sale, 3.2) || near(w, [V.x1 + .6, (V.front[0] + V.front[1]) / 2], 2.2)) ? 'BUY' : '') : by(w, V, V.beds, 1.5) ? 'SLEEP' : by(w, V, V.closets, 1.5) ? 'CLOTHES' : '');
    if (this.inside(me) && me.z > V.wall && (this.tv -= dt) < 0) { this.tv = .1; this.channel(G.t); }
  }
  tell(word) { if (word === this.word) return; this.word = word; this.show(); if (word) this.say(`${this.touch() ? 'Tap ' + word : 'Press F'} to ${{ BUY: `buy the ${this.home.name} for ${usd(this.home.price)}. Garage for ${this.slots.length} cars`, SLEEP: 'sleep until ' + (this.dark() ? 'morning' : 'the evening'), CLOTHES: 'change your clothes' }[word]}`, 3400); }
  channel(t) { if (this.draw) { this.draw(this.show2, t); this.screen.needsUpdate = true; return; } // other channels and the console: life.js. This is Vice TV: a sunset, a car that never stops, and the news
    const g = this.show2, f = g.createLinearGradient(0, 0, 0, 90); f.addColorStop(0, '#2a1a6e'); f.addColorStop(.6, '#ff4f8b'); f.addColorStop(1, '#ffb45c'); g.fillStyle = f; g.fillRect(0, 0, 256, 90); g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(178, 66, 24, 0, 7); g.fill(); g.fillStyle = '#1a1238'; for (let k = 0; k < 12; k++) { const x = ((k * 26 - t * 14) % 312 + 312) % 312 - 28, h = 16 + (k * 37 % 40); g.fillRect(x, 90 - h, 20, h); } g.fillStyle = '#23232b'; g.fillRect(0, 90, 256, 34); g.fillStyle = '#ffd23a'; for (let k = 0; k < 7; k++) g.fillRect(((k * 44 - t * 170) % 308 + 308) % 308 - 30, 106, 24, 3);
    const b = Math.sin(t * 17) * .7, x = 92 + Math.sin(t * .7) * 22; g.fillStyle = '#e0202e'; g.beginPath(); g.moveTo(x, 108 + b); g.lineTo(x + 2, 99 + b); g.lineTo(x + 20, 96 + b); g.lineTo(x + 32, 88 + b); g.lineTo(x + 54, 88 + b); g.lineTo(x + 68, 97 + b); g.lineTo(x + 84, 100 + b); g.lineTo(x + 86, 108 + b); g.fill(); g.fillStyle = '#9fd4e6'; g.fillRect(x + 34, 91 + b, 20, 5); for (const w of [18, 68]) { g.fillStyle = '#08080a'; g.beginPath(); g.arc(x + w, 109, 7, 0, 7); g.fill(); g.fillStyle = '#c8ccd4'; g.beginPath(); g.arc(x + w, 109, 3.4, 0, 7); g.fill(); }
    g.fillStyle = '#0c1730'; g.fillRect(0, 124, 256, 20); const news = `NEWS:  ${this.G.name || 'Somebody'} has a new house by the beach     *     Police are looking for a very fast car     *     Sharks are friendly today     *     `; g.font = '700 12px "Segoe UI",Roboto,Arial,sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; const wide = g.measureText(news).width, at = -(t * 38 % wide); g.fillText(news, at, 134); g.fillText(news, at + wide, 134); g.fillStyle = '#e0202e'; g.fillRect(212, 6, 38, 16); type(g, 'VICE', 231, 14, 11, '#ffffff', 34); this.screen.needsUpdate = true;
  }
}

/* ---------- all homes together: this is what the rest of the game talks to ---------- */
export class Homes {
  constructor(scene, on) { // on: {G, cam, parked, net, fight, say, sound, keep, saved, touch(), show(), renew(), dress(spot), color(type), buy(home), go(house), bring(type), night(), clothes(), save()}
    Object.assign(this, on); this.wait = 0; this.sent = ''; this.list = C.HOUSES.map((V, n) => new House(scene, { ...on, homes: this }, V, n));
  }
  get word() { return this.list.find((h) => h.word)?.word || ''; }
  use() { return this.list.some((h) => h.use()); }
  park() { for (const h of this.list) h.park(); }
  mine() { return this.list.filter((h) => this.G.owns(h.home.id)); }
  door() { return (this.list[0].own ? this.list[0] : this.mine()[0] || this.list[0]).door(); }
  forget(type) { for (const h of this.list) { const k = h.slots.indexOf(type); if (k >= 0) { h.out(k); h.slots[k] = null; } } }
  store() { const garages = {}; for (const h of this.list) if (h.n && h.slots.some(Boolean)) garages[h.home.id] = [...h.slots]; this.keep({ garage: [...this.list[0].slots], garages }); this.sent = ''; }
  update(dt) { for (const h of this.list) h.update(dt); if ((this.wait -= dt) < 0) { this.wait = 1; this.tell(); } }
  tell() { // friends near my home see my cars in it, in my colours. One number per place: vehicle + 100 for each colour
    const { G } = this, me = G.seated ? G.car : G.w, h = G.friends.size ? this.mine().map((h) => [Math.hypot(me.x - h.V.x1, me.z - h.V.wall), h]).filter((q) => q[0] < 120).sort((a, b) => a[0] - b[0])[0]?.[1] : null; if (!h) return void (this.sent = '');
    const cars = h.slots.slice(0, 14).map((t) => (!t || (G.v.type === t && !G.away) ? -1 : TYPES.indexOf(t) + 100 * (this.color(t) + 1))), s = h.n + ':' + cars; if (s === this.sent && G.t < this.next) return; this.sent = s; this.next = G.t + 4; this.net.event('hg', h.n, ...cars);
  }
  heard(name, [n, ...cars]) { const h = this.list[n]; if (!h || h.own) return; h.guest = { name, until: this.G.t + 11, cars: cars.map((c) => (c < 0 || !SPECS[TYPES[c % 100]] ? null : [TYPES[c % 100], Math.floor(c / 100) - 1])) }; }

  /* ---------- the page in the phone ---------- */
  fill(box) {
    const { G } = this, me = G.seated ? G.car : G.w, make = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; }, button = (text, act, label) => { const b = make('button', text); b.type = 'button'; if (label) b.setAttribute('aria-label', label); b.onclick = act; return b; }, own = this.mine(), v = G.v;
    box.replaceChildren(...this.list.map((h) => {
      const mine = own.includes(h), { name, area, price } = h.home, card = make('div', '', 'home' + (mine ? ' mine' : '')), used = h.slots.filter(Boolean).length, acts = make('div', '', 'acts'), far = Math.hypot(me.x - h.V.x1, me.z - h.V.wall); card.append(make('b', name), make('span', mine ? 'Yours' : usd(price), 'cost'), make('small', `${area}, ${far < 950 ? Math.round(far / 10) * 10 + ' m' : (far / 1000).toFixed(1) + ' km'} away. Garage: ${mine ? used + ' of ' + h.slots.length + ' places used' : h.slots.length + ' cars'}`));
      acts.append(button('Go there', () => this.go(h), 'Go to the ' + name)); if (mine && fits(v.s) && !G.ride && !h.slots.includes(v.type)) acts.append(button(`Keep the ${v.s.name} here`, () => { const k = h.slots.indexOf(null); if (k < 0) return this.say('This garage is full. Move a car out first', 3400); h.put(k, v.type); this.sound.win(); this.say(`The ${v.s.name} lives in the ${name} now`, 3400); this.fill(box); })); card.append(acts);
      if (mine) h.slots.forEach((t, k) => { if (!t) return; const row = make('div', '', 'car'), to = make('select'), car = SPECS[t].name; to.setAttribute('aria-label', 'Move the ' + car); to.append(new Option('Move', '')); for (const o of own) if (o !== h) { const full = o.slots.indexOf(null) < 0, p = new Option(o.home.name + (full ? ' (full)' : ''), o.n); p.disabled = full; to.append(p); } to.append(new Option('Take it out', 'out')); to.onchange = () => { if (to.value === 'out') { this.forget(t); this.store(); this.say(`The ${car} has no garage now. You can still call it with its code`, 3800); } else { const o = this.list[to.value]; o.put(o.slots.indexOf(null), t); this.say(`The ${car} moved to the ${o.home.name}`, 3400); } this.fill(box); };
        row.append(make('b', car), button('Bring', () => this.bring(t), 'Bring the ' + car), to); card.append(row); });
      return card; }));
  }
}
