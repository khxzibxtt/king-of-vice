// The prison: sentence, work, escape, friends who help, losing the connection. Runs by itself or from test.mjs.
import assert from 'node:assert/strict';
import { Crew } from './crew.mjs';
import { Law } from './law.mjs';
import { Prison } from './prison.mjs';
import { JAIL as J, TYPES } from './public/js/config.js';
import { watched, inside } from './public/js/jail.js';
import * as C from './public/js/city.js';

const real = Date.now, paid = []; let now = 1.7e12, ids = 1; Date.now = () => now; // the rules read the clock too
const room = new Map(), crew = new Crew(room), law = new Law(room), jail = new Prison(room, crew, law, { give: (p, o) => paid.push([p.id, o]) });
const at = (p, x, z, o = {}) => { const s = Array(60).fill(0); s[1] = o.car ? 1 : 0; s[2] = TYPES.indexOf('truck'); s[4] = s[17] = x; s[6] = s[19] = z; s[5] = 1; s[10] = 1; s[13] = o.v || 0; s[22] = o.v || 0; s[25] = o.hp ?? 100; s[27] = 100; s[28] = o.car || 0; p.state = s; crew.sync?.(p); };
const player = (key) => { const p = { id: ids++, key, log: [], state: null, hold: null, send(t) { this.log.push(JSON.parse(t)); } }; room.set(p.id, p); crew.hello(p); law.hello(p); jail.hello(p); at(p, 300, 0); return p; };
const last = (p, f) => [...p.log].reverse().find((m) => m.t === 'jail' && f(m)), pass = (s) => { for (let k = 0; k < s * 4; k++) { now += 250; jail.tick(now); } }, ask = (p, op, a = 0) => jail.ask(p, op, a, 0, now);
const catchIt = (p, stars = 2) => { law.wanted(p, stars, now); assert.equal(ask(p, 'caught'), undefined); at(p, ...J.cells[0]); pass(.5); };

/* the walls are closed, and everything can be reached */
const near = [], g = C.newGround(), free = ([x, z]) => { C.near(x, z, 1, near); C.ground(x, z, 2, g); return !near.some((b) => x > b.x0 - .3 && x < b.x1 + .3 && z > b.z0 - .3 && z < b.z1 + .3 && b.y0 < g.y + 1.6 && b.y1 > g.y + .4); };
for (const p of [...J.cells, ...J.chores, J.fence.in, J.fence.out, J.box, J.gate]) assert.ok(free(p), 'free to stand on: ' + p); for (const p of [...J.cells, ...J.chores, J.fence.in]) assert.ok(inside(...p)); for (const p of [J.fence.out, J.box, J.gate]) assert.ok(!inside(...p, .8), 'outside: ' + p);
for (let u = 0; u < 1; u += .01) for (const [x, z] of [[J.x0, J.z0 + (J.z1 - J.z0) * u], [J.x1, J.z0 + (J.z1 - J.z0) * u], [J.x0 + (J.x1 - J.x0) * u, J.z0], [J.x0 + (J.x1 - J.x0) * u, J.z1]]) if (!(z === J.z1 && x > J.fence.x0 - .3 && x < J.fence.x1 + .3)) { C.near(x, z, .3, near); assert.ok(near.some((b) => x > b.x0 - .3 && x < b.x1 + .3 && z > b.z0 - .3 && z < b.z1 + .3 && b.y1 > 3.5), `a hole in the wall at ${x}, ${z}`); }

const a = player('a'), b = player('b');
assert.equal(ask(a, 'caught'), 'no', 'nobody is looking for you'); assert.equal(ask(b, 'snip'), 'empty', 'nobody to help');
catchIt(a, 2); assert.equal(a.law.stars, 0); assert.equal(ask(a, 'caught'), 'no'); assert.ok(a.jail.left <= J.base + 2 * J.star && a.jail.left > J.base + 2 * J.star - 2); pass(100); assert.equal(last(a, (m) => m.free)?.free, 'served', 'the sentence ends by itself'); assert.equal(a.law.stars, 0); assert.ok(!a.jail);
{ catchIt(a, 5); assert.equal(Math.round(a.jail.left + .5), J.base + 5 * J.star); const was = a.jail.left, k = a.jail.at; at(a, ...J.chores[k]); pass(J.chore.secs + .25); assert.ok(a.jail.left < was - J.chore.off - 3.5, 'work makes it shorter'); assert.notEqual(a.jail.at, k, 'then something else'); }
{ /* the camera sees you, and in the dark it does not */ at(a, ...J.fence.in); while (!watched(now)) pass(.25); const was = a.jail.left; ask(a, 'snip'); pass(.5); assert.ok(last(a, (m) => m.seen)); assert.ok(a.jail.left > was + 5); assert.equal(a.snip, null); while (watched(now)) pass(.25); ask(a, 'snip'); pass(3); assert.ok(jail.cut > .1); assert.ok(a.snip); ask(a, 'snip', -1); assert.equal(ask(a, 'snip', 1), 'far', 'the power box is outside');
  assert.equal(ask(b, 'snip', 1), 'far'); at(b, ...J.box); assert.equal(ask(b, 'snip', 1), undefined); pass(J.power + .5); assert.ok(jail.dark > now); assert.equal(b.law.stars, 1, 'helping is a crime'); ask(a, 'snip'); pass(J.slow + 1); assert.ok(jail.open > now, 'the fence is open'); at(a, 351, -170); pass(1.5); assert.equal(last(a, (m) => m.free).free, 'out'); assert.equal(a.law.stars, J.stars, 'and now they look for you'); assert.deepEqual(paid.map((q) => q[0]), [b.id], 'the helper is paid once'); }
{ /* a friend cuts from outside */ pass(J.open + 1); law.out(a); catchIt(a); at(b, ...J.fence.out); assert.equal(ask(b, 'snip'), undefined); pass(J.quick - 1); assert.ok(!(jail.open > now)); pass(1.5); assert.ok(jail.open > now); pass(J.open + 1); assert.ok(jail.open < now, 'and it is repaired'); assert.equal(paid.length, 1); }
{ /* a truck through the fence */ law.out(a); if (!a.jail) catchIt(a, 3); at(b, 351.5, -170, { car: 7000001, v: 0 }); crew.cars.set(7000001, { c: 7000001, type: TYPES.indexOf('truck'), h: b.id, s: [b.id], b: [], o: 0 }); at(b, 351.5, -176, { car: 7000001, v: 3 }); pass(.5); assert.ok(!(jail.open > now), 'too slow'); at(b, 351.5, -176, { car: 7000001, v: 14 }); pass(.5); assert.ok(jail.open > now, 'crash'); assert.ok(last(a, (m) => m.crash)); }
{ /* lost connection: the time waits, but not for ever */ if (!a.jail) catchIt(a, 3); a.jail.left = 60; room.delete(a.id); jail.bye(a); law.bye(a); pass(20); const c = player('a'); assert.ok(c.jail && c.jail.left > 58, 'the sentence was kept'); assert.ok(last(c, (m) => m.put !== undefined)); at(c, ...J.cells[1]); pass(62); assert.ok(!c.jail, 'nobody stays for ever'); catchIt(c); room.delete(c.id); jail.bye(c); now += J.keep * 1000 + 1; assert.ok(!player('a').jail); }
Date.now = real; console.log('ok  prison  (sentence, work, camera, fence, truck, friends, coming back)');
