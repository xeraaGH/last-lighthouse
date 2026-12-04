// render.js: everything the eye sees, drawn on one canvas. The starfield and
// nebulae parallax behind the ship, planets that read as places, the lighthouse
// with its turning beam, beacons dark and lit, the skiff itself with its burner,
// and the whole interface — fuel, clock, hull, log, chart — drawn on top.

import { WORLD } from './config.js';

const TAU = Math.PI * 2;

function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

function ring(ctx, x, y, r, width) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.lineWidth = width;
  ctx.stroke();
}

function drawStarfield(ctx, world, view) {
  for (const layer of world.starLayers) {
    const ox = view.cx * layer.parallax;
    const oy = view.cy * layer.parallax;
    for (const star of layer.stars) {
      const sx = (star.x - ox - view.left) * view.zoom;
      const sy = (star.y - oy - view.top) * view.zoom;
      if (sx < -4 || sx > view.width + 4 || sy < -4 || sy > view.height + 4) continue;
      ctx.globalAlpha = star.brightness;
      ctx.fillStyle = star.tint;
      circle(ctx, sx, sy, star.radius * view.zoom);
    }
  }
  ctx.globalAlpha = 1;
}

function drawNebulae(ctx, world, view) {
  for (const nebula of world.nebulae) {
    const sx = (nebula.x - view.left) * view.zoom;
    const sy = (nebula.y - view.top) * view.zoom;
    const r = nebula.radius * view.zoom;
    if (sx < -r || sx > view.width + r || sy < -r || sy > view.height + r) continue;
    const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
    grad.addColorStop(0, nebula.color + 'cc');
    grad.addColorStop(1, nebula.color + '00');
    ctx.globalAlpha = nebula.alpha * 3.2;
    ctx.fillStyle = grad;
    circle(ctx, sx, sy, r);
  }
  ctx.globalAlpha = 1;
}

function drawPlanet(ctx, planet, view, now) {
  const sx = (planet.x - view.left) * view.zoom;
  const sy = (planet.y - view.top) * view.zoom;
  const r = planet.radius * view.zoom;
  if (sx < -r - 80 || sx > view.width + r + 80 || sy < -r - 80 || sy > view.height + r + 80) return;

  const grad = ctx.createRadialGradient(sx - r * 0.35, sy - r * 0.4, r * 0.1, sx, sy, r);
  grad.addColorStop(0, planet.base);
  grad.addColorStop(1, planet.band);
  ctx.fillStyle = grad;
  circle(ctx, sx, sy, r);

  // Bands, swirls or craters, by kind — the surface has to read as a place.
  ctx.save();
  ctx.beginPath();
  ctx.arc(sx, sy, r, 0, TAU);
  ctx.clip();
  ctx.fillStyle = planet.band;
  if (planet.kind === 'banded') {
    for (let i = -3; i <= 3; i++) {
      ctx.globalAlpha = 0.35;
      ctx.fillRect(sx - r, sy + i * r * 0.28 - r * 0.07, r * 2, r * 0.14);
    }
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = '#e8c890';
    ctx.beginPath();
    ctx.ellipse(sx + r * 0.3, sy + r * 0.35, r * 0.22, r * 0.11, 0.3, 0, TAU);
    ctx.fill();
  } else if (planet.kind === 'ocean') {
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = '#bfe6ef';
    for (let i = 0; i < 5; i++) {
      const yy = sy - r * 0.6 + i * r * 0.3;
      ctx.beginPath();
      ctx.ellipse(sx + Math.sin(now * 0.0002 + i) * r * 0.2, yy, r * 0.5, r * 0.08, 0.1 * i, 0, TAU);
      ctx.fill();
    }
  } else {
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = planet.band;
    const craters = [[-0.3, -0.2, 0.16], [0.25, 0.1, 0.12], [0.05, -0.45, 0.09], [-0.1, 0.4, 0.13]];
    for (const [cx, cy, cr] of craters) circle(ctx, sx + cx * r, sy + cy * r, cr * r);
  }
  ctx.restore();
  ctx.globalAlpha = 1;

  // A thin lit rim on the sunward side and the name beneath, small and plain.
  ctx.strokeStyle = 'rgba(255, 230, 180, 0.35)';
  ctx.lineWidth = 1.5;
  ring(ctx, sx, sy, r, 1.5);
  ctx.fillStyle = 'rgba(220, 228, 245, 0.85)';
  ctx.font = `600 ${Math.max(11, 13 * view.zoom)}px ui-monospace, monospace`;
  ctx.textAlign = 'center';
  ctx.fillText(planet.name.toUpperCase(), sx, sy + r + 20);
  ctx.font = `11px ui-monospace, monospace`;
  ctx.fillStyle = 'rgba(200, 210, 230, 0.6)';
  ctx.fillText(planet.blurb, sx, sy + r + 36);
}

