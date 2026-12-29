// Levels and jobs with pretend players: everything is paid once, nothing gets lost, and the server refuses what is not allowed. Runs by itself or from test.mjs.
import assert from 'node:assert/strict';
import { Crew } from './crew.mjs';
import { Rank } from './rank.mjs';
import { Work } from './work.mjs';
import { TYPES, WORKS, SHIFT, LEVEL, levelOf, prizesOf, perks } from './public/js/config.js';
import { starts } from './public/js/places.js';

/* the numbers */
assert.deepEqual(levelOf(0), { l: 1, x: 0, need: LEVEL.need(1) }); assert.equal(levelOf(LEVEL.need(1)).l, 2); assert.equal(levelOf(LEVEL.need(1) - 1).l, 1); assert.deepEqual([levelOf(1e12).l, levelOf(1e12).need], [LEVEL.most, 0]);
for (let l = 2; l <= LEVEL.most; l++) { assert.ok(prizesOf(l).length, 'every level has a prize'); if (l % 10 === 0) assert.ok(prizesOf(l).some((p) => p[0] === 'cash' && p[1] >= LEVEL.big(l)), 'bigger every 10 levels'); } assert.ok(perks(LEVEL.most).own.has('airliner')); assert.equal(perks(1).off, 0);

const saves = new Map(), rank = new Rank(saves, () => {}), room = new Map(), crew = new Crew(room), work = new Work(room, crew, rank); crew.rank = rank; let ids = 1, now = Date.now();
const player = (key, code8 = '') => { const p = { id: ids++, key, code8, log: [], state: null, hold: null, money: 0, paid: 0, own: new Set(), send(t) { const m = JSON.parse(t); this.log.push(m); if (m.t === 'rank') { this.r = m; for (const [id, kind, what] of m.due) if (id > this.paid) { this.paid = id; if (kind === 'cash') this.money += what; else this.own.add(what); } } } }; room.set(p.id, p); crew.hello(p); work.hello(p); return p; };
const at = (p, x, z, o = {}) => { p.o = { type: 'bmw', v: 0, hp: 100, health: 100, driving: 1, ...p.o, ...o }; const q = p.o, s = Array(60).fill(0); s[0] = now % 1e8; s[1] = q.driving; s[2] = TYPES.indexOf(q.type); s[4] = x; s[5] = .5; s[6] = z; s[10] = 1; s[13] = q.v; s[17] = x; s[18] = .5; s[19] = z; s[25] = q.health; s[27] = q.hp; s[28] = p.id * 1000 + 1; p.state = s; crew.state(p, now); };
const ask = (p, op, a = 0) => work.ask(p, op, a, 0, now), pass = (s) => { for (let k = 0; k < Math.ceil(s / .25); k++) { now += 250; work.tick(now); } }, save = (p) => { const s = saves.get(p.code8); s.data.paid = p.paid; rank.arrived(s); };
const visit = (p, k = 0) => { const q = p.work.spots[k]; pass(6); at(p, q.x, q.z); pass(3.5); };

/* XP and prizes */
saves.set('1', { data: {} }); const a = player('ka', '1'); rank.give(a, { xp: LEVEL.need(1), why: 'x' }); assert.equal(saves.get('1').rank.got, 2); assert.equal(a.money, LEVEL.cash(2)); rank.tell(a); rank.tell(a); assert.equal(a.money, LEVEL.cash(2), 'telling it again does not pay again'); assert.equal(saves.get('1').rank.due.length, 1); save(a); assert.equal(saves.get('1').rank.due.length, 0, 'done once the saved game has it');
/* a lost connection between earning and saving */
rank.give(a, { cash: 500, why: 'y' }); const again = player('ka', '1'); room.delete(a.id); rank.tell(again); assert.equal(again.money, 500, 'the reward that was not saved comes again'); again.paid = a.paid; again.money = 0; rank.tell(again); assert.equal(again.money, 0);
/* the top level */
save(a); const b = again, r = saves.get('1').rank, x0 = r.x; rank.top(b); assert.equal(r.on, 1); assert.equal(r.due.length, 0, 'the code pays no prizes'); rank.give(b, { xp: LEVEL.need(2) + 10, why: 'z' }); assert.equal(r.x, x0 + LEVEL.need(2) + 10, 'XP still counts'); assert.equal(r.got, 2, 'prizes wait'); const back = JSON.parse(JSON.stringify(saves.get('1'))); assert.equal(back.rank.on, 1, 'it is in the saved game'); rank.top(b); assert.equal(r.on, 0); assert.equal(r.got, 3); assert.ok(b.own.has('g2'), 'the prize you really earned comes now'); assert.equal(r.x, x0 + LEVEL.need(2) + 10);
/* a guest gets a saved game */
const g = player('kg'); rank.give(g, { xp: LEVEL.need(1), cash: 300, why: 'g' }); const had = g.money; assert.equal(had, 300 + LEVEL.cash(2)); saves.set('2', { data: { paid: g.paid } }); g.code8 = '2'; rank.tell(g); assert.equal(g.money, had, 'nothing twice'); assert.equal(saves.get('2').rank.x, LEVEL.need(1)); assert.equal(saves.get('2').rank.got, 2);
/* things your own game reports */
assert.equal(rank.feat(b, 99), 'no'); assert.equal(rank.feat(b, 0, now), undefined); assert.equal(rank.feat(b, 0, now + 1000), 'soon', 'not again and again');

