// state.js — the rules of Starweaver's Atlas: one shared 5x4 sky, two threads
// of golden and silver light, banking shapes, eclipses, and the rival's brain.

import { buildDeck, makeRng, RIVALS } from './cards.js';

export const COLS = 5;
export const ROWS = 4;
export const TARGET_SCORE = 40;
export const HAND_SIZE = 5;

export const cellIndex = (x, y) => y * COLS + x;
export const cellXY = (i) => ({ x: i % COLS, y: Math.floor(i / COLS) });

/**
 * A fresh game. Each side holds a face-up hand of five cards; the sky starts
 * empty. `thread` is the ordered list of cells a side has placed since its
 * last bank — the constellation still at risk of an eclipse.
 */
export function newGame(seed, rivalIndex = 0) {
  const rng = makeRng(seed);
  const deck = buildDeck(rng);
  const draw = (n) => deck.splice(0, n);
  return {
    screen: 'title', // title | play | win | loss
    seed, rng,
    rival: RIVALS[rivalIndex], rivalIndex,
    deck,
    sky: new Array(COLS * ROWS).fill(null), // {card, owner, banked, dimmed}
    sides: [
      { name: 'YOU', hand: draw(HAND_SIZE), score: 0, thread: [], bankedCount: 0, constellations: [] },
      { name: RIVALS[rivalIndex].name, hand: draw(HAND_SIZE), score: 0, thread: [], bankedCount: 0, constellations: [] },
    ],
    turn: 0, // 0 = player, 1 = rival
    selected: 0, // index into the player's hand
    cursor: cellIndex(2, 1),
    message: 'Place a star. Thread three or more, then BANK the shape.',
    log: [],
    effects: [], // transient animation records the renderer plays out
    busyUntil: 0,
    winner: null,
    turnCount: 0,
  };
}

export function startGame(game) {
  game.screen = 'play';
  game.message = 'Your sky. Pick a card, then a cell to thread it in.';
  return game;
}

function refill(game, side) {
  while (side.hand.length < HAND_SIZE && game.deck.length > 0) {
    side.hand.push(game.deck.pop());
  }
}

function log(game, text) {
  game.log.unshift(text);
  game.log = game.log.slice(0, 5);
}

/** What a thread would score if banked right now, and why. */
export function threadValue(game, sideIndex) {
  const side = game.sides[sideIndex];
  const cells = side.thread;
  if (cells.length < 2) return { total: 0, parts: [] };
  let total = 0;
  const parts = [];
  for (const i of cells) {
    const star = game.sky[i];
    total += star.card.value;
    if (star.card.omen && star.card.omen.id === 'nova') { total += 2; parts.push('Nova +2'); }
  }
  // Same-suit chain: three or more stars of one suit in the thread.
  const suitCounts = [0, 0, 0, 0];
  for (const i of cells) suitCounts[game.sky[i].card.suit]++;
  if (Math.max(...suitCounts) >= 3) { total += 6; parts.push('Suit chain +6'); }
  // Triangle: any three thread stars that are not in a straight line.
  if (cells.length >= 3 && hasTriangle(cells)) { total += 5; parts.push('Triangle +5'); }
  // Straight run: three thread stars sharing a row or a column.
  if (cells.length >= 3 && hasStraight(cells)) { total += 5; parts.push('Straight run +5'); }
  // Long thread: every star past the third adds a point of ambition.
  if (cells.length > 3) { total += (cells.length - 3) * 2; parts.push(`Long thread +${(cells.length - 3) * 2}`); }
  return { total, parts };
}

function hasTriangle(cells) {
  const pts = cells.map(cellXY);
  for (let a = 0; a < pts.length; a++)
    for (let b = a + 1; b < pts.length; b++)
      for (let c = b + 1; c < pts.length; c++) {
        const area2 = Math.abs(
          (pts[b].x - pts[a].x) * (pts[c].y - pts[a].y) -
          (pts[c].x - pts[a].x) * (pts[b].y - pts[a].y));
        if (area2 > 0) return true;
      }
  return false;
}

