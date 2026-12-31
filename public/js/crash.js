// What a crash does to a car: bent metal, broken glass, lost wheels, smoke and fire.
import * as THREE from 'three';
import * as C from './city.js';
const { clamp } = C, M = new THREE.Matrix4(), N3 = new THREE.Matrix3(), A = new THREE.Vector3(), hits = [], g = C.newGround();

/* Bends a shape. pos, nor: the shape in the car's own space (0 is its centre of weight). h: one hit, see Vehicle.note.
   Everything near the hit is squeezed together like a real crumple zone, and the light on it changes with it. */
export function bend(pos, nor, h, moved, fine = 1) { // fine: how small the crumples are. Simple shapes need bigger ones
  const { x: px, y: py, z: pz, nx, ny, nz, wide: W } = h, D = h.deep * (h.side > 1 ? 1.45 : 1), tl = Math.hypot(nx, nz) || 1, tx = -nz / tl, tz = nx / tl, L = .5 + D * 1.9, top = Math.min(h.top, 3) + .1, end = Math.abs(nz) > .6, flat = Math.abs(ny) > .7, sd = px * 7 + pz * 3 + D * 40, o = [0, 0, 0], a = [0, 0, 0], e = .015; let any = false;
  const soft = (s, r) => { if (s <= 0) return 1; if (s >= r) return 0; const q = 1 - s / r; return q * q * (3 - 2 * q); };
  const move = (x, y, z, o) => { // how far this point is pushed
    o[0] = o[1] = o[2] = 0; const dx = x - px, dy = y - py, dz = z - pz; let t = dx * nx + dy * ny + dz * nz; if (t >= L) return false; if (t < 0) t = 0; const w = soft(flat ? Math.hypot(dx, dz) - W : Math.abs(dx * tx + dz * tz) - W, .55) * (flat ? 1 : soft(y - top, .4)); if (!w) return false;
    const k = t / L, r = Math.sin(x * 13 * fine + sd) * Math.sin(y * 17 * fine + sd * 2) * Math.sin(z * 15 * fine + sd * 3), m = (D + (L - D) * k ** 1.5 - k * L) * w * (1 + .34 * r); o[0] = nx * m; o[1] = ny * m; o[2] = nz * m; if (end && y > -.1) { const q = Math.sin(Math.PI * k); o[1] += D * .42 * w * q * q * (.55 + .45 * Math.sin(t * 12 + x * 2.5 + sd)) * Math.min(1, (y + .1) * 3); } return true; }; // the bonnet folds upwards
  for (let i = 0, n = pos.length; i < n; i += 3) {
    const x = pos[i], y = pos[i + 1], z = pos[i + 2]; if (!move(x, y, z, o)) continue; any = true; move(x + e, y, z, a); const xx = 1 + (a[0] - o[0]) / e, xy = (a[1] - o[1]) / e, xz = (a[2] - o[2]) / e; move(x, y + e, z, a); const yx = (a[0] - o[0]) / e, yy = 1 + (a[1] - o[1]) / e, yz = (a[2] - o[2]) / e; move(x, y, z + e, a); const zx = (a[0] - o[0]) / e, zy = (a[1] - o[1]) / e, zz = 1 + (a[2] - o[2]) / e;
    const p = nor[i], q = nor[i + 1], r = nor[i + 2], u = (yy * zz - yz * zy) * p + (zy * xz - zz * xy) * q + (xy * yz - xz * yy) * r, v = (yz * zx - yx * zz) * p + (zz * xx - zx * xz) * q + (xz * yx - xx * yz) * r, w = (yx * zy - yy * zx) * p + (zx * xy - zy * xx) * q + (xx * yy - xy * yx) * r, l = Math.hypot(u, v, w) || 1; nor[i] = u / l; nor[i + 1] = v / l; nor[i + 2] = w / l;
    pos[i] = x + o[0]; pos[i + 1] = y + o[1]; pos[i + 2] = z + o[2]; if (moved) moved[i / 3] += Math.hypot(o[0], o[1], o[2]);
  } return any;
}
// a copy of a shape that may be bent, moved into the car's own space first
export function copy(geo, m) {
  const P = geo.attributes.position, N = geo.attributes.normal, n = P.count, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), out = new THREE.BufferGeometry(); N3.getNormalMatrix(m);
  for (let i = 0; i < n; i++) { A.set(P.getX(i), P.getY(i), P.getZ(i)).applyMatrix4(m).toArray(pos, i * 3); A.set(N.getX(i), N.getY(i), N.getZ(i)).applyMatrix3(N3).normalize().toArray(nor, i * 3); } for (const [k, v] of Object.entries(geo.attributes)) if (k !== 'position' && k !== 'normal') out.setAttribute(k, v.clone()); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); if (geo.index) out.setIndex(geo.index.clone()); return { geo: out, pos, nor };
}
const BURNT = new THREE.MeshLambertMaterial({ color: 0x1c1815 });

