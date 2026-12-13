// main.js — Stillwater Angler: cast, wait, strike, fight, sell, upgrade.
// Wires the lake (fish.js), the duel (fight.js), the season (state.js),
// the painting (render.js) and the interface (ui.js) into one day loop.

import { makeRng } from './rng.js';
import { rollCatch } from './species.js';
import {
  newSeason, phaseOf, gearStats, recordCatch, endDay, buyGear, spotOf,
} from './state.js';
import { makeSchool, stepSchool, newBite, stepBite, strike } from './fish.js';
import { newFight, stepFight } from './fight.js';
import { drawScene, VIEW } from './render.js';
import {
  drawHud, drawCastMeter, drawFightMeter, drawBiteAlert, drawCatchCard,
  drawShop, drawLog, drawDayEnd, drawIntro, drawPause, drawToast,
} from './ui.js';
import { makeInput } from './input.js';
import { ensureAudio, setMuted, isMuted, sfx } from './audio.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = params.get('seed') || 'stillwater';
const rng = makeRng(seed);

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const game = {
  state: newSeason(seed),
  mode: 'intro',       // intro idle charging casting waiting fight catch shop log dayend
  returnMode: 'idle',
  paused: false,
  frozen: false,
  time: 0,
  school: [],
  cast: null,          // { x, y, power } bobber position
  flight: null,        // bobber arc while casting
  bite: null,
  fight: null,
  catchCard: null,
  dayResult: null,
  charge: 0,
  chargeDir: 1,
  lean: 0,
  rodAngle: -0.62,
  rodTip: null,
  particles: [],
  hint: '',
  toast: '',
  toastTime: 0,
  shopRow: 0,
  reelClickAt: 0,
  stats() { return gearStats(this.state); },
  refreshSchool() {
    this.school = makeSchool(rng, spotOf(this.state).depth, phaseOf(this.state.clock));
  },
};
game.refreshSchool();

function say(message) {
  game.toast = message;
  game.toastTime = 2.6;
  if (statusEl) statusEl.textContent = message;
}

function splash(x, count = 14, power = 1) {
  for (let i = 0; i < count; i++) {
    game.particles.push({
      x: x + rng.range(-8, 8),
      y: VIEW.waterY,
      vx: rng.range(-46, 46) * power,
      vy: rng.range(-150, -50) * power,
      r: rng.range(1.6, 3.6),
      life: rng.range(0.4, 0.85),
      maxLife: 0.85,
      color: '#eaf4fa',
    });
  }
}

function advanceClock(amount) {
  game.state.clock = Math.min(1, game.state.clock + amount);
}

function toIdle(hint) {
  game.mode = 'idle';
  game.cast = null;
  game.bite = null;
  game.fight = null;
  game.lean = 0;
  game.hint = hint || 'Hold SPACE to charge your cast · 1/2/3 spot · B shop · L log';
  if (game.state.clock >= 1) finishDay();
}

function finishDay() {
  game.dayResult = endDay(game.state, rng);
  game.mode = 'dayend';
  game.hint = '';
  sfx.dayEnd();
  game.refreshSchool();
}

function startCharge() {
  game.mode = 'charging';
  game.charge = 0;
  game.chargeDir = 1;
  game.hint = 'Release in the white band for the feeding lane!';
}

function throwCast() {
  const stats = game.stats();
  const power = game.charge;
  const targetX = 380 + power * stats.castReach * 800;
  game.flight = {
    t: 0, dur: 0.55 + power * 0.5,
    fromX: game.rodTip ? game.rodTip.tipX : 380,
    fromY: game.rodTip ? game.rodTip.tipY : 300,
    toX: Math.min(1230, targetX),
    power,
  };
  game.mode = 'casting';
  game.hint = '';
  sfx.cast();
  advanceClock(0.012);
}

function landBobber() {
  const { toX, power } = game.flight;
  game.cast = { x: toX, y: VIEW.waterY, power };
  game.flight = null;
  splash(toX, 16, 0.9);
  sfx.splash();
  const sweet = power >= 0.58 && power <= 0.78;
  const stats = game.stats();
  if (sweet) stats.biteSpeed *= 1.5;
  game.bite = newBite(rng, stats, game.state.weather);
  game.sweetSpot = sweet;
  game.mode = 'waiting';
  game.hint = sweet
    ? 'Right in the feeding lane… watch the bobber.'
    : 'Watch the bobber. Nibbles are lies — strike on the plunge!';
}

