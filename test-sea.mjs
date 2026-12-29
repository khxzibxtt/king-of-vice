// The submarine, diving and the treasure: how deep, how fast, nothing stuck, and every treasure is paid once. Runs by itself or from npm test.
import assert from 'node:assert/strict';
import * as C from './public/js/city.js';
import { Vehicle, Walker } from './public/js/physics.js';
import { WRECKS, treasures } from './public/js/sea.js';
import { DEEP, TYPES } from './public/js/config.js';
import { Salvage } from './salvage.mjs';
const run = (v, s, i = {}, f) => { const n = Math.round(s * 60), I = { throttle: 0, brake: 0, steer: 0, hand: false, nos: false, pitch: 0, roll: 0, ...i }; for (let k = 0; k < n; k++) { v.update(1 / 60, I, k / 60); f?.(); } }, deep = (o) => C.SEA - o.y;

/* the sea bed */
assert.ok(C.terrain(0, 160) > -9 && C.terrain(70, 304) < -30 && C.terrain(-650, -470) < -DEEP.crush); let steep = 0; for (let x = -900; x < 700; x += 13) for (let z = -1000; z < 600; z += 17) if (C.shore(x, z) > 0) steep = Math.max(steep, Math.abs(C.terrain(x, z) - C.terrain(x + 2, z)) / 2); assert.ok(steep < .75, 'no cliffs ' + steep);
for (const [k, t] of treasures.entries()) { const g = C.ground(t.x, t.z, t.y + .4, C.newGround()).y; assert.ok(Math.abs(g - t.y) < .5, `treasure ${k} lies on something ${g} ${t.y}`); assert.ok(C.shore(t.x, t.z) > 60); }
/* submarine: floats, dives, holds its depth, comes up, turns and stops */
const s = new Vehicle('sub'), out = {}; s.place(0, 330, Math.PI / 2, C.SEA); run(s, 6); assert.ok(Math.abs(deep(s)) < 1, 'floats ' + deep(s)); assert.ok(s.R[4] > .97);
run(s, 6, { pitch: -1 }); const d0 = deep(s); assert.ok(d0 > 18, 'dives ' + d0); run(s, 1); const d1 = deep(s); run(s, 10); assert.ok(Math.abs(deep(s) - d1) < 1.5, 'stays at its depth'); assert.ok(!s.flood && s.hp !== 0);
const x0 = s.x; run(s, 14, { throttle: 1 }); out.kmh = s.speed * 3.6; assert.ok(out.kmh > 35 && out.kmh < 62, 'speed ' + out.kmh); assert.ok(s.x > x0 + 60); run(s, 4, { brake: 1 }); run(s, 2); assert.ok(s.speed < 4, 'stops ' + s.speed); const y0 = s.yaw; run(s, 3, { steer: 1 }); assert.ok(Math.abs(Math.atan2(Math.sin(s.yaw - y0), Math.cos(s.yaw - y0))) > .5, 'turns on the spot'); run(s, 15, { pitch: 1 }); assert.ok(Math.abs(deep(s)) < 1.3, 'comes up ' + deep(s));
/* it does not fall through the sea bed or into a wreck */
run(s, 20, { pitch: -1 }); assert.ok(s.y > C.terrain(s.x, s.z) + .6, 'stands on the sea bed'); { const w = WRECKS[2]; s.place(w.x + 15, w.z - 12, 0, w.y + 2); run(s, 6, { throttle: 1, pitch: 0 }); assert.ok(s.z < w.z - 3 || s.y - 1.3 > w.top - .6, 'the freighter is solid'); }
/* a diver */
const w = new Walker(); w.place(-60, C.SEA - 1.3, 217); const go = { mx: 0, mz: 0, jump: false, run: false }, step = (t, g) => { for (let k = 0; k < t * 60; k++) w.update(1 / 60, { ...go, ...g }, k / 60); }; step(2); assert.ok(w.swim && !w.under && deep(w) < 2); w.under = w.sink = true; step(9); assert.ok(deep(w) > 9, 'goes down ' + deep(w)); w.sink = false; const h = deep(w); step(3); assert.ok(Math.abs(deep(w) - h) < .7, 'stays'); step(8, { jump: true }); assert.ok(!w.under && deep(w) < 2, 'up again ' + deep(w));

/* the treasure */
{ const room = new Map(), paid = [], S = new Salvage(room, { give: (p, o) => paid.push([p.id, o.cash]) }); const P = (id) => { const p = { id, log: [], state: Array(60).fill(0), send(t) { this.log.push(JSON.parse(t)); } }; p.state[25] = 100; room.set(id, p); return p; }, a = P(1), b = P(2); let now = Date.now(); const list = () => JSON.parse(S.row()).l, foot = (p, t, d = 0) => { p.state[1] = 0; p.state[17] = t.x + d; p.state[18] = t.y; p.state[19] = t.z; }, sub = (p, t, d, v = 0) => { p.state[1] = 1; p.state[2] = TYPES.indexOf('sub'); p.state[4] = t.x; p.state[5] = t.y + d; p.state[6] = t.z; p.state[11] = v; };
  assert.equal(list().length, DEEP.loot); assert.equal(new Set(list().map((q) => q[1])).size, DEEP.loot, 'never two in one place'); const [[id, spot], [id2, spot2]] = list(); assert.equal(S.ask(a, 'dig', 999, 0, now), 'gone'); foot(a, treasures[spot], 9); assert.equal(S.ask(a, 'dig', id, 0, now), 'far'); foot(a, treasures[spot], 1); foot(b, treasures[spot], 1); assert.equal(S.ask(a, 'dig', id, 0, now), undefined); assert.equal(S.ask(b, 'dig', id, 0, now), 'gone', 'once'); assert.equal(paid.length, 1); assert.ok(paid[0][1] >= 2500 && paid[0][1] <= 45000);
  sub(b, treasures[spot2], 7, 9); assert.equal(S.ask(b, 'dig', id2, 0, now), 'fast'); sub(b, treasures[spot2], 7); b.state[2] = 0; assert.equal(S.ask(b, 'dig', id2, 0, now), 'no', 'not with a car'); sub(b, treasures[spot2], 7); assert.equal(S.ask(b, 'dig', id2, 0, now), undefined); assert.equal(list().length, DEEP.loot - 2); S.tick(now + DEEP.back * 1000 - 100); assert.equal(list().length, DEEP.loot - 2); S.tick(now + DEEP.back * 1000 + 1); assert.equal(list().length, DEEP.loot, 'new ones after the wait'); assert.ok(!list().slice(-2).some((q, k) => q[1] === [spot, spot2][k]), 'in a different place'); assert.deepEqual(a.log.at(-1).l, list()); }
console.log(`ok  submarine, diving and treasure  (${out.kmh.toFixed(0)} km/h under water, sea bed down to ${(-C.terrain(-650, -470)).toFixed(0)} m, ${treasures.length} places in ${WRECKS.length} wrecks)`);
