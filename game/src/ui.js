// ui.js — the interface that stays out of the water: a slim HUD along the
// top, the cast and tension meters, and the cards for a catch, the shop,
// the collection log and the end of the day. All drawn on the canvas so a
// screenshot shows the whole game.

import { drawFish } from './art.js';
import { SPECIES, SPOTS, rarityStars } from './species.js';
import { GEAR, phaseOf, clockLabel, creelValue, logProgress } from './state.js';

const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

function panel(ctx, x, y, w, h, r = 16) {
  ctx.save();
  ctx.fillStyle = 'rgba(16,28,36,0.86)';
  ctx.strokeStyle = 'rgba(240,220,180,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function text(ctx, str, x, y, size, color = '#f4ecd8', align = 'left', weight = '600') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function drawHud(ctx, game) {
  const s = game.state;
  panel(ctx, 14, 12, 1252, 54, 14);
  text(ctx, 'Stillwater Angler', 32, 40, 24, '#ffd9a0', 'left', '800');
  text(ctx, `Day ${s.day} · ${clockLabel(s.clock)} · ${phaseOf(s.clock)}`, 300, 40, 19);
  // Clock arc.
  ctx.strokeStyle = 'rgba(244,236,216,0.35)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(560, 39, 17, Math.PI * 0.75, Math.PI * 2.25);
  ctx.stroke();
  ctx.strokeStyle = '#ffd94e';
  ctx.beginPath();
  ctx.arc(560, 39, 17, Math.PI * 0.75, Math.PI * (0.75 + s.clock * 1.5));
  ctx.stroke();
  const weatherIcon = s.weather === 'rain' ? '🌧 rain' : s.weather === 'breeze' ? '🍃 breeze' : '☀ calm';
  text(ctx, weatherIcon, 592, 40, 18, '#cfe0ea');
  text(ctx, `🪙 ${s.coins}`, 760, 40, 21, '#ffd94e', 'left', '800');
  text(ctx, `🧺 ${s.creel.length} fish · ${creelValue(s)}c`, 880, 40, 19);
  const prog = logProgress(s);
  text(ctx, `📖 ${prog.found}/${prog.total} species`, 1085, 40, 19);
  // Spot tabs.
  SPOTS.forEach((spot, i) => {
    const x = 330 + i * 212, y = 76;
    ctx.fillStyle = i === s.spot ? 'rgba(255,217,160,0.92)' : 'rgba(16,28,36,0.66)';
    ctx.beginPath();
    ctx.roundRect(x, y, 198, 34, 10);
    ctx.fill();
    text(ctx, `${i + 1} · ${spot.name}`, x + 99, y + 18, 17,
      i === s.spot ? '#24313a' : '#e8e2d0', 'center', '700');
  });
  // Context hint along the bottom.
  if (game.hint) {
    panel(ctx, 340, 668, 600, 40, 12);
    text(ctx, game.hint, 640, 689, 18, '#f4ecd8', 'center');
  }
}

export function drawCastMeter(ctx, game) {
  const x = 440, y = 606, w = 400, h = 26;
  panel(ctx, x - 14, y - 38, w + 28, 84, 14);
  text(ctx, 'CAST POWER', x + w / 2, y - 18, 16, '#ffd9a0', 'center', '800');
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7ac74f');
  grad.addColorStop(0.62, '#ffd94e');
  grad.addColorStop(0.88, '#f08a3c');
  grad.addColorStop(1, '#d8483c');
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(x, y, w * game.charge, h, 8);
  ctx.fill();
  // Sweet-spot band: land the bobber in the feeding lane.
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(x + w * 0.58, y - 3, w * 0.2, h + 6);
}

export function drawFightMeter(ctx, game) {
  const fight = game.fight;
  const x = 390, y = 596, w = 500;
  panel(ctx, x - 16, y - 52, w + 32, 118, 14);
  const sp = fight.caught.species;
  text(ctx, `${sp.name} · ${fight.caught.kg.toFixed(2)} kg`, x + w / 2, y - 32, 20, '#ffd9a0', 'center', '800');
  // Tension bar with the danger end marked.
  const frac = Math.min(1, fight.tension / fight.tensionCap);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.roundRect(x, y - 14, w, 22, 7);
  ctx.fill();
  ctx.fillStyle = frac > 0.82 ? '#d8483c' : frac > 0.58 ? '#f08a3c' : '#7ac74f';
  ctx.beginPath();
  ctx.roundRect(x, y - 14, w * frac, 22, 7);
  ctx.fill();
  text(ctx, 'LINE TENSION', x, y + 22, 14, '#cfe0ea');
  if (fight.mood === 'surge-warn') {
    text(ctx, '⚠ IT IS ABOUT TO BOLT — LET GO!', x + w, y + 22, 16, '#ffb070', 'right', '800');
  } else if (fight.mood === 'surge') {
    text(ctx, 'IT BOLTS!', x + w, y + 22, 16, '#ff8a7a', 'right', '800');
  } else if (fight.mood === 'rest') {
    text(ctx, 'It rests — reel now!', x + w, y + 22, 16, '#a8e0a0', 'right', '700');
  }
  // Distance bar: dock on the left, fish marker travelling home.
  const distFrac = Math.max(0, Math.min(1, fight.distance / (fight.startDistance + 10)));
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.roundRect(x, y + 36, w, 12, 6);
  ctx.fill();
  ctx.fillStyle = '#6fb7d8';
  ctx.beginPath();
  ctx.roundRect(x, y + 36, w * (1 - distFrac), 12, 6);
  ctx.fill();
  text(ctx, '🎣', x + w * (1 - distFrac), y + 43, 17, '#fff', 'center');
  text(ctx, `${Math.max(0, fight.distance).toFixed(0)} m out`, x + w, y + 58, 14, '#cfe0ea', 'right');
}

