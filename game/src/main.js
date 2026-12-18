// main.js — Starweaver's Atlas: boot, the frame loop, turn flow between the
// player and the rival cartographer, and the staged scenes for screenshots.

import { starCard, eclipseCard, OMENS } from './cards.js';
import {
  COLS, ROWS, newGame, startGame, placeStar, playEclipse, bankThread,
  endTurn, rivalMove, cellXY, cellIndex,
} from './state.js';
import {
  draw, BOARD, BANK_BUTTON, START_BUTTON, AGAIN_BUTTON,
  playerCardRect, rivalChoiceRect,
} from './render.js';
import { attachInput, inside, cellAtPoint } from './input.js';
import { sound } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261218;

let game = newGame(seed, 0);
let hoverCell = null;
let rivalTimer = null;
let endSoundPlayed = false;

function announce(text) { status.textContent = text; }

function freshGame(rivalIndex, nextSeed) {
  game = newGame(nextSeed, rivalIndex);
  endSoundPlayed = false;
  if (rivalTimer) { clearTimeout(rivalTimer); rivalTimer = null; }
}

function afterPlayerMove(moveKind) {
  const result = endTurn(game);
  if (result === 'over') { finishSounds(); return; }
  announce(game.message);
  rivalTimer = setTimeout(takeRivalTurn, 900);
}

function takeRivalTurn() {
  rivalTimer = null;
  if (game.screen !== 'play' || game.turn !== 1) return;
  const move = rivalMove(game);
  if (move === 'eclipse') sound.eclipse();
  else if (move === 'bank') sound.bank(game.sides[1].bankedCount + 2);
  else if (move === 'place') {
    const thread = game.sides[1].thread;
    const last = thread[thread.length - 1];
    if (last !== undefined && game.sky[last]) sound.place(game.sky[last].card.suit, game.sky[last].card.value);
  }
  const result = endTurn(game);
  if (result === 'over') finishSounds();
  announce(game.message);
}

function finishSounds() {
  if (endSoundPlayed) return;
  endSoundPlayed = true;
  if (game.screen === 'win') sound.win(); else sound.loss();
  announce(game.screen === 'win' ? 'You win. The atlas is yours.' : 'You lose. The sky goes dark.');
}

/** Try to play the selected card onto a sky cell. */
function playSelectedAt(cell) {
  if (game.screen !== 'play' || game.turn !== 0) return;
  const you = game.sides[0];
  const card = you.hand[game.selected];
  if (!card) return;
  if (card.kind === 'eclipse') {
    if (playEclipse(game, 0, game.selected, cell)) {
      sound.eclipse();
      game.message = 'Eclipse! Their thread breaks. Now grow yours.';
      game.selected = Math.min(game.selected, Math.max(0, you.hand.length - 1));
      afterPlayerMove('eclipse');
    } else {
      sound.denied();
      game.message = 'An eclipse needs a rival star that is unbanked and unanchored.';
    }
    return;
  }
  if (game.sky[cell]) {
    sound.denied();
    game.message = 'That cell already holds a star. Choose an empty patch of sky.';
    return;
  }
  if (placeStar(game, 0, game.selected, cell)) {
    sound.place(card.suit, card.value);
    game.cursor = cell;
    game.message = you.thread.length >= 2
      ? `Thread of ${you.thread.length}. Extend it for more, or BANK it before an eclipse.`
      : 'One star threaded. Add another to make a shape worth banking.';
    game.selected = Math.min(game.selected, Math.max(0, you.hand.length - 1));
    afterPlayerMove('place');
  }
}

function bankNow() {
  if (game.screen !== 'play' || game.turn !== 0) return;
  const you = game.sides[0];
  if (you.thread.length < 2) {
    sound.denied();
    game.message = 'A constellation needs at least two threaded stars to bank.';
    return;
  }
  const stars = you.thread.length;
  bankThread(game, 0);
  sound.bank(stars);
  game.message = 'Banked. That light is yours forever — thread the next shape.';
  afterPlayerMove('bank');
}

function onClick(point) {
  sound.unlock();
  if (game.screen === 'title') {
    for (let i = 0; i < 3; i++) {
      if (inside(point, rivalChoiceRect(i))) {
        const keepSeed = game.seed;
        freshGame(i, keepSeed);
        sound.select();
        return;
      }
    }
    if (inside(point, START_BUTTON)) {
      startGame(game);
      sound.bank(3);
      announce(game.message);
    }
    return;
  }
  if (game.screen === 'win' || game.screen === 'loss') {
    if (inside(point, AGAIN_BUTTON)) {
      const rivalIndex = game.rivalIndex;
      freshGame(rivalIndex, (game.seed + 7919) % 100000000);
      startGame(game);
      sound.select();
    }
    return;
  }
  // Play screen.
  if (game.turn !== 0) return;
  for (let i = 0; i < game.sides[0].hand.length; i++) {
    if (inside(point, playerCardRect(i, i === game.selected))) {
      game.selected = i;
      sound.select();
      const card = game.sides[0].hand[i];
      game.message = card.kind === 'eclipse'
        ? 'Eclipse chosen — click a rival star to dim it.'
        : `${card.name} (${card.value}) chosen — click an empty cell to thread it.`;
      return;
    }
  }
  if (inside(point, BANK_BUTTON)) { bankNow(); return; }
  const cell = cellAtPoint(point, BOARD, COLS, ROWS);
  if (cell !== null) playSelectedAt(cell);
}

