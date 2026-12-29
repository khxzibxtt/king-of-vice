// Levels and jobs on your screen: the server (rank.mjs, work.mjs) decides, this shows it. What the jobs are: WORKS, the levels: LEVEL, both in config.js
import * as THREE from 'three';
import * as C from './city.js';
import { WORKS, WORKCARS, SHIFT, LEVEL, METRO, priceAt, HOMES, levelOf, prizesOf, perks } from './config.js';
import { PRICE, usd } from './jobs.js';
import { PAINTS } from './models.js';
import { starts, closest } from './places.js';
import { SPECS } from './physics.js';
import { train, STOPS } from './metro.js';
import { Yard } from './yard.js';
const $ = (id) => document.getElementById(id), P0 = PAINTS.length - 4, NO = { team: 'Leave the mission with your friends first', full: 'That job is full', over: 'That job is over', no: 'That does not work right now' };
for (const h of HOMES) h.full = h.price;

export class Work {
  constructor(scene, on) { // on: {G, jobs, net(), say, sound, dust, saved, keep, mark(), owns(k), plain, metro(), lend(type)}
    Object.assign(this, on); this.open = new Map(); this.t = null; this.known = false; this.rank = { x: 0, on: 0, due: [] }; this.left = this.pause = 0; this.jobs.work = this;
    const geo = this.jobs.ring.geometry, mat = this.jobs.ring.material.clone(); mat.color.set(0x35e0ff); this.marks = WORKS.flatMap((w, j) => starts(w).map(([x, z]) => { const ring = new THREE.Mesh(geo, mat), y = C.ground(x, z, C.terrain(x, z) + 3, C.newGround()).y; ring.renderOrder = 6; ring.position.set(x, y + .03, z); ring.scale.set(3, 1.5, 3); ring.visible = false; scene.add(ring); return { w, j, x, z, y, ring }; })); this.apply();
    this.yard = new Yard(scene, { G: this.G, plain: this.plain, dust: this.dust, sound: this.sound, jobs: () => this.jobs, pose: (id, feet) => { const { G } = this; if (id === this.id) return feet ? G.w : G.v; const f = G.friends.get(id); return f?.s ? (feet ? { x: f.s[17], y: f.s[18], z: f.s[19], yaw: f.s[20] } : { x: f.x, y: C.ground(f.x, f.z, f.s[5] + 1, C.newGround()).y, z: f.z, yaw: f.yaw ?? 0 }) : null; } });
  }
  get level() { return this.rank.on ? levelOf(Infinity) : levelOf(this.rank.x); }
  get id() { return this.net().id; }

