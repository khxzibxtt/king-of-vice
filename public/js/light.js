// Sun shadows. Three maps: the whole island (drawn once for each time of day), a sharp one around you (drawn again when you have moved on), and one for everything that moves.
import * as THREE from 'three';
import { U } from './shading.js';

const MOVING = 5, DEEP = 1400, O = new THREE.Vector3(0, 0, -205), p = new THREE.Vector3(), f = new THREE.Vector3();
export function casts(o, only) { if (/^(interior|steer|needle|mirror|cal_)/.test(o.name)) return o; if (o.isMesh && !o.material.transparent) { if (only) o.layers.set(MOVING); else o.layers.enable(MOVING); } for (const c of o.children) casts(c); return o; } // from now on this throws a shadow while it moves. only: it is nothing but a shadow
export const depthOnly = { colorWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1.6, polygonOffsetUnits: 4 };
const flat = new THREE.MeshBasicMaterial({ ...depthOnly, fog: false });

/* cars and people are drawn by three.js itself: this makes them read the sharp map too */
const K = THREE.ShaderChunk; K.lights_fragment_begin = K.lights_fragment_begin.replaceAll('&& receiveShadow', '');
K.shadowmap_pars_fragment = `
#if NUM_DIR_LIGHT_SHADOWS > 0
uniform highp sampler2DShadow directionalShadowMap[NUM_DIR_LIGHT_SHADOWS]; varying vec4 vDirectionalShadowCoord[NUM_DIR_LIGHT_SHADOWS];
struct DirectionalLightShadow { float shadowIntensity; float shadowBias; float shadowNormalBias; float shadowRadius; vec2 shadowMapSize; }; uniform DirectionalLightShadow directionalLightShadows[NUM_DIR_LIGHT_SHADOWS];
float getShadow(highp sampler2DShadow m,vec2 s,float i,float b,float r,vec4 c){ vec2 q=abs(c.xy-.5); return max(q.x,q.y)>.495?1.:texture(m,c.xyz); }
#endif`;

// reflections on cars: read straight from the sky cube (see sky.js) at a blurrier size for duller paint. Much faster than three.js' own way
K.envmap_common_pars_fragment = '#ifdef USE_ENVMAP\nuniform float envMapIntensity; uniform float flipEnvMap; uniform mat3 envMapRotation; uniform samplerCube envMap;\n#endif'; K.cube_uv_reflection_fragment = 'vec4 textureCubeUV(samplerCube m,vec3 d,float r){ return vec4(textureLod(m,d,r*(2.-r)*6.4).rgb,1.); }';
K.tonemapping_pars_fragment = K.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', 'vec3 CustomToneMapping(vec3 c){ c*=toneMappingExposure; c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.); vec3 s=sqrt(c); s=mix(s,s*s*(3.-2.*s),.25); float g=dot(s,vec3(.3,.59,.11)); s=max(mix(vec3(g),s,1.1),0.); return s*s; }'); // the same film as the city

