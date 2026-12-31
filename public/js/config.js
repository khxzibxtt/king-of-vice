// All the numbers you can tune, plus the seats, doors and trunks of every vehicle. The game and the server read this same file.
// Metres. In a vehicle: +x is its left side, +z is the front, y is the height above the road.
export const TYPES = ['bmw', 'ferrari', 'truck', 'plane', 'sonata', 'lexus', 'monster', 'police', 'f1', 'cyber', 'tank', 'jet', 'bike', 'dirt', 'boat', 'heli', 'fortuner', 'pickup', 'gtr', 'airliner', 'carrier', 'cruiser', 'sub', 'sled', 'magnet', 'bus', 'ambulance', 'fire', 'garbage', 'tow', 'tractor']; // only ever add at the end: the place in this list travels over the internet

/* homes you can buy. cars: how many places the garage has (tunable: the building grows with it; the Beach House always has 5). The place in this list travels over the internet */
export const HOMES = [
  { id: 'house', name: 'Beach House', area: 'South Beach', price: 75000, cars: 5 },
  { id: 'flat', name: 'City Apartment', area: 'Midtown', price: 25000, cars: 2 },
  { id: 'town', name: 'Brick Townhouse', area: 'West Side', price: 50000, cars: 4 },
  { id: 'coast', name: 'Village House', area: 'East Island', price: 140000, cars: 6 },
  { id: 'lux', name: 'Luxury Villa', area: 'North Hills', price: 400000, cars: 10 },
];

/* the phone's camera. side: longest side of a photo in pixels, max: photos kept on the device */
export const PHOTO = { side: 1920, quality: .9, max: 60, zoom: 8, selfieZoom: 3 };

/* standing, crouching, lying down. tall: how much room you need, eye: height of the eyes, walk and run in m/s, sway: how much a scope moves, loud: your footsteps */
export const STANCE = [{ tall: 1.75, eye: 1.52, walk: 3.6, run: 8.2, sway: 1, loud: 1 }, { tall: 1.2, eye: 1.04, walk: 1.9, run: 3.2, sway: .5, loud: .4 }, { tall: .44, eye: .36, walk: .95, run: 1.35, sway: .14, loud: .15 }];
/* free height under a vehicle: when you lie down and fit, you can crawl under it */
export const UNDER = { lexus: .45, cruiser: .45, fortuner: .48, pickup: .48, truck: .72, monster: 1.25, heli: .9, magnet: .9, plane: 1, airliner: 1.2, carrier: .55 };

export const TUNE = {
  /* getting in and out */
  near: 2.6,          // how far from a door you can stand to use it
  reach: 9,           // the server refuses a seat when you are farther than this from the vehicle's edge
  boardSpeed: 3.5,    // m/s: faster than this nobody gets in
  leaveSpeed: 9,      // m/s: faster than this nobody gets out
  walk: 3.4,          // m/s on the way to the door
  grab: .2, open: .32, enter: .5, close: .34, // seconds for each part of getting in
  hold: 4000,         // ms the server keeps a driver's seat for someone who is still getting in
  back: 60000,        // ms your seat waits for you after the connection drops
  /* looking around while seated */
  headHz: 12, headYaw: 1.3, headPitch: .6, // times a second, and the limits of a neck in radians
  /* trunks and cargo */
  trunkNear: 3.2, trunkSpeed: 3, // m/s: faster than this a trunk cannot be opened or closed
  grip: 5.5,          // m/s²: harder acceleration than this makes loose cargo slide
  lip: 3.5,           // extra push needed to get over the edge of a trunk that opens at the top
  fallGap: 350,       // ms between two things falling out of one car
  floats: 4, sinkOut: 8, sinkAway: 16, // seconds in deep water: it floats this long, then you are pushed out, then the wreck is taken away
  tagFar: 90, // metres: names of players farther away are not shown
  carry: .62,         // how fast you still walk with something heavy in your arms
  rattle: 12, slam: 24, bonnetCost: 2500, // m/s: an open hood shakes, is thrown wide, then flies away at slam speed; a new bonnet at a repair shop costs bonnetCost
  popHit: 11,         // m/s: a crash this hard can make a hood or trunk jump open
  drops: 200, dropLife: 300000, // things lying on the ground in one room, and how long they stay (ms)
};

/* ---------- cargo: name, half size, weight class ---------- */
export const CARGO = [null,
  { id: 'tire', name: 'Spare tire', half: [.3, .1, .3] }, { id: 'can', name: 'Jerrycan', half: [.09, .22, .16] }, { id: 'duffel', name: 'Duffel bag', half: [.3, .15, .16] },
  { id: 'loot', name: 'Vault loot', half: [.24, .13, .18] }, { id: 'gun', name: 'Gun case', half: [.42, .07, .15] }, { id: 'ammo', name: 'Ammo crate', half: [.24, .14, .16] }, { id: 'empty', name: 'Empty can', half: [.09, .22, .16] }, { id: 'ore', name: 'Gold ore', half: [.24, .2, .24] }, { id: 'trash', name: 'Garbage bag', half: [.24, .26, .24] }];
export const [, TIRE, CAN, DUFFEL, LOOT, GUN, AMMO, EMPTY, ORE, TRASH] = CARGO.map((_, n) => n);
/* the petrol can. tank: how much of a tank one can fills, time: seconds to pour it, price: a full one, near: metres from the fuel cap */
export const POUR = { tank: .4, time: 6, price: 40, near: 1.9 };
/* landing gear. up: metres above the ground where it folds away by itself, down: where it comes out again when you sink, time: seconds */
/* the fighter jet. lod: metres where it becomes simpler, missiles: always six under the wings, back: seconds until a new one hangs there */
export const JET = { lod: [60, 230], back: 3.5 };
export const GEAR = { up: 14, down: 34, time: 1.5 };

/* ---------- seats ---------- role, at: where the eyes are, door: number in DOORS (-1: just climbs on), shoot: may use a gun from here (used by the drive-by shooting) */
const seat = (role, x, y, z, door = -1, shoot = true, yaw = 0) => ({ role, at: [x, y, z], door, shoot, yaw }); // yaw: which way the seat faces, seen from the front of the vehicle
const four = (x, y, z, rx, ry, rz) => [seat('driver', x, y, z, 0, false), seat('passenger', -x, y, z, 1), seat('passenger', rx, ry, rz, 2), seat('passenger', -rx, ry, rz, 3)];
const five = (x, y, z, rx, ry, rz) => [...four(x, y, z, rx, ry, rz), seat('passenger', 0, ry, rz + .02, 3, false)];
export const SEATS = {
  bmw: four(.37, 1.115, -.3, .36, 1.07, -1.02).map((s, k) => (k > 1 ? { ...s, door: k - 2 } : s)), // two doors: the back is reached through the front ones
  ferrari: four(.345, 1.05, -.2).slice(0, 2), sonata: five(.37, 1.165, -.14, .43, 1.13, -.9), lexus: five(.37, 1.515, -.02, .46, 1.48, -.76), fortuner: five(.37, 1.395, -.21, .43, 1.36, -.92), truck: five(.37, 2.175, 2.42, .42, 2.14, 1.62), cyber: five(.37, 1.355, -.04, .43, 1.31, -.82),
  f1: [seat('driver', 0, .8, 0, -1, false)], jet: [seat('pilot', 0, 2.4, 2, -1, false)], tank: [seat('driver', 0, 1.5, 1, -1, false), seat('gunner', 0, 1.9, -.3, -1, false)],
  plane: [seat('pilot', .32, 1.97, 2.52, -1, false), seat('co-pilot', -.32, 1.97, 2.52, -1, false)],
  heli: [seat('pilot', .4, 1.68, .55, 0, false), seat('co-pilot', -.4, 1.68, .55, 1), seat('passenger', .4, 1.66, -.7, 2), seat('passenger', -.4, 1.66, -.7, 3)],
  bike: [seat('driver', 0, 1.4, 0, -1, false), seat('passenger', 0, 1.6, -.4)], dirt: [seat('driver', 0, 1.5, 0, -1, false), seat('passenger', 0, 1.7, -.4)], sled: [seat('driver', 0, 1.12, -.3, -1, false), seat('passenger', 0, 1.2, -.7)],
  sub: [seat('pilot', .42, 1.74, 2.3, -1, false), seat('co-pilot', -.42, 1.74, 2.3, -1, false), seat('passenger', .42, 1.96, 1.05, -1, false), seat('passenger', -.42, 1.96, 1.05, -1, false)],
  boat: [seat('driver', .42, 1.46, -.12, -1, false), seat('passenger', -.42, 1.46, -.12), seat('bench', .55, 1.3, -1.72), seat('bench', -.55, 1.3, -1.72), seat('bench', 0, 1.3, -1.72)],
};
SEATS.gtr = SEATS.bmw.map((s) => ({ ...s }));
SEATS.pickup = [...five(.37, 1.395, .015, .43, 1.36, -.695), ...[1, -1].map((s) => ({ ...seat('bed', s * .27, 1.62, -1.4, -1, true, Math.PI), feet: .82 })), ...[1, -1].map((s) => ({ ...seat('gate', s * .3, 1.5, -2.88, -1, true, Math.PI), feet: 1.1, ahead: .47 }))]; // two on the bench in the bed, facing backwards, and two on the open tailgate with their legs over the edge
export const needsOpen = (role) => role === 'bay' || role === 'gate'; // these seats are only there while the back is open
SEATS.truck.push(...[.55, -.35].flatMap((z) => [1, -1].map((s) => ({ ...seat('bay', s * .84, 2.1, z, -1, true, -s * Math.PI / 2), feet: .94 })))); // two benches in the back of the truck, facing each other
/* the passenger plane: two pilots, three rows of four and two more behind them */
SEATS.airliner = [seat('pilot', .32, 2.95, 7.62, -1, false), seat('co-pilot', -.32, 2.95, 7.62, -1, false), ...[4.6, 3.4, 2.2, 1].flatMap((z, r) => (r < 3 ? [1.05, -1.05, .58, -.58] : [1.05, -1.05]).map((x) => seat('passenger', x, 2.92, z - .08, -1, false)))];
SEATS.police = SEATS.sonata; SEATS.cruiser = [...SEATS.lexus.map((s) => ({ ...s })), ...[.2, -.45, -1.1, -1.75].flatMap((z) => [1, -1].map((s) => ({ ...seat('roof', s * .5, 2.62, z, -1, true, s * Math.PI / 2), feet: 1.1, ahead: .47 }))), ...[.1, -.75, -1.6].map((z) => ({ ...seat('roof', 0, 2.62, z), feet: .74, ahead: .6 }))]; /* never full: as many seats as a room has players (MAX_ROOM in server.mjs). Five inside, the others on the roof */ SEATS.monster = SEATS.lexus.map((s) => ({ ...s, at: [s.at[0], s.at[1] + .8, s.at[2]] }));