function hasStraight(cells) {
  const rows = [0, 0, 0, 0], cols = [0, 0, 0, 0, 0];
  for (const i of cells) { const { x, y } = cellXY(i); rows[y]++; cols[x]++; }
  return Math.max(...rows, ...cols) >= 3;
}

const CONSTELLATION_NAMES = [
  'The Lantern', 'The Cartographer', 'The Listening Ear', 'The Paper Boat',
  'The Seventh Bell', 'The Orchard', 'The Diver', 'The Kite String',
  'The Night Ferry', 'The Glass Stair', 'The Foxglove', 'The Returning King',
];

/** Place a star card from a side's hand onto an empty sky cell. */
export function placeStar(game, sideIndex, handIndex, cell) {
  const side = game.sides[sideIndex];
  const card = side.hand[handIndex];
  if (!card || card.kind !== 'star' || game.sky[cell]) return false;
  side.hand.splice(handIndex, 1);
  game.sky[cell] = { card, owner: sideIndex, banked: false, bornAt: performance.now() };
  side.thread.push(cell);
  game.effects.push({ kind: 'place', cell, owner: sideIndex, at: performance.now() });
  if (card.omen && card.omen.id === 'twin' && game.deck.length > 0) {
    side.hand.push(game.deck.pop());
    log(game, `${side.name} played a Twin and drew an extra card.`);
  }
  refill(game, side);
  log(game, `${side.name} threaded ${card.name} (${card.value}).`);
  return true;
}

/** Play an eclipse card on a rival's unbanked, unanchored star. */
export function playEclipse(game, sideIndex, handIndex, cell) {
  const side = game.sides[sideIndex];
  const card = side.hand[handIndex];
  const target = game.sky[cell];
  if (!card || card.kind !== 'eclipse' || !target) return false;
  if (target.owner === sideIndex || target.banked) return false;
  if (target.card.omen && target.card.omen.id === 'anchor') return false;
  side.hand.splice(handIndex, 1);
  const victim = game.sides[target.owner];
  victim.thread = victim.thread.filter((i) => i !== cell);
  game.effects.push({ kind: 'eclipse', cell, owner: sideIndex, at: performance.now() });
  log(game, `${side.name} eclipsed ${target.card.name} — the thread breaks!`);
  game.sky[cell] = { card: target.card, owner: target.owner, banked: false, dimmed: true, bornAt: target.bornAt };
  refill(game, side);
  return true;
}

/** Bank the side's current thread as a named constellation. */
export function bankThread(game, sideIndex) {
  const side = game.sides[sideIndex];
  if (side.thread.length < 2) return false;
  const { total, parts } = threadValue(game, sideIndex);
  const name = CONSTELLATION_NAMES[(side.bankedCount + sideIndex * 5) % CONSTELLATION_NAMES.length];
  for (const i of side.thread) game.sky[i].banked = true;
  side.score += total;
  side.bankedCount++;
  side.constellations.push({ name, points: total, stars: side.thread.length, cells: side.thread.slice() });
  game.effects.push({ kind: 'bank', cells: side.thread.slice(), owner: sideIndex, points: total, name, at: performance.now() });
  log(game, `${side.name} banked ${name} for ${total}${parts.length ? ' (' + parts.join(', ') + ')' : ''}.`);
  side.thread = [];
  return true;
}

export function skyFull(game) {
  return game.sky.every((c) => c !== null);
}

export function gameOver(game) {
  const [you, rival] = game.sides;
  if (you.score >= TARGET_SCORE || rival.score >= TARGET_SCORE) return true;
  if (skyFull(game)) return true;
  const noCards = (s) => s.hand.length === 0 && s.thread.length < 2;
  return game.deck.length === 0 && noCards(you) && noCards(rival);
}

export function settleWinner(game) {
  const [you, rival] = game.sides;
  if (you.score !== rival.score) game.winner = you.score > rival.score ? 0 : 1;
  else if (you.bankedCount !== rival.bankedCount) game.winner = you.bankedCount > rival.bankedCount ? 0 : 1;
  else game.winner = 1; // the eclipse takes ties — the house rule of the atlas
  game.screen = game.winner === 0 ? 'win' : 'loss';
  return game.winner;
}

