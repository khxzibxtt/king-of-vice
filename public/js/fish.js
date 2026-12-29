// Fishing on your screen: rods, floats and lines of everybody, the REEL button and the catch log in the phone. The rules: fish.mjs on the server, the numbers: fishes.js
import * as THREE from 'three';
import * as C from './city.js';
import { Shape, at } from './worldmesh.js';
import { water, run, pull, FISH } from './fishes.js';
import { usd } from './jobs.js';
const { hypot, sin, cos, abs, min, max, round } = Math, $ = (id) => document.getElementById(id), LEN = 2.6, N = 9, P = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), D = new THREE.Vector3();
const LOST = { snap: 'The line broke! Let go when the bar turns red', gone: 'It got away! Hold REEL to pull it in', late: 'Too slow. Tap HOOK as soon as it bites', early: 'Too early. Wait for the bite', left: 'You moved too far away from your float' }, kg = (n) => n + ' kg';

export class Fisher {
  constructor(scene, on) { // on: {G, plain, net(), say, sound, person, closed(), touch()}
    Object.assign(this, on); this.scene = scene; this.all = new Map(); this.q = null; this.log = {}; this.wait = 0; this.spot = null; this.hold = false; const b = $('reelbtn'), up = () => this.pull(0);
    b.onpointerdown = (e) => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); this.pull(1); }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = up; b.oncontextmenu = (e) => e.preventDefault(); addEventListener('blur', up);
    addEventListener('keydown', (e) => { if (e.code !== 'Space' || !this.q || /INPUT/.test(e.target.tagName)) return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) this.pull(1); }, true); addEventListener('keyup', (e) => { if (e.code === 'Space') up(); }, true); }
  get mine() { return this.all.get(this.net().id); }
  pull(on) { if (!this.q || !!on === this.hold) return; run(this.q, (this.net().now() - this.t0) / 1000); this.hold = !!on; this.q.hold = on; this.net().ask('reel', on); }
  heard(m) {
    if (m.t === 'w') { for (const id of [...this.all.keys()]) this.drop(id); this.end(); return; } if (m[0] === 'n' && m[1] === 'cast') return this.say(m[2] === 'dry' ? 'No water in front of you' : 'You cannot fish here', 1800); if (m.t !== 'fish') return;
    if (m.id !== undefined) { if (m.st < 0) return this.drop(m.id); const o = this.all.get(m.id) || this.rig(m); if (m.st === 1 && o.st !== 1) o.dip = 1; o.st = m.st; if (m.id === this.net().id && m.st === 0) { this.sound.splash(4); this.say('Wait for a bite', 2200); } return; }
    if (m.news) return this.say(`${m.news[1]} caught a ${FISH.list[m.news[2]].name}, ${kg(m.news[3])}!`, 4600);
    if (m.log) this.log = m.log; if (m.bite) { this.sound.ping(1); this.say('A bite! Tap HOOK now', 1500); } if (m.over) { this.end(); if (LOST[m.over]) { this.sound.thud(.4); this.say(LOST[m.over], 2800); } }
    if (m.line) { const [seed, power, t0, t, near, tight, hold] = m.line, first = !this.q; this.q = { seed, power, t, near, tight, hold: first ? 0 : +this.hold }; this.t0 = t0; if (first) { this.hold = false; $('reel').hidden = false; document.body.classList.add('reeling'); this.say(`Hold ${this.touch() ? 'REEL' : 'Space'} to pull it in. Let go when the bar turns red`, 3400); } }
    if (m.got) { const [k, w, cash, fresh, best] = m.got, f = FISH.list[k]; this.end(); this.sound.splash(6); this.sound.win(); this.say(`${FISH.rare[f.rare].name}: ${f.name}, ${kg(w)}, ${usd(cash)}${fresh ? '. New fish!' : best ? '. Your biggest!' : ''}`, 4600); } }
  end() { this.q = null; this.hold = false; $('reel').hidden = true; document.body.classList.remove('reeling'); }
  place() { const { G } = this, v = G.v; if (G.seated ? !(G.driving && v.s.boat && !v.s.sub && hypot(v.vx, v.vz) < FISH.still) : !G.w.ground || G.w.swim || G.w.speed > .5 || G.w.y > FISH.high) return null; return G.seated ? water(v.x, v.z, Math.atan2(v.R[6], v.R[8]), 1) : water(G.w.x, G.w.z, G.w.yaw); }
  offers() { const o = this.mine, ask = (w) => () => this.net().ask(w); if (this.q) return []; if (o) return o.st === 1 ? [{ t: 'HOOK', act: ask('strike') }] : [{ t: 'STOP FISHING', act: ask('pack') }]; return this.spot ? [{ t: 'FISH', act: ask('cast') }] : []; }
  rig(m) {
    const s = new Shape(); s.add(new THREE.CylinderGeometry(.006, .02, LEN, 6).translate(0, LEN / 2, 0), [.12, .13, .15]); s.add(new THREE.CylinderGeometry(.026, .026, .4, 8).translate(0, .1, 0), [.55, .38, .22]); s.add(new THREE.CylinderGeometry(.06, .06, .05, 12).rotateZ(Math.PI / 2), [.75, .76, .8], 0, at(.05, .34, 0));
    const f = new Shape(); f.add(new THREE.SphereGeometry(.11, 10, 8), [.92, .1, .1], .25); f.add(new THREE.SphereGeometry(.112, 10, 5, 0, 7, Math.PI / 2, 2), [.96, .96, .96], .2); const line = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)), new THREE.LineBasicMaterial({ color: 0xf2f6ff, transparent: true, opacity: .75 })); line.frustumCulled = false;
    const o = { rod: new THREE.Mesh(s.geo(), this.plain), float: new THREE.Mesh(f.geo(), this.plain), line, x: m.x, z: m.z, st: m.st, k: 0, dip: 0 }; this.scene.add(o.rod, o.float, line); this.all.set(m.id, o); return o; }
  drop(id) { const o = this.all.get(id); if (!o) return; for (const m of [o.rod, o.float, o.line]) { this.scene.remove(m); m.geometry.dispose(); } o.line.material.dispose(); this.all.delete(id); }
  update(dt, t) {
    const { G } = this; if ((this.wait -= dt) < 0) { this.wait = .25; this.spot = this.mine || G.menu ? null : this.place(); }
    for (const [id, o] of this.all) {
      const me = id === this.net().id, b = me ? this.person : G.friends.get(id)?.person, hand = b?.bones?.RightHand, seen = !!hand && b.root.visible; o.rod.visible = o.float.visible = o.line.visible = seen; if (!seen) continue; hand.getWorldPosition(P); const dx = o.x - P.x, dz = o.z - P.z, l = hypot(dx, dz) || 1, fight = o.st === 2, q = me && fight ? this.q : null;
      o.k = min(1, o.k + dt * 1.6); o.dip = max(0, o.dip - dt * .5); const away = q ? 1 - q.near * .7 : 1, bend = fight ? .5 + (q ? q.tight * .3 : .1) + sin(t * 9) * .03 : .85; D.set(dx / l * cos(bend), sin(bend), dz / l * cos(bend)); o.rod.position.copy(P); o.rod.quaternion.setFromUnitVectors(UP, D); D.multiplyScalar(LEN).add(P);
      const k = o.k, fx = P.x + dx * k * away + (fight ? sin(t * 2.1) * .7 : 0), fz = P.z + dz * k * away + (fight ? cos(t * 1.7) * .7 : 0), y = C.SEA + .04 + sin(t * 2) * .03 - (fight ? .12 : o.st === 1 ? .1 + abs(sin(t * 11)) * .1 : 0) + (1 - k) * (P.y - C.SEA) + sin(k * Math.PI) * 2.4; o.float.position.set(fx, y, fz);
      const a = o.line.geometry.attributes.position, sag = fight ? .05 : .6; for (let i = 0; i < N; i++) { const u = i / (N - 1); a.setXYZ(i, D.x + (fx - D.x) * u, D.y + (y - D.y) * u - sin(u * Math.PI) * sag, D.z + (fz - D.z) * u); } a.needsUpdate = true; }
    if (this.q) { const q = this.q, now = (this.net().now() - this.t0) / 1000; if (!q.end) run(q, now); const f = pull(q, now), red = q.tight > .7; $('reelnear').style.width = round(max(0, min(1, q.near)) * 100) + '%'; $('reeltight').style.width = round(q.tight * 100) + '%'; $('reeltight').style.background = red ? '#ff4b3e' : q.tight > .4 ? '#ffb13b' : '#4fd37a'; $('reelbtn').classList.toggle('on', this.hold); $('reeltext').textContent = red ? 'Let go!' : f > .5 * q.power + .15 ? 'It swims away' : 'Reel it in'; if (this.hold && (this.tick = (this.tick || 0) - dt) < 0) { this.tick = .09 + f * .1; this.sound.click(); } } }
  fill(el) { // the catch log in the phone
    const make = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; }, have = Object.keys(this.log).length, at = { s: 'in shallow water', p: 'from a pier or a boat', d: 'from a boat in deep water' }; $('fishhead').textContent = `Your catches: ${have} of ${FISH.list.length}`;
    el.replaceChildren(...FISH.list.map((f, k) => { const l = this.log[k], d = make('div', '', 'home' + (l ? ' mine' : '')), where = f.in.length > 2 ? 'Everywhere' : f.in === 'pd' ? 'From a pier or a boat' : [...f.in].map((c) => at[c]).join(' or ').replace(/^./, (c) => c.toUpperCase()); d.append(make('b', l ? f.name : '???'), make('span', FISH.rare[f.rare].name), make('small', `${where}${f.when ? ', at ' + f.when : ''}${f.rain ? ', when it rains' : ''}.${l ? ` Caught ${l[0]}, biggest ${kg(l[1])}. ${usd(f.price)} a kg` : ''}`)); return d; })); }
}
