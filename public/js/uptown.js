// What makes the high places work: glass and railings, helipads with their lights, and the lifts to the roofs. Where everything is: city.js
import * as THREE from 'three';
import { Shape } from './worldmesh.js';
import * as C from './city.js';
const UPWARD = new THREE.Vector3(0, 1, 0), box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const picture = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

export class Uptown {
  constructor(scene, on) { // on: {G, plain, say, sound, cams}
    Object.assign(this, on); this.wait = 0;
    /* railings: one shape for all of them */
    const s = new Shape(), a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1); for (const [p, r, thick, kind] of C.rails) { a.set(...p); b.set(...r); d.subVectors(b, a); const l = d.length(); if (l < .01) continue; q.setFromUnitVectors(UPWARD, d.normalize()); s.add(new THREE.CylinderGeometry(thick, thick, l, 6, 1), kind ? [.72, .74, .78] : [.3, .32, .36], 0, new THREE.Matrix4().compose(a.add(b).multiplyScalar(.5), q, one)); }
    /* glass */
    const at = [], put = (...p) => at.push(...p); for (const [x0, x1, y0, y1, z0, z1] of C.panes) { if (x1 - x0 > z1 - z0) { const z = (z0 + z1) / 2; put(x0, y0, z, x1, y0, z, x1, y1, z, x0, y0, z, x1, y1, z, x0, y1, z); } else { const x = (x0 + x1) / 2; put(x, y0, z0, x, y0, z1, x, y1, z1, x, y0, z0, x, y1, z1, x, y1, z0); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); const glass = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xa9d8ea, transparent: true, opacity: .17, side: THREE.DoubleSide, depthWrite: false })); glass.renderOrder = 7; scene.add(glass);
    /* helipads */
    const H = picture(512, 512, (g) => { g.fillStyle = '#3a3f48'; g.beginPath(); g.arc(256, 256, 254, 0, 7); g.fill(); g.lineWidth = 18; g.strokeStyle = '#ffd23a'; g.beginPath(); g.arc(256, 256, 232, 0, 7); g.stroke(); g.lineWidth = 8; g.strokeStyle = '#ffffff'; g.beginPath(); g.arc(256, 256, 168, 0, 7); g.stroke(); g.fillStyle = '#ffffff'; g.fillRect(166, 146, 48, 220); g.fillRect(298, 146, 48, 220); g.fillRect(200, 232, 112, 48); }), paint = new THREE.MeshLambertMaterial({ map: H, transparent: true, alphaTest: .5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    this.lamp = new THREE.MeshBasicMaterial({ color: 0xff3020, toneMapped: false }); const n = 12, bulbs = new THREE.InstancedMesh(new THREE.CylinderGeometry(.07, .1, .16, 8), this.lamp, C.HELIPADS.length * n), m = new THREE.Matrix4(); C.HELIPADS.forEach((p, k) => { const disc = new THREE.Mesh(new THREE.CircleGeometry(p.r, 40).rotateX(-Math.PI / 2), paint); disc.position.set(p.x, p.y + .02, p.z); scene.add(disc); for (let i = 0; i < n; i++) { const w = i / n * Math.PI * 2; bulbs.setMatrixAt(k * n + i, m.makeTranslation(p.x + Math.cos(w) * (p.r + .25), p.y + .08, p.z + Math.sin(w) * (p.r + .25))); } }); bulbs.frustumCulled = false; scene.add(bulbs);
    /* lift doors, in the street and on the roof */
    const board = new THREE.MeshBasicMaterial({ toneMapped: false, map: picture(256, 96, (g) => { g.fillStyle = '#0b1220'; g.fillRect(0, 0, 256, 96); g.fillStyle = '#35e8dc'; g.font = '900 58px "Arial Black",Roboto,Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('LIFT', 112, 52); g.beginPath(); g.moveTo(205, 42); g.lineTo(225, 14); g.lineTo(245, 42); g.moveTo(205, 54); g.lineTo(225, 82); g.lineTo(245, 54); g.fill(); }) });
    for (const l of C.LIFTS) for (const [x, y, z, yaw] of [l.at, l.top]) { const f = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z), add = (geo, c, em) => s.add(geo, c, em, f); add(box(1.9, 2.5, .1, 0, 1.25, .03), [.22, .25, .3]); for (const k of [-1, 1]) add(box(.78, 2.18, .06, k * .4, 1.1, .1), [.62, .65, .7]); add(box(.12, .2, .04, 1.12, 1.15, .06), [.15, .8, .75], .8); const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.5, .56).applyMatrix4(new THREE.Matrix4().makeTranslation(0, 2.95, .14)).applyMatrix4(f), board); scene.add(sign); }
    scene.add(new THREE.Mesh(s.geo(), this.plain));
  }
  near() { const { G } = this, w = G.w; if (G.seated || this.wait > 0) return null; for (const l of C.LIFTS) for (const up of [true, false]) { const [x, y, z, a] = up ? l.at : l.top; if (Math.abs(w.y - y) < 1.5 && Math.hypot(w.x - x - Math.sin(a) * .9, w.z - z - Math.cos(a) * .9) < 1.7) return { l, up }; } return null; }
  offers() { const n = this.near(); return n ? [{ t: n.up ? 'LIFT UP' : 'LIFT DOWN', act: () => this.ride(n) }] : []; }
  ride({ l, up }) {
    this.wait = 2.2; document.body.classList.add('dark'); this.sound.beep(4); setTimeout(() => { const { G } = this, [x, y, z, a] = up ? l.top : l.at; if (!G.seated) { G.w.place(x + Math.sin(a) * 1.1, y + .05, z + Math.cos(a) * 1.1, a); this.cams.fy = a; } }, 900);
    setTimeout(() => { document.body.classList.remove('dark'); this.sound.beep(9); if (up) this.say(l.name, 2600); }, 1500);
  }
  update(dt) { this.wait -= dt; this.lamp.color.setHex(this.G.t % 1.6 < .8 ? 0xff3524 : 0x5a120c); }
}
