// art.js — every creature and prop drawn by hand on the canvas: fish that
// look like their species, the angler on the dock, reeds and lily pads.

// Draw one fish centred at (0,0), facing +x, `len` pixels nose to tail.
// `swim` is a phase for the tail beat; `alpha` for underwater shadows.
export function drawFish(ctx, sp, len, swim, alpha = 1) {
  const h = len * (sp.id === 'eel' ? 0.16 : sp.id === 'bluegill' || sp.id === 'moonfish' ? 0.52 : 0.34);
  const beat = Math.sin(swim) * len * 0.06;
  ctx.save();
  ctx.globalAlpha = alpha;

  // Tail fin.
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.38, 0);
  ctx.lineTo(-len * 0.58, -h * 0.62 + beat);
  ctx.lineTo(-len * 0.52, beat * 0.4);
  ctx.lineTo(-len * 0.58, h * 0.62 + beat);
  ctx.closePath();
  ctx.fill();

  // Body: a tapered almond, fuller at the head for bass and catfish.
  const headFull = sp.id === 'bass' || sp.id === 'catfish' || sp.id === 'whisker' ? 0.16 : 0.05;
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, sp.body);
  grad.addColorStop(0.55, sp.body);
  grad.addColorStop(1, sp.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);
  ctx.quadraticCurveTo(len * (0.18 + headFull), -h * 0.58, -len * 0.12, -h * 0.42);
  ctx.quadraticCurveTo(-len * 0.4, -h * 0.2, -len * 0.42, 0);
  ctx.quadraticCurveTo(-len * 0.4, h * 0.2, -len * 0.12, h * 0.42);
  ctx.quadraticCurveTo(len * (0.18 + headFull), h * 0.58, len * 0.5, 0);
  ctx.fill();

  // Dorsal fin.
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(len * 0.08, -h * 0.42);
  ctx.quadraticCurveTo(-len * 0.08, -h * 0.78, -len * 0.26, -h * 0.36);
  ctx.closePath();
  ctx.fill();
  // Pectoral fin.
  ctx.beginPath();
  ctx.moveTo(len * 0.18, h * 0.18);
  ctx.quadraticCurveTo(len * 0.02, h * 0.52, -len * 0.1, h * 0.3);
  ctx.closePath();
  ctx.fill();

  drawPattern(ctx, sp, len, h);

  // Gill curve and eye.
  ctx.strokeStyle = 'rgba(20,30,35,0.35)';
  ctx.lineWidth = Math.max(1, len * 0.012);
  ctx.beginPath();
  ctx.arc(len * 0.24, 0, h * 0.34, -1.1, 1.1);
  ctx.stroke();
  ctx.fillStyle = '#10181c';
  ctx.beginPath();
  ctx.arc(len * 0.36, -h * 0.12, Math.max(1.4, len * 0.028), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.arc(len * 0.37, -h * 0.16, Math.max(0.7, len * 0.011), 0, Math.PI * 2);
  ctx.fill();

  // Catfish whiskers.
  if (sp.id === 'catfish' || sp.id === 'whisker') {
    ctx.strokeStyle = 'rgba(230,235,230,0.8)';
    ctx.lineWidth = Math.max(1, len * 0.01);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.48, h * 0.08 * s);
      ctx.quadraticCurveTo(len * 0.66, h * 0.3 * s, len * 0.6, h * 0.62 * s);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawPattern(ctx, sp, len, h) {
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, 0, len * 0.46, h * 0.5, 0, 0, Math.PI * 2);
  ctx.clip();
  if (sp.pattern === 'bars') {
    ctx.fillStyle = 'rgba(25,45,40,0.35)';
    for (let i = 0; i < 5; i++) {
      const x = len * (0.22 - i * 0.14);
      ctx.fillRect(x, -h * 0.55, len * 0.055, h * 1.1);
    }
  } else if (sp.pattern === 'spots') {
    ctx.fillStyle = 'rgba(30,40,45,0.4)';
    for (let i = 0; i < 26; i++) {
      const x = len * (0.4 - ((i * 37) % 80) / 100);
      const y = h * (((i * 53) % 70) / 100 - 0.35);
      ctx.beginPath();
      ctx.arc(x, y, len * 0.016, 0, Math.PI * 2);
      ctx.fill();
    }
    if (sp.id === 'trout') {
      ctx.fillStyle = 'rgba(220,110,130,0.5)';
      ctx.fillRect(-len * 0.45, -h * 0.1, len * 0.9, h * 0.2);
    }
  } else if (sp.pattern === 'stripe') {
    ctx.fillStyle = 'rgba(35,55,35,0.45)';
    ctx.fillRect(-len * 0.45, -h * 0.09, len * 0.95, h * 0.18);
  } else if (sp.pattern === 'scales') {
    ctx.strokeStyle = 'rgba(90,70,35,0.4)';
    ctx.lineWidth = 1.2;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 7; c++) {
        ctx.beginPath();
        ctx.arc(len * (0.3 - c * 0.11), h * (-0.3 + r * 0.2), len * 0.05, 0.2, Math.PI - 0.2);
        ctx.stroke();
      }
    }
  } else if (sp.pattern === 'patches') {
    ctx.fillStyle = 'rgba(255,250,235,0.75)';
    for (const [x, y, r] of [[0.15, -0.15, 0.16], [-0.15, 0.12, 0.13], [0.32, 0.14, 0.1]]) {
      ctx.beginPath();
      ctx.ellipse(len * x, h * y, len * r, h * r * 0.9, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'glow') {
    ctx.fillStyle = sp.id === 'eel' ? 'rgba(255,140,70,0.85)' : 'rgba(190,215,255,0.9)';
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.arc(len * (0.32 - i * 0.11), h * 0.05, len * 0.02, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

// The angler, seated on the dock edge. `lean` -1..1 bends with the fight,
// `rodAngle` is where the rod points, `castT` 0..1 plays the cast swing.
export function drawAngler(ctx, x, y, lean, rodAngle, time) {
  ctx.save();
  ctx.translate(x, y);
  const bob = Math.sin(time * 1.6) * 1.5;
  // Legs dangling off the dock.
  ctx.strokeStyle = '#3a4a5a';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  for (const s of [0, 1]) {
    const swing = Math.sin(time * 1.3 + s * 1.7) * 4;
    ctx.beginPath();
    ctx.moveTo(2 + s * 12, 0);
    ctx.lineTo(16 + s * 12, 4);
    ctx.lineTo(18 + s * 12 + swing, 34);
    ctx.stroke();
  }
  // Torso leaning with the rod.
  ctx.save();
  ctx.rotate(lean * 0.16);
  ctx.translate(0, bob);
  ctx.fillStyle = '#b8543e';
  ctx.beginPath();
  ctx.roundRect(-13, -52, 27, 54, 10);
  ctx.fill();
  ctx.fillStyle = '#8a3d2c';
  ctx.fillRect(-13, -14, 27, 6);
  // Head and hat.
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath();
  ctx.arc(2, -64, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9a84e';
  ctx.beginPath();
  ctx.ellipse(2, -72, 24, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(-10, -86, 24, 15, 6);
  ctx.fill();
  ctx.fillStyle = '#8a5a3a';
  ctx.fillRect(-10, -75, 24, 4);
  // Arm to the rod handle.
  ctx.strokeStyle = '#a34a36';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(6, -42);
  ctx.lineTo(30, -30 + lean * 6);
  ctx.stroke();
  ctx.restore();

  // Rod: a tapered curve from the hands to the tip.
  const hx = 30, hy = -30 + lean * 6 + bob;
  const rodLen = 190;
  const tipX = hx + Math.cos(rodAngle) * rodLen;
  const tipY = hy + Math.sin(rodAngle) * rodLen;
  const bend = lean * 26;
  ctx.strokeStyle = '#5a4632';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(hx - 16, hy + 8);
  ctx.quadraticCurveTo(
    hx + Math.cos(rodAngle) * rodLen * 0.55,
    hy + Math.sin(rodAngle) * rodLen * 0.55 + bend * 0.4,
    tipX, tipY + bend);
  ctx.stroke();
  // Reel.
  ctx.fillStyle = '#c8ccd2';
  ctx.beginPath();
  ctx.arc(hx + 8, hy + 10, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  return { tipX: x + tipX, tipY: y + tipY + bend };
}

export function drawReeds(ctx, x, waterY, count, time, seedOff) {
  ctx.save();
  for (let i = 0; i < count; i++) {
    const rx = x + ((i * 47 + seedOff * 31) % 90) - 45;
    const tall = 52 + ((i * 29 + seedOff * 13) % 44);
    const sway = Math.sin(time * 0.9 + i * 1.3 + seedOff) * 5;
    ctx.strokeStyle = i % 3 ? '#4a7a52' : '#5d8f5e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(rx, waterY + 14);
    ctx.quadraticCurveTo(rx + sway * 0.4, waterY - tall * 0.6, rx + sway, waterY - tall);
    ctx.stroke();
    if (i % 4 === 0) {
      ctx.fillStyle = '#7a5230';
      ctx.beginPath();
      ctx.roundRect(rx + sway - 3, waterY - tall - 16, 6, 20, 3);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawLilyPad(ctx, x, y, r, flower) {
  ctx.save();
  ctx.fillStyle = '#4d8256';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.arc(x, y, r, 0.35, Math.PI * 2 - 0.35);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(30,60,38,0.5)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  if (flower) {
    ctx.fillStyle = '#f2b8c6';
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * 6, y - 4 + Math.sin(a) * 3, 6, 3.4, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#f6d86b';
    ctx.beginPath();
    ctx.arc(x, y - 4, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
