// Life on the streets: traffic, things to smash and parked vehicles.
import * as THREE from 'three';
import * as C from './city.js';
import { Prop, SPECS, Vehicle } from './physics.js';
import { bend, copy } from './crash.js';
import { loadFile, CarView } from './models.js';
import { Shape } from './worldmesh.js';
import { surface } from './shading.js';
import { casts } from './light.js';
const { clamp, rng } = C, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), hits = [], g = C.newGround(), o = { x: 0, z: 0, yaw: 0 };
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), F = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), LOW = new THREE.Matrix4();
let cam = null; export const seen = (x, y, z, far, pad = 4) => { const dx = x - cam.position.x, dy = y - cam.position.y, dz = z - cam.position.z, d = Math.hypot(dx, dy, dz); return d < far && (d < pad * 2 || dx * F.x + dy * F.y + dz * F.z > d * .42 - pad); }; // roughly in the picture?

/* ---------- traffic: every player works out the same cars from the server's clock ---------- */
const LANE = 3, BEND = 5, ROLL = { throttle: 0, brake: 0, steer: 0 }, STOP = { ...ROLL, park: true }, body = (c) => (c.kind === 'suv' ? 'suv' : 'sedan'), DARK = new THREE.Color(.05, .045, .04);
const KINDS = ['sedan', 'suv', 'coupe', 'taxi'];
const PAINT = ['#d8dade', '#15171b', '#8f959d', '#a81822', '#1d4f9e', '#e9e7e0', '#2f6b52', '#c9a227', '#5b2a6e', '#d9641e'].map((c) => new THREE.Color(c)), TAXI = new THREE.Color('#f2b705'); for (const c of [...PAINT, TAXI]) c.setRGB(Math.sqrt(c.r), Math.sqrt(c.g), Math.sqrt(c.b));