/* ---------- doors ---------- line: the edge of the door seen from the side, as [z, y]. hinge: the z it turns around, handle: [z, y], max: how far it opens, t: how thick the part that moves is */
const door = (side, line, hinge, handle, o = {}) => ({ side, line, hinge, handle, max: 1.08, t: .17, kind: 'hinge', ...o });
const pair = (...a) => [door(1, ...a), door(-1, ...a)], up = (d, h) => ({ ...d, line: d.line.map(([z, y]) => [z, y + h]), handle: [d.handle[0], d.handle[1] + h] });
/* the car carrier. z is measured from its middle. deck: height of the lower and the upper deck, ramp: how long the ramp is for each, slots: where the middle of a car stands (the same on both decks), swing: seconds the ramp needs, winch: metres from the ramp a parked car can be pulled from, keep: minutes an empty carrier stays in the world, most: how many in one room */
const TOO_BIG = ['truck', 'plane', 'monster', 'tank', 'jet', 'boat', 'sub', 'heli', 'magnet', 'airliner', 'carrier', 'bus', 'ambulance', 'fire', 'garbage', 'tractor'];
export const HAUL = { back: -10, front: 7.4, deck: [0, 1.05, 3.05], ramp: [0, 5.2, 11], slots: [4.55, -1.15, -6.85], swing: 1.6, winch: 12, keep: 20, most: 3, fits: (type) => !!type && !TOO_BIG.includes(type) };
export const DOORS = {
  bmw: pair([[.71, .9], [.725, .75], [.7, .5], [.655, .27], [.6, .252], [-.44, .252], [-.52, .3], [-.61, .46], [-.665, .62], [-.68, .8], [-.63, .99], [-.578, 1.02], [-.65, 1.312], [-.35, 1.314], [-.1, 1.286], [.1, 1.233], [.34, 1.131], [.6, 1.005]], .7, [-.5, .82]),
  ferrari: pair([[.735, .3], [.745, .5], [.735, .7], [.6, .775], [.36, .84], [0, .865], [-.45, .925], [-.52, .9], [-.505, .76], [-.46, .55], [-.425, .37], [-.32, .285], [-.1, .265], [.7, .265]], .72, [-.4, .7], { max: 1.0 }),
  sonata: [...pair([[.86, .94], [.875, .75], [.855, .5], [.81, .3], [.76, .268], [-.23, .268], [-.268, .3], [-.283, .6], [-.288, .9], [-.3, 1.03], [-.352, 1.4], [-.3, 1.4], [-.1, 1.38], [.1, 1.336], [.3, 1.256], [.5, 1.16], [.66, 1.078], [.8, 1.005]], .84, [-.14, .84]),
    ...pair([[-.268, .3], [-.283, .6], [-.288, .9], [-.3, 1.03], [-.352, 1.4], [-.55, 1.402], [-.8, 1.378], [-1.045, 1.322], [-1.02, 1.09], [-1.07, .95], [-1.04, .8], [-.97, .66], [-.9, .48], [-.865, .32], [-.82, .268], [-.25, .268]], -.31, [-.94, .87], { max: 1 })],
  lexus: [...pair([[.985, 1.25], [1.0, 1.0], [.985, .76], [.955, .56], [.9, .452], [-.018, .455], [-.03, .6], [-.045, 1.0], [-.05, 1.29], [-.098, 1.748], [-.03, 1.737], [.095, 1.711], [.215, 1.654], [.335, 1.574], [.46, 1.479], [.575, 1.39], [.66, 1.33], [.87, 1.285]], .97, [.1, 1.14]),
    ...pair([[-.018, .455], [-.03, .6], [-.045, 1.0], [-.05, 1.29], [-.098, 1.748], [-.5, 1.75], [-1.075, 1.746], [-1.045, 1.28], [-1.03, 1.03], [-.985, .905], [-.89, .8], [-.805, .665], [-.752, .53], [-.7, .455]], -.06, [-.9, 1.14], { max: 1 })],
  fortuner: [...pair([[.78, 1.15], [.8, .95], [.795, .74], [.775, .56], [.74, .478], [-.219, .478], [-.225, .6], [-.24, .95], [-.245, 1.2], [-.276, 1.624], [-.2, 1.62], [-.07, 1.584], [.04, 1.528], [.16, 1.452], [.28, 1.37], [.4, 1.286], [.485, 1.23], [.66, 1.19]], .77, [-.09, 1.04]),
    ...pair([[-.219, .478], [-.225, .6], [-.24, .95], [-.245, 1.2], [-.276, 1.624], [-.55, 1.64], [-1.05, 1.64], [-1.27, 1.622], [-1.36, 1.56], [-1.445, 1.36], [-1.455, 1.25], [-1.42, 1.196], [-1.27, 1.19], [-1.22, 1.0], [-1.12, .925], [-.99, .865], [-.875, .77], [-.79, .64], [-.74, .52], [-.7, .478]], -.26, [-1.08, 1.04], { max: 1 })],
  cyber: [...pair([[1.2, .5], [1.21, 1.0], [1.5, 1.07], [1.66, 1.12], [1.3, 1.32], [.42, 1.7], [.02, 1.655], [.02, .5]], 1.18, [.15, .98]), ...pair([[.02, .5], [.02, 1.655], [-1.2, 1.462], [-1.46, 1.19], [-1.16, 1.1], [-1.19, .5]], 0, [-1.02, 1.01], { max: 1 })],
  truck: pair([[1.72, .72], [1.72, 2.56], [2.96, 2.56], [3.42, 1.9], [3.5, 1.7], [3.48, .95], [3.02, .95], [2.86, 1.06], [2.45, 1.1], [2.05, 1.0], [1.94, .72]], 3.46, [1.95, 1.62]),
  heli: [...pair([[1.12, .98], [1.1, 1.85], [.92, 2.03], [.4, 2.07], [-.005, 2.075], [-.005, .97], [.3, .955], [1.0, .955]], 1.1, [.12, 1.15], { max: 1.2, t: .3 }), ...pair([[-.005, 2.075], [-.005, .97], [-.85, .97], [-.94, 1.05], [-.95, 1.75], [-.72, 2.04], [-.3, 2.075]], 0, [-.12, 1.15], { kind: 'slide', t: .3 })],
};
const slide = (line, d) => line.map(([z, y]) => [z + d, y]);
DOORS.gtr = pair([[.735, .92], [.75, .75], [.725, .5], [.68, .29], [.62, .262], [-.44, .262], [-.52, .31], [-.61, .46], [-.665, .62], [-.685, .8], [-.63, 1.0], [-.585, 1.03], [-.658, 1.318], [-.45, 1.319], [-.18, 1.305], [.02, 1.276], [.22, 1.216], [.45, 1.12], [.6, 1.035]], .725, [-.48, .87]);
DOORS.pickup = [...DOORS.fortuner.slice(0, 2).map((d) => ({ ...d, line: slide(d.line, .225), hinge: d.hinge + .225, handle: [d.handle[0] + .225, d.handle[1]] })), ...pair(slide([[-.219, .478], [-.225, .6], [-.24, .95], [-.245, 1.2], [-.276, 1.624], [-.55, 1.64], [-.92, 1.64], [-1.06, 1.62], [-1.14, 1.56], [-1.215, 1.36], [-1.245, 1.2], [-1.245, 1], [-1.235, .8], [-1.225, .55], [-1.2, .478]], .225), -.035, [-.855, 1.04], { max: 1 })];
DOORS.police = DOORS.sonata; DOORS.cruiser = DOORS.lexus.map((d) => ({ ...d })); DOORS.monster = DOORS.lexus.map((d) => up(d, .8));
SEATS.truck = SEATS.truck.map((s, k) => (k > 1 ? { ...s, door: k % 2 ? 1 : 0 } : s));
export const CAB = 6.3; // the carrier has the cab of the truck, this much farther in front
SEATS.carrier = SEATS.truck.slice(0, 5).map((s) => ({ ...s, at: [s.at[0], s.at[1], s.at[2] + CAB] })); DOORS.carrier = DOORS.truck.map((d) => ({ ...d, line: slide(d.line, CAB), hinge: d.hinge + CAB, handle: [d.handle[0] + CAB, d.handle[1]] }));

/* ---------- trunks ---------- kind: lift (tailgate goes up), fold (tailgate folds down), bed (the same, but open at the top), barn (two doors), lid (ordinary boot lid)
   cut: the shapes that move. view 'rear': [x, y] seen from behind, 'top': [x, z] seen from above, with the part of the car it may touch. box: half width, floor, top, back, front of the space inside. max: things that fit. load: what a new one carries */
