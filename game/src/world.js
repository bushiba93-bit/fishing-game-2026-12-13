// Duskwater's rules. One day on the lake, dawn to night, in four
// minutes: aim, charge the cast, wait for the bite, strike in time,
// then work the reel — hold to gain line, ease off when the fish
// surges or the line snaps. Coins buy bait, rods and line; the log
// remembers every species you have ever landed today.

import { SPECIES, BAITS, RODS, LINES, zoneOf } from './fish.js';

export const W = 1280;
export const H = 720;
export const WATER_Y = 452;
export const PIER_X = 300;
export const DAY_SECONDS = 240;

export function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function dayPhase(t) {
  if (t < 0.18) return 0; // dawn
  if (t < 0.55) return 1; // day
  if (t < 0.8) return 2; // dusk
  return 3; // night
}
export const PHASE_NAMES = ['Dawn', 'Midday', 'Dusk', 'Night'];

export function createWorld(rand) {
  const world = {
    rand,
    phase: 'title', // title aim charging flying waiting bite reeling card end
    overlay: null, // null | 'shop' | 'log' | 'help'
    paused: false,
    time: 0,
    dayT: 0.04,
    weather: 'clear', // clear | rain | wind
    weatherT: 38,
    aimX: 0.45, // 0..1 across the castable water
    charge: 0,
    chargeDir: 1,
    bobber: null, // {x, y, vx, vy, landed, sink}
    biteIn: 0,
    nibbles: 0,
    biteWindow: 0,
    hooked: null, // {species, kg, coins, progress, tension, surge, surgeIn, perfect}
    card: null, // last catch / escape card
    cardT: 0,
    coins: 30,
    earned: 0,
    bait: 0, // index into BAITS
    baitStock: [Infinity, 0, 0],
    rod: 0,
    line: 0,
    caught: 0,
    escaped: 0,
    snapped: 0,
    perfects: 0,
    combo: 0,
    bestCombo: 0,
    log: {}, // speciesId -> {count, bestKg}
    bestCatch: null,
    message: '',
    messageT: 0,
    events: [], // sfx names for main.js to play
    ripples: [],
    particles: [],
    shadows: [], // fish silhouettes under the surface
    score: 0,
  };
  for (let i = 0; i < 7; i++) world.shadows.push(newShadow(world, true));
  return world;
}

function newShadow(world, anywhere = false) {
  const r = world.rand;
  return {
    x: anywhere ? 380 + r() * 860 : (r() < 0.5 ? 360 : 1260),
    y: WATER_Y + 34 + r() * 190,
    vx: (r() < 0.5 ? -1 : 1) * (14 + r() * 30),
    size: 0.6 + r() * 1.1,
    wob: r() * Math.PI * 2,
    curious: 0,
  };
}

export function bobberTargetX(aimX) {
  return 430 + aimX * 760;
}

function say(world, text, seconds = 2.6) {
  world.message = text;
  world.messageT = seconds;
}

function ripple(world, x, y, big = false) {
  world.ripples.push({ x, y, r: big ? 8 : 4, max: big ? 74 : 38, a: 0.75 });
}

function splashParticles(world, x, y, n, color = '#dff2ff') {
  for (let i = 0; i < n; i++) {
    world.particles.push({
      x, y,
      vx: (world.rand() - 0.5) * 190,
      vy: -60 - world.rand() * 190,
      life: 0.45 + world.rand() * 0.4,
      color,
      size: 1.6 + world.rand() * 2.6,
    });
  }
}

// --- player actions -------------------------------------------------

export function startDay(world) {
  const fresh = createWorld(world.rand);
  Object.assign(world, fresh);
  world.phase = 'aim';
  say(world, 'Dawn on Duskwater. Hold to charge your cast!', 3.4);
}

export function pressDown(world) {
  if (world.paused || world.overlay) return;
  if (world.phase === 'title') { startDay(world); return; }
  if (world.phase === 'end') return;
  if (world.phase === 'aim') {
    world.phase = 'charging';
    world.charge = 0;
    world.chargeDir = 1;
  } else if (world.phase === 'bite') {
    strike(world);
  } else if (world.phase === 'card') {
    dismissCard(world);
  }
}

export function pressUp(world) {
  if (world.phase === 'charging' && !world.overlay && !world.paused) cast(world);
}

