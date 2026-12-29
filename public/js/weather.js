// The clock and the weather: the sun moves, day turns into night, it rains and lightning strikes. Everyone reads the server clock, so friends see the same sky.
import * as THREE from 'three';
import * as C from './city.js';
import { U, TIMES } from './shading.js';

import { DAY, hash, hourAt, skyFor } from './hours.js'; export { DAY, hash, skyFor };
export const HOLD = { sunny: 14, golden: 17.6, sunset: 18.9, night: 0 }, SKIES = { clear: 'Clear sky', rain: 'Rain', storm: 'Thunderstorm' };
const KEYS = [[0, 'night'], [4.6, 'night'], [6.1, 'sunset'], [7.5, 'golden'], [9.5, 'sunny'], [15.6, 'sunny'], [17.6, 'golden'], [18.9, 'sunset'], [20.4, 'night'], [24, 'night']];
const SUN = [[5.2, -118, -5], [6.1, -108, 9], [7.5, -88, 23], [9.5, -55, 42], [12, 0, 60], [14, 43, 51], [16, 51, 38], [17.6, 57, 24], [18.9, 62, 9.5], [19.8, 66, -5]], MOON = [[19.8, -85, -5], [21.5, -58, 28], [24, -36, 42], [27, -5, 34], [29.2, 25, -5]]; // hour, which way, how high (degrees)
const track = (l, h) => { let k = 1; while (k < l.length - 1 && l[k][0] < h) k++; const a = l[k - 1], b = l[k], u = C.clamp((h - a[0]) / (b[0] - a[0]), 0, 1); return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; };
const smooth = (a, b, v) => { v = C.clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }, mix = (a, b, u) => a + (b - a) * u, lum = (c) => c[0] * .3 + c[1] * .59 + c[2] * .11;
const SHOWN = Object.fromEntries(Object.entries(TIMES).map(([n, t]) => [n, { ...Object.fromEntries(['top', 'hor', 'glow', 'fog', 'sea', 'sea2'].map((k) => { const c = t[k].getRGB({}, THREE.SRGBColorSpace); return [k, [c.r, c.g, c.b]]; })), sunCol: t.sunCol, sky: t.sky, gnd: t.gnd, az: Math.atan2(t.sun.x, t.sun.z) }]));
const GREY = { top: [.4, .45, .5], hor: [.62, .67, .7], fog: [.56, .61, .65], sea: [.13, .24, .3], sea2: [.3, .45, .48] };

export function lightAt(h, grey, out = {}) { // every colour of the sky, the sun and the lamps at this hour
  h = ((h % 24) + 24) % 24; let k = 1; while (KEYS[k][0] < h) k++; const u = smooth(KEYS[k - 1][0], KEYS[k][0], h), a = KEYS[k - 1][1], b = KEYS[k][1], A = SHOWN[a], B = SHOWN[b], up = h >= 5.2 && h < 19.8, [az, el] = up ? track(SUN, h) : track(MOON, h < 12 ? h + 24 : h), y = el / 57.2958, w = az / 57.2958, on = smooth(-3, 8, el);
  Object.assign(out, { hour: h, a, b, mix: u, grey, sun: [Math.sin(w) * Math.cos(y), Math.sin(y), Math.cos(w) * Math.cos(y)], turnA: (A.az - w) / 6.28319, turnB: (B.az - w) / 6.28319 });
  for (const q of ['top', 'hor', 'glow', 'fog', 'sea', 'sea2', 'sunCol', 'sky', 'gnd']) out[q] = A[q].map((v, i) => mix(v, B[q][i], u)); const bright = Math.min(1, lum(out.hor) / .82);
  for (const q in GREY) out[q] = out[q].map((v, i) => mix(v, GREY[q][i] * bright, grey * .92)); out.glow = out.glow.map((v) => v * on * (1 - grey * .9)); out.sunCol = out.sunCol.map((v) => v * on * (1 - grey * .88)); const s = lum(out.sky); out.sky = out.sky.map((v, i) => mix(v, s * [.92, 1, 1.08][i], grey)); out.gnd = out.gnd.map((v) => v * (1 - grey * .15));
  out.night = Math.max(mix(TIMES[a].night, TIMES[b].night, u), grey * .38); return out;
}