const mir = (l) => [...l, ...[...l].reverse().map(([a, b]) => [-a, b])];
export const TRUNKS = {
  bmw: { kind: 'lid', cut: [{ view: 'top', line: mir([[.645, -1.7], [.61, -2.1], [.56, -2.6]]), lo: .85 }, { view: 'rear', line: mir([[.555, 1.3], [.555, .74], [.52, .676]]), z: -2 }], hinge: [1.03, -1.72], open: 1.15, box: [.5, .36, .86, -2.24, -1.62], max: 4, load: [TIRE, CAN] },
  ferrari: { kind: 'lid', front: true, cut: [{ view: 'top', line: mir([[.6, 1.22], [.6, 1.5], [.5, 1.8], [.36, 2.02], [.2, 2.08]]), lo: .55 }], hinge: [.78, 1.22], open: -.95, box: [.4, .3, .6, 1.3, 1.9], max: 2, load: [DUFFEL] },
  sonata: { kind: 'lid', cut: [{ view: 'top', line: mir([[.67, -1.87], [.655, -2.1], [.62, -2.6]]), lo: .88 }, { view: 'rear', line: mir([[.62, 1.3], [.62, .95], [.6, .8], [.52, .682]]), z: -2 }], hinge: [1.06, -1.89], open: 1.15, box: [.52, .36, .88, -2.24, -1.6], max: 5, load: [TIRE, CAN] },
  lexus: { kind: 'lift', cut: [{ view: 'rear', line: mir([[.69, .805], [.7, 1.0], [.79, 1.25], [.68, 1.8]]), z: -1.9 }], hinge: [1.8, -2.18], open: 1.45, box: [.66, .72, 1.12, -2.42, -1.25], max: 8, load: [TIRE, CAN, AMMO] },
  fortuner: { kind: 'lift', cut: [{ view: 'rear', line: mir([[.62, .592], [.7, .66], [.705, .85], [.71, 1.0], [.755, 1.18], [.64, 1.66]]), z: -1.7 }], hinge: [1.66, -2.12], open: 1.45, box: [.62, .62, 1.02, -2.28, -1.25], max: 8, load: [TIRE, CAN, DUFFEL] },
  cyber: { kind: 'fold', cut: [{ view: 'rear', line: mir([[.9, .69], [.96, 1.14]]), z: -2.6 }], hinge: [.7, -2.84], open: -1.5, box: [.72, .7, 1.1, -2.8, -1.5], max: 8, load: [TIRE, GUN, AMMO] },
  truck: { kind: 'barn', cut: [{ view: 'rear', line: [[0, 1.03], [1.17, 1.03], [1.17, 3.2], [0, 3.2]], z: -3.62 }, { view: 'rear', line: [[-1.17, 1.03], [0, 1.03], [0, 3.2], [-1.17, 3.2]], z: -3.62 }], hinge: [1.17, -3.7], open: 1.9, box: [1.12, 1.06, 3.1, -3.66, 1.1], put: [1.12, 1.06, 3.1, -3.66, -.9], benches: [-.8, 1], max: 14, load: [TIRE, CAN, DUFFEL, DUFFEL, AMMO, GUN] },
};
TRUNKS.gtr = { kind: 'lid', cut: [{ view: 'top', line: mir([[.75, -1.86], [.768, -2.1], [.775, -2.6]]), lo: .85 }, { view: 'rear', line: mir([[.778, 1.3], [.778, .71], [.75, .69]]), z: -2 }], hinge: [1.06, -1.88], open: 1.1, box: [.75, .36, .86, -2.26, -1.74], max: 4, load: [TIRE, CAN] };
TRUNKS.pickup = { kind: 'bed', cut: [{ view: 'rear', line: mir([[.665, .6], [.665, 1.3]]), z: -2.4 }], hinge: [.68, -2.6], open: -1.5, box: [.5, .71, 1.1, -2.4, -1.62], put: [.62, .71, 1.1, -2.57, -1.9], edge: [.73, .7], max: 6, load: [TIRE, CAN, DUFFEL] };
TRUNKS.police = { ...TRUNKS.sonata, load: [TIRE, GUN, AMMO] }; TRUNKS.cruiser = { ...TRUNKS.lexus, max: Infinity, show: 8 }; /* never full. show: how many you see */ TRUNKS.monster = { ...TRUNKS.lexus, cut: TRUNKS.lexus.cut.map((c) => ({ ...c, line: c.line.map(([x, y]) => [x, y + .8]) })), hinge: [2.6, -2.18], box: [.66, 1.52, 1.92, -2.42, -1.25] };

/* half width and half length of every vehicle, for the server's distance checks */
export const SIZE = { magnet: [1.05, 2.6], sub: [1.35, 4.2], sled: [.4, 1], bmw: [.92, 2.33], cruiser: [.99, 2.54], ferrari: [.98, 2.26], truck: [1.22, 3.7], plane: [1.6, 5.2], sonata: [.92, 2.41], lexus: [.99, 2.54], monster: [1.3, 2.54], police: [.92, 2.41], f1: [.96, 2.68], cyber: [1.02, 2.86], tank: [1.76, 3.35], jet: [1.6, 5.4], bike: [.36, 1.02], dirt: [.38, 1.05], boat: [1.1, 3], heli: [1.05, 2.6], fortuner: [.93, 2.37], pickup: [.93, 2.62], gtr: [.95, 2.35], airliner: [1.6, 11.4], carrier: [1.4, 10] };

/* ---------- police and wanted level ---------- everything here is a starting value: change it and restart the server */
export const LAW = {
  crimes: { noise: .12, bump: .15, ram: .25, hurt: .35, copcar: .2, cop: .7, blast: .8, kill: .9, wreck: 1, shop: 1.2, alarm: .6, bank: 2 }, // how much "heat" each crime gives. The place in this list travels over the internet: only add at the end
  stars: [1, 2.6, 4.8, 7.6, 11],  // heat needed for star 1, 2, 3, 4, 5
  between: [0, 20, 30, 40, 50],   // seconds at least before star 1, 2, 3, 4, 5 can come: they always rise one at a time
  fresh: 8,                       // a new star needs a crime in the last so many seconds
  cool: .03,                      // heat that goes away every second while nobody wants you
  arrive: 14,                     // seconds the first cars get to reach you
  lose: 3, hide: [0, 9, 14, 20, 27, 35], // unseen for this long: the stars flash. Then so many more seconds until they are gone
  join: 120,                      // metres: friends this close to a chase share the same police
  server: 14,                     // police units in the whole room at the same time, never more
  gap: 2.5, refill: 8, again: 22, // seconds between two arriving units, after one lost you, after one was destroyed
  levels: [null, // cap: units for one crew, never more. mix: which ones. block: roadblocks of two cars
    { cap: 2, mix: { police: 2 } },
    { cap: 5, mix: { suv: 2, police: 1 }, block: 40 },
    { cap: 5, mix: { swat: 2, suv: 1 }, block: 32 },
    { cap: 5, mix: { tank: 1, swat: 2, suv: 1 } },
    { cap: 6, mix: { gunship: 1, tank: 1, army: 2, swat: 1 } }],
  units: { // hp, top: m/s, crew: officers inside, world: most of this kind in the whole room
    police: { hp: 250, top: 40, crew: 2 }, suv: { hp: 350, top: 43, crew: 2 }, swat: { hp: 700, top: 36, crew: 3 }, army: { hp: 650, top: 38, crew: 3 }, tank: { hp: 1750, top: 12, crew: 1, world: 2 }, gunship: { hp: 800, top: 34, crew: 2, world: 2 } },
  feet: [0, 1, 2, 4, 4, 4],       // officers on foot at the same time
  aim: { best: .5, far: 62, run: .055, cover: .45, react: .9, burst: 3, pause: 1.1, clip: 12, reload: 2.6 }, // best: chance close by. far: metres where it is zero. run: how much your speed helps you. react: seconds before the first shot
  shell: { warn: 1.9, reload: 7.5, r: 6, range: 110, off: 2.6 },   // the tank: seconds of warning, seconds between shots, size, how far, how many metres it misses by
  rocket: { warn: 2.2, reload: 9, r: 5, range: 130, off: 3.2 },    // the gunship
};
// the chance that a police bullet hits: worse from far away, when you move fast, and when something covers half of you
export const odds = (d, speed, covered) => { const a = LAW.aim; return Math.max(0, a.best * (1 - d / a.far)) / (1 + speed * a.run) * (covered ? a.cover : 1); };

/* a helicopter's cabin floor: nothing to open, you just put things in */
TRUNKS.heli = { kind: 'open', cut: [], hinge: [0, 0], open: 0, box: [.62, .98, 1.6, -1.55, -1.02], max: 3, load: [] };
export const isOpen = (type, o) => /^(open|bed)$/.test(TRUNKS[type]?.kind) || !!(o & 1); // o: 1 trunk open, 2 hood open

