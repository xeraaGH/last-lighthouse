// Sound, synthesized and nothing else: no audio files, no network, just the
// WebAudio oscillator the browser already has. A low hum while the burner is
// lit, a blip for a scan, a small chime when a lamp comes back, a thud for rock.

export function createAudio() {
  return {
    context: null,
    master: null,
    hum: null,
    humGain: null,
    muted: false,
    started: false,
  };
}

function ensureContext(audio) {
  if (audio.context) return audio.context;
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  audio.context = new Ctor();
  audio.master = audio.context.createGain();
  audio.master.gain.value = 0.5;
  audio.master.connect(audio.context.destination);
  return audio.context;
}

export function unlockAudio(audio) {
  const ctx = ensureContext(audio);
  if (!ctx) return;
  if (ctx.state === 'suspended') void ctx.resume();
  audio.started = true;
}

export function setAudioMuted(audio, muted) {
  audio.muted = muted;
  if (audio.master) audio.master.gain.value = muted ? 0 : 0.5;
}

function blip(audio, frequency, duration, type, volume, when = 0) {
  const ctx = ensureContext(audio);
  if (!ctx || audio.muted) return;
  const start = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, start);
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(volume, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain);
  gain.connect(audio.master);
  osc.start(start);
  osc.stop(start + duration + 0.05);
}

export function playScanTick(audio) {
  blip(audio, 880, 0.07, 'sine', 0.16);
}

export function playRelight(audio) {
  // A lamp coming back: three notes climbing, then one held a little longer.
  blip(audio, 523.25, 0.16, 'triangle', 0.22, 0);
  blip(audio, 659.25, 0.16, 'triangle', 0.22, 0.12);
  blip(audio, 783.99, 0.34, 'triangle', 0.24, 0.24);
}

export function playPickup(audio) {
  blip(audio, 392, 0.1, 'sine', 0.2, 0);
  blip(audio, 587.33, 0.18, 'sine', 0.2, 0.08);
}

export function playThud(audio) {
  blip(audio, 90, 0.22, 'sawtooth', 0.3);
}

export function playWin(audio) {
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => blip(audio, f, 0.4, 'triangle', 0.2, i * 0.16));
}

export function playLose(audio) {
  blip(audio, 220, 0.5, 'sawtooth', 0.16, 0);
  blip(audio, 164.81, 0.8, 'sawtooth', 0.16, 0.35);
}

// The burner hum: a sawtooth held low, its gain following the throttle. It
// starts on the first keypress (browsers want a gesture first) and never
// restarts — the gain just rides up and down.
export function setThrustHum(audio, thrusting) {
  const ctx = ensureContext(audio);
  if (!ctx || !audio.started) return;
  if (!audio.hum) {
    audio.hum = ctx.createOscillator();
    audio.hum.type = 'sawtooth';
    audio.hum.frequency.value = 52;
    audio.humGain = ctx.createGain();
    audio.humGain.gain.value = 0;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    audio.hum.connect(filter);
    filter.connect(audio.humGain);
    audio.humGain.connect(audio.master);
    audio.hum.start();
  }
  const target = thrusting && !audio.muted ? 0.05 : 0;
  audio.humGain.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
}
