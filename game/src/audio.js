// All sound is synthesised with WebAudio — no files, no network.
// A soft lake bed (filtered noise), birds by day, crickets by night,
// and short cues for casting, bites, the reel and the catch.

let ctx = null;
let master = null;
let muted = false;
let bedStarted = false;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  startBed();
}

export function setMuted(m) {
  muted = m;
  if (master) master.gain.value = m ? 0 : 0.5;
}
export function isMuted() { return muted; }

function noiseBuffer(seconds) {
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return buf;
}

function startBed() {
  if (bedStarted || !ctx) return;
  bedStarted = true;
  // Water lapping: looped noise through a slowly breathing lowpass.
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(4);
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  const gain = ctx.createGain();
  gain.gain.value = 0.035;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.13;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 160;
  lfo.connect(lfoGain).connect(filter.frequency);
  src.connect(filter).connect(gain).connect(master);
  src.start();
  lfo.start();
}

function tone(freq, dur, { type = 'sine', vol = 0.15, slide = 0, delay = 0 } = {}) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(vol, t + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

function noiseHit(dur, { freq = 900, vol = 0.12, delay = 0, q = 0.8 } = {}) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(dur + 0.05);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  filter.Q.value = q;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(gain).connect(master);
  src.start(t);
}

export const sfx = {
  cast() { noiseHit(0.35, { freq: 1400, vol: 0.08 }); },
  splash(big = false) {
    noiseHit(big ? 0.5 : 0.28, { freq: big ? 500 : 800, vol: big ? 0.2 : 0.12 });
    tone(big ? 180 : 320, 0.18, { slide: -120, vol: 0.06 });
  },
  nibble() { tone(880, 0.07, { vol: 0.05 }); },
  bite() { tone(1320, 0.1, { vol: 0.14 }); tone(1760, 0.14, { vol: 0.12, delay: 0.07 }); },
  hook(perfect) {
    noiseHit(0.2, { freq: 2000, vol: 0.1 });
    tone(perfect ? 1046 : 784, 0.16, { type: 'triangle', vol: 0.16 });
    if (perfect) tone(1568, 0.22, { type: 'triangle', vol: 0.14, delay: 0.08 });
  },
  reelClick() { noiseHit(0.03, { freq: 2600, vol: 0.045, q: 4 }); },
  strain() { tone(140, 0.12, { type: 'sawtooth', vol: 0.035, slide: 60 }); },
  snap() { noiseHit(0.12, { freq: 3200, vol: 0.18, q: 2 }); tone(220, 0.3, { slide: -160, vol: 0.1 }); },
  escape() { sfx.splash(true); tone(392, 0.35, { slide: -180, vol: 0.08, delay: 0.05 }); },
  coin() { tone(1568, 0.09, { type: 'square', vol: 0.05 }); tone(2093, 0.16, { type: 'square', vol: 0.05, delay: 0.06 }); },
  buy() { sfx.coin(); tone(1046, 0.12, { type: 'triangle', vol: 0.1, delay: 0.12 }); },
  deny() { tone(196, 0.16, { type: 'square', vol: 0.06 }); },
  catchFanfare(rarity) {
    const base = [523, 659, 784, 1046, 1318];
    const n = 3 + Math.min(2, rarity);
    for (let i = 0; i < n; i++) tone(base[i], 0.28, { type: 'triangle', vol: 0.15, delay: i * 0.09 });
    if (rarity >= 3) tone(2093, 0.5, { type: 'triangle', vol: 0.12, delay: n * 0.09 });
    sfx.splash(true);
  },
  bird() {
    const f = 2200 + Math.random() * 900;
    tone(f, 0.09, { vol: 0.028, slide: 500 });
    tone(f * 1.15, 0.08, { vol: 0.024, slide: -400, delay: 0.13 });
  },
  cricket() {
    for (let i = 0; i < 3; i++) tone(4200, 0.035, { vol: 0.016, delay: i * 0.07 });
  },
  thunder() { noiseHit(1.4, { freq: 110, vol: 0.16, q: 0.4 }); },
  dayEnd() {
    [392, 523, 659, 784].forEach((f, i) => tone(f, 0.5, { type: 'triangle', vol: 0.12, delay: i * 0.16 }));
  },
};
