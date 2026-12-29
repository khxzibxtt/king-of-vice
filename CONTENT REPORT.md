# KINGS OF VICE: content update report

Link: https://accomplish-dash-bottles-expenditure.trycloudflare.com/?ref=khxzi

## Phase 1: levels and jobs (live)

**What is new**
- Levels 1 to 100. You get XP from jobs, races, parkour, robberies, missions with friends and delivering robbery bags.
- Every level gives a prize: money, guns, clothes, 4 new paints, cheaper homes, vehicles. Every 10th level is bigger (20 Sniper, 50 Ferrari, 80 Helicopter, 100 Passenger plane).
- Phone, Jobs: your level, XP bar, next prize, and every job with distance, pay, Start and Set waypoint.
- Jobs also start at blue circles in the city.
- Friends can press Help on your delivery job. You then get two addresses at once, and everybody gets the full pay plus extra.
- Lost connection: you have 60 seconds to come back to the job.
- Secret code 6295: max level. Same code again: your own level is back. XP you earn while it is on is kept.

**How to test with 2 players**
1. Both open the link. Player A: phone, Jobs, Deliver parcels, Start.
2. Player B: phone, Jobs. "Help (name)" is at the top. Press Help.
3. Load at Vice Mart, then each drive to a different address. Both should see money and XP for each parcel.
4. Player B closes the page and opens it again within 60 seconds: still in the job.
5. Type 6295 in the phone, look at the level, type it again.

**What I tested**
- In the game in a browser (phone screen size): taxi ride, parcels with a second pretend player who lost the connection and came back, code 6295 on and off, Jobs app, level message.
- All five automatic test suites passed.

**Known issues / not tested**
- Not tested on a real iPhone or with two real people.
- The server decides XP, levels, prizes and job pay. Races, shop and bank robberies are still seen by each player's own game first; the server only limits how often they give XP.
- A brand new player who disconnects in the first 8 seconds loses the XP from those seconds.

**Files changed**
New: rank.mjs, work.mjs, public/js/work.js, public/js/places.js, test-work.mjs
Changed: server.mjs, crew.mjs, team.mjs, private.example.json, package.json, public/index.html, public/style.css, and in public/js: config, main, jobs, phone, net, hud, race, models, icons, bigmap
All numbers to tune are in public/js/config.js (LEVEL, SHIFT, WORKS).

---

# Phase 2: train and submarine (done, live on your link)

**Metro train**
- One line around the map: 5 stations, tunnels and a bridge. A train comes about every 81 seconds.
- Walk in, sit, walk between carriages, climb on the roof. On the roof, lie down for low signs or they hit you.
- Robbery: break the lock of the money carriage (about 6 seconds), beat the guards, take the $9,000 bag to the safe house. The police come.
- "Go to" a friend who is on a train puts you in the same carriage.

**Submarine**
- A free one waits at the wooden pier (see "Submarine" on the big map). You can also buy one in the phone for $60,000. There is a secret code for it too.
- 4 seats: pilot, co-pilot, 2 passengers. Joystick = drive, UP / DOWN = rise and dive.
- 6 sunken wrecks with 36 treasure places. 11 treasures lie there at once, worth $2,500 to $45,000. A new one appears in another place 150 seconds after one is taken.
- Gold dots on the round map are treasure (sonar). Get close, go slow, tap GRAB.
- Or swim: DIVE goes down, hold JUMP to come up. You have 50 seconds of air. Next to a submarine your air fills up.
- Below 44 m it warns you. Below 50 m it takes damage. The Ocean liner lies that deep.

**How to test with a friend**
1. Both open the link. One takes the submarine at the pier, the other stands next to it and taps PASSENGER.
2. Dive and follow a gold dot. Tap GRAB. Both see the arm move and the treasure disappear. The one who grabs gets the money.
3. Both try the same treasure: only one is paid.
4. Take the train together: walk into the same carriage, then try the roof.

**Checked:** all automatic tests pass (one payment for each treasure, cheats refused, refill in a different place). In the browser at phone size with a pretend friend: riding in their submarine, them grabbing treasure, travelling to them on a moving train. Drawing under water is lighter than in the city (59 drawing calls against 313).

