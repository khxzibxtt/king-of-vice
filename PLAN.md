# Upgrade plan

Each milestone ends with tests, a commit, a push and an update of the game that people play.

Rules that stay true for all of them:

- The server decides everything that players share: seats, cargo, parts, carrier slots, missions. New vehicles are only added at the end of `TYPES`, because its order travels over the internet.
- World and movement code has no graphics, so `test.mjs` can check it.
- Every button works by touch and by keyboard, is at least 48 px, and covers nothing at 852 x 283 px (an iPhone held sideways in Safari).
- Phones must keep a smooth picture. A new model gets a `_lite` copy.
- Secret codes stay hidden until a player finds them.

## Where the game is today

| Section | Already there | Missing |
|---|---|---|
| 1. World and buildings | Five homes with rooms, garage, TV and wardrobe; shops to rob; petrol stations; helicopter can land on roofs | Upstairs floors, stairs, marked helipads, shops you can walk around and buy in, cooking, eating, sleeping, inventory |
| 2. Screen and phone | Tidy touch layout, small map, phone with codes, jobs, races, homes, camera and photos | Home screen with apps, a full-screen map (there is none yet), waypoints, wallet, settings and messages apps |
| 3. Movement and combat | Walk, run, jump, first person, fists and weapons, zoom | Crouch, prone, sniper rifle with scope |
| 4. Vehicles | Hoods, trunks, tailgate, engines, repairs, fuel, rims, neon, engine upgrades, police car with siren, Hilux bed seats | Unbreakable Hilux, tailgate seats, pouring a petrol can, big passenger plane, moving landing gear, car carrier, taking parts off, body kits |
| 5. Multiplayer | Seats, cargo and doors in sync, bank robbery together, races | Missions for 2 or more players, puzzles |

## Milestones

| | What | Files |
|---|---|---|
| 1 | Phone with a home screen and apps, full-screen map with waypoints and a beacon, new look for the buttons on the screen | `hud.js`, `map.js`, `style.css`, `index.html`, new `phone.js`, new `bigmap.js` |
| 2 | Crouch, prone, sniper rifle, scope, bullet drop | `physics.js`, `models.js`, `cams.js`, `guns.js`, `input.js`, `net.js`, `players.js` |
| 3 | Unbreakable Hilux, tailgate seats, petrol can, landing gear, passenger plane, car carrier (secret code only) | `config.js`, `physics.js`, `rides.js`, `trunks.js`, `crew.mjs`, new `carrier.js`, new models |
| 4 | Mechanic work step by step with short camera scenes, at the garage and at home; bumpers, body kits, bull bars, roof racks, spoilers, ride height, tint, paint finishes, roof lights; police cars and changed cars stay saved | `service.js`, `house.js`, `tuning.js`, `kits.js`, `crew.mjs`, `server.mjs`, new `mechanic.js` |
| 5 | Better house fronts, upstairs floors, stairs, balconies, helipads; cooking, eating, TV, sofa, bed; shops with shelves and a till; inventory | `city.js`, `worldmesh.js`, `house.js`, `textures.js`, new `home.js`, new `shops.js` |
| 6 | Missions and puzzles for 2 or more players | `crew.mjs`, `jobs.js`, new `missions.js` |
| 7 | From the 100 ideas, the ones that fit best | later |

## Decisions

- Ideas 1, 4, 6, 7, 22, 23, 35 and 41 are already in the game, at least in a simple form.
- Rain will not make the road slippery (part of idea 2). The rule for this game is that grip is never reduced.
- The phone looks like a modern smartphone, but without Apple's logo or its original icons.
- The Hilux takes no damage at all. All other cars can still be damaged and repaired.
