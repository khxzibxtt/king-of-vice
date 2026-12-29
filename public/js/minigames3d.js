// KINGS OF VICE 3D minigames renderer.
// Physics/rules stay in minigames.js (pool balls, derby/football cars in PW x PH
// tabletop coordinates); this file only draws that state in real 3D with Three.js.
// Cars are the game's existing .glb models via CarView (lite variants) — no new
// 3D models are made here. Pool table/balls/arena are assembled from plain
// Three.js geometry (boxes/cylinders/spheres), same as the world builder does.
import * as THREE from 'three';
import { CarView } from './models.js';
import { SPECS } from './physics.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Mobile = coarse pointer or small screen: cap pixel ratio, no shadow maps,
// fewer segments. Desktop keeps the pretty path.
export const IS_MOBILE = matchMedia('(pointer:coarse)').matches || Math.min(innerWidth, innerHeight) < 520;
const DPR_CAP = IS_MOBILE ? 1.5 : 2;
// Shared temps: render loops must not allocate per frame (GC hitches kill 60fps).
const _axis = new THREE.Vector3(), _q = new THREE.Quaternion(), _dir = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
const _ndc = new THREE.Vector2(), _hit = new THREE.Vector3(), _plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = IS_MOBILE ? 2 : 4;
  return t;
}
const std = (o) => new THREE.MeshStandardMaterial(o);
const _boxGeo = new Map();
function box(w, h, d, mat, x = 0, y = 0, z = 0, shadow = true) {
  const key = w + ',' + h + ',' + d;
  let geo = _boxGeo.get(key);
  if (!geo) { geo = new THREE.BoxGeometry(w, h, d); _boxGeo.set(key, geo); }
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true;
  return m;
}

class Stage {
  constructor(el, bg = 0x0b1020) {
    this.el = el;
    // preserveDrawingBuffer only for ?preview snapshots; it costs fps on phones.
    const preview = new URLSearchParams(location.search).has('view');
    this.renderer = new THREE.WebGLRenderer({ antialias: !IS_MOBILE, preserveDrawingBuffer: preview, powerPreference: 'high-performance', stencil: false });
    const gl = this.renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const gpu = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
    this.software = /swiftshader|software|llvmpipe/i.test(gpu); // shadow sampler breaks there: scene goes black
    this.renderer.shadowMap.enabled = !this.software && !IS_MOBILE; // shadow maps off on phones
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.dpr = DPR_CAP; this.frameMs = 16; this.dprCooldown = 0;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.domElement.style.cssText = 'width:100%;height:100%;display:block;border-radius:16px;touch-action:none';
    el.append(this.renderer.domElement);
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(bg);
    this.scene.fog = new THREE.Fog(bg, 70, 190);
    this.cam = new THREE.PerspectiveCamera(52, 880 / 500, .1, 400);
    this.camPos = new THREE.Vector3(0, 18, 26);
    this.camAt = new THREE.Vector3();
    this.scene.add(new THREE.HemisphereLight(0xcfe6ff, 0x2a2118, 1.25));
    const sun = new THREE.DirectionalLight(0xfff2d8, 2.4);
    sun.position.set(18, 34, 12); sun.castShadow = !IS_MOBILE;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 30, bottom: -30, near: 4, far: 90 });
    sun.shadow.bias = -0.0004;
    this.scene.add(sun);
    this.mode = 0; this.t = 0; this.snapped = false; this.last = performance.now();
  }
  cycleMode() { this.mode = (this.mode + 1) % 3; return this.mode; }
  frame(wantPos, wantAt, snap = false) {
    const now = performance.now(), rawDt = (now - this.last) / 1000, dt = clamp(rawDt, 0, .05); this.last = now; this.t += dt;
    // Dynamic resolution: hold 60fps by stepping pixel ratio 1.0..cap.
    if (rawDt > 0 && rawDt < .25) this.frameMs = this.frameMs * .92 + rawDt * 1000 * .08;
    if (--this.dprCooldown <= 0) {
      this.dprCooldown = 45;
      if (this.frameMs > 19 && this.dpr > 1) this.dpr = Math.max(1, this.dpr - .25);
      else if (this.frameMs < 13.5 && this.dpr < DPR_CAP) this.dpr = Math.min(DPR_CAP, this.dpr + .25);
    }
    const w = this.el.clientWidth, h = this.el.clientHeight;
    if (w && h) {
      const pr = Math.min(devicePixelRatio || 1, this.dpr);
      if (this.renderer.domElement.width !== Math.round(w * pr) || this.renderer.domElement.height !== Math.round(h * pr)) {
        this.renderer.setPixelRatio(pr); this.renderer.setSize(w, h, false);
        this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
      }
    }
    const k = snap || !this.snapped ? 1 : 1 - Math.exp(-4.2 * dt); this.snapped = true;
    this.camPos.lerp(wantPos, k); this.camAt.lerp(wantAt, k);
    this.cam.position.copy(this.camPos); this.cam.lookAt(this.camAt);
    this.renderer.render(this.scene, this.cam);
    return dt;
  }
  snapshot() { return this.renderer.domElement.toDataURL('image/png'); }
}

