// Races with friends: the start line, a countdown everybody sees at the same moment, checkpoints, places and prizes.
import * as THREE from 'three';
import * as C from './city.js';
import { route } from './roads.js'; // jobs.js shows the ring, the arrow and the way
const g = C.newGround();
// start: x, z, heading. cps: checkpoints in order, the last one is the finish. medal: seconds for gold, silver and bronze
export const TRACKS = [
  { name: 'City Loop', note: '2 laps downtown', laps: 2, start: [-40, -80, Math.PI / 2], cps: [[160, -80], [160, -240], [0, -240], [0, -400], [-160, -400], [-160, -80], [-40, -80]], medal: [100, 125, 160] },
  { name: 'Beach Ring', note: 'Long and very fast', laps: 1, start: [-240, 0, Math.PI / 2], cps: [[40, 0], [320, 0], [320, -240], [320, -480], [0, -480], [-320, -480], [-320, -240], [-320, 0], [-240, 0]], medal: [80, 100, 130] },
  { name: 'Island Run', note: 'Over both bridges', laps: 1, start: [200, -80, Math.PI / 2], cps: [[500, -80], [780, -128], [1050, -128], [1256, -235], [1225, -460], [960, -540], [712, -440], [500, -400], [320, -400], [160, -400], [160, -80], [200, -80]], medal: [120, 150, 190] },
];
const PRIZE = [10000, 6000, 4000], MEDAL = [['Gold medal', 6000], ['Silver medal', 3500], ['Bronze medal', 2000]], WAIT = 20;
export const clock = (s) => Math.floor(s / 60) + ':' + (s % 60).toFixed(1).padStart(4, '0'), nth = (n) => n + (['th', 'st', 'nd', 'rd'][n] || 'th');