**Not checked:** a real iPhone, two real people, sounds by ear, two players robbing the train together on screen (only the server test covers it).

**Known issues**
- Your money is still counted by your own game, the server decides what a treasure pays.
- "Go to" a friend deep under water takes you to the nearest safe land, not into the sea.

**Files**
New: heist.mjs, salvage.mjs, test-metro.mjs, test-sea.mjs, and in public/js: metro, train, sea, deep, submodel
Changed: server.mjs, crew.mjs, package.json, public/index.html, public/style.css, and in public/js: config, main, physics, city, cams, sky, worldmesh, models, players, street, trunks, guns, rides, crash, hud, jobs, map, net
Numbers to tune: public/js/config.js (METRO and DEEP).

---

# Phase 3: new places (done, live on your link)

**Theme park** (west beach, "Theme park" on the big map)
- Roller coaster with a loop and a big wheel, 4 seats in every car or cabin. Tap a seat, the bars close by themselves, first-person view. You cannot fall out, and it lets you out at the end.

**Snow mountain** (east side, "Snow mountain" on the big map)
- Cable cars go up and down all the time. Get in at the village or at the top.
- Sledges at the top: tap RIDE SLEDGE, steer and brake. The big jump pays $20 for every metre.
- Snow never makes cars slippery. They brake the same as on the road.

**Magnet helicopter**
- A free one stands on the beach near the start. In the phone it costs $250,000, and there is a new secret code.
- Tap MAGNET ON, fly low over a car. It sticks. DROP CAR lets go.
- People inside stay in their seats. A heavy car makes the helicopter slower. One car at a time. It does not work at the start area or at homes.

**Parachute and wingsuit**
- Jump boards on the Round Tower (use the lift), Sky Blocks (use the lift) and the snow mountain (a catapult throws you off).
- Or jump out of any plane or helicopter: tap OUT twice when you are high. This also works from a car hanging on the magnet.
- While falling tap PARACHUTE or WINGSUIT. JUMP opens the parachute too.
- 4 landing targets. The middle gives 100 points, and every point is $20.

**How to test with a friend**
1. Both get into the same roller coaster car or cable car. You see each other in the seats.
2. One flies the magnet helicopter, the other sits in a car. Lift the car, fly around, put it down.
3. While hanging high, the one in the car taps OUT twice and opens the parachute.
4. Both jump from the Round Tower to the same target. The best score is shown to everybody.

**Checked:** all 10 automatic test files pass. In the browser at phone size with a pretend friend: riding next to them in a cable car, lifting their car, being lifted by them, seeing their parachute, jumping, landing and getting paid. The new places run as fast as the start area (about 17 to 21 ms for a picture on this PC, the start area takes 22).

**Fixed while testing:** the top cable car station stuck out into the mountain road, so cars bumped into it. It stands 12 m away from the road now.

**Not checked:** a real iPhone, two real people, sounds by ear, both rounds of the big wheel, "Go to" a friend who is on a ride.

**Known issues**
- The records for the sledge jump and for landing are forgotten when the game server restarts.
- The magnet does not lift the cars of the city traffic, only parked cars and players' cars.

**Files**
New: park.mjs, test-fair.mjs, test-magnet.mjs, test-sky.mjs, and in public/js: fair, park, sledmodel, magnet, chute
Changed: server.mjs, crew.mjs, package.json, and in public/js: config, main, physics, city, east, worldmesh, models, players, street, cams, cabin, kits, carrier, rides, trunks, hud, jobs, map, bigmap, icons, net
Numbers to tune: public/js/config.js (FAIR, LEAP, MAGNET, AIR).

---

# Phase 4: crime (done, live on your link)

**The big bank heist with four jobs** (phone, Crew, "The big bank heist", 2 players or more)
- Before the start everybody picks a job. With 4 players or more: one job each. With 2 or 3, some take several.
- **Driver**: gets the truck, parks it at the bank, drives the escape.
- **Hacker**: cameras, alarm wire, then the vault door. A number shows on the keypad and changes every 9 seconds. Type it 3 times.
- **Gunner**: gets a rifle and hits harder. Beats the guards and the special police.
- **Lookout**: goes up to the roof of Sky Blocks. While they stand there, everybody sees red marks over the enemies, and gets a warning before new ones come.
- Everybody gets $26,000, and $1,500 more for every task of their own job.
- If somebody goes down or loses the connection, a button lets a friend take over that job.

