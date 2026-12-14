// All sound is synthesized with WebAudio: water, birds, the cast, the plop,
// the bite, reel clicks, and a little jingle that grows with the rarity.
// Nothing loads; the context wakes on the first input, as browsers require.

let ctx = null;
let master = null;
let muted = false;
let ambientTimer = 0;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  startWater();
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.5;
}

function tone(freq, dur, { type = 'sine', gain = 0.2, slide = 0, delay = 0 } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(dur, { gain = 0.2, freq = 900, q = 0.8, delay = 0, slide = 0 } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(freq, t0);
  if (slide) filter.frequency.exponentialRampToValueAtTime(Math.max(60, freq + slide), t0 + dur);
  filter.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

function startWater() {
  // Looping filtered noise, slowly breathing — the lake itself.
  const len = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i += 1) {
    last = last * 0.97 + (Math.random() * 2 - 1) * 0.03;
    data[i] = last * 2.4;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  const g = ctx.createGain();
  g.gain.value = 0.16;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.09;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.06;
  lfo.connect(lfoGain).connect(g.gain);
  src.connect(filter).connect(g).connect(master);
  src.start();
  lfo.start();
}

/** Occasional birdsong / frog, called from the main loop. */
export function updateAmbient(dt, hour) {
  if (!ctx || muted) return;
  ambientTimer -= dt;
  if (ambientTimer > 0) return;
  ambientTimer = 2.5 + Math.random() * 5;
  if (hour < 17.5) {
    const base = 2100 + Math.random() * 900;
    tone(base, 0.14, { gain: 0.045, slide: 500 });
    tone(base * 1.12, 0.11, { gain: 0.04, slide: -300, delay: 0.16 });
  } else {
    tone(190, 0.22, { type: 'triangle', gain: 0.07, slide: -40 }); // frog
    if (Math.random() < 0.5) tone(175, 0.2, { type: 'triangle', gain: 0.06, delay: 0.3 });
  }
}

export function playEvent(name) {
  if (!ctx || muted) return;
  switch (name) {
    case 'charge': tone(220, 0.3, { type: 'triangle', gain: 0.05, slide: 160 }); break;
    case 'cast': noise(0.5, { gain: 0.16, freq: 1600, slide: -1100, q: 1.6 }); break;
    case 'plop': tone(420, 0.16, { gain: 0.22, slide: -260 }); noise(0.12, { gain: 0.1, freq: 700 }); break;
    case 'nibble': tone(880, 0.07, { gain: 0.08 }); break;
    case 'bite':
      noise(0.35, { gain: 0.3, freq: 1100, slide: -500 });
      tone(660, 0.18, { type: 'triangle', gain: 0.18, slide: 330 });
      break;
    case 'hook': tone(520, 0.14, { type: 'triangle', gain: 0.2, slide: 260 }); break;
    case 'perfectHook':
      [660, 880, 1320].forEach((f, i) => tone(f, 0.16, { type: 'triangle', gain: 0.16, delay: i * 0.06 }));
      break;
    case 'reelClick': noise(0.03, { gain: 0.05, freq: 2600, q: 4 }); break;
    case 'run': noise(0.4, { gain: 0.14, freq: 900, slide: 700 }); break;
    case 'snap': noise(0.16, { gain: 0.3, freq: 3200, q: 2 }); tone(180, 0.3, { gain: 0.12, slide: -90 }); break;
    case 'miss': tone(330, 0.25, { type: 'triangle', gain: 0.12, slide: -130 }); break;
    case 'scare': noise(0.2, { gain: 0.12, freq: 800 }); break;
    case 'denied': tone(196, 0.18, { type: 'square', gain: 0.06 }); break;
    case 'coin': [1320, 1760].forEach((f, i) => tone(f, 0.12, { gain: 0.12, delay: i * 0.05 })); break;
    case 'buy': [880, 1174, 1568].forEach((f, i) => tone(f, 0.14, { type: 'triangle', gain: 0.13, delay: i * 0.05 })); break;
    case 'catch': [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, { type: 'triangle', gain: 0.15, delay: i * 0.08 })); break;
    case 'fanfare':
      [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => tone(f, 0.34, { type: 'triangle', gain: 0.16, delay: i * 0.09 }));
      noise(0.6, { gain: 0.06, freq: 5200, delay: 0.2 });
      break;
    case 'dayend': [392, 494, 587, 784].forEach((f, i) => tone(f, 0.4, { type: 'sine', gain: 0.13, delay: i * 0.14 })); break;
    default: break;
  }
}