function hookFish() {
  const spot = spotOf(game.state);
  const stats = game.stats();
  const caught = rollCatch(rng, spot.depth, phaseOf(game.state.clock),
    stats.baitTier + (game.sweetSpot ? 0.6 : 0));
  const distance = Math.max(8, (game.cast.x - 290) / 26);
  game.fight = newFight(caught, stats, distance);
  game.mode = 'fight';
  game.hint = 'Hold SPACE to reel — let go when it bolts!';
  splash(game.cast.x, 26, 1.5);
  sfx.hook();
}

function endFight(result) {
  const caught = game.fight.caught;
  if (result === 'landed') {
    const flags = recordCatch(game.state, caught);
    game.catchCard = { caught, ...flags };
    game.mode = 'catch';
    game.hint = '';
    splash(310, 30, 1.6);
    sfx.splash(true);
    sfx.catchJingle(caught.species.rarity >= 4 || caught.trophy);
    advanceClock(0.02);
  } else if (result === 'snapped') {
    sfx.snap();
    say(`💥 The line snapped! The ${caught.species.name} keeps your lure.`);
    advanceClock(0.014);
    toIdle('A stronger line (B) holds bigger fish. Hold SPACE to cast again.');
  } else {
    sfx.slip();
    say(`The ${caught.species.name} shook the hook loose.`);
    advanceClock(0.014);
    toIdle('Keep some tension on — slack line loses fish. Hold SPACE to cast.');
  }
  game.fight = null;
  game.cast = null;
  game.lean = 0;
}

const input = makeInput(canvas, {
  press() {
    ensureAudio();
    if (game.frozen || game.paused) return;
    if (game.mode === 'intro') { game.mode = 'idle'; toIdle(); sfx.ui(); return; }
    if (game.mode === 'catch') { toIdle(); sfx.ui(); return; }
    if (game.mode === 'dayend') { toIdle(); sfx.ui(); return; }
    if (game.mode === 'idle') startCharge();
    else if (game.mode === 'waiting') {
      const result = strike(game.bite);
      if (result === 'hooked') hookFish();
      else if (result === 'spooked') {
        splash(game.cast.x, 10, 0.7);
        sfx.slip();
        say('Too eager! You struck at a nibble and spooked it.');
        advanceClock(0.01);
        toIdle();
      } else {
        say('Nothing there yet — wait for the plunge.');
      }
    }
  },
  release() {
    if (game.frozen || game.paused) return;
    if (game.mode === 'charging') throwCast();
  },
  key(code) {
    ensureAudio();
    if (game.frozen) return;
    if (code === 'KeyM') {
      setMuted(!isMuted());
      say(isMuted() ? '🔇 Sound off' : '🔊 Sound on');
      return;
    }
    if (code === 'KeyP' || code === 'Escape') {
      if (game.mode === 'shop' || game.mode === 'log') {
        game.mode = game.returnMode;
        if (game.mode === 'idle') toIdle();
      } else if (game.mode !== 'intro') {
        game.paused = !game.paused;
      }
      return;
    }
    if (game.paused) return;
    if (['Digit1', 'Digit2', 'Digit3'].includes(code)
      && (game.mode === 'idle' || game.mode === 'waiting')) {
      const spot = Number(code.slice(-1)) - 1;
      if (spot !== game.state.spot) {
        game.state.spot = spot;
        game.refreshSchool();
        say(`🎣 ${spotOf(game.state).name} — ${spotOf(game.state).blurb}`);
        sfx.ui();
        if (game.mode === 'waiting') toIdle();
      }
      return;
    }
    if (code === 'KeyB' && ['idle', 'dayend', 'shop'].includes(game.mode)) {
      if (game.mode === 'shop') { game.mode = game.returnMode; if (game.mode === 'idle') toIdle(); }
      else { game.returnMode = game.mode; game.mode = 'shop'; }
      sfx.ui();
      return;
    }
    if (code === 'KeyL' && ['idle', 'log'].includes(game.mode)) {
      if (game.mode === 'log') toIdle();
      else { game.returnMode = 'idle'; game.mode = 'log'; }
      sfx.ui();
      return;
    }
    if (game.mode === 'shop') {
      if (code === 'ArrowUp') game.shopRow = (game.shopRow + 2) % 3;
      if (code === 'ArrowDown') game.shopRow = (game.shopRow + 1) % 3;
      if (code === 'Enter') {
        const kind = ['rod', 'line', 'bait'][game.shopRow];
        const result = buyGear(game.state, kind);
        if (result.ok) { sfx.buy(); say(`Bought it! Your ${kind} is now tier ${result.tier + 1}.`); }
        else { sfx.deny(); say(result.why); }
      }
    }
    if (code === 'Enter' && game.mode === 'intro') { toIdle(); }
  },
});