/* ---------- hoods and engines ---------- cut, hinge and open as with the trunks. Seen from the 'front' (a truck's nose): [x, y]. rear: the engine sits behind the seats. at: where the engine stands, engine: which one (engine.js) */
export const HOODS = {
  bmw: { name: '3.0 L twin turbo, 6 in line', engine: 'i6', cut: { view: 'top', line: mir([[.755, .925], [.75, 1.35], [.725, 1.68], [.64, 1.88], [.47, 2.02], [.24, 2.09]]), lo: .74 }, hinge: [.985, .95], open: -.95, at: [0, .3, 1.42], deep: .3 },
  sonata: { name: '2.5 L, 4 cylinders', engine: 'i4', cut: { view: 'top', line: mir([[.775, 1.105], [.77, 1.4], [.72, 1.72], [.6, 1.93], [.42, 2.1], [.2, 2.13]]), lo: .72 }, hinge: [1.0, 1.13], open: -.95, at: [0, .32, 1.56], deep: .3 },
  lexus: { name: '5.7 L V8', engine: 'v8', cut: { view: 'top', line: mir([[.8, 1.19], [.795, 1.6], [.755, 1.88], [.66, 2.1], [.55, 2.28], [.46, 2.33]]), lo: 1.0 }, hinge: [1.265, 1.22], open: -.95, at: [0, .52, 1.7], deep: .46 },
  fortuner: { name: '4.0 L V6', engine: 'v6', cut: { view: 'top', line: mir([[.735, .985], [.735, 1.35], [.715, 1.62], [.64, 1.88], [.53, 2.06], [.45, 2.1]]), lo: .92 }, hinge: [1.155, 1.01], open: -.95, at: [0, .46, 1.5], deep: .42 },
  ferrari: { name: '4.5 L V8, behind the seats', engine: 'v8r', rear: true, cut: { view: 'top', line: mir([[.44, -1.29], [.53, -1.36], [.56, -1.5], [.56, -1.78], [.5, -1.93], [.3, -2.02]]), lo: .82 }, hinge: [1.0, -1.3], open: .95, at: [0, .34, -1.64], deep: .34 },
  cyber: { name: 'Electric, front motor', engine: 'ev', cut: { view: 'top', line: mir([[.8, 1.74], [.9, 2.7]]), lo: .97 }, hinge: [1.31, 1.76], open: -.85, at: [0, .55, 2.2], deep: .5 },
  truck: { name: '6.7 L diesel, 6 in line', engine: 'diesel', cut: { view: 'front', line: mir([[.67, .985], [.67, 1.49], [1.06, 1.52], [1.06, 1.86]]), z: 3.2 }, hinge: [1.86, 3.45], open: -1.5, at: [0, .86, 2.98], deep: 0 },
};
HOODS.gtr = { name: '3.8 L twin turbo V6', engine: 'v6', cut: { view: 'top', line: mir([[.765, .955], [.76, 1.3], [.735, 1.62], [.66, 1.88], [.6, 2.06], [.43, 2.165]]), lo: .74 }, hinge: [.99, .97], open: -.95, at: [0, .3, 1.42], deep: .3 };
HOODS.pickup = { ...HOODS.fortuner, name: '2.8 L turbo diesel, 4 cylinders', engine: 'i4', cut: { ...HOODS.fortuner.cut, line: HOODS.fortuner.cut.line.map(([x, z]) => [x, z + .225]) }, hinge: [1.155, 1.235], at: [0, .46, 1.725] };
HOODS.police = { ...HOODS.sonata, name: '3.3 L turbo, police version' }; HOODS.cruiser = { ...HOODS.lexus }; HOODS.monster = { ...HOODS.lexus, name: '7.0 L V8, supercharged', cut: { ...HOODS.lexus.cut, lo: 1.8 }, hinge: [2.065, 1.22], at: [0, 1.32, 1.7], deep: 1.26 };
/* working on cars. tyre, battery, engine: percent lost per kilometre. mended: how good a repaired part is. weak: how much power a completely worn engine loses */
export const WORK = { tyre: 1, battery: .6, engine: .5, mended: 92, weak: .3 };
export const lidEnd = (type, hood) => { const h = HOODS[type], t = TRUNKS[type]; if (!hood) return t ? (t.front ? t.box[4] + .35 : t.box[3] - .1) : null; if (!h) return null; return h.cut.view === 'front' ? 3.6 : h.rear ? h.cut.line.reduce((a, q) => Math.min(a, q[1]), 0) - .25 : h.cut.line.reduce((a, q) => Math.max(a, q[1]), 0) + .2; }; // the z where you stand to use it

/* ---------- cash in bags ---------- */
export const CASH = { pocket: 12000, // dollars you can carry in your pockets out of one robbery. Everything above it becomes a duffel bag
  most: 40000, // in one bag
  bags: 60, every: 600000, // bags one player can fill in this many ms. Far more than the vault holds: it only stops cheaters
  near: 90, // a vehicle with an endless trunk (the Land Cruiser) this many metres away gets the bags by itself
  drop: { x: -200, z: -165.2, r: 7, name: 'the safe house' }, share: 30 }; // where bags become money. Everybody within 'share' metres gets an equal part

/* ---------- shops, food and what is in your bag ---------- */
export const ITEMS = { // shop: where it is sold. heal: health, energy: seconds that you run faster, cook: only good for cooking, part: which parts of a car it replaces (see mechanic.js), c: its colour on the shelf
  bread: { name: 'Bread', price: 4, shop: 'mart', cook: 1, c: [.82, .56, .28] }, egg: { name: 'Eggs', price: 5, shop: 'mart', cook: 1, c: [.95, .9, .8] }, cheese: { name: 'Cheese', price: 7, shop: 'mart', cook: 1, c: [1, .78, .2] }, tomato: { name: 'Tomatoes', price: 5, shop: 'mart', cook: 1, c: [.88, .14, .1] }, meat: { name: 'Meat', price: 14, shop: 'mart', cook: 1, c: [.7, .2, .2] }, pasta: { name: 'Pasta', price: 6, shop: 'mart', cook: 1, c: [.95, .8, .4] }, rice: { name: 'Rice', price: 6, shop: 'mart', cook: 1, c: [.92, .92, .88] }, pepper: { name: 'Peppers', price: 4, shop: 'mart', cook: 1, c: [.2, .62, .2] },
  apple: { name: 'Apple', price: 3, shop: 'mart', heal: 10, energy: 20, c: [.8, .1, .12] }, crisps: { name: 'Crisps', price: 4, shop: 'mart', heal: 8, energy: 25, c: [.95, .45, .1] }, water: { name: 'Water', price: 2, shop: 'mart', heal: 5, energy: 45, drink: 1, c: [.35, .7, .95] }, cola: { name: 'Cola', price: 3, shop: 'mart', heal: 3, energy: 70, drink: 1, c: [.75, .06, .1] }, volt: { name: 'Volt energy drink', price: 9, shop: 'mart', heal: 0, energy: 180, drink: 1, c: [.1, .8, .45] },
  medkit: { name: 'First aid kit', price: 250, shop: 'guns', heal: 100, c: [.95, .95, .95] }, vest: { name: 'Bulletproof vest', price: 900, shop: 'guns', armour: 60, c: [.2, .24, .2] },
  tyre: { name: 'New wheel', price: 200, shop: 'parts', part: 'wheel', c: [.08, .08, .09] }, cell: { name: 'Battery', price: 140, shop: 'parts', part: 'battery', c: [.12, .2, .5] }, motor: { name: 'Rebuilt engine', price: 2000, shop: 'parts', part: 'engine', c: [.6, .62, .66] }, bumper: { name: 'Bumper', price: 480, shop: 'parts', part: 'bumper', c: [.3, .32, .36] }, door: { name: 'Car door', price: 560, shop: 'parts', part: 'door', c: [.7, .72, .76] }, kit: { name: 'Repair kit', price: 400, shop: 'parts', fix: 1, c: [.85, .1, .08] },
};
export const DISHES = [ // what you can cook. The better you hit the green field, the more health it gives
  { id: 'toast', name: 'Cheese toast', needs: ['bread', 'cheese'], heal: 40, energy: 90 }, { id: 'omelette', name: 'Omelette', needs: ['egg', 'cheese', 'pepper'], heal: 60, energy: 120 }, { id: 'burger', name: 'Burger', needs: ['bread', 'meat', 'tomato'], heal: 80, energy: 150 }, { id: 'spaghetti', name: 'Spaghetti', needs: ['pasta', 'tomato', 'cheese'], heal: 70, energy: 200 }, { id: 'friedrice', name: 'Fried rice', needs: ['rice', 'egg', 'pepper'], heal: 65, energy: 180 }, { id: 'steak', name: 'Steak with peppers', needs: ['meat', 'pepper'], heal: 100, energy: 160 }];
for (const d of DISHES) ITEMS[d.id] = { name: d.name, price: 24, heal: d.heal, energy: d.energy, dish: 1, c: [.8, .5, .2] };
export const OUTFITS = [ // ready clothes from the clothes shop: the choices of wardrobe.js that change
  { id: 'fitbiz', name: 'Business suit', price: 1200, wear: { top: 7, topc: 1, print: 0, pants: 3, pantsc: 1, shoes: 3, shoec: 1, hat: 0, glasses: 0, extra: 2 } }, { id: 'fittac', name: 'Tactical gear', price: 2500, wear: { top: 5, topc: 7, print: 5, pants: 1, pantsc: 7, shoes: 2, shoec: 1, hat: 7, hatc: 7, glasses: 5, extra: 3, extrac: 7 } }, { id: 'fitrace', name: 'Racing driver', price: 900, wear: { top: 5, topc: 3, print: 1, pants: 2, pantsc: 1, shoes: 1, shoec: 0, hat: 7, hatc: 3, glasses: 0, extra: 0 } }, { id: 'fitstreet', name: 'Street style', price: 600, wear: { top: 3, topc: 1, print: 7, pants: 1, pantsc: 2, shoes: 0, shoec: 0, hat: 2, hatc: 3, glasses: 3, extra: 1 } }, { id: 'fitbeach', name: 'Beach day', price: 300, wear: { top: 1, topc: 14, print: 8, pants: 4, pantsc: 5, shoes: 0, shoec: 0, hat: 4, hatc: 13, glasses: 3, extra: 0 } }, { id: 'fitwest', name: 'Cowboy', price: 800, wear: { top: 4, topc: 12, print: 6, pants: 0, pantsc: 9, shoes: 2, shoec: 12, hat: 5, hatc: 12, glasses: 0, extra: 4, extrac: 3 } }, { id: 'fitwinter', name: 'Winter coat', price: 700, wear: { top: 6, topc: 9, print: 0, pants: 0, pantsc: 1, shoes: 2, shoec: 1, hat: 3, hatc: 3, glasses: 0, extra: 4, extrac: 3 } }];
