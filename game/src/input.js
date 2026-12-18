// input.js — mouse and keyboard for Starweaver's Atlas. The canvas is a fixed
// 1280x480 stage scaled by CSS, so every pointer position is mapped back into
// stage coordinates before the game sees it.

import { W, H } from './render.js';

export function stagePoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * W,
    y: ((event.clientY - rect.top) / rect.height) * H,
  };
}

export function inside(point, rect) {
  return point.x >= rect.x && point.x <= rect.x + rect.w &&
         point.y >= rect.y && point.y <= rect.y + rect.h;
}

/**
 * Wire pointer and keyboard events to the game.
 * handlers: { onClick(point), onHover(point), onKey(key) }
 */
export function attachInput(canvas, handlers) {
  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    handlers.onClick(stagePoint(canvas, event));
  });
  canvas.addEventListener('pointermove', (event) => {
    handlers.onHover(stagePoint(canvas, event));
  });
  window.addEventListener('keydown', (event) => {
    const keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ', 'Enter', 'Tab'];
    if (keys.includes(event.key)) event.preventDefault();
    handlers.onKey(event.key);
  });
}

/** Which board cell a stage point falls in, or null outside the sky. */
export function cellAtPoint(point, board, cols, rows) {
  if (point.x < board.x || point.x >= board.x + board.w ||
      point.y < board.y || point.y >= board.y + board.h) return null;
  const cx = Math.floor(((point.x - board.x) / board.w) * cols);
  const cy = Math.floor(((point.y - board.y) / board.h) * rows);
  return cy * cols + cx;
}