export function drawBiteAlert(ctx, game, time) {
  const pulse = 1 + Math.sin(time * 18) * 0.14;
  ctx.save();
  ctx.translate(game.cast.x, 392);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#d8483c';
  ctx.beginPath();
  ctx.arc(0, 0, 27, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, '!', 0, 2, 36, '#ffffff', 'center', '900');
  ctx.restore();
  text(ctx, 'STRIKE!', game.cast.x, 348, 26, '#ffffff', 'center', '900');
}

export function drawCatchCard(ctx, game) {
  const { caught, isNew, isBest } = game.catchCard;
  const sp = caught.species;
  panel(ctx, 390, 150, 500, 400, 20);
  text(ctx, caught.trophy ? '🏆 TROPHY CATCH!' : 'Caught!', 640, 192, 32, '#ffd9a0', 'center', '900');
  if (isNew) text(ctx, '✦ NEW SPECIES ✦', 640, 226, 19, '#a8e0ff', 'center', '800');
  ctx.save();
  ctx.translate(640, 310);
  drawFish(ctx, sp, 300, game.time * 6);
  ctx.restore();
  text(ctx, sp.name, 640, 402, 30, '#f4ecd8', 'center', '800');
  text(ctx, rarityStars(sp.rarity), 640, 434, 22, '#ffd94e', 'center');
  text(ctx, `${caught.kg.toFixed(2)} kg   ·   worth ${caught.value} coins${isBest ? '   ·   personal best!' : ''}`,
    640, 468, 20, '#cfe0ea', 'center');
  text(ctx, sp.note, 640, 500, 16, '#a8bcc8', 'center', '400');
  text(ctx, 'Press SPACE to keep fishing', 640, 528, 16, '#8fa5b3', 'center');
}

export function drawShop(ctx, game) {
  const s = game.state;
  panel(ctx, 290, 120, 700, 470, 20);
  text(ctx, '🛠 Tackle Shop', 640, 162, 32, '#ffd9a0', 'center', '900');
  text(ctx, `You have 🪙 ${s.coins} coins`, 640, 196, 19, '#ffd94e', 'center', '700');
  const kinds = ['rod', 'line', 'bait'];
  kinds.forEach((kind, row) => {
    const gear = GEAR[kind];
    const tier = s.gear[kind];
    const y = 252 + row * 104;
    const selected = game.shopRow === row;
    ctx.fillStyle = selected ? 'rgba(255,217,160,0.18)' : 'rgba(255,255,255,0.05)';
    ctx.beginPath();
    ctx.roundRect(330, y - 40, 620, 88, 12);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#ffd9a0';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    text(ctx, `${gear.name}: ${gear.tiers[tier]}`, 356, y - 14, 22, '#f4ecd8', 'left', '800');
    text(ctx, '●'.repeat(tier + 1) + '○'.repeat(3 - tier), 356, y + 16, 17, '#ffd94e');
    if (tier < 3) {
      text(ctx, `Next: ${gear.tiers[tier + 1]} — ${gear.blurb[tier + 1]}`, 470, y + 16, 16, '#cfe0ea');
      const price = gear.prices[tier + 1];
      text(ctx, `🪙 ${price}`, 924, y - 14, 22, s.coins >= price ? '#ffd94e' : '#d87a6a', 'right', '800');
    } else {
      text(ctx, 'The best there is.', 470, y + 16, 16, '#a8e0a0');
      text(ctx, 'MAX', 924, y - 14, 20, '#a8e0a0', 'right', '800');
    }
  });
  text(ctx, '↑↓ choose · ENTER buy · B or ESC close', 640, 562, 16, '#8fa5b3', 'center');
}

