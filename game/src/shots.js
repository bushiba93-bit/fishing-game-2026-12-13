// Screenshot scenes behind ?shot=play|log|title|end. Each one plays
// the real rules forward from a fixed seed — a dusk fight with a
// moonfish, a half-filled log, the title at dawn, the day's reckoning
// — so the dossier shows the game as it really renders.

import { startDay, pressDown, pressUp, update, buyRow, shopRows } from './world.js';
import { SPECIES } from './fish.js';

function step(world, seconds, input = {}) {
  const dt = 1 / 60;
  for (let t = 0; t < seconds; t += dt) update(world, dt, input);
}

function fakeCatch(world, id, kg, coins) {
  const sp = SPECIES.find((s) => s.id === id);
  const entry = world.log[id] ?? { count: 0, bestKg: 0 };
  entry.count++;
  entry.bestKg = Math.max(entry.bestKg, kg);
  world.log[id] = entry;
  world.caught++;
  world.earned += coins;
  world.coins += coins;
  if (!world.bestCatch || coins > world.bestCatch.coins) {
    world.bestCatch = { name: sp.name, kg, coins };
  }
}

export function stageShot(world, name) {
  if (name === 'title') {
    world.dayT = 0.1;
    step(world, 2.5);
    return;
  }
  startDay(world);
  if (name === 'play') {
    // Dusk, rain just passed: mid-fight with a Moonfish on glow bait.
    world.dayT = 0.76;
    world.coins = 214;
    world.earned = 386;
    world.caught = 9;
    world.combo = 3;
    world.bestCombo = 3;
    world.perfects = 4;
    world.bait = 2;
    world.baitStock[2] = 7;
    world.rod = 1;
    world.line = 1;
    fakeCatch(world, 'bass', 2.4, 41);
    fakeCatch(world, 'pike', 3.8, 82);
    const moon = SPECIES.find((s) => s.id === 'moonfish');
    world.phase = 'reeling';
    world.bobber = { x: 830, y: 458, landed: true, sink: 1, land01: 0.53 };
    world.hooked = {
      species: moon, kg: 2.31, coins: 268, sizeRoll: 0.72,
      progress: 57, tension: 64, surge: 0.5, surgeIn: 2, perfect: true, fightT: 5,
    };
    world.message = '';
    world.messageT = 0;
    step(world, 0.4);
    world.hooked.tension = 71;
    world.hooked.surge = 0.45;
    return;
  }
  if (name === 'log') {
    world.dayT = 0.62;
    world.coins = 168;
    fakeCatch(world, 'minnow', 0.22, 5);
    fakeCatch(world, 'perch', 0.71, 13);
    fakeCatch(world, 'bluegill', 0.9, 16);
    fakeCatch(world, 'trout', 1.8, 34);
    fakeCatch(world, 'bass', 2.9, 44);
    fakeCatch(world, 'koi', 1.4, 96);
    fakeCatch(world, 'pike', 4.2, 88);
    fakeCatch(world, 'catfish', 3.1, 49);
    world.perfects = 5;
    world.overlay = 'log';
    step(world, 1.2);
    return;
  }
  if (name === 'end') {
    world.dayT = 1;
    world.coins = 96;
    fakeCatch(world, 'perch', 0.8, 14);
    fakeCatch(world, 'trout', 2.1, 38);
    fakeCatch(world, 'bass', 3.0, 46);
    fakeCatch(world, 'pike', 5.1, 104);
    fakeCatch(world, 'sturgeon', 9.6, 238);
    fakeCatch(world, 'moonfish', 2.6, 291);
    fakeCatch(world, 'koi', 1.1, 82);
    fakeCatch(world, 'catfish', 4.0, 58);
    world.perfects = 6;
    world.bestCombo = 4;
    world.escaped = 3;
    world.snapped = 1;
    world.score = 12480;
    world.phase = 'end';
    step(world, 1.5);
    return;
  }
  // Default: a cast mid-flight at midday.
  world.dayT = 0.34;
  world.aimX = 0.62;
  pressDown(world);
  step(world, 0.62);
  pressUp(world);
  step(world, 0.45);
}
