// shots.js: the four staged states the screenshots are taken from. A URL like
// ?shot=cover&seed=7 puts the game in a fixed, mid-flight moment — same chart,
// same log, same fuel — so a screenshot is a real render of the game's own
// code, just started from a chosen point instead of the title screen.

import { MISSION } from './config.js';

function lightBeacon(state, id) {
  const beacon = state.world.beacons.find((b) => b.id === id);
  if (!beacon || beacon.lit) return;
  beacon.lit = true;
  beacon.found = true;
  state.log.addEntry(`${beacon.name} relit — ${beacon.findTitle}.`);
  state.log.addEntry(beacon.findText);
  state.score += MISSION.scorePerBeacon + MISSION.scorePerFind;
  if (beacon.revealsCache) {
    state.world.cache.known = true;
    state.log.addEntry('Fuel cache marked: the Gullwing’s spare tanks, 30 units.');
  }
  if (beacon.revealsTerminus) {
    const terminus = state.world.beacons.find((b) => b.id === 'terminus');
    if (terminus) terminus.known = true;
  }
}

function placeShip(state, x, y, angle, vx, vy) {
  state.ship.x = x;
  state.ship.y = y;
  state.ship.angle = angle;
  state.ship.vx = vx;
  state.ship.vy = vy;
}

export function applyShot(state, shot) {
  // Every shot starts from the title screen's fresh state, then stages one moment.
  // The moment is frozen: nothing steps, so the frame is the same every time.
  state.phase = 'playing';
  state.frozen = true;
  if (shot === 'cover') {
    // Between the lighthouse and Kestrel, burner lit, Halcyon and Brine in frame.
    placeShip(state, 1750, 1000, 0.12, 0, 0);
    state.ship.thrusting = true;
    state.ship.fuel = 72;
    state.timeLeft = 301;
    state.score = 0;
    state.zoom = 0.8;
  } else if (shot === 'scan') {
    // Nose to Halcyon, scan ring half closed, one lamp already back on.
    lightBeacon(state, 'kestrel');
    const halcyon = state.world.beacons.find((b) => b.id === 'halcyon');
    placeShip(state, halcyon.x - 90, halcyon.y + 40, 0.4, 0, 0);
    halcyon.scanProgress = 0.55;
    state.ship.fuel = 64;
    state.timeLeft = 262;
  } else if (shot === 'relit') {
    // Three lamps back, the log full of finds, the cache marked on the chart.
    // The skiff sits by Vesper with Tessell rising behind it.
    lightBeacon(state, 'kestrel');
    lightBeacon(state, 'halcyon');
    lightBeacon(state, 'vesper');
    placeShip(state, 2400, 1750, -0.79, 0, 0);
    state.ship.thrusting = true;
    state.ship.fuel = 58;
    state.timeLeft = 198;
  } else if (shot === 'chart') {
    // The run won: all six lamps lit, the chart complete, the score counted.
    for (const id of ['kestrel', 'halcyon', 'vesper', 'sable', 'meridian', 'terminus']) {
      lightBeacon(state, id);
    }
    placeShip(state, 700, 1980, -1.2, 0, 0);
    state.ship.fuel = 41;
    state.timeLeft = 87;
    state.phase = 'won';
  }
  return state;
}
