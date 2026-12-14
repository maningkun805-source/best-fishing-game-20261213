// Interface over the water: the day clock and purse, spot tabs, the cast
// power bar with its sweet spot, the tension gauge, and the panels — title,
// catch card, log-and-shop, day's end, pause and help.

import {
  CREEL_CAPACITY, RARITY, SPECIES, SPOTS, TENSION, UPGRADES, VIEW,
} from './config.js';
import { moodLabel, sweetPower } from './angling.js';
import { logRows, speciesSeen } from './economy.js';
import { drawFish, roundRect } from './render.js';
import { clockLabel, creelValue } from './world.js';

const W = VIEW.width;
const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = '"Segoe UI", system-ui, -apple-system, sans-serif';

export function spotTabRects() {
  return SPOTS.map((_, i) => ({ x: 742 + i * 176, y: 10, w: 166, h: 36 }));
}

export function shopRects() {
  // Sell button + one buy button per upgrade row, inside the shop panel.
  const rects = [{ id: 'sell', x: 706, y: 206, w: 172, h: 42 }];
  UPGRADES.forEach((up, i) => {
    rects.push({ id: `buy-${i}`, index: i, x: 1012, y: 285 + i * 76, w: 118, h: 40 });
  });
  rects.push({ id: 'close', x: 1012, y: 596, w: 118, h: 40 });
  return rects;
}

