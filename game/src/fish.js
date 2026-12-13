// fish.js — the living lake: ambient fish drifting under the surface and
// the nibble-bite sequence once a bobber is out. A fish that wants the bait
// circles in, taps it (nibbles you must NOT strike at), then commits: the
// bobber plunges and you have a heartbeat to set the hook.

import { SPECIES, biteWeights } from './species.js';

// Ambient silhouettes that make the water feel inhabited. They favour the
// species of the current spot and hour, so the lake itself hints at the log.
export function makeSchool(rng, spotDepth, phase, count = 9) {
  const school = [];
  for (let i = 0; i < count; i++) school.push(spawnAmbient(rng, spotDepth, phase, true));
  return school;
}

function spawnAmbient(rng, spotDepth, phase, anywhere = false) {
  const sp = rng.weighted(biteWeights(spotDepth, phase, 0));
  const dir = rng.chance(0.5) ? 1 : -1;
  return {
    species: sp,
    x: anywhere ? rng.range(360, 1240) : dir > 0 ? 330 : 1270,
    depth: 0.15 + sp.depth * 0.3 + rng.range(-0.06, 0.1), // 0 surface .. 1 bottom
    dir,
    speed: rng.range(14, 34) * (1 + sp.fight * 0.05),
    len: 34 + sp.kg[1] * 7 + rng.range(0, 16),
    phase: rng.range(0, Math.PI * 2),
    wobble: rng.range(0.4, 1.1),
  };
}

export function stepSchool(school, dt, rng, spotDepth, phase, time) {
  for (let i = 0; i < school.length; i++) {
    const f = school[i];
    f.x += f.dir * f.speed * dt;
    f.phase += dt * (3 + f.speed * 0.06);
    if (f.x < 300 || f.x > 1300) school[i] = spawnAmbient(rng, spotDepth, phase);
  }
  return school;
}

// The bite sequence. States: waiting -> approaching -> nibbling -> bite
// (strike now!) -> gone (missed or spooked). Times scale with bait quality
// and weather: rain wakes the lake up.
export function newBite(rng, stats, weather) {
  const hurry = stats.biteSpeed * (weather === 'rain' ? 1.45 : weather === 'breeze' ? 1.15 : 1);
  return {
    state: 'waiting',
    time: rng.range(2.2, 6.5) / hurry,
    nibblesLeft: rng.int(1, 3),
    nibbleGap: 0,
    window: 0.85, // seconds to strike once it commits
    dip: 0,       // how far the bobber is pulled under, 0..1, for drawing
  };
}

// Advance; returns an event name when something happens: 'nibble', 'bite',
// 'gone', or null. The caller strikes by calling strike() during 'bite'.
export function stepBite(bite, dt, rng) {
  bite.dip = Math.max(0, bite.dip - dt * 2.4);
  bite.time -= dt;
  if (bite.state === 'waiting' && bite.time <= 0) {
    bite.state = 'nibbling';
    bite.nibbleGap = 0.4;
    return null;
  }
  if (bite.state === 'nibbling') {
    bite.nibbleGap -= dt;
    if (bite.nibbleGap <= 0) {
      bite.dip = 0.45;
      bite.nibblesLeft--;
      if (bite.nibblesLeft <= 0) {
        bite.state = 'bite';
        bite.time = bite.window;
        bite.dip = 1;
        return 'bite';
      }
      bite.nibbleGap = rng.range(0.55, 1.25);
      return 'nibble';
    }
  }
  if (bite.state === 'bite' && bite.time <= 0) {
    bite.state = 'gone';
    return 'gone';
  }
  return null;
}

// Striking during a nibble spooks the fish; during the bite it hooks.
export function strike(bite) {
  if (bite.state === 'bite') return 'hooked';
  if (bite.state === 'nibbling') return 'spooked';
  return 'early';
}

export function speciesById(id) {
  return SPECIES.find((sp) => sp.id === id);
}