const roofMap = new THREE.DataTexture(new Float32Array(1024), 32, 32, THREE.RedFormat, THREE.FloatType), roofAt = new THREE.Vector2(), g = C.newGround();
export class Weather {
  constructor(scene, on) { // on: {sky, shade, world, sound, cam, G, now(), clock(), mode()}
    Object.assign(this, on); this.scene = scene; this.wet = this.fall = this.grey = this.flash = 0; this.shift = 0; this.wait = this.turnIn = this.cubeIn = 0; this.L = {}; this.roof = false; this.struck = -1; this.first = true;
    const N = 1300, p = new Float32Array(N * 12), e = new Float32Array(N * 8), ix = []; for (let k = 0; k < N; k++) { const s = [Math.random(), Math.random(), Math.random()]; for (let c = 0; c < 4; c++) { p.set(s, k * 12 + c * 3); e.set([c & 1 ? 1 : -1, c >> 1], k * 8 + c * 2); } ix.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4 + 1, k * 4 + 3, k * 4 + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aE', new THREE.BufferAttribute(e, 2)); g.setIndex(ix);
    this.rain = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime, uNight: U.uNight, uFlash: U.uFlash, uHor: U.uHor, uFall: { value: 0 }, uDry: { value: 1 }, tRoof: { value: roofMap }, uRoof: { value: roofAt } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `attribute vec2 aE; uniform float uTime,uFall,uDry; uniform sampler2D tRoof; uniform vec2 uRoof; varying float vA; varying float vX; const vec3 B=vec3(30.,17.,30.);
        void main(){ float f=17.+position.x*7.; vec3 P=position*B+vec3(uTime*2.6,-uTime*f,uTime*1.2); vec3 q=mod(P-cameraPosition+B*.5,B)-B*.5; vec3 dir=normalize(vec3(2.6,-f,1.2)); vec3 w=q+cameraPosition; float d=length(q); vec3 side=normalize(cross(dir,q));
          w+=dir*(aE.y-.5)*.85+side*aE.x*(.0045+d*.0008); vX=aE.x; vA=smoothstep(uDry,uDry+1.2,length(q.xz))*smoothstep(15.,9.,length(q.xz))*step(position.z*.999,uFall)*(.35+.65*aE.y); /* no drop falls through a roof: this map knows how high everything around you is */ vec2 r=(w.xz-uRoof)/32.; if(r.x>0.&&r.x<1.&&r.y>0.&&r.y<1.&&w.y<texture2D(tRoof,r).r) vA=0.; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      fragmentShader: 'uniform float uNight,uFlash; uniform vec3 uHor; varying float vA; varying float vX; void main(){ if(vA<.01) discard; gl_FragColor=vec4(uHor*.55+vec3(.42,.46,.5)*(1.-uNight*.55)+uFlash*.4,vA*(1.-vX*vX)*.62); }' })); this.rain.frustumCulled = false; this.rain.renderOrder = 8; this.rain.visible = false; scene.add(this.rain);
    this.bolt = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0xdfe8ff, side: THREE.DoubleSide, toneMapped: false, fog: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); this.bolt.frustumCulled = false; this.bolt.renderOrder = 6; this.bolt.visible = false; scene.add(this.bolt);
  }
  get hour() { const m = this.clock(); return m in HOLD ? HOLD[m] : (hourAt(this.now()) + this.shift + 48) % 24; }
  goto(h) { this.shift += h - this.hour; this.renew(); } // sleep until this hour
  renew() { this.wait = this.turnIn = this.cubeIn = 0; this.first = true; } // at once, not slowly
  get dark() { const h = this.hour; return h > 19.2 || h < 5.6; }
  strike(n, far) { // a crooked line of light from the clouds to the ground
    const c = this.cam.position, a = hash(n + .5) * 6.283, x = c.x + Math.sin(a) * far, z = c.z + Math.cos(a) * far, sx = Math.cos(a), sz = -Math.sin(a), v = [], ix = []; const line = (ox, oy, w, end, seed, wild) => { let u = ox, y = oy, k = 0; while (y > end && k < 40) { const nu = u + (hash(seed + k * 1.7) - .5) * wild, ny = y - 9 - hash(seed + k * 3.1) * 14, o = v.length / 3; for (const [q, h, s] of [[u, y, -w], [u, y, w], [nu, ny, -w], [nu, ny, w]]) v.push(x + sx * (q + s), h, z + sz * (q + s)); ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); if (w > .8 && hash(seed + k * 5.3) > .72) line(nu, ny, w * .45, ny - 60 - hash(seed + k) * 60, seed + k * 9.1 + 3, wild * 1.5); u = nu; y = ny; w *= .97; k++; } };
    line(0, 300, 1 + far * .0016, 0, n * 3.3, 26); const g = this.bolt.geometry; g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); this.flash = 1; this.lit = .34; this.sound.thunder(1 - far / 1100, far / 340);
  }
  update(dt, me) {
    const sec = this.now(), kind = skyFor(sec, this.mode()), rain = kind ? kind === 2 ? 1 : .62 : 0, q = (v, to, s) => (this.first ? to : v + C.clamp(to - v, -dt / s, dt / s)); this.grey = q(this.grey, kind ? kind === 2 ? 1 : .86 : 0, 22); this.fall = q(this.fall, this.grey > .45 || this.first ? rain : 0, 9); this.wet = q(this.wet, rain ? 1 : 0, rain ? 14 : 45);
    /* lightning: everyone sees it at the same moment */
    if (kind === 2 && this.fall > .5) { const slot = Math.floor(sec / 6.5), at = hash(slot * 1.31) * 4.5; if (slot !== this.struck && sec % 6.5 >= at) { this.struck = slot; if (hash(slot * 2.17) < .72 && sec % 6.5 < at + 1) this.strike(slot % 9973, 260 + hash(slot * 4.9) * 620); } }
    this.lit = Math.max(0, (this.lit || 0) - dt); this.flash = this.lit > 0 ? (this.lit > .24 || (this.lit < .17 && this.lit > .1) ? 1 : .35) : Math.max(0, this.flash - dt * 3); U.uFlash.value = this.flash; this.bolt.visible = this.lit > .06; this.bolt.material.opacity = this.flash;
    /* rain: none under a roof, and none inside the car */
    const c = this.cam.position; if (this.fall > .01) this.roofs(c, me.cars || [], dt); if ((this.look = (this.look || 0) - dt) < 0) { this.look = .25; this.roof = C.sight(c.x, c.y, c.z, c.x + .5, c.y + 40, c.z + .5) < 1 || (!!me.at && C.sight(me.at.x, me.at.y + 1, me.at.z, me.at.x + .3, me.at.y + 40, me.at.z + .3) < 1); } const u = this.rain.material.uniforms; this.rain.visible = this.fall > .01; u.uFall.value = this.fall; u.uDry.value += ((me.inside ? 2.6 : .5) - u.uDry.value) * Math.min(1, dt * 8); U.uWet.value = this.wet;
    if ((this.wait -= dt) < 0) { this.wait = this.first ? 0 : .2; this.paint(); } this.first = false; // the light creeps along
    if ((this.turnIn -= dt) < 0) { this.turnIn = 1.6; const s = this.L.sun, o = U.uSun.value; if (Math.abs(s[0] - o.x) + Math.abs(s[1] - o.y) + Math.abs(s[2] - o.z) > .0015) { o.set(...s); this.shade.stale = true; } } else if ((this.cubeIn -= dt) < 0) { this.cubeIn = 2.3; const sum = lum(this.L.hor) + this.L.sun[0] + this.grey + this.L.mix; if (Math.abs(sum - this.was) > .002 || this.was === undefined || this.sky.fresh) { this.was = sum; this.sky.fresh = false; this.sky.mirror(); } }
  }
  roofs(c, cars, dt) { // heights of roofs, bridges and vehicles in a square of 32 by 32 metres around you
    const x0 = Math.floor(c.x) - 16, z0 = Math.floor(c.z) - 16; if ((this.top = (this.top || 0) - dt) > 0 && x0 === this.x0 && z0 === this.z0) return; this.top = .3; this.x0 = x0; this.z0 = z0; const d = roofMap.image.data; for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) { const x = x0 + i + .5, z = z0 + j + .5; d[j * 32 + i] = C.ground(x, z, 900, g).y; for (const o of cars) { const dx = x - o.x, dz = z - o.z; if (Math.abs(dx * o.cos - dz * o.sin) < o.hx + .3 && Math.abs(dx * o.sin + dz * o.cos) < o.hz) d[j * 32 + i] = Math.max(d[j * 32 + i], o.y + o.h - .12); } }
    roofAt.set(x0, z0); roofMap.needsUpdate = true; }
  paint() { const L = lightAt(this.hour, this.grey, this.L); this.sky.light(L); this.world.setNight(L.night); }
}
