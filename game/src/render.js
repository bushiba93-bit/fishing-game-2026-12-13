// Painting Duskwater: a gradient sky that walks from dawn to night,
// layered hills and pines, a pier with a lantern, reflective water,
// and every interface panel drawn in the same hand. Pure canvas —
// no images, no fonts beyond the system stack.

import { W, H, WATER_Y, PIER_X, dayPhase, PHASE_NAMES, bobberTargetX, clamp, grade, shopRows } from './world.js';
import { SPECIES, BAITS, RODS, LINES, RARITY, ZONE_NAMES, zoneOf } from './fish.js';

const SKY_KEYS = [
  { t: 0.0, top: '#2c3e63', mid: '#7a6a8f', low: '#f2a56b', sun: '#ffd9a0', water: '#2e4a66', deep: '#16283d', hill: '#33455e', hill2: '#24344a' },
  { t: 0.18, top: '#4a90c4', mid: '#8fc3e0', low: '#dcefe8', sun: '#fff3c4', water: '#2f6f8f', deep: '#173e55', hill: '#4a7a68', hill2: '#35604f' },
  { t: 0.5, top: '#3d84bd', mid: '#84bce0', low: '#e8f2e4', sun: '#fff8d8', water: '#2b6a8c', deep: '#143a52', hill: '#47755f', hill2: '#315c47' },
  { t: 0.72, top: '#3a4470', mid: '#a86a7e', low: '#f78d5c', sun: '#ffb37a', water: '#37486e', deep: '#1a2440', hill: '#3c4460', hill2: '#2a324c' },
  { t: 0.86, top: '#101a33', mid: '#22304f', low: '#46587a', sun: '#e8ecf4', water: '#1c2c47', deep: '#0c1626', hill: '#1e2a40', hill2: '#141f31' },
  { t: 1.0, top: '#0b1428', mid: '#1b2947', low: '#37496b', sun: '#e8ecf4', water: '#182842', deep: '#0a1322', hill: '#1a2639', hill2: '#111b2b' },
];

function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
function mix(a, b, f) {
  const ca = hexRgb(a), cb = hexRgb(b);
  return `rgb(${ca.map((v, i) => Math.round(v + (cb[i] - v) * f)).join(',')})`;
}
export function palette(dayT) {
  let i = 0;
  while (i < SKY_KEYS.length - 2 && dayT > SKY_KEYS[i + 1].t) i++;
  const a = SKY_KEYS[i], b = SKY_KEYS[i + 1];
  const f = clamp((dayT - a.t) / (b.t - a.t), 0, 1);
  const out = {};
  for (const k of Object.keys(a)) if (k !== 't') out[k] = mix(a[k], b[k], f);
  return out;
}

const FONT = '"Avenir Next", "Segoe UI", system-ui, sans-serif';

function text(ctx, str, x, y, size, color, align = 'left', weight = 600) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function panel(ctx, x, y, w, h, alpha = 0.82) {
  ctx.fillStyle = `rgba(13,22,34,${alpha})`;
  ctx.strokeStyle = 'rgba(255,233,168,0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.stroke();
}

export function draw(ctx, world) {
  const pal = palette(world.dayT);
  drawSky(ctx, world, pal);
  drawHills(ctx, world, pal);
  drawWater(ctx, world, pal);
  drawShadows(ctx, world);
  drawPier(ctx, world, pal);
  drawFisher(ctx, world, pal);
  drawLineAndBobber(ctx, world);
  drawRipples(ctx, world);
  drawParticles(ctx, world);
  if (world.weather === 'rain') drawRain(ctx, world);
  if (world.phase === 'title') { drawTitle(ctx, world); return; }
  drawHud(ctx, world, pal);
  if (world.phase === 'charging') drawCharge(ctx, world);
  if (world.phase === 'aim' || world.phase === 'charging') drawAim(ctx, world);
  if (world.phase === 'bite') drawBite(ctx, world);
  if (world.phase === 'reeling') drawReel(ctx, world);
  if (world.phase === 'card') drawCard(ctx, world);
  if (world.messageT > 0 && world.phase !== 'card' && !world.overlay && world.phase !== 'end') {
    panel(ctx, W / 2 - 330, 86, 660, 44, 0.72);
    text(ctx, world.message, W / 2, 108, 20, '#ffe9a8', 'center');
  }
  if (world.overlay === 'shop') drawShop(ctx, world);
  if (world.overlay === 'log') drawLog(ctx, world);
  if (world.overlay === 'help') drawHelp(ctx, world);
  if (world.paused) {
    ctx.fillStyle = 'rgba(8,14,24,0.55)';
    ctx.fillRect(0, 0, W, H);
    text(ctx, 'Paused — P to keep fishing', W / 2, H / 2, 34, '#ffe9a8', 'center', 700);
  }
  if (world.phase === 'end') drawEnd(ctx, world);
}

