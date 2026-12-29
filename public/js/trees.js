// Trees and palms: a trunk of real bark, and many small cards with leaves on them.
import * as THREE from 'three';
import * as C from './city.js';
import { U, surface } from './shading.js';
import { depthOnly } from './light.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), BARK = [.004, .496, .004, .246], PALM = [.504, .996, .004, .246], LEAF = [[.002, .498, .502, .998], [.502, .998, .502, .998]], FROND = [.004, .996, .254, .496];
class Plant {
  constructor() { this.p = []; this.n = []; this.uv = []; this.t = []; this.i = []; }
  v(p, n, u, v, c) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.uv.push(u, v); this.t.push(c[0], c[1], c[2], 0); return this.p.length / 3 - 1; }
  tube(pts, rad, seg, [u0, u1, v0, v1], c = [1, 1, 1]) { const rows = pts.map((p, k) => { const row = []; for (let s = 0; s <= seg; s++) { const a = s / seg * 6.2832, n = V(Math.cos(a), 0, Math.sin(a)); row.push(this.v(p.clone().addScaledVector(n, rad[k]), n, u0 + (u1 - u0) * s / seg, v0 + (v1 - v0) * k / (pts.length - 1), c)); } return row; }); for (let k = 0; k < rows.length - 1; k++) for (let s = 0; s < seg; s++) this.i.push(rows[k][s], rows[k + 1][s], rows[k][s + 1], rows[k][s + 1], rows[k + 1][s], rows[k + 1][s + 1]); }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(this.n.map((v) => Math.round(C.clamp(v, -1, 1) * 127))), 3, true)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute('aTint', new THREE.BufferAttribute(new Uint8Array(this.t.map((v) => C.clamp(Math.round(v * 200), 0, 255))), 4, true)); g.setIndex(this.i); return g; }
}
function tree(seed, [w, h], mid, cards) { // w, h: how wide and high the leaves reach, mid: the height of their middle
  const R = C.rng(seed), P = new Plant(), r = (a) => (R() - .5) * 2 * a, top = V(r(.25), mid, r(.25)), foot = V(0, 0, 0), bend = V(r(.15), mid * .5, r(.15)); P.tube([foot, V(bend.x * .4, .35, bend.z * .4), bend, top], [.3, .2, .15, .07], 7, BARK, [.86, .82, .8]);
  for (let k = 0; k < 4; k++) { const a = k * 1.57 + r(.5), y = mid * (.5 + R() * .25), s = V(bend.x, y, bend.z); P.tube([s, V(s.x + Math.cos(a) * w * .6, y + h * .55, s.z + Math.sin(a) * w * .6)], [.085, .03], 4, BARK, [.8, .76, .74]); }
  const heart = V(top.x, mid - h * .35, top.z); for (let k = 0; k < cards; k++) {
    const y = 1 - 1.85 * (k + .5) / cards, a = k * 2.39996 + r(.35), q = Math.sqrt(1 - y * y), f = .52 + .48 * Math.sqrt(R()), lump = .86 + .16 * Math.sin(a * 3 + seed) * q, d = V(Math.cos(a) * q, y, Math.sin(a) * q), c = V(top.x + d.x * w * f * lump, mid + d.y * h * f, top.z + d.z * w * f * lump), size = .82 + R() * .34;
    const n = d.clone().multiplyScalar(.8).add(V(r(.75), r(.6) + .15, r(.75))).normalize(), t = V(-n.z, 0, n.x).normalize(), b = n.clone().cross(t), roll = R() * 6.28, tx = t.clone().multiplyScalar(Math.cos(roll)).addScaledVector(b, Math.sin(roll)), ty = b.multiplyScalar(Math.cos(roll)).addScaledVector(t, -Math.sin(roll));
    const [u0, u1, v0, v1] = LEAF[k % 2], sh = (.5 + .5 * f * f) * (.76 + .24 * (y * .5 + .5)) * (.92 + R() * .16), col = [sh * (.98 + r(.08)), sh, sh * (.92 + r(.06))], ids = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const o = c.clone().addScaledVector(tx, i * size).addScaledVector(ty, j * size); return P.v(o, o.clone().sub(heart).normalize(), i < 0 ? u0 : u1, j < 0 ? v0 : v1, col); }); P.i.push(ids[0], ids[1], ids[2], ids[0], ids[2], ids[3]); }
  return P.geo();
}
function palm(seed) {
  const R = C.rng(seed), r = (a) => (R() - .5) * 2 * a, P = new Plant(), H = 7, pts = [], rad = []; for (let k = 0; k <= 6; k++) { pts.push(V(.03 * k * k, k / 6 * H, .008 * k * k)); rad.push([.36, .25, .2, .18, .165, .16, .19][k]); } P.tube(pts, rad, 8, PALM); const top = pts[6];
  const frond = (a, up, len, wide, droop, col, seg) => { let p = top.clone().add(V(Math.cos(a) * .1, .05, Math.sin(a) * .1)), pitch = up; const side = V(-Math.sin(a), 0, Math.cos(a)), rows = []; for (let k = 0; k <= seg; k++) { const u = k / seg, along = V(Math.cos(a) * Math.cos(pitch), Math.sin(pitch), Math.sin(a) * Math.cos(pitch)), nor = V(-Math.cos(a) * Math.sin(pitch), Math.cos(pitch), -Math.sin(a) * Math.sin(pitch)), lift = .3 * (1 - u * 1.3), U0 = FROND[0] + (FROND[1] - FROND[0]) * u, vm = (FROND[2] + FROND[3]) / 2, n = nor.clone().multiplyScalar(.7).add(V(0, .5, 0)).normalize(); rows.push([this_(p, side, nor, -wide, lift, n, U0, FROND[2], col), P.v(p, n, U0, vm, col), this_(p, side, nor, wide, lift, n, U0, FROND[3], col)]); p = p.clone().addScaledVector(along, len / seg); pitch -= droop / seg; } for (let k = 0; k < seg; k++) for (const j of [0, 1]) { const [a0, a1, b0, b1] = [rows[k][j], rows[k][j + 1], rows[k + 1][j], rows[k + 1][j + 1]]; P.i.push(a0, a1, b1, a0, b1, b0); } };
  const this_ = (p, side, nor, w, lift, n, u, v, col) => P.v(p.clone().addScaledVector(side, w).addScaledVector(nor, Math.abs(w) * lift), n.clone().addScaledVector(side, Math.sign(w) * .35).normalize(), u, v, col);
  for (let k = 0; k < 17; k++) { const f = k / 17, a = k * 2.39996 + r(.15), s = .86 + R() * .24; frond(a, 1.15 - f * 1.25 + r(.1), 3.3 + r(.35), .56, 1.25 + f * .45, [s * (1 + f * .1), s, s * .95], 4); } // young ones stand up, old ones hang
  for (let k = 0; k < 6; k++) frond(k * 1.05 + r(.3), -.95 + r(.15), 1.7 + r(.3), .4, .5, [1.12, .74, .5], 2); // dry ones
  for (let k = 0; k < 5; k++) { const a = k * 1.3, c = V(top.x + Math.cos(a) * .22, H - .28, top.z + Math.sin(a) * .22), q = [V(.13, 0, 0), V(0, 0, .13), V(-.13, 0, 0), V(0, 0, -.13)].map((d) => P.v(c.clone().add(d), d.clone().normalize(), .7, .1, [.62, .52, .3])), t = P.v(c.clone().add(V(0, .15, 0)), V(0, 1, 0), .7, .1, [.62, .52, .3]), b = P.v(c.clone().add(V(0, -.15, 0)), V(0, -1, 0), .7, .1, [.4, .32, .2]); for (let j = 0; j < 4; j++) P.i.push(q[j], t, q[(j + 1) % 4], q[j], q[(j + 1) % 4], b); } // coconuts
  return P.geo();
}
export function plant(scene, aniso) { // answers what throws a shadow: [shape, material, copies]
  U.uLeaf.value = new THREE.TextureLoader().load('./img/leaves.webp', (t) => { t.anisotropy = aniso; t.needsUpdate = true; plant.ready?.(); }); const mat = surface({ sway: true, double: true, leaf: true }), still = [], m = new THREE.Matrix4(), col = new THREE.Color();
  const deep = new THREE.ShaderMaterial({ ...depthOnly, uniforms: U, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.); }', fragmentShader: 'uniform sampler2D uLeaf; varying vec2 vUv; void main(){ if(texture2D(uLeaf,vUv).a<.4) discard; gl_FragColor=vec4(1.); }' });
  const kinds = [tree(3, [2.15, 1.75], 4.3, 58), tree(8, [1.75, 2.1], 4.7, 54), tree(21, [2.5, 1.55], 4.1, 64), palm(5), palm(12)], groups = new Map();
  for (const [list, first, n] of [[C.trees, 0, 3], [C.palms, 3, 2]]) list.forEach((o, k) => { const kind = first + k % n, key = kind + '|' + Math.floor(o.x / 200) + '|' + Math.floor(o.z / 200); if (!groups.has(key)) groups.set(key, { kind, list: [] }); groups.get(key).list.push(o); });
  for (const { kind, list } of groups.values()) { const im = new THREE.InstancedMesh(kinds[kind], mat, list.length); list.forEach((o, k) => { const p = kind > 2; im.setMatrixAt(k, m.makeRotationY(p ? o.r : o.x * 3 + o.z).scale(V(o.s, o.s * (p ? 1 : 1.05), o.s)).setPosition(o.x, C.terrain(o.x, o.z) - (p ? .1 : 0), o.z)); const s = Math.abs(Math.sin(o.x * 12.9 + o.z * 78.2)); im.setColorAt(k, p ? col.setRGB(.95 + s * .1, 1, .95) : col.setRGB(.88 + s * .24, .95 + s * .08, .85 + s * .12)); }); im.matrixAutoUpdate = false; im.computeBoundingSphere(); im.boundingSphere.radius += 1; scene.add(im); still.push([kinds[kind], deep, im]); }
  return still;
}
