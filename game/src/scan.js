// Scanning: what the skiff's lamp reads when the keeper holds E beside a dark
// beacon, and the pulse (Space) that pings the chart and shows which way the
// nearest dark beacon lies. A scan answers — it never just spins.

import { SHIP_TUNING } from './config.js';

// Holds E beside a dark beacon to work it. Returns the beacon the moment its
// lamp comes back, so the caller can write the log and pay the score.
export function stepScan(world, ship, scanning, dt) {
  let relit = null;
  let inRange = null;
  for (const beacon of world.beacons) {
    if (beacon.lit || !beacon.known) continue;
    const d = Math.hypot(beacon.x - ship.x, beacon.y - ship.y);
    if (d <= SHIP_TUNING.scanRange) {
      inRange = beacon;
      break;
    }
  }
  for (const beacon of world.beacons) {
    if (beacon !== inRange) beacon.scanProgress = 0;
  }
  if (inRange !== null && scanning) {
    inRange.scanProgress += dt / SHIP_TUNING.scanSeconds;
    if (inRange.scanProgress >= 1) {
      inRange.scanProgress = 0;
      inRange.lit = true;
      inRange.found = true;
      relit = inRange;
    }
  }
  return { inRange, relit };
}

// The pulse: one expanding ring from the skiff that briefly lights the chart.
// It costs nothing but a little time, and it answers the only question that
// matters out here — which way is the next dark lamp?
export function createPulse() {
  return { active: false, radius: 0, maxRadius: 520, age: 0, life: 1.1 };
}

export function firePulse(pulse) {
  if (pulse.active) return;
  pulse.active = true;
  pulse.radius = 10;
  pulse.age = 0;
}

export function stepPulse(pulse, dt) {
  if (!pulse.active) return;
  pulse.age += dt;
  pulse.radius = 10 + (pulse.maxRadius - 10) * (pulse.age / pulse.life);
  if (pulse.age >= pulse.life) pulse.active = false;
}