export class Traffic {
  constructor(scene) {
    const R = rng(4177); this.scene = scene; this.skins = []; this.cars = []; this.sets = {}; this.far = {}; this.shades = {}; this.ready = false;
    for (const b of C.blocks) { const v0 = 8 + R() * 5, n = R() < .55 ? 2 : 1, at = R() * 280, pair = []; for (let k = 0; k < n; k++) { const kind = R() < .16 ? 'taxi' : R() < .4 ? 'suv' : 'sedan', c = { b, v0, v: v0, at: at + k * (100 + R() * 60), kind, tint: kind === 'taxi' ? TAXI : PAINT[Math.floor(R() * PAINT.length)], lag: 0, hp: 250, s: 0, x: 0, y: 0, z: 0, yaw: 0, vx: 0, vy: 0, vz: 0, w: 0, loose: 0, ox: 0, oz: 0, oy: 0, len: 1 }; pair.push(c); this.cars.push(c); if (kind === 'sedan' && this.cars.length % 5 < 2) c.kind = 'coupe'; } if (n > 1) { pair[0].mate = pair[1]; pair[1].mate = pair[0]; } }
    loadFile('./models/traffic.glb').then((f) => {
      const mat = surface({ gloss: true }), V = new THREE.Vector3(), all = (k) => this.cars.filter((c) => c.kind === k).length, read = (name) => { // a shape from the file, in metres, with its colours
        const o = f.scene.getObjectByName(name); o.updateWorldMatrix(true, false); const src = o.geometry, n = src.attributes.position.count, p = new Float32Array(n * 3), q = new Float32Array(n * 3), t = new Uint8Array(n * 4), c = src.attributes.color, geo = new THREE.BufferGeometry();
        for (let k = 0; k < n; k++) { V.fromBufferAttribute(src.attributes.position, k).applyMatrix4(o.matrixWorld).toArray(p, k * 3); V.fromBufferAttribute(src.attributes.normal, k).normalize().toArray(q, k * 3); t[k * 4] = c.getX(k) * 200; t[k * 4 + 1] = c.getY(k) * 200; t[k * 4 + 2] = c.getZ(k) * 200; t[k * 4 + 3] = c.getW(k) * 255; }
        geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(q, 3)); geo.setAttribute('aTint', new THREE.BufferAttribute(t, 4, true)); geo.setIndex(src.index); return geo; };
      const many = (geo, n, tint) => { const m = new THREE.InstancedMesh(geo, mat, Math.max(1, n)); m.frustumCulled = false; m.count = 0; if (tint) m.setColorAt(0, TAXI); scene.add(m); return m; };
      for (const kind of KINDS) { const n = all(kind); this.sets[kind] = [many(read('np_' + kind), n, true), many(read('nr_' + kind), n)]; this.far[kind] = [many(read('fp_' + kind), n, true), many(read('fr_' + kind), n)]; this.shades[kind] = casts(many(this.far[kind][0].geometry, 6), true); } this.ready = true;
    }).catch(() => {});
  }
  // block: things a driver would stop for [{x, z, r}]
  update(dt, now, block, t) {
    for (const c of this.cars) {
      if (c.cop) continue; if (c.body) { this.roll(c, dt, now, t); continue; }
      const sn = Math.sin(c.yaw), cs = Math.cos(c.yaw); let stop = false; for (const q of block) { const dx = q.x - c.x, dz = q.z - c.z, f = dx * sn + dz * cs; if (f > 0 && f < 9 + q.r + c.v * .3 && Math.abs(dx * cs - dz * sn) < 1.2 + q.r) { stop = true; break; } }
      if (c.mate && !c.mate.loose && (((c.mate.s - c.s) % c.len) + c.len) % c.len < 9) stop = true;
      const want = stop ? 0 : c.v0 * (c.lag > .3 ? 1.35 : c.lag < -.3 ? .7 : 1); c.v += clamp(want - c.v, -15 * dt, 5 * dt); const was = c.lag; c.lag += (c.v0 - c.v) * dt; if (!stop && was * c.lag <= 0) c.lag = 0;
      c.s = c.at + now * c.v0 - c.lag; c.len = C.loopAt(c.b, LANE, BEND, c.s, o); if (c.ox || c.oz || c.oy) { const k = Math.exp(-dt * .28 * c.v); c.ox *= k; c.oz *= k; c.oy *= k; if (Math.abs(c.ox) + Math.abs(c.oz) + Math.abs(c.oy) < .01) c.ox = c.oz = c.oy = 0; }
      c.x = o.x + c.ox; c.z = o.z + c.oz; c.yaw = o.yaw + c.oy; c.y = 0; c.vx = Math.sin(c.yaw) * c.v; c.vz = Math.cos(c.yaw) * c.v;
    }
    for (const c of this.cars) if (c.body && c.still < .5) this.crash(c.body, c.mine); // pile-ups
  }
  /* a car that was hit is no longer on rails: it becomes a real, heavy thing that slides, spins and rolls over */
  stand(c) { const b = this.spare ||= new Vehicle('sedan'); if (b.type !== body(c)) b.setType(body(c)); b.fix(); b.x = c.x; b.y = c.y + b.s.cg; b.z = c.z; b.q = [0, Math.sin(c.yaw / 2), 0, Math.cos(c.yaw / 2)]; b.vx = c.vx; b.vz = c.vz; b.vy = b.wx = b.wy = b.wz = b.flip = b.sunk = 0; b.wreck = true; for (const w of b.wheels) w.comp = .13; b.axes(); return b; }
  free(c, b = c.body || this.stand(c)) { if (c.body) return c.body; this.spare = null; c.loose = 1; c.still = c.out = 0; c.hit = .7; return (c.body = b); }
  roll(c, dt, now, t) {
    const b = c.body; if (Math.abs(b.vx) + Math.abs(b.vy) + Math.abs(b.vz) + Math.abs(b.wx) + Math.abs(b.wy) + Math.abs(b.wz) > .4) c.still = 0; else c.still += dt; if (c.still < 1 || b.sunk) b.update(dt, (c.hit -= dt) > 0 ? ROLL : STOP, t, 60);
    c.x = b.x; c.y = b.y - b.s.cg; c.z = b.z; c.yaw = b.yaw; c.vx = b.vx; c.vz = b.vz; for (const h of b.hits.splice(0)) { c.hit = .7; if (h.ny > .7) continue; this.dent(c, h); this.on?.(c, h); this.hurt(c, Math.max(0, h.k - 5) * 1.6); }
    if (!c.gone && c.hp > 75 && b.R[4] > .75 && !b.sunk) { if (c.still > .9) this.back(c, now); return; } c.out += dt; if (c.out < 18) return; C.loopAt(c.b, LANE, BEND, c.at + now * c.v0, o); if (c.out > 90 || (!seen(c.x, c.y + .7, c.z, 130) && !seen(o.x, .7, o.z, 160))) { this.peel(c); this.spare = b; Object.assign(c, { body: null, loose: 0, gone: 0, hp: 250, lag: 0, v: c.v0, ox: 0, oz: 0, oy: 0 }); } // a wreck is towed away when nobody looks
  }
  back(c, now) { // the driver finds the nearest place on the route, preferably facing the same way, and drives on
    let best = 1e9, at = 0; const len = C.loopAt(c.b, LANE, BEND, 0, o); for (let s2 = 0; s2 < len; s2 += 2) { C.loopAt(c.b, LANE, BEND, s2, o); const d = (o.x - c.x) ** 2 + (o.z - c.z) ** 2 + (1 - Math.cos(o.yaw - c.yaw)) * 14; if (d < best) { best = d; at = s2; } }
    this.spare = c.body; c.body = null; c.loose = 0; c.v = 0; c.lag = (((c.at + now * c.v0 - at) % len) + len) % len; if (c.lag > len / 2) c.lag -= len; C.loopAt(c.b, LANE, BEND, at, o); c.ox = c.x - o.x; c.oz = c.z - o.z; c.oy = wrap(c.yaw - o.yaw);
  }
  // one moving car against all the traffic. mine: this player started it, so friends are told (see told in main.js). Returns the hardest hit
  crash(v, mine = true) {
    let worst = 0; for (const c of this.cars) { if (c.body === v) continue; const dx = c.x - v.x, dz = c.z - v.z, R = v.s.hz + 3.4; if (dx * dx + dz * dz > R * R || Math.abs(c.y + .7 - v.y) > v.s.top + .6) continue; const b = c.body || this.stand(c), x = b.x, z = b.z, k = v.smash(b); worst = Math.max(worst, k);
      if (c.body) { if (k > .5) c.still = 0; if (k > 4 && mine) { c.mine = true; this.told?.(c, k, v); } } else if (k > .8) { this.free(c, b).still = 0; c.mine = mine; if (k > 3 && mine) this.told?.(c, k, v); } else if (b.x !== x || b.z !== z) { c.v = 0; c.ox += b.x - x; c.oz += b.z - z; } }
    return worst;
  }
  // a friend knocked this car away
  knock(n, x, z, yaw, vx, vy, vz, wy) { const c = this.cars[n]; if (!c) return; const b = this.free(c), dx = vx - b.vx, dz = vz - b.vz, k = Math.hypot(dx, dz) || 1; Object.assign(b, { x, z, vx, vy, vz, wy, q: [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)] }); b.axes(); c.mine = false; c.still = 0; if (k > 3.5) b.note(-dx / k * 2, 0, -dz / k * 2, dx / k, 0, dz / k, k, 1, b.y + 9); }
  wreck(n) { const c = this.cars[n]; if (!c || c.gone) return; this.free(c); c.gone = 1; c.hp = 0; c.mine = false; this.burn(c); }
  hurt(c, n) { if (c.cop) return this.cop(c, n); c.hp -= n; if (c.hp <= 0 && !c.gone) { c.gone = 1; this.burst?.(c); } } // burst: blows up, see main.js
  blast(c, x, y, z, k, mine) { if (c.cop && (c.ghost || !c.on)) return; const b = this.free(c), l = Math.hypot(c.x - x, c.z - z) || 1, dx = (c.x - x) / l, dz = (c.z - z) / l; b.vx += dx * 11 * k; b.vz += dz * 11 * k; b.vy += 6.5 * k; b.wx += (Math.random() - .5) * 7 * k; b.wz += (Math.random() - .5) * 7 * k; b.wild = 1.5; b.trip = 1; c.still = 0; c.mine = mine; if (k > .25) b.note(-dx, 0, -dz, dx, 0, dz, 15 * k, .9, b.y + 9); this.hurt(c, 70 * k); }
  /* a dented car gets its own shape, up to eight at a time */
  skin(c) { if (c.skin) return c.skin; if (this.skins.length > 7) this.peel(this.skins.find((q) => !q.body) || this.skins[0]); const down = new THREE.Matrix4().makeTranslation(0, -SPECS[body(c)].cg, 0); this.skins.push(c); return (c.skin = this.sets[c.kind].map((q, n) => { const k = copy(q.geometry, down), m = k.m = new THREE.InstancedMesh(k.geo, q.material, 1); m.frustumCulled = false; if (!n) m.setColorAt(0, c.tint); this.scene.add(n ? m : casts(m)); return k; })); }
  peel(c) { for (const p of c.skin || []) { this.scene.remove(p.m); p.geo.dispose(); p.m.dispose(); } c.skin = null; this.skins = this.skins.filter((q) => q !== c); }
  dent(c, h) {
    if (h.deep <= .03 || !this.ready) return; const [p, r] = this.skin(c); for (const q of [p, r]) if (bend(q.pos, q.nor, h, null, .4)) q.geo.attributes.position.needsUpdate = q.geo.attributes.normal.needsUpdate = true;
    if (h.k > 9) { const t = r.geo.attributes.aTint, q = r.pos; for (let k = 0; k < t.count; k++) if (t.getZ(k) > t.getX(k) * 1.12 && t.getW(k) < .1 && Math.hypot(q[k * 3] - h.x, q[k * 3 + 2] - h.z) < 1.5) t.setXYZ(k, .02, .02, .02); t.needsUpdate = true; } // broken windows are black holes
  }
  burn(c) { if (!this.ready) return; const [p, r] = this.skin(c), t = r.geo.attributes.aTint; p.m.setColorAt(0, DARK); p.m.instanceColor.needsUpdate = true; for (let k = 0; k < t.array.length; k++) t.array[k] *= k % 4 === 3 ? 0 : .22; t.needsUpdate = true; }
  draw(shadows, me) {
    if (!this.ready) return; for (const k of KINDS) this.shades[k].count = this.sets[k][0].count = this.far[k][0].count = 0; for (const c of this.cars) { if (c.cop) continue; const see = seen(c.x, c.y + .7, c.z, 270), b = c.body; if (c.skin) c.skin[0].m.visible = c.skin[1].m.visible = see; if (!see) continue; const cg = b || c.skin ? SPECS[body(c)].cg : 0; if (b) Q.set(...b.q); else Q.setFromAxisAngle(UP, c.yaw); M.compose(P.set(c.x, c.y + cg, c.z), Q, ONE); if (Math.hypot(c.x - cam.position.x, c.z - cam.position.z) < 80) shadows.add(c.x, C.terrain(c.x, c.z), c.z, c.yaw, 2.4, 5.4, .62, .5); if (c.skin) { for (const q of c.skin) { q.m.setMatrixAt(0, M); q.m.instanceMatrix.needsUpdate = true; } continue; } if (cg) M.multiply(LOW.makeTranslation(0, -cg, 0)); const [p, r] = (Math.hypot(c.x - cam.position.x, c.z - cam.position.z) < 38 ? this.sets : this.far)[c.kind], k = p.count++; p.setMatrixAt(k, M); r.setMatrixAt(k, M); p.setColorAt(k, c.tint); const s = this.shades[c.kind]; if (s.count < 6 && Math.hypot(c.x - me.x, c.z - me.z) < 27) { s.setMatrixAt(s.count++, M); s.instanceMatrix.needsUpdate = true; } }
    for (const set of [this.sets, this.far]) for (const [p, r] of Object.values(set)) { if (!(r.count = p.count)) continue; p.instanceMatrix.needsUpdate = r.instanceMatrix.needsUpdate = p.instanceColor.needsUpdate = true; }
  }
}

