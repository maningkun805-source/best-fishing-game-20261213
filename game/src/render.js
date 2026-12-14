// Drawing the lake: sky that runs dawn to dusk, layered hills and pines,
// water you can read fish through, the dock and its angler, a bending rod,
// and every species drawn as itself. Canvas only, no image files.

import { DOCK, SPOTS, VIEW } from './config.js';
import { rodTip } from './angling.js';
import { hash01 } from './random.js';

const W = VIEW.width;
const H = VIEW.height;
const WL = VIEW.waterline;

// Sky/water colour stops across the day: [hour, skyTop, skyLow, waterTop, waterDeep, hill]
const STOPS = [
  [6.0, [58, 62, 112], [244, 164, 120], [64, 110, 138], [18, 44, 66], [44, 62, 78]],
  [8.5, [92, 156, 205], [205, 232, 238], [52, 138, 158], [16, 66, 84], [52, 92, 84]],
  [13.0, [74, 150, 214], [196, 236, 242], [44, 146, 164], [14, 72, 92], [46, 98, 82]],
  [17.0, [96, 120, 186], [250, 196, 120], [58, 128, 150], [18, 58, 82], [52, 80, 74]],
  [19.5, [38, 36, 84], [238, 128, 96], [44, 76, 112], [10, 30, 54], [30, 44, 60]],
];

function lerp(a, b, t) { return a + (b - a) * t; }
function mix(c1, c2, t) {
  return `rgb(${Math.round(lerp(c1[0], c2[0], t))},${Math.round(lerp(c1[1], c2[1], t))},${Math.round(lerp(c1[2], c2[2], t))})`;
}

export function palette(hour) {
  let i = 0;
  while (i < STOPS.length - 2 && hour > STOPS[i + 1][0]) i += 1;
  const a = STOPS[i];
  const b = STOPS[i + 1];
  const t = Math.max(0, Math.min(1, (hour - a[0]) / (b[0] - a[0])));
  return {
    skyTop: mix(a[1], b[1], t), skyLow: mix(a[2], b[2], t),
    waterTop: mix(a[3], b[3], t), waterDeep: mix(a[4], b[4], t),
    hill: mix(a[5], b[5], t),
    dusk: Math.max(0, (hour - 17.4) / 2.1),
    dawn: Math.max(0, 1 - (hour - 6) / 2.2),
  };
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function pine(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - 1.6 * s, y - 8 * s, 3.2 * s, 9 * s);
  for (let i = 0; i < 3; i += 1) {
    const w = (17 - i * 4.4) * s;
    const yy = y - 6 * s - i * 11 * s;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, yy);
    ctx.lineTo(x + w / 2, yy);
    ctx.lineTo(x, yy - 15 * s);
    ctx.closePath();
    ctx.fill();
  }
}

function drawSky(ctx, state, pal) {
  const grad = ctx.createLinearGradient(0, 0, 0, WL);
  grad.addColorStop(0, pal.skyTop);
  grad.addColorStop(1, pal.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, WL + 2);

  // Stars fade in at dusk.
  if (pal.dusk > 0.05) {
    ctx.fillStyle = `rgba(255,250,230,${0.75 * pal.dusk})`;
    for (let i = 0; i < 90; i += 1) {
      const x = hash01(i * 7 + 1) * W;
      const y = hash01(i * 13 + 2) * 250;
      const tw = 0.5 + 0.5 * Math.sin(state.t * 2 + i);
      ctx.globalAlpha = pal.dusk * (0.35 + 0.65 * tw);
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  // Sun travels the arc; the moon takes the late shift.
  const dayT = (state.hour - 6) / 13.5;
  const sunX = 150 + dayT * 980;
  const sunY = WL - 60 - Math.sin(Math.min(1, dayT) * Math.PI) * 265;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 130);
  glow.addColorStop(0, 'rgba(255,226,150,0.85)');
  glow.addColorStop(0.25, 'rgba(255,196,110,0.35)');
  glow.addColorStop(1, 'rgba(255,196,110,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 140, sunY - 140, 280, 280);
  ctx.fillStyle = pal.dusk > 0.55 ? '#ffb37a' : '#ffe9a8';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 27, 0, 6.29);
  ctx.fill();
  if (pal.dusk > 0.25) {
    ctx.fillStyle = `rgba(246,243,225,${Math.min(1, pal.dusk)})`;
    ctx.beginPath();
    ctx.arc(1135, 84, 21, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = pal.skyTop;
    ctx.globalAlpha = Math.min(1, pal.dusk);
    ctx.beginPath();
    ctx.arc(1147, 76, 18, 0, 6.29);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Clouds drift; tinted by the hour.
  ctx.fillStyle = pal.dusk > 0.4 ? 'rgba(255,190,160,0.34)' : 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 7; i += 1) {
    const cx = ((hash01(i * 31 + 4) * 1500 + state.t * (4 + i)) % 1500) - 120;
    const cy = 52 + hash01(i * 17 + 9) * 150;
    const s = 0.7 + hash01(i * 3 + 5) * 0.9;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 62 * s, 17 * s, 0, 0, 6.29);
    ctx.ellipse(cx + 38 * s, cy + 5 * s, 44 * s, 13 * s, 0, 0, 6.29);
    ctx.ellipse(cx - 42 * s, cy + 6 * s, 40 * s, 12 * s, 0, 0, 6.29);
    ctx.fill();
  }

  // Birds cross now and then.
  ctx.strokeStyle = 'rgba(30,40,60,0.65)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i += 1) {
    const bx = ((state.t * 26 + i * 340) % 1500) - 100;
    const by = 96 + i * 26 + Math.sin(state.t * 2 + i * 2) * 7;
    const flap = Math.sin(state.t * 9 + i * 1.7) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 11, by + flap);
    ctx.quadraticCurveTo(bx - 4, by - 4, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 4, bx + 11, by + flap);
    ctx.stroke();
  }
}