**Prison** (east coast, "Prison" on the big map)
- After an arrest you go to prison for 50 to 130 seconds. Time runs down by itself. Work in the yellow ring makes it 12 seconds shorter each time.
- Escape: cut the fence while the camera looks away. If it sees you, you get 10 more seconds.
- Friends outside can cut the fence faster, cut the power of the camera, drive a vehicle through the fence, or land a helicopter in the yard.
- An escape gives you 2 stars. A friend who helps gets $2,000 and 40 XP, and 1 star.
- If you leave the game, your time waits for you, for 10 minutes at most. Nobody can stay longer than 150 seconds at once.
- In prison you cannot travel, call cars or use car codes.

**Spy photos** (phone, Jobs, "Spy photos")
- Find your target and take a photo with the phone camera. The light on the ground shows what they see.
- Running near them is loud. Crouching helps. If they notice you, the job is over.
- Points for distance, sharpness, framing and staying hidden. 100 points pay $6,000. You have 4 photos.

**How to test with friends**
1. Start the bank heist together. Pick different jobs and look at the text at the top: everybody sees their own task.
2. Let the lookout walk off the roof: the red marks go away.
3. Get arrested. Your friend gets a message and drives to the prison. Try the fence, the power box and a truck.
4. Leave the page while you are in prison and come back: the time goes on.
5. Take a spy photo from far away with zoom, and one from close by. Compare the points.

**Checked:** all 12 automatic test files pass (jobs only for the right player, taking over, bonus paid once, prison walls without holes, sentence kept, photo paid once). In the browser at phone size with a pretend friend: the whole heist from start to payment, arrest, work, camera, the friend cutting the fence, escape, coming back into prison, and a spy photo with 100 points.

**Fixed while testing:** while carrying boxes in a mission the arrow did not point to the truck. It does now, checked on screen.

**Not checked:** a real iPhone, real people, a heist with four real players, breaking out with a helicopter or truck on screen (the truck is covered by an automatic test), sounds by ear.

**Known issues**
- Shots and damage from guards are still counted by each player's own game.
- Players outside your crew do not see the vault door open during your heist.
- The spy target is only visible to you. Their clothes can look different each time.

**Files**
New: prison.mjs, spy.mjs, test-jail.mjs, test-spy.mjs, and in public/js: jail, prison, spy, target
Changed: server.mjs, team.mjs, law.mjs, test-team.mjs, package.json, public/index.html, public/style.css, and in public/js: config, main, team, jobs, guns, city, net, phone, photos
Numbers to tune: public/js/config.js (ROLES, JAIL, SPY).

---

# Phase 5: activities (done, live on your link)

**Fishing**
- Stand still at the water, on a pier, or stop a boat. Tap FISH, wait, tap HOOK when it bites.
- Hold REEL to pull it in. When the line bar turns red, let go. If you only hold, big fish break the line.
- 15 kinds of fish, from Sardine (common) to Storm shark, Golden koi and Coelacanth (legendary). Some only bite at night, in the rain, in shallow water, or far out from a boat.
- New app "Fishing" in the phone: your catch log with the biggest one of each kind.
- Friends see your rod, line and float. Everybody hears about an epic or legendary fish.

**Drift contest**
- Three zones on the big map: Airport, Downtown, Snow field. Drive in with a car, slow down, tap START DRIFT RUN.
- 60 seconds. Points for angle, speed and length. The longer the slide, the more it counts, up to 5 times.
- If you hit something, the points of that slide are gone.
- The car gets drift tyres only during the run. Your normal driving is not changed.
- Boards for today, this week and all time: phone, Missions, at the bottom.

**Car auction**
- Every 15 minutes (on the hour, a quarter past, half past, a quarter to). Everybody gets a message one minute before.
- Stage with the car at the start plaza. Bid there, or anywhere with the new phone app "Auction".
- You see the car, the highest bid, who it is and the timer. A bid in the last seconds adds time.
- Your money is held while you are the highest. If somebody bids more, it comes back at once.
- The winner gets the car with that paint and the race engine, in the garage. If the garage is full, the car waits and comes by itself when there is room.
- Secret cars and the Land Cruiser are never sold. They stay code only.

