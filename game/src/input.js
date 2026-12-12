// Pointer and keyboard input for Emberfall. Translates DOM events into
// game coordinates and named actions; main.js decides what they mean on
// each screen. Cards: click to select, click an enemy to strike — or
// keys 1-9 to play, E to end the turn, D deck, M map, H help, Esc back.

import { VIEW_W, VIEW_H } from './render.js';

/** Attach input listeners to the canvas; handlers = {move, click, key}. */
export function attachInput(canvas, handlers) {
  const toGame = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (VIEW_W / rect.width),
      y: (event.clientY - rect.top) * (VIEW_H / rect.height),
    };
  };
  canvas.addEventListener('pointermove', (event) => handlers.move(toGame(event)));
  canvas.addEventListener('pointerdown', (event) => handlers.click(toGame(event)));
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    handlers.key(event.key.toLowerCase());
  });
}

/** Is a point inside a rect? */
export function inside(point, rect) {
  return point.x >= rect.x && point.x <= rect.x + rect.w
    && point.y >= rect.y && point.y <= rect.y + rect.h;
}
