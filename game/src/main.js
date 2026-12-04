// main.js: the loop. One animation frame at a time it reads the keys, steps
// the ship, works the beacons, counts the clock down, and draws the scene and
// the interface. Title, playing, won, lost — four phases, one loop.

import { WORLD, MISSION, SHIP_TUNING, LOG_OPENING } from './config.js';
import { buildWorld, countLitBeacons } from './world.js';
import { createShip, stepShip, shipSpeed, damageShip } from './ship.js';
import { stepScan, createPulse, firePulse, stepPulse } from './scan.js';
import { applyRelight, stepCache, beaconsRemaining } from './beacons.js';
import { createLog } from './log.js';
import {
  createAudio,
  unlockAudio,
  setAudioMuted,
  playScanTick,
  playRelight,
  playPickup,
  playThud,
  playWin,
  playLose,
  setThrustHum,
} from './audio.js';
import { createInput, attachInput, consumePress, clearPresses } from './input.js';
import { drawScene } from './render.js';
import { drawHud, drawTitle, drawWin, drawLose } from './hud.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');

const VIEW_WIDTH = 1280;
const VIEW_HEIGHT = 720;

function resizeCanvas() {
  const scale = Math.min(window.innerWidth / VIEW_WIDTH, window.innerHeight / VIEW_HEIGHT);
  canvas.width = Math.floor(VIEW_WIDTH * scale * window.devicePixelRatio);
  canvas.height = Math.floor(VIEW_HEIGHT * scale * window.devicePixelRatio);
  canvas.style.width = `${Math.floor(VIEW_WIDTH * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_HEIGHT * scale)}px`;
}

function createState() {
  const world = buildWorld(WORLD.seed);
  const ship = createShip();
  const log = createLog(LOG_OPENING);
  const input = createInput();
  const audio = createAudio();
  return {
    phase: 'title', // title | playing | won | lost
    world,
    ship,
    log,
    input,
    audio,
    pulse: createPulse(),
    particles: [],
    score: 0,
    timeLeft: MISSION.timeSeconds,
    loseReason: null,
    nearBeacon: null,
    elapsed: 0,
    lastScanTick: 0,
    zoom: 1, // a shot may pull the camera back to show more of the chart
    frozen: false, // a shot holds the moment still: nothing steps, only draws
  };
}

let state = createState();

// The camera follows the skiff, clamped to the chart's edges. A shot may pull
// it back (zoom < 1) to show more of the chart in one frame.
function cameraFor(state) {
  const zoom = state.zoom ?? 1;
  const cx = Math.max(VIEW_WIDTH / 2 / zoom, Math.min(WORLD.width - VIEW_WIDTH / 2 / zoom, state.ship.x));
  const cy = Math.max(VIEW_HEIGHT / 2 / zoom, Math.min(WORLD.height - VIEW_HEIGHT / 2 / zoom, state.ship.y));
  return {
    cx,
    cy,
    zoom,
    left: cx - VIEW_WIDTH / 2 / zoom,
    top: cy - VIEW_HEIGHT / 2 / zoom,
    width: VIEW_WIDTH,
    height: VIEW_HEIGHT,
  };
}

// The wide vista behind the title, win and lose screens: the lighthouse at the
// centre of the chart, the beacons around it, no skiff in the words' way.
function vistaView() {
  const zoom = 0.55;
  return {
    cx: WORLD.home.x,
    cy: WORLD.home.y,
    zoom,
    left: WORLD.home.x - VIEW_WIDTH / 2 / zoom,
    top: WORLD.home.y - VIEW_HEIGHT / 2 / zoom,
    width: VIEW_WIDTH,
    height: VIEW_HEIGHT,
  };
}

function spawnThrustParticles(state, dt) {
  const ship = state.ship;
  if (!ship.thrusting) return;
  const backX = ship.x - Math.cos(ship.angle) * 14;
  const backY = ship.y - Math.sin(ship.angle) * 14;
  for (let i = 0; i < 2; i++) {
    state.particles.push({
      x: backX + (Math.random() - 0.5) * 6,
      y: backY + (Math.random() - 0.5) * 6,
      vx: -Math.cos(ship.angle) * 90 + (Math.random() - 0.5) * 30,
      vy: -Math.sin(ship.angle) * 90 + (Math.random() - 0.5) * 30,
      radius: 2.5,
      color: Math.random() < 0.5 ? '#ffcf7a' : '#ff8a3c',
      life: 0.45,
      maxLife: 0.45,
    });
  }
  void dt;
}

function stepParticles(state, dt) {
  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
}

function checkAsteroidHits(state, now) {
  const ship = state.ship;
  for (const rock of state.world.asteroids) {
    const d = Math.hypot(rock.x - ship.x, rock.y - ship.y);
    if (d < rock.radius + 12) {
      if (damageShip(ship, SHIP_TUNING.asteroidHit, now)) {
        playThud(state.audio);
        // Bounce off the rock, hard enough to feel.
        const nx = (ship.x - rock.x) / d;
        const ny = (ship.y - rock.y) / d;
        ship.vx = nx * 140;
        ship.vy = ny * 140;
        state.log.addEntry('Rock strike. Hull took a hit — mind the belt.');
      }
      break;
    }
  }
}