class Map3 {
  constructor(n, r) { this.r = r; this.n = n; const d = this.depth = new THREE.DepthTexture(n, n, THREE.UnsignedShortType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; this.rt = new THREE.WebGLRenderTarget(n, n, { format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: d }); this.k = new THREE.Vector3(); this.x = this.y = 1e9; }
  aim(x, y) { const t = 2 * this.r / this.n; this.x = Math.round(x / t) * t; this.y = Math.round(y / t) * t; this.k.set(.5 / this.r, .5 - this.x * .5 / this.r, .5 - this.y * .5 / this.r); }
}
export class SunShadows {
  constructor(renderer, scene, sky, size = 2048) { this.eco = size < 2048; this.tick = 0;
    this.R = renderer; this.scene = scene; this.still = new THREE.Scene(); this.stage = new THREE.Scene(); this.still.matrixWorldAutoUpdate = this.stage.matrixWorldAutoUpdate = scene.matrixWorldAutoUpdate = false; this.stage.overrideMaterial = flat; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, DEEP); this.cam.matrixAutoUpdate = false; this.basis = new THREE.Matrix4(); this.x = new THREE.Vector3(); this.y = new THREE.Vector3(); this.z = new THREE.Vector3();
    this.all = new Map3(size, 560); this.near = new Map3(size, 64); this.move = new Map3(size / 2, 17); U.uShA.value = this.all.depth; U.uShB.value = this.near.depth; U.uShC.value = this.move.depth; U.uKA.value = this.all.k; U.uKB.value = this.near.k; U.uKC.value = this.move.k;
    renderer.shadowMap.enabled = true; renderer.shadowMap.autoUpdate = false; const s = sky.sun.shadow; sky.sun.castShadow = true; s.map = { texture: this.near.depth, dispose() {} }; s.mapSize.set(size, size); s.normalBias = .06; this.three = s.matrix; this.stale = true;
  }
  add(geo, material = flat, many) { const m = many ? new THREE.InstancedMesh(geo, material, many.instanceMatrix.count) : new THREE.Mesh(geo, material); if (many) { m.instanceMatrix = many.instanceMatrix; m.frustumCulled = many.frustumCulled; m.boundingSphere = many.boundingSphere; m.many = many; } this.still.add(m); return m; } // something that stands still
  turn() { // the sun has moved
    this.z.copy(U.uSun.value); this.z.y = Math.max(this.z.y, .13); this.z.normalize(); this.x.set(0, 1, 0).cross(this.z).normalize(); this.y.copy(this.z).cross(this.x); this.basis.makeBasis(this.x, this.y, this.z).setPosition(p.copy(O).addScaledVector(this.z, DEEP / 2)); this.cam.matrixWorld.copy(this.basis); this.cam.matrixWorldInverse.copy(this.basis).invert();
    for (const [u, a, k] of [[U.uLx, this.x, 1], [U.uLy, this.y, 1], [U.uLz, this.z, -1 / DEEP]]) u.value.set(a.x * k, a.y * k, a.z * k, -a.dot(O) * k + (k < 0 ? .5 : 0)); this.all.aim(0, 0); this.stale = false; this.draw(this.all, this.still); this.near.x = 1e9;
  }
  spot(x, y, z) { p.set(x, y, z).sub(O); return [p.dot(this.x), p.dot(this.y)]; }
  draw(m, what) {
    const { R, cam } = this, old = R.getRenderTarget(); cam.left = m.x - m.r; cam.right = m.x + m.r; cam.bottom = m.y - m.r; cam.top = m.y + m.r; cam.updateProjectionMatrix(); cam.layers.set(what === this.stage ? MOVING : 0);
    R.setRenderTarget(m.rt); R.clear(); R.render(what, cam); R.setRenderTarget(old);
  }
  update(cam, me) { // me: whoever the camera follows
    const away = cam.position.x > 500; if (away !== !!this.away) { this.away = away; O.set(away ? 960 : 0, 0, away ? -240 : -205); this.stale = true; } if (this.stale) this.turn(); cam.getWorldDirection(f); const l = Math.hypot(f.x, f.z) || 1, [x, y] = this.spot(cam.position.x + f.x / l * 26, 0, cam.position.z + f.z / l * 26); const sp = Math.hypot(me.vx || 0, me.vz || 0), gap = sp > 30 && cam.position.y > 55 ? 1e6 /* high up the map of the whole island is sharp enough */ : sp > 55 ? 26 : 11; if (Math.hypot(x - this.near.x, y - this.near.y) > gap || this.dirty) { this.dirty = false; for (const c of this.still.children) if (c.many) c.count = c.many.count; this.near.aim(x, y); const n = this.near, k = .5 / n.r; this.three.set(k, 0, 0, .5 - n.x * k, 0, k, 0, .5 - n.y * k, 0, 0, -1 / DEEP, .5 - .0002, 0, 0, 0, 1).multiply(MB.makeBasis(this.x, this.y, this.z).setPosition(O).invert()); this.draw(n, this.still); }
    this.stage.children = this.scene.children.filter((q) => q.visible && (q.layers.mask >> MOVING & 1 || (q.isGroup && Math.abs(q.position.x - me.x) + Math.abs(q.position.z - me.z) < 34))); if (!this.eco || this.tick++ % 2 === 0) { this.move.aim(...this.spot(me.x, me.y, me.z)); this.draw(this.move, this.stage); } /* phone: moving shadows every other frame */
  }
}
const MB = new THREE.Matrix4();