export const SELL = .5, BAG = { each: 20, vest: 60 }; // what a shop pays you back, how many of one thing you can carry, and how much a vest takes

/* ---------- missions and puzzles for two to four friends. The server runs them (team.mjs), team.js shows them ---------- */
export const BASE = { x0: -374, x1: -332, z0: -398, z1: -362, gate: [-384, -376], pads: [[-329.6, 0, -388.5], [-329.6, 0, -371.5]], terminals: [[-369.8, 0, -391], [-369.8, 0, -369]] }; // the walled base on the west beach
export const YARD = { cabin: [-335, 4, -302], bay: [-353, -285], reach: [-374, -339, -303, -278], cars: [[-370, -298, 'gtr'], [-361, -298, 'ferrari'], [-352, -298, 'sonata']] }; // the crane yard. reach: how far the hook goes
export const COURSE = { x0: -371, x1: -345, start: [-358, -122, Math.PI], end: [-358, -232, 7], rows: 9, first: -140, gap: 10, hole: 7.4, tower: [-338, 4, -180] }; // the obstacle course: rows of mines, each with one hole
export const TEAM = { most: 16 /* everybody in the room */, wait: 180, long: 1500, back: 60, touch: 1.9, tap: .38, hit: 220 }; // players, seconds to join, seconds for a whole mission, seconds to come back after losing the connection, metres from a switch, how far off a tap may be (s), most damage of one shot
/* ---------- prison: what happens after an arrest ---------- the rules: prison.mjs. Places: [x, z] */
export const JAIL = { x0: 336, x1: 368, z0: -222, z1: -180, high: 4.6, gate: [331, -200], cells: [[343, -218], [349, -218], [355, -218]],
  base: 30, star: 20, most: 150, // seconds: for every arrest, more for every star, and never more than this
  chore: { secs: 4, off: 12 }, chores: [[362.5, -214], [341, -190], [361, -192]], // work: how long, and how many seconds shorter the sentence gets
  fence: { x0: 349, x1: 354, in: [351.5, -181.9], out: [351.5, -178.1] }, box: [334.6, -188], // the fence in the south wall, and the power box of the camera on the outside
  reach: 2.2, quick: 6, slow: 14, power: 4, open: 90, dark: 60, // seconds: a friend cuts the fence, you cut it from the inside, the camera off, how long the hole stays, how long the camera stays dark
  turn: 9, blind: .1, seen: 10, loses: .4, // the camera: seconds for one swing, from where on it sees the fence, more seconds in prison when it sees you, how much of the cut is lost
  ram: 9, stars: 2, xp: 40, pay: 2000, keep: 600 }; // m/s that break the fence, stars after an escape, what a helper gets (once in 'keep' seconds), and how long a sentence waits when you leave the game

/* ---------- car auction ---------- the rules: auction.mjs, the stage and the page: auction.js. Every quarter of an hour, by the server's clock. color: place in PAINTS, engine: 3 is the race engine */
export const AUCTION = { every: 900, time: 75, warn: 60, late: 10, quiet: 120, most: 1e8, at: [28, 32], // seconds: from one to the next, how long it is open, announced before, a late bid leaves at least this, pause before the next one. The highest bid. Where the stage is
  lots: [{ type: 'ferrari', color: 5, start: 20000 }, { type: 'gtr', color: 13, start: 12000 }, { type: 'bmw', color: 14, start: 10000 }, { type: 'lexus', color: 9, start: 9000 }, { type: 'fortuner', color: 12, start: 8000 }, { type: 'ferrari', color: 4, start: 20000 }, { type: 'pickup', color: 1, start: 8000 }, { type: 'sonata', color: 3, start: 8000 }, { type: 'gtr', color: 0, start: 12000 }] };
export const lotAt = (n) => { const l = AUCTION.lots[n % AUCTION.lots.length]; return { engine: 3, name: 'Auction car', ...l }; }, stepOf = (sum) => Math.max(500, Math.ceil(sum * .05 / 100) * 100); // the next bid is at least 5% higher

/* ---------- drift contest ---------- the server measures it: drift.mjs. Angles in radians, speeds in m/s, lengths in metres */
export const DRIFT = { time: 60, rest: 5, away: 4, cars: ['bmw', 'ferrari', 'sonata', 'lexus', 'monster', 'police', 'f1', 'cyber', 'fortuner', 'pickup', 'gtr', 'cruiser', 'truck'], // seconds of a run, between two runs, outside the zone
  zones: [{ name: 'Airport', x0: -362, z0: 10, x1: -78, z1: 74 }, { name: 'Downtown', x0: -6, z0: -166, x1: 166, z1: 6 }, { name: 'Snow field', x0: 670, z0: -30, x1: 1050, z1: 90 }],
  least: .2, spin: 1.9, full: 1, slow: 6, fast: 45, fastest: 110, crash: 7, calm: 1.2, step: 25, most: 5, points: 6, // smallest and biggest angle that counts, angle for full points, lowest speed, speed for full points, faster is impossible, lost at once is a crash, seconds until a slide is over, metres for half a step more, most, points for a metre
  pay: 1.5, top: 9000, xp: 150, enough: 300, places: 5 }; // dollars for a point, most money and XP for a run, points to be paid, places on a board

/* ---------- fishing ---------- the rules: fish.mjs, the line: fishes.js. in: s shallow water, p from a pier or a boat, d deep water, only with a boat. when, rain: only then. kg: smallest and biggest. price: for one kg. power: how hard it fights */
export const FISH = { reach: [7, 10], least: .5, shallow: 3.5, deep: 14, high: 6, still: 2, wait: [4, 12], hook: 1.6, beat: 1.3, reel: .19, lose: .07, news: 3, // metres, metres deep, m/s of a boat, seconds until a bite and to react, seconds of a burst, how fast you reel in and lose it, from which rarity on everybody hears it
  rare: [{ name: 'Common', often: 60, xp: 10 }, { name: 'Uncommon', often: 24, xp: 20 }, { name: 'Rare', often: 9, xp: 40 }, { name: 'Epic', often: 2.4, xp: 100 }, { name: 'Legendary', often: .5, xp: 300 }],
  list: [{ name: 'Sardine', rare: 0, in: 'spd', kg: [.1, .4], price: 500, power: .2 }, { name: 'Mackerel', rare: 0, in: 'pd', kg: [.4, 1.6], price: 190, power: .3 }, { name: 'Sea bass', rare: 0, in: 'sp', kg: [.8, 5], price: 90, power: .4 }, { name: 'Crab', rare: 0, in: 's', when: 'night', kg: [.3, 2], price: 160, power: .15 },
    { name: 'Snapper', rare: 1, in: 'pd', when: 'day', kg: [2, 9], price: 110, power: .5 }, { name: 'Squid', rare: 1, in: 'pd', when: 'night', kg: [1, 8], price: 130, power: .45 }, { name: 'Flounder', rare: 1, in: 's', kg: [1, 6], price: 140, power: .4 }, { name: 'Barracuda', rare: 2, in: 'pd', kg: [6, 28], price: 100, power: .65 },
    { name: 'Eel', rare: 2, in: 'sp', rain: 1, kg: [2, 12], price: 210, power: .6 }, { name: 'Tuna', rare: 2, in: 'd', kg: [30, 180], price: 30, power: .7 }, { name: 'Marlin', rare: 3, in: 'd', when: 'day', kg: [90, 420], price: 34, power: .82 }, { name: 'Ghost ray', rare: 3, in: 'pd', when: 'night', kg: [15, 70], price: 170, power: .78 },
    { name: 'Golden koi', rare: 4, in: 's', kg: [3, 14], price: 2600, power: .8 }, { name: 'Storm shark', rare: 4, in: 'pd', rain: 1, kg: [180, 700], price: 75, power: .9 }, { name: 'Coelacanth', rare: 4, in: 'd', kg: [40, 95], price: 620, power: .88 }] };

/* ---------- spy photos ---------- the target walks round a block. The rules: spy.mjs, the route and the points: target.js */
export const SPY = { names: ['the banker', 'the lawyer', 'the smuggler', 'the thief'], looks: ['suit', 'suit', 'guard', 'guard'], near: 60, far: 260, // how far away the target may be when you start (m)
  walk: { go: 14, stand: 7, speed: 1.35, off: -2, bend: 1.5, look: 1.9 }, // seconds walking and standing, m/s, place on the pavement, how far they turn their head
  see: 24, cone: .7, hear: 11, quiet: 4.4, touch: 1.6, quick: .55, noise: .7, calm: .07, // metres they see, half of the angle, metres they hear, m/s that make noise, too close, how fast they get suspicious and calm down
  best: 26, enough: 45, tries: 4, lens: 8, pay: 60, xp: 50, rest: 60, crouch: [17, 18], lie: [19, 20] }; // metres for all distance points, points you need, photos, most zoom, dollars for a point, seconds until the next job, poses

