// render.js — painting Stillwater Lake: sky that turns with the clock,
// layered hills, glassy water with fish shadows, the dock and the line.

import { drawFish, drawAngler, drawReeds, drawLilyPad } from './art.js';

export const VIEW = { w: 1280, h: 720, waterY: 452, dockX: 268 };

// Sky palettes keyed by clock: dawn, morning, noon, dusk, night.
const SKIES = [
  { at: 0.0, top: '#3a4a72', mid: '#c97a5e', low: '#f2b879', water: '#2e4a5e', deep: '#16262e', sun: '#ffd9a0' },
  { at: 0.22, top: '#6fa8c8', mid: '#a8cfe0', low: '#e8f0e0', water: '#3d6a7a', deep: '#1c343e', sun: '#fff3c8' },
  { at: 0.5, top: '#5a9fd0', mid: '#9fd0e8', low: '#e6f4ee', water: '#35707f', deep: '#17323c', sun: '#fff8d8' },
  { at: 0.74, top: '#5a5a8a', mid: '#d07a5e', low: '#f4a868', water: '#3a4a66', deep: '#18222e', sun: '#ffb070' },
  { at: 0.92, top: '#141c34', mid: '#26324e', low: '#3a4460', water: '#1c2c3e', deep: '#0c141c', sun: '#e8ecf4' },
  { at: 1.0, top: '#10182c', mid: '#202a44', low: '#323e58', water: '#182636', deep: '#0a121a', sun: '#e8ecf4' },
];

function mix(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const c = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

export function paletteAt(clock) {
  let i = 0;
  while (i < SKIES.length - 2 && clock > SKIES[i + 1].at) i++;
  const a = SKIES[i], b = SKIES[i + 1];
  const t = Math.min(1, Math.max(0, (clock - a.at) / (b.at - a.at)));
  const out = {};
  for (const key of ['top', 'mid', 'low', 'water', 'deep', 'sun']) out[key] = mix(a[key], b[key], t);
  return out;
}

export function drawScene(ctx, game, time) {
  const { w, h, waterY } = VIEW;
  const pal = paletteAt(game.state.clock);
  const night = game.state.clock > 0.84;

  // Sky.
  const sky = ctx.createLinearGradient(0, 0, 0, waterY);
  sky.addColorStop(0, pal.top);
  sky.addColorStop(0.62, pal.mid);
  sky.addColorStop(1, pal.low);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, waterY);

  drawSunMoon(ctx, game.state.clock, pal, night);
  if (night) drawStars(ctx, time);
  drawHills(ctx, pal, night);
  drawClouds(ctx, time, night);

  // Water body.
  const water = ctx.createLinearGradient(0, waterY, 0, h);
  water.addColorStop(0, pal.water);
  water.addColorStop(1, pal.deep);
  ctx.fillStyle = water;
  ctx.fillRect(0, waterY, w, h - waterY);

  // Sun glitter path on the water.
  const sunX = sunPosition(game.state.clock).x;
  ctx.save();
  ctx.globalAlpha = night ? 0.16 : 0.28;
  ctx.fillStyle = pal.sun;
  for (let i = 0; i < 46; i++) {
    const y = waterY + 8 + i * 5.6;
    const spread = 14 + i * 2.6;
    const x = sunX + Math.sin(time * 1.7 + i * 2.3) * spread * 0.5
      + ((i * 67) % 40 - 20);
    ctx.fillRect(x - spread / 2, y, spread * (0.4 + ((i * 31) % 10) / 16), 2.2);
  }
  ctx.restore();

  // Ambient fish shadows under the surface.
  for (const f of game.school) {
    const y = waterY + 26 + f.depth * (h - waterY - 70)
      + Math.sin(time * f.wobble + f.phase) * 5;
    ctx.save();
    ctx.translate(f.x, y);
    if (f.dir < 0) ctx.scale(-1, 1);
    drawFish(ctx, f.species, f.len, f.phase, night ? 0.34 : 0.42);
    ctx.restore();
  }

  drawSurface(ctx, game, time, pal);
  drawDock(ctx, game, time);
  drawLineAndBobber(ctx, game, time);
  drawParticles(ctx, game);
  if (game.state.weather === 'rain') drawRain(ctx, time);
}

function sunPosition(clock) {
  // Arc from east horizon at dawn to west at dusk, then the moon takes over.
  const t = Math.min(1, clock / 0.86);
  return { x: 180 + t * 920, y: 420 - Math.sin(t * Math.PI) * 320 };
}

