// Petrol stations and repair shops: the signs, the tools in the garage, and what happens when you stop there.
import * as THREE from 'three';
import * as C from './city.js';
import { Shape, at } from './worldmesh.js';
import { bx, cyl } from './breaks.js';
const V3 = THREE.Vector3, K = C.KERB, HIGH = 4.55, r = () => Math.random() - .5;

/* ---------- signs, all in one picture ---------- */
const PART = { fuel: [0, 0, 1024, 168], repair: [0, 168, 1024, 168], mart: [0, 336, 680, 112], door: [0, 450, 680, 380], price: [704, 340, 320, 684] }; // x, y, width, height in the picture
function picture() {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 1024; g.textBaseline = 'middle'; const box = (col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const text = (t, x, y, n, col, slant = '', wide = 900, side = 'center') => { g.font = `${slant} 900 ${n}px "Arial Black","Segoe UI Black",Roboto,Arial,sans-serif`; g.textAlign = side; g.fillStyle = col; g.fillText(t, x, y, wide); };
  const drop = (x, y, s, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(x, y - s); g.bezierCurveTo(x + s * .2, y - s * .4, x + s * .7, y, x + s * .7, y + s * .35); g.arc(x, y + s * .35, s * .7, 0, Math.PI); g.bezierCurveTo(x - s * .7, y, x - s * .2, y - s * .4, x, y - s); g.fill(); };
  const wrench = (x, y, s, a) => { g.save(); g.translate(x, y); g.rotate(a); g.strokeStyle = '#ffffff'; g.lineCap = 'round'; g.lineWidth = s * .28; g.beginPath(); g.moveTo(-s * .55, 0); g.lineTo(s * .4, 0); g.stroke(); g.lineWidth = s * .24; for (const k of [-1, 1]) { g.beginPath(); g.arc(k * s * .75, 0, s * .3, k > 0 ? .7 : Math.PI + .7, k > 0 ? 5.6 : Math.PI + 5.6); g.stroke(); } g.restore(); };
  box('#f7f7f5', 0, 0, 1024, 168); box('#e0247a', 0, 0, 1024, 16); box('#1ec9c0', 0, 152, 1024, 16); drop(120, 84, 50, '#e0247a'); drop(120, 94, 22, '#ffffff'); text('VICE FUEL', 570, 88, 122, '#10244d', 'italic', 760);
  box('#10244d', 0, 168, 1024, 168); box('#ff8a1c', 0, 168, 1024, 12); box('#ff8a1c', 0, 324, 1024, 12); wrench(92, 252, 62, -.7); wrench(932, 252, 62, .7 + Math.PI); text('REPAIR SHOP', 512, 256, 104, '#ffb23d', '', 700);
  box('#10244d', 0, 336, 680, 112); text('VICE MART', 250, 394, 72, '#35e8dc', 'italic', 440); box('#e0247a', 500, 350, 166, 84); text('24/7', 583, 394, 54, '#ffffff', '', 150);
  for (let k = 0; k < 19; k++) { box(k % 2 ? '#aeb4bb' : '#c6cbd1', 0, 450 + k * 18, 680, 18); box('rgba(40,45,55,.35)', 0, 450 + k * 18, 680, 3); } box('#f2b705', 0, 792, 680, 38); g.fillStyle = '#17181b'; for (let k = -1; k < 18; k++) { g.beginPath(); g.moveTo(k * 42, 830); g.lineTo(k * 42 + 21, 830); g.lineTo(k * 42 + 45, 792); g.lineTo(k * 42 + 24, 792); g.fill(); } text('BUSY', 340, 610, 120, 'rgba(16,36,77,.75)', '', 500);
  box('#10244d', 704, 340, 320, 684); box('#f7f7f5', 720, 356, 288, 150); drop(864, 408, 34, '#e0247a'); text('VICE FUEL', 864, 476, 46, '#10244d', 'italic', 270); [['PETROL', '1.59', '#ff4a3d'], ['PREMIUM', '1.79', '#ff4a3d'], ['DIESEL', '1.47', '#35e07a']].forEach(([n, p, col], k) => { const y = 520 + k * 118; box('#05070c', 720, y, 288, 106); text(n, 732, y + 26, 28, '#dfe6f2', '', 260, 'left'); text(p, 996, y + 70, 66, col, '', 250, 'right'); }); box('#ff8a1c', 720, 878, 288, 130); text('REPAIR', 864, 922, 56, '#10244d', '', 270); text('OPEN 24/7', 864, 976, 34, '#10244d', '', 270);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// flat boards: [part, x, y, z, width, height, turned]. x and z from the middle of the station
const BOARDS = [['fuel', 3, 6.8, 11.14, 8.6, 1.41, 0], ['fuel', 3, 6.8, -4.14, 8.6, 1.41, Math.PI], ['fuel', 16.14, 6.8, 3.5, 8.6, 1.41, Math.PI / 2], ['fuel', -10.14, 6.8, 3.5, 8.6, 1.41, -Math.PI / 2], ['repair', -19.5, 5.77, -14.57, 11.4, 1.87, 0], ['mart', 13.5, 5.32, -15.66, 5.4, .89, 0], ...[0, 1, 2, 3].map((k) => ['price', 25 + Math.sin(k * Math.PI / 2) * 1.325, 3.85, 24 + Math.cos(k * Math.PI / 2) * 1.325, 2.45, 5.24, k * Math.PI / 2])];
function board(part, w, h) { const [x, y, a, b] = PART[part], g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let k = 0; k < 4; k++) uv.setXY(k, (x + uv.getX(k) * a) / 1024, 1 - (y + (1 - uv.getY(k)) * b) / 1024); return g; }

/* ---------- what stands in the garage ---------- */
function tools() {
  const s = new Shape(), RED = [.8, .08, .07], DARK = [.12, .13, .15], STEEL = [.55, .57, .6], RUB = [.06, .06, .07], put = (g, c, em) => s.add(g.translate(0, K, 0), c, em);
  for (const x of [-26.4, -13.6]) { put(bx(1.3, .95, .55, x, .5, -27.2), RED); put(bx(1.1, .35, .45, x, 1.15, -27.25), RED); for (let k = 0; k < 4; k++) put(bx(1.16, .02, .02, x, .22 + k * .2, -26.91), STEEL); } // drawers on wheels
  put(bx(9, 1.5, .05, -19.5, 2.2, -28.55), [.42, .45, .5]); for (let k = 0; k < 17; k++) { const h = .25 + (k * 7 % 5) * .13; put(bx(.07 + (k % 3) * .03, h, .04, -23.5 + k * .5, 2.75 - h / 2 - (k % 2) * .5, -28.5), [STEEL, DARK, RED, [.95, .7, .1]][k % 4]); } // tools on the wall
  for (const [x, z, n] of [[-28.05, -17.4, 5], [-10.95, -26.4, 4], [-28.05, -25.2, 3], [-19.5, -27.2, 4]]) for (let k = 0; k < n; k++) put(new THREE.TorusGeometry(.27, .11, 7, 14).rotateX(Math.PI / 2).translate(x, .12 + k * .22, z), RUB); // tyres
  for (const [x, z, c] of [[-10.95, -18, [.1, .3, .6]], [-10.95, -18.75, [.1, .3, .6]], [-28.1, -16.4, RED]]) put(cyl(.29, .29, .88, x, .44, z, 12), c).add(cyl(.27, .27, .02, x, .89 + K, z, 12), DARK); // drums
  put(cyl(.3, .3, 1.3, 0, 0, 0, 12).rotateX(Math.PI / 2).translate(-10.9, .75, -21.5), RED); put(bx(.5, .3, .5, -10.9, 1.15, -21.3), DARK); // compressor
  for (const u of [-24, -15]) for (const k of [-1, 1]) for (const z of [-1, 1]) put(bx(1.5, .1, .16, 0, 0, 0).rotateY(k * z * .55).translate(u + k * 2.15, .07, -22 + z * .5), [.97, .72, .08]); // arms of the lifts
  return s;
}

export class Service {
  constructor(scene, on) { // on: {G, cams, dust, sound, say, renew, plain}
    Object.assign(this, on); this.job = this.hose = this.here = this.told = null; this.tick = this.stay = 0; const look = this.look = new THREE.MeshBasicMaterial({ map: picture(), toneMapped: false }), geo = tools().geo();
    const boards = BOARDS.map(([part, x, y, z, w, h, a]) => board(part, w, h).applyMatrix4(at(x, y, z, 0, a, 0))), all = new THREE.BufferGeometry(), idx = []; boards.forEach((_, n) => idx.push(...[0, 2, 1, 2, 3, 1].map((k) => n * 4 + k))); all.setIndex(idx); for (const [n, w] of [['position', 3], ['uv', 2]]) all.setAttribute(n, new THREE.Float32BufferAttribute(boards.flatMap((b) => [...b.attributes[n].array]), w));
    for (const s of C.stations) for (const [g, m] of [[all, look], [geo, this.plain]]) { const o = new THREE.Mesh(g, m); o.position.set(s.cx, 0, s.cz); scene.add(o); }
    this.door = new THREE.Mesh(board('door', 8, HIGH), look); this.door.visible = false; scene.add(this.door); this.pipe = new THREE.Mesh(undefined, new THREE.MeshBasicMaterial({ color: 0x141416 })); this.pipe.visible = false; this.pipe.frustumCulled = false; scene.add(this.pipe);
  }
  pump(s, v) { // the closest pump that still stands, if the hose can reach
    const sn = Math.sin(v.yaw), cs = Math.cos(v.yaw); let best = null, d = 3.5; for (const k of s.pumps) { if (k.gone) continue; const dx = k.x - v.x, dz = k.z - v.z, x = dx * cs - dz * sn, z = dx * sn + dz * cs, q = Math.hypot(Math.max(Math.abs(x) - v.s.hx, 0), Math.max(Math.abs(z) - v.s.hz, 0)); if (q < d) { d = q; best = k; this.side = Math.sign(x) || 1; } } return best;
  }
  plug(k, v) { // the hose hangs from the pump to the side of the car
    const R = v.R, on = (x, y, z) => new V3(v.x + R[0] * x + R[3] * y + R[6] * z, v.y + R[1] * x + R[4] * y + R[7] * z, v.z + R[2] * x + R[5] * y + R[8] * z), e = this.side * v.s.hx, y = v.s.top * .56 - v.s.cg, z = -v.s.hz * .6, b = on(e, y, z), a = new V3(k.x + Math.sign(v.x - k.x) * .3, k.y + .95, k.z), low = Math.min(k.y, v.y - v.s.cg) + .12;
    this.pipe.geometry.dispose(); this.pipe.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, new V3(a.x + Math.sign(v.x - k.x) * .25, low + .35, a.z), a.clone().lerp(b, .5).setY(low), on(e + this.side * .4, y - .12, z), b]), 24, .026, 6); this.pipe.visible = true; this.hose = k; this.tick = 0; this.sound.click();
  }
  shut(b, u) { // the roller door, u: how far it is down
    const g = this.door.geometry, p = g.attributes.position, uv = g.attributes.uv, [, y, , h] = PART.door; this.door.visible = u > 0; this.door.position.set(b.x, K + HIGH, b.front + .05); for (const k of [2, 3]) p.setY(k, -HIGH * u); for (const k of [0, 1]) { p.setY(k, 0); uv.setY(k, 1 - (y + h * (1 - u)) / 1024); } p.needsUpdate = uv.needsUpdate = true; g.computeBoundingSphere();
  }
  repair(dt) { // the door comes down, there is some noise, and the car comes out like new
    const { G, sound, dust, job: j } = this, was = j.t, v = G.v, past = (t) => was < t && j.t >= t; j.t += dt; v.vx = v.vz = 0; this.shut(j.b, C.clamp(j.t < 3.4 ? j.t / .9 : 1 - (j.t - 3.4) / .9, 0, 1));
    if (past(.9)) { sound.clang(.5, .45); this.renew(); } if (j.t > 1.1 && j.t < 3.3 && (this.tick -= dt) < 0) { this.tick = .1 + Math.random() * .3; if (Math.random() < .55) sound.drill(); else sound.clang(.3, 1.4 + Math.random()); dust.burst('spark', j.b.x + r() * 6, K + .1, j.b.front + .2, 5, 0, 7); } if (past(3.4)) sound.clang(.3, .6);
    if (j.t > 4.3 || !G.driving || G.menu) { this.job = null; this.door.visible = false; if (!G.menu) this.cams.home(G); if (G.driving) { sound.win(); this.say('Your car is like new'); } }
  }
  update(dt) {
    const { G, say, sound } = this, v = G.v; if (this.job) return this.repair(dt); const on = G.driving && !G.menu, s = on && !v.s.fly && !v.s.boat && C.stations.find((q) => Math.abs(v.x - q.cx) < 33 && Math.abs(v.z - q.cz) < 33) || null, broken = v.hp < 249.5 || !!G.view.skin || !!this.bonnetGone?.();
    if (s && s !== this.here && v.speed < 22) { this.here = s; say('Stop next to a pump to fill up. Drive into the garage for a repair', 4200); } else if (!s && this.here && Math.hypot(v.x - this.here.cx, v.z - this.here.cz) > 70) this.here = null;
    const k = s && v.speed < 1.2 && (this.hose || G.fuel < .97) ? this.pump(s, v) : null; if (k) { if (k !== this.hose) this.plug(k, v); this.fill(dt, .16); if (G.fuel >= 1) this.hose = null; } else this.hose = null; if (!this.hose) this.pipe.visible = false;
    const b = s && s.bays.find((q) => Math.abs(v.x - q.x) < 2.4), long = Math.abs(Math.cos(v.yaw)) * v.s.hz + Math.abs(Math.sin(v.yaw)) * v.s.hx; if (b && v.speed < 1 && v.z + long < b.front && v.z - long > b.back - 1) { if (broken && (this.think = (this.think || 0) + dt) < 3) { if (this.told !== b) { this.told = b; say('Stay in the car for a quick repair, or get out and fix it yourself', 3000); } } else if (broken) { if (this.bonnetGone?.() && this.payBonnet?.() !== true) { if (this.told !== 'poor') { this.told = 'poor'; say('Your bonnet is gone. A new bonnet costs $2,500 — you do not have enough', 4200); } } else { this.think = 0; this.job = { b, t: 0 }; this.tick = 0; this.told = b; this.cams.scene = { from: [b.x + 4.4, 2.9, b.front + 11.5], at: [b.x, 2.5, b.front] }; this.cams.go('show'); sound.drill(.6); } } else if (this.told !== b) { this.told = b; say('Your car is fine. Come back when it is broken'); } } else if (!b) { this.told = null; this.think = 0; }
    if (on && v.speed < 2 && (v.s.boat ? C.BERTHS.some((b) => Math.hypot(v.x - b.x, v.z - b.z) < 12) : v.s.fly && C.HANGARS.some((h) => Math.abs(v.x - h.x) < h.hx && Math.abs(v.z - h.z) < h.hz)) && (G.fuel < .97 || broken)) { this.stay += dt; if (G.fuel < 1) this.fill(dt, .2); if (broken && this.stay > 2.6) { this.renew(); sound.win(); say(`Your ${v.s.boat ? 'boat' : v.s.heli ? 'helicopter' : 'plane'} is like new`); } } else this.stay = 0; // the hangar looks after planes, the pier after boats
  }
  fill(dt, fast) { const { G, sound, say } = this; G.fuel = Math.min(1, G.fuel + dt * fast); if (G.fuel >= 1) { sound.win(); say('Tank full'); } else if ((this.tick -= dt) < 0) { this.tick = .28; sound.blow(.06, .3, 'lowpass', 340, 260); sound.tone(.025, .05, 'sine', 1250, 1250); say(`Filling up: ${Math.round(G.fuel * 100)}%`, 900, true); } }
}