/* ================= 8-ball pool ================= */
const PS = .01; // tabletop px -> metres (880x500 -> 8.8 x 5.0 m table)
const TOP = .86; // felt height
const px = (x, PW) => (x - PW / 2) * PS;
const pz = (y, PH) => (y - PH / 2) * PS;

function ballTexture(n, color) {
  return canvasTex(256, 128, (x) => {
    x.fillStyle = n === 0 || n > 8 ? '#f8f6ef' : color; x.fillRect(0, 0, 256, 128);
    if (n > 8) { x.fillStyle = color; x.fillRect(0, 34, 256, 60); }
    if (n === 0) {
      x.fillStyle = '#d92b2b';
      for (const cx of [42, 128, 214]) { x.beginPath(); x.arc(cx, 64, 6, 0, 7); x.fill(); }
    } else {
      for (const cx of [64, 192]) {
        x.fillStyle = '#fff'; x.beginPath(); x.arc(cx, 64, 25, 0, 7); x.fill();
        x.fillStyle = '#111'; x.font = '900 34px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.fillText(String(n), cx, 66);
      }
    }
  });
}

export class Pool3D extends Stage {
  constructor(el, dims, colors) {
    super(el, 0x17100a);
    this.dims = dims; this.colors = colors;
    const { PW, PH, RAIL, BR, POCKETS } = dims;
    const wood = std({ color: 0x5a3418, roughness: .55, metalness: .05 });
    const woodDark = std({ color: 0x3c2210, roughness: .65 });
    const felt = std({ color: 0x0b8446, roughness: .95 });
    const cushion = std({ color: 0x096b36, roughness: .95 });
    // floor + rug
    const floor = new THREE.Mesh(new THREE.CircleGeometry(16, IS_MOBILE ? 24 : 40), std({ color: 0x1a1d29, roughness: 1 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; this.scene.add(floor);
    const rug = box(11.4, .03, 7.6, std({ color: 0x40202c, roughness: 1 }), 0, .015, 0, false); this.scene.add(rug);
    // table body, felt, rails, cushions, legs
    const g = new THREE.Group(); this.scene.add(g);
    g.add(box(PW * PS, .22, PH * PS, wood, 0, TOP - .14, 0));
    g.add(box((PW - RAIL * 2) * PS, .07, (PH - RAIL * 2) * PS, felt, 0, TOP - .035, 0));
    const iw = (PW - RAIL * 2) * PS, ih = (PH - RAIL * 2) * PS, rw = RAIL * PS;
    for (const s of [-1, 1]) {
      g.add(box(iw + rw * 2, .13, rw, wood, 0, TOP + .02, s * (ih / 2 + rw / 2)));
      g.add(box(rw, .13, ih, wood, s * (iw / 2 + rw / 2), TOP + .02, 0));
      g.add(box(iw, .1, .09, cushion, 0, TOP + .015, s * (ih / 2 + .045)));
      g.add(box(.09, .1, ih, cushion, s * (iw / 2 + .045), TOP + .015, 0));
      for (const t of [-1, 1]) g.add(box(.34, TOP - .2, .34, woodDark, s * (PW * PS / 2 - .45), (TOP - .2) / 2, t * (PH * PS / 2 - .45)));
    }
    // pockets: black cups with brass rims
    const brass = std({ color: 0xc9a24d, roughness: .3, metalness: .85 });
    for (const [qx, qy, qr] of POCKETS) {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(qr * PS, qr * PS * .8, .16, 24), std({ color: 0x050505, roughness: 1 }));
      cup.position.set(px(qx, PW), TOP - .02, pz(qy, PH)); g.add(cup);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(qr * PS + .012, .022, 8, IS_MOBILE ? 18 : 28), brass);
      rim.rotation.x = Math.PI / 2; rim.position.set(px(qx, PW), TOP + .055, pz(qy, PH)); rim.castShadow = true; g.add(rim);
    }
    // head string + baulk arc drawn on felt texture strip
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .28 });
    const hs = new THREE.Mesh(new THREE.PlaneGeometry(.018, ih), lineMat);
    hs.rotation.x = -Math.PI / 2; hs.position.set(px(220, PW), TOP + .002, 0); g.add(hs);
    const warm = new THREE.PointLight(0xffd9a0, 15, 14, 1.8); warm.position.set(0, TOP + 1.6, 0); this.scene.add(warm);
    // balls
    this.ballMeshes = new Map();
    const geo = new THREE.SphereGeometry(BR * PS, IS_MOBILE ? 20 : 28, IS_MOBILE ? 14 : 20);
    for (let n = 0; n <= 15; n++) {
      const m = new THREE.Mesh(geo, std({ map: ballTexture(n, colors[n]), roughness: .16, metalness: .05 }));
      m.castShadow = true; m.receiveShadow = true;
      m.userData.prev = null;
      this.scene.add(m); this.ballMeshes.set(n, m);
    }
    // cue stick (tapered cylinder) + aim line + ghost ring + target line
    this.cueStick = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.019, .034, 2.15, 12), std({ color: 0xe8c98f, roughness: .45 }));
    shaft.castShadow = true; this.cueStick.add(shaft);
    const butt = new THREE.Mesh(new THREE.CylinderGeometry(.027, .03, .45, 12), std({ color: 0x5a3418, roughness: .5 }));
    butt.position.y = -.55; this.cueStick.add(butt);
    this.scene.add(this.cueStick);
    const mkLine = (color, dashed) => {
      const geo2 = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
      const line = new THREE.Line(geo2, new THREE.LineDashedMaterial({ color, dashSize: .09, gapSize: dashed ? .07 : .001, transparent: true, opacity: .9 }));
      line.frustumCulled = false; this.scene.add(line); return line;
    };
    this.aimLine = mkLine(0xffffff, true);
    this.targetLine = mkLine(0xffd23a, false);
    this.ghost = new THREE.Mesh(new THREE.TorusGeometry(BR * PS, .008, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .65 }));
    this.ghost.rotation.x = Math.PI / 2; this.scene.add(this.ghost);
    this.ray = new THREE.Raycaster();
    this.wantPos = new THREE.Vector3(0, 6.4, 7.6); this.wantAt = new THREE.Vector3(0, TOP, 0);
    this.camPos.copy(this.wantPos);
  }
  // pointer event -> tabletop coordinates (PW x PH), via ray onto ball-centre plane
  toTable(e) {
    const r = this.renderer.domElement.getBoundingClientRect();
    _ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    this.ray.setFromCamera(_ndc, this.cam);
    _plane.constant = -(TOP + this.dims.BR * PS);
    if (!this.ray.ray.intersectPlane(_plane, _hit)) return null;
    return [_hit.x / PS + this.dims.PW / 2, _hit.z / PS + this.dims.PH / 2];
  }
  render(P, canAim) {
    const { PW, PH, RAIL, BR } = this.dims;
    for (const b of P.balls) {
      const m = this.ballMeshes.get(b.n); if (!m) continue;
      m.visible = !!b.alive;
      const x = px(b.x, PW), z = pz(b.y, PH), y = TOP + BR * PS;
      if (m.userData.prev && b.alive) {
        const dx = x - m.userData.prev[0], dz = z - m.userData.prev[1], d = Math.hypot(dx, dz);
        if (d > 1e-5) { // roll without slipping
          _axis.set(dz / d, 0, -dx / d);
          _q.setFromAxisAngle(_axis, d / (BR * PS));
          m.quaternion.premultiply(_q);
        }
      }
      m.userData.prev = b.alive ? [x, z] : null;
      m.position.set(x, y, z);
    }
    const c = P.balls[0];
    const aiming = canAim && c?.alive && !P.moving && P.winner < 0 && !P.ballInHand;
    this.cueStick.visible = this.aimLine.visible = aiming;
    this.ghost.visible = this.targetLine.visible = false;
    if (aiming) {
      const dx = Math.cos(P.aim), dy = Math.sin(P.aim);
      let hitD = 900, hitB = null;
      for (const b of P.balls) {
        if (!b.alive || b.n === 0) continue;
        const vx = b.x - c.x, vy = b.y - c.y, along = vx * dx + vy * dy;
        if (along < 0) continue;
        const perp = Math.abs(vx * dy - vy * dx);
        if (perp < BR * 2) { const d = along - Math.sqrt(BR * BR * 4 - perp * perp); if (d < hitD) { hitD = d; hitB = b; } }
      }
      const wallD = Math.min(dx > 0 ? (PW - RAIL - BR - c.x) / dx : dx < 0 ? (RAIL + BR - c.x) / dx : 1e9,
        dy > 0 ? (PH - RAIL - BR - c.y) / dy : dy < 0 ? (RAIL + BR - c.y) / dy : 1e9);
      const end = Math.min(hitD, wallD);
      const y = TOP + BR * PS;
      const setLine = (line, ax, ay, bx, by) => {
        const pos = line.geometry.attributes.position;
        pos.setXYZ(0, px(ax, PW), y, pz(ay, PH)); pos.setXYZ(1, px(bx, PW), y, pz(by, PH));
        pos.needsUpdate = true; line.computeLineDistances();
      };
      setLine(this.aimLine, c.x + dx * (BR + 3), c.y + dy * (BR + 3), c.x + dx * end, c.y + dy * end);
      if (hitB && hitD < wallD) {
        const gx = c.x + dx * hitD, gy = c.y + dy * hitD;
        this.ghost.visible = true;
        this.ghost.position.set(px(gx, PW), y, pz(gy, PH));
        const ox = (hitB.x - gx) / (BR * 2), oy = (hitB.y - gy) / (BR * 2);
        this.targetLine.visible = true;
        setLine(this.targetLine, hitB.x, hitB.y, hitB.x + ox * 54, hitB.y + oy * 54);
      }
      // cue stick behind the cue ball, raised at the butt, pull-back shows power
      const pull = .07 + P.power * .17;
      _dir.set(dx, .14, dy).normalize(); // pointing into the ball, butt up
      this.cueStick.position.set(px(c.x, PW), y + .015, pz(c.y, PH)).addScaledVector(_dir, -(pull + .78));
      this.cueStick.quaternion.setFromUnitVectors(_up, _dir);
    }
    // camera: 0 = top-down-ish table view (8 Ball Pool style, drag aim is exact),
    // 1 = behind-cue, 2 = slow orbit
    if (this.mode === 1 && c?.alive) {
      const dx = Math.cos(P.aim), dy = Math.sin(P.aim);
      this.wantPos.set(px(c.x, PW) - dx * 2.7 - dy * .55, TOP + 1.85, pz(c.y, PH) - dy * 2.7 + dx * .55);
      this.wantAt.set(px(c.x, PW) + dx * 2.4, TOP, pz(c.y, PH) + dy * 2.4);
    } else if (this.mode === 2) {
      const a = this.t * .18;
      this.wantPos.set(Math.sin(a) * 8.6, 4.6, Math.cos(a) * 8.6); this.wantAt.set(0, TOP, 0);
    } else { const fit = clamp(2.05 / (this.cam.aspect || 1.76), 1, 2.9); this.wantPos.set(0, 6.1 * fit, 3.05 * fit); this.wantAt.set(0, TOP, -.12); }
    this.frame(this.wantPos, this.wantAt);
  }
}

