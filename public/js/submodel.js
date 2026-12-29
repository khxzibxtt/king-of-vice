// The submarine: an orange hull with a glass nose, side screws, lamps and an arm that picks things up. Built here, there is no model file. All measures from the ground up, z is forward.
import * as THREE from 'three';
import { Shape } from './worldmesh.js';
import { softDot } from './textures.js';
import { SEATS } from './config.js';
const WHITE = [1, 1, 1], DARK = [.06, .065, .075], GREY = [.3, .32, .35], STEEL = [.62, .65, .7], YEL = [1, .75, .1], SEATC = [.12, .16, .22], UP = new THREE.Vector3(0, 1, 0), Y = 1.35, R = 1.16;
const rod = (a, b, r, n = 10) => { const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), d = q.clone().sub(p), l = d.length(); return new THREE.CylinderGeometry(r, r, l, n).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize())).translate(...p.add(q).multiplyScalar(.5).toArray()); };
const box = (w, h, d, x, y, z, a = 0) => new THREE.BoxGeometry(w, h, d).rotateX(a).translate(x, y, z), lathe = (p, n = 28) => new THREE.LatheGeometry(p.map(([z, r]) => new THREE.Vector2(r, z)), n).rotateX(Math.PI / 2).translate(0, Y, 0); // p: along the hull, how wide
const geo = (s) => { const g = s.geo(); g.deleteAttribute('aTint'); return g.setAttribute('color', new THREE.Float32BufferAttribute(s.t.filter((_, n) => n % 4 < 3), 3)); }; // colours the way the car materials want them
const mesh = (s, name) => Object.assign(new THREE.Mesh(s.isBufferGeometry ? s : geo(s), new THREE.MeshBasicMaterial()), { name });
const ring = (z, r, t, n = 36) => new THREE.TorusGeometry(r, t, 8, n).translate(0, Y, z);
const HULL = [[-3.75, .02], [-3.7, .2], [-3.35, .42], [-2.6, .78], [-1.7, 1.04], [-.7, R], [1.55, R]], GLASS = new THREE.MeshLambertMaterial({ color: 0x9fd8e8, transparent: true, opacity: .15, depthWrite: false, side: THREE.DoubleSide }), INSIDE = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.BackSide }), CONE = new THREE.MeshBasicMaterial({ color: 0xbfe9ff, vertexColors: true, transparent: true, opacity: .2, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, toneMapped: false });

const beam = new THREE.ConeGeometry(2.6, 12, 24, 6, true).translate(0, -6, 0); { const p = beam.attributes.position, c = []; for (let k = 0; k < p.count; k++) { const v = (1 + p.getY(k) / 12) ** 2; c.push(v, v, v); } beam.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); beam.rotateX(-Math.PI / 2 + .2); } // fades out
export const eye = { under: false }; // is the camera under water? Only then you see the beams