function drawHills(ctx, state, pal) {
  // Far ridge.
  ctx.fillStyle = pal.hill;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.moveTo(0, WL);
  for (let x = 0; x <= W; x += 40) {
    ctx.lineTo(x, WL - 128 - Math.sin(x * 0.004 + 1.4) * 58 - hash01(x) * 22);
  }
  ctx.lineTo(W, WL);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
  // Near shore with pines.
  ctx.fillStyle = pal.hill;
  ctx.beginPath();
  ctx.moveTo(0, WL + 4);
  for (let x = 0; x <= W; x += 40) {
    ctx.lineTo(x, WL - 34 - Math.sin(x * 0.006 + 4) * 26 - hash01(x * 3) * 12);
  }
  ctx.lineTo(W, WL + 4);
  ctx.closePath();
  ctx.fill();
  for (let i = 0; i < 46; i += 1) {
    const x = 18 + i * 28 + hash01(i * 11) * 14;
    const y = WL - 30 - Math.sin(x * 0.006 + 4) * 26 - hash01(Math.round(x / 40) * 40 * 3) * 12;
    pine(ctx, x, y + 8, 0.75 + hash01(i * 5) * 0.95, pal.hill);
  }
  // Cabin silhouette on the far shore, window lit at dusk.
  ctx.fillStyle = pal.hill;
  ctx.fillRect(1024, WL - 78, 62, 40);
  ctx.beginPath();
  ctx.moveTo(1016, WL - 78);
  ctx.lineTo(1055, WL - 104);
  ctx.lineTo(1094, WL - 78);
  ctx.closePath();
  ctx.fill();
  if (pal.dusk > 0.15 || pal.dawn > 0.4) {
    ctx.fillStyle = `rgba(255,205,110,${0.35 + 0.65 * Math.max(pal.dusk, pal.dawn)})`;
    ctx.fillRect(1042, WL - 64, 13, 15);
  }
}

function drawWater(ctx, state, pal) {
  const grad = ctx.createLinearGradient(0, WL, 0, H);
  grad.addColorStop(0, pal.waterTop);
  grad.addColorStop(1, pal.waterDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, WL, W, H - WL);
  ctx.fillStyle = SPOTS[state.spot].tint;
  ctx.fillRect(0, WL, W, H - WL);

  // Light shafts under the surface, strongest midday.
  const shaftA = 0.05 * (1 - pal.dusk) * (1 - pal.dawn * 0.5);
  if (shaftA > 0.015) {
    ctx.fillStyle = `rgba(255,246,200,${shaftA})`;
    for (let i = 0; i < 6; i += 1) {
      const x = 380 + i * 150 + Math.sin(state.t * 0.4 + i * 2.1) * 22;
      ctx.beginPath();
      ctx.moveTo(x, WL);
      ctx.lineTo(x + 54, WL);
      ctx.lineTo(x + 130, H);
      ctx.lineTo(x + 30, H);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Lake bed: sand shelf in the shallows, dark drop in the deep hole.
  ctx.fillStyle = state.spot === 2 ? 'rgba(8,20,38,0.55)' : 'rgba(196,178,128,0.30)';
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 46) {
    ctx.lineTo(x, H - 26 - Math.sin(x * 0.01) * 12 - hash01(x * 7) * 14 - (state.spot === 2 ? 0 : 26));
  }
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();

  drawSpotFeatures(ctx, state);

  // Ambient shadows — the fish you can read.
  for (const s of state.shadows) {
    ctx.save();
    ctx.globalAlpha = 0.30 + s.interest * 0.25;
    drawFish(ctx, s.species, s.x, s.y, s.size, s.dir, state.t * 6 + s.phase, { silhouette: true });
    ctx.restore();
  }

  // Surface shimmer and the sun's glitter path.
  ctx.strokeStyle = 'rgba(255,255,255,0.20)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 42; i += 1) {
    const x = hash01(i * 19 + 3) * W;
    const y = WL + 6 + hash01(i * 23 + 8) * 130;
    const w = 16 + hash01(i * 29) * 44;
    const drift = Math.sin(state.t * 1.3 + i * 1.9) * 9;
    ctx.beginPath();
    ctx.moveTo(x + drift, y);
    ctx.lineTo(x + drift + w, y);
    ctx.stroke();
  }
  const dayT = (state.hour - 6) / 13.5;
  const sunX = 150 + dayT * 980;
  ctx.fillStyle = `rgba(255,220,150,${0.08 + 0.13 * Math.max(pal.dawn, pal.dusk)})`;
  for (let i = 0; i < 34; i += 1) {
    const y = WL + 8 + hash01(i * 31 + 6) * 240;
    const spread = 30 + (y - WL) * 0.55;
    const x = sunX + (hash01(i * 37 + 9) - 0.5) * spread * 2 + Math.sin(state.t * 2.2 + i * 2.4) * 7;
    const w = 14 + hash01(i * 41) * 42;
    ctx.fillRect(x - w / 2, y, w, 3);
  }
  // Waterline itself.
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(0, WL - 1, W, 2);
}

