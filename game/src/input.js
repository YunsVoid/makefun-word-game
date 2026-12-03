// Meltword — mouse and keyboard input: clicks on tiles and buttons, keys
// 1-0 to pick tiles, Enter to melt a pair, H for a hint, R to restart,
// M to mute. Converts page coordinates into canvas coordinates.

import { hitAreas } from './render.js';

export function attachInput(canvas, game, sfx) {
  function toCanvas(ev) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - rect.left) / rect.width) * canvas.width,
      y: ((ev.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  function pressButton(id) {
    if (id === 'start' || id === 'again') {
      game.start();
      sfx.click();
    } else if (id === 'hint') {
      if (game.hint()) sfx.hint();
    } else if (id === 'mute') {
      game.muted = !game.muted;
      sfx.setMuted(game.muted);
    } else if (id === 'restart') {
      game.start();
      sfx.click();
    }
  }

  canvas.addEventListener('pointerdown', (ev) => {
    const p = toCanvas(ev);
    const areas = hitAreas(game);
    for (const b of areas.buttons) {
      if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
        pressButton(b.id);
        return;
      }
    }
    for (const [id, r] of areas.tiles) {
      if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) {
        const before = game.selected.length;
        game.select(id);
        if (game.selected.length > before) sfx.select();
        return;
      }
    }
  });

  window.addEventListener('keydown', (ev) => {
    if (ev.repeat) return;
    const key = ev.key.toLowerCase();
    if (game.screen === 'menu' && (key === 'enter' || key === ' ')) {
      game.start();
      sfx.click();
      return;
    }
    if (game.screen === 'end' && (key === 'r' || key === 'enter' || key === ' ')) {
      game.start();
      sfx.click();
      return;
    }
    if (game.screen !== 'play') return;
    if (key >= '1' && key <= '9') {
      const tile = game.tiles[Number(key) - 1];
      if (tile) game.select(tile.id);
    } else if (key === '0') {
      const tile = game.tiles[9];
      if (tile) game.select(tile.id);
    } else if (key === 'enter') {
      if (game.selected.length === 2) game.tryFuse();
    } else if (key === 'h') {
      if (game.hint()) sfx.hint();
    } else if (key === 'r') {
      game.start();
      sfx.click();
    } else if (key === 'm') {
      game.muted = !game.muted;
      sfx.setMuted(game.muted);
    }
  });
}