export class Skin { // the outside of one detailed car, as its own bendable copy
  constructor(view) {
    this.view = view; const root = view.root, body = (view.live && root.getObjectByName('vehicle')) || root.children[0] /* the jet's vapour trails hang in front of it */, list = [], inside = (o) => { for (let p = o; p && p !== body; p = p.parent) if (/^(wheel|cal|prop|interior|steer|needle|mirror)/.test(p.name)) return true; return false; }; root.updateMatrixWorld(true); const back = M.copy(root.matrixWorld).invert().clone(); body.traverse((o) => { if (o.isMesh && (view.live ? o.parent.name === 'lod0' && /^(paint|trim|metal)$/.test(o.name) /* the jet: only its fixed body, so flaps, flames and the simple far models keep working */ : !inside(o))) list.push(o); });
    this.parts = list.map((o) => { const c = copy(o.geometry, back.clone().multiply(o.matrixWorld)), m = new THREE.Mesh(c.geo, o.material); m.name = o.name; m.renderOrder = o.renderOrder; m.position.y = view.cg; (view.live ? o.parent : body).add(m); o.removeFromParent(); const k = view.plates.indexOf(o); if (k >= 0) view.plates[k] = m; const lamp = /^(front|lens|tail|rear)/.test(o.name); return Object.assign(c, { m, lamp, glass: /^glass/.test(o.name), moved: lamp ? new Float32Array(c.pos.length / 3) : null }); });
  }
  // bends the metal; returns where glass broke, as points in the car's own space
  hit(h) {
    const out = []; for (const p of this.parts) { if (h.deep > .025 && bend(p.pos, p.nor, h, p.moved)) { p.geo.attributes.position.needsUpdate = p.geo.attributes.normal.needsUpdate = true; p.geo.computeBoundingSphere(); if (p.lamp && h.deep > .06) this.drop(p, (a, b, c) => p.moved[a] + p.moved[b] + p.moved[c] > .24, out); } }
    const { side, k } = h, V = this.view; if (k > (side < 2 ? 15 : 8.5)) for (const p of this.parts) if (p.glass) { const n = p.nor; this.drop(p, (a, b, c) => { const x = n[a * 3] + n[b * 3] + n[c * 3], z = n[a * 3 + 2] + n[b * 3 + 2] + n[c * 3 + 2], y = (p.pos[a * 3 + 2] + p.pos[b * 3 + 2] + p.pos[c * 3 + 2]) / 3; return side === 0 ? y > -.2 && (z > .55 || z < -.55) && Math.abs(x) < 2.3 : side === 1 ? y < -.7 && Math.abs(z) > .5 && Math.abs(x) < 2.3 : side < 0 ? k > 13 : Math.abs(x) > 1.6 && Math.sign(p.pos[a * 3]) === (side === 2 ? 1 : -1); }, out); } return out;
  }
  drop(p, test, out) { // takes pieces out of a brittle part
    const ix = p.geo.index, keep = [], q = p.pos; if (!ix) return; for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i), b = ix.getX(i + 1), c = ix.getX(i + 2); if (test(a, b, c)) out.push([(q[a * 3] + q[b * 3] + q[c * 3]) / 3, (q[a * 3 + 1] + q[b * 3 + 1] + q[c * 3 + 1]) / 3, (q[a * 3 + 2] + q[b * 3 + 2] + q[c * 3 + 2]) / 3]); else keep.push(a, b, c); } if (keep.length < ix.count) p.geo.setIndex(keep);
  }
  dispose() { for (const p of this.parts) p.geo.dispose(); }
}
export function burn(view) { view.burnt = true; view.lids?.drop(); view.lids = null; view.root.traverse((o) => { if (!o.isMesh) return; if (o.material.transparent) o.visible = false; else o.material = BURNT; }); }
// the wheel nearest to a hard hit comes off: gives its number, or -1
export function lostWheel(h, s) { const x = Math.abs(h.x) > .3 * s.hx, z = h.side === 0 ? 0 : h.side === 1 ? 2 : Math.abs(h.z - s.zf) < .7 ? 0 : Math.abs(h.z - s.zr) < .7 ? 2 : -1; return s.fly || s.bike || s.boat || s.mass > 5000 || h.side < 0 || z < 0 || !x || h.k < (h.side < 2 ? 25 : 16) ? -1 : z + (h.x > 0 ? 0 : 1); }