/* the four jobs of the big bank heist. pay: bonus for every task you did yourself, xp: with it. gun: lent while you have the job. With 'one' players or more everybody has one job, with fewer some have several */
export const ROLES = { list: [{ name: 'Driver', note: 'Gets the truck, parks it, drives the escape' }, { name: 'Hacker', note: 'Cameras, alarm and the vault door' }, { name: 'Gunner', note: 'Beats the guards and the police. Hits harder', gun: 4 }, { name: 'Lookout', note: 'On the roof: marks enemies and warns early' }], pay: 1500, xp: 20, one: 4, strong: 1.7, warn: 6, code: 9, empty: 15, reach: 2.4 }; // strong: how much harder the Gunner hits, warn: seconds, code: seconds until the vault number changes, empty: seconds until a free job is given to somebody
const at4 = (x, z, d = 10) => [[x - d, z - d], [x + d, z - d], [x - d, z + d], [x + d, z + d]], DEPOT = [-334, -254, 0], HOME = [-200, -165.2, 7];
const guards = (...l) => l.map(([x, z, tx = x, tz = z, wait = 0]) => [x, z, tx, tz, wait]); // from where a guard walks, to where, after how many seconds
/* what a mission is made of. go: everybody (or one) in a circle. pair: two people on two spots at once. car: a vehicle waits for you. load: crates into it. bring: drive it somewhere. foes: beat them all. stay: one holds a place. code: each reads the number the other one needs. sync: tap together. mines: through the field. crane: lift cars onto the carrier */
export const MISSIONS = [
  { id: 'cargo', name: 'Cargo run', note: 'Load a truck, bring it over the bridge', pay: 9000, steps: [{ k: 'car', type: 'truck', at: DEPOT, text: 'Go to the yard on the west beach and get the truck' }, { k: 'load', at: [-342, -258], n: 5, text: 'Carry the crates into the truck' }, { k: 'bring', at: [940, -124.5, 9], crates: 1, text: 'Close the doors and bring the crates to the airport', ambush: [{ near: [80, -240, 60], foes: guards([70, -230], [90, -230], [90, -250]) }] }] },
  { id: 'watch', name: 'Rooftop cover', note: 'One on the roof with a sniper, one in the street', pay: 12000, gun: 10, steps: [{ k: 'pair', spots: [[-98, 28, -258.6], [-88.6, .15, -168.6]], secs: 2, text: 'One takes the lift to the Golden Tower terrace. One waits at the marked corner' }, { k: 'stay', at: [-88.6, -168.6, 7], secs: 50, text: 'Hold the corner while the files copy. The friend on the roof shoots', waves: [[3, guards([-80, -96, -76, -152], [-88, -104, -86, -152])], [18, guards([-40, -160, -66, -158], [-44, -162, -68, -168], [-76, -112, -72, -148])], [34, guards([-80, -110, -80, -156], [-88, -118, -87, -156], [-48, -164, -70, -164])]] }, { k: 'foes', text: 'Clear the street' }, { k: 'go', at: HOME, all: true, text: 'Bring the files to the safe house, all of you' }] },
  { id: 'steal', name: 'Get the car back', note: 'Guards, a stolen GT-R, and a clean drive home', pay: 11000, steps: [{ k: 'foes', near: [-353, -292, 90], foes: guards([-366, -305], [-344, -306], [-358, -291], [-340, -276], [-370, -276]), text: 'The stolen car is in the crane yard. Beat the guards' }, { k: 'car', type: 'gtr', at: [-353, -272, Math.PI / 2], text: 'Get into the stolen GT-R' }, { k: 'bring', at: [40, 5.2, 7], text: 'Bring it to Ocean Drive. Less damage, more money', ambush: [{ near: [-240, -160, 70], foes: guards([-230, -150], [-250, -170]) }] }] },
  { id: 'convoy', name: 'Convoy', note: 'One drives the truck, the others keep it alive', pay: 14000, steps: [{ k: 'car', type: 'truck', at: DEPOT, text: 'One of you gets the truck at the yard on the west beach' }, { k: 'bring', at: [-160, -243, 14], fast: 1, text: 'Drive to the first checkpoint. Friends drive around the truck', ambush: [{ near: [-240, -240, 80], foes: guards(...at4(-240, -240).slice(0, 3)) }] }, { k: 'bring', at: [0, -403, 14], fast: 1, text: 'Second checkpoint', ambush: [{ near: [-80, -320, 80], foes: guards(...at4(-80, -320)) }] }, { k: 'bring', at: [240, -163, 14], fast: 1, text: 'Third checkpoint', ambush: [{ near: [160, -240, 80], foes: guards(...at4(160, -240)) }] }, { k: 'bring', at: [200, 5.2, 9], text: 'Bring the truck to the stunt ramp and stop', ambush: [{ near: [240, -80, 80], foes: guards(...at4(240, -80)) }] }] },
  { id: 'base', name: 'Break into the base', note: 'Two switches, seven guards, two computers', pay: 18000, steps: [{ k: 'pair', spots: BASE.pads, secs: 1.5, text: 'Stand on both switches at the same time to open the gate' }, { k: 'foes', near: [-353, -380, 80], foes: guards([-345, -390], [-345, -370], [-356, -380], [-366, -394], [-366, -366], [-370, -380], [-352, -366]), text: 'Get in and beat the guards' }, { k: 'sync', spots: BASE.terminals, rounds: 3, text: 'One at each computer. Tap together when the light is green' }, { k: 'go', at: HOME, all: true, text: 'Get out! Everybody to the safe house' }] },
  { id: 'code', name: 'Puzzle: two codes', note: 'You see the number your friend needs', pay: 6000, steps: [{ k: 'code', spots: BASE.pads, rounds: 3, text: 'One at each side of the gate of the base, on the west beach' }, { k: 'pair', spots: BASE.terminals, secs: 2, text: 'The gate is open. One at each computer' }] },
  { id: 'mines', name: 'Puzzle: blind driver', note: 'Only the friend on the tower sees the mines', pay: 8000, steps: [{ k: 'mines', text: 'One climbs the tower, one drives a car from the start to the finish. Say where to go: left or right' }] },
  { id: 'crane', name: 'Puzzle: the crane', note: 'Lift three cars onto a car carrier', pay: 10000, steps: [{ k: 'car', type: 'carrier', at: [-334, -262, Math.PI], text: 'One of you gets the car carrier at the yard on the west beach' }, { k: 'crane', text: 'Park the carrier in the yellow box. The other one climbs to the crane' }, { k: 'bring', at: [-160, -83, 14], text: 'Bring the cars to the police station' }] },
  { id: 'hack', name: 'Puzzle: two roofs', note: 'Tap together, far from each other', pay: 8000, steps: [{ k: 'sync', spots: [[-139, 13.55, -66], [-179, 20.6, -380.4]], rounds: 6, text: 'One on the police station roof, one on the City Apartment roof. Tap together' }] },
  { id: 'bank', name: 'The big bank heist', note: 'Four jobs: Driver, Hacker, Gunner, Lookout', pay: 26000, roles: 1, dress: 'swat', steps: [
    { k: 'car', type: 'truck', role: 0, at: [200, 5.2, -Math.PI / 2], text: 'Driver: get the truck on Ocean Drive. All the others: go to the bank' },
    { k: 'tasks', text: 'Get ready at the bank', tasks: [{ role: 0, k: 'park', at: [120, -85, 8], text: 'Park the truck in front of the bank' }, { role: 3, k: 'hold', at: [38, 100.8, -129], secs: 4, text: 'Take the lift up Sky Blocks. Look out from the roof' }, { role: 1, k: 'hold', at: [100.6, .15, -130], secs: 6, text: 'Switch off the cameras at the left side of the bank' }] },
    { k: 'tasks', text: 'Open the vault', dress: 'guard', foes: guards([110, -130], [130, -130], [112, -134], [106, -128], [128, -134]), tasks: [{ role: 2, k: 'foes', text: 'Beat the guards in the bank' }, { role: 1, k: 'hold', at: [104, .69, -125], secs: 5, text: 'Cut the alarm wire inside, on the left' }, { role: 1, k: 'code', at: [122.6, .69, -137], rounds: 3, after: 1, text: 'Open the vault door: type the number before it changes' }] },
    { k: 'load', item: 3, at: [116.5, -141.5], n: 6, open: 1, text: 'Carry the bags out of the vault into the truck', waves: [[8, guards([60, -84, 92, -90], [60, -76, 98, -78])], [34, guards([180, -84, 148, -90], [180, -76, 142, -78], [184, -80, 150, -84])], [64, guards([60, -84, 94, -92], [180, -84, 146, -92], [60, -76, 100, -78])]] },
    { k: 'bring', at: [0, -83, 13], fast: 1, text: 'Driver: get away! First to Vice Street', ambush: [{ near: [60, -80, 40], foes: guards([20, -90], [26, -70]) }] },
    { k: 'bring', at: [-200, -165.2, 9], text: 'Bring the bags to the safe house and stop', crates: 1, ambush: [{ near: [-80, -160, 70], foes: guards([-70, -150], [-90, -150], [-90, -170]) }] }] },
];