export function drawLog(ctx, game) {
  const s = game.state;
  panel(ctx, 240, 104, 800, 512, 20);
  const prog = logProgress(s);
  text(ctx, `📖 Collection Log — ${prog.found} of ${prog.total} species`, 640, 146, 29, '#ffd9a0', 'center', '900');
  SPECIES.forEach((sp, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const x = 282 + col * 262, y = 196 + row * 100;
    const entry = s.log[sp.id];
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.beginPath();
    ctx.roundRect(x, y - 38, 246, 88, 12);
    ctx.fill();
    ctx.save();
    ctx.translate(x + 62, y + 2);
    drawFish(ctx, sp, 104, game.time * 4 + i, entry ? 1 : 0.16);
    ctx.restore();
    if (entry) {
      text(ctx, sp.name, x + 128, y - 16, 15, '#f4ecd8', 'left', '800');
      text(ctx, rarityStars(sp.rarity), x + 128, y + 6, 14, '#ffd94e');
      text(ctx, `×${entry.count} · best ${entry.bestKg.toFixed(2)} kg`, x + 128, y + 27, 14, '#cfe0ea');
    } else {
      text(ctx, '???', x + 128, y - 16, 17, '#7a8a96', 'left', '800');
      text(ctx, rarityStars(sp.rarity), x + 128, y + 6, 14, '#5a6a76');
      text(ctx, 'not yet caught', x + 128, y + 27, 14, '#7a8a96');
    }
  });
  text(ctx, 'L or ESC to close', 640, 592, 16, '#8fa5b3', 'center');
}

export function drawDayEnd(ctx, game) {
  const s = game.state;
  const r = game.dayResult;
  panel(ctx, 370, 150, 540, 410, 20);
  text(ctx, '🌙 Day\'s End', 640, 196, 34, '#ffd9a0', 'center', '900');
  text(ctx, `Day ${s.day - 1} on Stillwater Lake`, 640, 234, 19, '#cfe0ea', 'center');
  const lines = [
    [`Fish sold`, `${r.sold}`],
    [`Coins earned`, `🪙 ${r.earned}`],
    [`Purse`, `🪙 ${s.coins}`],
    [`Species in the log`, `${logProgress(s).found} / ${SPECIES.length}`],
    [`Best catch ever`, s.bestCatch
      ? `${s.bestCatch.species.name}, ${s.bestCatch.kg.toFixed(2)} kg` : '—'],
  ];
  lines.forEach(([label, value], i) => {
    const y = 292 + i * 42;
    text(ctx, label, 440, y, 20, '#cfe0ea');
    text(ctx, value, 840, y, 20, '#f4ecd8', 'right', '800');
  });
  text(ctx, 'SPACE for a new dawn · B for the tackle shop', 640, 524, 17, '#8fa5b3', 'center');
}

export function drawIntro(ctx, game) {
  panel(ctx, 300, 108, 680, 504, 22);
  text(ctx, '🎣 Stillwater Angler', 640, 162, 42, '#ffd9a0', 'center', '900');
  text(ctx, 'One lake, twelve species, and a legend named Old Whisker.', 640, 204, 19, '#cfe0ea', 'center');
  const how = [
    ['HOLD SPACE / mouse', 'charge the cast, release to throw'],
    ['Wait for the bobber', 'nibbles are lies — strike on the plunge!'],
    ['HOLD to reel', 'keep tension out of the red'],
    ['LET GO on a surge', 'reeling through a bolt snaps the line'],
    ['1 · 2 · 3', 'change spot: shallows, pier, deep channel'],
    ['B shop · L log', 'better gear, rarer fish, fuller log'],
  ];
  how.forEach(([key, desc], i) => {
    const y = 262 + i * 44;
    text(ctx, key, 356, y, 19, '#ffd94e', 'left', '800');
    text(ctx, desc, 640, y, 18, '#f4ecd8');
  });
  text(ctx, 'Sell your creel each night. Dawn waits for no one.', 640, 540, 17, '#a8bcc8', 'center', '400');
  text(ctx, 'Press SPACE to start Day 1', 640, 578, 21, '#a8e0a0', 'center', '800');
}

export function drawPause(ctx) {
  panel(ctx, 440, 262, 400, 196, 18);
  text(ctx, '⏸ Paused', 640, 322, 34, '#ffd9a0', 'center', '900');
  text(ctx, 'P or ESC to keep fishing', 640, 372, 18, '#cfe0ea', 'center');
  text(ctx, 'M sound on/off', 640, 404, 16, '#8fa5b3', 'center');
}

export function drawToast(ctx, game) {
  if (!game.toast) return;
  const w = Math.max(280, game.toast.length * 11);
  panel(ctx, 640 - w / 2, 128, w, 44, 12);
  text(ctx, game.toast, 640, 151, 19, '#f4ecd8', 'center', '700');
}
