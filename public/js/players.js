// Your friends: turns the numbers from the server into cars and people that move smoothly.
import { place, tilt } from './park.js';
import { CarView, PersonView } from './models.js';
import { SPECS, Vehicle } from './physics.js';
import { burn } from './crash.js';
import { nameTag } from './fx.js';
import { sight } from './city.js';
import { TYPES, TUNE } from './config.js';
import { outOf, POCKET, METRO } from './metro.js';
export { TYPES };
const r2 = (v) => Math.round(v * 100) / 100, r3 = (v) => Math.round(v * 1000) / 1000;

// what we tell everyone about ourselves, 20 times a second
export function pack(v, w, driving, color, anim, flags, power, extra) { // extra: [gun (+32 while aiming), looking up or down, health, where the tank's gun points, car health, number of the car (0: no car), then the police]
  return [driving ? 1 : 0, TYPES.indexOf(v.type), color, r2(v.x), r2(v.y), r2(v.z), ...v.q.map(r3), r2(v.vx), r2(v.vy), r2(v.vz), r2(v.steer), flags, r2(power), r2(w.x), r2(w.y), r2(w.z), r2(w.yaw), anim, r2(Math.hypot(w.vx, w.vz)), ...extra.map(r2)];
}
const hermite = (p0, v0, p1, v1, u, d) => { const a = u * u, b = a * u; return (2 * b - 3 * a + 1) * p0 + (b - 2 * a + u) * d * v0 + (3 * a - 2 * b) * p1 + (b - a) * d * v1; };