/** End the current side's turn; hand over, or settle the game. */
export function endTurn(game) {
  game.turnCount++;
  if (gameOver(game)) { settleWinner(game); return 'over'; }
  game.turn = 1 - game.turn;
  game.selected = Math.min(game.selected, Math.max(0, game.sides[0].hand.length - 1));
  return 'next';
}

// ---------------------------------------------------------------------------
// The rival cartographer: readable, counterable, and different per personality.
// ---------------------------------------------------------------------------

/** Score a hypothetical placement for the rival (higher is better for them). */
function placementScore(game, card, cell) {
  const rival = game.sides[1];
  let score = card.value;
  const threadSuits = rival.thread.map((i) => game.sky[i].card.suit);
  if (threadSuits.filter((s) => s === card.suit).length >= 2) score += 6; // completes a chain
  else if (threadSuits.includes(card.suit)) score += 2;
  const trial = rival.thread.concat(cell);
  if (trial.length >= 3 && hasTriangle(trial)) score += 4;
  if (trial.length >= 3 && hasStraight(trial)) score += 4;
  if (card.omen && card.omen.id === 'nova') score += 2;
  if (card.omen && card.omen.id === 'anchor') score += 1.5;
  // Prefer cells near the middle of the sky, where shapes are easier.
  const { x, y } = cellXY(cell);
  score += 2 - (Math.abs(x - 2) + Math.abs(y - 1.5)) * 0.4;
  return score;
}

/**
 * One rival move, chosen in the open: eclipse a fat thread, bank a ripe one,
 * or thread the best star into the best cell. Returns a description for the log.
 */
export function rivalMove(game) {
  const rival = game.sides[1];
  const you = game.sides[0];
  const personality = game.rival;

  // 1. Eclipse the player's thread when it is worth breaking.
  const eclipseIndex = rival.hand.findIndex((c) => c.kind === 'eclipse');
  const yourThreadValue = threadValue(game, 0).total;
  if (eclipseIndex >= 0 && you.thread.length >= personality.eclipseAt && yourThreadValue >= 9) {
    const targets = you.thread
      .filter((i) => !(game.sky[i].card.omen && game.sky[i].card.omen.id === 'anchor'))
      .sort((a, b) => game.sky[b].card.value - game.sky[a].card.value);
    if (targets.length > 0) {
      playEclipse(game, 1, eclipseIndex, targets[0]);
      game.message = `${personality.name} eclipsed your brightest star. Bank sooner, or anchor it.`;
      return 'eclipse';
    }
  }

  // 2. Bank a ripe thread — sooner if the player is holding an eclipse.
  const myValue = threadValue(game, 1).total;
  const youHoldEclipse = you.hand.some((c) => c.kind === 'eclipse');
  const bankLine = youHoldEclipse ? personality.bankAt - 5 : personality.bankAt;
  if (rival.thread.length >= 2 && (myValue >= bankLine || skyFull(game))) {
    bankThread(game, 1);
    game.message = `${personality.name} banked a constellation. The silver thread is safe now.`;
    return 'bank';
  }

  // 3. Thread the best star into the best empty cell.
  let best = null;
  rival.hand.forEach((card, handIndex) => {
    if (card.kind !== 'star') return;
    for (let cell = 0; cell < COLS * ROWS; cell++) {
      if (game.sky[cell]) continue;
      const score = placementScore(game, card, cell) + game.rng() * 1.5;
      if (!best || score > best.score) best = { handIndex, cell, score };
    }
  });
  if (best) {
    placeStar(game, 1, best.handIndex, best.cell);
    game.message = `${personality.name} threaded another star. Watch the silver shape grow.`;
    return 'place';
  }

  // 4. Nothing to place: bank whatever exists, or pass.
  if (rival.thread.length >= 2) { bankThread(game, 1); return 'bank'; }
  log(game, `${personality.name} has no stars left to thread.`);
  return 'pass';
}
