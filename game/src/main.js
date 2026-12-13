// Duskwater entry point: canvas scaling, keyboard/mouse/touch input,
// the frame loop, and wiring world events to the synth. ?seed=N fixes
// the lake; ?shot=play|log|title|end stages a screenshot scene and
// sets window.__shotReady once it has painted twice.

import { createWorld, update, pressDown, pressUp, startDay, buyRow, shopRows, selectBait, mulberry, W, H } from './world.js';
import { draw } from './render.js';
import { stageShot } from './shots.js';
import { ensureAudio, setMuted, isMuted, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(location.search);
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);
const shot = params.get('shot');
const world = createWorld(mulberry(seed));

const input = { holding: false, aimDelta: 0, aimTo: null };
const keys = new Set();
let scale = 1;
let offsetX = 0;
let offsetY = 0;

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(innerWidth * dpr);
  canvas.height = Math.floor(innerHeight * dpr);
  scale = Math.min(canvas.width / W, canvas.height / H);
  offsetX = (canvas.width - W * scale) / 2;
  offsetY = (canvas.height - H * scale) / 2;
}
addEventListener('resize', resize);
resize();

function toGame(clientX, clientY) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  return {
    x: (clientX * dpr - offsetX) / scale,
    y: (clientY * dpr - offsetY) / scale,
  };
}

function announce() {
  if (world.card?.kind === 'catch') {
    status.textContent = `Caught a ${world.card.species.name}, ${world.card.kg.toFixed(2)} kilograms, ${world.card.coins} coins.`;
  } else if (world.phase === 'bite') {
    status.textContent = 'A fish is biting — strike now!';
  } else if (world.messageT > 0) {
    status.textContent = world.message;
  }
}

function playEvents() {
  for (const ev of world.events.splice(0)) {
    if (ev === 'hookPerfect') sfx.hook(true);
    else if (ev === 'hook') sfx.hook(false);
    else if (ev.startsWith('catch')) sfx.catchFanfare(Number(ev.slice(5)) || 0);
    else if (sfx[ev]) sfx[ev]();
  }
}

let ambientT = 2;
function ambient(dt) {
  ambientT -= dt;
  if (ambientT > 0) return;
  ambientT = 2.5 + Math.random() * 4;
  const phase = world.dayT < 0.55 ? 'day' : world.dayT > 0.8 ? 'night' : 'dusk';
  if (phase === 'day') sfx.bird();
  else if (phase === 'night') sfx.cricket();
}

function frame(now) {
  const dt = Math.min(0.05, (now - frame.last) / 1000 || 0.016);
  frame.last = now;
  input.aimDelta = (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0)
    - (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0);
  update(world, dt, input);
  playEvents();
  ambient(dt);
  announce();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0d1622';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
  draw(ctx, world);
  requestAnimationFrame(frame);
}

function down(x, y) {
  ensureAudio();
  if (world.overlay === 'shop' && world._shopRects) {
    const hit = world._shopRects.find((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
    if (hit) { buyRow(world, hit.row); playEvents(); return; }
  }
  if (world.phase === 'end') { startDay(world); return; }
  input.holding = true;
  pressDown(world);
  playEvents();
}

function up() {
  input.holding = false;
  pressUp(world);
  playEvents();
}

canvas.addEventListener('pointerdown', (e) => {
  const p = toGame(e.clientX, e.clientY);
  if (world.phase === 'aim' || world.phase === 'charging') {
    input.aimTo = (p.x - 430) / 760;
  }
  down(p.x, p.y);
});
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch' && !input.holding) return;
  const p = toGame(e.clientX, e.clientY);
  if (world.phase === 'aim') input.aimTo = (p.x - 430) / 760;
});
addEventListener('pointerup', up);
addEventListener('pointercancel', up);

addEventListener('keydown', (e) => {
  if (e.repeat) return;
  ensureAudio();
  keys.add(e.code);
  if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
  if (e.code === 'Space' || e.code === 'Enter') {
    if (world.phase === 'end') { startDay(world); return; }
    input.holding = true;
    pressDown(world);
  } else if (e.code === 'KeyB') {
    world.overlay = world.overlay === 'shop' ? null : 'shop';
  } else if (e.code === 'KeyL') {
    world.overlay = world.overlay === 'log' ? null : 'log';
  } else if (e.code === 'KeyH') {
    world.overlay = world.overlay === 'help' ? null : 'help';
  } else if (e.code === 'Escape') {
    world.overlay = null;
  } else if (e.code === 'KeyP') {
    world.paused = !world.paused;
  } else if (e.code === 'KeyM') {
    setMuted(!isMuted());
    world.message = isMuted() ? 'Sound off' : 'Sound on';
    world.messageT = 1.4;
  } else if (e.code === 'KeyR') {
    if (world.phase !== 'title') startDay(world);
  } else if (e.code.startsWith('Digit')) {
    const n = Number(e.code.slice(5));
    if (world.overlay === 'shop') {
      buyRow(world, shopRows(world)[n - 1]);
    } else if (n >= 1 && n <= 3) {
      selectBait(world, n - 1);
    }
  }
  playEvents();
});
addEventListener('keyup', (e) => {
  keys.delete(e.code);
  if (e.code === 'Space' || e.code === 'Enter') up();
});

if (shot) {
  stageShot(world, shot);
  ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
  draw(ctx, world);
  draw(ctx, world);
  window.__shotReady = true;
} else {
  frame.last = performance.now();
  requestAnimationFrame(frame);
}