function step(dt) {
  game.time += dt;
  if (game.toastTime > 0) {
    game.toastTime -= dt;
    if (game.toastTime <= 0) game.toast = '';
  }
  // Particles always settle.
  for (const p of game.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 420 * dt;
  }
  game.particles = game.particles.filter((p) => p.life > 0);
  if (game.frozen || game.paused) return;

  stepSchool(game.school, dt, rng, spotOf(game.state).depth,
    phaseOf(game.state.clock), game.time);

  // Rod pose follows the action.
  const targetAngle = game.mode === 'charging' ? -0.62 - game.charge * 0.55
    : game.mode === 'casting' ? -0.15
    : game.mode === 'fight' ? -0.85
    : game.mode === 'waiting' ? -0.5 : -0.62;
  game.rodAngle += (targetAngle - game.rodAngle) * Math.min(1, dt * 7);

  if (game.mode === 'charging') {
    game.charge += game.chargeDir * dt * 1.15;
    if (game.charge >= 1) { game.charge = 1; game.chargeDir = -1; }
    if (game.charge <= 0) { game.charge = 0; game.chargeDir = 1; }
  } else if (game.mode === 'casting') {
    const f = game.flight;
    f.t += dt;
    const t = Math.min(1, f.t / f.dur);
    const x = f.fromX + (f.toX - f.fromX) * t;
    const y = f.fromY + (VIEW.waterY - f.fromY) * t - Math.sin(t * Math.PI) * 150;
    game.cast = { x, y, power: f.power };
    if (t >= 1) landBobber();
  } else if (game.mode === 'waiting') {
    advanceClock(dt * 0.0016);
    const event = stepBite(game.bite, dt, rng);
    if (event === 'nibble') { sfx.plip(); splash(game.cast.x, 5, 0.45); }
    if (event === 'bite') {
      sfx.bite();
      splash(game.cast.x, 20, 1.2);
      game.hint = '';
    }
    if (event === 'gone') {
      say('It took the bait and left. Strike the moment it plunges!');
      advanceClock(0.01);
      toIdle();
    }
    if (game.state.clock >= 1 && game.mode === 'waiting') toIdle();
  } else if (game.mode === 'fight') {
    advanceClock(dt * 0.0012);
    const wasMood = game.fight.mood;
    const result = stepFight(game.fight, dt, input.held, rng);
    if (game.fight && game.fight.mood === 'surge' && wasMood !== 'surge') {
      sfx.surge();
      splash(game.cast.x, 18, 1.3);
    }
    if (game.fight) {
      game.cast.x = 300 + game.fight.distance * 26;
      game.lean = Math.min(1, game.fight.tension / game.fight.tensionCap) * 0.9;
      if (input.held && game.time - game.reelClickAt > 0.09) {
        game.reelClickAt = game.time;
        sfx.reelClick();
      }
    }
    if (result) endFight(result);
  }
}

function draw() {
  ctx.clearRect(0, 0, VIEW.w, VIEW.h);
  drawScene(ctx, game, game.time);
  drawHud(ctx, game);
  if (game.mode === 'charging') drawCastMeter(ctx, game);
  if (game.mode === 'fight' && game.fight) drawFightMeter(ctx, game);
  if (game.mode === 'waiting' && game.bite && game.bite.state === 'bite') {
    drawBiteAlert(ctx, game, game.time);
  }
  if (game.mode === 'catch' && game.catchCard) drawCatchCard(ctx, game);
  if (game.mode === 'shop') drawShop(ctx, game);
  if (game.mode === 'log') drawLog(ctx, game);
  if (game.mode === 'dayend') drawDayEnd(ctx, game);
  if (game.mode === 'intro') drawIntro(ctx, game);
  if (game.paused) drawPause(ctx);
  drawToast(ctx, game);
}

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.w, window.innerHeight / VIEW.h);
  canvas.width = VIEW.w;
  canvas.height = VIEW.h;
  canvas.style.width = `${Math.floor(VIEW.w * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.h * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

const shot = params.get('shot');
if (shot) stageShot(game, shot);
else game.hint = '';

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  step(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
