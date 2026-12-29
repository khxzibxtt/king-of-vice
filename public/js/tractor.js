// The tractor of the farm. Built here, there is no model file. Metres from the ground up, z is forward.
import * as THREE from 'three';
import { Shape } from './worldmesh.js';
import { bx, cyl } from './breaks.js';
const W = [1, 1, 1], BLACK = [.05, .052, .058], YEL = [.95, .72, .08], GREY = [.35, .36, .38];
const mesh = (s, name) => { const g = s.geo(); g.deleteAttribute('aTint'); g.setAttribute('color', new THREE.Float32BufferAttribute(s.t.filter((_, n) => n % 4 < 3), 3)); return Object.assign(new THREE.Mesh(g, new THREE.MeshBasicMaterial()), { name }); };
const wheel = (r, w) => { const s = new Shape().add(new THREE.CylinderGeometry(r, r, w, 28).rotateZ(Math.PI / 2), BLACK).add(new THREE.CylinderGeometry(r * .58, r * .58, w + .02, 20).rotateZ(Math.PI / 2), YEL).add(new THREE.CylinderGeometry(r * .2, r * .2, w + .06, 12).rotateZ(Math.PI / 2), GREY); for (let k = 0; k < 18; k++) s.add(bx(w + .02, .07, .09, 0, r, 0).rotateX(k / 18 * Math.PI * 2), BLACK); return s; };
let made = null;
export function tractorModel() {
  if (made) return made; const root = new THREE.Group(), P = new Shape(), T = new Shape(); root.name = 'vehicle';
  P.add(bx(.74, .62, 1.75, 0, 1.2, .95), W).add(bx(.66, .1, 1.6, 0, 1.54, .92), W).add(bx(1.5, .07, 1.7, 0, 2.7, -.55), W); for (const x of [-1, 1]) P.add(bx(.42, .07, 1.15, x * .76, 1.62, -.9), W).add(bx(.42, .4, .07, x * .76, 1.42, -.34), W);
  T.add(bx(.5, .3, 3.1, 0, .78, .1), BLACK).add(bx(.62, .5, .04, 0, 1.2, 1.84), GREY).add(cyl(.045, .045, .95, .24, 1.95, 1.1, 10), GREY).add(bx(1.05, .1, 1, 0, .95, -.5), BLACK).add(bx(.5, .1, .5, 0, 1.42, -.72), BLACK).add(bx(.5, .5, .09, 0, 1.68, -.98), BLACK).add(bx(.5, .5, .3, 0, 1.4, .02), GREY).add(new THREE.TorusGeometry(.2, .022, 8, 22).rotateX(-1.05).translate(0, 1.78, -.12), BLACK).add(cyl(.02, .02, .3, 0, 1.66, -.06, 8), GREY).add(bx(1.7, .12, .12, 0, .5, 1.2), GREY);
  for (const x of [-.68, .68]) { T.add(bx(.06, 1.35, .06, x, 2.02, -1.32), BLACK).add(bx(.05, 1.75, .05, x, 1.82, .2), BLACK); T.add(bx(.14, .1, .04, x * .4, 1.42, 1.85), [2, 2, 1.7]); }
  T.add(bx(2, .1, .12, 0, .55, -1.85), GREY); for (let k = 0; k < 7; k++) T.add(bx(.06, .42, .1, -.9 + k * .3, .32, -1.88), GREY); // the plough
  root.add(mesh(P, 'paint'), mesh(T, 'trim')); for (const [n, x, y, z, r, w] of [['fl', .78, .5, 1.2, .5, .26], ['fr', -.78, .5, 1.2, .5, .26], ['rl', .8, .82, -.9, .82, .42], ['rr', -.8, .82, -.9, .82, .42]]) { const m = mesh(wheel(r, w), 'wheel_' + n); m.position.set(x, y, z); root.add(m); } return (made = { root, own: true });
}
export function dressTractor(view) { view.cabin = { eye: [0, 2.12, -.5], ride: { hip: [0, 1.6, -.68], lean: -.02, grip: [.14, 1.82, -.2], peg: [.24, 1.05, -.05], rake: .3, head: [0, 1.78, -.12] } }; } // how you sit: see ride() in models.js