function drawSpotFeatures(ctx, state) {
  const t = state.t;
  if (state.spot === 0) {
    // Reed beds left and right of the shallows.
    for (const baseX of [352, 400, 1150, 1206]) {
      for (let i = 0; i < 9; i += 1) {
        const x = baseX + (hash01(baseX + i * 3) - 0.5) * 44;
        const hgt = 120 + hash01(i * 7 + baseX) * 90;
        const sway = Math.sin(t * 1.1 + i * 1.3 + baseX) * 6;
        ctx.strokeStyle = i % 3 ? 'rgba(74,124,74,0.85)' : 'rgba(96,146,84,0.9)';
        ctx.lineWidth = 3.4;
        ctx.beginPath();
        ctx.moveTo(x, WL + 130);
        ctx.quadraticCurveTo(x + sway * 0.4, WL + 20, x + sway, WL + 130 - hgt);
        ctx.stroke();
        if (i % 3 === 0) {
          ctx.fillStyle = '#7a5a34';
          ctx.beginPath();
          ctx.ellipse(x + sway, WL + 122 - hgt, 4.4, 13, sway * 0.02, 0, 6.29);
          ctx.fill();
        }
      }
    }
    // Lily pads.
    for (let i = 0; i < 7; i += 1) {
      const x = 470 + i * 105 + hash01(i * 13) * 40;
      const y = WL + 16 + hash01(i * 17) * 30 + Math.sin(t * 1.4 + i * 2) * 2;
      ctx.fillStyle = 'rgba(66,138,84,0.92)';
      ctx.beginPath();
      ctx.ellipse(x, y, 27, 8.5, 0, 0.35, 6.29 - 0.35);
      ctx.lineTo(x, y);
      ctx.closePath();
      ctx.fill();
      if (i % 3 === 1) {
        ctx.fillStyle = '#f4a9c0';
        for (let p = 0; p < 5; p += 1) {
          ctx.beginPath();
          ctx.ellipse(x + Math.cos(p * 1.26) * 6, y - 5 + Math.sin(p * 1.26) * 3, 5.4, 3.6, p, 0, 6.29);
          ctx.fill();
        }
        ctx.fillStyle = '#ffd76e';
        ctx.beginPath(); ctx.arc(x, y - 5, 3.4, 0, 6.29); ctx.fill();
      }
    }
  } else if (state.spot === 1) {
    // Sunken logs with branches, half in shadow.
    for (const [lx, ly, len, ang] of [[560, 648, 330, 0.06], [930, 712, 380, -0.05], [720, 560, 220, 0.16]]) {
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(ang);
      ctx.fillStyle = 'rgba(62,46,32,0.88)';
      roundRect(ctx, -len / 2, -17, len, 34, 16);
      ctx.fill();
      ctx.fillStyle = 'rgba(96,72,46,0.8)';
      roundRect(ctx, -len / 2, -17, len, 11, 6);
      ctx.fill();
      ctx.strokeStyle = 'rgba(62,46,32,0.9)';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      for (let i = 0; i < 4; i += 1) {
        const bx = -len / 2 + 40 + i * (len / 4);
        ctx.beginPath();
        ctx.moveTo(bx, -10);
        ctx.lineTo(bx + 26 - i * 9, -52 - hash01(i + lx) * 26);
        ctx.stroke();
      }
      ctx.restore();
    }
  } else {
    // The deep hole: rock shelf dropping into black.
    ctx.fillStyle = 'rgba(26,36,54,0.85)';
    ctx.beginPath();
    ctx.moveTo(640, H);
    ctx.lineTo(700, 636);
    ctx.lineTo(880, 600);
    ctx.lineTo(1060, 644);
    ctx.lineTo(1180, H);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(44,58,80,0.9)';
    for (let i = 0; i < 9; i += 1) {
      const x = 700 + i * 56 + hash01(i * 9) * 22;
      const y = 648 + Math.sin(i * 1.4) * 22;
      ctx.beginPath();
      ctx.ellipse(x, y, 34 + hash01(i * 4) * 22, 19, hash01(i) * 0.6, 0, 6.29);
      ctx.fill();
    }
    // Rising bubbles from the dark.
    ctx.strokeStyle = 'rgba(200,230,255,0.5)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 16; i += 1) {
      const bx = 760 + hash01(i * 21) * 330;
      const by = H - ((state.t * (16 + hash01(i) * 22) + i * 47) % 300);
      ctx.beginPath();
      ctx.arc(bx + Math.sin(state.t * 2 + i) * 4, by, 2 + hash01(i * 6) * 3.4, 0, 6.29);
      ctx.stroke();
    }
  }
  // Swaying weed everywhere, sparse.
  ctx.strokeStyle = 'rgba(52,110,84,0.55)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 14; i += 1) {
    const x = 360 + i * 66 + hash01(i * 15) * 26;
    const sway = Math.sin(t * 0.9 + i * 1.8) * 12;
    ctx.beginPath();
    ctx.moveTo(x, H - 18);
    ctx.quadraticCurveTo(x - sway, H - 90, x + sway, H - 150 - hash01(i * 8) * 70);
    ctx.stroke();
  }
}