/* ---------- cones, barrels and crates ---------- */
export class Props {
  constructor(scene, mat) {
    this.list = C.PROPS.map((p, n) => new Prop(...p, n)); const shapes = { cone: new Shape().add(new THREE.ConeGeometry(.17, .68, 12).translate(0, .02, 0), (x, y) => (y > -.05 && y < .15 ? [1, 1, 1] : [1.2, .38, .06])).add(new THREE.BoxGeometry(.42, .05, .42).translate(0, -.335, 0), [1.1, .33, .05]), barrel: new Shape().add(new THREE.CylinderGeometry(.3, .3, .9, 14), (x, y) => (Math.abs(y) > .4 || Math.abs(Math.abs(y) - .15) < .02 ? [.7, .7, .72] : [.85, .16, .1])), crate: new Shape().add(new THREE.BoxGeometry(1.2, 1.2, 1.2), [.72, .56, .36]) };
    for (const [a, b, c, w, h, d] of [[0, .54, .605, 1.2, .12, .03], [0, -.54, .605, 1.2, .12, .03], [.54, 0, .605, .12, 1, .03], [-.54, 0, .605, .12, 1, .03]]) for (let k = 0; k < 4; k++) shapes.crate.add(new THREE.BoxGeometry(w, h, d).translate(a, b, c).rotateY(k * Math.PI / 2), [.5, .36, .2]);
    this.sets = Object.entries(shapes).map(([k, s]) => { const l = this.list.filter((p) => p.type === k), m = new THREE.InstancedMesh(s.geo(), mat, l.length); m.frustumCulled = false; scene.add(casts(m)); return [l, m]; }); this.dirty = true;
  }
  update(dt, t, movers, hit) { // hit(prop, speed, mine)
    for (const p of this.list) { if (p.gone) { p.away += dt; if (p.away > 45 && !seen(...p.home, 90)) { p.reset(); p.gone = false; p.hp = undefined; this.dirty = true; } continue; } for (const c of movers) { if (Math.abs(p.x - c.x) > 5 || Math.abs(p.z - c.z) > 5) continue; const s = p.hit(c); if (s) hit(p, s, c.mine); } if (!p.sleep || p.cool > 0) { p.step(dt, t); this.dirty = true; } else if (p.away) { p.away += dt; if (p.away > 45 && !seen(p.x, p.y, p.z, 90)) { p.reset(); this.dirty = true; } } }
    if (this.dirty) { this.dirty = false; for (const [l, m] of this.sets) { l.forEach((p, k) => m.setMatrixAt(k, p.gone ? M.makeScale(0, 0, 0) : M.compose(P.set(p.x, p.y, p.z), Q.set(...p.q), ONE))); m.instanceMatrix.needsUpdate = true; } }
  }
}

