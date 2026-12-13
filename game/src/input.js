// Mouse + keyboard. Translates events into game actions; owns no rules.
import { TILE, BOARD_X, BOARD_Y, COLS, ROWS } from './config.js';
import { unlockAudio } from './audio.js';

export function attachInput(canvas, G, actions) {
  const toGame = (e) => {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * 1280,
      y: ((e.clientY - r.top) / r.height) * 720,
    };
  };
  const tileAt = (p) => {
    const x = Math.floor((p.x - BOARD_X) / TILE);
    const y = Math.floor((p.y - BOARD_Y) / TILE);
    return x >= 0 && y >= 0 && x < COLS && y < ROWS ? { x, y } : null;
  };
  canvas.addEventListener('pointermove', (e) => {
    const p = toGame(e);
    G.mouse = p;
    const btn = G.buttons.find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
    G.hoverButton = btn ? btn.id : null;
    canvas.style.cursor = btn ? 'pointer' : 'default';
    const t = tileAt(p);
    if (t) actions.hover(t);
  });
  canvas.addEventListener('pointerdown', (e) => {
    unlockAudio();
    const p = toGame(e);
    const btn = G.buttons.find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
    if (btn) return actions.button(btn.id);
    const t = tileAt(p);
    if (t) actions.clickTile(t);
  });
  window.addEventListener('keydown', (e) => {
    unlockAudio();
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'tab'].includes(k)) e.preventDefault();
    actions.key(k, e);
  });
}