let made = null;
export function subModel() {
  if (made) return made; const root = new THREE.Group(), P = new Shape(), T = new Shape(), I = new Shape(); root.name = 'vehicle';
  P.add(lathe(HULL), WHITE).add(new THREE.CylinderGeometry(.42, .55, .5, 24).scale(1, 1, 1.5).translate(0, 2.62, -.55), WHITE); // hull and tower
  for (const s of [1, -1]) P.add(new THREE.CapsuleGeometry(.24, 4.3, 6, 16).rotateX(Math.PI / 2).translate(s * 1.05, .52, -.5), WHITE).add(box(.95, .07, .75, s * .78, Y, -3.05), WHITE); // floats and the tail fins
  P.add(box(.07, 1.75, .8, 0, Y + .1, -3.1), WHITE);
  T.add(ring(1.56, R + .01, .075), STEEL).add(ring(-.75, R, .035), DARK).add(new THREE.CylinderGeometry(.34, .34, .07, 20).translate(0, 2.88, -.55), STEEL).add(rod([0, 2.9, -.95], [0, 3.5, -1.05], .018, 6), DARK);
  for (const s of [1, -1]) { T.add(rod([s * 1.05, .28, 1.2], [s * .8, .2, -2.2], .05), GREY).add(new THREE.TorusGeometry(.31, .05, 8, 22).translate(s * 1.42, Y - .1, -1.35), GREY).add(rod([s * 1.02, Y - .1, -1.35], [s * 1.42, Y - .1, -1.35], .05), GREY); for (let k = 0; k < 3; k++) T.add(new THREE.TorusGeometry(.19, .035, 8, 20).rotateY(Math.PI / 2).translate(s * (R - .01 - k * .012), Y + .15, .75 - k * .72), STEEL).add(new THREE.CylinderGeometry(.18, .18, .02, 18).rotateZ(Math.PI / 2).translate(s * (R - .01 - k * .012), Y + .15, .75 - k * .72), [.1, .2, .26]); T.add(rod([s * .62, 2.15, 1.75], [s * .62, 2.42, 1.95], .04), GREY).add(new THREE.CylinderGeometry(.13, .1, .2, 16).rotateX(Math.PI / 2).translate(s * .62, 2.46, 1.98), DARK).add(new THREE.CircleGeometry(.11, 16).translate(s * .62, 2.46, 2.085), [1.27, 1.27, 1.2]); }
  T.add(new THREE.TorusGeometry(.52, .05, 8, 26).translate(0, Y, -3.95), GREY); for (const a of [0, 1.5708]) T.add(rod([Math.cos(a) * .52, Y + Math.sin(a) * .52, -3.95], [-Math.cos(a) * .52, Y - Math.sin(a) * .52, -3.95], .02, 6), GREY); // the ring around the screw
  /* inside: floor, seats, a desk with screens */
  I.add(lathe(HULL.slice(1).map(([z, r]) => [z, r - .03])), [.42, .45, .5]); const S = new Shape().add(box(1.72, .06, 3.9, 0, .72, .75), DARK);
  for (const s of SEATS.sub) { const [x, y, z] = s.at; S.add(box(.46, .12, .46, x, y - .74, z - .12), SEATC).add(box(.42, .5, .09, x, y - .46, z - .38, -.1), SEATC).add(box(.12, y - .8 - .72, .3, x, (y - .8 + .72) / 2, z - .12), GREY); }
  S.add(box(1.5, .1, .36, 0, 1.2, 2.86, .35), GREY).add(box(1.4, .42, .14, 0, .98, 2.96), DARK); for (const x of [-.42, 0, .42]) S.add(box(.34, .012, .2, x, 1.262, 2.84, .35), x ? [.05, .5, .45] : [.1, .75, .3]); for (const x of [.42, -.42]) S.add(rod([x, 1.22, 2.68], [x, 1.42, 2.63], .018, 8), DARK).add(new THREE.SphereGeometry(.035, 10, 8).translate(x, 1.44, 2.62), [.8, .12, .08]);
  root.add(mesh(P, 'paint'), mesh(T, 'trim'), mesh(S, 'trim')); const shell = mesh(I, 'shell'); shell.material = INSIDE; shell.userData.done = true; root.add(shell);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(R - .02, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, 1.3).translate(0, Y, 1.56), GLASS); dome.name = 'dome'; dome.renderOrder = 6.6; dome.userData.done = true; root.add(dome);
  for (const [n, x, y, z, r] of [['screw', 0, Y, -3.95, .47], ['screw_l', 1.42, Y - .1, -1.35, .26], ['screw_r', -1.42, Y - .1, -1.35, .26]]) { const s = new Shape().add(new THREE.SphereGeometry(r * .2, 10, 8), STEEL); for (let k = 0; k < 4; k++) s.add(new THREE.BoxGeometry(r * .34, r * .8, .025).rotateY(.55).translate(0, r * .52, 0).rotateZ(k * Math.PI / 2), YEL); const m = mesh(s, 'trim'), g = new THREE.Group(); g.name = n; g.position.set(x, y, z); g.add(m); root.add(g); }
  const arm = new THREE.Group(), low = new THREE.Group(); arm.name = 'arm'; low.name = 'arm2'; arm.position.set(0, .3, 1.5); arm.add(mesh(new Shape().add(rod([0, 0, 0], [0, 0, 1.15], .07), YEL).add(new THREE.SphereGeometry(.12, 12, 8), GREY), 'trim')); low.position.set(0, 0, 1.15); arm.add(low); // the grabber
  const claw = new Shape().add(new THREE.SphereGeometry(.1, 12, 8), GREY).add(rod([0, 0, 0], [0, 0, .9], .055), YEL); for (const s of [1, -1]) claw.add(rod([0, 0, .88], [s * .2, 0, 1.08], .035, 8), STEEL).add(rod([s * .2, 0, 1.08], [s * .05, 0, 1.32], .03, 8), STEEL); low.add(mesh(claw, 'trim')); root.add(arm);
  return (made = { root, own: true });
}
export function dressSub(view, m) { // lamps, light beams, turning screws and the arm
  const [x, y, z] = SEATS.sub[0].at, find = (n) => m.getObjectByName(n), spin = ['screw', 'screw_l', 'screw_r'].map(find), arm = find('arm'), low = find('arm2'), lit = [], add = (o, at) => { o.position.set(...at); o.userData.done = true; m.add(o); lit.push(o); return o; }; view.cabin = { eye: [x, y, z] };
  for (const s of [.62, -.62]) { const g = add(new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: 0xdff4ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false })), [s, 2.46, 2.12]); g.scale.setScalar(1.1); g.renderOrder = 7; const c = add(new THREE.Mesh(beam, CONE), [s, 2.46, 2.12]); c.renderOrder = 7; }
  const red = new THREE.Mesh(new THREE.SphereGeometry(.06, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff2a1a, toneMapped: false })); red.position.set(0, 3.5, -1.05); m.add(red); let was = null, sp = 0; view.reach = 0; view.live = (s, dt) => {
    const v = was && dt > 0 ? Math.hypot(s.x - was[0], s.y - was[1], s.z - was[2]) / dt : 0; was = [s.x, s.y, s.z]; sp += (Math.min(v, 20) - sp) * Math.min(1, dt * 3); for (const o of spin) o.rotation.z += dt * (sp * 1.6 + (o.name !== 'screw') * Math.abs(s.steer || 0) * 14); red.visible = performance.now() % 1400 < 160; for (const o of lit) o.visible = eye.under && s.y < -3.2 && !view.burnt && !view.dark; /* dark: you look out of it */
    view.reach = Math.max(0, view.reach - dt); const k = Math.sin(Math.min(1, view.reach / 1.6) * Math.PI); arm.rotation.x = -.05 + k * .75; low.rotation.x = 2.7 - k * 2.4; // folded under the hull, then down to the sea bed
  }; }