export class Race {
  constructor(scene, on) { // on: {G, net, jobs, say, sound, dust, seat(), drop(x, z, yaw, y), keep, saved, count(text)}
    Object.assign(this, on); this.on = null; this.open = null; this.rivals = new Map(); this.tell = 0; this.best = { ...on.saved.best }; for (const t of TRACKS) scene.add(this.arch(t));
  }
  arch(t) { // a chequered line and a banner over the road
    const c = document.createElement('canvas'), q = c.getContext('2d'), k = new THREE.Group(), [x, z, yaw] = t.start; c.width = 1024; c.height = 256; q.fillStyle = '#0b1220'; q.fillRect(0, 0, 1024, 128); for (let a = 0; a < 32; a++) for (let b = 0; b < 4; b++) { q.fillStyle = (a + b) % 2 ? '#f4f5f7' : '#101216'; q.fillRect(a * 32, 128 + b * 32, 32, 32); } for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) if ((a + b) % 2) { q.fillStyle = '#f4f5f7'; q.fillRect(a * 32, b * 32, 32, 32); q.fillRect(896 + a * 32, b * 32, 32, 32); }
    q.fillStyle = '#ffd23a'; q.font = 'italic 900 84px "Arial Black","Segoe UI Black",Roboto,Arial,sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(t.name.toUpperCase(), 512, 70, 720); const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
    const part = (geo, v0, v1) => { const uv = geo.attributes.uv; for (let n = 0; n < uv.count; n++) uv.setY(n, v0 + uv.getY(n) * (v1 - v0)); return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); }, line = part(new THREE.PlaneGeometry(14, 2.2).rotateX(-Math.PI / 2), 0, .5); line.position.y = .035; k.add(line); for (const s of [0, Math.PI]) { const b = part(new THREE.PlaneGeometry(15.4, 1.9), .5, 1); b.position.set(0, 7.1, s ? -.12 : .12); b.rotation.y = s; k.add(b); }
    const steel = new THREE.MeshLambertMaterial({ color: 0x3a4152 }), sn = Math.sin(yaw), cs = Math.cos(yaw); for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.13, .16, 8.1, 10), steel); p.position.set(s * 7.75, 4.05, 0); k.add(p); const px = x + cs * s * 7.75, pz = z - sn * s * 7.75; C.addBox(px - .16, px + .16, 0, 8, pz - .16, pz + .16, 'lamp'); } const bar = new THREE.Mesh(new THREE.BoxGeometry(15.5, 2, .2), steel); bar.position.y = 7.1; k.add(bar); k.position.set(x, 0, z); k.rotation.y = yaw; return k;
  }
  now() { return (this.net.now() % 1e8) / 1000; } // the clock everybody shares
  until(at) { const d = at - this.now(); return d < -5e4 ? d + 1e5 : d > 5e4 ? d - 1e5 : d; }
  get track() { return TRACKS[this.on?.n]; }
  get hold() { return !!this.on && this.until(this.on.at) > 0; } // on the grid: the car waits for GO
  join(n) { // puts you on the start line. If a friend just announced this race, you are in the same one
    const { G, net, jobs } = this, t = TRACKS[n], alone = !G.friends.size; let o = this.open; if (!t || !this.seat()) return; if (!o || o.n !== n || this.until(o.at) < 1.5) { o = { n, at: (this.now() + (alone ? 5 : WAIT)) % 1e5, by: 0 }; net.event('race', 1, n, o.at); }
    jobs.stop(); this.rivals.clear(); this.on = { n, at: o.at, by: o.by, k: 0, last: 9, from: [...t.start] }; this.open = null; jobs.job = { kind: 'race' + n, up: true, text: t.name }; const slot = alone ? 0 : net.id % 8, back = 6 + (slot >> 1) * 7.5, side = slot % 2 ? -2.7 : 2.7, [x, z, yaw] = t.start; this.drop(x - Math.sin(yaw) * back + Math.cos(yaw) * side, z - Math.cos(yaw) * back - Math.sin(yaw) * side, yaw); net.event('race', 2, n, 0); this.tell = 2; this.next();
  }
  over() { // through the checkpoint? At the start line the nose of the car has to cross it
    const { track: t, on: o, jobs, G } = this, p = t.cps[o.k % t.cps.length], [x, z, yaw] = t.start; if (p[0] !== x || p[1] !== z) return jobs.at(false); const dx = G.v.x - x, dz = G.v.z - z, a = dx * Math.sin(yaw) + dz * Math.cos(yaw); return a > -G.v.s.hz && a < 25 && Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw)) < 12;
  }
  next() { const { on: o, track: t } = this, [x, z] = t.cps[o.k % t.cps.length]; this.jobs.to(x, z, 10.5); }
  leave() { this.on = null; this.count(''); }
  reset() { // R: back to the last checkpoint
    const o = this.on; if (!o || this.hold || !this.jobs.goal) return false; const [x, z] = o.from, p = route(x, z, this.jobs.goal.far), b = p.find(([a, c]) => Math.hypot(a - x, c - z) > 12) || p[p.length - 1], yaw = Math.atan2(b[0] - x, b[1] - z); this.drop(x + Math.cos(yaw) * -2.7, z + Math.sin(yaw) * 2.7, yaw, C.ground(x, z, 30, g).y); return true;
  }
  get place() { // 1 = first. Who has passed more checkpoints, and then who is closer to the next one
    const { on: o, track: t, G, jobs } = this, score = (k, x, z) => { const [a, b] = t.cps[k % t.cps.length]; return k * 1e4 - Math.hypot(a - x, b - z); }, me = score(o.k, jobs.me.x, jobs.me.z); let n = 1; for (const [id, r] of this.rivals) { const f = G.friends.get(id); if (r.t || (f?.at && score(r.k, f.at[0], f.at[2]) > me)) n++; } return n;
  }
  run(dt) { // every frame while you are in a race
    const { on: o, jobs, net, sound } = this, t = this.track, j = jobs.job, left = this.until(o.at); if ((this.tell -= dt) < 0) { this.tell = 2; net.event('race', 2, o.n, o.k); if (left > 2 && !o.by) net.event('race', 1, o.n, o.at); } for (const id of this.rivals.keys()) if (!this.G.friends.has(id)) this.rivals.delete(id);
    const many = this.rivals.size + 1; if (left > 0) { const s = Math.ceil(left); j.time = null; j.info = many > 1 ? many + ' racers' : ''; j.text = left > 3 ? `${t.name} starts in ${s}${this.G.friends.size && many === 1 ? '. Waiting for friends' : ''}` : 'Get ready'; if (s !== o.last) { o.last = s; if (s <= 3) { this.count(String(s)); sound.tone(.22, .18, 'square', 520, 520); } } return; }
    if (o.last) { o.last = 0; this.count('GO!'); sound.tone(.26, .5, 'square', 1040, 1040); setTimeout(() => this.count(''), 900); } j.time = -left; const lap = Math.floor(o.k / t.cps.length) + 1; j.text = t.laps > 1 ? `Lap ${Math.min(lap, t.laps)} of ${t.laps}` : `Checkpoint ${o.k + 1} of ${t.cps.length}`; j.info = many > 1 ? `${nth(this.place)} of ${many}` : this.best[o.n] ? 'Best ' + clock(this.best[o.n]) : ''; const d = this.G.driving && !this.G.v.s.fly; j.hint = d ? null : 'Get back into a car'; if (!d || !this.over()) return;
    o.from = t.cps[o.k % t.cps.length]; o.k++; net.event('race', 2, o.n, o.k); if (o.k >= t.laps * t.cps.length) return this.finish(-left); sound.tone(.16, .12, 'triangle', 880, 1320); this.next();
  }
  finish(time) {
    const { on: o, track: t, net, jobs, say, sound, G } = this, many = this.rivals.size + 1, place = 1 + [...this.rivals.values()].filter((r) => r.t && r.t < time).length, record = !this.best[o.n] || time < this.best[o.n]; net.event('race', 3, o.n, time); if (record) { this.best[o.n] = Math.round(time * 10) / 10; this.keep({ best: this.best }); }
    const m = MEDAL[t.medal.findIndex((s) => time <= s)], [what, money] = many > 1 ? [place === 1 ? 'You won the race!' : `You finished ${nth(place)} of ${many}`, PRIZE[place - 1] || 2000] : m || ['Finished', 800]; this.on = null; jobs.stop(); jobs.earn(money); jobs.feat(0); say(`${what} ${clock(time)}${record ? ', your best time' : ''}`, 7000); sound.win(); jobs.tip = 14; const v = G.v; this.dust.burst('party', v.x, v.y, v.z, 60); this.count(many > 1 ? nth(place) : what === 'Finished' ? clock(time) : what.split(' ')[0].toUpperCase()); setTimeout(() => this.count(''), 3200);
  }
  heard(id, name, a) { // what friends tell: 1 a new race, 2 how far they are, 3 finished
    const [what, n, x] = a, o = this.on; if (!TRACKS[n]) return; if (what === 1) { const s = this.until(x); if (s > 1.5 && s < 30 && !(o && o.n === n && Math.abs(o.at - x) < .5)) { if (this.open?.by !== id && !o) { this.say(`${name} is starting a race: ${TRACKS[n].name}`, 5000); this.sound.beep(7); } this.open = { n, at: x, by: id, name }; } }
    else if (!o || o.n !== n) return; else if (what === 2) { const r = this.rivals.get(id) || { t: 0 }; r.k = x; if (x < 1) r.t = 0; this.rivals.set(id, r); } else if (what === 3 && x > 0) { this.rivals.set(id, { k: 1e3, t: x }); this.say(`${name} finished in ${clock(x)}`, 3000); }
  }
  get invite() { const o = this.open, s = o && this.until(o.at); if (!o || this.on || s < 1.5) return ''; return `Join ${o.name}'s race (${Math.floor(s)})`; } // for the button on the screen
  tick() { if (this.on && this.jobs.job?.kind !== 'race' + this.on.n) this.leave(); if (this.open && this.until(this.open.at) < 0) this.open = null; const { G, jobs } = this; if (!jobs.job && G.driving && !G.menu && G.v.speed < 1.5) for (const t of TRACKS) if (Math.hypot(G.v.x - t.start[0], G.v.z - t.start[1]) < 7) jobs.hint(`${t.name}: open the phone, then Missions`); }
}
