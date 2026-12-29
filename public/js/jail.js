// The prison by the east coast: walls, cells and the clock of its camera. Only shapes and numbers, no graphics: the server and the tests use the same. Rules: prison.mjs, pictures and buttons: prison.js, numbers to tune: JAIL in config.js
import { JAIL } from './config.js'; export { JAIL };
const J = JAIL, F = J.fence;
export const turn = (now) => Math.sin(now / 1000 / J.turn * 2 * Math.PI); // the camera swings from -1 (away) to 1 (at the fence)
export const watched = (now) => turn(now) > J.blind;
export const inside = (x, z, m = 0) => x > J.x0 - m && x < J.x1 + m && z > J.z0 - m && z < J.z1 + m;
export const shut = (addBox) => addBox(F.x0, F.x1, 0, J.high, J.z1 - .15, J.z1 + .15);
export function build({ solid, paints, L }) {
  const wall = { tint: [.74, .74, .72], top: L.plain }, dark = { tint: [.2, .22, .26], top: L.plain }, { x0, x1, z0, z1, high: H } = J, S = (a, b, c, d, e, f, o = wall) => solid(a, b, c, d, e, f, o);
  S(x0 - .25, x0 + .25, 0, H, z0, J.gate[1] - 3); S(x0 - .25, x0 + .25, 0, H, J.gate[1] + 3, z1); S(x0 - .12, x0 + .12, 0, H - .7, J.gate[1] - 3, J.gate[1] + 3, dark); S(x1 - .25, x1 + .25, -.3, H, z0, z1); S(x0 - .25, x1 + .25, -.3, H, z0 - .25, z0 + .25); S(x0 - .25, F.x0, 0, H, z1 - .25, z1 + .25); S(F.x1, x1 + .25, -.3, H, z1 - .25, z1 + .25);
  for (const [a, b, c, d] of [[x0, x1, z0 - .1, z0 + .1], [x0 - .1, x0 + .1, z0, z1], [x1 - .1, x1 + .1, z0, z1]]) S(a, b, H, H + .25, c, d, { ...dark, hit: false }); // wire on the wall
  const n = J.cells.length, a = J.cells[0][0] - 3; for (let k = 0; k <= n; k++) S(a + k * 6 - .12, a + k * 6 + .12, 0, 3, z0 + .25, z0 + 7, wall); S(a - .12, a + n * 6 + .12, 3, 3.25, z0 + .25, z0 + 7.4, dark); // the cells, open at the front
  for (let k = 0; k < n; k++) { S(a + k * 6 + .3, a + k * 6 + 1.3, .35, .55, z0 + .5, z0 + 2.7, { tint: [.86, .5, .16], top: L.plain }); for (let q = 0; q < 5; q++) S(a + k * 6 + .5 + q * .5, a + k * 6 + .56 + q * .5, 0, 3, z0 + 6.94, z0 + 7, { ...dark, hit: false }); }
  for (const [x, z] of J.chores) S(x + 1.1, x + 2.1, 0, .9, z - 1, z + 1, { tint: [.36, .4, .46], top: L.plain }); // work tables
  for (const [x, z] of [[x0 + 1.6, z0 + 9], [x1 - 1.6, z1 - 1.6]]) { S(x - .7, x + .7, -.3, 7, z - .7, z + .7, wall); S(x - 1.4, x + 1.4, 7, 7.3, z - 1.4, z + 1.4, dark); S(x - 1.2, x + 1.2, 9.2, 9.5, z - 1.2, z + 1.2, dark); for (const u of [-1, 1]) for (const v of [-1, 1]) S(x + u * 1.1 - .08, x + u * 1.1 + .08, 7.3, 9.2, z + v * 1.1 - .08, z + v * 1.1 + .08, { ...dark, hit: false }); }
  paints.push({ x0, x1, z0, z1, y: .02, layer: L.walk, tint: [.8, .8, .8] }, { x0: 329, x1: x0, z0: J.gate[1] - 3, z1: J.gate[1] + 3, y: .02, layer: L.asphalt });
}