function cast(world) {
  const bait = BAITS[world.bait];
  if (world.baitStock[world.bait] <= 0) {
    world.bait = 0;
    say(world, `Out of ${bait.name} — back to worms. Press B for the shop.`);
    world.events.push('deny');
  }
  if (world.baitStock[world.bait] !== Infinity) world.baitStock[world.bait]--;
  const power = world.charge;
  const drift = world.weather === 'wind' ? 0.07 : 0;
  const land01 = clamp(world.aimX * (0.35 + power * 0.75) + drift, 0.02, 1);
  const tx = bobberTargetX(land01);
  const sx = PIER_X + 66;
  const sy = WATER_Y - 118;
  const flight = 0.85;
  world.bobber = {
    x: sx, y: sy,
    vx: (tx - sx) / flight,
    vy: (WATER_Y + 6 - sy) / flight - 0.5 * 620 * flight,
    landed: false, sink: 0, land01,
  };
  world.phase = 'flying';
  world.events.push('cast');
}

function scheduleBite(world) {
  const bait = BAITS[world.bait];
  const rainBoost = world.weather === 'rain' ? 0.68 : 1;
  world.biteIn = (2.2 + world.rand() * 5.5) * bait.bite * rainBoost;
  world.nibbles = 0;
}

function strike(world) {
  const quality = world.biteWindow > 0.62 ? 'perfect' : world.biteWindow > 0.18 ? 'good' : 'late';
  const fish = rollFish(world);
  world.hooked = {
    ...fish,
    progress: quality === 'perfect' ? 16 : 6,
    tension: 18,
    surge: 0,
    surgeIn: 1.1 + world.rand() * 1.6,
    perfect: quality === 'perfect',
    fightT: 0,
  };
  if (quality === 'perfect') {
    world.perfects++;
    world.combo++;
    world.bestCombo = Math.max(world.bestCombo, world.combo);
  } else {
    world.combo = 0;
  }
  world.phase = 'reeling';
  world.events.push(quality === 'perfect' ? 'hookPerfect' : 'hook');
  splashParticles(world, world.bobber.x, WATER_Y + 4, 16);
  ripple(world, world.bobber.x, WATER_Y + 8, true);
  say(world, quality === 'perfect' ? 'PERFECT STRIKE!' : 'Hooked! Hold to reel, ease off on surges.', 2);
}

function rollFish(world) {
  const zone = zoneOf(world.bobber.land01);
  const phase = dayPhase(world.dayT);
  const bait = BAITS[world.bait];
  const pool = [];
  for (const sp of SPECIES) {
    if (sp.zone !== zone) continue;
    const hourW = sp.hours[phase];
    if (hourW <= 0) continue;
    let w = hourW * Math.pow(0.42, sp.rarity);
    if (sp.rarity >= 2) w *= bait.rare;
    if (world.weather === 'rain' && sp.rarity >= 1) w *= 1.35;
    pool.push([sp, w]);
  }
  let total = pool.reduce((s, [, w]) => s + w, 0);
  let pick = world.rand() * total;
  let species = pool[0][0];
  for (const [sp, w] of pool) { pick -= w; if (pick <= 0) { species = sp; break; } }
  const sizeRoll = Math.pow(world.rand(), 1.6);
  const kg = species.kg[0] + (species.kg[1] - species.kg[0]) * sizeRoll;
  const coins = Math.round(species.coins * (0.7 + sizeRoll * 0.9));
  return { species, kg, coins, sizeRoll };
}

function landFish(world) {
  const h = world.hooked;
  const comboBonus = h.perfect ? Math.round(h.coins * 0.25 * Math.min(4, world.combo)) : 0;
  const total = h.coins + comboBonus;
  world.coins += total;
  world.earned += total;
  world.caught++;
  world.score += total * 10 + h.species.rarity * 250 + (h.perfect ? 150 : 0);
  const entry = world.log[h.species.id] ?? { count: 0, bestKg: 0 };
  const isNew = entry.count === 0;
  entry.count++;
  entry.bestKg = Math.max(entry.bestKg, h.kg);
  world.log[h.species.id] = entry;
  if (!world.bestCatch || total > world.bestCatch.coins) {
    world.bestCatch = { name: h.species.name, kg: h.kg, coins: total };
  }
  world.card = { kind: 'catch', species: h.species, kg: h.kg, coins: total, comboBonus, isNew, perfect: h.perfect };
  world.cardT = 0;
  world.phase = 'card';
  world.hooked = null;
  world.bobber = null;
  world.events.push('catch' + h.species.rarity, 'coin');
  splashParticles(world, PIER_X + 120, WATER_Y - 30, 26, '#ffe9a8');
}