export class Wheels { // wheels that came off: they roll away, bounce and fall over
  constructor(scene) { this.scene = scene; this.list = []; }
  // node: the wheel in the car, r: its radius
  add(node, r, vx, vy, vz) { node.updateWorldMatrix(true, false); const m = node.clone(true); m.visible = true; const p = new THREE.Vector3().setFromMatrixPosition(node.matrixWorld); this.scene.add(m); this.list.push({ m, r, x: p.x, y: p.y, z: p.z, vx, vy, vz, yaw: Math.atan2(vx, vz), roll: 0, lean: 0, fall: 0, t: 0 }); if (this.list.length > 8) this.scene.remove(this.list.shift().m); }
  update(dt) {
    this.list = this.list.filter((o) => {
      o.t += dt; o.vy -= 14 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; const sp = Math.hypot(o.vx, o.vz); C.ground(o.x, o.z, o.y + .3, g); const low = o.r * Math.cos(o.lean) + .12 * Math.sin(o.lean); if (o.y < g.y + low) { o.y = g.y + low; if (o.vy < -1.2) o.vy *= -.5; else o.vy = 0; const f = Math.exp(-dt * (o.lean > .5 ? 4 : .35)); o.vx *= f; o.vz *= f; if (sp < 1.6 || o.lean > .05) { o.fall += dt * (5 + o.lean * 9); o.lean = Math.min(Math.PI / 2, o.lean + o.fall * dt); } }
      C.near(o.x, o.z, 1, hits); for (const b of hits) { if (b.y1 < o.y || b.y0 > o.y) continue; const qx = clamp(o.x, b.x0, b.x1), qz = clamp(o.z, b.z0, b.z1); let dx = o.x - qx, dz = o.z - qz; const d = Math.hypot(dx, dz); if (d >= o.r || d < 1e-4) continue; dx /= d; dz /= d; o.x = qx + dx * o.r; o.z = qz + dz * o.r; const n = o.vx * dx + o.vz * dz; if (n < 0) { o.vx -= 1.5 * n * dx; o.vz -= 1.5 * n * dz; } }
      if (sp > .8) o.yaw = Math.atan2(o.vx, o.vz); o.roll += sp / o.r * dt; o.m.position.set(o.x, o.y, o.z); o.m.rotation.set(o.roll % 6.2832, o.yaw, o.lean, 'YZX'); const k = Math.min(1, (22 - o.t) * 2); o.m.scale.setScalar(Math.max(.01, k)); if (k > 0) return true; this.scene.remove(o.m); return false;
    });
  }
}
// smoke from a damaged engine, then fire. o: {x, y, z, vx, vz}, f: forward and up of the car
export function fumes(dust, o, fx, fy, fz, s, hp, dt) { if (hp > 112 || s.fly || s.sub) return; const x = o.x + fx * s.hz * .68, y = o.y + fy * s.hz * .68 + .35, z = o.z + fz * s.hz * .68; if (Math.random() < dt * (hp > 70 ? 16 : 26)) dust.burst(hp > 70 ? 'steam' : 'soot', x, y, z, 1, o.vx, o.vz); if (hp < 35 && Math.random() < dt * 40) dust.burst('fire', x, y, z, 1); }
