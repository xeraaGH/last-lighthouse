// buildWorld turns the chart in config.js into the thing the ship flies through:
// three layers of stars for parallax, soft nebulae, the planets, a belt of
// drifting rock, and the beacons themselves with their lit-or-dark state.

import { WORLD, BEACONS, PLANETS, FUEL_CACHE, SHIP_TUNING } from './config.js';
import { mulberry32, rangeRandom } from './random.js';

export function buildWorld(seed) {
  const rand = mulberry32(seed);

  const starLayers = [0.25, 0.5, 0.85].map((parallax, layer) => {
    const count = [130, 180, 230][layer];
    const stars = [];
    for (let i = 0; i < count; i++) {
      stars.push({
        x: rand() * WORLD.width,
        y: rand() * WORLD.height,
        radius: rangeRandom(rand, 0.8, 2.4),
        brightness: rangeRandom(rand, 0.5, 1),
        tint: rand() < 0.12 ? '#ffd9a0' : rand() < 0.24 ? '#a0c8ff' : '#ffffff',
      });
    }
    return { parallax, stars };
  });

  const nebulae = [];
  const nebulaColors = ['#1b2f5e', '#3a1b4d', '#123f3a', '#4d2a1b'];
  for (let i = 0; i < 9; i++) {
    nebulae.push({
      x: rand() * WORLD.width,
      y: rand() * WORLD.height,
      radius: rangeRandom(rand, 260, 520),
      color: nebulaColors[i % nebulaColors.length],
      alpha: rangeRandom(rand, 0.10, 0.20),
    });
  }

  const planets = PLANETS.map((p) => ({ ...p, angle: rand() * Math.PI * 2 }));

  // A belt of rock between the home station and the far beacons. Nothing is
  // placed on top of a beacon, a planet or the lighthouse itself.
  const asteroids = [];
  const keepOut = [
    { x: WORLD.home.x, y: WORLD.home.y, r: 220 },
    ...BEACONS.map((b) => ({ x: b.x, y: b.y, r: 190 })),
    ...PLANETS.map((p) => ({ x: p.x, y: p.y, r: p.radius + 90 })),
  ];
  let guard = 0;
  while (asteroids.length < 46 && guard < 900) {
    guard++;
    const x = rangeRandom(rand, 120, WORLD.width - 120);
    const y = rangeRandom(rand, 120, WORLD.height - 120);
    if (keepOut.some((k) => (x - k.x) ** 2 + (y - k.y) ** 2 < k.r * k.r)) continue;
    asteroids.push({
      x,
      y,
      radius: rangeRandom(rand, 10, 30),
      rotation: rand() * Math.PI * 2,
      spin: rangeRandom(rand, -0.25, 0.25),
      driftX: rangeRandom(rand, -6, 6),
      driftY: rangeRandom(rand, -6, 6),
      shade: rangeRandom(rand, 0.55, 0.9),
    });
  }

  const beacons = BEACONS.map((b) => ({
    ...b,
    lit: false,
    found: false,
    scanProgress: 0,
    known: !b.hiddenUntilMeridian, // Terminus stays off the chart until Meridian sings
    pulse: rand() * Math.PI * 2,
  }));

  return {
    starLayers,
    nebulae,
    planets,
    asteroids,
    beacons,
    cache: { ...FUEL_CACHE, known: false, taken: false },
    scanRange: SHIP_TUNING.scanRange,
  };
}

export function nearestDarkBeacon(world, x, y) {
  let best = null;
  let bestDistance = Infinity;
  for (const beacon of world.beacons) {
    if (beacon.lit || !beacon.known) continue;
    const d = Math.hypot(beacon.x - x, beacon.y - y);
    if (d < bestDistance) {
      bestDistance = d;
      best = beacon;
    }
  }
  return best === null ? null : { beacon: best, distance: bestDistance };
}

export function countLitBeacons(world) {
  return world.beacons.filter((b) => b.lit).length;
}