/* a job alone: parcels */
const P = WORKS.findIndex((w) => w.id === 'parcels'), T = WORKS.findIndex((w) => w.id === 'taxi'); for (const w of WORKS) assert.ok(starts(w).length, 'every job has a start marker'); at(b, 40, 5); assert.equal(ask(b, 'shift', 99), 'no'); assert.equal(ask(b, 'shift', P), undefined); let t = b.work; visit(b); assert.equal(t.s, 1); assert.equal(t.spots.length, 1); let m = b.money; const q1 = t.spots[0]; q1.born = now; at(b, q1.x, q1.z); pass(.75); assert.equal(t.did, 0, 'jumping there does not count'); at(b, q1.x, q1.z, { v: 15 }); pass(5); assert.equal(t.did, 0, 'you have to stop'); at(b, q1.x, q1.z, { v: 0, driving: 0 }); crew.leaveSeat(b); pass(1); assert.equal(t.did, 0, 'with a car'); at(b, q1.x, q1.z, { driving: 1 }); pass(1); assert.equal(t.did, 1); assert.ok(b.money > m + 500);
for (let k = 0; k < 3; k++) visit(b); assert.equal(b.work, null, 'finished'); assert.equal(work.list.size, 0); m = b.money; pass(5); assert.equal(b.money, m, 'paid once'); assert.ok(b.log.some((l) => l.won));
/* too late */
ask(b, 'shift', P); visit(b); pass(400); assert.equal(b.work, null); assert.ok(b.log.at(-1).why.startsWith('Too late'));
/* with a friend: two places at once, both get paid, more than alone */
ask(b, 'shift', P); t = b.work; at(g, 60, 5); assert.ok(g.log.some((l) => l.t === 'work' && l.n === t.n && !l.gone), 'friends see it'); assert.equal(ask(g, 'help', t.n), undefined); assert.equal(ask(g, 'help', 999), 'over'); visit(b); assert.equal(t.spots.length, 2, 'you can split up'); m = g.money; const mb = b.money; visit(g, 1); assert.equal(t.did, 1); assert.ok(g.money > m && b.money > mb, 'both are paid'); const late = player('late'); assert.ok(late.log.some((l) => l.n === t.n), 'somebody who comes later sees the job');
/* a lost connection in the middle */
work.bye(g, now); room.delete(g.id); assert.ok(work.list.has(t.n)); const g2 = player('kg', '2'); assert.equal(g2.work, t); assert.ok(t.who.includes(g2.id) && !t.who.includes(g.id)); work.bye(g2, now); room.delete(g2.id); pass(SHIFT.back + 1); assert.deepEqual(t.who, work.list.has(t.n) ? [b.id] : t.who, 'after a minute the job goes on without them'); ask(b, 'rest'); assert.equal(b.work, null); assert.equal(work.list.size, 0);
/* taxi goes on until you stop, and a broken car costs the tip */
at(b, 40, 5); ask(b, 'shift', T); t = b.work; m = b.money; for (let k = 0; k < 6; k++) visit(b); assert.equal(b.work, t, 'the next passenger'); assert.ok(b.money > m + 3 * 500, 'three rides'); assert.equal(ask(late, 'shift', T), 'no', 'nobody works without a body'); at(b, 40, 5, { health: 0 }); pass(.5); assert.equal(b.work, null, 'dead: job over');
b.team = { on: 1 }; at(b, 40, 5, { health: 100 }); assert.equal(ask(b, 'shift', T), 'team');
console.log('ok  levels, prizes, code for the top level, taxi and parcels alone and with a friend  (paid once, nothing lost)');
