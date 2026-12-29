// The magnet helicopter: who may switch it, one car at a time, people stay in their seats, heavy cars slow it down, nothing gets lost.
import assert from 'node:assert/strict';
import { Crew } from './crew.mjs';
import { Vehicle, SPECS } from './public/js/physics.js';
import { TYPES, MAGNET } from './public/js/config.js';
const room = new Map(), crew = new Crew(room); let id = 0, now = 1e6;
const player = () => { const p = { id: ++id, got: [], send: (t) => p.got.push(JSON.parse(t)) }; room.set(p.id, p); return p; };
const at = (p, { type = 'bmw', x = 0, y = 1, z = 0, car, driving = 0, hp = 100, foot = [x, y, z] }) => { const s = Array(29).fill(0); s[1] = driving; s[2] = TYPES.indexOf(type); s[4] = x; s[5] = y; s[6] = z; s[10] = 1; [s[17], s[18], s[19]] = foot; s[25] = 100; s[27] = hp; s[28] = car ?? p.id * 1000; const old = p.state; p.state = s; crew.state(p, now += 100, old); };
const ask = (p, op, a, b) => crew.ask(p, op, a, b, now += 100), H = () => crew.cars.get(pilot.id * 1000), X = 760, Z = -300;
const pilot = player(), driver = player(), friend = player(); at(pilot, { type: 'magnet', x: X, y: 12, z: Z, driving: 1 }); at(driver, { x: X, z: Z, driving: 1 }); at(friend, { x: X + 1, z: Z, car: 0 });
const car = driver.id * 1000; assert.equal(ask(friend, 'sit', car, 1), undefined); assert.equal(ask(driver, 'mag', H().c, 1), 'busy', 'only the pilot has the switch'); assert.equal(ask(pilot, 'lift', H().c, car), 'no', 'the magnet is off');
assert.equal(ask(pilot, 'mag', H().c, 1), undefined); assert.equal(ask(pilot, 'lift', H().c, H().c), 'heavy'); assert.equal(ask(pilot, 'lift', H().c, car), undefined); assert.deepEqual(H().m, [1, car]); assert.deepEqual(crew.cars.get(car).s.slice(0, 2), [driver.id, friend.id], 'everybody stays in the seat');
assert.equal(ask(pilot, 'lift', H().c, -1), 'no', 'one at a time'); at(pilot, { type: 'magnet', x: X, y: 60, z: Z, driving: 1 }); at(driver, { x: X, y: 50, z: Z, driving: 1 }); crew.mags(now); assert.equal(H().m[1], car); assert.equal(ask(friend, 'out'), undefined);
assert.equal(ask(pilot, 'mag', H().c, 0), undefined); assert.deepEqual(H().m, [0, 0]); assert.ok(crew.cars.has(car));
at(driver, { type: 'tank', x: X, z: Z, driving: 1 }); at(pilot, { type: 'magnet', x: X, y: 12, z: Z, driving: 1 }); ask(pilot, 'mag', H().c, 1); assert.equal(ask(pilot, 'lift', H().c, car), 'heavy'); at(driver, { x: X + 90, z: Z, driving: 1 }); assert.equal(ask(pilot, 'lift', H().c, car), 'far');
/* a parked car becomes one that everybody shares, and stands on the ground after the drop */
const count = crew.cars.size, code = -(TYPES.indexOf('truck') * 100 + 2) - 1; assert.equal(ask(pilot, 'lift', H().c, code), undefined); const q = crew.cars.get(H().m[1]); assert.ok(q.h === 0 && TYPES[q.type] === 'truck' && crew.cars.size === count + 1); assert.ok(pilot.got.some((m) => m[0] === 'lifted')); at(pilot, { type: 'magnet', x: X + 30, y: 40, z: Z, driving: 1 }); ask(pilot, 'mag', H().c, 0); assert.ok(Math.abs(q.pose[4] - X - 30) < .1 && q.pose[5] < 12, 'on the ground ' + q.pose[5]); assert.ok(crew.row(q).p);
at(friend, { x: X + 31, z: Z, car: 0 }); assert.equal(ask(friend, 'sit', q.c, 0), undefined); assert.equal(q.h, friend.id, 'anybody can drive it away');
/* not at the start, and the car falls when the pilot leaves */
at(pilot, { type: 'magnet', x: 0, y: 10, z: 45, driving: 1 }); at(driver, { x: 0, z: 45, driving: 1 }); ask(pilot, 'mag', H().c, 1); assert.equal(ask(pilot, 'lift', H().c, car), 'safe'); at(pilot, { type: 'magnet', x: X, y: 12, z: Z, driving: 1 }); at(driver, { x: X, z: Z, driving: 1 }); assert.equal(ask(pilot, 'lift', H().c, car), undefined); const h = H(); crew.bye(pilot); room.delete(pilot.id); crew.mags(now); assert.ok(![...crew.cars.values()].some((c) => c.m?.[1])); assert.ok(crew.cars.has(car)); void h;
/* the weight */
const I = (o) => ({ throttle: 0, brake: 0, steer: 0, park: 0, pitch: 0, roll: 0, ...o }), fly = (load) => { const v = new Vehicle('magnet'); v.place(X, Z, 0, 60); v.lever = 1; v.load = load; for (let k = 0; k < 240; k++) v.update(1 / 60, I({ throttle: 1, pitch: 1 }), k / 60); return [v.speed, v.vy]; }, a = fly(0), b = fly(SPECS.bmw.mass), c = fly(SPECS.truck.mass); assert.ok(a[1] > b[1] && b[1] > c[1] && c[1] > 1.5, 'climbs slower with more weight ' + [a[1], b[1], c[1]]); assert.ok(a[0] > b[0] && b[0] > c[0]); assert.ok(MAGNET.many === 1);
console.log('ok  magnet helicopter  (switch, one car, seats, safe places, parked cars, climb ' + [a[1], b[1], c[1]].map((n) => n.toFixed(1)).join(' / ') + ' m/s empty / car / truck)');