function loseFish(world, snapped) {
  const h = world.hooked;
  if (snapped) { world.snapped++; world.events.push('snap'); }
  else { world.escaped++; world.events.push('escape'); }
  world.combo = 0;
  world.card = { kind: snapped ? 'snapped' : 'escaped', species: h.species, kg: h.kg };
  world.cardT = 0;
  world.phase = 'card';
  world.hooked = null;
  world.bobber = null;
  splashParticles(world, PIER_X + 260, WATER_Y + 2, 20);
}

function dismissCard(world) {
  world.card = null;
  world.phase = world.dayT >= 1 ? 'end' : 'aim';
  if (world.phase === 'end') world.events.push('dayEnd');
}

// --- shop -----------------------------------------------------------

export function shopRows(world) {
  const rows = [];
  BAITS.forEach((b, i) => rows.push({
    kind: 'bait', index: i, name: `${b.name} ×5`, price: b.price * 5,
    owned: i === 0 ? '∞' : String(world.baitStock[i]),
    active: world.bait === i, note: b.note, canBuy: i > 0,
  }));
  RODS.forEach((r, i) => rows.push({
    kind: 'rod', index: i, name: r.name, price: r.price,
    owned: world.rod >= i ? 'owned' : '', active: world.rod === i,
    note: r.note, canBuy: world.rod < i,
  }));
  LINES.forEach((l, i) => rows.push({
    kind: 'line', index: i, name: l.name, price: l.price,
    owned: world.line >= i ? 'owned' : '', active: world.line === i,
    note: l.note, canBuy: world.line < i,
  }));
  return rows;
}

export function buyRow(world, row) {
  if (!row || !row.canBuy) { world.events.push('deny'); return; }
  if (world.coins < row.price) {
    say(world, 'Not enough coins yet — the lake provides.');
    world.events.push('deny');
    return;
  }
  world.coins -= row.price;
  if (row.kind === 'bait') { world.baitStock[row.index] += 5; world.bait = row.index; }
  if (row.kind === 'rod') world.rod = row.index;
  if (row.kind === 'line') world.line = row.index;
  world.events.push('buy');
  say(world, `Bought ${row.name}.`);
}

export function selectBait(world, i) {
  if (i === 0 || world.baitStock[i] > 0) {
    world.bait = i;
    say(world, `Bait: ${BAITS[i].name}${i ? ` (${world.baitStock[i]} left)` : ''}`);
  } else {
    say(world, `No ${BAITS[i].name} — press B for the shop.`);
    world.events.push('deny');
  }
}

export function grade(world) {
  const species = Object.keys(world.log).length;
  const points = world.earned + species * 60 + world.perfects * 25;
  if (points >= 1500) return 'S';
  if (points >= 950) return 'A';
  if (points >= 600) return 'B';
  if (points >= 320) return 'C';
  return 'D';
}

// --- simulation -----------------------------------------------------

export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

