// The survey skiff: where it is, where it is going, and what the burner costs.
// Thrust pushes the nose forward and the ship keeps drifting when the burner
// cuts — space has no brakes, only a retro burn. Fuel is the clock that matters.

import { WORLD, SHIP_TUNING } from './config.js';

export function createShip() {
  return {
    x: WORLD.home.x + 120,
    y: WORLD.home.y + 40,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2, // nose up, away from the station
    fuel: SHIP_TUNING.fuelMax,
    hull: SHIP_TUNING.hullMax,
    thrusting: false,
    braking: false,
    invulnerableUntil: 0,
    docked: false,
  };
}

export function stepShip(ship, input, dt, now) {
  const t = SHIP_TUNING;
  ship.thrusting = false;
  ship.braking = false;

  if (input.left) ship.angle -= t.turnRate * dt;
  if (input.right) ship.angle += t.turnRate * dt;

  if (input.thrust && ship.fuel > 0) {
    ship.thrusting = true;
    ship.vx += Math.cos(ship.angle) * t.thrustAccel * dt;
    ship.vy += Math.sin(ship.angle) * t.thrustAccel * dt;
    ship.fuel = Math.max(0, ship.fuel - t.burnPerSecond * dt);
  }

  if (input.brake) {
    ship.braking = true;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > 1) {
      const cut = Math.min(speed, t.brakeAccel * dt);
      ship.vx -= (ship.vx / speed) * cut;
      ship.vy -= (ship.vy / speed) * cut;
    }
  }

  // A whisper of drag, so a long glide settles instead of running forever.
  const dragFactor = Math.max(0, 1 - t.drag * dt);
  ship.vx *= dragFactor;
  ship.vy *= dragFactor;

  // The burner has a ceiling; the drift does not need one.
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > t.maxSpeed) {
    ship.vx = (ship.vx / speed) * t.maxSpeed;
    ship.vy = (ship.vy / speed) * t.maxSpeed;
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // The chart has edges. Bounce off them gently instead of falling off the map.
  const margin = 40;
  if (ship.x < margin) { ship.x = margin; ship.vx = Math.abs(ship.vx) * 0.4; }
  if (ship.x > WORLD.width - margin) { ship.x = WORLD.width - margin; ship.vx = -Math.abs(ship.vx) * 0.4; }
  if (ship.y < margin) { ship.y = margin; ship.vy = Math.abs(ship.vy) * 0.4; }
  if (ship.y > WORLD.height - margin) { ship.y = WORLD.height - margin; ship.vy = -Math.abs(ship.vy) * 0.4; }

  // Docked means close to the lighthouse and slow: the tanks refill while the
  // keeper works, and the clock keeps running, so the stop still costs time.
  const homeDistance = Math.hypot(ship.x - WORLD.home.x, ship.y - WORLD.home.y);
  const slow = Math.hypot(ship.vx, ship.vy) < 30;
  ship.docked = homeDistance < t.dockRadius && slow;
  if (ship.docked) {
    ship.fuel = Math.min(t.fuelMax, ship.fuel + t.refuelPerSecond * dt);
  }

  return ship;
}

export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

export function damageShip(ship, amount, now) {
  if (now < ship.invulnerableUntil) return false;
  ship.hull = Math.max(0, ship.hull - amount);
  ship.invulnerableUntil = now + SHIP_TUNING.invulnerableSeconds;
  return true;
}
