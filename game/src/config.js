// The Last Lighthouse: every number the game is tuned by, and the chart itself —
// the beacons, what each one hides, and the words the log writes when it is found.
// Nothing here moves; the other files read it.

export const WORLD = {
  width: 3600,
  height: 2600,
  home: { x: 1800, y: 1300 },
  seed: 7,
};

export const SHIP_TUNING = {
  thrustAccel: 170, // px per second squared while the burner is lit
  maxSpeed: 270, // px per second; drift never quite stops on its own
  drag: 0.12, // per second, a whisper of it, so a cut engine still glides
  turnRate: 3.4, // radians per second
  brakeAccel: 220,
  fuelMax: 100,
  burnPerSecond: 3.0, // fuel spent while thrusting — the tank, not the clock, is the real limit
  dockRadius: 78, // close to the lighthouse and the tanks refill
  refuelPerSecond: 14,
  hullMax: 100,
  asteroidHit: 14,
  invulnerableSeconds: 1.0,
  scanRange: 140, // close enough to work a beacon
  scanSeconds: 1.6, // holding E to bring a lamp back
  cacheRadius: 95,
  cacheFuel: 30,
};

export const MISSION = {
  timeSeconds: 360, // six minutes on the clock, then the light dies for good
  scorePerBeacon: 100,
  scorePerFind: 40,
  winFuelBonusPerUnit: 2,
  winTimeBonusPerSecond: 1,
};

// The chart, nearest first. Each beacon holds one find: a name, a place, a story
// the log writes when the lamp comes back on. Meridian's tape points at Terminus;
// Halcyon's log marks the fuel cache on the chart.
export const BEACONS = [
  {
    id: 'kestrel',
    name: 'Kestrel',
    x: 2150,
    y: 1050,
    findTitle: 'Pod K-9, adrift 214 days',
    findText:
      'Mara Voss inside, alive, out of coffee and patience. Her lamp is lit again.',
  },
  {
    id: 'halcyon',
    name: 'Halcyon',
    x: 1400,
    y: 900,
    findTitle: 'Survey log from the Iskra, 41 years old',
    findText:
      "Last line: 'seam runs under the Gullwing wreck.' A fuel cache is marked on the chart.",
    revealsCache: true,
  },
  {
    id: 'vesper',
    name: 'Vesper',
    x: 2450,
    y: 1700,
    findTitle: 'Wreck of the freighter Gullwing',
    findText:
      "Her tanks still hold fuel. The captain's mug is still in the cup holder.",
  },
  {
    id: 'sable',
    name: 'Sable',
    x: 1100,
    y: 1750,
    findTitle: 'Ore seam, clean and wide',
    findText:
      'Worth more than this whole station. Logged it for the claim office.',
  },
  {
    id: 'meridian',
    name: 'Meridian',
    x: 2750,
    y: 750,
    findTitle: 'Listening post, dead since the war',
    findText:
      'One tape left: a lullaby, then static. The last beacon sings on it.',
    revealsTerminus: true,
  },
  {
    id: 'terminus',
    name: 'Terminus',
    x: 650,
    y: 2050,
    hiddenUntilMeridian: true,
    findTitle: 'The last lamp on the chart',
    findText:
      "The dark past this point is nobody's problem now. Chart complete.",
  },
];

export const PLANETS = [
  {
    name: 'Tessell',
    x: 2600,
    y: 1900,
    radius: 150,
    kind: 'banded',
    base: '#c98a4b',
    band: '#8a5a2e',
    blurb: 'Banded gas giant. Its storms outlive its crews.',
  },
  {
    name: 'Brine',
    x: 900,
    y: 900,
    radius: 95,
    kind: 'ocean',
    base: '#2e6f8a',
    band: '#1d4a5e',
    blurb: 'One ocean, no shore. The charts call it patient.',
  },
  {
    name: 'Cinder',
    x: 1500,
    y: 2100,
    radius: 70,
    kind: 'rock',
    base: '#7a4a3a',
    band: '#4a2a22',
    blurb: 'Scorched rock, tidally locked. Half of it never sees the sun.',
  },
];

// The fuel cache the Halcyon log points at: the Gullwing's spare tanks, drifting
// where the wreck went down. It only shows on the chart once Halcyon is read.
export const FUEL_CACHE = { x: 2520, y: 1560 };

export const LOG_OPENING = [
  'Keeper’s log, day one of the relight run.',
  'Six lamps dead on the chart. Six lamps, one skiff, one tank of fuel.',
  'The lighthouse holds the only pump. Come home when the gauge runs low.',
];