function panel(ctx, x, y, w, h, alpha = 0.88) {
  ctx.fillStyle = `rgba(13,28,40,${alpha})`;
  roundRect(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,220,150,0.35)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

function coin(ctx, x, y, r = 9) {
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#b8862a';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, r - 2.6, 0, 6.29); ctx.stroke();
  ctx.fillStyle = '#8a6414';
  ctx.font = `bold ${r + 2}px ${SERIF}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('¢', x, y + 0.5);
}

export function drawTopBar(ctx, state) {
  ctx.fillStyle = 'rgba(10,24,36,0.78)';
  ctx.fillRect(0, 0, W, 56);
  ctx.fillStyle = 'rgba(255,220,150,0.25)';
  ctx.fillRect(0, 56, W, 1.6);
  ctx.textBaseline = 'middle';

  // Day + clock with a little sun-arc.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe9b8';
  ctx.font = `bold 21px ${SERIF}`;
  ctx.fillText(`Day ${state.day}`, 20, 29);
  ctx.fillStyle = '#eaf4f6';
  ctx.font = `600 20px ${SANS}`;
  ctx.fillText(clockLabel(state.hour), 104, 29);
  const dayT = Math.max(0, Math.min(1, (state.hour - 6) / 13.5));
  ctx.strokeStyle = 'rgba(255,220,150,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(212, 40, 26, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = '#ffd76e';
  ctx.beginPath();
  ctx.arc(212 - 26 * Math.cos(dayT * Math.PI), 40 - 26 * Math.sin(dayT * Math.PI), 5.4, 0, 6.29);
  ctx.fill();

  // Purse, creel, quota.
  coin(ctx, 268, 28);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe9b8';
  ctx.font = `bold 20px ${SANS}`;
  ctx.fillText(`${state.coins}`, 284, 29);
  ctx.fillStyle = '#cfe3e8';
  ctx.font = `600 17px ${SANS}`;
  const cap = CREEL_CAPACITY[state.gear.creel];
  ctx.fillStyle = '#cfe3e8';
  ctx.font = `600 17px ${SANS}`;
  ctx.fillText(`Creel ${state.creel.length}/${cap} · worth ${creelValue(state)}¢`, 356, 20);
  ctx.fillStyle = state.earnedToday >= state.quota ? '#9fe8ae' : '#ffd9a0';
  ctx.font = `600 15px ${SANS}`;
  ctx.fillText(`Market order ${Math.min(state.earnedToday, state.quota)}/${state.quota}¢${state.earnedToday >= state.quota ? ' ✓' : ''}`, 356, 42);

  // Spot tabs.
  const rects = spotTabRects();
  SPOTS.forEach((spot, i) => {
    const r = rects[i];
    const active = state.spot === i;
    ctx.fillStyle = active ? 'rgba(242,193,78,0.92)' : 'rgba(255,255,255,0.10)';
    roundRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.fillStyle = active ? '#3a2a10' : '#eaf4f6';
    ctx.font = `bold 15.5px ${SANS}`;
    ctx.textAlign = 'center';
    ctx.fillText(`${spot.key} · ${spot.name}`, r.x + r.w / 2, r.y + r.h / 2 + 1);
  });
  ctx.textAlign = 'left';
}

const PROMPTS = {
  idle: 'Move mouse to aim · hold SPACE / mouse to charge the cast · B shop · L log',
  charging: 'Release in the golden zone to land on your marker!',
  casting: '…',
  waiting: 'Watch the bobber. Nibbles are lies — wait for the splash.',
  bite: 'BITE! Strike now — SPACE or click!',
  reeling: 'Hold to reel · ease off when it runs · keep tension in the green',
  caught: 'SPACE / click to cast again',
};

export function drawPrompt(ctx, state) {
  const text = PROMPTS[state.phase];
  if (!text) return;
  ctx.font = `600 18px ${SANS}`;
  const w = ctx.measureText(text).width + 44;
  const x = (W - w) / 2;
  const y = VIEW.height - 52;
  ctx.fillStyle = state.phase === 'bite' ? 'rgba(190,60,40,0.92)' : 'rgba(10,24,36,0.78)';
  roundRect(ctx, x, y, w, 38, 19);
  ctx.fill();
  ctx.fillStyle = '#fff6e0';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const scale = state.phase === 'bite' ? 1 + Math.sin(state.t * 18) * 0.02 : 1;
  ctx.save();
  ctx.translate(W / 2, y + 19);
  ctx.scale(scale, scale);
  ctx.fillText(text, 0, 1);
  ctx.restore();
  ctx.textAlign = 'left';
}

export function drawPowerBar(ctx, state) {
  if (state.phase !== 'charging') return;
  const x = 390;
  const y = 676;
  const w = 500;
  const h = 26;
  panel(ctx, x - 18, y - 40, w + 36, 92, 0.8);
  ctx.fillStyle = '#ffe9b8';
  ctx.font = `bold 16px ${SANS}`;
  ctx.textAlign = 'center';
  ctx.fillText('CAST POWER', W / 2, y - 18);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#5db7e8');
  grad.addColorStop(0.55, '#7fd08a');
  grad.addColorStop(0.85, '#f2c14e');
  grad.addColorStop(1, '#e84c3d');
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.fillStyle = grad;
  roundRect(ctx, x, y, w * state.power, h, 8);
  ctx.fill();
  // Sweet zone for the current aim.
  const sweet = sweetPower(state);
  ctx.strokeStyle = '#ffe28c';
  ctx.lineWidth = 3;
  roundRect(ctx, x + w * Math.max(0, sweet - 0.045), y - 4, w * 0.09, h + 8, 6);
  ctx.stroke();
  ctx.textAlign = 'left';
}

export function drawTension(ctx, state) {
  if (state.phase !== 'reeling' || !state.fight) return;
  const f = state.fight;
  const x = 340;
  const y = 640;
  const w = 600;
  panel(ctx, x - 22, y - 58, w + 44, 128, 0.84);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = f.mood === 'run' ? '#ffb08a' : '#ffe9b8';
  ctx.font = `bold 21px ${SERIF}`;
  ctx.fillText(`${f.species.name} · ${f.kg.toFixed(2)} kg — ${moodLabel(f)}`, W / 2, y - 34);

  // Tension track with green zone and red ends.
  const h = 24;
  ctx.fillStyle = 'rgba(232,76,61,0.75)';
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.fillStyle = 'rgba(242,193,78,0.85)';
  ctx.fillRect(x + w * 0.12, y, w * (TENSION.greenLow / 100 - 0.12), h);
  ctx.fillRect(x + w * (TENSION.greenHigh / 100), y, w * (0.9 - TENSION.greenHigh / 100), h);
  ctx.fillStyle = '#57c46a';
  ctx.fillRect(x + w * (TENSION.greenLow / 100), y, w * ((TENSION.greenHigh - TENSION.greenLow) / 100), h);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = `bold 12px ${SANS}`;
  ctx.fillText('SLACK', x + 34, y + h / 2 + 1);
  ctx.fillText('PERFECT', W / 2, y + h / 2 + 1);
  ctx.fillText('SNAP!', x + w - 36, y + h / 2 + 1);
  const nx = x + w * Math.min(1, f.tension / 100);
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.moveTo(nx, y - 9);
  ctx.lineTo(nx - 8, y - 21);
  ctx.lineTo(nx + 8, y - 21);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(nx - 2, y - 6, 4, h + 12);

  // Distance-to-dock progress.
  const py = y + 36;
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, x, py, w, 13, 6);
  ctx.fill();
  ctx.fillStyle = '#5db7e8';
  roundRect(ctx, x, py, w * Math.min(1, f.progress), 13, 6);
  ctx.fill();
  ctx.fillStyle = '#eaf4f6';
  ctx.font = `600 12.5px ${SANS}`;
  ctx.fillText(`to the dock ${Math.round(Math.min(1, f.progress) * 100)}%`, W / 2, py + 7);
  ctx.textAlign = 'left';
}

export function drawToast(ctx, state) {
  if (!state.toast || state.toast.timer <= 0) return;
  const a = Math.min(1, state.toast.timer / 0.6);
  ctx.font = `bold 21px ${SERIF}`;
  const w = ctx.measureText(state.toast.text).width + 48;
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(10,24,36,0.85)';
  roundRect(ctx, (W - w) / 2, 74, w, 42, 21);
  ctx.fill();
  ctx.fillStyle = state.toast.color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(state.toast.text, W / 2, 96);
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

export function drawTitle(ctx, state) {
  // Banner over the sky so the dock, line and water stay in frame.
  panel(ctx, 250, 74, 780, 158, 0.78);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#ffd76e';
  ctx.font = `bold 72px ${SERIF}`;
  ctx.fillText('GLOAMWATER', W / 2, 152);
  ctx.fillStyle = '#e8f2f4';
  ctx.font = `italic 21px ${SERIF}`;
  ctx.fillText('One lake. One day at a time. Fish it well.', W / 2, 190);
  // How-to card low on the left, over the shallows.
  panel(ctx, 44, 540, 560, 196, 0.84);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe9b8';
  ctx.font = `bold 17px ${SANS}`;
  ctx.fillText('HOW TO FISH', 72, 576);
  ctx.fillStyle = '#eaf4f6';
  ctx.font = `16.5px ${SANS}`;
  const lines = [
    'Aim with the mouse · hold to charge · release in the golden zone.',
    'Read the shadows: where you land is what might bite.',
    'Nibbles lie — strike on the splash. Then hold to reel,',
    'ease off when it runs, keep tension in the green.',
    'Fill the market order, sell the creel, upgrade your tackle.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 72, 606 + i * 26));
  const pulse = 0.72 + Math.sin(state.t * 3.2) * 0.28;
  ctx.fillStyle = `rgba(10,24,36,0.85)`;
  roundRect(ctx, W / 2 - 230, 742, 460, 44, 22);
  ctx.fill();
  ctx.fillStyle = `rgba(255,215,110,${pulse})`;
  ctx.font = `bold 21px ${SERIF}`;
  ctx.textAlign = 'center';
  ctx.fillText('Press ENTER or click to start fishing', W / 2, 771);
  ctx.textAlign = 'left';
}

export function drawCatchCard(ctx, state) {
  if (state.phase !== 'caught' || !state.lastCatch) return;
  const c = state.lastCatch;
  const rar = RARITY[c.species.rarity];
  const x = 340;
  const y = 168;
  const w = 600;
  const h = 404;
  panel(ctx, x, y, w, h, 0.92);
  ctx.strokeStyle = rar.color;
  ctx.lineWidth = 2.6;
  roundRect(ctx, x, y, w, h, 18);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = rar.color;
  ctx.font = `bold 17px ${SANS}`;
  ctx.fillText(`${'★'.repeat(rar.stars)}  ${rar.label.toUpperCase()}  ${'★'.repeat(rar.stars)}`, W / 2, y + 42);
  // The fish, big, still dripping.
  const size = Math.min(300, 150 + c.kg * 34);
  drawFish(ctx, c.species, W / 2, y + 152, size, 1, state.t * 10, { flop: true });
  ctx.fillStyle = '#fff6e0';
  ctx.font = `bold 40px ${SERIF}`;
  ctx.fillText(c.species.name, W / 2, y + 262);
  ctx.fillStyle = '#cfe3e8';
  ctx.font = `italic 16.5px ${SERIF}`;
  ctx.fillText(c.species.blurb, W / 2, y + 290);
  ctx.font = `bold 24px ${SANS}`;
  ctx.fillStyle = '#ffe9b8';
  ctx.fillText(`${c.kg.toFixed(2)} kg`, W / 2 - 108, y + 332);
  coin(ctx, W / 2 + 44, y + 324, 11);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe9b8';
  ctx.font = `bold 24px ${SANS}`;
  ctx.fillText(`${c.coins}`, W / 2 + 62, y + 332);
  ctx.textAlign = 'center';
  const badges = [];
  if (c.isNew) badges.push('NEW SPECIES for the log!');
  else if (c.isBest) badges.push('Your biggest yet!');
  if (c.perfect) badges.push('Perfect hook');
  badges.push(`Creel ${state.creel.length} · worth ${creelValue(state)}¢`);
  ctx.fillStyle = '#9fe8ae';
  ctx.font = `bold 17px ${SANS}`;
  ctx.fillText(badges.join('   ·   '), W / 2, y + 366);
  ctx.textAlign = 'left';
}

export function drawShop(ctx, state) {
  if (state.phase !== 'shop' && state.phase !== 'log') return;
  const x = 120;
  const y = 84;
  const w = 1040;
  const h = 604;
  panel(ctx, x, y, w, h, 0.94);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#ffd76e';
  ctx.font = `bold 34px ${SERIF}`;
  ctx.fillText('The Day\'s Worth', x + 34, y + 52);
  ctx.fillStyle = '#cfe3e8';
  ctx.font = `italic 16.5px ${SERIF}`;
  ctx.fillText(`Catch log & tackle shop · Day ${state.day} · ${clockLabel(state.hour)}`, x + 36, y + 80);

  // Left: the log.
  const rows = logRows(state);
  ctx.font = `bold 14px ${SANS}`;
  ctx.fillStyle = '#8fb4c0';
  ctx.fillText('SPECIES', x + 36, y + 118);
  ctx.fillText('CAUGHT', x + 300, y + 118);
  ctx.fillText('BEST', x + 378, y + 118);
  ctx.fillText('EARNED', x + 452, y + 118);
  rows.forEach((row, i) => {
    const ry = y + 148 + i * 38;
    const seen = row.count > 0;
    if (i % 2 === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.045)';
      roundRect(ctx, x + 26, ry - 24, 520, 34, 8);
      ctx.fill();
    }
    if (seen) drawFish(ctx, row.species, x + 66, ry - 8, 46 / Math.max(1, row.species.len * 0.85), 1, 1.2, {});
    else {
      ctx.fillStyle = 'rgba(160,190,200,0.5)';
      ctx.font = `bold 18px ${SERIF}`;
      ctx.fillText('?', x + 60, ry - 2);
    }
    ctx.fillStyle = seen ? '#eaf4f6' : 'rgba(160,190,200,0.55)';
    ctx.font = `600 16.5px ${SANS}`;
    ctx.fillText(seen ? row.species.name : '— still a rumour —', x + 104, ry - 4);
    ctx.fillStyle = RARITY[row.species.rarity].color;
    ctx.font = `11px ${SANS}`;
    ctx.fillText('★'.repeat(RARITY[row.species.rarity].stars), x + 104, ry + 9);
    ctx.fillStyle = seen ? '#ffe9b8' : 'rgba(160,190,200,0.55)';
    ctx.font = `600 16.5px ${SANS}`;
    ctx.fillText(seen ? `${row.count}` : '0', x + 312, ry - 2);
    ctx.fillText(seen ? `${row.bestKg.toFixed(2)} kg` : '—', x + 378, ry - 2);
    ctx.fillText(seen ? `${row.totalCoins}¢` : '—', x + 452, ry - 2);
  });
  ctx.fillStyle = '#cfe3e8';
  ctx.font = `600 15.5px ${SANS}`;
  ctx.fillText(`Species in the log: ${speciesSeen(state)} of ${SPECIES.length} · lifetime takings ${state.lifetimeCoins}¢`, x + 36, y + 148 + rows.length * 38 + 6);

  // Right: purse, sell, upgrades.
  const rx = x + 586;
  ctx.strokeStyle = 'rgba(255,220,150,0.25)';
  ctx.beginPath();
  ctx.moveTo(rx - 24, y + 104);
  ctx.lineTo(rx - 24, y + h - 30);
  ctx.stroke();
  coin(ctx, rx + 12, y + 44, 12);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe9b8';
  ctx.font = `bold 26px ${SANS}`;
  ctx.fillText(`${state.coins} coins`, rx + 34, y + 53);
  ctx.fillStyle = '#cfe3e8';
  ctx.font = `16px ${SANS}`;
  ctx.fillText(`Creel: ${state.creel.length} fish, worth ${creelValue(state)}¢`, rx, y + 84);
  ctx.fillText(`Market order: ${Math.min(state.earnedToday, state.quota)}/${state.quota}¢${state.earnedToday >= state.quota ? ' — filled ✓' : ''}`, rx, y + 108);

  const rects = shopRects();
  const sell = rects[0];
  const canSell = state.creel.length > 0;
  ctx.fillStyle = canSell ? '#57c46a' : 'rgba(255,255,255,0.14)';
  roundRect(ctx, sell.x, sell.y, sell.w, sell.h, 11);
  ctx.fill();
  ctx.fillStyle = canSell ? '#0e2c16' : 'rgba(220,235,240,0.55)';
  ctx.font = `bold 17px ${SANS}`;
  ctx.textAlign = 'center';
  ctx.fillText(canSell ? `Sell all · ${creelValue(state)}¢` : 'Creel empty', sell.x + sell.w / 2, sell.y + 27);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#8fb4c0';
  ctx.font = `13.5px ${SANS}`;
  ctx.fillText('Selling fills', sell.x + sell.w + 16, sell.y + 18);
  ctx.fillText('the market order.', sell.x + sell.w + 16, sell.y + 36);

  UPGRADES.forEach((up, i) => {
    const ry = 272 + i * 76;
    const tier = state.gear[up.id];
    const maxed = tier >= up.tiers.length - 1;
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    roundRect(ctx, rx - 6, ry, 430, 66, 12);
    ctx.fill();
    ctx.fillStyle = '#8fb4c0';
    ctx.font = `bold 12.5px ${SANS}`;
    ctx.fillText(up.name.toUpperCase(), rx + 8, ry + 19);
    // Tier pips.
    for (let p = 0; p < up.tiers.length; p += 1) {
      ctx.fillStyle = p <= tier ? '#f2c14e' : 'rgba(255,255,255,0.2)';
      ctx.beginPath();
      ctx.arc(rx + 96 + p * 17, ry + 15, 5.4, 0, 6.29);
      ctx.fill();
    }
    ctx.fillStyle = '#eaf4f6';
    ctx.font = `bold 18px ${SANS}`;
    ctx.fillText(up.tiers[tier].name, rx + 8, ry + 42);
    ctx.fillStyle = '#a9c6cf';
    ctx.font = `13.5px ${SANS}`;
    ctx.fillText(maxed ? up.tiers[tier].note : `next: ${up.tiers[tier + 1].name} — ${up.tiers[tier + 1].note}`, rx + 8, ry + 60);
    const btn = rects[1 + i];
    const price = maxed ? 0 : up.tiers[tier + 1].price;
    const afford = !maxed && state.coins >= price;
    ctx.fillStyle = maxed ? 'rgba(255,255,255,0.12)' : afford ? '#f2c14e' : 'rgba(255,255,255,0.16)';
    roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 11);
    ctx.fill();
    ctx.fillStyle = maxed ? 'rgba(220,235,240,0.6)' : afford ? '#3a2a10' : 'rgba(220,235,240,0.6)';
    ctx.font = `bold 16px ${SANS}`;
    ctx.textAlign = 'center';
    ctx.fillText(maxed ? 'Best owned' : `Buy · ${price}¢`, btn.x + btn.w / 2, btn.y + 26);
    ctx.textAlign = 'left';
  });

  const close = rects[rects.length - 1];
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(ctx, close.x, close.y, close.w, close.h, 11);
  ctx.fill();
  ctx.fillStyle = '#eaf4f6';
  ctx.font = `bold 16px ${SANS}`;
  ctx.textAlign = 'center';
  ctx.fillText('Back · B', close.x + close.w / 2, close.y + 26);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#8fb4c0';
  ctx.font = `14px ${SANS}`;
  ctx.fillText('Keys 1–4 buy · S sells · B / Esc returns', rx, 622);
}

export function drawDayEnd(ctx, state) {
  if (state.phase !== 'dayend' || !state.daySummary) return;
  const s = state.daySummary;
  const x = 340;
  const y = 150;
  panel(ctx, x, y, 600, 452, 0.94);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76e';
  ctx.font = `bold 40px ${SERIF}`;
  ctx.fillText(`Day ${s.day} is done`, W / 2, y + 66);
  ctx.fillStyle = '#cfe3e8';
  ctx.font = `italic 17px ${SERIF}`;
  ctx.fillText('The lantern is lit, the creel is sold, the lake keeps its secrets.', W / 2, y + 96);
  ctx.font = `19px ${SANS}`;
  ctx.fillStyle = '#eaf4f6';
  const rows = [
    ['Fish caught', `${s.caught}`],
    ['Sold at dusk', `${s.soldAtDusk}¢`],
    ['Earned today', `${s.earned}¢`],
    ['Market order', `${s.quota}¢ — ${s.metQuota ? 'filled ✓' : 'missed'}`],
    ...(s.bonus ? [['Order bonus', `+${s.bonus}¢`]] : []),
    ['Purse', `${s.coins}¢`],
    ['Species in the log', `${s.speciesSeen} of ${SPECIES.length}`],
  ];
  rows.forEach(([label, value], i) => {
    const ry = y + 148 + i * 36;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#a9c6cf';
    ctx.fillText(label, x + 90, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffe9b8';
    ctx.font = `bold 19px ${SANS}`;
    ctx.fillText(value, x + 510, ry);
    ctx.font = `19px ${SANS}`;
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76e';
  ctx.font = `bold 21px ${SERIF}`;
  ctx.fillText(`ENTER — sleep, then fish Day ${s.day + 1}`, W / 2, y + 148 + rows.length * 36 + 26);
  ctx.textAlign = 'left';
}

export function drawPauseHelp(ctx, state) {
  if (!state.paused && !state.help) return;
  ctx.fillStyle = 'rgba(6,14,24,0.62)';
  ctx.fillRect(0, 0, W, VIEW.height);
  const x = 390;
  const y = 150;
  panel(ctx, x, y, 500, 470, 0.95);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76e';
  ctx.font = `bold 36px ${SERIF}`;
  ctx.fillText(state.help ? 'How to fish' : 'Paused', W / 2, y + 58);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#eaf4f6';
  ctx.font = `17px ${SANS}`;
  const lines = [
    'Mouse aims · hold SPACE / mouse to charge,',
    'release in the golden zone to cast on target.',
    'Nibbles dip the bobber — do not strike.',
    'The splash and shout is the bite: strike fast.',
    'Hold to reel, ease off on a run, keep the',
    'tension needle in the green. Slack loses fish;',
    'a pinned needle snaps the line.',
    '',
    '1 / 2 / 3 — Reed Shallows, Sunken Logs, Deep Hole',
    'B — log & tackle shop    L — log    P — pause',
    'M — mute    R — restart the day    H — this help',
  ];
  lines.forEach((line, i) => ctx.fillText(line, x + 44, y + 104 + i * 29));
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76e';
  ctx.font = `bold 18px ${SERIF}`;
  ctx.fillText(state.help ? 'H or Esc to return' : 'P or Esc to resume', W / 2, y + 432);
  ctx.textAlign = 'left';
}

export function drawHud(ctx, state) {
  if (state.phase !== 'title') drawTopBar(ctx, state);
  else drawTopBar(ctx, state);
  drawPowerBar(ctx, state);
  drawTension(ctx, state);
  drawPrompt(ctx, state);
  drawToast(ctx, state);
  if (state.phase === 'title') drawTitle(ctx, state);
  drawCatchCard(ctx, state);
  drawShop(ctx, state);
  drawDayEnd(ctx, state);
  drawPauseHelp(ctx, state);
}