export class Friend {
  constructor(p, scene) { this.p = p; this.id = p.id; this.scene = scene; this.car = new CarView(scene, true); this.car.text = p.meta.n; this.person = new PersonView(scene); this.q = [0, 0, 0, 1]; this.wheels = [0, 1, 2, 3].map(() => ({ comp: .13, spin: 0 })); this.body = new Vehicle(); this.chp = 250; this.x = this.y = this.z = 0; this.fx = 0; this.on = false; this.head = [0, 0]; this.riding = null; this.look = Math.random() * .3; this.fade = 0; this.name(); }
  get driving() { return !!this.s?.[1]; }
  name() { this.tag && this.scene.remove(this.tag); this.tag = nameTag(this.p.meta.n); this.scene.add(this.tag); this.tag.visible = false; }
  meta() { this.name(); this.car.sign(this.p.meta.n); this.person.set(this.p.meta.l || this.p.meta.c); }
  talk(text) { this.hush(); const l = [...text]; this.bubble = nameTag(l.length > 26 ? l.slice(0, 25).join('') + '…' : text, '#fff'); this.scene.add(this.bubble); this.bubble.visible = false; this.quiet = performance.now() + 7000; } // what they wrote, over their head
  guess(b, a, d) { // news is late: it keeps turning the way it did. b: the news before a
    const T = (a[0] - b[0]) / 1000; if (!(T > .01 && T < .4)) return; const [x, y, z, w] = b.slice(7, 11), [X, Y, Z, W] = a.slice(7, 11), n = X * x + Y * y + Z * z + W * w < 0 ? -1 : 1, k = d / T * n, r = [(-W * x + X * w - Y * z + Z * y) * k, (-W * y + X * z + Y * w - Z * x) * k, (-W * z - X * y + Y * x + Z * w) * k, 1], [p, q, s] = r, o = [X + p * W + q * Z - s * Y, Y + q * W + s * X - p * Z, Z + s * W + p * Y - q * X, W - p * X - q * Y - s * Z], l = Math.hypot(...o) || 1; for (let i = 0; i < 4; i++) this.q[i] = o[i] / l;
    const e = d * d / 2 / T; if (Math.hypot(a[11] - b[11], a[12] - b[12], a[13] - b[13]) / T < 60) { this.x += (a[11] - b[11]) * e; this.y += (a[12] - b[12]) * e; this.z += (a[13] - b[13]) * e; }
  }
  hush() { if (!this.bubble) return; this.scene.remove(this.bubble); this.bubble.material.map.dispose(); this.bubble.material.dispose(); this.bubble = null; }
  remove() { this.hush(); this.person.free(); this.scene.remove(this.car.root, this.person.root, this.tag); }
  update(net, dt, cam, seat) { // seat: where the server says this friend sits
    const got = net.sample(this.p); if (!got) return; const [a, c, u, d] = got, s = this.s = u > .5 ? c : a, type = TYPES[s[2]] || 'bmw'; this.type = type; this.spec = SPECS[type]; this.color = s[3]; this.away = s.length > 28 && !s[28]; this.riding = !s[1] && seat ? seat : null; this.flags = s[15]; this.power = s[16];
    this.car.set(type, s[3]); this.car.tune(this.flags >> 6 & 7, this.flags >> 9 & 15, 0, this.flags >> 14 & 65535); this.person.set(this.p.meta.l || this.p.meta.c); const jump = Math.hypot(c[4] - a[4], c[6] - a[6]) > 30 + d * Math.max(120, 1.6 * Math.hypot(a[11], a[13])) /* a jet covers 200 m in a second */, still = a === c;
    for (const [k, n] of [[4, 'x'], [5, 'y'], [6, 'z']]) this[n] = still ? a[k] + a[k + 7] * d : jump ? s[k] : hermite(a[k], a[k + 7], c[k], c[k + 7], u, d); this.vx = a[11] + (c[11] - a[11]) * u; this.vy = a[12] + (c[12] - a[12]) * u; this.vz = a[13] + (c[13] - a[13]) * u;
    let dot = 0; for (let k = 0; k < 4; k++) dot += a[7 + k] * c[7 + k]; const g = dot < 0 ? -1 : 1; let l = 0; for (let k = 0; k < 4; k++) { this.q[k] = a[7 + k] * (1 - u) + c[7 + k] * g * u; l += this.q[k] ** 2; } l = Math.sqrt(l) || 1; for (let k = 0; k < 4; k++) this.q[k] /= l; if (still && got[4] && this.spec.fly) this.guess(got[4], a, d);
    const [x, y, z, w] = this.q, fx = 2 * (x * z + y * w), fz = 1 - 2 * (x * x + y * y); this.yaw = Math.atan2(fx, fz); this.fwd = this.vx * fx + this.vz * fz; for (const o of this.wheels) o.spin += this.fwd / this.spec.wr * dt; this.steer = a[14] + (c[14] - a[14]) * u;
    this.car.update({ x: this.x, y: this.y, z: this.z, q: this.q, steer: this.steer, wheels: this.wheels, brake: this.flags & 1, boost: this.flags & 2, siren: this.flags & 4, turret: s[26] || 0, lever: this.power, up: this.flags & 8192, night: this.flags & 8 }, dt); this.car.root.visible = !this.away;
    const b = this.body, hp = s[27] ?? 250; if (b.type !== type) { b.setType(type); b.fix(); } if (hp > this.chp + 62 && (this.car.skin || this.car.burnt)) { this.car.set(type, s[3], true); b.fix(); for (const q of this.wheels) q.gone = false; } /* repaired */ this.chp = hp; if (hp <= 0 && this.car.wheels && !this.car.burnt) burn(this.car); b.x = this.x; b.y = this.y; b.z = this.z; b.vx = this.vx; b.vy = this.vy; b.vz = this.vz; b.wx = b.wy = b.wz = 0; b.hits.length = 0; for (let k = 0; k < 4; k++) b.q[k] = this.q[k]; b.axes();
    /* on foot */
    const foot = !s[1], far = still || Math.hypot(c[17] - a[17], c[19] - a[19]) > 25, mix = (k) => (far ? s[k] : a[k] + (c[k] - a[k]) * u); this.wx = mix(17); this.wy = mix(18); this.wz = mix(19); let turn = c[20] - a[20]; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); this.wyaw = a[20] + turn * u;
    const tr = foot && this.wy > 850 ? outOf(this.wx, this.wy, this.wz, this.wyaw, net.now() / 1000) : null; this.onTrain = tr && { n: tr.n, k: tr.k, lx: this.wx - POCKET.x + tr.n * POCKET.gap, ly: this.wy - POCKET.y, lz: this.wz - POCKET.z + (tr.k + .5) * METRO.long }; if (tr) { this.wx = tr.x; this.wy = tr.y; this.wz = tr.z; this.wyaw = tr.yaw; } /* they told us where they are inside the train */ const ride = foot ? place(this.id, net.now() / 1000, this.fair ||= {}) : null; if (ride) { [this.wx, this.wy, this.wz] = ride.at; this.wyaw = ride.yaw; } /* on a ride: exactly in their seat */
    if (!this.riding) this.person.root.visible = this.person.kind !== -1 && (foot || (!!this.car.cabin && this.dist < 70 && (this.person.turn(this.head, dt), this.person.sit(this, this.car, dt)))); /* passengers: see rides.js */ const gun = s[23] || 0; this.person.arm(gun % 32); this.person.aiming = gun >= 32; /* crouching and lying down: a smaller target */ this.tall = !foot ? 1.8 : s[21] > 21 ? 1.8 : s[21] > 18 || s[21] === 6 ? .5 : s[21] > 16 ? 1.25 : 1.8; this.person.pitch = s[24] || 0; this.hp = s[25] ?? 250; if (foot && !this.riding) this.person.update(this.wx, this.wy, this.wz, this.wyaw, ride ? 15 : s[21], ride ? 0 : s[22], dt); if (ride) tilt(this.person.root, ride);
    const tx = foot ? this.wx : this.x, ty = foot ? this.wy + (this.riding ? 1.9 : 2.1) : this.y + this.spec.top - this.spec.cg + .75, tz = foot ? this.wz : this.z, dist = Math.hypot(cam.position.x - tx, cam.position.y - ty, cam.position.z - tz), k = Math.max(.5, Math.min(1.5, dist * .024)); if ((this.look -= dt) < 0) { this.look = .3; const c = cam.position; this.seen = dist < TUNE.tagFar && sight(c.x, c.y, c.z, tx, ty - .3, tz) > .97; } /* small, fainter with distance, never through walls */ this.fade += ((this.seen ? Math.min(1, 1.25 - dist / TUNE.tagFar) : 0) - this.fade) * Math.min(1, dt * 7); this.tag.visible = dist > 1.5 && this.fade > .04 && !this.mate; this.tag.material.opacity = this.fade; this.tag.position.set(tx, ty + k * .12, tz); this.tag.scale.set(2.6 * k, .65 * k, 1); if (this.bubble) { this.bubble.visible = dist > 1.5 && dist < 120; this.bubble.position.set(tx, ty + k * .68, tz); this.bubble.scale.copy(this.tag.scale); if (performance.now() > this.quiet) this.hush(); } this.at = [tx, foot ? this.wy : this.y, tz]; this.dist = dist;
  }
}