/* ---------- levels: the server counts the XP (rank.mjs), the phone shows them ---------- */
export const LEVEL = {
  most: 100, need: (l) => 100 + 20 * l, // XP to get from level l to the next one
  cash: (l) => 1000 + 200 * l, big: (l) => 5000 * l, // money for a normal level, and the extra money of every 10th level
  prizes: { // level: [kind, what, name]. own: a thing with a price (jobs.js), paint: a colour (PAINTS in models.js), off: homes get this many percent cheaper. Every other level gives money
    3: [['own', 'g2', 'SMG']], 5: [['own', 'fitbiz', 'Business suit']], 7: [['own', 'g3', 'Shotgun']], 10: [['own', 'dirt', 'Dirt bike']], 12: [['paint', 0, 'Midnight Pearl paint']], 13: [['own', 'g4', 'Rifle']], 15: [['off', 5, 'Homes 5% cheaper']], 18: [['own', 'fittac', 'Tactical gear']],
    20: [['own', 'g10', 'Sniper']], 25: [['off', 5, 'Homes 5% cheaper']], 27: [['own', 'g5', 'Rocket launcher']], 30: [['own', 'bike', 'Sport bike']], 32: [['paint', 1, 'Lava Orange paint']], 35: [['off', 5, 'Homes 5% cheaper']], 40: [['own', 'boat', 'Speedboat']], 50: [['own', 'ferrari', 'Ferrari']], 52: [['paint', 2, 'Ice Blue paint']],
    55: [['off', 5, 'Homes 5% cheaper']], 60: [['own', 'plane', 'Plane']], 70: [['paint', 3, 'Royal Gold and Black paint']], 75: [['off', 5, 'Homes 5% cheaper']], 80: [['own', 'heli', 'Helicopter']], 90: [['off', 10, 'Homes 10% cheaper']], 100: [['own', 'airliner', 'Passenger plane']],
  },
  feats: [['Race finished', 100, 40], ['Parkour finished', 80, 25], ['Shop robbed', 150, 60], ['Bank robbed', 500, 240]], // things your own game reports: name, XP, seconds before it counts again
  mission: 700, bags: 100, // XP for a mission with friends, and for bringing robbery bags to the safe house
};
export const levelOf = (x) => { let l = 1; while (l < LEVEL.most && x >= LEVEL.need(l)) x -= LEVEL.need(l++); return { l, x, need: l < LEVEL.most ? LEVEL.need(l) : 0 }; }; // level, XP inside this level, XP this level takes
export const prizesOf = (l) => [...(LEVEL.prizes[l] || [['cash', LEVEL.cash(l), '']]), ...(l % 10 ? [] : [['cash', LEVEL.big(l), '']])];
export const perks = (l) => { const own = new Set(), paint = new Set(); let off = 0; for (const [k, list] of Object.entries(LEVEL.prizes)) if (+k <= l) for (const [kind, x] of list) if (kind === 'own') own.add(x); else if (kind === 'paint') paint.add(x); else off += x; return { own, paint, off }; }; // everything a level has unlocked

/* ---------- jobs: one system for all of them. The server runs them (work.mjs), work.js shows them ---------- */
export const SHIFT = { back: 60, most: 4, more: .15, near: 60 }; // seconds to come back after losing the connection, players in one job, extra pay for every friend who helps, metres from which you see a start marker
/* the fields of a job. car: the vehicle it lends you and needs. care: hard braking and crashes cost part of the tip. hail: real players can call this taxi. again: too late means the next one, not the end. sign: the board at the start
   more places: row: the next free row of the field, mine: a rock, fix: the nearest repair shop, plane: an airport, station: a metro station, [x, z, name]: exactly there
   more steps: foot: you do it on foot. van: your work vehicle must be this near. carry: you get this in your arms and it counts once it is in your vehicle. take: this comes out of the vehicle, the pay is for what is there. hose: seconds of water, more hoses are faster
   drive: drive over it, no need to stop. plot: how the row looks afterwards. price: the pay changes with the time. hook: a broken car hangs behind you from here on. lever: the train driver's lever */
/* starts: where the marker stands ('marts': at every Vice Mart). steps, one after the other: what: goto = the place(s) to stop at (start: the nearest marker, corner: a street, any: a street or a known place),
   n: how many places, near, far: metres away, r: how close, stay: seconds to stand still, pay: [fixed, per metre], tip: part of the pay, less when you are late or the car is damaged, time: [seconds, metres per second], strict: too late ends the job. text: {n} {of} {to} */
export const WORKS = [
  { id: 'taxi', name: 'Taxi driver', note: 'Drive smoothly for a tip. Friends can call you', care: .06, hail: true, pay: 'From $700 a ride', starts: [[40, 5.2]], seats: true, most: 1, loop: true, bonus: 0, xp: 0, steps: [
    { goto: 'corner', n: 1, near: 90, far: 260, r: 5, stay: 2.6, rider: 'in', text: 'Pick up the passenger on {to}' },
    { goto: 'any', n: 1, near: 230, far: 520, r: 5, stay: .4, rider: 'out', pay: [150, 2.2], tip: .5, time: [14, 12.5], xp: 40, done: 'Ride finished', text: 'Take your passenger to {to}' }] },
  { id: 'parcels', name: 'Deliver parcels', note: '4 stops, be quick. Friends can help', pay: 'About $6,000', starts: 'marts', most: 4, bonus: 2500, xp: 60, steps: [
    { goto: 'start', n: 1, r: 4.5, stay: .4, text: 'Drive to Vice Mart and load the parcels' },
    { goto: 'corner', n: 4, near: 130, far: 330, r: 4.5, stay: .4, pay: [500, 2], time: [11, 13], first: 12, strict: 'Too late! The other parcels go back', xp: 25, done: 'Parcel delivered', text: 'Parcel {n} of {of}: {to}' }] },
  { id: 'pizza', name: 'Pizza delivery', note: 'Keep the pizzas hot, and do not crash', pay: 'About $6,000', starts: [[-40, 5.2]], sign: 'PIZZA', most: 4, care: .2, heat: true, bonus: 1500, xp: 50, steps: [
    { goto: 'start', n: 1, r: 4.5, stay: .4, text: 'Get the pizzas on Ocean Drive' },
    { goto: 'corner', n: 5, near: 90, far: 280, r: 4.5, stay: .4, pay: [250, 1.4], tip: 1.2, time: [14, 13], xp: 20, done: 'Pizza delivered', text: 'Pizza {n} of {of}: {to}' }] },
  { id: 'bus', name: 'Bus driver', note: 'Stop at every bus stop. Friends can ride along', pay: 'About $900 a stop', starts: [[120, 5.2]], sign: 'BUS', car: 'bus', most: 1, care: .05, loop: true, bonus: 0, xp: 0, steps: [
    { goto: 'corner', n: 6, near: 110, far: 260, r: 6, stay: 3, board: 90, pay: [250, 1.6], tip: .5, time: [18, 10], xp: 25, done: 'Bus stop', text: 'Bus stop {n} of {of}: {to}' }] },
  { id: 'tow', name: 'Tow truck', note: 'Bring broken cars to the repair shop', pay: 'From $1,200 a car', starts: [[-120, -245.2]], sign: 'TOW TRUCK', car: 'tow', most: 1, care: .1, loop: true, bonus: 0, xp: 0, steps: [
    { goto: 'corner', n: 1, near: 90, far: 280, r: 6, stay: 2.5, text: 'A car broke down on {to}. Stop next to it' },
    { goto: 'fix', n: 1, r: 6, stay: .8, hook: true, pay: [700, 2.6], tip: .5, time: [20, 11], xp: 55, done: 'Car towed', text: 'Pull it to {to}. Drive carefully' }] },
  { id: 'rescue', name: 'Ambulance', note: 'Quick to the patient, smooth to the hospital', pay: 'From $1,300 a patient', starts: [[40, -165.2]], sign: 'HOSPITAL', car: 'ambulance', seats: true, most: 1, care: .1, loop: true, again: 'Too late! Another ambulance came', bonus: 0, xp: 0, steps: [
    { goto: 'corner', n: 1, near: 110, far: 300, r: 6, stay: 2.6, rider: 'in', time: [22, 14], strict: true, text: 'Somebody is hurt on {to}' },
    { goto: [[40, -165.2, 'the hospital']], n: 1, r: 6, stay: .5, rider: 'out', pay: [700, 2.6], tip: .8, time: [18, 13], strict: true, xp: 60, done: 'Patient saved', text: 'Bring the patient to {to}' }] },
  { id: 'fire', name: 'Firefighter', note: 'Two hoses are faster: bring a friend', pay: 'About $7,000', starts: [[200, -325.2]], sign: 'FIRE STATION', car: 'fire', most: 4, bonus: 2000, xp: 80, steps: [
    { goto: 'corner', n: 3, near: 110, far: 280, r: 15, foot: true, van: 45, hose: 14, time: [55, 11], strict: 'Too late! It burnt down', pay: [900, 2], xp: 50, done: 'Fire is out', text: 'Fire {n} of {of} on {to}' }] },
  { id: 'trash', name: 'Garbage truck', note: 'Pick up the bags, empty the truck at the yard', pay: 'About $6,500', starts: [[-200, -245.2]], sign: 'GARBAGE', car: 'garbage', most: 4, bonus: 1500, xp: 60, steps: [
    { goto: 'corner', n: 8, near: 45, far: 170, r: 2.4, foot: true, van: 45, stay: .8, carry: TRASH, pay: [200, .6], xp: 8, done: 'Garbage bag', text: 'Bag {n} of {of} on {to}' },
    { goto: [[-334, -254, 'the yard on the west beach']], n: 1, r: 9, stay: 1.5, take: TRASH, pay: [2200, 0], xp: 30, done: 'Truck emptied', text: 'Empty the truck at {to}' }] },
  { id: 'gold', name: 'Gold mine', note: 'Dig, load, sell. The price of gold changes', pay: 'About $11,000', starts: [[694, -334]], sign: 'GOLD MINE', car: 'truck', most: 4, bonus: 0, xp: 60, steps: [
    { goto: 'mine', n: 6, r: 2.6, foot: true, van: 60, stay: 4, carry: ORE, dig: true, xp: 12, done: 'Gold ore', text: 'Dig gold {n} of {of}, carry it to the truck' },
    { goto: [[120, -85.2, 'the bank']], n: 1, r: 6, stay: 1.5, take: ORE, price: true, pay: [11000, 0], xp: 60, done: 'Gold sold', text: 'Bring the gold to {to}' }] },
  { id: 'farm', name: 'Farm', note: 'Plough, plant, water, harvest, sell', pay: 'About $9,000', starts: [[1138, -96]], sign: 'FARM', car: 'tractor', most: 4, bonus: 0, xp: 60, steps: [
    ...['Plough', 'Plant', 'Water', 'Harvest'].map((t, k) => ({ goto: 'row', n: 8, r: 3.4, stay: 0, drive: true, plot: k + 1, pay: [70, 0], xp: 3, done: t, text: t + ' the field: {n} of {of}' })),
    { goto: [[940, -124.5, 'the market at the airport']], n: 1, r: 6, stay: 1.5, price: true, pay: [6500, 0], xp: 60, done: 'Harvest sold', text: 'Sell the harvest at {to}' }] },
  { id: 'cargo', name: 'Cargo pilot', note: 'Fly boxes between the two airports', pay: 'From $5,000 a flight', starts: [[-100, 34]], sign: 'CARGO', car: 'plane|airliner', most: 1, care: .12, loop: true, bonus: 0, xp: 0, steps: [
    { goto: 'plane', n: 1, r: 16, stay: 3, text: 'Load the boxes at {to}' },
    { goto: 'plane', far: true, n: 1, r: 20, stay: 2, air: true, pay: [3800, 0], tip: .5, time: [75, 24], xp: 120, done: 'Cargo delivered', text: 'Fly to {to} and land softly' }] },
  { id: 'train', name: 'Train driver', note: 'Brake at the right moment and open the doors', pay: 'Up to $1,600 a station', starts: [[-62, -5.2]], sign: 'TRAIN DRIVERS', most: 1, bonus: 1500, xp: 60, steps: [
    { goto: 'station', n: 4, r: 1, lever: true, pay: [500, 0], best: 1100, xp: 35, done: 'Stopped at the station', text: 'Get on a train and walk to the very front' }] },
];
export const FARM = { x: 1170, z: -96, rows: 8, wide: 5.6, long: 34 }, MINE = { x: 680, z: -348, r: 9, rocks: 8 }; // the field: 8 rows of 5.6 x 34 metres. The mine: 8 rocks in a circle
export const PRICE_TIME = 600; // seconds until gold and crops cost something else
export const priceAt = (now) => { const s = Math.sin(Math.floor(now / 1000 / PRICE_TIME) * 127.1 + 4.2) * 43758.5453; return Math.round((.7 + (s - Math.floor(s)) * .8) * 100) / 100; }; // 0.7 to 1.5 times the pay
/* ---------- tasks: 3 for every day, 3 for every week, the third one always with friends ---------- k: what counts (see did in rank.mjs), n: how often, cash and xp: the prize, collected in the phone, app Tasks. Only add at the end */
export const TASKS = {
  day: [['work', 6, 'Finish 6 job stops'], ['fish', 3, 'Catch 3 fish'], ['drift', 1, 'Finish a drift run'], ['race', 1, 'Finish a race'], ['pizza', 5, 'Deliver 5 pizzas'], ['fire', 2, 'Put out 2 fires'], ['rescue', 2, 'Save 2 patients'], ['bus', 5, 'Stop at 5 bus stops'], ['trash', 6, 'Load 6 garbage bags'], ['taxi', 3, 'Finish 3 taxi rides'], ['tow', 2, 'Tow 2 cars'], ['dive', 1, 'Bring up a treasure from the sea']],
  dayMates: [['mate', 4, 'Do 4 job stops with a friend'], ['mission', 1, 'Finish a mission with friends']],
  week: [['work', 40, 'Finish 40 job stops'], ['fish', 20, 'Catch 20 fish'], ['drift', 8, 'Finish 8 drift runs'], ['gold', 3, 'Sell gold 3 times'], ['farm', 3, 'Sell 3 harvests'], ['cargo', 4, 'Fly 4 cargo flights'], ['train', 8, 'Stop the train at 8 stations']],
  weekMates: [['mate', 20, 'Do 20 job stops with a friend'], ['mission', 4, 'Finish 4 missions with friends']],
  prize: { day: [4000, 150], week: [25000, 800] },
};

