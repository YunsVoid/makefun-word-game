// Meltword — scripted states for screenshots. Each shot plays the real game
// through its own methods (start, select, tryFuse), so the screenshots are
// true renders of the app, never mockups. The clock is frozen in shot mode,
// so the frame the browser captures is the same every run.

import { fuseWord } from './words.js';

/** Fuse one true pair currently on the rack, if any. */
function fuseOne(game) {
  const live = game.tiles.filter(Boolean);
  for (let i = 0; i < live.length; i++) {
    for (let j = i + 1; j < live.length; j++) {
      if (fuseWord(live[i].text, live[j].text)) {
        game.select(live[i].id);
        game.select(live[j].id);
        return true;
      }
    }
  }
  return false;
}

/**
 * Set the game to a named shot. Returns false for an unknown name.
 * start: the menu with the how-to-play panel.
 * play:  mid-round after three fusions, chain built, one golden tile.
 * end:   the end screen after six fusions, clock run out.
 */
export function applyShot(game, name) {
  if (name === 'start') {
    game.screen = 'menu';
    return true;
  }
  if (name === 'play') {
    game.start();
    fuseOne(game);
    fuseOne(game);
    fuseOne(game);
    game.particles = [];
    game.timeLeft = 62;
    // One golden tile, for the ×2 story on screen.
    const plain = game.tiles.filter((t) => t && !t.golden);
    if (plain.length) plain[0].golden = true;
    return true;
  }
  if (name === 'end') {
    game.start();
    for (let i = 0; i < 6; i++) fuseOne(game);
    game.particles = [];
    game.timeLeft = 0;
    game.tick(0.01);
    return true;
  }
  return false;
}