  /* ---------- levels ---------- */
  apply() { // what your level opens
    const p = perks(this.level.l), j = this.jobs; j.perk = this.rank.on ? p.own : null; for (const h of HOMES) h.price = PRICE[h.id] = Math.round(h.full * (1 - p.off / 100)); for (let n = 0; n < 4; n++) { const b = document.querySelector(`#menu [data-paint="${P0 + n}"]`); if (b) b.hidden = !(j.own.has('paint' + n) || (this.rank.on && p.paint.has(n)) || this.G.boss); }
  }
  prize(l) { return prizesOf(l).map(([kind, what, name]) => (kind === 'cash' ? usd(what) : name)).join(' + '); }
  ranked(m) {
    const was = this.level.l, on = this.rank.on, first = !this.known, { jobs: j } = this; this.known = true; const done = (r) => (r.tk || []).flat().filter((t) => t[2] >= t[1]).length, more = !first && done(m) > done(this.rank); this.rank = m; if (more) this.say('Task done! Collect the prize: phone, then Tasks', 4200); this.chores?.(); let paid = this.saved.paid || 0;
    for (const [id, kind, what, why] of m.due) { if (id <= paid) continue; paid = id; if (kind === 'cash') j.earn(what, '', why); else if (kind === 'car') j.won(what); else { const k = kind === 'paint' ? 'paint' + what : what; if (j.own.has(k)) j.earn((PRICE[k] || 20000) / 2, '', why + ' (you had it)'); else { j.own.add(k); this.keep({ own: [...j.own] }); } } this.keep({ paid }); } // the money and its number are kept together
    this.apply(); this.mark(); const l = this.level.l; if (!first && m.on !== on) { this.say(m.on ? 'Max level! Everything from all the levels is yours to use. Same code again: back to your own level' : `Back to your own level: ${l}`, 5000); this.sound.win(); } else if (!first && l > was) { this.show(`Level ${l}!`, 'Prize: ' + this.prize(l), 5); this.sound.win(); } else if (m.plus) this.show(`+${Math.round(m.plus)} XP`, m.why, 2.6);
  }
  show(head, text, secs) { const { x, need } = this.level; $('xphead').textContent = head; $('xptext').textContent = text; $('xpbar').style.width = (need ? x / need * 100 : 100) + '%'; $('xp').hidden = false; this.left = secs; } // small, and you can go on playing
  fill() { // the top of the Jobs app
    const { l, x, need } = this.level; $('lvl').textContent = 'Level ' + l; $('lvlxp').textContent = this.rank.on ? 'Max level code is on' : need ? `${x.toLocaleString('en-US')} of ${need.toLocaleString('en-US')} XP` : 'Highest level'; $('lvlbar').style.width = (need ? x / need * 100 : 100) + '%'; $('lvlnext').textContent = need ? `Level ${l + 1}: ${this.prize(l + 1)}` : this.rank.on ? `Your own level is ${levelOf(this.rank.x).l}. Your XP still counts` : 'You have every prize';
  }

  tasks(box) { // the Tasks app
    const make = (t, x, c = '') => Object.assign(document.createElement(t), { textContent: x, className: c }); this.chores = () => box.isConnected && !box.closest('[hidden]') && this.tasks(box); box.replaceChildren(...(this.rank.tk || []).flatMap((l, w) => [make('h3', w ? 'This week: $25,000 and 800 XP each' : 'Today: $4,000 and 150 XP each'), ...l.map(([text, n, p, got], i) => { const d = make('div', '', 'home' + (got ? ' mine' : '')), bar = make('div', '', 'xpbar'), f = make('i', ''); f.style.width = p / n * 100 + '%'; bar.append(f); d.append(make('b', text), make('span', got ? 'Collected' : `${p} of ${n}`, 'cost'), bar); if (p >= n && !got) { const a = make('div', '', 'acts'), b = make('button', 'Collect'); b.type = 'button'; b.onclick = () => { b.disabled = true; this.net().ask('claim', w * 3 + i); this.sound.click(); }; a.append(b); d.append(a); } return d; })])); if (!this.rank.tk) box.append(make('p', 'Connecting...'));
  }