/**
 * Draw a species as itself. size is body length in px; dir 1 faces right.
 * opts: silhouette (shadow), flop (tail-beat amount), alpha handled outside.
 */
export function drawFish(ctx, sp, x, y, size, dir, phase, opts = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  const L = size * sp.len;
  const Hh = size * sp.tall;
  const wag = Math.sin(phase) * (opts.flop ? 0.34 : 0.14);
  const body = opts.silhouette ? '#0d2c3e' : sp.body;
  const belly = opts.silhouette ? '#0d2c3e' : sp.belly;
  const fin = opts.silhouette ? '#0d2c3e' : sp.fin;

  if (sp.pattern === 'boot' && !opts.silhouette) {
    ctx.rotate(0.5 + wag * 0.4);
    ctx.fillStyle = '#6b5138';
    roundRect(ctx, -L * 0.16, -Hh * 0.95, L * 0.34, Hh * 1.15, 7);
    ctx.fill();
    roundRect(ctx, -L * 0.16, Hh * 0.02, L * 0.72, Hh * 0.34, 9);
    ctx.fill();
    ctx.fillStyle = '#4a3826';
    ctx.fillRect(-L * 0.16, Hh * 0.3, L * 0.72, Hh * 0.12);
    ctx.restore();
    return;
  }

  if (sp.glow && !opts.silhouette) {
    const glow = ctx.createRadialGradient(L * 0.62, -Hh * 0.9, 2, L * 0.62, -Hh * 0.9, size * 0.9);
    glow.addColorStop(0, 'rgba(255,224,140,0.75)');
    glow.addColorStop(1, 'rgba(255,224,140,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-size, -size * 1.4, size * 2.4, size * 2.6);
  }

  // Tail.
  ctx.fillStyle = fin;
  ctx.save();
  ctx.translate(-L * 0.46, 0);
  ctx.rotate(wag);
  ctx.beginPath();
  if (sp.tail === 'fork') {
    ctx.moveTo(0, 0);
    ctx.lineTo(-L * 0.3, -Hh * 0.62);
    ctx.lineTo(-L * 0.2, 0);
    ctx.lineTo(-L * 0.3, Hh * 0.62);
  } else if (sp.tail === 'ribbon') {
    ctx.moveTo(0, -Hh * 0.3);
    ctx.quadraticCurveTo(-L * 0.34, -Hh * 0.5, -L * 0.42, 0);
    ctx.quadraticCurveTo(-L * 0.34, Hh * 0.5, 0, Hh * 0.3);
  } else {
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-L * 0.32, -Hh * 0.66, -L * 0.3, 0);
    ctx.quadraticCurveTo(-L * 0.32, Hh * 0.66, 0, 0);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Body.
  const grad = ctx.createLinearGradient(0, -Hh / 2, 0, Hh / 2);
  grad.addColorStop(0, body);
  grad.addColorStop(0.62, body);
  grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  if (sp.glass && !opts.silhouette) ctx.globalAlpha *= 0.72;
  ctx.beginPath();
  ctx.moveTo(L * 0.52, 0);
  ctx.bezierCurveTo(L * 0.3, -Hh * 0.58, -L * 0.24, -Hh * 0.56, -L * 0.48, -Hh * 0.1);
  ctx.bezierCurveTo(-L * 0.5, Hh * 0.2, -L * 0.2, Hh * 0.56, L * 0.26, Hh * 0.52);
  ctx.bezierCurveTo(L * 0.42, Hh * 0.4, L * 0.52, Hh * 0.16, L * 0.52, 0);
  ctx.closePath();
  ctx.fill();

  // Pattern, clipped to the body.
  if (!opts.silhouette && sp.pattern !== 'plain') {
    ctx.save();
    ctx.clip();
    if (sp.pattern === 'stripes') {
      ctx.fillStyle = 'rgba(70,32,14,0.55)';
      for (let i = 0; i < 5; i += 1) {
        ctx.save();
        ctx.translate(L * (0.3 - i * 0.17), 0);
        ctx.rotate(0.22);
        ctx.fillRect(-L * 0.035, -Hh * 0.62, L * 0.07, Hh * 1.24);
        ctx.restore();
      }
    } else if (sp.pattern === 'spots') {
      ctx.fillStyle = 'rgba(240,240,255,0.5)';
      for (let i = 0; i < 16; i += 1) {
        const sx = L * (0.38 - hash01(i * 7 + 2) * 0.8);
        const sy = (hash01(i * 11 + 5) - 0.5) * Hh * 0.8;
        ctx.beginPath();
        ctx.arc(sx, sy, size * 0.045 + hash01(i * 3) * size * 0.03, 0, 6.29);
        ctx.fill();
      }
    } else if (sp.pattern === 'scales') {
      ctx.strokeStyle = 'rgba(90,58,16,0.35)';
      ctx.lineWidth = Math.max(1, size * 0.02);
      for (let r = 0; r < 4; r += 1) {
        for (let c = 0; c < 7; c += 1) {
          ctx.beginPath();
          ctx.arc(L * (0.36 - c * 0.13) + (r % 2) * size * 0.05, -Hh * 0.3 + r * Hh * 0.2, size * 0.075, 0.2, 2.9);
          ctx.stroke();
        }
      }
    } else if (sp.pattern === 'glowspots') {
      ctx.fillStyle = 'rgba(150,225,255,0.9)';
      for (let i = 0; i < 9; i += 1) {
        ctx.beginPath();
        ctx.arc(L * (0.34 - i * 0.1), Hh * 0.16 + Math.sin(i * 1.4) * Hh * 0.08, size * 0.035, 0, 6.29);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // Dorsal + pectoral fins.
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(L * 0.16, -Hh * 0.44);
  ctx.quadraticCurveTo(-L * 0.05, -Hh * 0.74, -L * 0.3, -Hh * 0.4);
  ctx.quadraticCurveTo(-L * 0.05, -Hh * 0.34, L * 0.16, -Hh * 0.44);
  ctx.fill();
  ctx.save();
  ctx.translate(L * 0.18, Hh * 0.24);
  ctx.rotate(0.7 + wag * 0.8);
  ctx.beginPath();
  ctx.ellipse(0, size * 0.09, size * 0.05, size * 0.13, 0, 0, 6.29);
  ctx.fill();
  ctx.restore();

  if (opts.silhouette) { ctx.restore(); return; }

  // Gill, eye, mouth.
  ctx.strokeStyle = 'rgba(20,30,40,0.35)';
  ctx.lineWidth = Math.max(1.2, size * 0.022);
  ctx.beginPath();
  ctx.arc(L * 0.3, 0, Hh * 0.34, -1.15, 1.15);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(L * 0.38, -Hh * 0.14, Math.min(9, size * 0.055), 0, 6.29); ctx.fill();
  ctx.fillStyle = '#16222e';
  ctx.beginPath(); ctx.arc(L * 0.4, -Hh * 0.14, Math.min(5, size * 0.03), 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(20,30,40,0.55)';
  ctx.beginPath();
  ctx.arc(L * 0.5, Hh * 0.08, size * 0.05, 2.6, 4.4);
  ctx.stroke();
  if (sp.teeth) {
    ctx.fillStyle = '#f4f6ee';
    for (let i = 0; i < 5; i += 1) {
      const tx = L * (0.52 - i * 0.045);
      ctx.beginPath();
      ctx.moveTo(tx, Hh * 0.05);
      ctx.lineTo(tx - size * 0.018, Hh * 0.05 + size * 0.055);
      ctx.lineTo(tx - size * 0.04, Hh * 0.05);
      ctx.closePath();
      ctx.fill();
    }
  }
  if (sp.whiskers) {
    ctx.strokeStyle = 'rgba(230,238,220,0.85)';
    ctx.lineWidth = Math.max(1.2, size * 0.02);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(L * 0.5, Hh * 0.06 * s);
      ctx.quadraticCurveTo(L * 0.72, Hh * 0.3 * s + wag * size * 0.1, L * 0.62, Hh * 0.62 * s);
      ctx.stroke();
    }
  }
  if (sp.glow) {
    // The lantern stalk.
    ctx.strokeStyle = '#22355c';
    ctx.lineWidth = Math.max(1.6, size * 0.03);
    ctx.beginPath();
    ctx.moveTo(L * 0.34, -Hh * 0.42);
    ctx.quadraticCurveTo(L * 0.52, -Hh * 1.05, L * 0.66, -Hh * 0.88);
    ctx.stroke();
    ctx.fillStyle = '#ffe28c';
    ctx.beginPath(); ctx.arc(L * 0.66, -Hh * 0.88, size * 0.085, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#fff6d8';
    ctx.beginPath(); ctx.arc(L * 0.66, -Hh * 0.88, size * 0.045, 0, 6.29); ctx.fill();
  }
  ctx.restore();
}

function drawDockAndAngler(ctx, state, pal) {
  const deckY = DOCK.deckY;
  // Posts into the water.
  ctx.fillStyle = '#4c3826';
  for (const px of [36, 150, 268, 338]) ctx.fillRect(px, deckY, 15, 150);
  // Deck planks.
  for (let i = 0; i < 9; i += 1) {
    ctx.fillStyle = i % 2 ? '#7d5c3a' : '#8a6844';
    ctx.fillRect(i * 42, deckY - 13, 40, 15);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(0, deckY + 2, 378, 5);
  // Creel basket + bucket + tackle box on the deck.
  ctx.fillStyle = '#a87f4a';
  ctx.beginPath();
  ctx.moveTo(52, deckY - 13);
  ctx.lineTo(104, deckY - 13);
  ctx.lineTo(96, deckY - 46);
  ctx.lineTo(60, deckY - 46);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,62,30,0.7)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(56 + i * 3, deckY - 22 - i * 9);
    ctx.lineTo(100 - i * 3, deckY - 22 - i * 9);
    ctx.stroke();
  }
  if (state.creel.length > 0) {
    drawFish(ctx, state.creel[state.creel.length - 1].species, 78, deckY - 50, 44, 1, state.t * 9, { flop: true });
  }
  ctx.fillStyle = '#5d707c';
  ctx.beginPath();
  ctx.moveTo(296, deckY - 13);
  ctx.lineTo(332, deckY - 13);
  ctx.lineTo(327, deckY - 42);
  ctx.lineTo(301, deckY - 42);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#31424c';
  roundRect(ctx, 118, deckY - 34, 46, 21, 4);
  ctx.fill();
  ctx.fillStyle = '#c8a24a';
  ctx.fillRect(118, deckY - 27, 46, 4);

  // Lantern post at the dock end — lit as the light fails.
  ctx.fillStyle = '#3d2d1e';
  ctx.fillRect(356, deckY - 128, 7, 128);
  ctx.fillRect(356, deckY - 128, 30, 6);
  const lit = Math.max(pal.dusk, pal.dawn * 0.8);
  if (lit > 0.05) {
    const glow = ctx.createRadialGradient(384, deckY - 104, 3, 384, deckY - 104, 92);
    glow.addColorStop(0, `rgba(255,206,110,${0.55 * lit})`);
    glow.addColorStop(1, 'rgba(255,206,110,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(292, deckY - 196, 184, 184);
  }
  ctx.strokeStyle = '#2c2116';
  ctx.lineWidth = 2.4;
  ctx.strokeRect(374, deckY - 120, 20, 30);
  ctx.fillStyle = lit > 0.05 ? '#ffd98a' : 'rgba(220,230,235,0.5)';
  ctx.fillRect(377, deckY - 116, 14, 22);

  drawAngler(ctx, state);
}

function drawAngler(ctx, state) {
  const x = DOCK.anglerX;
  const feet = DOCK.deckY - 13;
  const tip = rodTip(state);
  const lean = state.phase === 'reeling' ? -7 : state.phase === 'charging' ? 5 : 0;
  const bob = Math.sin(state.t * 1.6) * 1.6;
  const hipY = feet - 58 + bob;
  const shoulderX = x + 6 + lean;
  const shoulderY = hipY - 52;

  ctx.lineCap = 'round';
  // Legs and boots.
  ctx.strokeStyle = '#3c4a56';
  ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(x, hipY); ctx.lineTo(x - 13, feet - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 4, hipY); ctx.lineTo(x + 19, feet - 4); ctx.stroke();
  ctx.fillStyle = '#2e2419';
  ctx.fillRect(x - 24, feet - 7, 22, 8);
  ctx.fillRect(x + 10, feet - 7, 23, 8);
  // Coat.
  ctx.fillStyle = '#b4552f';
  ctx.beginPath();
  ctx.moveTo(shoulderX - 17, shoulderY);
  ctx.quadraticCurveTo(shoulderX + 20, shoulderY + 4, shoulderX + 15, hipY + 16);
  ctx.lineTo(shoulderX - 15, hipY + 16);
  ctx.quadraticCurveTo(shoulderX - 20, shoulderY + 22, shoulderX - 17, shoulderY);
  ctx.fill();
  ctx.fillStyle = '#96431f';
  ctx.fillRect(shoulderX - 15, hipY + 6, 30, 9);
  // Scarf.
  ctx.fillStyle = '#e8c95c';
  ctx.beginPath();
  ctx.ellipse(shoulderX + 2, shoulderY + 3, 13, 6, 0.25, 0, 6.29);
  ctx.fill();
  const scarfWave = Math.sin(state.t * 2.6) * 5;
  ctx.beginPath();
  ctx.moveTo(shoulderX - 8, shoulderY + 4);
  ctx.quadraticCurveTo(shoulderX - 30, shoulderY + 12 + scarfWave, shoulderX - 38, shoulderY + 30 + scarfWave);
  ctx.lineTo(shoulderX - 26, shoulderY + 34 + scarfWave);
  ctx.quadraticCurveTo(shoulderX - 18, shoulderY + 16, shoulderX - 4, shoulderY + 10);
  ctx.fill();
  // Head and hat.
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(shoulderX + 5, shoulderY - 17, 14.5, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#5d4630';
  ctx.beginPath(); ctx.arc(shoulderX + 3, shoulderY - 22, 14.5, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.fillStyle = '#486b4f';
  ctx.beginPath(); ctx.ellipse(shoulderX + 5, shoulderY - 27, 23, 5.5, -0.06, 0, 6.29); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(shoulderX - 9, shoulderY - 27);
  ctx.quadraticCurveTo(shoulderX + 5, shoulderY - 48, shoulderX + 19, shoulderY - 27);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#31493a';
  ctx.fillRect(shoulderX - 9, shoulderY - 31, 28, 5);
  // Eye.
  ctx.fillStyle = '#26303a';
  ctx.beginPath(); ctx.arc(shoulderX + 13, shoulderY - 16, 2.1, 0, 6.29); ctx.fill();

  // Arms to the rod grip; the far arm cranks the reel while reeling.
  const gripX = DOCK.rodBaseX;
  const gripY = DOCK.rodBaseY + bob;
  ctx.strokeStyle = '#a34c28';
  ctx.lineWidth = 10.5;
  ctx.beginPath();
  ctx.moveTo(shoulderX + 8, shoulderY + 10);
  ctx.quadraticCurveTo(shoulderX + 30, shoulderY + 30, gripX, gripY);
  ctx.stroke();
  const crank = state.phase === 'reeling' ? Math.sin(state.t * 13) * 8 : 0;
  ctx.strokeStyle = '#96431f';
  ctx.beginPath();
  ctx.moveTo(shoulderX + 2, shoulderY + 14);
  ctx.quadraticCurveTo(shoulderX + 24, shoulderY + 42, gripX - 6, gripY + 17 + crank * 0.4);
  ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(gripX, gripY, 6, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(gripX - 6, gripY + 17 + crank * 0.4, 5.4, 0, 6.29); ctx.fill();

  // Rod: a tapered curve that bends with the fight.
  ctx.strokeStyle = '#4a3421';
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.moveTo(gripX - 16, gripY + 13);
  ctx.quadraticCurveTo(
    gripX + 74 - tip.bend * 18, gripY - 74 + tip.bend * 20,
    tip.x, tip.y + bob,
  );
  ctx.stroke();
  ctx.strokeStyle = 'rgba(120,88,52,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(gripX + 30, gripY - 26);
  ctx.quadraticCurveTo(gripX + 92 - tip.bend * 18, gripY - 80 + tip.bend * 22, tip.x, tip.y + bob);
  ctx.stroke();
  // Reel.
  ctx.fillStyle = '#8b98a2';
  ctx.beginPath(); ctx.arc(gripX - 2, gripY + 15, 8.5, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#5d6a72';
  ctx.beginPath(); ctx.arc(gripX - 2, gripY + 15, 4.4, 0, 6.29); ctx.fill();
}

function drawLineAndBobber(ctx, state) {
  const tip = rodTip(state);
  const bob = Math.sin(state.t * 1.6) * 1.6;
  let end = null;
  if (state.phase === 'reeling' && state.fight) {
    end = { x: state.fight.fishX - 8, y: state.fight.fishY - 6 };
  } else if (state.bobber) {
    end = { x: state.bobber.x, y: state.bobber.y };
  }
  if (!end) return;
  const taut = state.phase === 'reeling' ? state.fight.tension / 100 : 0.25;
  const sag = (1 - taut) * 46;
  ctx.strokeStyle = state.phase === 'reeling' && state.fight.tension > 84
    ? 'rgba(255,170,140,0.95)' : 'rgba(240,246,248,0.85)';
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y + bob);
  ctx.quadraticCurveTo((tip.x + end.x) / 2, Math.max(tip.y, end.y) + sag - 30, end.x, end.y);
  ctx.stroke();

  if (state.bobber && state.phase !== 'reeling') {
    const b = state.bobber;
    const dipY = b.landed ? b.dip * 7 + Math.sin(state.t * 2.4) * 1.8 : 0;
    ctx.save();
    ctx.translate(b.x, b.y + dipY);
    ctx.rotate(b.landed ? Math.sin(state.t * 2.1) * 0.14 : state.t * 4);
    ctx.fillStyle = '#e84c3d';
    ctx.beginPath(); ctx.arc(0, 0, 8.5, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#f6f2e8';
    ctx.beginPath(); ctx.arc(0, 0, 8.5, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#31424c';
    ctx.fillRect(-1.4, -17, 2.8, 9);
    ctx.fillStyle = '#ffd76e';
    ctx.beginPath(); ctx.arc(0, -18, 3.2, 0, 6.29); ctx.fill();
    ctx.restore();
  }
}

function drawEffects(ctx, state, pal) {
  // Ripples.
  for (const r of state.ripples) {
    ctx.strokeStyle = `rgba(235,248,255,${Math.max(0, r.a) * 0.75})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, WL + 3, r.r * 1.7, r.r * 0.34, 0, 0, 6.29);
    ctx.stroke();
  }
  // Splash droplets.
  ctx.fillStyle = 'rgba(225,244,255,0.9)';
  for (const p of state.splashes) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, 6.29);
    ctx.fill();
  }
  // Jumping fish.
  for (const j of state.jumpers) {
    const t = j.t / j.dur;
    const x = j.x + j.dir * t * 90;
    const y = WL - Math.sin(t * Math.PI) * j.h;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(j.dir * (t - 0.5) * 1.5);
    drawFish(ctx, j.species, 0, 0, 62, j.dir, state.t * 14, { flop: true });
    ctx.restore();
  }
  // The hooked fish, thrashing at the surface.
  if (state.phase === 'reeling' && state.fight) {
    const f = state.fight;
    const size = 74 + f.species.fight * 46;
    ctx.save();
    ctx.translate(f.fishX, f.fishY);
    ctx.rotate(Math.sin(state.t * 8) * 0.16 - 0.1);
    drawFish(ctx, f.species, 0, 0, size, -1, state.t * 16, { flop: true });
    ctx.restore();
  }
  // Fireflies as dusk settles.
  if (pal.dusk > 0.12) {
    for (const f of state.fireflies) {
      const a = pal.dusk * (0.35 + 0.65 * Math.abs(Math.sin(f.p * 2.2)));
      ctx.fillStyle = `rgba(255,232,150,${a})`;
      ctx.beginPath();
      ctx.arc(f.x, f.y, 2.4, 0, 6.29);
      ctx.fill();
    }
  }
}

function drawAim(ctx, state) {
  if (state.phase !== 'idle' && state.phase !== 'charging') return;
  const x = state.aimX;
  const pulse = 1 + Math.sin(state.t * 4) * 0.08;
  ctx.strokeStyle = 'rgba(255,240,190,0.9)';
  ctx.lineWidth = 2.2;
  ctx.setLineDash([7, 6]);
  ctx.beginPath();
  ctx.ellipse(x, WL + 4, 44 * pulse, 10 * pulse, 0, 0, 6.29);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(255,240,190,0.95)';
  ctx.beginPath();
  ctx.moveTo(x, WL - 26 - Math.sin(state.t * 4) * 3);
  ctx.lineTo(x - 7, WL - 38 - Math.sin(state.t * 4) * 3);
  ctx.lineTo(x + 7, WL - 38 - Math.sin(state.t * 4) * 3);
  ctx.closePath();
  ctx.fill();
}

/** The full scene, before HUD and panels. */
export function drawScene(ctx, state) {
  const pal = palette(state.hour);
  drawSky(ctx, state, pal);
  drawHills(ctx, state, pal);
  drawWater(ctx, state, pal);
  drawDockAndAngler(ctx, state, pal);
  drawAim(ctx, state);
  drawLineAndBobber(ctx, state);
  drawEffects(ctx, state, pal);
  // Gentle vignette to seat the frame.
  const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  vig.addColorStop(0, 'rgba(6,14,24,0)');
  vig.addColorStop(1, 'rgba(6,14,24,0.30)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);
}
