# Kings of Vice

A 3D open-world multiplayer game that runs in the browser, on a computer or a phone. One small Node.js server hands out the game and connects the players. There is nothing to install for the people who join.

This is a fan-made hobby project. It is not made by, connected to or approved by Rockstar Games, Take-Two or any car maker. All names and badges belong to their owners.

## What is in it

- Two islands with a city, beach, airport, mountain and two bridges
- 13 normal vehicles: cars, a pickup, a truck, motorbikes, a speedboat, a helicopter and a plane, plus secret ones
- Real seats for friends, trunks and hoods that open, engines, cargo, crash damage, petrol and repairs
- Police with wanted levels, shop and bank robberies, taxi and delivery jobs, races
- Five homes with garages, a phone with a camera, a character maker, chat
- Day and night, rain and storms, first person and other camera views

## Run it

You need [Node.js](https://nodejs.org). It is tested with version 26.

```
npm install
npm start
```

Open http://localhost:5173 in a browser. Friends on the same Wi-Fi use the address that the server prints.

### Play with friends over the internet

The server can make a free public link with Cloudflare's `cloudflared`. Download it from [Cloudflare's releases page](https://github.com/cloudflare/cloudflared/releases), and save it as `tools/cloudflared.exe` (Windows) or `tools/cloudflared` (Mac and Linux). Then start the game with the tunnel:

```
node server.mjs --online
```

### Your own secret codes

The phone in the game has secret codes. They are never in the page, only on the server. Copy `private.example.json` to `private.json` and change the numbers. Every number has 4 or 8 digits. Without that file, the example numbers work.

`private.json` and `saves.json` (player accounts) are ignored by Git. Keep them private.

## Controls

| | Computer | Phone |
|---|---|---|
| Walk, drive | W A S D | stick or steering buttons |
| Look around | mouse | drag |
| Run, nitro | Shift | RUN, NOS |
| Jump, handbrake | Space | JUMP, DRIFT |
| Get in, get out | F | CAR, OUT |
| Punch, shoot | click | HIT, FIRE |
| Zoom | right click | aim button |
| Change weapon | Q or the numbers | GUN |
| Change seat | X | SEAT |
| Trunk, hood, doors and other actions | the key shown on the button | tap the button |
| Horn, siren | E | HORN |
| Camera | C | eye button |
| Chat | Enter | speech bubble |

## How it is built

Plain JavaScript modules, [three.js](https://threejs.org) for the 3D graphics and [ws](https://github.com/websockets/ws) for the connection. No build step.

| File | What it does |
|---|---|
| `server.mjs` | Game files, accounts, saves, rooms, public link |
| `crew.mjs` | Decides seats, trunks, bags, cargo and shared robberies |
| `law.mjs` | Decides wanted levels and police units |
| `public/js/config.js` | Numbers to tune, plus seats, doors and trunks of every vehicle |
| `public/js/city.js`, `east.js`, `roads.js` | The layout of the world, without graphics |
| `public/js/physics.js` | How vehicles and people move, without graphics |
| `public/js/main.js` | Puts all parts together and runs the game |
| `public/js/net.js`, `players.js`, `rides.js` | Friends: their position, vehicles and seats |
| `public/js/hud.js`, `input.js`, `style.css` | Everything on the screen, and the controls |
| `public/models/` | 3D models; `_lite` is the lighter copy used for friends |

The first line of every file in `public/js` says what that file is for.

## Tests

```
npm test
```

This drives every vehicle, checks the world, and starts a server with several players to check seats, cargo, accounts and police.

## Credits

- [three.js](https://threejs.org), MIT licence (`public/lib/LICENSE-three.txt`)
- Ferrari 458 model by vicent091036, from the three.js examples
- People are based on the Michelle, Soldier and Xbot characters from the three.js examples, which come from [Mixamo](https://www.mixamo.com)
- The other vehicles, buildings, pictures and all sounds were made for this game

Models by others keep their own terms. No licence has been chosen for the rest of the code yet.