  /* ---------- the list in the phone ---------- */
  list() {
    const { jobs: j } = this, { me } = j, far = (x, z) => Math.hypot(x - me.x, z - me.z), shop = j.shops.reduce((a, b) => (far(a.x, a.z) < far(b.x, b.z) ? a : b)); return [
      ...[...this.open.values()].filter((m) => m.who.length < WORKS[m.j].most).map((m) => ({ help: m.n, name: `Help ${this.G.friends.get(m.who[0])?.p.meta.n || 'a friend'}`, note: WORKS[m.j].name + '. Everybody gets the full pay, and more', pay: WORKS[m.j].pay, x: m.spots[0]?.[1], z: m.spots[0]?.[2] })),
      ...WORKS.map((w) => { const q = closest(w, me.x, me.z); return { kind: w.id, name: w.name, note: w.note + (w.steps.some((s) => s.price) ? `. Price now: ${Math.round(priceAt(this.net().now()) * 100)}%` : ''), pay: w.pay, xp: w.xp + w.steps.reduce((n, s) => n + (s.xp || 0) * s.n, 0), x: q.x, z: q.z }; }),
      { kind: 'hail', name: 'Call a taxi', note: 'A friend with the taxi job drives you', pay: 'Free', xp: 0, on: this.hail },
      { kind: 'shop', name: 'Rob a shop', note: 'Bring a gun', pay: 'About $4,000', xp: LEVEL.feats[2][1], x: shop.x, z: shop.z }, { kind: 'bank', name: 'Rob the bank', note: 'Best with friends', pay: '$12,000 a table', xp: LEVEL.feats[3][1], x: C.BANK.x, z: C.BANK.z - 6 }].map((o) => ({ ...o, on: !!o.kind && j.job?.kind === o.kind, far: o.x === undefined ? 0 : far(o.x, o.z) }));
  }
  start(kind) { if (kind === 'hail') { this.hail = !this.hail; this.net().ask('hail', this.hail ? 1 : 0); this.say(this.hail ? 'Taxi called. Wait here, and get in when it stops' : 'Taxi cancelled', 3000); return true; } const j = WORKS.findIndex((w) => w.id === kind); if (j < 0) return false; if (this.net().mode === 'off') this.say('Connecting... Try again in a moment', 2400); else this.net().ask('shift', j); return true; }
  help(n) { this.jobs.stop(); this.net().ask('help', n); }
  lacks() { const { G, t } = this, w = t && WORKS[t.j]; if (!w?.car || t.who[0] !== this.id) return ''; const l = w.car.split('|'), v = G.v; return l.includes(v.type) && !G.away && (G.driving || Math.hypot(v.x - G.w.x, v.z - G.w.z) < 90) ? '' : l[0]; }
  cab() { const o = this.metro().me; if (!o || o.k !== 0) return null; return train(o.n, this.net().now() / 1000); } // the train you drive, when you stand at the very front
  offers() { const m = this.at, w = this.t && WORKS[this.t.j], st = w?.steps[this.t.s], { G } = this, ask = (op, a = 0) => () => { this.net().ask(op, a); this.sound.click(); }, need = this.lacks(); if (need && !G.seated === !G.driving && !this.metro().me) return [{ t: 'GET THE ' + (need === 'fire' ? 'FIRE TRUCK' : need === 'garbage' || need === 'tow' ? need.toUpperCase() + ' TRUCK' : need.toUpperCase()), act: () => { this.lend(need); this.sound.click(); } }];
    if (st?.hose && !G.seated) { const q = this.t.spots.find((s) => s[0] === this.spot), on = this.t.wet.includes(this.id); if (q && (on || Math.hypot(q[3] - G.w.x, q[4] - G.w.z) < st.r + 4)) return [{ t: on ? 'WATER OFF' : 'WATER ON', act: ask('spray', on ? 0 : 1) }]; }
    if (st?.lever) { const o = this.cab(); if (o) return o.at ? (o.open && this.t.brake ? [{ t: 'OPEN DOORS', act: ask('lever') }] : []) : this.t.brake || o.due > 40 ? [] : [{ t: 'BRAKE', act: ask('lever') }]; } return m ? [{ t: m.w.id === 'taxi' ? 'TAXI JOB' : 'START JOB', act: () => { this.jobs.stop(); this.start(m.w.id); }, last: 1 /* DRIVE shows next to it */ }] : []; }