function onHover(point) {
  hoverCell = cellAtPoint(point, BOARD, COLS, ROWS);
  if (hoverCell !== null) game.cursor = hoverCell;
}

function onKey(key) {
  sound.unlock();
  if (game.screen === 'title') {
    if (key >= '1' && key <= '3') { freshGame(Number(key) - 1, game.seed); sound.select(); }
    if (key === 'Enter' || key === ' ') { startGame(game); sound.bank(3); }
    return;
  }
  if (game.screen === 'win' || game.screen === 'loss') {
    if (key === 'Enter' || key === ' ' || key.toLowerCase() === 'r') {
      const rivalIndex = game.rivalIndex;
      freshGame(rivalIndex, (game.seed + 7919) % 100000000);
      startGame(game);
    }
    return;
  }
  if (game.turn !== 0) return;
  const { x, y } = cellXY(game.cursor);
  if (key === 'ArrowLeft') game.cursor = cellIndex(Math.max(0, x - 1), y);
  else if (key === 'ArrowRight') game.cursor = cellIndex(Math.min(COLS - 1, x + 1), y);
  else if (key === 'ArrowUp') game.cursor = cellIndex(x, Math.max(0, y - 1));
  else if (key === 'ArrowDown') game.cursor = cellIndex(x, Math.min(ROWS - 1, y + 1));
  else if (key >= '1' && key <= '5') {
    const i = Number(key) - 1;
    if (i < game.sides[0].hand.length) { game.selected = i; sound.select(); }
  } else if (key === 'Tab') {
    game.selected = (game.selected + 1) % Math.max(1, game.sides[0].hand.length);
    sound.select();
  } else if (key === 'Enter' || key === ' ') playSelectedAt(game.cursor);
  else if (key.toLowerCase() === 'b') bankNow();
}

// ---------------------------------------------------------------------------
// Staged scenes for screenshots (?shot=table|title|win|loss): real game state,
// arranged mid-story so every screen shows the game at its most complete.
// ---------------------------------------------------------------------------

function put(game, cell, card, owner, banked) {
  game.sky[cell] = { card, owner, banked, bornAt: performance.now() - 1000 };
}

function stageScene(kind) {
  freshGame(kind === 'title' ? 1 : 0, seed);
  if (kind === 'title') { window.__shotReady = true; return; }
  startGame(game);
  const [you, rival] = game.sides;
  // Banked constellations, gold and silver.
  put(game, 0, starCard(0, 8), 0, true);
  put(game, 6, starCard(1, 7), 0, true);
  put(game, 11, starCard(2, 6), 0, true);
  you.constellations.push({ name: 'The Lantern', points: 26, stars: 3, cells: [0, 6, 11] });
  put(game, 4, starCard(3, 8), 1, true);
  put(game, 9, starCard(0, 7), 1, true);
  put(game, 14, starCard(1, 6), 1, true);
  rival.constellations.push({ name: 'The Diver', points: 21, stars: 3, cells: [4, 9, 14] });
  // Live threads still at risk.
  put(game, 12, starCard(0, 9, OMENS[0]), 0, false);
  put(game, 17, starCard(2, 8), 0, false);
  put(game, 18, starCard(1, 5), 0, false);
  you.thread = [12, 17, 18];
  put(game, 2, starCard(3, 6), 1, false);
  put(game, 7, starCard(2, 9), 1, false);
  put(game, 8, starCard(0, 4), 1, false);
  rival.thread = [2, 7, 8];
  you.hand = [eclipseCard(), starCard(0, 9, OMENS[0]), starCard(1, 8), starCard(3, 7, OMENS[2]), starCard(2, 9)];
  rival.hand = [starCard(3, 9), eclipseCard(), starCard(0, 6), starCard(2, 7, OMENS[1]), starCard(1, 9)];
  you.score = 23; rival.score = 18;
  you.bankedCount = 1; rival.bankedCount = 1;
  game.selected = 1;
  game.cursor = 13;
  game.turnCount = 11;
  game.deck = game.deck.slice(0, 31); // a mid-game deck, not a fresh one
  game.log = [
    'YOU threaded Crown of Embers (9).',
    'MIRA THE GREEDY threaded Full Rosette (9).',
    'YOU banked The Lantern for 26.',
    'MIRA THE GREEDY banked The Diver for 21.',
  ];
  game.message = 'Your thread is worth a fortune — bank it, or risk the eclipse for one star more?';
  game.effects.push({ kind: 'bank', cells: [12, 17, 18], owner: 0, points: 27, name: 'The Cartographer', at: performance.now() - 350 });

  if (kind === 'win' || kind === 'loss') {
    put(game, 15, starCard(2, 9), 0, true);
    put(game, 16, starCard(0, 8), 0, true);
    you.constellations.push({ name: 'The Cartographer', points: 18, stars: 2, cells: [15, 16] });
    you.thread = [12, 17, 18];
    you.score = kind === 'win' ? 44 : 27;
    rival.score = kind === 'win' ? 31 : 42;
    game.winner = kind === 'win' ? 0 : 1;
    game.screen = kind;
    game.effects = [];
  }
  window.__shotReady = true;
}

const shot = params.get('shot');
if (shot) stageScene(shot);

attachInput(canvas, { onClick, onHover, onKey });

function frame(now) {
  game.effects = game.effects.filter((fx) => now - fx.at < 1800);
  draw(ctx, game, now, hoverCell);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