function drawLighthouse(ctx, view, now) {
  const hx = (WORLD.home.x - view.left) * view.zoom;
  const hy = (WORLD.home.y - view.top) * view.zoom;
  const beamAngle = now * 0.00045;

  // The beam turns, slow and wide — the thing the whole game is named for.
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(beamAngle);
  const beamGrad = ctx.createLinearGradient(0, 0, 560 * view.zoom, 0);
  beamGrad.addColorStop(0, 'rgba(255, 214, 130, 0.20)');
  beamGrad.addColorStop(1, 'rgba(255, 214, 130, 0)');
  ctx.fillStyle = beamGrad;
  ctx.beginPath();
  ctx.moveTo(0, -7 * view.zoom);
  ctx.lineTo(560 * view.zoom, -46 * view.zoom);
  ctx.lineTo(560 * view.zoom, 46 * view.zoom);
  ctx.lineTo(0, 7 * view.zoom);
  ctx.closePath();
  ctx.fill();
  ctx.rotate(Math.PI);
  ctx.fill();
  ctx.restore();

  // The station: a ring, a hub, a lamp on top.
  ctx.strokeStyle = 'rgba(255, 214, 130, 0.8)';
  ctx.lineWidth = 2;
  ring(ctx, hx, hy, 44 * view.zoom, 2);
  ctx.fillStyle = '#2a3247';
  circle(ctx, hx, hy, 26 * view.zoom);
  ctx.fillStyle = '#ffd682';
  circle(ctx, hx, hy, 9 * view.zoom);
  ctx.fillStyle = 'rgba(255, 214, 130, 0.9)';
  ctx.font = `600 ${Math.max(11, 12 * view.zoom)}px ui-monospace, monospace`;
  ctx.textAlign = 'center';
  ctx.fillText('THE LAST LIGHTHOUSE', hx, hy - 56 * view.zoom);
  ctx.font = '11px ui-monospace, monospace';
  ctx.fillStyle = 'rgba(200, 210, 230, 0.65)';
  ctx.fillText('dock here to refuel', hx, hy + 62 * view.zoom);
}

function drawBeacon(ctx, beacon, view, now) {
  const sx = (beacon.x - view.left) * view.zoom;
  const sy = (beacon.y - view.top) * view.zoom;
  if (sx < -90 || sx > view.width + 90 || sy < -90 || sy > view.height + 90) return;
  const blink = 0.5 + 0.5 * Math.sin(now * 0.004 + beacon.pulse);

  if (beacon.lit) {
    // A lamp back on: warm glow, a short upright beam, a halo that says done.
    const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, 64 * view.zoom);
    glow.addColorStop(0, 'rgba(255, 200, 90, 0.5)');
    glow.addColorStop(1, 'rgba(255, 200, 90, 0)');
    ctx.fillStyle = glow;
    circle(ctx, sx, sy, 64 * view.zoom);
    ctx.fillStyle = 'rgba(255, 214, 130, 0.85)';
    ctx.fillRect(sx - 1.5, sy - 58 * view.zoom, 3, 58 * view.zoom);
    ctx.fillStyle = '#ffe9a8';
    circle(ctx, sx, sy, 7 * view.zoom);
  } else {
    // Dark: a small mast and a red lamp blinking its last.
    ctx.globalAlpha = 0.35 + 0.55 * blink;
    ctx.fillStyle = '#ff5a4e';
    circle(ctx, sx, sy - 8 * view.zoom, 4 * view.zoom);
    ctx.globalAlpha = 1;
  }

  // The mast and the housing, lit or dark.
  ctx.fillStyle = beacon.lit ? '#8a6a2a' : '#3a4152';
  ctx.fillRect(sx - 2 * view.zoom, sy - 8 * view.zoom, 4 * view.zoom, 16 * view.zoom);
  ctx.fillStyle = beacon.lit ? '#a8842f' : '#2a3040';
  circle(ctx, sx, sy + 10 * view.zoom, 7 * view.zoom);

  // Scan progress: a ring closing in while the keeper holds E.
  if (beacon.scanProgress > 0) {
    ctx.strokeStyle = '#ffd682';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(sx, sy, 30 * view.zoom, -Math.PI / 2, -Math.PI / 2 + TAU * beacon.scanProgress);
    ctx.stroke();
  }

  ctx.fillStyle = beacon.lit ? 'rgba(255, 233, 168, 0.95)' : 'rgba(220, 228, 245, 0.8)';
  ctx.font = `600 ${Math.max(11, 12 * view.zoom)}px ui-monospace, monospace`;
  ctx.textAlign = 'center';
  ctx.fillText(beacon.name.toUpperCase(), sx, sy + 30 * view.zoom);
  if (!beacon.lit) {
    ctx.font = '11px ui-monospace, monospace';
    ctx.fillStyle = 'rgba(255, 120, 110, 0.85)';
    ctx.fillText(beacon.known ? 'DARK — hold E to scan' : '', sx, sy + 46 * view.zoom);
  }
}

