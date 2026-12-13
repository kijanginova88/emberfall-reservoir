// Deterministic screenshot poses (?shot=cover|bite|catch|shop&seed=n):
// the same scenes a player reaches, frozen so they can be photographed.

import { SPECIES } from './config.js';

const byId = (id) => SPECIES.find((s) => s.id === id);

function stockCreel(G, entries, shells) {
  G.log = entries.map(([id, kg, perfect]) => {
    const sp = byId(id);
    const value = Math.round(sp.value * kg * (perfect ? 1.25 : 1));
    return { sp, kg, value, perfect: !!perfect };
  });
  G.creel = [...G.log];
  G.shells = shells;
  G.speciesSeen = new Set(G.log.map((e) => e.sp.id));
  G.heaviest = G.log.reduce((a, b) => (b.kg > (a?.kg || 0) ? b : a), null);
}

export function poseShot(G, shot) {
  G.frozen = true;
  G.t = 12.4;
  if (shot === 'cover') {
    G.elapsed = 252; // dusk over the Deep Bell
    G.spot = 2;
    stockCreel(G, [
      ['ember-perch', 1.1], ['copper-bream', 1.6], ['reed-pike', 3.4, true],
      ['amber-carp', 4.3], ['sunspot-trout', 1.9], ['dusk-catfish', 5.2],
    ], 64);
    G.questsDone = new Set(['species', 'heavy']);
    G.state = 'fighting';
    G.fishOn = {
      sp: byId('mist-salmon'), kg: 5.8, x: 688, y: 392, size: 196, dist: 32,
      tension: 58, stamina: 42, maxStamina: 80, surgeState: 'warn',
      surgeT: 0.6, snapT: 0, slackT: 0, tilt: -0.28, depth: 1, perfect: true,
    };
    G.prompt = 'Hold SPACE to reel — ease off when it surges!';
  } else if (shot === 'bite') {
    G.elapsed = 96; // morning at the Reed Mirror
    G.spot = 1;
    stockCreel(G, [['glass-darter', 0.4], ['ember-perch', 0.9], ['copper-bream', 1.3, true]], 18);
    G.state = 'bite';
    G.bobber = { x: 764, y: 306 };
    G.pendingFish = byId('reed-pike');
    G.prompt = 'NOW! Tap SPACE to hook it!';
  } else if (shot === 'catch') {
    G.elapsed = 268; // dusk, something shining
    G.spot = 1;
    stockCreel(G, [
      ['ember-perch', 1.0], ['sunspot-trout', 2.1], ['reed-pike', 3.1],
      ['amber-carp', 3.8], ['prism-tetra', 0.32, true],
    ], 47);
    G.questsDone = new Set(['species', 'rare']);
    G.state = 'caught';
    G.caughtCard = G.log[G.log.length - 1];
    G.prompt = 'Tap SPACE to cast again';
  } else if (shot === 'shop') {
    G.elapsed = 188; // afternoon, time to trade
    G.spot = 0;
    stockCreel(G, [
      ['ember-perch', 1.2], ['copper-bream', 1.7], ['amber-carp', 4.6],
      ['sunspot-trout', 1.8, true], ['reed-pike', 2.9],
    ], 86);
    G.gear = new Set(['line']);
    G.bait = 2;
    G.tab = 'shop';
    G.state = 'idle';
    G.power = 0;
    G.prompt = 'Sell the creel, buy an edge, cast again';
  }
  return G;
}
