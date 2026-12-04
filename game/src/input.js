// Input: the keys and the mouse, read into one plain object the game loop
// polls. WASD or arrows fly, E works a beacon, Space pings, M mutes, R restarts,
// Enter launches. Clicking the chart sets a waypoint the compass follows.

export function createInput() {
  return {
    left: false,
    right: false,
    thrust: false,
    brake: false,
    scan: false,
    pulseQueued: false,
    waypoint: null, // {x, y} in world coordinates, or null
    targetBeacon: null,
    pressed: {}, // edge-triggered keys, consumed by the loop each frame
  };
}

const KEYMAP = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'thrust',
  KeyW: 'thrust',
  ArrowDown: 'brake',
  KeyS: 'brake',
  KeyE: 'scan',
};

// `getInput` returns the live input object, so the listeners stay attached once
// and keep working after a restart swaps the state underneath them.
export function attachInput(getInput, canvas, toWorld) {
  const down = (event) => {
    if (event.repeat) return;
    const input = getInput();
    const action = KEYMAP[event.code];
    if (action) {
      input[action] = true;
      event.preventDefault();
    }
    if (event.code === 'Space') {
      input.pulseQueued = true;
      event.preventDefault();
    }
    input.pressed[event.code] = true;
  };
  const up = (event) => {
    const action = KEYMAP[event.code];
    if (action) getInput()[action] = false;
  };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  window.addEventListener('blur', () => {
    const input = getInput();
    input.left = input.right = input.thrust = input.brake = input.scan = false;
  });

  canvas.addEventListener('pointerdown', (event) => {
    const worldPoint = toWorld(event.clientX, event.clientY);
    if (worldPoint) {
      const input = getInput();
      input.waypoint = worldPoint;
      input.targetBeacon = null;
    }
  });
}

export function consumePress(input, code) {
  if (input.pressed[code]) {
    input.pressed[code] = false;
    return true;
  }
  return false;
}

export function clearPresses(input) {
  input.pressed = {};
}