/* the metro, see metro.js and train.js */
export const METRO = {
  trains: 4, cars: 4, long: 18, half: 1.45, floor: 1.05, roof: 3.5, // carriages of 18 m, coupling to coupling. Heights above the rails
  fast: 20, push: 1.3, stop: 20, open: [1.4, 17.6], // metres per second, how hard it speeds up and brakes, seconds in a station, when the doors are open
  deep: -9.2, high: 9, wall: 2.6, top: 5.35, // height of the rails under the city and on the viaduct, half the width of the tunnel, its ceiling above the rails
  doors: [-5.6, 0, 5.6], door: .75, cash: 3, bags: 6, bag: 9000, cool: 600, lock: 6, guards: [[2, .7, 6.5], [3, -.7, 3], [3, .7, -4]], hp: 250, xp: 150, warn: 2.6, hurt: 45, // the last carriage carries money: bags, dollars in each, seconds until there is money again, seconds to open its lock, guards [carriage, left, forward], their health, XP for the robbery, seconds of warning before something low, damage when it hits you
  low: [[60, .8], [190, .8], [330, 1.4], [430, .8], [560, 1.4], [700, .8]], // things that hang low over the roof: after so many metres of tunnel, metres of room above the roof
};

/* ---------- the deep sea ---------- all lengths in metres, all times in seconds
   warn, crush: how deep a submarine may go before it complains and before it breaks. hurt: damage a second below that. air: how long you can dive. drown: health a second without air. swim: how fast you go down and up
   loot: how many treasures lie on the sea bed at once, back: how long until a new one lies somewhere else. arm: how far the submarine reaches, hand: how far you reach, slow: the arm only works below this speed. sonar: how far it hears */
export const DEEP = { warn: 44, crush: 50, hurt: 5, air: 50, drown: 14, swim: [2.8, 3.2], loot: 11, back: 150, arm: 8.5, hand: 2.6, slow: 3, grab: 1.6, xp: 40, sonar: 190, speed: 4.5,
  kinds: [{ n: 'Old coins', odds: 45, pay: [2500, 4500] }, { n: 'Treasure chest', odds: 32, pay: [7000, 11000] }, { n: 'Gold bars', odds: 18, pay: [14000, 20000] }, { n: 'Lost crown', odds: 5, pay: [32000, 45000] }] };

/* ---------- rides: roller coaster, big wheel, cable cars ---------- times in seconds, speeds in metres a second
   load: how long the coaster waits in its station, shut: the bars close this long before it leaves. chain: speed up the first hill, least: it never gets slower than this. round: one turn of the wheel, turns: after so many you get out by yourself. dock: how long a cable car stays in a station. near: how close you must stand. xp: for a whole ride, once in wait seconds */
export const FAIR = { load: 20, shut: 3, chain: 6.5, least: 7, brake: 7, cars: 5, round: 110, turns: 2, cabins: 12, wheel: 21, lift: 7.5, gondolas: 8, dock: 14, near: 7, xp: 40, wait: 60 };
/* the sledge jump: money for every metre, the longest jump that pays, XP, and seconds you may be in the air */
export const LEAP = { pay: 20, most: 120, xp: 30, air: 9 };

/* ---------- the magnet helicopter ----------
   rope: metres of cable, reach: how close the magnet must come to a roof, heavy: how lively it flies (1 = like the small helicopter), push: how hard it speeds up and stops (m/s2), damp: how fast the swinging stops, many: how many cars it holds at once (1), safe: [x, z, metres] where it never takes a car. Homes and garages are always safe
   lifts: which vehicles it can carry */
export const MAGNET = { rope: 9, reach: 2.4, heavy: .72, push: 4.6, damp: .5, many: 1, safe: [[0, 45, 34]], lifts: (type) => !!type && !['plane', 'tank', 'jet', 'boat', 'sub', 'heli', 'magnet', 'airliner', 'carrier'].includes(type) };
SEATS.magnet = SEATS.heli; DOORS.magnet = DOORS.heli; TRUNKS.magnet = TRUNKS.heli;
/* work vehicles: you only get them while you have the job. Four are the truck in another dress, the tow truck is the pickup (see kits.js) */
export const WORKCARS = ['bus', 'ambulance', 'fire', 'garbage', 'tow', 'tractor'];
for (const t of WORKCARS.slice(0, 4)) { SEATS[t] = SEATS.truck; DOORS[t] = DOORS.truck; HOODS[t] = HOODS.truck; SIZE[t] = SIZE.truck; UNDER[t] = UNDER.truck; } TRUNKS.garbage = { ...TRUNKS.truck, max: Infinity, show: 8, load: [] };
SEATS.tow = SEATS.pickup.slice(0, 4); DOORS.tow = DOORS.pickup; HOODS.tow = HOODS.pickup; SIZE.tow = SIZE.pickup; UNDER.tow = UNDER.pickup; SEATS.tractor = [seat('driver', 0, 2.1, -.55, -1, false)]; SIZE.tractor = [.95, 1.9];

/* ---------- parachute and wingsuit ----------
   high: from how far above the ground a fall becomes a free fall, least: how high an aircraft must be to jump out, opens: seconds a parachute needs, ring: metres from the middle of a target to its edge
   fall: [gravity, fastest]. wing and chute: [forward m/s, extra when diving, less when pulling back, sinking m/s, extra when diving, less when pulling back, turning rad/s]
   jumps: [name, x, z, direction, height of the roof, speed of the catapult at its end]. targets: [name, x, z]
   pay: dollars for every point (100 in the middle), drop: metres you must come down before a landing counts */
export const AIR = { high: 18, least: 22, opens: 1.1, ring: 12, fall: [11, 50], wing: [32, 16, 13, 8, 17, 4, .95], chute: [8.5, 4.5, 5.5, 4.4, 2.4, 2, 1.15], pay: 20, xp: 30, drop: 25,
  jumps: [['Round Tower', -43.4, -188.6, -.35, 122], ['Sky Blocks', 23.8, -110.8, -.785, 100.8], ['Snow mountain', 980, -384, -.1, undefined, 23]], targets: [['Small airfield', -150, 45], ['South beach', 110, 85], ['East field', 935, -150], ['East beach', 900, 75]] };
