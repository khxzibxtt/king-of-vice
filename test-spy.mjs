// Spy photos: the route, what the target sees and hears, the points, one payment. Runs by itself or from test.mjs.
import assert from 'node:assert/strict';
import { Spy } from './spy.mjs';
import * as C from './public/js/city.js';
import { whereIs, notice, score, clear, SPY } from './public/js/target.js';

const room = new Map(), paid = [], spy = new Spy(room, { where: (p) => p.state && { x: p.state[17], y: p.state[18], z: p.state[19] } }, { give: (p, o) => paid.push([p.id, o]) }); let now = 1.7e12, ids = 1;
const at = (p, x, z, o = {}) => { const s = Array(60).fill(0); s[17] = x; s[18] = o.y ?? .15; s[19] = z; s[21] = o.pose || 0; s[22] = o.speed || 0; s[25] = o.hp ?? 100; p.state = s; }, player = () => { const p = { id: ids++, key: 'k' + ids, log: [], send(t) { this.log.push(JSON.parse(t)); } }; room.set(p.id, p); at(p, 40, 5); return p; };
const last = (p, f) => [...p.log].reverse().find((m) => m.t === 'spy' && f(m)), pass = (s, f) => { for (let k = 0; k < s * 4; k++) { now += 250; f?.(); spy.tick(now); } };

/* the route: no jumps, never in a wall */
const near = []; for (let b = 0; b < C.blocks.length; b += 5) { let old = null; for (let t = 0; t < 180; t += .25) { const o = { ...whereIs(b, 0, t * 1000, {}) }; if (old) assert.ok(Math.hypot(o.x - old.x, o.z - old.z) < SPY.walk.speed * .25 + .01, 'walks without jumps'); old = o; C.near(o.x, o.z, .4, near); assert.ok(!near.some((q) => o.x > q.x0 && o.x < q.x1 && o.z > q.z0 && o.z < q.z1 && q.y0 < 1.4 && q.y1 > .5), `block ${b}: free`); } }

const T = { x: 0, y: .15, z: 5.2, yaw: 0, go: 1 }, P = (x, z, o = {}) => ({ x, y: .1, z: 5.2 + z, speed: 0, low: 0, ...o }); T.x = 40; const p0 = (x, z, o) => ({ ...P(x, z, o), x: 40 + x });
assert.ok(notice(T, p0(0, 12), 1) > .2, 'in front: seen'); assert.ok(notice(T, p0(0, 12, { low: 1 }), 1) < notice(T, p0(0, 12), 1), 'crouching helps'); assert.ok(notice(T, p0(0, -8), 1) < 0, 'behind and quiet: nothing'); assert.ok(notice(T, p0(0, -8, { speed: 7 }), 1) > .2, 'running is loud'); assert.ok(notice(T, p0(0, SPY.see + 4), 1) < 0, 'too far to see');
{ const s = (x, z, yaw, lens, o, a = 0) => score(T, p0(x, z, o), yaw, 0, lens, a), sum = (r) => r && r.far + r.focus + r.frame + r.hidden; const good = s(0, -30, 0, 8); assert.ok(sum(good) > 90, JSON.stringify(good)); assert.equal(s(0, -30, 2, 8), null, 'looking the other way'); assert.ok(sum(s(0, -5, 0, 1)) < sum(good) - 10, 'close is easy'); assert.ok(s(0, -30, 0, 8, { speed: 5 }).focus < good.focus, 'running makes it blurred'); assert.ok(s(0, -30, 0, 1).focus < good.focus, 'too small without zoom'); assert.ok(s(0, -30, .06, 8).frame < good.frame, 'not in the middle'); assert.ok(s(0, -30, 0, 8, {}, .8).hidden < 8, 'they are suspicious'); }

const a = player(), b = player(), ask = (p, op, x, y) => spy.ask(p, op, x, y, now), code = (down, lens) => Math.round((down + 1.5) * 1000) * 10 + lens;
const behind = (p, d = 28) => { const o = whereIs(p.spy.b, p.spy.from, now, {}); for (const t of [Math.PI, 2.6, -2.6, 2.1, -2.1, 1.5, -1.5]) { const x = o.x + Math.sin(o.yaw + t) * d, z = o.z + Math.cos(o.yaw + t) * d; if (clear(o, x, 1.75, z)) { at(p, x, z); return Math.atan2(o.x - x, o.z - z); } } return null; };
assert.equal(ask(b, 'snap', 0, code(0, 5)), undefined, 'a photo without a job is just a photo'); assert.equal(ask(a, 'spy', 1), undefined); const m = last(a, (q) => q.b !== undefined); assert.ok(m && !last(b, () => 1), 'only you know your target'); const c0 = C.blocks[m.b]; assert.ok(Math.hypot(c0.cx - 40, c0.cz - 5) < SPY.far + 1);
{ let yaw = null; for (let k = 0; k < 400 && yaw === null; k++) { pass(.25); yaw = behind(a); } assert.notEqual(yaw, null); assert.equal(ask(a, 'snap', yaw + 2, code(0, 8)), undefined); assert.ok(last(a, (q) => q.miss)); now += 1000; yaw = behind(a) ?? yaw; a.spy.alert = 0; assert.equal(ask(a, 'snap', yaw, code(0, 99)), 'no', 'no magic lens'); ask(a, 'snap', yaw, code(.03, 8)); const w = last(a, (q) => q.cash); assert.ok(w && w.sum >= SPY.enough && w.cash === w.sum * SPY.pay, JSON.stringify(a.log.at(-1))); assert.equal(paid.length, 1); now += 1000; ask(a, 'snap', yaw, code(.03, 8)); assert.equal(paid.length, 1, 'paid once'); assert.equal(ask(a, 'spy', 1), 'rest'); }
{ /* seen */ now += SPY.rest * 1000 + 1; assert.equal(ask(a, 'spy', 1), undefined); pass(12, () => { const o = whereIs(a.spy?.b ?? 0, a.spy?.from ?? 0, now, {}); if (a.spy) at(a, o.x + Math.sin(o.yaw) * 3, o.z + Math.cos(o.yaw) * 3); }); assert.ok(last(a, (q) => q.seen), 'they saw you'); assert.equal(a.spy, null); assert.equal(paid.length, 1); }
{ ask(b, 'spy', 1); at(b, 0, 0, { hp: 0 }); pass(.5); assert.equal(b.spy, null, 'over when you are down'); }
console.log('ok  spy photos  (route, sight, noise, points, paid once)');
