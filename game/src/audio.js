// Synthesised sound for Emberfall: no audio files, just WebAudio
// oscillators shaped into card snaps, bell tolls and a slow ember
// ambience. Created lazily on the first user gesture; silent in the
// screenshot harness, which never calls in.

let ctx = null;
let master = null;
let muted = false;
let ambienceTimer = null;

/** Start the audio graph (call from a click or keypress). */
export function initAudio() {
  if (ctx || typeof window === 'undefined' || !window.AudioContext) return;
  ctx = new window.AudioContext();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  startAmbience();
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

function tone(freq, dur, type = 'sine', gain = 0.2, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  env.gain.setValueAtTime(0, t0);
  env.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(env).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(dur, gain = 0.15, filterFreq = 1200, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  const env = ctx.createGain();
  env.gain.value = gain;
  src.connect(filter).connect(env).connect(master);
  src.start(t0);
}

/** One named sound effect. */
export function sfx(name) {
  if (!ctx) return;
  switch (name) {
    case 'card': noise(0.09, 0.12, 2600); tone(520, 0.08, 'triangle', 0.06, 760); break;
    case 'draw': noise(0.07, 0.07, 3400); break;
    case 'slash': noise(0.16, 0.2, 900); tone(220, 0.14, 'sawtooth', 0.05, 90); break;
    case 'hit': tone(140, 0.18, 'sine', 0.3, 60); noise(0.1, 0.14, 500); break;
    case 'block': tone(880, 0.12, 'triangle', 0.12, 660); tone(1320, 0.1, 'sine', 0.06); break;
    case 'burn': noise(0.35, 0.1, 700); tone(180, 0.3, 'sawtooth', 0.04, 320); break;
    case 'heal': [523, 659, 784].forEach((f, i) => tone(f, 0.35, 'sine', 0.09, null, i * 0.09)); break;
    case 'gold': tone(1568, 0.12, 'sine', 0.1); tone(2093, 0.18, 'sine', 0.08, null, 0.07); break;
    case 'bell': tone(196, 1.6, 'sine', 0.28); tone(294, 1.2, 'sine', 0.14); tone(523, 0.7, 'sine', 0.06); break;
    case 'death': tone(320, 0.5, 'sawtooth', 0.1, 50); noise(0.4, 0.12, 400); break;
    case 'victory': [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, 0.6, 'triangle', 0.12, null, i * 0.13)); break;
    case 'defeat': [330, 262, 196, 131].forEach((f, i) => tone(f, 0.8, 'sine', 0.14, null, i * 0.22)); break;
    case 'click': tone(700, 0.05, 'triangle', 0.07); break;
    case 'flask': tone(440, 0.15, 'sine', 0.1, 880); noise(0.12, 0.06, 1800, 0.05); break;
    default: break;
  }
}

/** Slow pentatonic ember-plucks under everything. */
function startAmbience() {
  const scale = [220, 262, 330, 392, 440, 523];
  const pluck = () => {
    if (!muted) {
      const f = scale[Math.floor(Math.random() * scale.length)];
      tone(f, 2.4, 'sine', 0.035);
      tone(f * 2, 1.4, 'sine', 0.012);
    }
    ambienceTimer = setTimeout(pluck, 2600 + Math.random() * 3400);
  };
  ambienceTimer = setTimeout(pluck, 800);
}

export function stopAmbience() {
  if (ambienceTimer) clearTimeout(ambienceTimer);
}