**How to test with friends**
1. Fish next to each other and look at the other rod.
2. One drifts, the other watches: the points of the friend show in the box at the top.
3. At an auction, bid in turns. Look at your money each time somebody bids more.
4. Bid, then close the page. When you come back, either you still lead or your money is back.

**Checked:** all 15 automatic test files pass. The auction test plays 4,000 random steps with broken connections, and not one dollar is lost or made. In the browser at phone size: catching fish from the pier, casting from a boat, a friend's rod, a full drift run with pay and board, and an auction where a pretend friend and I bid in turns. I also won one car.

**Fixed while testing:** if this PC's clock was ever set back, rewards could get lost. Not any more.

**Not checked:** a real iPhone, real people together, a very rare fish on screen, sounds by ear, a full garage on screen.

**Known issues**
- How much money you have is still counted by your own game, so a cheater could bid money they do not have.
- After an auction you own the car type. If you already had that car, yours gets the new paint and engine.
- If the server stops during an auction, that auction ends and everybody gets their money back.
- Players without a home get the car too, but it has no parking place until they buy one.

**Files**
New: fish.mjs, drift.mjs, auction.mjs, test-fish.mjs, test-drift.mjs, test-auction.mjs, and in public/js: fish, fishes, hours, drift, auction
Changed: server.mjs, rank.mjs, package.json, public/index.html, public/style.css, and in public/js: config, main, net, phone, icons, weather, work
Numbers to tune: public/js/config.js (FISH, DRIFT, AUCTION).

# Phase 6: jobs and tasks (done, live on your link)

**New jobs** (phone, Jobs, Start; or drive to a job sign on the map)
- Pizza: five stops. The heat bar goes down with time, and crashes cost part of the tip.
- Bus: six stops in a round. Real friends on the bus pay extra.
- Tow truck: pull a broken car to the repair shop. Drive carefully.
- Ambulance: fast to the patient, smooth to the hospital.
- Firefighter: stand near the fire and tap WATER ON. Two hoses are more than twice as fast.
- Garbage truck: carry eight bags to the truck, then empty it at the yard.
- Gold mine: dig six pieces, load a truck, sell at the bank. The price changes.
- Farm: plough, plant, water, harvest with the tractor, then sell. The price changes here too.
- Cargo pilot: fly boxes between the two airports.
- Train driver: stand at the very front of a train, tap BRAKE at the right moment, then open the doors.
- Taxi: friends can call you (phone, Jobs, Call a taxi) and really ride with you.

**Tasks app in the phone:** 3 tasks a day ($4,000 each) and 3 a week ($25,000 each). The third one always needs a friend. Each can be collected once.

**How to test with friends**
1. One starts a job, the other taps to help. Both get the full pay plus a bonus for the group.
2. Put out a fire with two hoses.
3. One takes the taxi job, the other calls a taxi and gets in.
4. Do some stops together, then look at the Tasks app.

**Checked:** all 16 automatic test files pass. The new one plays every job from start to end and checks that it pays once. In the browser at phone size, part or all of these: pizza, bus, tow truck, ambulance, fire with a pretend friend, garbage, gold, farm, cargo, train driver, a taxi call by the pretend friend, and the Tasks app. About 60 pictures a second in the city, at the farm and at the mine on this PC.

**Fixed while testing:** when you stopped a job with its bag in your hands, the bag stayed and was in the way.

**Not checked:** a real iPhone, real people together, sounds by ear. In the browser I moved the vehicles from stop to stop instead of driving the whole way.

**Known issues**
- Work vehicles are only lent. They are not saved in your garage.
- The train keeps its timetable, also when you brake badly. You just get less money.
- Digging and spraying have no special body movement.
- How much money you have is still counted by your own game.

**Files**
New: test-jobs.mjs, and in public/js: tractor, yard
Changed: work.mjs, rank.mjs, server.mjs, team.mjs, fish.mjs, drift.mjs, salvage.mjs, package.json, public/index.html, public/style.css, and in public/js: config, work, main, phone, icons, places, physics, engine, cabin, cams, models, kits
Numbers to tune: public/js/config.js (WORKS, FARM, MINE, TASKS).
