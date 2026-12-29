# Fighter jet (5387): what was wrong and what changed

Play: https://accomplish-dash-bottles-expenditure.trycloudflare.com/?ref=khxzi

## What caused the lag
1. The camera jumped up and down. The jet moved about 28 pixels on screen every 4th picture while climbing or diving (353 of 700 pictures).
2. Freezes when something was seen for the first time: 271, 222, 78, 54 and 51 ms.
3. The sharp shadows were redrawn 103 times in 10 seconds.
4. The picture size changed 6 times in 10 seconds.
5. The old model was too heavy: 38,006 triangles, about 15,000 of them in hidden wheels.

The internet connection and memory were not the cause.

## Before and after
Same hard 10 second flight, on this PC, at phone screen size.

| | Before | After |
|---|---|---|
| Average speed | 44 FPS | 48 FPS |
| Slow pictures (over 33 ms), out of 600 | 29 | 10 |
| Camera jumps over 3 pixels (separate loop and turn tests) | 353 of 700 | 0 of 960 |
| Shadow redraws | 103 | 6 |
| Picture size changes | 6 | 0 |
| Draw calls, average | 192 | 199 |
| Draw calls, busy moments | 381 | 341 |
| Triangles on screen, average | 316,000 | 268,000 |
| Triangles in the jet: close / middle / far | 38,006 | 20,281 / 7,236 / 2,416 |

In the 10 second flight one picture still took 283 ms, at the very start, right after the jet was put in the air.

2 minutes nonstop with loops, rolls, hard turns and 258 missiles: 58 FPS on average, slowest picture 38.9 ms, no freezes, memory did not grow. (I made no 2 minute run with the old jet to compare with.) These speed numbers were measured before the last small fixes: levelling, dents and the height limit.

## Bugs found while testing, now fixed
- A hard crash in the new jet stopped the game with an error.
- Letting go of the stick while pointing straight down made the jet dive into the ground. Now it levels itself (300 of 300 random positions).
- The height limit cut high loops short.

## Checked
Take-off and landing (jet, plane, airliner), helicopter, Land Cruiser flying, missiles, code 5387, top speed 594 km/h, crashing into 50 buildings (never goes through), a pretend friend flying with uneven internet, stick + gas + fire at the same time, and all four test files.

## Not checked
A real phone, a real second player, and the engine sound by ear.

## Files changed
In `public/js`: jet.js (new), models.js, physics.js, cams.js, light.js, main.js, players.js, net.js, guns.js, input.js, phone.js, config.js, sound.js, hud.js, crash.js. Also `public/index.html` and `public/style.css`.
