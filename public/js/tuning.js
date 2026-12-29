// Car tuning: rims in another colour, neon light under the car, and stronger engines.
import * as THREE from 'three';
import { U } from './shading.js';
import { SPECS } from './physics.js';
export const RIMS = [['Factory rims', '#8b919b'], ['Black', '#0c0d10', .55, .3], ['White', '#f4f5f7', .1, .34], ['Silver', '#dfe3e9', 1, .2], ['Gold', '#ffb020', 1, .22], ['Red', '#e01020', .5, .28], ['Blue', '#1450ff', .5, .28], ['Pink', '#ff3aa6', .5, .28]]; // name, colour, metal, rough. 8 at most (3 bits, see main.js)
export const NEON = [['No neon', '#2a3040'], ['Blue', '#1c62ff'], ['Ice', '#1fe4ff'], ['Green', '#25ff52'], ['Pink', '#ff25aa'], ['Purple', '#9a30ff'], ['Red', '#ff1a2c'], ['Orange', '#ff8410'], ['White', '#f0f5ff'], ['Rainbow', '#ff2d9b']], RAINBOW = 9; // 16 at most
export const ENGINES = ['Standard', 'Stage 1', 'Stage 2', 'Stage 3'];
export const canRim = (t) => !!SPECS[t].rich || t === 'f1' || t === 'cyber', canGlow = (t) => !['fly', 'track', 'bike', 'boat'].some((k) => SPECS[t][k]);

const mats = new Map();
export function rim(base, n) { // the wheel's own metal in another colour. The brake discs keep theirs
  const [, colour, metal, rough] = RIMS[n] || RIMS[0]; if (!metal) return base; const key = base.uuid + n; if (mats.has(key)) return mats.get(key); const m = base.clone(), c = new THREE.Color(colour); m.metalness = metal; m.roughness = rough; m.envMapIntensity = 1.1;
  m.onBeforeCompile = (s) => { s.uniforms.uRim = { value: c }; s.vertexShader = s.vertexShader.replace('void main() {', 'uniform vec3 uRim;\nvoid main() {').replace('#include <color_vertex>', '#include <color_vertex>\n{ float l=dot(vColor.rgb,vec3(.34,.33,.33)); if(l>.05&&!(abs(vColor.r-.42)<.012&&vColor.b-vColor.r<.028)) vColor.rgb=uRim*clamp(.62+l*.55,0.,1.); }'); }; m.customProgramCacheKey = () => 'rim'; mats.set(key, m); return m;
}

let glow = null; function halo() { // bright under the car, fading out around it
  if (glow) return glow; const W = 64, H = 128, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), im = g.createImageData(W, H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const dx = Math.max(Math.abs(x + .5 - W / 2) / (W / 2) - .56, 0) / .44, dy = Math.max(Math.abs(y + .5 - H / 2) / (H / 2) - .74, 0) / .26, d = Math.hypot(dx, dy), a = Math.max(0, 1 - d); im.data.set([255, 255, 255, 255 * a * a * (.55 + .45 * a)], (y * W + x) * 4); } g.putImageData(im, 0, 0); return (glow = new THREE.CanvasTexture(c));
}
export function neon(type) { // to hang under a car. Its middle is the car's middle
  const s = SPECS[type], k = new THREE.Group(), light = new THREE.MeshBasicMaterial({ map: halo(), transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), tube = new THREE.MeshBasicMaterial({ toneMapped: false }), pool = new THREE.Mesh(new THREE.PlaneGeometry(s.hx * 3.3, s.hz * 2.56).rotateX(-Math.PI / 2), light); pool.position.y = .05 - s.cg; pool.renderOrder = 3; k.add(pool);
  for (const x of [-1, 1]) { const t = new THREE.Mesh(new THREE.BoxGeometry(.045, .035, s.hz * .95), tube); t.position.set(x * (s.hx - .07), .17 - s.cg, -.04); k.add(t); } k.paint = (n) => { if (n === RAINBOW) light.color.setHSL(performance.now() / 4000 % 1, 1, .55); else light.color.set(NEON[n][1]); tube.color.copy(light.color); light.opacity = .62 + U.uNight.value * .33; }; k.free = () => { pool.geometry.dispose(); light.dispose(); tube.dispose(); }; return k;
}