function drawAsteroid(ctx, rock, view) {
  const sx = (rock.x - view.left) * view.zoom;
  const sy = (rock.y - view.top) * view.zoom;
  const r = rock.radius * view.zoom;
  if (sx < -r - 10 || sx > view.width + r + 10 || sy < -r - 10 || sy > view.height + r + 10) return;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(rock.rotation);
  ctx.fillStyle = `rgb(${Math.floor(96 * rock.shade)}, ${Math.floor(88 * rock.shade)}, ${Math.floor(80 * rock.shade)})`;
  ctx.beginPath();
  const points = 8;
  for (let i = 0; i < points; i++) {
    const a = (i / points) * TAU;
    const rr = r * (0.78 + 0.22 * Math.sin(i * 2.7 + rock.rotation));
    if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawCache(ctx, cache, view, now) {
  if (!cache.known || cache.taken) return;
  const sx = (cache.x - view.left) * view.zoom;
  const sy = (cache.y - view.top) * view.zoom;
  const bob = Math.sin(now * 0.003) * 4;
  ctx.fillStyle = '#7ee2a8';
  ctx.font = `600 ${Math.max(11, 12 * view.zoom)}px ui-monospace, monospace`;
  ctx.textAlign = 'center';
  ctx.fillText('FUEL CACHE — 30 UNITS', sx, sy - 18 * view.zoom + bob);
  ctx.strokeStyle = 'rgba(126, 226, 168, 0.9)';
  ctx.lineWidth = 2;
  ring(ctx, sx, sy + bob, 12 * view.zoom, 2);
  circle(ctx, sx, sy + bob, 4 * view.zoom);
}

function drawShip(ctx, ship, view, now) {
  const sx = (ship.x - view.left) * view.zoom;
  const sy = (ship.y - view.top) * view.zoom;
  const blink = now < ship.invulnerableUntil && Math.floor(now / 90) % 2 === 0;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ship.angle + Math.PI / 2);
  ctx.scale(view.zoom, view.zoom);
  ctx.globalAlpha = blink ? 0.35 : 1;

  // Burner flame, only while the throttle is open.
  if (ship.thrusting) {
    const flicker = 14 + Math.random() * 10;
    const grad = ctx.createLinearGradient(0, 10, 0, 10 + flicker + 14);
    grad.addColorStop(0, 'rgba(255, 220, 120, 0.95)');
    grad.addColorStop(0.5, 'rgba(255, 140, 60, 0.8)');
    grad.addColorStop(1, 'rgba(255, 80, 40, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-5, 10);
    ctx.lineTo(0, 10 + flicker + 12);
    ctx.lineTo(5, 10);
    ctx.closePath();
    ctx.fill();
  }

  // The skiff: a long nose, swept wings, twin pods, a lamp mast on the spine.
  // One silhouette, readable at a glance — the ship you know.
  ctx.fillStyle = '#c8d2e0';
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.lineTo(5, -2);
  ctx.lineTo(13, 8);
  ctx.lineTo(6, 6);
  ctx.lineTo(4, 11);
  ctx.lineTo(-4, 11);
  ctx.lineTo(-6, 6);
  ctx.lineTo(-13, 8);
  ctx.lineTo(-5, -2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5a6b8a';
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.lineTo(3, -2);
  ctx.lineTo(-3, -2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd682';
  circle(ctx, 0, -15, 2.2);
  ctx.fillStyle = '#8a97ad';
  circle(ctx, -11, 7, 2.4);
  circle(ctx, 11, 7, 2.4);
  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawParticles(ctx, particles, view) {
  for (const p of particles) {
    const sx = (p.x - view.left) * view.zoom;
    const sy = (p.y - view.top) * view.zoom;
    if (sx < 0 || sx > view.width || sy < 0 || sy > view.height) continue;
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    circle(ctx, sx, sy, p.radius * view.zoom);
  }
  ctx.globalAlpha = 1;
}

function drawWaypoint(ctx, ship, input, view) {
  if (!input.waypoint) return;
  const wx = (input.waypoint.x - view.left) * view.zoom;
  const wy = (input.waypoint.y - view.top) * view.zoom;
  const sx = (ship.x - view.left) * view.zoom;
  const sy = (ship.y - view.top) * view.zoom;
  ctx.strokeStyle = 'rgba(255, 214, 130, 0.45)';
  ctx.setLineDash([6, 8]);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(wx, wy);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(255, 214, 130, 0.9)';
  ring(ctx, wx, wy, 8, 2);
  const d = Math.hypot(input.waypoint.x - ship.x, input.waypoint.y - ship.y);
  ctx.fillStyle = 'rgba(255, 214, 130, 0.9)';
  ctx.font = '11px ui-monospace, monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`${Math.round(d)} km`, wx + 12, wy - 8);
}

function drawPulse(ctx, ship, pulse, view) {
  if (!pulse.active) return;
  const sx = (ship.x - view.left) * view.zoom;
  const sy = (ship.y - view.top) * view.zoom;
  ctx.strokeStyle = `rgba(140, 200, 255, ${0.7 * (1 - pulse.age / pulse.life)})`;
  ctx.lineWidth = 2;
  ring(ctx, sx, sy, pulse.radius * view.zoom, 2);
}

function drawCompass(ctx, ship, world, input, view) {
  // An arrow at the ship's edge pointing at the next dark lamp (or the waypoint).
  let target = null;
  if (input.waypoint) target = input.waypoint;
  else {
    let best = null;
    let bestD = Infinity;
    for (const b of world.beacons) {
      if (b.lit || !b.known) continue;
      const d = Math.hypot(b.x - ship.x, b.y - ship.y);
      if (d < bestD) { bestD = d; best = b; }
    }
    if (best) target = best;
  }
  if (!target) return;
  const angle = Math.atan2(target.y - ship.y, target.x - ship.x);
  const sx = (ship.x - view.left) * view.zoom;
  const sy = (ship.y - view.top) * view.zoom;
  const ax = sx + Math.cos(angle) * 44;
  const ay = sy + Math.sin(angle) * 44;
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(angle);
  ctx.fillStyle = 'rgba(255, 214, 130, 0.9)';
  ctx.beginPath();
  ctx.moveTo(10, 0);
  ctx.lineTo(-6, -6);
  ctx.lineTo(-6, 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  const d = Math.hypot(target.x - ship.x, target.y - ship.y);
  ctx.fillStyle = 'rgba(255, 214, 130, 0.85)';
  ctx.font = '11px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`${target.name ? target.name.toUpperCase() + ' — ' : ''}${Math.round(d)} km`, ax, ay - 14);
}

export function drawScene(ctx, state, view, now, options = {}) {
  ctx.fillStyle = '#05070f';
  ctx.fillRect(0, 0, view.width, view.height);
  drawNebulae(ctx, state.world, view);
  drawStarfield(ctx, state.world, view);
  for (const planet of state.world.planets) drawPlanet(ctx, planet, view, now);
  drawLighthouse(ctx, view, now);
  for (const beacon of state.world.beacons) {
    if (beacon.known) drawBeacon(ctx, beacon, view, now);
  }
  drawCache(ctx, state.world.cache, view, now);
  for (const rock of state.world.asteroids) drawAsteroid(ctx, rock, view);
  drawWaypoint(ctx, state.ship, state.input, view);
  drawPulse(ctx, state.ship, state.pulse, view);
  drawParticles(ctx, state.particles, view);
  // Title, win and lose screens sit over a wide vista of the chart, with no
  // skiff parked in the middle of the words.
  if (!options.hideShip) drawShip(ctx, state.ship, view, now);
  if (!options.hideShip) drawCompass(ctx, state.ship, state.world, state.input, view);
}
