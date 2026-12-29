// Spy photos on your screen: the target, the light in front of them that shows what they see, and what the photo was worth. The rules: spy.mjs on the server, the route: target.js
import * as THREE from 'three';
import * as C from './city.js';
import { PersonView } from './models.js';
import { whereIs, SPY } from './target.js';
const { hypot, atan2, asin, sin, round, min } = Math, KIND = 'spy';

export class SpyJob {
  constructor(scene, on) { Object.assign(this, on); this.scene = scene; this.q = null; this.o = {}; this.v = new THREE.Vector3(); } // on: {G, cam, cams, net(), say, sound, jobs, plainShadow}
  get item() { return { kind: KIND, name: 'Spy photos', note: 'Follow somebody and take a photo with your phone, without being seen', pay: `Up to $${(100 * SPY.pay).toLocaleString('en-US')}`, xp: SPY.xp, on: !!this.q }; }
  toggle() { if (this.q) this.stop(); else this.net().ask('spy', 1); }
  stop() { this.net().ask('spy', 0); this.q = null; if (this.jobs.job?.kind === KIND) this.jobs.stop(); }
  heard(m) {
    if (m.t === 'w') { this.q = null; return; } if (m[0] === 'n' && m[1] === 'spy') return this.say(m[2] === 'rest' ? 'No new target yet. Try again in a minute' : 'Finish what you are doing first', 2600); if (m.t !== 'spy') return;
    if (m.miss) return this.say('Your target is not on that photo', 2400);
    const s = m.r && `${m.sum} of 100 points. Distance ${m.r.far}, sharp ${m.r.focus}, framing ${m.r.frame}, hidden ${m.r.hidden}`, low = m.r && [['far', 'Go farther away and zoom in'], ['focus', 'Stand still and zoom in more'], ['frame', 'Put the person in the middle'], ['hidden', 'Do not let them see you']].sort((a, b) => m.r[a[0]] - m.r[b[0]])[0][1];
    if (m.gone) { const was = this.q; this.q = null; if (this.jobs.job?.kind === KIND) this.jobs.stop(); if (m.cash) { this.sound.win(); this.say(`Great photo! ${s}`, 6000); } else if (m.over) this.say(`${s}. The client is not happy. Job over`, 5000); else if (m.seen && was) { this.sound.thud(.8); this.say('They saw you and ran away! Job over', 3600); } return; }
    if (m.r) return this.say(`${s}. ${low}. ${m.left} more ${m.left > 1 ? 'tries' : 'try'}`, 6000);
    const fresh = !this.q; this.q = m; if (fresh) { this.jobs.stop(); this.sound.radio2?.(); this.say(`New target: ${SPY.names[m.who]}. Do not walk into the light in front of them, and do not run near them`, 5600); } }
  snap(done) { if (this.mark) this.mark.visible = this.light.visible = !!done && !!this.q; /* they are not on the picture */ if (!done || !this.q || this.cams.front) return; const d = this.cam.getWorldDirection(this.v); this.net().ask('snap', atan2(d.x, d.z), round((asin(-d.y) + 1.5) * 1000) * 10 + min(SPY.lens, this.cams.lens)); } // a photo was taken: where the phone looked
  build() {
    this.person = new PersonView(this.scene); const g = new THREE.CircleGeometry(SPY.see, 24, Math.PI / 2 - SPY.cone, SPY.cone * 2).rotateX(Math.PI / 2); this.light = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffe14a, transparent: true, opacity: .2, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); this.light.renderOrder = 5;
    this.mark = new THREE.Mesh(new THREE.ConeGeometry(.2, .36, 4).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: 0xffd23a, toneMapped: false })); this.scene.add(this.light, this.mark); }
  update(dt, t) {
    const { q, G, jobs } = this, all = [this.person?.root, this.light, this.mark]; if (!q || G.menu) { for (const m of all) if (m) m.visible = false; return; } if (!this.person) this.build(); const { person: p, light, mark, o } = this, me = G.seated ? G.car : G.w, b = C.blocks[q.b];
    whereIs(q.b, q.from, this.net().now(), o); const d = hypot(o.x - me.x, o.z - me.z), near = d < 190, look = SPY.looks[q.who]; if (p.look !== look) p.dress(look); p.root.visible = near && p.kind !== -1; if (p.root.visible) { p.update(o.x, o.y, o.z, o.yaw, o.go ? 1 : 0, o.go, dt); this.shadow(o.x, o.y, o.z); }
    light.visible = d < 70; mark.visible = near; light.position.set(o.x, o.y + .06, o.z); light.rotation.y = o.yaw; light.material.color.setHex(q.alert > .6 ? 0xff3a2a : q.alert > .2 ? 0xff9a2a : 0xffe14a); mark.position.set(o.x, o.y + 2.3 + sin(t * 4) * .08, o.z);
    if (jobs.job && jobs.job.kind !== KIND) return void this.stop(); /* you started something else */ jobs.job ||= { kind: KIND }; const j = jobs.job; if ((this.tick = (this.tick || 0) - dt) < 0) { this.tick = 1; if (d > 60) jobs.to(b.cx, b.z1 + 4, 8); else { jobs.goal = null; jobs.path = []; } }
    j.text = d > 60 ? `Find ${SPY.names[q.who]}` : `Photograph ${SPY.names[q.who]} with your phone. Stay out of the light`; j.info = q.alert > .02 ? `Suspicious: ${round(q.alert * 100)}%` : d <= 60 ? round(d) + ' m' : ''; }
}
