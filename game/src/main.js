// Emberfall Reservoir — one day of fishing in three coves.
// Cast by power to reach shallow, mid or deep water; read the nibbles,
// hook on the bite, then feather the line tension through the surges.
// Sell the creel at the dock shop, finish the harbour quests, and make
// the day worth 220 shells before the light goes.

import { SPECIES, SPOTS, GEAR, QUESTS, GOAL_SHELLS, DAY_SECONDS, phaseAt } from './config.js';
import { mulberry32, pickWeighted, clamp, lerp } from './random.js';
import { ensureAudio, toggleMute, isMuted, sfx } from './audio.js';
import { draw, W, H, WATER_Y, rodTip } from './render.js';
import { poseShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || (Date.now() % 2147483647);
const rng = mulberry32(seed);
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

function fitCanvas() {
  const scale = Math.min(innerWidth / W, innerHeight / H);
  canvas.width = Math.round(W * scale * devicePixelRatio);
  canvas.height = Math.round(H * scale * devicePixelRatio);
  canvas.style.width = `${Math.round(W * scale)}px`;
  canvas.style.height = `${Math.round(H * scale)}px`;
}
addEventListener('resize', fitCanvas);
fitCanvas();

const G = {
  t: 0, elapsed: 0, state: 'title', spot: 0, tab: 'log',
  shells: 0, creel: [], log: [], speciesSeen: new Set(), heaviest: null,
  questsDone: new Set(), gear: new Set(), bait: 0,
  power: 0, powerDir: 1, bobber: { x: 0, y: 0 }, castFrom: null, castTo: null, castT: 0,
  castDepth: 0, pendingFish: null, biteIn: 0, nibble: false, nibbleT: 0, biteT: 0,
  fishOn: null, caughtCard: null, shadows: [], particles: [], ripples: [],
  message: '', messageT: 0, prompt: '', buttons: [], held: false, reeling: false,
  paused: false, muted: false, won: false, frozen: false, reelClickT: 0,
  creelValue() { return this.creel.reduce((sum, e) => sum + e.value, 0); },
  dayWorth() { return this.shells + this.creelValue(); },
  questProgress(id) {
    if (id === 'species') return `${this.speciesSeen.size} / 3 species`;
    if (id === 'heavy') return this.heaviest ? `heaviest ${this.heaviest.kg.toFixed(1)} kg` : 'nothing landed yet';
    if (id === 'creel') return `${this.log.length} / 8 fish`;
    if (id === 'rare') return this.log.some((e) => e.sp.rarity === 'rare' || e.sp.rarity === 'legendary') ? 'landed!' : 'still shining out there';
    return '';
  },
};

function say(message, seconds = 2.6) {
  G.message = message; G.messageT = seconds;
  statusEl.textContent = message;
}

function splash(x, y, n = 16, color = '#dff4ff') {
  for (let i = 0; i < n; i++) {
    G.particles.push({
      x, y, vx: (rng() - 0.5) * 190, vy: -60 - rng() * 170,
      r: 1.6 + rng() * 2.8, age: 0, life: 0.55 + rng() * 0.4, color,
    });
  }
  G.ripples.push({ x, y: WATER_Y + 5, age: 0, life: 1.1 });
}

// Ambient fish shadows cruise the cove so the water always feels alive.
function stockShadows() {
  G.shadows = [];
  for (let i = 0; i < 8; i++) {
    const sp = SPECIES[Math.floor(rng() * SPECIES.length)];
    G.shadows.push({
      sp, x: 380 + rng() * 520, y: WATER_Y + 60 + rng() * 290,
      size: 46 + rng() * 70, dir: rng() < 0.5 ? 1 : -1,
      speed: 14 + rng() * 26, phase: rng() * 6,
    });
  }
}
stockShadows();

function chooseFish() {
  const phase = phaseAt(G.elapsed).name;
  const rareBoost = (G.gear.has('lure') ? 2.2 : 1) * (G.bait > 0 ? 2.6 : 1);
  return pickWeighted(rng, SPECIES, (sp) => {
    let w = sp.rarity === 'common' ? 30 : sp.rarity === 'uncommon' ? 15 : sp.rarity === 'rare' ? 5 : 1.1;
    if (sp.rarity === 'rare' || sp.rarity === 'legendary') w *= rareBoost;
    w *= sp.spots.includes(G.spot) ? 3.2 : 0.25;
    w *= sp.times.includes(phase) ? 2.6 : 0.35;
    w *= sp.depth === G.castDepth ? 3.4 : Math.abs(sp.depth - G.castDepth) === 1 ? 1 : 0.3;
    return w;
  });
}

function startCast() {
  const reach = 470 + (G.gear.has('rod') ? 70 : 0);
  const targetX = clamp(398 + (G.power / 100) * reach, 410, 928);
  G.castDepth = G.power < 38 ? 0 : G.power < 72 ? 1 : 2;
  const tip = rodTip(G);
  G.castFrom = { x: tip.x, y: tip.y };
  G.castTo = { x: targetX, y: WATER_Y + 4 };
  G.castT = 0;
  G.state = 'casting';
  sfx.cast();
}

function landCast() {
  G.bobber = { ...G.castTo };
  G.pendingFish = chooseFish();
  if (G.bait > 0) G.bait -= 1;
  const lureSpeed = G.gear.has('lure') ? 0.72 : 1;
  G.biteIn = (2.4 + rng() * 3.6) * lureSpeed;
  G.nibble = false; G.nibbleT = 0;
  G.state = 'waiting';
  splash(G.bobber.x, WATER_Y + 4, 14);
  sfx.splash();
  const depthName = ['the shallows', 'mid water', 'the deep'][G.castDepth];
  say(`Cast into ${depthName} at ${SPOTS[G.spot].name}`, 1.8);
}

function hookFish(perfect) {
  const sp = G.pendingFish;
  const [lo, hi] = sp.kg;
  const kg = lo + (hi - lo) * Math.pow(rng(), 1.6);
  const maxStamina = 26 + sp.fight * 9 + kg * 4;
  G.fishOn = {
    sp, kg, x: G.bobber.x, y: WATER_Y + 66 + G.castDepth * 72,
    size: 74 + kg * 17, dist: 14 + G.castDepth * 9 + kg * 1.6,
    tension: 34, stamina: maxStamina, maxStamina,
    surgeState: 'calm', surgeT: 1.6 + rng() * 1.8, snapT: 0, slackT: 0,
    tilt: 0, depth: G.castDepth, perfect, jumpT: 2 + rng() * 3,
  };
  G.state = 'fighting';
  splash(G.bobber.x, WATER_Y + 4, 26);
  sfx.hook(); sfx.splash(true);
  say(perfect ? 'Perfect hook! Now feather the tension' : 'Hooked! Feather the tension', 2.2);
}

function loseFish(reason) {
  splash(G.fishOn.x, WATER_Y + 4, 20);
  G.fishOn = null;
  G.state = 'idle'; G.power = 0;
  say(reason, 3);
}

function landFish() {
  const f = G.fishOn;
  const value = Math.max(1, Math.round(f.sp.value * f.kg * (f.perfect ? 1.25 : 1)));
  const entry = { sp: f.sp, kg: f.kg, value, perfect: f.perfect };
  G.creel.push(entry); G.log.push(entry);
  G.speciesSeen.add(f.sp.id);
  if (!G.heaviest || f.kg > G.heaviest.kg) G.heaviest = entry;
  G.caughtCard = entry;
  G.fishOn = null;
  G.state = 'caught'; G.power = 0;
  splash(330, WATER_Y + 2, 34);
  sfx.caught(); sfx.splash(true);
  statusEl.textContent = `Caught a ${f.sp.name}, ${f.kg.toFixed(2)} kilograms, worth ${value} shells.`;
  checkQuests();
}

function checkQuests() {
  const tests = {
    species: G.speciesSeen.size >= 3,
    heavy: G.heaviest && G.heaviest.kg > 4,
    creel: G.log.length >= 8,
    rare: G.log.some((e) => e.sp.rarity === 'rare' || e.sp.rarity === 'legendary'),
  };
  for (const q of QUESTS) {
    if (tests[q.id] && !G.questsDone.has(q.id)) {
      G.questsDone.add(q.id);
      G.shells += q.reward;
      say(`Quest done: ${q.name}  +${q.reward} shells`, 3.4);
      sfx.quest();
    }
  }
}

function updateFight(dt) {
  const f = G.fishOn;
  G.reeling = G.held;
  // Surge cycle: calm, a visible gather, then the run.
  f.surgeT -= dt;
  if (f.surgeT <= 0) {
    if (f.surgeState === 'calm') { f.surgeState = 'warn'; f.surgeT = 0.85; }
    else if (f.surgeState === 'warn') { f.surgeState = 'surge'; f.surgeT = 1.15; sfx.surge(); splash(f.x, WATER_Y + 4, 12); }
    else { f.surgeState = 'calm'; f.surgeT = 1.7 + rng() * 1.9 - f.sp.fight * 0.08; }
  }
  const surge = f.surgeState === 'surge';
  if (G.reeling) {
    f.tension += (24 + f.sp.fight * 1.7 + (surge ? 46 : 0)) * dt;
    const pull = (f.stamina <= 0 ? 5.2 : 2.5) * (surge ? 0.25 : 1);
    f.dist -= pull * dt;
    G.reelClickT -= dt;
    if (G.reelClickT <= 0) { sfx.reel(); G.reelClickT = 0.09; }
  } else {
    f.tension -= 34 * dt;
    f.dist += (surge ? 3.4 : 0.35) * dt;
  }
  f.tension = clamp(f.tension, 0, 100);
  // The sweet zone tires the fish; slack lets it rest and slip the hook.
  if (f.tension >= 35 && f.tension <= 80) f.stamina -= (4.5 + f.tension / 14) * dt;
  else if (f.tension < 18) f.stamina = Math.min(f.maxStamina, f.stamina + 2.2 * dt);
  if (f.tension > 96) {
    f.snapT += dt;
    if (f.snapT > (G.gear.has('line') ? 1.15 : 0.55)) { sfx.snap(); loseFish('The line snapped! Ease off in the surge.'); return; }
  } else f.snapT = Math.max(0, f.snapT - dt * 2);
  if (f.tension < 7) {
    f.slackT += dt;
    if (f.slackT > 3) { loseFish('Too much slack — it shook the hook free.'); return; }
  } else f.slackT = 0;

  // Position: distance maps across the cove; tired fish rise and jump.
  const targetX = clamp(322 + f.dist * 13.5, 348, 922);
  const tired = 1 - clamp(f.stamina / f.maxStamina, 0, 1);
  f.jumpT -= dt;
  let targetY = WATER_Y + 66 + f.depth * 72 - tired * 46 + Math.sin(G.t * 2.6) * 13;
  if (f.jumpT <= 0 && f.dist < 17) {
    f.jumpT = 2.4 + rng() * 2.6;
    splash(f.x, WATER_Y + 4, 24); sfx.splash(true);
    f.y = WATER_Y - 26;
  }
  f.x = lerp(f.x, targetX, Math.min(1, dt * 3.2));
  f.y = lerp(f.y, targetY, Math.min(1, dt * 2.6));
  f.tilt = clamp((targetY - f.y) * 0.004, -0.4, 0.4) + (surge ? Math.sin(G.t * 16) * 0.12 : 0);
  if (rng() < dt * 6) G.ripples.push({ x: f.x, y: WATER_Y + 5, age: 0, life: 0.9 });
  if (f.dist <= 1.6) landFish();
}

function update(dt) {
  G.t += dt;
  if (G.messageT > 0) G.messageT -= dt;
  for (const s of G.shadows) {
    s.x += s.dir * s.speed * dt;
    s.y += Math.sin(G.t * 1.3 + s.phase) * 7 * dt;
    if (s.x > 940) s.dir = -1;
    if (s.x < 350) s.dir = 1;
  }
  for (const p of G.particles) {
    p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 620 * dt;
  }
  G.particles = G.particles.filter((p) => p.age < p.life);
  for (const r of G.ripples) r.age += dt;
  G.ripples = G.ripples.filter((r) => r.age < r.life);

  if (G.paused || G.state === 'title' || G.state === 'end') return;
  G.elapsed += dt;
  if (G.elapsed >= DAY_SECONDS) {
    G.elapsed = DAY_SECONDS;
    G.won = G.dayWorth() >= GOAL_SHELLS;
    G.state = 'end'; G.fishOn = null;
    say(G.won ? 'The day is worth it!' : 'Night falls on the reservoir', 4);
    return;
  }

  if (G.state === 'charging') {
    G.power += G.powerDir * dt * 105;
    if (G.power >= 100) { G.power = 100; G.powerDir = -1; }
    if (G.power <= 0) { G.power = 0; G.powerDir = 1; }
  } else if (G.state === 'casting') {
    G.castT += dt / 0.85;
    const t = clamp(G.castT, 0, 1);
    G.bobber.x = lerp(G.castFrom.x, G.castTo.x, t);
    G.bobber.y = lerp(G.castFrom.y, G.castTo.y, t) - Math.sin(t * Math.PI) * 150;
    if (G.castT >= 1) landCast();
  } else if (G.state === 'waiting') {
    G.biteIn -= dt;
    // Nibbles telegraph the real bite; the approaching shadow is the fish.
    if (G.biteIn < 1.5 && G.biteIn > 0.15) {
      G.nibbleT -= dt;
      if (G.nibbleT <= 0) {
        G.nibble = !G.nibble;
        G.nibbleT = G.nibble ? 0.22 : 0.34;
        if (G.nibble) { sfx.nibble(); G.ripples.push({ x: G.bobber.x, y: WATER_Y + 5, age: 0, life: 0.8 }); }
      }
    } else G.nibble = false;
    if (G.biteIn <= 0) {
      G.state = 'bite'; G.biteT = 0.95; G.nibble = false;
      splash(G.bobber.x, WATER_Y + 4, 10);
      sfx.bite();
    }
  } else if (G.state === 'bite') {
    G.biteT -= dt;
    if (G.biteT <= 0) {
      G.state = 'idle'; G.power = 0;
      say('It took the bait and left. Cast again.', 2.6);
    }
  } else if (G.state === 'fighting') {
    updateFight(dt);
  }
  G.prompt = promptFor();
}

function promptFor() {
  switch (G.state) {
    case 'title': return 'Click CAST OFF, or press Enter';
    case 'idle': return `Hold SPACE / mouse to charge — far casts reach deep water at ${SPOTS[G.spot].name}`;
    case 'charging': return 'Release to throw! Deep water holds heavier fish';
    case 'casting': return '…';
    case 'waiting': return G.nibble ? 'Nibbles… wait for the !' : 'Watch the bobber…';
    case 'bite': return 'NOW! Tap SPACE to hook it!';
    case 'fighting': return G.fishOn.surgeState === 'surge'
      ? 'SURGE — let go of the reel!' : 'Hold to reel · keep tension in the green';
    case 'caught': return 'Tap SPACE to cast again · B for the dock shop';
    case 'end': return 'Press R to fish another day';
    default: return '';
  }
}

function press() {
  ensureAudio();
  if (G.state === 'title') { G.state = 'idle'; say('Dawn at Ember Shallows. Hold to charge your cast.', 3); return; }
  if (G.state === 'end') return;
  if (G.paused) return;
  if (G.state === 'idle') { G.state = 'charging'; G.power = 0; G.powerDir = 1; }
  else if (G.state === 'waiting') {
    G.state = 'idle'; G.power = 0;
    say('Too soon — you scared it off. Wait for the !', 2.6);
  } else if (G.state === 'bite') {
    hookFish(G.biteT > 0.6);
  } else if (G.state === 'caught') {
    G.state = 'idle'; G.caughtCard = null; G.power = 0;
  }
}

function release() {
  if (G.state === 'charging') startCast();
}

function resetDay() {
  Object.assign(G, {
    elapsed: 0, state: 'idle', spot: 0, tab: 'log', shells: 0, creel: [], log: [],
    speciesSeen: new Set(), heaviest: null, questsDone: new Set(), gear: new Set(),
    bait: 0, power: 0, fishOn: null, caughtCard: null, paused: false, won: false,
  });
  stockShadows();
  say('A new dawn on the reservoir', 2.6);
}

function handleButton(id) {
  ensureAudio(); sfx.ui();
  if (id === 'start') { G.state = 'idle'; say('Dawn at Ember Shallows. Hold to charge your cast.', 3); }
  else if (id === 'restart') resetDay();
  else if (id.startsWith('tab:')) G.tab = id.slice(4);
  else if (id.startsWith('spot:')) {
    if (['idle', 'title', 'caught'].includes(G.state)) {
      G.spot = Number(id.slice(5));
      stockShadows();
      say(`${SPOTS[G.spot].name} — ${SPOTS[G.spot].note}`, 2.4);
    } else say('Finish this cast before moving cove', 2);
  } else if (id === 'sell') {
    if (G.creel.length) {
      const total = G.creelValue();
      G.shells += total; G.creel = [];
      sfx.coin();
      say(`Sold for ${total} shells. The day is worth ${G.dayWorth()}.`, 3);
    }
  } else if (id.startsWith('buy:')) {
    const gear = GEAR.find((g) => g.id === id.slice(4));
    if (!gear || G.shells < gear.price) return;
    if (gear.id === 'bait') { G.bait += 3; }
    else if (G.gear.has(gear.id)) return;
    else G.gear.add(gear.id);
    G.shells -= gear.price;
    sfx.coin();
    say(`${gear.name} — ${gear.note}`, 3);
  }
}

function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) / rect.width * W,
    y: (event.clientY - rect.top) / rect.height * H,
  };
}