function drawSunMoon(ctx, clock, pal, night) {
  if (!night) {
    const { x, y } = sunPosition(clock);
    const glow = ctx.createRadialGradient(x, y, 8, x, y, 130);
    glow.addColorStop(0, 'rgba(255,230,170,0.85)');
    glow.addColorStop(1, 'rgba(255,230,170,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 140, y - 140, 280, 280);
    ctx.fillStyle = pal.sun;
    ctx.beginPath();
    ctx.arc(x, y, 34, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const x = 1020, y = 110;
    const glow = ctx.createRadialGradient(x, y, 6, x, y, 90);
    glow.addColorStop(0, 'rgba(210,225,255,0.5)');
    glow.addColorStop(1, 'rgba(210,225,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 100, y - 100, 200, 200);
    ctx.fillStyle = '#eef2fa';
    ctx.beginPath();
    ctx.arc(x, y, 27, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(180,195,220,0.6)';
    for (const [dx, dy, r] of [[-8, -4, 6], [9, 8, 4.5], [4, -13, 3.6]]) {
      ctx.beginPath();
      ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawStars(ctx, time) {
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 90; i++) {
    const x = (i * 173) % 1280;
    const y = (i * 97) % 330;
    const tw = 0.5 + 0.5 * Math.sin(time * 2 + i * 1.7);
    ctx.globalAlpha = 0.35 + tw * 0.6;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;
}

function drawHills(ctx, pal, night) {
  const layers = [
    { base: 392, amp: 66, color: night ? '#232f45' : '#7a9a8a', seed: 3 },
    { base: 424, amp: 48, color: night ? '#1a2538' : '#5d8268', seed: 7 },
    { base: 448, amp: 30, color: night ? '#141e2e' : '#46654e', seed: 11 },
  ];
  for (const layer of layers) {
    ctx.fillStyle = layer.color;
    ctx.beginPath();
    ctx.moveTo(0, VIEW.waterY);
    for (let x = 0; x <= 1280; x += 32) {
      const y = layer.base
        - Math.abs(Math.sin(x * 0.004 + layer.seed)) * layer.amp
        - Math.sin(x * 0.013 + layer.seed * 2) * 9;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(1280, VIEW.waterY);
    ctx.closePath();
    ctx.fill();
  }
  // Pine silhouettes on the near shore.
  ctx.fillStyle = night ? '#0f1826' : '#33503c';
  for (let i = 0; i < 26; i++) {
    const x = 40 + i * 49 + ((i * 37) % 23);
    if (x < 330) continue; // keep the dock clearing open
    const tall = 30 + ((i * 41) % 30);
    const baseY = 450 - Math.abs(Math.sin(x * 0.004 + 11)) * 26;
    ctx.beginPath();
    ctx.moveTo(x, baseY - tall);
    ctx.lineTo(x - 9, baseY);
    ctx.lineTo(x + 9, baseY);
    ctx.closePath();
    ctx.fill();
  }
}

function drawClouds(ctx, time, night) {
  ctx.fillStyle = night ? 'rgba(40,52,78,0.75)' : 'rgba(255,255,255,0.82)';
  for (let i = 0; i < 6; i++) {
    const x = ((i * 263 + time * (4 + i)) % 1450) - 90;
    const y = 52 + (i * 53) % 130;
    const s = 0.7 + (i % 3) * 0.32;
    ctx.beginPath();
    ctx.ellipse(x, y, 58 * s, 17 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 34 * s, y + 4 * s, 42 * s, 13 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 38 * s, y + 5 * s, 38 * s, 12 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSurface(ctx, game, time, pal) {
  const { waterY } = VIEW;
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= 1280; x += 16) {
    const y = waterY + Math.sin(x * 0.02 + time * 1.8) * 2.2;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  // Drifting ripple strokes.
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 22; i++) {
    const x = (i * 211 + time * 9) % 1300;
    const y = waterY + 16 + ((i * 83) % 190);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 26 + (i % 4) * 9, y);
    ctx.stroke();
  }
  // Lily pads near the pier spot, reeds at the shallows.
  drawLilyPad(ctx, 560, waterY + 26, 30, true);
  drawLilyPad(ctx, 640, waterY + 48, 22, false);
  drawLilyPad(ctx, 505, waterY + 62, 18, false);
  drawReeds(ctx, 392, waterY, 12, time, 1);
  drawReeds(ctx, 1210, waterY, 14, time, 5);
  drawReeds(ctx, 330, waterY, 8, time, 9);
}

function drawDock(ctx, game, time) {
  const { waterY, dockX } = VIEW;
  // Posts.
  ctx.fillStyle = '#5d4630';
  for (const x of [70, 170, 252]) ctx.fillRect(x, waterY - 26, 13, 96);
  // Planks.
  for (let i = 0; i < 7; i++) {
    ctx.fillStyle = i % 2 ? '#8a6a48' : '#7d6040';
    ctx.fillRect(18 + i * 38, waterY - 34, 35, 13);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(18, waterY - 23, 266, 3);
  // Bucket and creel basket.
  ctx.fillStyle = '#7a8894';
  ctx.beginPath();
  ctx.moveTo(96, waterY - 34);
  ctx.lineTo(128, waterY - 34);
  ctx.lineTo(123, waterY - 62);
  ctx.lineTo(101, waterY - 62);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a8845a';
  ctx.beginPath();
  ctx.roundRect(140, waterY - 58, 44, 25, 5);
  ctx.fill();
  ctx.strokeStyle = '#7d6040';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(162, waterY - 58, 17, Math.PI, 0);
  ctx.stroke();
  // Lantern that glows after dusk.
  const lampX = 246, lampY = waterY - 78;
  ctx.strokeStyle = '#4a3826';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(lampX, waterY - 30);
  ctx.lineTo(lampX, lampY - 16);
  ctx.stroke();
  if (game.state.clock > 0.66) {
    const glow = ctx.createRadialGradient(lampX, lampY, 2, lampX, lampY, 74);
    glow.addColorStop(0, 'rgba(255,196,110,0.75)');
    glow.addColorStop(1, 'rgba(255,196,110,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lampX - 80, lampY - 80, 160, 160);
  }
  ctx.fillStyle = '#3a3f46';
  ctx.fillRect(lampX - 8, lampY - 13, 16, 22);
  ctx.fillStyle = game.state.clock > 0.66 ? '#ffd9a0' : '#b8c4c8';
  ctx.fillRect(lampX - 5, lampY - 9, 10, 14);

  // The angler and rod; remember the tip for the line.
  const lean = game.lean || 0;
  const tip = drawAngler(ctx, 196, waterY - 34, lean, game.rodAngle, time);
  game.rodTip = tip;
}

function drawLineAndBobber(ctx, game, time) {
  const tip = game.rodTip || { tipX: 380, tipY: 300 };
  const cast = game.cast;
  if (!cast) return;
  const bx = cast.x, by = cast.y;
  // Line with a gentle sag, taut while fighting.
  const taut = game.mode === 'fight';
  const sag = taut ? 6 : 34;
  ctx.strokeStyle = 'rgba(240,246,250,0.75)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(tip.tipX, tip.tipY);
  ctx.quadraticCurveTo((tip.tipX + bx) / 2, (tip.tipY + by) / 2 + sag, bx, by);
  ctx.stroke();

  if (game.mode === 'fight' && game.fight) {
    drawFightingFish(ctx, game, time, bx, by);
    return;
  }
  // Bobber: red over white, dipping with nibbles.
  const dip = game.bite ? game.bite.dip : 0;
  const bobY = by + Math.sin(time * 2.2) * 2.4 + dip * 13;
  ctx.save();
  ctx.translate(bx, bobY);
  ctx.fillStyle = '#f4f1e8';
  ctx.beginPath();
  ctx.arc(0, 0, 8, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = '#d8483c';
  ctx.beginPath();
  ctx.arc(0, 0, 8, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-1.6, -17, 3.2, 10);
  ctx.fillStyle = '#ffd94e';
  ctx.beginPath();
  ctx.arc(0, -18, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Ripple rings around the bobber.
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  for (let i = 0; i < 2; i++) {
    const r = 13 + ((time * 16 + i * 15) % 30);
    ctx.globalAlpha = 0.5 - r / 90;
    ctx.beginPath();
    ctx.ellipse(bx, VIEW.waterY + 3, r, r * 0.24, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawFightingFish(ctx, game, time, bx, by) {
  const fight = game.fight;
  const sp = fight.caught.species;
  const len = 64 + fight.caught.kg * 9;
  const surge = fight.mood === 'surge';
  const warn = fight.mood === 'surge-warn';
  const shake = warn ? Math.sin(time * 42) * 4 : 0;
  const y = Math.min(by + 34, VIEW.waterY + 66) + Math.sin(time * 3.1) * 6;
  ctx.save();
  ctx.translate(bx + shake, y);
  ctx.rotate(surge ? -0.24 : Math.sin(time * 2.4) * 0.1);
  drawFish(ctx, sp, len, time * (surge ? 16 : 8), 0.96);
  ctx.restore();
  // Splash crown when it surges or nears the dock.
  if (surge || fight.distance < 9) {
    ctx.fillStyle = 'rgba(240,248,252,0.9)';
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI - Math.PI;
      const r = 20 + ((i * 37 + Math.floor(time * 9) * 13) % 30);
      ctx.beginPath();
      ctx.arc(bx + Math.cos(a) * r, VIEW.waterY - Math.abs(Math.sin(a)) * r * 0.8, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawParticles(ctx, game) {
  for (const p of game.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawRain(ctx, time) {
  ctx.strokeStyle = 'rgba(200,220,240,0.45)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < 110; i++) {
    const x = (i * 149 + time * 260) % 1320;
    const y = (i * 211 + time * 620) % 720;
    ctx.moveTo(x, y);
    ctx.lineTo(x - 5, y + 17);
  }
  ctx.stroke();
}