function drawSky(ctx, world, pal) {
  const g = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  g.addColorStop(0, pal.top);
  g.addColorStop(0.55, pal.mid);
  g.addColorStop(1, pal.low);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, WATER_Y + 2);
  // Stars fade in at night.
  const night = clamp((world.dayT - 0.8) / 0.12, 0, 1);
  if (night > 0) {
    for (let i = 0; i < 90; i++) {
      const sx = (i * 173.3) % W;
      const sy = (i * 97.7) % 300;
      const tw = 0.5 + 0.5 * Math.sin(world.time * 2 + i);
      ctx.fillStyle = `rgba(255,255,255,${night * (0.35 + tw * 0.55)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, i % 7 === 0 ? 2 : 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Sun arcs across, moon takes the late shift.
  const sunT = clamp(world.dayT / 0.82, 0, 1);
  const sunX = 140 + sunT * 980;
  const sunY = WATER_Y - 40 - Math.sin(sunT * Math.PI) * 300;
  if (world.dayT < 0.86) {
    const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 130);
    glow.addColorStop(0, 'rgba(255,220,150,0.85)');
    glow.addColorStop(1, 'rgba(255,220,150,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 140, sunY - 140, 280, 280);
    ctx.fillStyle = pal.sun;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 30, 0, Math.PI * 2);
    ctx.fill();
    world._sunX = sunX;
  }
  if (night > 0) {
    const mx = 1010, my = 108;
    ctx.fillStyle = `rgba(232,236,244,${night})`;
    ctx.beginPath();
    ctx.arc(mx, my, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.top;
    ctx.beginPath();
    ctx.arc(mx + 11, my - 6, 20, 0, Math.PI * 2);
    ctx.fill();
  }
  // Clouds drift; rain clouds darken.
  ctx.fillStyle = world.weather === 'rain' ? 'rgba(52,62,80,0.85)' : 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 330 + world.time * (world.weather === 'wind' ? 26 : 7)) % (W + 320)) - 160;
    const cy = 56 + (i % 3) * 44;
    cloud(ctx, cx, cy, 0.8 + (i % 3) * 0.3);
  }
  // Birds by day.
  if (dayPhase(world.dayT) <= 1) {
    ctx.strokeStyle = 'rgba(30,42,58,0.75)';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 4; i++) {
      const bx = ((i * 290 + world.time * 22) % (W + 120)) - 60;
      const by = 92 + i * 26 + Math.sin(world.time * 1.7 + i) * 7;
      const flap = Math.sin(world.time * 7 + i * 2) * 6;
      ctx.beginPath();
      ctx.moveTo(bx - 13, by + flap);
      ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
      ctx.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap);
      ctx.stroke();
    }
  }
}

function cloud(ctx, x, y, s) {
  ctx.beginPath();
  ctx.ellipse(x, y, 74 * s, 20 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 42 * s, y + 6 * s, 46 * s, 15 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 46 * s, y + 5 * s, 52 * s, 16 * s, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawHills(ctx, world, pal) {
  ctx.fillStyle = pal.hill;
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= W; x += 32) {
    ctx.lineTo(x, WATER_Y - 118 - Math.sin(x * 0.004 + 1.2) * 52 - Math.sin(x * 0.011) * 18);
  }
  ctx.lineTo(W, WATER_Y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = pal.hill2;
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= W; x += 32) {
    ctx.lineTo(x, WATER_Y - 52 - Math.sin(x * 0.006 + 4) * 34 - Math.sin(x * 0.017 + 2) * 10);
  }
  ctx.lineTo(W, WATER_Y);
  ctx.closePath();
  ctx.fill();
  // Pine silhouettes along the near shore.
  ctx.fillStyle = pal.hill2;
  for (let i = 0; i < 26; i++) {
    const x = 18 + i * 50 + Math.sin(i * 7.3) * 12;
    if (x > 240 && x < 430) continue; // keep the pier clearing open
    const base = WATER_Y - 34 - Math.sin(x * 0.006 + 4) * 30;
    pine(ctx, x, base, 0.75 + ((i * 37) % 10) / 14);
  }
}

function pine(ctx, x, base, s) {
  ctx.fillRect(x - 2.5 * s, base - 14 * s, 5 * s, 14 * s);
  for (let i = 0; i < 3; i++) {
    const w = (30 - i * 7) * s;
    const y = base - 12 * s - i * 20 * s;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y);
    ctx.lineTo(x + w / 2, y);
    ctx.lineTo(x, y - 30 * s);
    ctx.closePath();
    ctx.fill();
  }
}

function drawWater(ctx, world, pal) {
  const g = ctx.createLinearGradient(0, WATER_Y, 0, H);
  g.addColorStop(0, pal.water);
  g.addColorStop(1, pal.deep);
  ctx.fillStyle = g;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
  // Sun / moon glitter path.
  const gx = world.dayT < 0.86 ? (world._sunX ?? 640) : 1010;
  for (let i = 0; i < 46; i++) {
    const y = WATER_Y + 8 + i * 5.6;
    const spread = 26 + i * 3.4;
    const x = gx + Math.sin(i * 12.9 + world.time * 1.6) * spread;
    const w = 14 + ((i * 29) % 40);
    ctx.fillStyle = `rgba(255,226,160,${0.16 - i * 0.0026})`;
    ctx.fillRect(x - w / 2, y, w, 2.4);
  }
  // Gentle wave lines.
  ctx.strokeStyle = 'rgba(255,255,255,0.13)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 7; row++) {
    const y = WATER_Y + 22 + row * 34;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 26) {
      const yy = y + Math.sin(x * 0.02 + world.time * 1.4 + row * 1.7) * 2.6;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // Reeds at the shallows.
  ctx.strokeStyle = 'rgba(70,110,80,0.9)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 16; i++) {
    const x = 392 + i * 13 + Math.sin(i * 5.1) * 5;
    const sway = Math.sin(world.time * 1.3 + i) * 4;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y + 26);
    ctx.quadraticCurveTo(x + sway * 0.4, WATER_Y - 16, x + sway, WATER_Y - 40 - (i % 4) * 9);
    ctx.stroke();
  }
  // Zone markers on the surface.
  if (world.phase === 'aim' || world.phase === 'charging') {
    for (const [zx, label] of [[0.17, ZONE_NAMES[0]], [0.53, ZONE_NAMES[1]], [0.88, ZONE_NAMES[2]]]) {
      text(ctx, label, bobberTargetX(zx), WATER_Y + 196, 15, 'rgba(255,255,255,0.5)', 'center', 600);
    }
  }
}

function drawShadows(ctx, world) {
  for (const s of world.shadows) {
    ctx.save();
    ctx.translate(s.x, s.y + Math.sin(s.wob) * 3);
    ctx.scale(Math.sign(s.vx) * s.size, s.size);
    ctx.fillStyle = 'rgba(10,24,38,0.4)';
    fishShape(ctx, 34, 11);
    ctx.restore();
  }
}

// A side-profile fish centred on the origin, nose to +x.
export function fishShape(ctx, len, hgt) {
  ctx.beginPath();
  ctx.moveTo(len / 2, 0);
  ctx.quadraticCurveTo(len * 0.18, -hgt, -len * 0.28, -hgt * 0.55);
  ctx.lineTo(-len / 2, -hgt * 0.95);
  ctx.lineTo(-len * 0.4, 0);
  ctx.lineTo(-len / 2, hgt * 0.95);
  ctx.lineTo(-len * 0.28, hgt * 0.55);
  ctx.quadraticCurveTo(len * 0.18, hgt, len / 2, 0);
  ctx.closePath();
  ctx.fill();
}

export function drawFish(ctx, species, x, y, scale, flip = 1, wobble = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip * scale, scale);
  ctx.rotate(Math.sin(wobble) * 0.06);
  const len = 150, hgt = 44;
  if (species.pattern === 'glow') {
    const glow = ctx.createRadialGradient(0, 0, 6, 0, 0, 105);
    glow.addColorStop(0, 'rgba(255,240,180,0.5)');
    glow.addColorStop(1, 'rgba(255,240,180,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-115, -115, 230, 230);
  }
  ctx.fillStyle = species.body;
  fishShape(ctx, len, hgt);
  // Belly.
  ctx.save();
  fishShapeClip(ctx, len, hgt);
  ctx.fillStyle = species.belly;
  ctx.beginPath();
  ctx.ellipse(6, hgt * 0.62, len * 0.42, hgt * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
  drawPattern(ctx, species, len, hgt);
  ctx.restore();
  // Dorsal + pectoral fins.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-6, -hgt * 0.82);
  ctx.quadraticCurveTo(14, -hgt * 1.45, 34, -hgt * 0.7);
  ctx.quadraticCurveTo(12, -hgt * 0.6, -6, -hgt * 0.82);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(22, hgt * 0.25);
  ctx.quadraticCurveTo(4, hgt * 0.95, -14, hgt * 0.8);
  ctx.quadraticCurveTo(2, hgt * 0.4, 22, hgt * 0.25);
  ctx.fill();
  // Gill + eye.
  ctx.strokeStyle = 'rgba(20,30,40,0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(len * 0.3, 0, hgt * 0.62, -1.1, 1.1);
  ctx.stroke();
  ctx.fillStyle = '#14202c';
  ctx.beginPath();
  ctx.arc(len * 0.36, -hgt * 0.28, 5.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(len * 0.36 + 1.8, -hgt * 0.28 - 1.8, 1.8, 0, Math.PI * 2);
  ctx.fill();
  if (species.pattern === 'whiskers') {
    ctx.strokeStyle = species.fin;
    ctx.lineWidth = 2.6;
    for (const dy of [-4, 6]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.48, dy);
      ctx.quadraticCurveTo(len * 0.68, dy + 12, len * 0.6, dy + 30);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function fishShapeClip(ctx, len, hgt) {
  ctx.beginPath();
  ctx.moveTo(len / 2, 0);
  ctx.quadraticCurveTo(len * 0.18, -hgt, -len * 0.28, -hgt * 0.55);
  ctx.lineTo(-len / 2, -hgt * 0.95);
  ctx.lineTo(-len * 0.4, 0);
  ctx.lineTo(-len / 2, hgt * 0.95);
  ctx.lineTo(-len * 0.28, hgt * 0.55);
  ctx.quadraticCurveTo(len * 0.18, hgt, len / 2, 0);
  ctx.closePath();
  ctx.clip();
}

function drawPattern(ctx, species, len, hgt) {
  ctx.fillStyle = species.fin;
  if (species.pattern === 'stripes' || species.pattern === 'stripe') {
    const n = species.pattern === 'stripes' ? 5 : 1;
    for (let i = 0; i < n; i++) {
      const x = len * 0.22 - i * len * 0.13;
      ctx.save();
      ctx.translate(x, 0);
      ctx.rotate(0.22);
      ctx.fillRect(-6, -hgt, 11, hgt * 2);
      ctx.restore();
    }
  } else if (species.pattern === 'spots' || species.pattern === 'spot') {
    for (let i = 0; i < 14; i++) {
      const x = -len * 0.34 + ((i * 53) % 100) / 100 * len * 0.72;
      const y = -hgt * 0.6 + ((i * 31) % 100) / 100 * hgt * 1.1;
      ctx.beginPath();
      ctx.arc(x, y, species.pattern === 'spot' ? 7 : 4.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'rainbow') {
    const grad = ctx.createLinearGradient(0, -hgt, 0, hgt);
    grad.addColorStop(0, 'rgba(90,160,120,0.0)');
    grad.addColorStop(0.45, 'rgba(240,120,140,0.75)');
    grad.addColorStop(0.62, 'rgba(250,200,110,0.7)');
    grad.addColorStop(1, 'rgba(90,140,200,0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(-len / 2, -hgt, len, hgt * 2);
    ctx.fillStyle = 'rgba(40,60,70,0.5)';
    for (let i = 0; i < 18; i++) {
      ctx.beginPath();
      ctx.arc(-len * 0.36 + ((i * 47) % 100) / 100 * len * 0.76, -hgt * 0.55 + ((i * 29) % 100) / 100 * hgt * 1.05, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'koi') {
    ctx.fillStyle = '#e07840';
    for (const [x, y, r] of [[18, -14, 24], [-34, 8, 18], [44, 16, 13]]) {
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * 0.62, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'plates') {
    ctx.strokeStyle = 'rgba(40,44,52,0.55)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      const x = len * 0.3 - i * len * 0.13;
      ctx.beginPath();
      ctx.moveTo(x, -hgt * 0.8);
      ctx.lineTo(x - 8, hgt * 0.8);
      ctx.stroke();
    }
  }
}

function drawPier(ctx, world, pal) {
  const deckY = WATER_Y - 26;
  ctx.fillStyle = '#5a4230';
  ctx.fillRect(0, deckY, PIER_X + 92, 16);
  ctx.fillStyle = '#6e5138';
  for (let x = 4; x < PIER_X + 88; x += 34) ctx.fillRect(x, deckY + 2, 28, 12);
  ctx.fillStyle = '#46331f';
  for (const x of [36, 150, 264, 368]) ctx.fillRect(x, deckY + 14, 14, 96);
  // Bucket + spare rod + tackle box.
  ctx.fillStyle = '#7a8894';
  ctx.beginPath();
  ctx.moveTo(196, deckY);
  ctx.lineTo(202, deckY - 30);
  ctx.lineTo(232, deckY - 30);
  ctx.lineTo(238, deckY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#9fb4c0';
  ctx.fillRect(200, deckY - 34, 34, 6);
  ctx.fillStyle = '#a8433a';
  ctx.fillRect(96, deckY - 24, 52, 24);
  ctx.fillStyle = '#c4554c';
  ctx.fillRect(96, deckY - 30, 52, 8);
  // Lantern post — glows harder as the light goes.
  const lx = PIER_X + 78;
  ctx.fillStyle = '#3d2c1c';
  ctx.fillRect(lx, deckY - 118, 7, 118);
  ctx.fillRect(lx - 16, deckY - 124, 40, 7);
  const glowAmt = 0.25 + clamp((world.dayT - 0.55) / 0.35, 0, 1) * 0.75;
  const glow = ctx.createRadialGradient(lx + 4, deckY - 104, 2, lx + 4, deckY - 104, 92);
  glow.addColorStop(0, `rgba(255,196,96,${0.55 * glowAmt})`);
  glow.addColorStop(1, 'rgba(255,196,96,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(lx - 92, deckY - 196, 192, 192);
  ctx.fillStyle = '#2c2118';
  ctx.fillRect(lx - 7, deckY - 118, 22, 28);
  ctx.fillStyle = `rgba(255,205,110,${0.55 + glowAmt * 0.45})`;
  const flicker = 0.9 + Math.sin(world.time * 11) * 0.06 + Math.sin(world.time * 23) * 0.04;
  ctx.fillRect(lx - 3, deckY - 113, 14, 18 * flicker);
}

export function rodTip(world) {
  const bend = world.phase === 'reeling' && world.hooked
    ? world.hooked.tension / 130
    : world.phase === 'charging' ? -world.charge * 0.5 : 0.08;
  return {
    x: PIER_X + 52 + bend * 26,
    y: WATER_Y - 158 + bend * 44,
    bend,
  };
}

function drawFisher(ctx, world, pal) {
  const deckY = WATER_Y - 26;
  const x = PIER_X - 6;
  const bob = Math.sin(world.time * 1.8) * 1.6;
  const hipY = deckY - 62 + bob;
  ctx.strokeStyle = '#22303f';
  ctx.lineCap = 'round';
  // Legs (sitting on a crate).
  ctx.fillStyle = '#7a5c3a';
  ctx.fillRect(x - 26, deckY - 34, 46, 34);
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(x, hipY);
  ctx.lineTo(x + 30, deckY - 30);
  ctx.lineTo(x + 34, deckY - 4);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 4, hipY);
  ctx.lineTo(x + 18, deckY - 26);
  ctx.lineTo(x + 16, deckY - 3);
  ctx.stroke();
  // Torso — mustard raincoat.
  ctx.strokeStyle = '#d9a03c';
  ctx.lineWidth = 24;
  ctx.beginPath();
  ctx.moveTo(x, hipY);
  ctx.lineTo(x + 6, hipY - 52);
  ctx.stroke();
  // Head + hat.
  ctx.fillStyle = '#e8b98d';
  ctx.beginPath();
  ctx.arc(x + 9, hipY - 72, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a4b2e';
  ctx.beginPath();
  ctx.ellipse(x + 9, hipY - 82, 23, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - 3, hipY - 98, 24, 15);
  // Arms to the rod grip.
  const gripX = x + 40, gripY = hipY - 40;
  ctx.strokeStyle = '#c78f30';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(x + 6, hipY - 48);
  ctx.lineTo(gripX, gripY);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 2, hipY - 42);
  ctx.lineTo(gripX - 12, gripY + 12);
  ctx.stroke();
  // Rod, bent by the fight.
  const tip = rodTip(world);
  ctx.strokeStyle = '#4a3620';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(gripX - 16, gripY + 16);
  ctx.quadraticCurveTo(gripX + 44, gripY - 66, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(240,240,230,0.8)';
  ctx.lineWidth = 1.4;
  for (let i = 1; i <= 3; i++) {
    const t = i / 4;
    const gx = (1 - t) * (1 - t) * (gripX - 16) + 2 * (1 - t) * t * (gripX + 44) + t * t * tip.x;
    const gy = (1 - t) * (1 - t) * (gripY + 16) + 2 * (1 - t) * t * (gripY - 66) + t * t * tip.y;
    ctx.beginPath();
    ctx.arc(gx, gy + 3, 3, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawLineAndBobber(ctx, world) {
  const tip = rodTip(world);
  ctx.strokeStyle = 'rgba(245,248,240,0.75)';
  ctx.lineWidth = 1.6;
  if (world.phase === 'reeling' && world.hooked) {
    const h = world.hooked;
    const fx = PIER_X + 210 + (100 - h.progress) * 5.4;
    const fy = WATER_Y + 16 + Math.sin(world.time * 6) * 8;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + fx) / 2, Math.min(tip.y, fy) + 30 - h.tension * 0.3, fx, fy);
    ctx.stroke();
    // The fish thrashes at the surface.
    const leap = h.surge > 0 ? Math.abs(Math.sin(world.time * 9)) * 26 : Math.abs(Math.sin(world.time * 5)) * 9;
    drawFish(ctx, h.species, fx, fy - leap, 0.62 + Math.min(0.5, h.kg / 14), -1, world.time * 8);
    return;
  }
  const b = world.bobber;
  if (!b) {
    // Idle line dangles from the tip.
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(tip.x + 14, tip.y + 52, tip.x + 6, tip.y + 88 + Math.sin(world.time * 2) * 4);
    ctx.stroke();
    bobberDot(ctx, tip.x + 6, tip.y + 92 + Math.sin(world.time * 2) * 4, 0);
    return;
  }
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  const sag = b.landed ? 46 : 10;
  ctx.quadraticCurveTo((tip.x + b.x) / 2, Math.max(tip.y, b.y) + sag, b.x, b.y - 6);
  ctx.stroke();
  bobberDot(ctx, b.x, b.y + (b.sink || 0) * 9, b.sink || 0);
}

function bobberDot(ctx, x, y, sink) {
  ctx.fillStyle = '#e8e4da';
  ctx.beginPath();
  ctx.arc(x, y, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d94f3d';
  ctx.beginPath();
  ctx.arc(x, y, 7, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2c2118';
  ctx.fillRect(x - 1.2, y - 15, 2.4, 9);
  if (sink > 0.2) {
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, y + 4, 16 + sink * 14, 5 + sink * 3, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawRipples(ctx, world) {
  for (const r of world.ripples) {
    ctx.strokeStyle = `rgba(230,245,255,${Math.max(0, r.a)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.fillStyle = p.color;
    ctx.globalAlpha = clamp(p.life * 1.8, 0, 1);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawRain(ctx, world) {
  ctx.strokeStyle = 'rgba(190,215,240,0.45)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < 110; i++) {
    const x = ((i * 137.5 + world.time * 260) % (W + 80)) - 40;
    const y = ((i * 89.3 + world.time * 620) % H);
    ctx.moveTo(x, y);
    ctx.lineTo(x - 5, y + 17);
  }
  ctx.stroke();
}

// --- interface ------------------------------------------------------

function drawHud(ctx, world, pal) {
  panel(ctx, 18, 16, 430, 58);
  text(ctx, `🪙 ${world.coins}`, 38, 45, 26, '#ffd97a', 'left', 800);
  text(ctx, `🐟 ${world.caught} caught`, 168, 45, 20, '#e8f2f8');
  if (world.combo >= 2) text(ctx, `🔥 ×${world.combo}`, 320, 45, 20, '#ffb37a', 'left', 800);
  // Day clock.
  panel(ctx, W - 330, 16, 312, 58);
  const phase = PHASE_NAMES[dayPhase(world.dayT)];
  const weatherIcon = world.weather === 'rain' ? '🌧' : world.weather === 'wind' ? '💨' : '☀';
  text(ctx, `${phase} ${weatherIcon}`, W - 308, 45, 21, '#ffe9a8', 'left', 700);
  const barX = W - 196, barW = 158;
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath(); ctx.roundRect(barX, 38, barW, 14, 7); ctx.fill();
  const grad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
  grad.addColorStop(0, '#f2a56b'); grad.addColorStop(0.4, '#ffe9a8');
  grad.addColorStop(0.72, '#f78d5c'); grad.addColorStop(1, '#5a6f9e');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.roundRect(barX, 38, barW * world.dayT, 14, 7); ctx.fill();
  // Tackle strip.
  panel(ctx, 18, H - 62, 640, 46, 0.7);
  const bait = BAITS[world.bait];
  const stock = world.baitStock[world.bait] === Infinity ? '∞' : world.baitStock[world.bait];
  text(ctx, `Bait: ${bait.name} (${stock})  ·  ${RODS[world.rod].name}  ·  ${LINES[world.line].name}`, 36, H - 39, 17, '#d8e6f0');
  text(ctx, 'B shop · L log · H help · M mute', W - 24, H - 39, 16, 'rgba(216,230,240,0.75)', 'right');
}

function drawAim(ctx, world) {
  const x = bobberTargetX(world.aimX);
  const pulse = 1 + Math.sin(world.time * 4) * 0.12;
  ctx.strokeStyle = 'rgba(255,233,168,0.9)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(x, WATER_Y + 10, 30 * pulse, 9 * pulse, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(x, WATER_Y + 10, 13, 4, 0, 0, Math.PI * 2);
  ctx.stroke();
  text(ctx, ZONE_NAMES[zoneOf(world.aimX)], x, WATER_Y - 26, 17, '#ffe9a8', 'center', 700);
  if (world.phase === 'aim') {
    text(ctx, 'Move mouse / ←→ to aim — hold SPACE or mouse to charge the cast', W / 2, 108, 19, 'rgba(255,255,255,0.92)', 'center', 600);
  }
}

function drawCharge(ctx, world) {
  const x = W / 2 - 190, y = 150, w = 380, h = 26;
  panel(ctx, x - 14, y - 40, w + 28, 92, 0.78);
  text(ctx, 'CAST POWER', W / 2, y - 18, 16, '#ffe9a8', 'center', 800);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 9); ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7fd08c'); grad.addColorStop(0.6, '#ffd97a'); grad.addColorStop(1, '#e86a4b');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.roundRect(x, y, w * world.charge, h, 9); ctx.fill();
  // Sweet-spot marker for the aimed zone.
  const sweet = clamp((world.aimX - 0.35) / 0.75, 0, 1);
  ctx.fillStyle = '#fff';
  ctx.fillRect(x + w * sweet - 2, y - 5, 4, h + 10);
  text(ctx, 'release in the white to land on your mark', W / 2, y + h + 20, 14, 'rgba(255,255,255,0.8)', 'center', 500);
}

function drawBite(ctx, world) {
  const b = world.bobber;
  const bounce = Math.abs(Math.sin(world.time * 14)) * 10;
  text(ctx, '!', b.x, WATER_Y - 58 - bounce, 54, '#ffd93d', 'center', 900);
  const w = 150;
  ctx.fillStyle = 'rgba(13,22,34,0.75)';
  ctx.beginPath(); ctx.roundRect(b.x - w / 2, WATER_Y - 34, w, 12, 6); ctx.fill();
  ctx.fillStyle = world.biteWindow > 0.62 ? '#7fd08c' : world.biteWindow > 0.18 ? '#ffd97a' : '#e86a4b';
  ctx.beginPath(); ctx.roundRect(b.x - w / 2, WATER_Y - 34, w * clamp(world.biteWindow, 0, 1), 12, 6); ctx.fill();
  text(ctx, 'STRIKE!', b.x, WATER_Y + 44, 22, '#fff', 'center', 900);
}

function drawReel(ctx, world) {
  const h = world.hooked;
  const line = LINES[world.line];
  const x = W / 2 - 260, y = 96, w = 520;
  panel(ctx, x - 18, y - 46, w + 36, 148, 0.85);
  const rar = RARITY[h.species.rarity];
  text(ctx, `${h.species.name}  ${'★'.repeat(rar.stars)}`, W / 2, y - 24, 24, rar.color, 'center', 800);
  // Progress.
  text(ctx, 'REEL', x, y + 12, 14, '#b8c7d9', 'left', 800);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.roundRect(x + 58, y + 2, w - 58, 20, 8); ctx.fill();
  ctx.fillStyle = '#7fd08c';
  ctx.beginPath(); ctx.roundRect(x + 58, y + 2, (w - 58) * h.progress / 100, 20, 8); ctx.fill();
  // Tension with the snap point marked.
  text(ctx, 'LINE', x, y + 48, 14, '#b8c7d9', 'left', 800);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.roundRect(x + 58, y + 38, w - 58, 20, 8); ctx.fill();
  const frac = clamp(h.tension / (line.snap * 1.12), 0, 1);
  ctx.fillStyle = frac > 0.82 ? '#e84b3d' : frac > 0.6 ? '#f2a03c' : '#5fb6e8';
  ctx.beginPath(); ctx.roundRect(x + 58, y + 38, (w - 58) * frac, 20, 8); ctx.fill();
  const snapX = x + 58 + (w - 58) / 1.12;
  ctx.fillStyle = '#fff';
  ctx.fillRect(snapX - 1.5, y + 33, 3, 30);
  text(ctx, 'snap', snapX, y + 72, 12, 'rgba(255,255,255,0.75)', 'center', 600);
  if (h.surge > 0) {
    const shake = Math.sin(world.time * 40) * 2;
    text(ctx, '⚠ IT SURGES — LET GO!', W / 2 + shake, y + 88, 21, '#ff9a7a', 'center', 900);
  } else {
    text(ctx, 'Hold SPACE / mouse to reel · release to ease the line', W / 2, y + 88, 16, 'rgba(255,255,255,0.85)', 'center', 600);
  }
}

function drawCard(ctx, world) {
  const c = world.card;
  const pop = clamp(world.cardT * 5, 0, 1);
  const scale = 0.85 + 0.15 * pop;
  ctx.save();
  ctx.translate(W / 2, 300);
  ctx.scale(scale, scale);
  panel(ctx, -300, -150, 600, 300, 0.92);
  if (c.kind === 'catch') {
    const rar = RARITY[c.species.rarity];
    if (c.isNew) text(ctx, '✦ NEW SPECIES ✦', 0, -122, 19, '#ffd93d', 'center', 900);
    else if (c.perfect) text(ctx, 'PERFECT STRIKE', 0, -122, 19, '#7fd08c', 'center', 900);
    drawFish(ctx, c.species, 0, -38, 1.25, 1, world.time * 3);
    text(ctx, c.species.name, 0, 34, 34, '#fff', 'center', 800);
    text(ctx, `${rar.name} ${'★'.repeat(rar.stars)} · ${c.kg.toFixed(2)} kg`, 0, 68, 20, rar.color, 'center', 700);
    text(ctx, `+${c.coins} coins${c.comboBonus ? ` (combo +${c.comboBonus})` : ''}`, 0, 100, 22, '#ffd97a', 'center', 800);
    text(ctx, c.species.blurb, 0, 130, 16, 'rgba(216,230,240,0.85)', 'center', 500);
  } else {
    drawFish(ctx, c.species, 0, -52, 1.1, -1, world.time * 2);
    text(ctx, c.kind === 'snapped' ? 'The line snapped!' : 'It slipped the hook…', 0, 26, 32, '#ff9a7a', 'center', 800);
    text(ctx, `That was a ${c.species.name}, about ${c.kg.toFixed(1)} kg.`, 0, 64, 19, '#d8e6f0', 'center', 600);
    text(ctx, c.kind === 'snapped' ? 'Ease off when it surges — or buy stronger line (B).' : 'Reel steadier: short holds, patient hands.', 0, 96, 16, 'rgba(216,230,240,0.8)', 'center', 500);
  }
  ctx.restore();
  text(ctx, 'click / SPACE to cast again', W / 2, 492, 16, 'rgba(255,255,255,0.8)', 'center', 600);
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(8,14,24,0.34)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'DUSKWATER', W / 2, 168, 92, '#ffe9a8', 'center', 900);
  text(ctx, 'One lake. One day, dawn to night. Twelve species — and one secret.', W / 2, 228, 22, '#e8f2f8', 'center', 600);
  panel(ctx, W / 2 - 360, 268, 720, 196, 0.85);
  const lines = [
    '🎯  Aim with the mouse or ← →, hold to charge, release to cast.',
    '❗  When the bobber plunges, strike fast — perfect strikes build combo.',
    '🎣  Hold to reel, let go when the fish surges, or the line snaps.',
    '🪙  Sell your catch on the spot; spend coins on bait, rods and line (B).',
    '🌙  Dusk and night bring rarer fish. The Leviathan feeds at last light.',
  ];
  lines.forEach((l, i) => text(ctx, l, W / 2 - 326, 300 + i * 34, 19, '#d8e6f0', 'left', 600));
  const pulse = 0.75 + Math.sin(world.time * 3.4) * 0.25;
  ctx.globalAlpha = pulse;
  text(ctx, 'Click or press SPACE to start the day', W / 2, 524, 27, '#ffd97a', 'center', 800);
  ctx.globalAlpha = 1;
  text(ctx, 'Touch works too · H help · L log · M mute', W / 2, 566, 16, 'rgba(255,255,255,0.75)', 'center', 500);
}

function drawShop(ctx, world) {
  ctx.fillStyle = 'rgba(8,14,24,0.6)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 430, 74, 860, 556, 0.95);
  text(ctx, '🛶  Tackle Shop', W / 2 - 392, 116, 30, '#ffe9a8', 'left', 800);
  text(ctx, `🪙 ${world.coins}`, W / 2 + 392, 116, 26, '#ffd97a', 'right', 800);
  const rows = shopRows(world);
  world._shopRects = [];
  rows.forEach((row, i) => {
    const y = 152 + i * 50;
    const x = W / 2 - 392;
    world._shopRects.push({ x, y: y - 22, w: 784, h: 44, row });
    if (row.active) {
      ctx.fillStyle = 'rgba(255,217,122,0.13)';
      ctx.beginPath(); ctx.roundRect(x, y - 22, 784, 44, 10); ctx.fill();
    }
    text(ctx, `${i + 1}`, x + 18, y, 17, '#8fa3b8', 'center', 800);
    text(ctx, row.name, x + 46, y, 20, row.active ? '#ffd97a' : '#e8f2f8', 'left', 700);
    text(ctx, row.note, x + 330, y, 15, 'rgba(216,230,240,0.75)', 'left', 500);
    const right = row.canBuy ? `${row.price} 🪙` : row.owned === '∞' ? '∞' : row.active ? 'equipped' : row.owned;
    text(ctx, right, x + 770, y, 18, row.canBuy && world.coins >= row.price ? '#7fd08c' : '#b8c7d9', 'right', 700);
  });
  text(ctx, 'Click a row or press its number · B / Esc to close', W / 2, 604, 16, 'rgba(255,255,255,0.75)', 'center', 500);
}

function drawLog(ctx, world) {
  ctx.fillStyle = 'rgba(8,14,24,0.6)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 470, 58, 940, 592, 0.95);
  const found = Object.keys(world.log).length;
  text(ctx, `📖  Catch Log — ${found} / ${SPECIES.length} species`, W / 2 - 430, 100, 29, '#ffe9a8', 'left', 800);
  text(ctx, `earned 🪙 ${world.earned}`, W / 2 + 430, 100, 21, '#ffd97a', 'right', 700);
  SPECIES.forEach((sp, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = W / 2 - 430 + col * 300;
    const y = 148 + row * 118;
    const entry = world.log[sp.id];
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.beginPath(); ctx.roundRect(x, y, 282, 104, 12); ctx.fill();
    if (entry) {
      drawFish(ctx, sp, x + 82, y + 36, 0.68, 1, world.time * 2 + i);
      text(ctx, sp.name, x + 16, y + 74, 16, '#fff', 'left', 700);
      text(ctx, `${'★'.repeat(RARITY[sp.rarity].stars)} ×${entry.count} · best ${entry.bestKg.toFixed(2)} kg`, x + 16, y + 93, 13, RARITY[sp.rarity].color, 'left', 600);
    } else {
      ctx.save();
      ctx.globalAlpha = 0.35;
      const ghost = { ...sp, body: '#5a6f84', belly: '#5a6f84', fin: '#46586c', pattern: 'plain' };
      drawFish(ctx, ghost, x + 82, y + 40, 0.72, 1, 0);
      ctx.restore();
      text(ctx, '???', x + 16, y + 80, 17, '#8fa3b8', 'left', 700);
      text(ctx, `${ZONE_NAMES[sp.zone]} · ${sp.hours.map((h, hi) => h >= 4 ? PHASE_NAMES[hi] : '').filter(Boolean).join('/') || 'any hour'}`, x + 266, y + 80, 13, 'rgba(184,199,217,0.8)', 'right', 500);
    }
  });
  text(ctx, 'L / Esc to close', W / 2, 622, 16, 'rgba(255,255,255,0.75)', 'center', 500);
}

function drawHelp(ctx, world) {
  ctx.fillStyle = 'rgba(8,14,24,0.6)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 400, 110, 800, 470, 0.95);
  text(ctx, 'How to fish Duskwater', W / 2, 156, 32, '#ffe9a8', 'center', 800);
  const lines = [
    ['Aim', 'Mouse or ← → / A D — shallows, open water and the drop-off hold different fish.'],
    ['Cast', 'Hold SPACE / mouse / touch to charge; release near the white mark to land on aim.'],
    ['Strike', 'Wait for the plunge and the ! — press fast. Green zone = perfect, combo grows.'],
    ['Reel', 'Hold to gain line. When it surges, let go or tension will snap the line.'],
    ['Bait', 'Keys 1–3 switch bait. Shrimp and glow lures draw rarer fish, faster.'],
    ['Shop / Log', 'B opens the tackle shop, L the catch log. R restarts the day, P pauses.'],
    ['The day', 'Four minutes, dawn to night. Rain quickens bites; wind drifts casts right.'],
    ['The secret', 'Something huge feeds in deep water at dusk. Bring a strong line.'],
  ];
  lines.forEach(([k, v], i) => {
    text(ctx, k, W / 2 - 362, 208 + i * 42, 19, '#ffd97a', 'left', 800);
    text(ctx, v, W / 2 - 236, 208 + i * 42, 17, '#d8e6f0', 'left', 500);
  });
  text(ctx, 'H / Esc to close', W / 2, 548, 16, 'rgba(255,255,255,0.75)', 'center', 500);
}

function drawEnd(ctx, world) {
  ctx.fillStyle = 'rgba(8,14,24,0.62)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 380, 84, 760, 532, 0.96);
  text(ctx, '🌙  The day is done', W / 2, 140, 38, '#ffe9a8', 'center', 900);
  const g = grade(world);
  ctx.fillStyle = 'rgba(255,217,122,0.14)';
  ctx.beginPath(); ctx.arc(W / 2, 248, 62, 0, Math.PI * 2); ctx.fill();
  text(ctx, g, W / 2, 252, 76, '#ffd93d', 'center', 900);
  text(ctx, 'angler grade', W / 2, 330, 15, '#b8c7d9', 'center', 600);
  const rows = [
    ['Coins earned', `🪙 ${world.earned}`],
    ['Fish landed', `${world.caught}  (${Object.keys(world.log).length}/${SPECIES.length} species)`],
    ['Perfect strikes', `${world.perfects}  ·  best combo ×${world.bestCombo}`],
    ['Escaped / snapped', `${world.escaped} / ${world.snapped}`],
    ['Best catch', world.bestCatch ? `${world.bestCatch.name} · ${world.bestCatch.kg.toFixed(2)} kg · ${world.bestCatch.coins} 🪙` : '—'],
    ['Score', `${world.score}`],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, W / 2 - 300, 382 + i * 36, 19, '#b8c7d9', 'left', 600);
    text(ctx, v, W / 2 + 300, 382 + i * 36, 19, '#fff', 'right', 700);
  });
  const pulse = 0.75 + Math.sin(world.time * 3.4) * 0.25;
  ctx.globalAlpha = pulse;
  text(ctx, 'Press R or click to fish another day', W / 2, 584, 21, '#ffd97a', 'center', 800);
  ctx.globalAlpha = 1;
}