function stepPlanets(state, dt) {
  for (const planet of state.world.planets) planet.angle += dt * 0.02;
  for (const rock of state.world.asteroids) {
    rock.rotation += rock.spin * dt;
    rock.x += rock.driftX * dt;
    rock.y += rock.driftY * dt;
    if (rock.x < 60 || rock.x > WORLD.width - 60) rock.driftX *= -1;
    if (rock.y < 60 || rock.y > WORLD.height - 60) rock.driftY *= -1;
  }
}

function endRun(state, reason) {
  state.phase = 'lost';
  state.loseReason = reason;
  playLose(state.audio);
  setThrustHum(state.audio, false);
}

function stepPlaying(state, dt, now) {
  state.elapsed += dt;
  state.timeLeft -= dt;

  stepShip(state.ship, state.input, dt, now);
  stepPlanets(state, dt);
  spawnThrustParticles(state, dt);
  stepParticles(state, dt);
  stepPulse(state.pulse, dt);
  setThrustHum(state.audio, state.ship.thrusting);

  if (state.input.pulseQueued) {
    state.input.pulseQueued = false;
    firePulse(state.pulse);
  }

  const { inRange, relit } = stepScan(state.world, state.ship, state.input.scan, dt);
  state.nearBeacon = inRange;
  if (inRange && state.input.scan && now - state.lastScanTick > 350) {
    state.lastScanTick = now;
    playScanTick(state.audio);
  }
  if (relit) {
    applyRelight(state.world, relit, state.log, (points) => {
      state.score += points;
    });
    playRelight(state.audio);
    statusLine.textContent = `${relit.name} relit. ${countLitBeacons(state.world)} of 6 beacons lit.`;
    if (beaconsRemaining(state.world) === 0) {
      const fuelBonus = Math.round(state.ship.fuel) * MISSION.winFuelBonusPerUnit;
      const timeBonus = Math.round(state.timeLeft) * MISSION.winTimeBonusPerSecond;
      state.score += fuelBonus + timeBonus;
      state.phase = 'won';
      playWin(state.audio);
      setThrustHum(state.audio, false);
      statusLine.textContent = `Chart complete. Final score ${state.score}.`;
      return;
    }
  }

  if (stepCache(state.world, state.ship, state.log)) {
    playPickup(state.audio);
  }

  checkAsteroidHits(state, now);

  // Clicking a beacon on the chart targets it; the compass follows the target.
  if (state.input.waypoint) {
    const d = Math.hypot(state.input.waypoint.x - state.ship.x, state.input.waypoint.y - state.ship.y);
    if (d < 40) state.input.waypoint = null;
  }

  if (state.ship.hull <= 0) return endRun(state, 'hull');
  if (state.ship.fuel <= 0 && shipSpeed(state.ship) < 8 && !state.ship.docked) {
    return endRun(state, 'fuel');
  }
  if (state.timeLeft <= 0) return endRun(state, 'time');
}

function restart() {
  // Fresh state; the input listeners were attached once at start and read the
  // live input object, so nothing re-attaches here.
  state = createState();
  window.__game = state;
}

// Screen pixels to world coordinates, through the camera — for click-to-course.
function screenToWorld(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = VIEW_WIDTH / rect.width;
  const scaleY = VIEW_HEIGHT / rect.height;
  const view = cameraFor(state);
  return {
    x: view.left + (clientX - rect.left) * scaleX / view.zoom,
    y: view.top + (clientY - rect.top) * scaleY / view.zoom,
  };
}

function frame(now) {
  const dt = Math.min(0.05, (now - frame.last) / 1000 || 0.016);
  frame.last = now;

  if (consumePress(state.input, 'Enter') && state.phase === 'title') {
    state.phase = 'playing';
    unlockAudio(state.audio);
    statusLine.textContent = 'Relight run started. Six beacons, one tank of fuel.';
  }
  if (consumePress(state.input, 'KeyR') && (state.phase === 'won' || state.phase === 'lost')) {
    restart();
    state.phase = 'playing';
    unlockAudio(state.audio);
  }
  if (consumePress(state.input, 'KeyM')) {
    setAudioMuted(state.audio, !state.audio.muted);
  }
  if (state.phase === 'playing' && !state.frozen) stepPlaying(state, dt, now);
  clearPresses(state.input);

  // Playing follows the skiff; the other screens sit over the wide vista.
  const view = state.phase === 'playing' ? cameraFor(state) : vistaView();
  ctx.setTransform(canvas.width / VIEW_WIDTH, 0, 0, canvas.height / VIEW_HEIGHT, 0, 0);
  drawScene(ctx, state, view, now, { hideShip: state.phase !== 'playing' });
  if (state.phase === 'playing') drawHud(ctx, state, VIEW_WIDTH, VIEW_HEIGHT);
  else if (state.phase === 'title') drawTitle(ctx, VIEW_WIDTH, VIEW_HEIGHT);
  else if (state.phase === 'won') drawWin(ctx, state, VIEW_WIDTH, VIEW_HEIGHT);
  else drawLose(ctx, state, VIEW_WIDTH, VIEW_HEIGHT);

  requestAnimationFrame(frame);
}
frame.last = 0;

function start() {
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);
  attachInput(() => state.input, canvas, screenToWorld);

  // Screenshot staging: ?shot=cover puts the game in a fixed mid-flight moment.
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot) {
    applyShot(state, shot);
    unlockAudio(state.audio);
  }

  // For playtesting and screenshots: the live state, reachable from the console.
  window.__game = state;
  requestAnimationFrame(frame);
}

start();