  /* ---------- what the server says ---------- */
  heard(m) {
    if (m.t === 'rank') return this.ranked(m); if (m[0] === 'n' && m[1] === 'late') return this.say(m[2], 3600); if (m[0] === 'n' && m[1] === 'hail') { this.hail = false; return this.say(m[2] === 'none' ? 'No taxi driver is working now. A friend can start the Taxi driver job' : 'Get out and finish your job first', 3600); } if (m[0] === 'n' && m[1] === 'lever') return this.say(m[2] === 'cab' ? 'Go to the very front of the train' : 'Not now', 1800); if (m[0] === 'n' && /^(shift|help)$/.test(m[1])) return this.say(NO[m[2]] || NO.no, 2800); if (m.t === 'w') { this.open.clear(); if (this.t) this.over(this.t.n); return; } if (m.t !== 'work') return;
    if (m.gone) { this.open.delete(m.n); if (this.t?.n === m.n) { this.over(m.n); if (m.why) this.say(m.why, 3600); if (m.won) this.sound.win(); } return; }
    if (!m.who.includes(this.id)) { if (this.t?.n === m.n) this.over(m.n); if (!this.open.has(m.n) && WORKS[m.j].most > 1 && m.who.length === 1 && !this.jobs.job) this.say(`${this.G.friends.get(m.who[0])?.p.meta.n || 'A friend'} started a job. To help: phone, then Jobs`, 3600); this.open.set(m.n, m); return; }
    const w = WORKS[m.j], { jobs: j } = this, was = this.t, st = w.steps[m.s]; this.open.delete(m.n); if (j.job?.work !== m.n) { this.t = null; j.stop(); j.job = { kind: w.id, work: m.n }; this.spot = 0; this.sound.radio2(); } this.t = m;
    if (m.brake && !was?.brake) this.sound.clang(.4, .5); if (was?.n === m.n && was.did < m.did && st.lever) this.sound.win(); if (was?.n === m.n && was.care - m.care > .05) { this.say(w.heat ? 'Careful! The pizza slides around' : w.id === 'rescue' ? 'Careful! Your patient is hurt' : w.id === 'cargo' ? 'That was a hard landing' : 'Too rough! That costs a part of the tip', 1800); this.sound.thud(.4); }
    if (was?.n === m.n && st.board && was.did !== m.did && was.s === m.s) { const n = 2 + (was.spots[0]?.[0] || 0) % 5; this.say(n + ' passengers got on', 2200); this.pause = 1; if (j.rider) j.rider.on = false; }
    if (was?.n === m.n && was.s !== m.s) { const v = this.G.v, gone = w.steps[was.s].rider; if (st.rider === 'out' && j.rider) { j.rider.on = false; this.sound.click(); this.say(w.id === 'rescue' ? 'Quick, but gently: to the hospital!' : `"To ${m.spots[0]?.[6]}, please!"`, 3200); } else if (gone === 'out') { const x = v.x + v.R[0] * (v.s.hx + .5), z = v.z + v.R[2] * (v.s.hx + .5), r = j.walker(x, z, v.yaw); r.act = 1; r.tx = x + v.R[0] * 6; r.tz = z + v.R[2] * 6; this.pause = 3.4; } }
    if (!m.spots.some((q) => q[0] === this.spot)) { const q = m.spots[m.who.indexOf(this.id) % m.spots.length]; if (q) { this.spot = q[0]; if (st.foot) j.to(q[3], q[4], st.r); else j.to(q[1], q[2], st.r); } }
  }
  over(n) { this.t = null; if (this.jobs.job?.work === n) { this.jobs.job.work = 0; this.jobs.stop(); } }

