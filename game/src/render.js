// render.js — painting Starweaver's Atlas: a deep-navy atlas page, two threads
// of light across a 5x4 sky, and big illustrated cards readable at a glance.

import { SUITS, ECLIPSE, RIVALS } from './cards.js';
import { COLS, ROWS, TARGET_SCORE, cellXY, threadValue } from './state.js';

export const W = 1280;
export const H = 480;
export const BOARD = { x: 330, y: 84, w: 620, h: 292 };
export const CELL_W = BOARD.w / COLS;
export const CELL_H = BOARD.h / ROWS;
export const BANK_BUTTON = { x: 982, y: 252, w: 266, h: 56 };
export const START_BUTTON = { x: 490, y: 402, w: 300, h: 52 };
export const AGAIN_BUTTON = { x: 490, y: 398, w: 300, h: 52 };

export function cellRect(i) {
  const { x, y } = cellXY(i);
  return { x: BOARD.x + x * CELL_W, y: BOARD.y + y * CELL_H, w: CELL_W, h: CELL_H };
}
export function cellCenter(i) {
  const r = cellRect(i);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}
export function playerCardRect(i, selected) {
  return { x: 348 + i * 120, y: selected ? 378 : 388, w: 112, h: 86 };
}
export function rivalCardRect(i) {
  return { x: 18 + i * 58, y: 196, w: 54, h: 76 };
}
export function rivalChoiceRect(i) {
  return { x: 250 + i * 268, y: 286, w: 252, h: 104 };
}

const GOLD = '#ffd97a';
const SILVER = '#cfdcff';
const INK = '#eef1ff';
const DIM = '#9aa6d8';

