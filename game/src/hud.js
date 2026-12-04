// The interface on top of the scene: fuel, clock, hull, score, the beacon
// count, the keeper's log, the little chart in the corner — and the three
// screens that bookend a run: title, chart complete, and the ways a run ends.

import { WORLD, MISSION } from './config.js';
import { countLitBeacons } from './world.js';
import { latestLogLines } from './log.js';

function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function bar(ctx, x, y, width, height, fraction, fill, label) {
  ctx.fillStyle = 'rgba(8, 12, 24, 0.72)';
  ctx.fillRect(x - 2, y - 2, width + 4, height + 4);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.fillRect(x, y, width, height);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, width * Math.max(0, Math.min(1, fraction)), height);
  ctx.fillStyle = '#e8ecf5';
  ctx.font = '600 12px ui-monospace, monospace';
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y - 6);
}

function drawLogPanel(ctx, state, width) {
  const lines = latestLogLines(state.log, 5);
  const panelWidth = 340;
  const x = width - panelWidth - 16;
  const y = 16;
  const lineHeight = 17;
  // Wrap first, so the panel is exactly as tall as its lines.
  const wrapped = lines.map((entry) => ({ entry, text: wrapText(ctx, entry.text, panelWidth - 20).slice(0, 2) }));
  const totalLines = wrapped.reduce((sum, w) => sum + w.text.length, 0);
  const height = 26 + totalLines * lineHeight + 4;
  ctx.fillStyle = 'rgba(8, 12, 24, 0.72)';
  ctx.fillRect(x, y, panelWidth, height);
  ctx.strokeStyle = 'rgba(255, 214, 130, 0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, panelWidth, height);
  ctx.fillStyle = '#ffd682';
  ctx.font = '600 12px ui-monospace, monospace';
  ctx.textAlign = 'left';
  ctx.fillText("KEEPER'S LOG", x + 10, y + 17);
  ctx.font = '12px ui-monospace, monospace';
  let cursor = y + 38;
  for (const { entry, text } of wrapped) {
    ctx.fillStyle = entry.fresh ? '#ffe9a8' : 'rgba(220, 228, 245, 0.82)';
    for (const line of text) {
      ctx.fillText(line, x + 10, cursor);
      cursor += lineHeight;
    }
  }
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line === '' ? word : `${line} ${word}`;
    if (ctx.measureText(test).width > maxWidth && line !== '') {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}

function drawMinimap(ctx, state, width, height) {
  const mapWidth = 170;
  const mapHeight = 122;
  const x = 16;
  const y = height - mapHeight - 16;
  const scaleX = mapWidth / WORLD.width;
  const scaleY = mapHeight / WORLD.height;
  ctx.fillStyle = 'rgba(8, 12, 24, 0.72)';
  ctx.fillRect(x, y, mapWidth, mapHeight);
  ctx.strokeStyle = 'rgba(255, 214, 130, 0.35)';
  ctx.strokeRect(x, y, mapWidth, mapHeight);
  for (const planet of state.world.planets) {
    ctx.fillStyle = '#8a97ad';
    ctx.beginPath();
    ctx.arc(x + planet.x * scaleX, y + planet.y * scaleY, Math.max(2, planet.radius * scaleX), 0, Math.PI * 2);
    ctx.fill();
  }
  for (const beacon of state.world.beacons) {
    if (!beacon.known) continue;
    ctx.fillStyle = beacon.lit ? '#ffd682' : '#ff5a4e';
    ctx.beginPath();
    ctx.arc(x + beacon.x * scaleX, y + beacon.y * scaleY, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  if (state.world.cache.known && !state.world.cache.taken) {
    ctx.fillStyle = '#7ee2a8';
    ctx.beginPath();
    ctx.arc(x + state.world.cache.x * scaleX, y + state.world.cache.y * scaleY, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffd682';
  ctx.beginPath();
  ctx.arc(x + WORLD.home.x * scaleX, y + WORLD.home.y * scaleY, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x + state.ship.x * scaleX, y + state.ship.y * scaleY, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(220, 228, 245, 0.75)';
  ctx.font = '10px ui-monospace, monospace';
  ctx.textAlign = 'left';
  ctx.fillText('CHART', x + 4, y + 12);
}

export function drawHud(ctx, state, width, height) {
  const lit = countLitBeacons(state.world);
  const fuelFraction = state.ship.fuel / 100;
  const fuelColor = fuelFraction > 0.35 ? '#7ee2a8' : fuelFraction > 0.15 ? '#ffd682' : '#ff5a4e';
  bar(ctx, 16, 46, 210, 12, fuelFraction, fuelColor, `FUEL ${Math.round(state.ship.fuel)}`);
  bar(ctx, 16, 84, 210, 12, state.ship.hull / 100, '#8ac8ff', `HULL ${Math.round(state.ship.hull)}`);

  ctx.fillStyle = state.timeLeft < 60 ? '#ff8a80' : '#e8ecf5';
  ctx.font = '600 20px ui-monospace, monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`TIME ${formatClock(state.timeLeft)}`, 16, 128);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#e8ecf5';
  ctx.font = '600 16px ui-monospace, monospace';
  ctx.fillText(`BEACONS ${lit}/6`, width - 372, 116);
  ctx.fillText(`SCORE ${state.score}`, width - 372, 138);

  drawLogPanel(ctx, state, width);
  drawMinimap(ctx, state, width, height);

  // Context hints, bottom centre — only the one that applies right now.
  ctx.textAlign = 'center';
  ctx.font = '13px ui-monospace, monospace';
  let hint = 'WASD / arrows to fly · Space to ping · click the chart to set a course';
  if (state.nearBeacon) hint = 'Hold E — bring the lamp back';
  else if (state.ship.docked) hint = 'Docked — tanks refilling. The clock is still running.';
  else if (state.ship.fuel < 20) hint = 'Fuel low. Head for the lighthouse — the gold arrow knows the way.';
  ctx.fillStyle = 'rgba(8, 12, 24, 0.72)';
  const hintWidth = ctx.measureText(hint).width + 24;
  ctx.fillRect(width / 2 - hintWidth / 2, height - 34, hintWidth, 22);
  ctx.fillStyle = '#ffd682';
  ctx.fillText(hint, width / 2, height - 19);
}

function overlay(ctx, width, height, title, lines, accent) {
  ctx.fillStyle = 'rgba(4, 6, 14, 0.86)';
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = 'center';
  ctx.fillStyle = accent;
  ctx.font = '600 44px ui-monospace, monospace';
  ctx.fillText(title, width / 2, height / 2 - 90);
  ctx.fillStyle = '#e8ecf5';
  ctx.font = '16px ui-monospace, monospace';
  lines.forEach((line, i) => ctx.fillText(line, width / 2, height / 2 - 48 + i * 26));
}

export function drawTitle(ctx, width, height) {
  overlay(ctx, width, height, 'THE LAST LIGHTHOUSE', [
    'Keeper of the lighthouse at the edge of charted space.',
    'Six beacons have gone dark. Fly the skiff out, relight them all,',
    'and bring the chart home before the fuel — or the clock — runs out.',
    '',
    'WASD / arrows — fly      E — scan a beacon      Space — ping the chart',
    'Click the chart to set a course      M — mute      R — restart',
    '',
    'Press ENTER to launch',
  ], '#ffd682');
}

export function drawWin(ctx, state, width, height) {
  const fuelBonus = Math.round(state.ship.fuel) * MISSION.winFuelBonusPerUnit;
  const timeBonus = Math.round(state.timeLeft) * MISSION.winTimeBonusPerSecond;
  overlay(ctx, width, height, 'CHART COMPLETE', [
    'All six lamps burn again. The dark past Terminus is nobody’s problem now.',
    '',
    `Beacons relit: 6/6      Fuel left: ${Math.round(state.ship.fuel)}  (+${fuelBonus})`,
    `Time left: ${formatClock(state.timeLeft)}  (+${timeBonus})`,
    `Final score: ${state.score + fuelBonus + timeBonus}`,
    '',
    'Press R to fly it again',
  ], '#7ee2a8');
}

export function drawLose(ctx, state, width, height) {
  const reasons = {
    fuel: 'The tank ran dry out past the last lamp. The skiff drifts, dark,',
    time: 'The clock ran out. Six lamps, and the dark keeps the ones still out.',
    hull: 'The skiff came apart on the rocks. The lighthouse keeps turning alone.',
  };
  overlay(ctx, width, height, 'THE LIGHT DIES', [
    reasons[state.loseReason] || reasons.fuel,
    `Beacons relit: ${countLitBeacons(state.world)}/6      Score: ${state.score}`,
    '',
    'Press R to fly it again',
  ], '#ff8a80');
}