  /* ---------- every frame ---------- */
  run(dt) { // while you have a job
    const { jobs: j, t: m, G } = this, o = j.job, v = G.v; if (!m) return; const w = WORKS[m.j], st = w.steps[m.s], k = m.spots.findIndex((q) => q[0] === this.spot), q = m.spots[k]; if (!q) return; const by = q[9], mine = by === this.id, need = this.lacks(); o.hint = st.lever ? this.rails(m) : need ? `Tap GET THE ${need === 'fire' ? 'FIRE TRUCK' : need === 'garbage' || need === 'tow' ? need.toUpperCase() + ' TRUCK' : need.toUpperCase()}` : st.foot ? (mine ? 'Carry it to the ' + (w.car === 'truck' ? 'truck' : 'back of the garbage truck') : G.seated && j.at(false) ? 'Get out here' : null) : (!G.seated && w.most > 1 && w.car) ? 'Get into the vehicle' : !w.car && (!G.driving || v.s.fly || v.s.boat || (w.seats && v.s.bike)) ? 'Get into a car first' : null;
    o.text = (q[7] && st.rider === 'in' ? 'Pick up {to}' : st.text).replace('{n}', m.did + k + 1).replace('{of}', st.n).replace('{to}', q[6]); o.time = m.until ? Math.max(0, (m.until - this.net().now()) / 1000) : null; o.info = [m.who.length > 1 && m.who.length + ' players', w.heat && m.s && `Heat ${Math.round(Math.max(0, Math.min(1, (o.time || 0) / (m.all || 1) * 1.6)) * 100)}%`, w.care && st.tip && (w.heat ? 'Pizza ' : w.id === 'cargo' ? 'Boxes ' : 'Ride ') + Math.round(m.care * 100) + '%', st.hose && 'Water ' + Math.round(q[8] * 100) + '%', st.lever && `Station ${m.did + 1} of ${st.n}`].filter(Boolean).join('  '); if (st.hose && m.wet.includes(this.id) && !G.seated && Math.hypot(G.w.vx, G.w.vz) < .4) G.w.yaw = Math.atan2(q[3] - G.w.x, q[4] - G.w.z); /* you look at the fire while you stand still */ if (st.dig && !by && !G.seated && j.at()) { if ((this.hit = (this.hit || 0) - dt) < 0) { this.hit = .55; this.sound.clang(.35, 1.6); this.dust.burst('chip', q[3], G.w.y + .7, q[4], 5); } }
    if ((st.rider !== 'in' && !st.board) || q[7] || (this.pause -= dt) > 0) return; const r = j.rider; if (!r?.on || r.spot !== q[0]) { Object.assign(j.walker(q[3], q[4], q[5]), { spot: q[0], ...(w.id === 'rescue' && { act: 10 }) }); return; } /* the passenger waits, and walks to your car */ if (j.at() && !o.hint) { const s = Math.sign((r.x - v.x) * v.R[0] + (r.z - v.z) * v.R[2]) || 1; r.tx = v.x + v.R[0] * s * (v.s.hx + .5) - v.R[6] * .5; r.tz = v.z + v.R[2] * s * (v.s.hx + .5) - v.R[8] * .5; } else if (r.tx != null) { r.tx = null; r.act = 16; }
  }
  rails(m) { // what the train driver has to do now
    const o = this.cab(); if (!o) return null; if (o.at) return m.brake ? (o.open ? 'Open the doors now' : 'Well done. Wait for the doors') : `Next stop: ${o.next.name}. It leaves in ${Math.ceil(o.left)} s`; if (m.brake) return 'Braking for ' + o.next.name; const d = Math.round((o.due - METRO.fast / METRO.push) * METRO.fast); return d > 0 ? `${o.next.name}: brake in ${d} m` : `Brake now! ${-d} m too late`;
  }
  update(dt, t, shadows) {
    this.yard.update(dt, this.t ? [...this.open.values(), this.t] : [...this.open.values()], shadows); if (this.hail && this.G.ride) this.hail = false;
    if (this.left > 0 && (this.left -= dt) <= 0) $('xp').hidden = true; const { G, jobs: j } = this, { me } = j, was = this.at; this.at = null; for (const m of this.marks) { const d = Math.hypot(m.x - me.x, m.z - me.z); m.ring.visible = !j.job && !G.menu && d < SHIFT.near; if (!m.ring.visible) continue; m.ring.scale.y = 1.5 + Math.sin(t * 3) * .15; if (d < 4.5 && Math.abs(me.y - m.y) < 4) this.at = m; } if (this.at && this.at !== was) this.say(`${this.at.w.name}. ${this.at.w.pay}`, 2600);
  }
}
