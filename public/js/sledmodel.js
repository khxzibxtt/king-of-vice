// The sledge: wood on two steel runners, two people fit on it. Built here, there is no model file. Metres from the ground up, z is forward.
import * as THREE from 'three';
import { Shape } from './worldmesh.js';
const UP = new THREE.Vector3(0, 1, 0), WOOD = [1, 1, 1], STEEL = [.62, .65, .7], ROPE = [.75, .62, .4], rod = (a, b, r, n = 8) => { const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), d = q.clone().sub(p), l = d.length(); return new THREE.CylinderGeometry(r, r, l, n).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize())).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); };
const box = (w, h, d, x, y, z, a = 0) => new THREE.BoxGeometry(w, h, d).rotateX(a).translate(x, y, z), mesh = (s, name) => { const g = s.geo(); g.deleteAttribute('aTint'); g.setAttribute('color', new THREE.Float32BufferAttribute(s.t.filter((_, n) => n % 4 < 3), 3)); return Object.assign(new THREE.Mesh(g, new THREE.MeshBasicMaterial()), { name }); };
let made = null;
export function sledModel() {
  if (made) return made; const root = new THREE.Group(), P = new Shape(), T = new Shape(); root.name = 'vehicle'; for (const x of [-.27, -.09, .09, .27]) P.add(box(.15, .035, 1.7, x, .33, -.1), WOOD); for (const z of [-.75, 0, .6]) P.add(box(.72, .05, .09, 0, .29, z), WOOD);
  for (const s of [1, -1]) { P.add(box(.045, .07, 1.75, s * .34, .06, -.1), WOOD); T.add(box(.05, .02, 1.75, s * .34, .015, -.1), STEEL); const c = [[.05, .78], [.1, .95], [.22, 1.06], [.38, 1.05], [.48, .94]]; for (let k = 1; k < c.length; k++) P.add(rod([s * .34, ...c[k - 1]], [s * .34, ...c[k]], .03), WOOD); for (const z of [-.75, 0, .6]) P.add(rod([s * .34, .06, z], [s * .3, .3, z], .022), WOOD); T.add(rod([s * .34, .46, .96], [s * .12, .6, .5], .014), ROPE); }
  P.add(rod([-.36, .47, .95], [.36, .47, .95], .028), WOOD); T.add(rod([-.12, .6, .5], [.12, .6, .5], .02), ROPE); root.add(mesh(P, 'paint'), mesh(T, 'trim')); return (made = { root, own: true });
}
export function dressSled(view) { view.cabin = { eye: [0, 1.12, -.3], ride: { hip: [0, .47, -.35], lean: -.05, grip: [.12, .58, .48], peg: [.26, .3, .72], rake: .4, head: [0, .5, .5] } }; } // how you sit: see ride() in models.js
