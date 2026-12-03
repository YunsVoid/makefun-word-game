// Meltword — canvas rendering: the forge, the tiles, the screens.
// Pure drawing: reads the game state, never changes it. hitAreas() is the
// shared geometry input.js uses to turn clicks into tile and button picks.

import { CONFIG } from './config.js';
import { chainMultiplier } from './state.js';

const W = CONFIG.width;
const H = CONFIG.height;
const C = CONFIG.colors;

// Rack geometry: 5 columns x 2 rows of metal tiles.
const TILE_W = 220;
const TILE_H = 150;
const GAP_X = 20;
const GAP_Y = 20;
const RACK_X = (W - (5 * TILE_W + 4 * GAP_X)) / 2;
const RACK_Y = 176;

export function tileRect(slot) {
  const col = slot % 5;
  const row = Math.floor(slot / 5);
  return {
    x: RACK_X + col * (TILE_W + GAP_X),
    y: RACK_Y + row * (TILE_H + GAP_Y),
    w: TILE_W,
    h: TILE_H,
  };
}

/** Every clickable rect on the current screen. */
export function hitAreas(game) {
  const areas = { tiles: new Map(), buttons: [] };
  if (game.screen === 'play') {
    game.tiles.forEach((t, i) => {
      if (t) areas.tiles.set(t.id, tileRect(i));
    });
    areas.buttons.push({ id: 'hint', x: 50, y: 612, w: 210, h: 52 });
    areas.buttons.push({ id: 'mute', x: 280, y: 612, w: 170, h: 52 });
    areas.buttons.push({ id: 'restart', x: 470, y: 612, w: 190, h: 52 });
  }
  if (game.screen === 'menu') {
    areas.buttons.push({ id: 'start', x: 490, y: 566, w: 300, h: 64 });
  }
  if (game.screen === 'end') {
    areas.buttons.push({ id: 'again', x: 490, y: 566, w: 300, h: 64 });
  }
  return areas;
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

function fitFont(ctx, text, maxWidth, startPx, weight = 'bold') {
  let px = startPx;
  ctx.font = `${weight} ${px}px Arial, sans-serif`;
  while (px > 12 && ctx.measureText(text).width > maxWidth) {
    px -= 2;
    ctx.font = `${weight} ${px}px Arial, sans-serif`;
  }
  return px;
}

function drawTile(ctx, game, tile, slot) {
  const r = tileRect(slot);
  let dx = 0;
  if (tile.shake > 0) dx = Math.sin(game.now * 42) * 9 * tile.shake;
  const x = r.x + dx;
  const y = r.y;
  const golden = tile.golden;
  const hinted = game.hintPair && game.hintPair.includes(tile.id);

  ctx.save();
  if (golden) {
    ctx.shadowColor = C.gold;
    ctx.shadowBlur = 26;
  }
  roundRect(ctx, x, y, r.w, r.h, 14);
  ctx.fillStyle = golden ? '#4a3410' : C.tile;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = tile.selected ? 5 : 3;
  ctx.strokeStyle = tile.selected ? C.selected : golden ? C.goldEdge : C.tileEdge;
  ctx.stroke();
  if (hinted) {
    ctx.lineWidth = 4;
    ctx.strokeStyle = C.hint;
    ctx.globalAlpha = 0.65 + 0.35 * Math.sin(game.now * 6);
    roundRect(ctx, x - 5, y - 5, r.w + 10, r.h + 10, 18);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  // Rivets.
  ctx.fillStyle = '#6b4e2e';
  for (const [rx, ry] of [[14, 14], [r.w - 14, 14], [14, r.h - 14], [r.w - 14, r.h - 14]]) {
    ctx.beginPath();
    ctx.arc(x + rx, y + ry, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Fragment text, shrunk to fit.
  ctx.fillStyle = golden ? C.gold : C.tileText;
  const px = fitFont(ctx, tile.text, r.w - 28, 34);
  ctx.font = `bold ${px}px Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(tile.text, x + r.w / 2, y + r.h / 2 - 6);
  if (golden) {
    ctx.fillStyle = C.gold;
    ctx.font = 'bold 20px Arial, sans-serif';
    ctx.fillText('GOLD ×2', x + r.w / 2, y + r.h - 30);
  } else if (tile.selected) {
    ctx.fillStyle = C.selected;
    ctx.font = 'bold 18px Arial, sans-serif';
    ctx.fillText('READY TO MELT', x + r.w / 2, y + r.h - 28);
  }
  ctx.restore();
}

function drawButton(ctx, x, y, w, h, label, hot = false) {
  roundRect(ctx, x, y, w, h, 10);
  ctx.fillStyle = hot ? '#7a3c08' : C.panel;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = hot ? C.selected : C.panelEdge;
  ctx.stroke();
  ctx.fillStyle = hot ? '#ffe9c4' : C.muted;
  ctx.font = 'bold 20px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
}

function drawHeader(ctx, game) {
  // Timer bar across the very top.
  const frac = game.timeLeft / CONFIG.roundSeconds;
  ctx.fillStyle = '#3a2c1e';
  ctx.fillRect(0, 0, W, 10);
  ctx.fillStyle = frac < 0.17 ? C.bad : C.accent;
  ctx.fillRect(0, 0, W * frac, 10);
  // Logo.
  ctx.fillStyle = C.accent;
  ctx.font = 'bold 36px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('MELTWORD', 50, 44);
  ctx.fillStyle = C.muted;
  ctx.font = 'bold 16px Arial, sans-serif';
  ctx.fillText('melt two fragments into one word', 50, 70);
  // Score + clock.
  ctx.textAlign = 'right';
  ctx.fillStyle = C.tileText;
  ctx.font = 'bold 34px Arial, sans-serif';
  ctx.fillText(`SCORE ${game.score}`, W - 50, 42);
  ctx.fillStyle = frac < 0.17 ? C.bad : C.muted;
  ctx.font = 'bold 22px Arial, sans-serif';
  ctx.fillText(`${Math.ceil(game.timeLeft)}s  ·  fused ${game.fused}  ·  duds ${game.duds}`, W - 50, 72);
}

function drawCrucible(ctx, game) {
  const x = 330;
  const y = 96;
  const w = 620;
  const h = 62;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fillStyle = '#241a12';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = C.panelEdge;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const fresh = game.lastFuse && game.now - game.lastFuse.at < 1.6;
  if (fresh) {
    const f = game.lastFuse;
    ctx.fillStyle = f.golden ? C.gold : C.good;
    ctx.font = 'bold 30px Arial, sans-serif';
    ctx.fillText(`${f.word}  +${f.points}${f.golden ? '  GOLD!' : ''}`, x + w / 2, y + h / 2);
  } else if (game.lastDud && game.now - game.lastDud.at < 1.2) {
    ctx.fillStyle = C.bad;
    ctx.font = 'bold 26px Arial, sans-serif';
    ctx.fillText(`${game.lastDud.a} + ${game.lastDud.b}  — no such word`, x + w / 2, y + h / 2);
  } else {
    ctx.fillStyle = C.muted;
    ctx.font = 'bold 22px Arial, sans-serif';
    ctx.fillText('Click two fragments that melt into one real word', x + w / 2, y + h / 2);
  }
}

function drawBottom(ctx, game) {
  // Chain meter.
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = C.muted;
  ctx.font = 'bold 20px Arial, sans-serif';
  ctx.fillText('CHAIN', 740, 630);
  const mult = chainMultiplier(game.chain);
  ctx.fillStyle = game.chain > 0 ? C.accent : '#6b5a48';
  ctx.font = 'bold 30px Arial, sans-serif';
  ctx.fillText(`×${mult.toFixed(2).replace(/0$/, '')}`, 740, 660);
  ctx.fillStyle = C.muted;
  ctx.font = '16px Arial, sans-serif';
  ctx.fillText(`${game.chain} in a row · best ${game.bestChain}`, 850, 660);
  drawButton(ctx, 50, 612, 210, 52, `HINT  −${CONFIG.hintCost}`);
  drawButton(ctx, 280, 612, 170, 52, game.muted ? 'SOUND OFF' : 'SOUND ON');
  drawButton(ctx, 470, 612, 190, 52, 'RESTART (R)');
  ctx.fillStyle = '#6b5a48';
  ctx.font = '16px Arial, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('click tiles · keys 1–0 select · Enter melts · H hint', W - 50, 640);
}

function drawParticles(ctx, game) {
  for (const p of game.particles) {
    const r = tileRect(p.slot);
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;
    const age = p.age / p.life;
    const px = cx + p.vx * p.age;
    const py = cy + p.vy * p.age + 160 * p.age * p.age;
    ctx.globalAlpha = Math.max(0, 1 - age);
    ctx.fillStyle = p.golden ? C.gold : C.accent;
    ctx.beginPath();
    ctx.arc(px, py, 5 * (1 - age) + 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawMenu(ctx, game) {
  // Title block.
  ctx.textAlign = 'center';
  ctx.fillStyle = C.accent;
  ctx.font = 'bold 84px Arial, sans-serif';
  ctx.fillText('MELTWORD', W / 2, 128);
  ctx.fillStyle = C.tileText;
  ctx.font = 'bold 26px Arial, sans-serif';
  ctx.fillText('Two fragments in. One word out. Ninety seconds on the clock.', W / 2, 178);
  // How-to-play panel.
  const x = 240;
  const y = 208;
  const w = 800;
  const h = 336;
  roundRect(ctx, x, y, w, h, 16);
  ctx.fillStyle = C.panel;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = C.panelEdge;
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = C.accent;
  ctx.font = 'bold 24px Arial, sans-serif';
  ctx.fillText('HOW TO PLAY', x + 36, y + 42);
  ctx.fillStyle = C.tileText;
  ctx.font = '20px Arial, sans-serif';
  const lines = [
    '•  The rack holds word fragments: SUN, FLOWER, BALL, LIGHT …',
    '•  Click two fragments. If they melt into a real compound word',
    '    (SUN + FLOWER = SUNFLOWER), the word is forged and scores.',
    '•  A wrong pair is a dud: it shakes, scores nothing, breaks the chain.',
    '•  Fusing in a row builds a chain multiplier, up to ×3.',
    '•  A golden fragment doubles the word it melts into. Hints cost 25.',
    '•  The twist: one fragment can feed many words — SUN also makes',
    '    SUNLIGHT, SUNSHINE, SUNSET. Spot the best melt, not just any melt.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, x + 36, y + 78 + i * 28));
  ctx.fillStyle = C.muted;
  ctx.font = '18px Arial, sans-serif';
  ctx.fillText('Controls: mouse click · keys 1–0 select tiles · Enter melts · H hint · R restart', x + 36, y + h - 20);
  drawButton(ctx, 490, 566, 300, 64, 'START  ▶', true);
  ctx.fillStyle = C.muted;
  ctx.font = '17px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('90 seconds · 198 real compound words · no network, no setup', W / 2, 668);
}

function drawEnd(ctx, game) {
  ctx.textAlign = 'center';
  ctx.fillStyle = C.accent;
  ctx.font = 'bold 64px Arial, sans-serif';
  ctx.fillText("TIME'S UP", W / 2, 120);
  ctx.fillStyle = C.gold;
  ctx.font = 'bold 40px Arial, sans-serif';
  ctx.fillText(`RANK: ${game.rank()}`, W / 2, 186);
  // Score panel.
  const x = 340;
  const y = 224;
  const w = 600;
  const h = 300;
  roundRect(ctx, x, y, w, h, 16);
  ctx.fillStyle = C.panel;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = C.panelEdge;
  ctx.stroke();
  ctx.fillStyle = C.tileText;
  ctx.font = 'bold 72px Arial, sans-serif';
  ctx.fillText(`${game.score}`, W / 2, y + 84);
  ctx.font = 'bold 20px Arial, sans-serif';
  ctx.fillStyle = C.muted;
  ctx.fillText('POINTS', W / 2, y + 126);
  ctx.fillStyle = C.tileText;
  ctx.font = '24px Arial, sans-serif';
  const stats = [
    `Words forged: ${game.fused}   ·   Best chain: ${game.bestChain}`,
    `Accuracy: ${game.accuracy()}%   ·   Duds: ${game.duds}   ·   Golden words: ${game.goldenUsed}`,
    `Hints used: ${game.hintsUsed}`,
  ];
  stats.forEach((s, i) => ctx.fillText(s, W / 2, y + 178 + i * 38));
  drawButton(ctx, 490, 566, 300, 64, 'PLAY AGAIN  (R)', true);
  ctx.fillStyle = C.muted;
  ctx.font = '17px Arial, sans-serif';
  ctx.fillText('Forge Master at 500 · Master Smith at 300 · Smith at 150', W / 2, 668);
}

export function draw(ctx, game) {
  ctx.clearRect(0, 0, W, H);
  // Forge backdrop: dark gradient + ember glow at the bottom.
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, C.bgEdge);
  grad.addColorStop(1, C.bg);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W / 2, H + 80, 60, W / 2, H + 80, 700);
  glow.addColorStop(0, 'rgba(255, 122, 26, 0.20)');
  glow.addColorStop(1, 'rgba(255, 122, 26, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  if (game.screen === 'menu') {
    drawMenu(ctx, game);
    return;
  }
  if (game.screen === 'end') {
    drawEnd(ctx, game);
    return;
  }
  drawHeader(ctx, game);
  drawCrucible(ctx, game);
  for (let i = 0; i < game.tiles.length; i++) {
    const t = game.tiles[i];
    if (t) drawTile(ctx, game, t, i);
  }
  drawParticles(ctx, game);
  drawBottom(ctx, game);
}
