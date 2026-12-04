// The beacons themselves: what happens when a lamp comes back on. A relight
// writes the find into the log, pays the score, and — for two of the six —
// changes the chart: Halcyon's log marks the fuel cache, Meridian's tape
// puts Terminus on the map at last.

import { MISSION, SHIP_TUNING } from './config.js';

export function applyRelight(world, beacon, log, addScore) {
  log.addEntry(`${beacon.name} relit — ${beacon.findTitle}.`);
  log.addEntry(beacon.findText);
  addScore(MISSION.scorePerBeacon + MISSION.scorePerFind);

  if (beacon.revealsCache) {
    world.cache.known = true;
    log.addEntry('Fuel cache marked: the Gullwing’s spare tanks, 30 units.');
  }
  if (beacon.revealsTerminus) {
    const terminus = world.beacons.find((b) => b.id === 'terminus');
    if (terminus) {
      terminus.known = true;
      log.addEntry('Terminus is on the chart now — far side, past Sable.');
    }
  }
}

// The cache itself: drift close and the skiff siphons the Gullwing's spare
// tanks. One take only; the tanks are empty after that.
export function stepCache(world, ship, log) {
  if (!world.cache.known || world.cache.taken) return false;
  const d = Math.hypot(world.cache.x - ship.x, world.cache.y - ship.y);
  if (d > SHIP_TUNING.cacheRadius) return false;
  world.cache.taken = true;
  ship.fuel = Math.min(SHIP_TUNING.fuelMax, ship.fuel + SHIP_TUNING.cacheFuel);
  log.addEntry(`Siphoned ${SHIP_TUNING.cacheFuel} units from the Gullwing’s tanks.`);
  return true;
}

export function beaconsRemaining(world) {
  return world.beacons.filter((b) => !b.lit).length;
}