/* ================= derby + car football (existing GLB cars) ================= */
const CS = .05; // tabletop px -> metres (880x500 -> 44 x 25 m)
const cx = (x, PW) => (x - PW / 2) * CS;
const cz = (y, PH) => (y - PH / 2) * CS;
const CAR_TYPES = ['bmw', 'sonata', 'lexus', 'fortuner', 'pickup', 'gtr'];
const PAINT_IDX = [0, 5, 4, 1, 2, 3]; // PAINTS indices in models.js

function nameSprite(name, color) {
  const tex = canvasTex(256, 64, (x) => {
    x.fillStyle = 'rgba(5,8,16,.72)';
    x.beginPath(); x.roundRect(28, 8, 200, 48, 24); x.fill();
    x.fillStyle = color; x.beginPath(); x.arc(58, 32, 11, 0, 7); x.fill();
    x.fillStyle = '#fff'; x.font = '800 27px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(name, 140, 34);
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  s.scale.set(2.6, .65, 1);
  return s;
}
let _smoke = null;
const smokeTex = () => _smoke || (_smoke = canvasTex(128, 128, (x) => {
  const g = x.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, 'rgba(60,60,66,.85)'); g.addColorStop(1, 'rgba(60,60,66,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
}));

class CarStage extends Stage {
  constructor(el, dims, count, types, paints) {
    super(el, 0x87b5d9);
    this.dims = dims;
    this.scene.fog = new THREE.Fog(0x87b5d9, 90, 220);
    this.cars = [];
    for (let i = 0; i < count; i++) {
      const view = new CarView(this.scene, true); // lite GLB variants
      const type = types[i % types.length];
      view.set(type, paints[i % paints.length]).catch(() => {});
      view.root.scale.setScalar(.68);
      const tag = nameSprite('', '#fff'); tag.visible = false; this.scene.add(tag);
      const hpBg = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0x111111, transparent: true, opacity: .55, depthWrite: false }));
      hpBg.scale.set(2.2, .22, 1); this.scene.add(hpBg);
      const hpFg = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0x3cff7a, depthWrite: false }));
      hpFg.scale.set(2.1, .14, 1); this.scene.add(hpFg);
      const smoke = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex(), transparent: true, opacity: 0, depthWrite: false }));
      this.scene.add(smoke);
      this.cars.push({ view, type, tag, hpBg, hpFg, smoke, tagName: '' });
    }
    this.wantPos = new THREE.Vector3(0, 30, 34); this.wantAt = new THREE.Vector3();
    this.camPos.copy(this.wantPos);
  }
  syncCars(list, showHp) {
    const { PW, PH } = this.dims;
    list.forEach((c, i) => {
      const slot = this.cars[i]; if (!slot) return;
      const x = cx(c.x, PW), z = cz(c.y, PH);
      slot.view.root.position.set(x, (SPECS[slot.type]?.cg || .5) * .68, z);
      slot.view.root.rotation.set(0, Math.PI / 2 - c.ang, 0);
      slot.view.root.visible = true;
      const speed = Math.hypot(c.vx, c.vy) * CS;
      for (const w of slot.view.wheels || []) w.rotation.x += speed * .016 / (SPECS[slot.type]?.wr || .34) * (c.vx * Math.cos(c.ang) + c.vy * Math.sin(c.ang) < 0 ? -1 : 1);
      if (slot.tagName !== c.name) {
        slot.tagName = c.name;
        const fresh = nameSprite(c.name, c.color);
        slot.tag.material.map?.dispose(); slot.tag.material = fresh.material; slot.tag.visible = true;
      }
      slot.tag.position.set(x, 2.35, z);
      const hpOn = showHp && c.alive;
      slot.hpBg.visible = slot.hpFg.visible = hpOn;
      if (hpOn) {
        slot.hpBg.position.set(x, 1.95, z);
        const f = clamp(c.hp / 100, 0, 1);
        slot.hpFg.scale.x = 2.1 * f;
        slot.hpFg.material.color.set(c.hp > 45 ? 0x3cff7a : c.hp > 20 ? 0xffd23a : 0xff5252);
        slot.hpFg.position.set(x, 1.95, z);
      }
      const smoky = c.alive && c.hp < 45;
      slot.smoke.material.opacity = smoky ? .55 + Math.sin(this.t * 9 + i) * .15 : 0;
      if (smoky) {
        const s = 1.4 + Math.sin(this.t * 5 + i * 2) * .35;
        slot.smoke.scale.set(s, s, 1);
        slot.smoke.position.set(x + Math.cos(c.ang) * 1.4, 1.5, z + Math.sin(c.ang) * 1.4);
      }
      if (!c.alive) slot.view.root.rotation.z = .06; else slot.view.root.rotation.z = 0;
    });
  }
  stands(w, d) {
    // simple tiered stands + floodlights around the arena (plain geometry)
    const tier = std({ color: 0x2b3245, roughness: .9 });
    const crowd = std({ map: canvasTex(512, 64, (x) => {
      x.fillStyle = '#232a3d'; x.fillRect(0, 0, 512, 64);
      const cols = ['#8a7a4a', '#4a6a7a', '#7a4a5c', '#9aa3b5', '#4a7a5c', '#8a6248'];
      for (let i = 0; i < 900; i++) { x.fillStyle = cols[i % cols.length]; x.fillRect(Math.random() * 512, Math.random() * 64, 2, 2); }
    }), roughness: 1 });
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        this.scene.add(box(w + 14, 1.1, 2.2, i === 1 ? crowd : tier, 0, .55 + i * 1.1, s * (d / 2 + 4.5 + i * 2.1)));
        this.scene.add(box(2.2, 1.1, d + 8, i === 1 ? crowd : tier, s * (w / 2 + 4.5 + i * 2.1), .55 + i * 1.1, 0));
      }
      for (const t of [-1, 1]) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(.09, .12, 9, 8), std({ color: 0x39415a, roughness: .6, metalness: .5 }));
        pole.position.set(s * (w / 2 + 3), 4.5, t * (d / 2 + 3)); pole.castShadow = true; this.scene.add(pole);
        const head = box(1.7, .8, .25, std({ color: 0x222838, emissive: 0xfff3c4, emissiveIntensity: .9 }), s * (w / 2 + 3), 9.1, t * (d / 2 + 3));
        head.lookAt(0, 0, 0); this.scene.add(head);
      }
    }
    const apron = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), std({ color: 0x2e3a30, roughness: 1 }));
    apron.rotation.x = -Math.PI / 2; apron.position.y = -.02; apron.receiveShadow = true; this.scene.add(apron);
  }
  chaseCam(me, overviewY = 34) {
    const { PW, PH } = this.dims;
    if (this.mode === 1 || !me) { this.wantPos.set(0, overviewY, 30); this.wantAt.set(0, 0, 0); return; }
    if (this.mode === 2) { const a = this.t * .14; this.wantPos.set(Math.sin(a) * 36, 17, Math.cos(a) * 36); this.wantAt.set(0, 0, 0); return; }
    const x = cx(me.x, PW), z = cz(me.y, PH);
    const bx = Math.cos(me.ang), bz = Math.sin(me.ang);
    this.wantPos.set(x - bx * 11.5, 6.2, z - bz * 11.5);
    this.wantAt.set(x + bx * 7, .8, z + bz * 7);
  }
}

