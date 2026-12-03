// Meltword — bootstrap: canvas, game, input, sound, frame loop.
// ?seed=N fixes the shuffle; ?shot=start|play|end freezes a scripted state
// for screenshots (the clock does not run in shot mode).

import { CONFIG } from './config.js';
import { createGame } from './state.js';
import { draw } from './render.js';
import { attachInput } from './input.js';
import { createSfx } from './audio.js';
import { applyShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') ?? Date.now() % 2147483647) || 1;
const shot = params.get('shot');

const canvas = document.getElementById('game');
canvas.width = CONFIG.width;
canvas.height = CONFIG.height;
const ctx = canvas.getContext('2d');

const game = createGame(seed);
const sfx = createSfx();
attachInput(canvas, game, sfx);

if (shot) applyShot(game, shot);

// Sound follows the state: a rise in fused/duds plays the fuse/dud cue,
// reaching the end screen plays the end cue.
let heardFused = game.fused;
let heardDuds = game.duds;
let heardEnd = false;
function playCues() {
  if (game.fused > heardFused) {
    sfx.fuse(game.lastFuse?.golden ?? false);
    heardFused = game.fused;
  }
  if (game.duds > heardDuds) {
    sfx.dud();
    heardDuds = game.duds;
  }
  if (!heardEnd && game.screen === 'end') {
    sfx.end();
    heardEnd = true;
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (shot) {
    // Frozen frame: animations hold still so the capture is deterministic.
    game.tick(0);
  } else {
    game.tick(dt);
  }
  playCues();
  draw(ctx, game);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// For the self-test and for anyone driving the game.
window.__game = game;
window.__ready = true;
