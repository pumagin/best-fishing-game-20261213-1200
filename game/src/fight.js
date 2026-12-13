// fight.js — the reel-tension duel, pure simulation with no drawing in it.
// Hold to reel: the fish comes closer and the line tightens. Let go and the
// fish runs, easing tension but taking line. Surges are telegraphed by a
// shake a beat before the fish bolts; reeling through a surge is how lines
// snap, and leaving the line slack too long shakes the hook loose.

export function newFight(caught, stats, startDistance) {
  const sp = caught.species;
  return {
    caught,
    distance: startDistance,       // metres of line out
    startDistance,
    tension: 18,                   // 0 slack .. cap snaps
    tensionCap: stats.tensionCap,
    reelSpeed: stats.reelSpeed,
    stamina: 30 + sp.fight * 16 + caught.kg * 5,
    staminaMax: 30 + sp.fight * 16 + caught.kg * 5,
    mood: 'run',                   // run | rest | surge-warn | surge
    moodTime: 1.2,
    slackTime: 0,
    time: 0,
    result: null,                  // landed | snapped | slipped
  };
}

function nextMood(fight, rng) {
  const sp = fight.caught.species;
  const tired = 1 - fight.stamina / fight.staminaMax;
  if (fight.mood === 'surge-warn') {
    fight.mood = 'surge';
    fight.moodTime = rng.range(0.7, 1.3) * (1 - tired * 0.4);
    return;
  }
  const surgeChance = 0.16 + sp.fight * 0.045 - tired * 0.18;
  if (rng.chance(Math.max(0.04, surgeChance))) {
    fight.mood = 'surge-warn';
    fight.moodTime = 0.55;
  } else if (rng.chance(0.42 + tired * 0.3)) {
    fight.mood = 'rest';
    fight.moodTime = rng.range(0.9, 2.0);
  } else {
    fight.mood = 'run';
    fight.moodTime = rng.range(1.0, 2.4);
  }
}

// Advance the fight by dt seconds. `reeling` is whether the player holds.
// Returns the result string once the fight ends, else null.
export function stepFight(fight, dt, reeling, rng) {
  if (fight.result) return fight.result;
  fight.time += dt;
  fight.moodTime -= dt;
  if (fight.moodTime <= 0) nextMood(fight, rng);

  const sp = fight.caught.species;
  const tired = 1 - fight.stamina / fight.staminaMax;
  // How hard the fish pulls right now, in tension per second.
  let pull = 0;
  if (fight.mood === 'run') pull = 6 + sp.fight * 2.2;
  if (fight.mood === 'surge-warn') pull = 5 + sp.fight * 1.4;
  if (fight.mood === 'surge') pull = 20 + sp.fight * 6;
  if (fight.mood === 'rest') pull = 2;
  pull *= 1 - tired * 0.55;

  if (reeling) {
    const gain = fight.reelSpeed * (fight.mood === 'rest' ? 1 : 0.45) * dt;
    fight.distance -= gain;
    fight.tension += (pull + 10) * dt;
    fight.stamina -= dt * (6 + sp.fight * 0.6);
    fight.slackTime = 0;
  } else {
    const runSpeed = fight.mood === 'surge' ? 6 + sp.fight * 0.8
      : fight.mood === 'run' ? 2.2 + sp.fight * 0.35 : 0.4;
    fight.distance += runSpeed * (1 - tired * 0.5) * dt;
    fight.tension -= 40 * dt;
    fight.stamina -= dt * 1.2;
    if (fight.tension < 6) fight.slackTime += dt;
    else fight.slackTime = Math.max(0, fight.slackTime - dt * 2);
  }

  fight.tension = Math.max(0, fight.tension);
  fight.distance = Math.min(fight.distance, fight.startDistance + 26);

  if (fight.tension >= fight.tensionCap) fight.result = 'snapped';
  else if (fight.slackTime > 2.6) fight.result = 'slipped';
  else if (fight.distance <= 1.2) fight.result = 'landed';
  return fight.result;
}

// A simple honest angler for tests and the demo: reel except through surges,
// and never let the line sit slack.
export function autoAngler(fight) {
  if (fight.mood === 'surge') return false;
  if (fight.tension > fight.tensionCap * 0.82) return false;
  return true;
}