/* ---------- vehicles waiting to be taken ---------- */
export class Parked {
  constructor(scene) { this.scene = scene; this.list = []; for (const p of C.SPOTS.parked) this.add(...p); }
  add(type, x, z, yaw, house = false) { // house: one of your own cars, see house.js
    const view = new CarView(this.scene, true), s = SPECS[type], side = Math.abs(Math.sin(yaw)) > .5, hx = side ? s.hz : s.hx, hz = side ? s.hx : s.hz, spot = { type, x, z, yaw, house, home: [x, z, yaw], view, taken: false, wheels: [0, 1, 2, 3].map(() => ({ spin: 0, comp: .13 })), box: [x - hx, x + hx, 0, s.top, z - hz, z + hz, 'wall'] }; if (type === 'sled') { const y = C.terrain(x, z); spot.box[2] += y; spot.box[3] += y; } spot.paint = SPECS[type].stock ? -1 : type === 'ferrari' ? 5 : type === 'truck' ? 2 : 0; if (!house) view.set(type, spot.paint); this.stand(spot); this.list.push(spot); return spot;
  }
  remove(s) { this.take(s); this.scene.remove(s.view.root); this.list.splice(this.list.indexOf(s), 1); }
  stand(s) { if (SPECS[s.type].boat) return; /* it floats next to a pier */ s.wall = C.addBox(...s.box); s.wall.wake = () => { C.removeBox(s.wall); s.wall = null; s.body = new Vehicle(s.type); s.body.wreck = true; s.body.place(s.x, s.z, s.yaw); s.still = 0; }; } // hit by a car: from then on it moves like one
  near(x, z, r = 3.4) { const gap = (s) => (s.body ? Math.hypot(x - s.x, z - s.z) : Math.hypot(Math.max(s.box[0] - x, x - s.box[1], 0), Math.max(s.box[4] - z, z - s.box[5], 0))); return this.list.filter((s) => !s.taken && !s.guest && !(s.body && (s.body.hp < 1 || s.body.R[4] < .7)) && (s.body ? Math.hypot(x - s.x, z - s.z) < r + SPECS[s.type].hz * .7 : x > s.box[0] - r && x < s.box[1] + r && z > s.box[4] - r && z < s.box[5] + r)).sort((a, b) => gap(a) - gap(b))[0]; }
  take(s) { s.taken = true; if (s.wall) C.removeBox(s.wall); s.wall = null; s.view.root.visible = false; const b = s.body; s.body = null; return b; }
  crash(v) { let worst = 0; for (const s of this.list) if (s.body && !s.taken && s.body !== v && Math.hypot(s.x - v.x, s.z - v.z) < v.s.hz + s.body.s.hz + 1) { const k = v.smash(s.body); if (k > .5) s.still = 0; worst = Math.max(worst, k); } return worst; }
  update(dt, v, w, driving, shadows, t) { // a new one is delivered when the old one is far away
    for (const s of this.list) { const p = SPECS[s.type], b = s.body; if (!s.house && (s.taken || (b && b.hp < 150)) && Math.hypot(v.x - s.x, v.z - s.z) > 60 && Math.hypot(w.x - s.x, w.z - s.z) > 40 && Math.hypot(v.x - s.home[0], v.z - s.home[1]) > 60 && Math.hypot(w.x - s.home[0], w.z - s.home[1]) > 40) { s.taken = false; s.body = null; [s.x, s.z, s.yaw] = s.home; if (s.view.skin || s.view.burnt) s.view.set(s.type, s.paint, true); for (const q of s.wheels) q.gone = false; this.stand(s); } if (s.taken || !s.view.wheels) continue;
      if (b) { if (b.speed + Math.abs(b.wx) + Math.abs(b.wy) + Math.abs(b.wz) > .3) s.still = 0; else s.still += dt; if (s.still < 1) b.update(dt, STOP, t, 60); s.x = b.x; s.z = b.z; s.yaw = b.yaw; for (const h of b.hits.splice(0)) this.on?.(s, h); } const see = !s.hide && seen(s.x, s.box[2] + 1, s.z, 400, 8); s.view.root.visible = see; if (!see) continue; s.view.update({ x: s.x, y: b ? b.y : p.boat ? C.water(s.x, s.z, t) - .3 : p.cg + (p.sled ? s.box[2] : 0), z: s.z, q: b ? b.q : [0, Math.sin(s.yaw / 2), 0, Math.cos(s.yaw / 2)], steer: 0, wheels: b ? b.wheels : s.wheels, brake: 0, lever: 0 }, dt); if (!p.boat) shadows.add(s.x, C.terrain(s.x, s.z), s.z, s.yaw, p.hx * 2.5, p.hz * 2.3, .7, .5); }
  }
}
export function lookFrom(c) { cam = c; c.getWorldDirection(F); }