// A fixed starfield so every frame (and every screenshot) paints the same sky.
const STARS = [];
{
  let a = 1234567;
  const rnd = () => { a = (a * 1103515245 + 12345) % 2147483648; return a / 2147483648; };
  for (let i = 0; i < 260; i++) STARS.push({ x: rnd() * W, y: rnd() * H, r: 0.6 + rnd() * 1.7, p: rnd() * 6.28 });
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function paintSky(ctx, now, dark = 0) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0a1030');
  g.addColorStop(0.55, '#070b24');
  g.addColorStop(1, '#04061a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // Nebula washes in the suit colours.
  const blobs = [[210, 90, 260, 'rgba(183,155,255,.13)'], [1080, 70, 300, 'rgba(77,216,255,.11)'],
    [640, 470, 380, 'rgba(255,126,176,.09)'], [90, 430, 240, 'rgba(255,201,77,.08)']];
  for (const [x, y, r, c] of blobs) {
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, c); rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (const s of STARS) {
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(now / 1400 + s.p));
    ctx.globalAlpha = tw * (1 - dark * 0.7);
    ctx.fillStyle = '#dfe7ff';
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (dark > 0) { ctx.fillStyle = `rgba(2,3,12,${dark})`; ctx.fillRect(0, 0, W, H); }
}

/** The suit crests: crown, comet, bloom, veil — shape as well as colour. */
export function drawCrest(ctx, shape, cx, cy, size, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  const s = size;
  if (shape === 'crown') {
    ctx.beginPath();
    ctx.moveTo(-s, s * 0.7); ctx.lineTo(-s, -s * 0.5); ctx.lineTo(-s * 0.45, s * 0.05);
    ctx.lineTo(0, -s); ctx.lineTo(s * 0.45, s * 0.05); ctx.lineTo(s, -s * 0.5);
    ctx.lineTo(s, s * 0.7); ctx.closePath(); ctx.fill();
    for (const dx of [-s, 0, s]) { ctx.beginPath(); ctx.arc(dx, dx === 0 ? -s * 1.15 : -s * 0.65, s * 0.22, 0, 6.29); ctx.fill(); }
  } else if (shape === 'comet') {
    ctx.lineWidth = s * 0.28; ctx.lineCap = 'round';
    for (const [dx, dy] of [[-1.15, 0.25], [-1.3, 0.65], [-0.9, 0.95]]) {
      ctx.beginPath(); ctx.moveTo(s * 0.25, -s * 0.35); ctx.lineTo(s * dx, s * dy); ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(s * 0.4, -s * 0.45, s * 0.62, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    ctx.beginPath(); ctx.arc(s * 0.22, -s * 0.62, s * 0.2, 0, 6.29); ctx.fill();
  } else if (shape === 'bloom') {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * s * 0.55, Math.sin(a) * s * 0.55, s * 0.5, s * 0.28, a, 0, 6.29);
      ctx.fill();
    }
    ctx.fillStyle = '#fff3c9';
    ctx.beginPath(); ctx.arc(0, 0, s * 0.34, 0, 6.29); ctx.fill();
  } else if (shape === 'veil') {
    // A crescent moon with silk threads hanging from it — drawn as one path
    // so it never punches a hole in whatever is behind the card.
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.95, Math.PI * 0.35, Math.PI * 1.65, false);
    ctx.quadraticCurveTo(s * -0.32, 0, Math.cos(Math.PI * 0.35) * s * 0.95, Math.sin(Math.PI * 0.35) * s * 0.95);
    ctx.closePath(); ctx.fill();
    ctx.lineWidth = s * 0.16;
    for (const dx of [-0.55, -0.15, 0.25]) {
      ctx.beginPath(); ctx.moveTo(s * dx, s * 0.55);
      ctx.quadraticCurveTo(s * (dx + 0.18), s * 0.95, s * dx, s * 1.3); ctx.stroke();
    }
  } else if (shape === 'eclipse') {
    const rg = ctx.createRadialGradient(0, 0, s * 0.5, 0, 0, s * 1.5);
    rg.addColorStop(0, 'rgba(232,236,255,.95)');
    rg.addColorStop(0.55, 'rgba(160,175,255,.35)');
    rg.addColorStop(1, 'rgba(160,175,255,0)');
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(0, 0, s * 1.5, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#05071a';
    ctx.beginPath(); ctx.arc(0, 0, s * 0.82, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#e8ecff'; ctx.lineWidth = s * 0.1;
    ctx.beginPath(); ctx.arc(0, 0, s * 0.86, 0, 6.29); ctx.stroke();
  }
  ctx.restore();
}

/** One illustrated card, big enough to read across the room. */
export function drawCard(ctx, x, y, w, h, card, opts = {}) {
  const suit = card.kind === 'eclipse' ? ECLIPSE : SUITS[card.suit];
  ctx.save();
  if (opts.glow) { ctx.shadowColor = suit.glow; ctx.shadowBlur = 18; }
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, suit.deep);
  g.addColorStop(0.5, '#101736');
  g.addColorStop(1, '#0a0f2a');
  roundRect(ctx, x, y, w, h, 10);
  ctx.fillStyle = g; ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = opts.selected ? 3.5 : 2;
  ctx.strokeStyle = opts.selected ? '#ffffff' : suit.color;
  ctx.stroke();
  // Inner gilt frame.
  roundRect(ctx, x + 4, y + 4, w - 8, h - 8, 7);
  ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255,217,122,.45)'; ctx.stroke();

  if (card.kind === 'eclipse') {
    drawCrest(ctx, 'eclipse', x + w / 2, y + h * 0.42, Math.min(w, h) * 0.3, suit.color);
    ctx.fillStyle = INK;
    ctx.font = `700 ${Math.max(11, w * 0.16)}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillText('ECLIPSE', x + w / 2, y + h * 0.82);
    if (h > 70) {
      ctx.font = '10px Georgia, serif'; ctx.fillStyle = DIM;
      ctx.fillText('dim a rival star', x + w / 2, y + h * 0.94);
    }
  } else {
    drawCrest(ctx, suit.shape, x + w / 2, y + h * 0.34, Math.min(w, h) * 0.24, suit.color);
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 ${h * 0.34}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.shadowColor = suit.glow; ctx.shadowBlur = 10;
    ctx.fillText(String(card.value), x + w / 2, y + h * 0.78);
    ctx.shadowBlur = 0;
    if (w > 80) {
      ctx.font = 'italic 10.5px Georgia, serif'; ctx.fillStyle = '#cdd6ff';
      ctx.fillText(card.name, x + w / 2, y + h * 0.92);
    }
    ctx.font = `700 ${Math.max(9, w * 0.1)}px Georgia, serif`;
    ctx.fillStyle = suit.color;
    ctx.textAlign = 'left';
    ctx.fillText(suit.name.toUpperCase(), x + 8, y + 16);
  }
  if (card.omen) {
    ctx.fillStyle = '#ffd97a';
    const label = card.omen.label;
    ctx.font = '700 9px Georgia, serif';
    const tw = ctx.measureText(label).width + 10;
    roundRect(ctx, x + w - tw - 5, y + 5, tw, 14, 7);
    ctx.fill();
    ctx.fillStyle = '#3a2a00'; ctx.textAlign = 'center';
    ctx.fillText(label, x + w - tw / 2 - 5, y + 15);
  }
  if (opts.dimmed) {
    ctx.fillStyle = 'rgba(3,4,14,.72)';
    roundRect(ctx, x, y, w, h, 10); ctx.fill();
    drawCrest(ctx, 'eclipse', x + w / 2, y + h / 2, Math.min(w, h) * 0.26, '#aab6e8');
  }
  ctx.restore();
}

function panel(ctx, x, y, w, h) {
  roundRect(ctx, x, y, w, h, 14);
  ctx.fillStyle = 'rgba(13,18,48,.82)'; ctx.fill();
  ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(140,155,230,.4)'; ctx.stroke();
}

function scoreBar(ctx, x, y, w, score, color) {
  roundRect(ctx, x, y, w, 12, 6);
  ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fill();
  const filled = Math.min(1, score / TARGET_SCORE) * w;
  if (filled > 4) {
    roundRect(ctx, x, y, filled, 12, 6);
    ctx.fillStyle = color; ctx.fill();
  }
  ctx.font = '10px Georgia, serif'; ctx.fillStyle = DIM; ctx.textAlign = 'right';
  ctx.fillText(`first to ${TARGET_SCORE}`, x + w, y + 24);
}

function drawThread(ctx, game, sideIndex, now) {
  const side = game.sides[sideIndex];
  const color = sideIndex === 0 ? GOLD : SILVER;
  // Banked constellations: solid, calm, permanent.
  for (const con of side.constellations) {
    if (!con.cells || con.cells.length < 2) continue;
    ctx.save();
    ctx.strokeStyle = color; ctx.globalAlpha = 0.85; ctx.lineWidth = 2.5;
    ctx.shadowColor = color; ctx.shadowBlur = 8;
    ctx.beginPath();
    con.cells.forEach((cell, i) => {
      const c = cellCenter(cell);
      if (i === 0) ctx.moveTo(c.x, c.y); else ctx.lineTo(c.x, c.y);
    });
    ctx.stroke();
    ctx.restore();
  }
  // The live thread: dashed, breathing, still at risk.
  if (side.thread.length >= 2) {
    ctx.save();
    ctx.strokeStyle = color; ctx.lineWidth = 3;
    ctx.setLineDash([9, 7]);
    ctx.lineDashOffset = -now / 40;
    ctx.shadowColor = color; ctx.shadowBlur = 12;
    ctx.beginPath();
    side.thread.forEach((cell, i) => {
      const c = cellCenter(cell);
      if (i === 0) ctx.moveTo(c.x, c.y); else ctx.lineTo(c.x, c.y);
    });
    ctx.stroke();
    ctx.restore();
  }
}

function drawBoard(ctx, game, now, hoverCell) {
  panel(ctx, BOARD.x - 10, BOARD.y - 10, BOARD.w + 20, BOARD.h + 20);
  for (let i = 0; i < COLS * ROWS; i++) {
    const r = cellRect(i);
    roundRect(ctx, r.x + 3, r.y + 3, r.w - 6, r.h - 6, 10);
    ctx.fillStyle = (Math.floor(i / COLS) + (i % COLS)) % 2 ? 'rgba(24,32,78,.55)' : 'rgba(17,23,60,.55)';
    ctx.fill();
    ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(120,135,220,.28)'; ctx.stroke();
    if (!game.sky[i]) {
      ctx.fillStyle = 'rgba(190,200,255,.35)';
      ctx.beginPath(); ctx.arc(r.x + r.w / 2, r.y + r.h / 2, 2.2, 0, 6.29); ctx.fill();
    }
  }
  for (let i = 0; i < COLS * ROWS; i++) {
    const star = game.sky[i];
    if (!star) continue;
    const r = cellRect(i);
    const age = Math.min(1, (now - (star.bornAt || 0)) / 320);
    const pop = 0.7 + 0.3 * (1 - Math.pow(1 - age, 3));
    const w = (r.w - 14) * pop, h = (r.h - 10) * pop;
    drawCard(ctx, r.x + (r.w - w) / 2, r.y + (r.h - h) / 2, w, h, star.card,
      { dimmed: star.dimmed, glow: star.banked });
    // Owner ribbon: gold thread is yours, silver is the rival's.
    ctx.fillStyle = star.owner === 0 ? GOLD : SILVER;
    roundRect(ctx, r.x + 8, r.y + r.h - 11, 34, 5, 2.5); ctx.fill();
    if (star.banked) {
      ctx.font = '700 13px Georgia, serif'; ctx.fillStyle = GOLD; ctx.textAlign = 'right';
      ctx.fillText('★', r.x + r.w - 8, r.y + 18);
    }
  }
  // Threads of light ride OVER the cards so the shapes read at a glance.
  drawThread(ctx, game, 1, now);
  drawThread(ctx, game, 0, now);
  // Cursor / hover ring.
  const focus = hoverCell !== null && hoverCell !== undefined ? hoverCell : game.cursor;
  if (game.screen === 'play' && game.turn === 0 && focus !== null && focus !== undefined) {
    const r = cellRect(focus);
    roundRect(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 11);
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.stroke();
  }
  drawEffects(ctx, game, now);
}

function drawEffects(ctx, game, now) {
  for (const fx of game.effects) {
    const age = (now - fx.at) / 1000;
    if (age < 0 || age > 1.6) continue;
    if (fx.kind === 'bank') {
      const centers = fx.cells.map(cellCenter);
      const cx = centers.reduce((s, c) => s + c.x, 0) / centers.length;
      const cy = centers.reduce((s, c) => s + c.y, 0) / centers.length;
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * Math.PI * 2 + fx.at % 1;
        const d = age * 130;
        ctx.globalAlpha = Math.max(0, 1 - age / 1.2);
        ctx.fillStyle = i % 3 ? GOLD : '#ffffff';
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.7 - age * 26, 2.6 - age, 0, 6.29);
        ctx.fill();
      }
      ctx.globalAlpha = Math.max(0, 1 - age / 1.6);
      ctx.font = '800 30px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillStyle = GOLD;
      ctx.shadowColor = 'rgba(255,201,77,.8)'; ctx.shadowBlur = 16;
      ctx.fillText(`+${fx.points}  ${fx.name}`, cx, cy - 34 - age * 30);
      ctx.shadowBlur = 0; ctx.globalAlpha = 1;
    } else if (fx.kind === 'eclipse') {
      const c = cellCenter(fx.cell);
      const r = 12 + age * 66;
      ctx.globalAlpha = Math.max(0, 0.75 - age * 0.55);
      ctx.fillStyle = '#04050f';
      ctx.beginPath(); ctx.arc(c.x, c.y, r, 0, 6.29); ctx.fill();
      ctx.strokeStyle = '#cfdcff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(c.x, c.y, r, 0, 6.29); ctx.stroke();
      ctx.globalAlpha = 1;
    } else if (fx.kind === 'place') {
      const c = cellCenter(fx.cell);
      ctx.globalAlpha = Math.max(0, 0.8 - age * 1.4);
      ctx.strokeStyle = fx.owner === 0 ? GOLD : SILVER; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(c.x, c.y, 14 + age * 52, 0, 6.29); ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
}

function drawSidePanels(ctx, game, now) {
  const [you, rival] = game.sides;
  ctx.textAlign = 'left';
  // Left: the rival, their score, and their face-up hand.
  panel(ctx, 12, 12, 300, 456);
  drawCrest(ctx, 'veil', 50, 54, 22, game.rival.color);
  ctx.textAlign = 'left'; ctx.fillStyle = INK;
  ctx.font = '800 19px Georgia, serif';
  ctx.fillText(game.rival.name, 92, 50);
  ctx.font = 'italic 12.5px Georgia, serif'; ctx.fillStyle = DIM;
  ctx.fillText(game.rival.title, 92, 70);
  ctx.font = '800 44px Georgia, serif'; ctx.fillStyle = SILVER;
  ctx.fillText(String(rival.score), 24, 128);
  ctx.font = '12px Georgia, serif'; ctx.fillStyle = DIM;
  ctx.fillText('points · silver thread', 92, 128);
  scoreBar(ctx, 24, 140, 276, rival.score, SILVER);
  ctx.textAlign = 'left'; // scoreBar right-aligns its caption; restore
  ctx.font = '700 12px Georgia, serif'; ctx.fillStyle = DIM;
  ctx.fillText('RIVAL HAND — read it, counter it', 18, 188);
  rival.hand.forEach((card, i) => {
    const r = rivalCardRect(i);
    drawCard(ctx, r.x, r.y, r.w, r.h, card, {});
  });
  const rivalThread = threadValue(game, 1);
  ctx.font = '13px Georgia, serif'; ctx.fillStyle = INK;
  ctx.fillText(rival.thread.length >= 2
    ? `Silver thread: ${rival.thread.length} stars, worth ${rivalThread.total}`
    : `Silver thread: ${rival.thread.length} star${rival.thread.length === 1 ? '' : 's'}`, 18, 298);
  ctx.font = '700 12px Georgia, serif'; ctx.fillStyle = DIM;
  ctx.fillText('ATLAS LOG', 18, 330);
  ctx.font = '12px Georgia, serif'; ctx.fillStyle = '#c6cfff';
  game.log.slice(0, 5).forEach((line, i) => {
    ctx.fillText(line.length > 41 ? line.slice(0, 40) + '…' : line, 18, 352 + i * 21); // fit the panel
  });

  // Right: you, your thread, and the BANK button.
  panel(ctx, 968, 12, 300, 456);
  drawCrest(ctx, 'crown', 1006, 52, 18, GOLD);
  ctx.fillStyle = INK; ctx.font = '800 19px Georgia, serif';
  ctx.fillText('YOU, STARWEAVER', 1046, 50);
  ctx.font = 'italic 12.5px Georgia, serif'; ctx.fillStyle = DIM;
  ctx.fillText('gold thread · first to 40', 1046, 70);
  ctx.font = '800 44px Georgia, serif'; ctx.fillStyle = GOLD;
  ctx.fillText(String(you.score), 980, 128);
  ctx.font = '12px Georgia, serif'; ctx.fillStyle = DIM;
  ctx.fillText('points · gold thread', 1046, 128);
  scoreBar(ctx, 980, 140, 276, you.score, GOLD);
  ctx.textAlign = 'left'; // scoreBar right-aligns its caption; restore
  const yourThread = threadValue(game, 0);
  ctx.font = '700 13px Georgia, serif'; ctx.fillStyle = INK;
  ctx.fillText(you.thread.length >= 2
    ? `Your thread: ${you.thread.length} stars → ${yourThread.total} pts`
    : 'Your thread: place 2+ stars to bank', 980, 196);
  ctx.font = '12px Georgia, serif'; ctx.fillStyle = DIM;
  const parts = yourThread.parts.length ? yourThread.parts.join(' · ') : 'triangle / straight / suit chain: +5/+5/+6';
  ctx.fillText(parts.length > 42 ? parts.slice(0, 41) + '…' : parts, 980, 216);
  if (rival.hand.some((c) => c.kind === 'eclipse') && you.thread.length >= 2) {
    ctx.fillStyle = '#ffb3c2'; ctx.font = '700 12.5px Georgia, serif';
    ctx.fillText('⚠ Rival holds an ECLIPSE — bank or risk it!', 980, 238);
  }
  const canBank = game.screen === 'play' && game.turn === 0 && you.thread.length >= 2;
  const b = BANK_BUTTON;
  roundRect(ctx, b.x, b.y, b.w, b.h, 14);
  const bg = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
  if (canBank) { bg.addColorStop(0, '#ffdf8a'); bg.addColorStop(1, '#e8a91c'); }
  else { bg.addColorStop(0, '#2a3160'); bg.addColorStop(1, '#1b2148'); }
  ctx.fillStyle = bg; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = canBank ? '#fff3c9' : 'rgba(140,155,230,.4)'; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = '800 21px Georgia, serif';
  ctx.fillStyle = canBank ? '#4a3200' : DIM;
  ctx.fillText(canBank ? `★ BANK THREAD · ${yourThread.total} PTS` : '★ BANK THREAD', b.x + b.w / 2, b.y + 36);
  ctx.font = '12.5px Georgia, serif'; ctx.fillStyle = DIM; ctx.textAlign = 'left';
  ctx.fillText(`Deck: ${game.deck.length} cards · Turn ${game.turnCount + 1}`, 980, 336);
  const selected = you.hand[game.selected];
  if (selected) {
    ctx.fillStyle = INK; ctx.font = '700 13px Georgia, serif';
    ctx.fillText(selected.kind === 'eclipse'
      ? 'Selected: ECLIPSE — click a rival star'
      : `Selected: ${selected.name} (${selected.value})`, 980, 362);
    ctx.font = '12px Georgia, serif'; ctx.fillStyle = DIM;
    ctx.fillText(selected.omen ? selected.omen.text : 'click a sky cell to thread it in', 980, 382);
  }
  ctx.font = 'italic 12.5px Georgia, serif'; ctx.fillStyle = '#c6cfff';
  wrapText(ctx, game.message, 980, 412, 276, 17, 3);
  ctx.font = '11px Georgia, serif'; ctx.fillStyle = DIM;
  ctx.fillText('click card, then cell · 1-5 · arrows+Enter · B banks', 980, 464);
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  const words = text.split(' ');
  let line = '', lines = 0;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxWidth && line) {
      ctx.fillText(line, x, y + lines * lineHeight);
      line = ''; lines++;
      if (lines >= maxLines) return;
    }
    line += word + ' ';
  }
  if (line && lines < maxLines) ctx.fillText(line.trim(), x, y + lines * lineHeight);
}

function drawPlayerHand(ctx, game) {
  const you = game.sides[0];
  ctx.font = '700 11px Georgia, serif'; ctx.fillStyle = DIM; ctx.textAlign = 'left';
  ctx.fillText('YOUR HAND', 348, 384);
  you.hand.forEach((card, i) => {
    const selected = i === game.selected && game.turn === 0;
    const r = playerCardRect(i, selected);
    drawCard(ctx, r.x, r.y, r.w, r.h, card, { selected, glow: selected });
    ctx.font = '700 11px Georgia, serif'; ctx.fillStyle = DIM; ctx.textAlign = 'center';
    ctx.fillText(String(i + 1), r.x + r.w / 2, r.y + r.h + 0); // sits on the card's foot
  });
}

function drawHeader(ctx, game) {
  ctx.textAlign = 'center';
  ctx.font = '800 30px Georgia, serif'; ctx.fillStyle = INK;
  ctx.shadowColor = 'rgba(255,217,122,.45)'; ctx.shadowBlur = 14;
  ctx.fillText("STARWEAVER'S ATLAS", 640, 40);
  ctx.shadowBlur = 0;
  ctx.font = 'italic 13.5px Georgia, serif'; ctx.fillStyle = DIM;
  ctx.fillText('draw constellations before the eclipse eats them', 640, 62);
}

export function drawPlay(ctx, game, now, hoverCell) {
  paintSky(ctx, now);
  drawHeader(ctx, game);
  drawSidePanels(ctx, game, now);
  drawBoard(ctx, game, now, hoverCell);
  drawPlayerHand(ctx, game);
  if (game.turn === 1 && game.screen === 'play') {
    ctx.font = 'italic 14px Georgia, serif'; ctx.fillStyle = SILVER; ctx.textAlign = 'center';
    ctx.fillText(`${game.rival.name} is charting…`, 640, 80);
  }
}

export function drawTitle(ctx, game, now) {
  paintSky(ctx, now);
  // A half-drawn golden constellation behind the title.
  const pts = [[180, 150], [330, 84], [470, 150], [560, 70], [720, 130], [880, 66], [1030, 140], [1140, 84]];
  ctx.save();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2.5; ctx.shadowColor = GOLD; ctx.shadowBlur = 12;
  ctx.setLineDash([9, 7]); ctx.lineDashOffset = -now / 40;
  ctx.beginPath();
  pts.forEach(([x, y], i) => { if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
  ctx.stroke();
  ctx.setLineDash([]);
  pts.forEach(([x, y], i) => {
    const suit = SUITS[i % 4];
    drawCrest(ctx, suit.shape, x, y, 17, suit.color);
  });
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.font = '800 58px Georgia, serif'; ctx.fillStyle = INK;
  ctx.shadowColor = 'rgba(255,217,122,.55)'; ctx.shadowBlur = 22;
  ctx.fillText("STARWEAVER'S ATLAS", 640, 178);
  ctx.shadowBlur = 0;
  ctx.font = 'italic 19px Georgia, serif'; ctx.fillStyle = GOLD;
  ctx.fillText('draw constellations before the eclipse eats them', 640, 210);
  ctx.font = '15px Georgia, serif'; ctx.fillStyle = '#c6cfff';
  ctx.fillText('Thread star cards across one shared sky. Bank triangles, straights and suit chains for points —', 640, 240);
  ctx.fillText('but an unbanked thread can be eclipsed. First to 40 points charts the atlas.', 640, 262);

  RIVALS.forEach((rival, i) => {
    const r = rivalChoiceRect(i);
    const chosen = i === game.rivalIndex;
    roundRect(ctx, r.x, r.y, r.w, r.h, 14);
    ctx.fillStyle = chosen ? 'rgba(58,44,8,.88)' : 'rgba(13,18,48,.82)'; ctx.fill();
    ctx.lineWidth = chosen ? 3 : 1.5;
    ctx.strokeStyle = chosen ? GOLD : 'rgba(140,155,230,.4)'; ctx.stroke();
    drawCrest(ctx, ['crown', 'veil', 'comet'][i], r.x + 34, r.y + 36, 19, rival.color);
    ctx.textAlign = 'left'; ctx.fillStyle = INK;
    ctx.font = '800 16px Georgia, serif';
    ctx.fillText(rival.name, r.x + 66, r.y + 32);
    ctx.font = 'italic 12px Georgia, serif'; ctx.fillStyle = DIM;
    ctx.fillText(rival.title, r.x + 66, r.y + 51);
    ctx.font = '12.5px Georgia, serif'; ctx.fillStyle = '#c6cfff';
    wrapText(ctx, rival.blurb, r.x + 16, r.y + 76, r.w - 32, 16, 2);
    ctx.font = '700 11px Georgia, serif'; ctx.fillStyle = DIM; ctx.textAlign = 'right';
    ctx.fillText(`key ${i + 1}`, r.x + r.w - 12, r.y + 20);
  });

  const b = START_BUTTON;
  roundRect(ctx, b.x, b.y, b.w, b.h, 14);
  const bg = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
  bg.addColorStop(0, '#ffdf8a'); bg.addColorStop(1, '#e8a91c');
  ctx.fillStyle = bg; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = '#fff3c9'; ctx.stroke();
  ctx.textAlign = 'center'; ctx.font = '800 22px Georgia, serif'; ctx.fillStyle = '#4a3200';
  ctx.fillText('★ OPEN THE ATLAS', b.x + b.w / 2, b.y + 35);
}

export function drawEnd(ctx, game, now) {
  const won = game.screen === 'win';
  paintSky(ctx, now, won ? 0 : 0.45);
  drawHeader(ctx, game);
  drawSidePanels(ctx, game, now);
  drawBoard(ctx, game, now, null);
  drawPlayerHand(ctx, game);
  // The verdict panel over the sky.
  panel(ctx, 390, 108, 500, 272);
  ctx.textAlign = 'center';
  if (won) {
    drawCrest(ctx, 'crown', 640, 152, 26, GOLD);
    ctx.font = '800 40px Georgia, serif'; ctx.fillStyle = GOLD;
    ctx.shadowColor = 'rgba(255,201,77,.7)'; ctx.shadowBlur = 18;
    ctx.fillText('THE ATLAS IS YOURS', 640, 212);
    ctx.shadowBlur = 0;
    ctx.font = 'italic 15px Georgia, serif'; ctx.fillStyle = INK;
    ctx.fillText('Your constellations hold their light. The eclipse came too late.', 640, 240);
  } else {
    drawCrest(ctx, 'eclipse', 640, 152, 30, SILVER);
    ctx.font = '800 40px Georgia, serif'; ctx.fillStyle = SILVER;
    ctx.fillText('THE SKY GOES DARK', 640, 212);
    ctx.font = 'italic 15px Georgia, serif'; ctx.fillStyle = INK;
    ctx.fillText(`${game.rival.name} charted the atlas first. Your threads dim to memory.`, 640, 240);
  }
  const [you, rival] = game.sides;
  ctx.font = '800 26px Georgia, serif';
  ctx.fillStyle = GOLD; ctx.fillText(`YOU ${you.score}`, 520, 282);
  ctx.fillStyle = DIM; ctx.fillText('—', 640, 282);
  ctx.fillStyle = SILVER; ctx.fillText(`${rival.score} ${game.rival.name.split(' ')[0]}`, 770, 282);
  ctx.font = '13px Georgia, serif'; ctx.fillStyle = '#c6cfff';
  const yours = you.constellations.map((c) => `${c.name} ${c.points}`).join(' · ') || 'no constellations banked';
  const theirs = rival.constellations.map((c) => `${c.name} ${c.points}`).join(' · ') || 'no constellations banked';
  ctx.fillText(`Gold: ${yours}`.slice(0, 78), 640, 312);
  ctx.fillText(`Silver: ${theirs}`.slice(0, 78), 640, 334);
  const b = AGAIN_BUTTON;
  roundRect(ctx, b.x, b.y, b.w, b.h, 14);
  const bg = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
  bg.addColorStop(0, '#ffdf8a'); bg.addColorStop(1, '#e8a91c');
  ctx.fillStyle = bg; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = '#fff3c9'; ctx.stroke();
  ctx.font = '800 21px Georgia, serif'; ctx.fillStyle = '#4a3200';
  ctx.fillText('★ CHART A NEW SKY', b.x + b.w / 2, b.y + 34);
}

export function draw(ctx, game, now, hoverCell) {
  if (game.screen === 'title') drawTitle(ctx, game, now);
  else if (game.screen === 'play') drawPlay(ctx, game, now, hoverCell);
  else drawEnd(ctx, game, now);
}