export class Derby3D extends CarStage {
  constructor(el, dims) {
    super(el, dims, 6, CAR_TYPES, PAINT_IDX);
    const { PW, PH } = dims, w = PW * CS, d = PH * CS;
    const asphalt = std({ map: canvasTex(1024, 576, (x, W, H) => {
      x.fillStyle = '#262b36'; x.fillRect(0, 0, W, H);
      for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(255,255,255,${Math.random() * .05})`; x.fillRect(Math.random() * W, Math.random() * H, 2, 2); }
      x.strokeStyle = '#ffd23a'; x.lineWidth = 7; x.setLineDash([34, 24]);
      x.beginPath(); x.roundRect(52, 44, W - 104, H - 88, 60); x.stroke(); x.setLineDash([]);
      x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 5;
      x.beginPath(); x.arc(W / 2, H / 2, 92, 0, 7); x.stroke();
      x.fillStyle = 'rgba(255,255,255,.2)'; x.font = '900 44px system-ui'; x.textAlign = 'center';
      x.fillText('DEMOLITION DERBY', W / 2, H / 2 + 15);
      x.fillStyle = 'rgba(0,0,0,.35)';
      for (let i = 0; i < 26; i++) { x.beginPath(); x.ellipse(Math.random() * W, Math.random() * H, 14 + Math.random() * 42, 6 + Math.random() * 12, Math.random() * 3, 0, 7); x.fill(); }
    }), roughness: .96 });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d), asphalt);
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; this.scene.add(floor);
    // striped crash walls at the physics bounds
    const stripe = std({ map: canvasTex(256, 64, (x) => {
      x.fillStyle = '#e8e8e8'; x.fillRect(0, 0, 256, 64); x.fillStyle = '#d92b2b';
      for (let i = -2; i < 8; i++) { x.save(); x.translate(i * 42, 0); x.rotate(.6); x.fillRect(0, -20, 21, 110); x.restore(); }
    }), roughness: .7 });
    stripe.map.wrapS = THREE.RepeatWrapping; stripe.map.repeat.set(10, 1);
    const bx = cx(816, PW) + 1.1, bz = cz(442, PH) + 1.1;
    for (const s of [-1, 1]) {
      this.scene.add(box(bx * 2 + 1, 1.15, .7, stripe, 0, .57, s * bz));
      this.scene.add(box(.7, 1.15, bz * 2 + 1, stripe, s * bx, .57, 0));
      // tyre stacks in the corners
      for (const t of [-1, 1]) for (let i = 0; i < 3; i++) {
        const tyre = new THREE.Mesh(new THREE.TorusGeometry(.42, .2, 8, IS_MOBILE ? 14 : 20), std({ color: i === 1 ? 0xd92b2b : 0x15161c, roughness: .9 }));
        tyre.rotation.x = Math.PI / 2;
        tyre.position.set(s * (bx - .8), .22 + i * .4, t * (bz - .8));
        tyre.castShadow = tyre.receiveShadow = true; this.scene.add(tyre);
      }
    }
    this.stands(w, d);
  }
  render(D) {
    this.syncCars(D.cars, true);
    this.chaseCam(D.cars[0]?.alive ? D.cars[0] : null);
    this.frame(this.wantPos, this.wantAt);
  }
}

export class Football3D extends CarStage {
  constructor(el, dims, goalH) {
    super(el, dims, 2, ['bmw', 'ferrari'], [0, 5]);
    const { PW, PH } = dims, w = PW * CS, d = PH * CS;
    this.goalH = goalH;
    const pitch = std({ map: canvasTex(1024, 576, (x, W, H) => {
      for (let i = 0; i < 12; i++) { x.fillStyle = i % 2 ? '#0f7a3e' : '#0c6634'; x.fillRect(i * W / 12, 0, W / 12, H); }
      x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 5;
      x.strokeRect(46, 46, W - 92, H - 92);
      x.beginPath(); x.moveTo(W / 2, 46); x.lineTo(W / 2, H - 46); x.stroke();
      x.beginPath(); x.arc(W / 2, H / 2, 78, 0, 7); x.stroke();
      x.fillStyle = '#fff'; x.beginPath(); x.arc(W / 2, H / 2, 6, 0, 7); x.fill();
      x.strokeRect(46, H / 2 - 120, 120, 240); x.strokeRect(W - 166, H / 2 - 120, 120, 240);
      x.strokeRect(46, H / 2 - 62, 52, 124); x.strokeRect(W - 98, H / 2 - 62, 52, 124);
    }), roughness: .95 });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d), pitch);
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; this.scene.add(floor);
    // goals: posts, crossbar, net box
    const post = std({ color: 0xf4f6ff, roughness: .35, metalness: .3 });
    const net = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .18, side: THREE.DoubleSide, depthWrite: false });
    const gw = goalH * CS, gh = 2.6, gx = cx(840, PW);
    for (const s of [-1, 1]) {
      const goal = new THREE.Group();
      for (const t of [-1, 1]) {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, gh, 10), post);
        p.position.set(0, gh / 2, t * gw / 2); p.castShadow = true; goal.add(p);
        const back = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 1.7, 8), post);
        back.rotation.z = Math.PI / 2; back.position.set(s * .85, gh, t * gw / 2); goal.add(back);
      }
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, gw, 10), post);
      bar.rotation.x = Math.PI / 2; bar.position.set(0, gh, 0); bar.castShadow = true; goal.add(bar);
      const netBox = new THREE.Mesh(new THREE.BoxGeometry(1.7, gh, gw), net);
      netBox.position.set(s * .85, gh / 2, 0); goal.add(netBox);
      goal.position.set(s * gx, 0, 0);
      this.scene.add(goal);
      // low boards either side of the goal mouth
      const board = std({ color: s < 0 ? 0x2456d6 : 0xd92b2b, roughness: .6 });
      const seg = (d / 2 - gw / 2);
      for (const t of [-1, 1]) this.scene.add(box(.5, .8, seg, board, s * gx, .4, t * (gw / 2 + seg / 2)));
      this.scene.add(box(w, .8, .5, std({ color: 0x1c2436, roughness: .7 }), 0, .4, s * (d / 2 - .4)));
    }
    // giant football
    const ballTex = canvasTex(512, 256, (x) => {
      x.fillStyle = '#f8f8f8'; x.fillRect(0, 0, 512, 256); x.fillStyle = '#151515';
      const pent = (cx2, cy2, r) => {
        x.beginPath();
        for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * Math.PI * 2 / 5; x[i ? 'lineTo' : 'moveTo'](cx2 + Math.cos(a) * r, cy2 + Math.sin(a) * r); }
        x.closePath(); x.fill();
      };
      for (let i = 0; i < 6; i++) { pent(42 + i * 86, 64, 27); pent(85 + i * 86, 150, 27); pent(42 + i * 86, 232, 24); }
    });
    this.ball = new THREE.Mesh(new THREE.SphereGeometry(14 * CS, IS_MOBILE ? 24 : 32, IS_MOBILE ? 16 : 22), std({ map: ballTex, roughness: .5 }));
    this.ball.castShadow = this.ball.receiveShadow = true;
    this.scene.add(this.ball);
    this.ballPrev = null;
    this.stands(w, d);
  }
  render(F) {
    const { PW, PH } = this.dims;
    this.syncCars(F.cars, false);
    const b = F.ball, x = cx(b.x, PW), z = cz(b.y, PH), r = 14 * CS;
    if (this.ballPrev) {
      const dx = x - this.ballPrev[0], dz = z - this.ballPrev[1], d = Math.hypot(dx, dz);
      if (d > 1e-5) {
        _q.setFromAxisAngle(_axis.set(dz / d, 0, -dx / d), d / r);
        this.ball.quaternion.premultiply(_q);
      }
    }
    this.ballPrev = [x, z];
    this.ball.position.set(x, r, z);
    if (this.mode === 0) { // broadcast cam following the ball
      this.wantPos.set(x * .45, 14.5, 24);
      this.wantAt.set(x * .75, 0, z * .4);
    } else this.chaseCam(F.cars[0]);
    this.frame(this.wantPos, this.wantAt);
  }
}