canvas.addEventListener('pointerdown', (event) => {
  const p = canvasPos(event);
  const hit = [...G.buttons].reverse().find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  if (hit) { handleButton(hit.id); return; }
  G.held = true;
  press();
});
addEventListener('pointerup', () => { G.held = false; release(); });
canvas.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });

addEventListener('keydown', (event) => {
  if (event.repeat) return;
  const key = event.key.toLowerCase();
  if (key === ' ' || key === 'enter') {
    event.preventDefault();
    if (G.state === 'end' && key === 'enter') { resetDay(); return; }
    G.held = true; press();
  } else if (key >= '1' && key <= '3') handleButton(`spot:${Number(key) - 1}`);
  else if (key === 'b') G.tab = 'shop';
  else if (key === 'l') G.tab = 'log';
  else if (key === 'q') G.tab = 'quests';
  else if (key === 'p') { G.paused = !G.paused; say(G.paused ? 'Paused' : 'Back to the water', 1.4); }
  else if (key === 'm') { ensureAudio(); G.muted = toggleMute(); say(G.muted ? 'Sound off' : 'Sound on', 1.4); }
  else if (key === 'r' && G.state === 'end') resetDay();
});
addEventListener('keyup', (event) => {
  if (event.key === ' ') { G.held = false; release(); }
});

const shot = params.get('shot');
if (shot) poseShot(G, shot);
G.prompt = promptFor();
G.muted = isMuted();

let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  if (!G.frozen) update(dt);
  const scale = canvas.width / W;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  draw(ctx, G);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
