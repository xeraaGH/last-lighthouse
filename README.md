# The Last Lighthouse

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/xeraaGH/last-lighthouse/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/xeraaGH/last-lighthouse/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

A space exploration game for the
[make.fun "Make the best space exploration game" bounty](https://make.fun/bounty/best-space-exploration-game-20261204-1200).
You are the keeper of the last lighthouse at the edge of charted space. Fly
your survey skiff out, relight six dead beacons before their light dies for
good, and make it home on the fuel you have left. No libraries, no network —
plain canvas and vanilla JavaScript.

## Play

Serve `game/` with any static server and open it in desktop Chrome:

```sh
cd game && python3 -m http.server 8080
```

Fly with Arrow keys or WASD, hold E to scan, Space to ping, click the chart
to set a course, R to restart. Dock at the lighthouse to refuel. Relight all
six beacons before the six-minute clock runs out — and remember the way home
costs fuel too.

## What is in the game

- A star chart you can read in one screenshot: the lighthouse, six dead
  beacons (Kestrel, Halcyon, Vesper, Sable, Meridian, Terminus), asteroid
  fields and the drift between them.
- Fuel as the clock: every burn costs, the dock refuels, and a 30-unit cache
  the Halcyon log reveals can save a careless route.
- A scan that answers: hold E near a beacon and the ring closes on a real
  find — a stranded pod, a 41-year-old survey log, a wreck with a name.
- A log of what was found: every relit beacon writes its own entry, and the
  chart fills in as the light comes back.
- Thrust and drift you can see, hull damage from asteroids, and a win screen
  that scores the run: beacons lit, fuel left, time left.

## Layout

```
game/
  index.html        the page
  src/
    config.js       tuning numbers, beacons, palette
    random.js       seeded random
    world.js        the chart: beacons, asteroids, cache
    ship.js         the skiff: thrust, drift, hull, fuel
    scan.js         scanning and ping
    beacons.js      relighting a beacon
    log.js          the log of what was found
    audio.js        WebAudio synth: thrust, scan, chime
    input.js        keyboard and mouse
    render.js       the chart, the ship, the beacons
    hud.js          fuel, clock, log, title, results
    shots.js        screenshot staging
    main.js         boot, the fixed-step loop
main.ts             hands game/ + screenshots/ in with a dossier
vendor/             the kit's make.fun library, unchanged
screenshots/        real renders of the game (cover first)
```

## License

MIT — see [LICENSE](LICENSE).
