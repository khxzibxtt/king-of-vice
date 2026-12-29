// The prison as you see it: the fence, the camera with its light, the ring where you work, and the buttons. The rules and the time: prison.mjs on the server. Walls and cells: jail.js
import * as THREE from 'three';
import * as C from './city.js';
import { JAIL as J, turn, watched, shut, inside } from './jail.js';
import { Shape, at } from './worldmesh.js';
const { hypot, sin, cos, max, min, PI } = Math, F = J.fence, CX = (J.x0 + J.x1) / 2, CZ = (J.z0 + J.z1) / 2, box = (w, h, d) => new THREE.BoxGeometry(w, h, d), JOBS = ['Wash the laundry', 'Sweep the yard', 'Clean the kitchen'];

export class Jail {
  constructor(scene, on) { Object.assign(this, on); this.scene = scene; this.j = null; this.yard = { open: 0, dark: 0, cut: 0, who: [] }; this.wall = shut(C.addBox); this.whole = true; } // on: {G, cam, plain, net(), say, sound, dust, jobs, fight, cams, shade, input}
  get id() { return this.net().id; } get now() { return this.net().now(); }
  heard(m) {
    if (m.t === 'w') { this.j = null; this.G.jail = false; return; }
    if (m.t === 'yard') { const old = this.yard; this.yard = m; const n = m.who.find((id) => id !== this.id && !old.who.includes(id)); if (n !== undefined && !this.j) this.say(`${this.G.friends.get(n)?.p.meta.n || 'A friend'} is in prison. Get them out: cut the fence at the east coast`, 5000); if (m.dark > this.now && !(old.dark > this.now) && this.j) this.say('The camera is off! Cut the fence now', 3600); if (m.open > this.now && !(old.open > this.now)) { if (this.j) this.say('There is a hole in the fence. Run!', 4000); } return; }
    if (m.t !== 'jail') return; const { G } = this;
    if (m.crash) { this.dust.burst('spark', (F.x0 + F.x1) / 2, 1.5, J.z1, 30, 0, 6); this.sound.clang(this.fight.far(F.x0, J.z1), .8); return; }
    if (m.seen) { this.sound.thud(.8); this.say(`The camera saw you! ${m.seen} seconds more. Stop when it looks at the fence`, 4200); }
    if (m.free) { this.j = null; G.jail = false; if (this.jobs.job?.kind === 'jail') this.jobs.stop(); this.sound.win(); if (m.free === 'served') { this.leave(); G.w.place(J.gate[0], C.terrain(...J.gate), J.gate[1], -PI / 2); this.cams.fy = -PI / 2; this.say('You are free. Stay out of trouble', 3600); } else this.say('You escaped! The police look for you now', 3600); return; }
    if (m.left === undefined) return; if (m.work) { this.sound.win(); this.say(`Good work: ${J.chore.off} seconds less`, 1800); } if (m.put !== undefined) this.put = m.put; this.j = { ...m, t: performance.now() }; if (!G.jail) { G.jail = true; if (!m.new) this.go = true; } }
  leave() { if (this.G.seated) this.rides.leave(); this.G.driving = false; this.cams.seat(this.G); this.show(); }
  cell() { return this.j && J.cells[this.put || 0]; } // where you wake up. guns.js asks this
  stop() { if (!this.G.jail) return false; this.say('Not from prison. Work, wait, or get out through the fence', 2600); return true; } // travel, cars and homes ask this first
  offers() {
    const { G, yard, j } = this, w = G.w, now = this.now; if (G.seated || !yard.who.length) return []; const near = (p) => hypot(w.x - p[0], w.z - p[1]) < J.reach && w.y < 3, ask = (a) => () => this.net().ask('snip', a);
    if (j?.snip || this.busy > 0) return [{ t: 'STOP', act: () => { this.busy = 0; ask(-1)(); } }]; if (j) return near(F.in) && !(yard.open > now) ? [{ t: 'CUT FENCE', act: ask(0) }] : [];
    if (near(F.out) && !(yard.open > now)) return [{ t: 'CUT FENCE', act: () => { ask(0)(); this.busy = J.quick + .5; this.kind = 0; } }]; if (near(J.box) && !(yard.dark > now)) return [{ t: 'CUT CAMERA POWER', act: () => { ask(1)(); this.busy = J.power + .4; this.kind = 1; } }]; return []; }
  build() {
    const s = new Shape(), g = [.62, .66, .7], h = J.high; for (let x = F.x0; x <= F.x1 + .01; x += .25) s.add(box(.03, h, .03), g, 0, at(x - (F.x0 + F.x1) / 2, h / 2, 0)); for (let y = .2; y < h; y += .25) s.add(box(F.x1 - F.x0, .03, .03), g, 0, at(0, y, 0)); for (const x of [-1, 1]) s.add(box(.12, h + .2, .12), [.3, .33, .38], 0, at(x * (F.x1 - F.x0) / 2, h / 2, 0));
    this.fence = new THREE.Mesh(s.geo(), this.plain); this.fence.position.set((F.x0 + F.x1) / 2, 0, J.z1); const c = new Shape(); c.add(box(.24, .22, .5), [.9, .9, .92], 0, at(0, 0, .2)); c.add(new THREE.CylinderGeometry(.09, .09, .12, 10).rotateX(PI / 2), [.05, .05, .06], 0, at(0, 0, .5)); this.eye = new THREE.Mesh(c.geo(), this.plain); this.eye.position.set(F.x0 - 6, J.high - .3, J.z1 - 1); this.eye.rotation.order = 'YXZ'; this.eye.rotation.x = .32;
    this.lamp = new THREE.Mesh(new THREE.ConeGeometry(1.5, 9, 18, 1, true).translate(0, -4.5, 0).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: 0xff4030, transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); this.lamp.position.z = .5; this.eye.add(this.lamp);
    const b = new Shape(); b.add(box(.5, 1.1, .8), [.3, .34, .4], 0, at(0, .9, 0)); b.add(box(.02, .4, .4), [1, .78, .1], .4, at(-.26, 1, 0)); this.power = new THREE.Mesh(b.geo(), this.plain); this.power.position.set(J.x0 - .5, 0, J.box[1]);
    this.ring = new THREE.Mesh(new THREE.RingGeometry(1.25, 1.55, 40).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: .95, depthWrite: false, toneMapped: false })); this.ring.renderOrder = 6;
    const q = document.createElement('canvas'), k = q.getContext('2d'); q.width = 512; q.height = 64; k.fillStyle = '#23262c'; k.fillRect(0, 0, 512, 64); k.fillStyle = '#ffd23a'; k.font = '900 44px system-ui,sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText('VICE STATE PRISON', 256, 34); const t = new THREE.CanvasTexture(q); t.colorSpace = THREE.SRGBColorSpace; this.sign = new THREE.Mesh(new THREE.PlaneGeometry(6, .75).rotateY(-PI / 2), new THREE.MeshLambertMaterial({ map: t })); this.sign.position.set(J.x0 - .3, J.high - .35, J.gate[1]);
    this.parts = [this.fence, this.eye, this.power, this.sign]; this.scene.add(...this.parts, this.ring); this.ring.visible = false; }
  update(dt, t) {
    const { G, yard, j } = this, now = this.now, open = yard.open > now; if (open === this.whole) { this.whole = !open; if (open) { C.removeBox(this.wall); this.sound.clang(this.fight.far(F.x0, J.z1), .5); } else this.wall = shut(C.addBox); }
    const near = hypot(this.cam.position.x - CX, this.cam.position.z - CZ) < 330; if (near && !this.parts) this.build(); if (this.parts) { for (const p of this.parts) p.visible = near; if (near) { this.fence.rotation.x = open ? -PI / 2 + .04 : 0; this.fence.position.y = open ? .08 : 0; const dark = yard.dark > now; this.lamp.visible = !dark; this.eye.rotation.x = dark ? 1 : .32; /* it hangs down */ if (!dark) this.eye.rotation.y = PI / 2 + (turn(now) - 1) * -1.1; this.lamp.material.opacity = watched(now) ? .3 : .12; } }
    if (this.busy > 0) { this.busy -= dt; const p = this.kind ? J.box : F.out; if (hypot(G.w.x - p[0], G.w.z - p[1]) > J.reach || (this.kind ? yard.dark : yard.open) > now) { if ((this.kind ? yard.dark : yard.open) > now) this.say(this.kind ? 'The camera is off for a minute' : 'The fence is open. Quick!', 2600); this.busy = 0; } else if ((this.tick = (this.tick || 0) - dt) < 0) { this.tick = .35; this.sound.click(); this.dust.burst('spark', p[0], 1.2, p[1] + (this.kind ? 0 : -1.5), 4, 0, 2); } }
    if (!j) { if (this.ring) this.ring.visible = false; return; } if (this.fight.dead || G.menu) return; const w = G.w;
    if (this.go) { this.go = false; this.leave(); w.place(...this.at(), 0); this.cams.fy = 0; } if (this.fight.gun) this.fight.pick(0); // no guns in here
    if (this.jobs.job?.kind !== 'jail') { this.jobs.stop(); this.jobs.job = { kind: 'jail' }; } const q = this.jobs.job, left = max(0, j.left - (performance.now() - j.t) / 1000), [x, z] = J.chores[j.at], isIn = inside(w.x, w.z, .8), fence = hypot(w.x - F.in[0], w.z - F.in[1]) < 5; if (!isIn) { q.text = 'Run!'; q.info = ''; q.time = null; this.ring.visible = false; return; }
    q.time = left; q.text = open ? 'The fence is open. Run!' : j.snip ? (watched(now) && !(yard.dark > now) ? 'STOP! The camera looks here' : 'Cutting the fence. Stop before the camera looks') : fence ? (yard.dark > now ? 'The camera is off. Cut the fence!' : watched(now) ? 'Wait. The camera looks at the fence' : 'The camera looks away. Cut now!') : `${JOBS[j.at]} in the yellow ring for ${J.chore.off} seconds less. Or get out through the fence`; q.info = j.snip || (fence && yard.cut) ? Math.round(yard.cut * 100) + '%' : j.p ? Math.round(j.p * 100) + '%' : '';
    if (j.snip && (this.tick = (this.tick || 0) - dt) < 0) { this.tick = .35; this.sound.click(); this.dust.burst('spark', F.in[0], 1.2, J.z1 - .2, 4, 0, 2); }
    if (this.ring) { this.ring.visible = true; this.ring.position.set(x, .09, z); this.ring.scale.setScalar(1 + sin(t * 4) * .04); } }
  at() { const [x, z] = this.cell(); return [x, C.terrain(x, z) + .05, z]; }
}