export function update(world, dt, input) {
  world.time += dt;
  if (world.messageT > 0) world.messageT -= dt;
  updateAmbient(world, dt);
  if (world.paused || world.overlay) return;
  if (world.phase === 'title' || world.phase === 'end') return;

  // The day runs while you fish; it pauses on cards so a catch at
  // nightfall still gets its moment.
  if (world.phase !== 'card') {
    world.dayT += dt / DAY_SECONDS;
    if (world.dayT >= 1) {
      world.dayT = 1;
      if (world.phase === 'aim' || world.phase === 'charging') {
        world.phase = 'end';
        world.events.push('dayEnd');
        return;
      }
    }
  }

  world.weatherT -= dt;
  if (world.weatherT <= 0) {
    const roll = world.rand();
    world.weather = roll < 0.55 ? 'clear' : roll < 0.8 ? 'rain' : 'wind';
    world.weatherT = 34 + world.rand() * 30;
    if (world.weather === 'rain') { say(world, 'Rain — fish bite faster and bolder.'); world.events.push('thunder'); }
    if (world.weather === 'wind') say(world, 'Wind picks up — casts drift right.');
    if (world.weather === 'clear') say(world, 'The sky clears over Duskwater.');
  }

  if (input.aimDelta) world.aimX = clamp(world.aimX + input.aimDelta * dt * 0.55, 0, 1);
  if (input.aimTo !== null && input.aimTo !== undefined) world.aimX = clamp(input.aimTo, 0, 1);

  switch (world.phase) {
    case 'charging': {
      world.charge += world.chargeDir * dt * 1.15;
      if (world.charge >= 1) { world.charge = 1; world.chargeDir = -1; }
      if (world.charge <= 0) { world.charge = 0; world.chargeDir = 1; }
      break;
    }
    case 'flying': {
      const b = world.bobber;
      b.vy += 620 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.y >= WATER_Y + 6 && b.vy > 0) {
        b.y = WATER_Y + 6;
        b.landed = true;
        world.phase = 'waiting';
        scheduleBite(world);
        world.events.push('splash');
        ripple(world, b.x, WATER_Y + 8, true);
        splashParticles(world, b.x, WATER_Y + 4, 12);
        for (const s of world.shadows) s.curious = 1;
      }
      break;
    }
    case 'waiting': {
      const b = world.bobber;
      b.sink = Math.max(0, b.sink - dt * 2);
      world.biteIn -= dt;
      if (world.biteIn < 1.4 && world.nibbles === 0 && world.rand() < dt * 1.6) {
        world.nibbles++;
        b.sink = 0.45;
        ripple(world, b.x, WATER_Y + 8);
        world.events.push('nibble');
      }
      if (world.biteIn <= 0) {
        world.phase = 'bite';
        world.biteWindow = 1;
        b.sink = 1;
        world.events.push('bite');
        ripple(world, b.x, WATER_Y + 8, true);
        splashParticles(world, b.x, WATER_Y + 4, 8);
      }
      break;
    }
    case 'bite': {
      world.biteWindow -= dt / 0.95;
      if (world.biteWindow <= 0) {
        world.escaped++;
        world.combo = 0;
        say(world, 'Too slow — it stole the bait.');
        world.events.push('escape');
        world.bobber = null;
        world.phase = 'aim';
      }
      break;
    }
    case 'reeling': {
      const h = world.hooked;
      const rod = RODS[world.rod];
      const line = LINES[world.line];
      h.fightT += dt;
      h.surgeIn -= dt;
      if (h.surgeIn <= 0 && h.surge <= 0) {
        h.surge = 0.7 + world.rand() * 0.7;
        h.surgeIn = 1.4 + world.rand() * 2.0 / h.species.strength;
        splashParticles(world, PIER_X + 240 + (100 - h.progress) * 4, WATER_Y + 2, 10);
        ripple(world, PIER_X + 240 + (100 - h.progress) * 4, WATER_Y + 8, true);
      }
      if (h.surge > 0) h.surge -= dt;
      const surging = h.surge > 0;
      if (input.holding) {
        h.progress += dt * 13 * rod.reel / (0.55 + h.species.strength * 0.55);
        h.tension += dt * (surging ? 46 : 17) * (0.6 + h.species.strength * 0.5);
        if (world.rand() < dt * 9) world.events.push('reelClick');
      } else {
        h.progress -= dt * (surging ? 4.5 : 1.2) * h.species.strength;
        h.tension -= dt * 34 * rod.calm;
      }
      if (surging && !input.holding) h.tension += dt * 6;
      h.progress = clamp(h.progress, 0, 100);
      h.tension = clamp(h.tension, 0, line.snap + 30);
      if (h.tension > line.snap * 0.78 && world.rand() < dt * 3) world.events.push('strain');
      if (h.tension >= line.snap) { loseFish(world, true); break; }
      if (h.progress >= 100) { landFish(world); break; }
      if (h.progress <= 0 && h.fightT > 6) { loseFish(world, false); break; }
      break;
    }
    case 'card': {
      world.cardT += dt;
      if (world.cardT > 4.2) dismissCard(world);
      break;
    }
  }
}

function updateAmbient(world, dt) {
  for (const r of world.ripples) { r.r += dt * 46; r.a -= dt * 0.55; }
  world.ripples = world.ripples.filter((r) => r.a > 0 && r.r < r.max + 30);
  for (const p of world.particles) {
    p.life -= dt;
    p.vy += 520 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  const bob = world.bobber;
  for (const s of world.shadows) {
    s.wob += dt * 2.2;
    if (bob && bob.landed && s.curious > 0) {
      const dx = bob.x - s.x;
      if (Math.abs(dx) > 60) s.x += Math.sign(dx) * dt * 46;
      s.y += ((WATER_Y + 40) - s.y) * dt * 0.7;
      s.curious -= dt * 0.12;
    } else {
      s.x += s.vx * dt;
      if (s.x < 350 || s.x > 1270) Object.assign(s, newShadow(world));
    }
  }
  if (world.weather === 'rain' && world.rand() < dt * 14) {
    ripple(world, 380 + world.rand() * 880, WATER_Y + 6 + world.rand() * 150);
  }
}
