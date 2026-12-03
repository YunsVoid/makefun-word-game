// Meltword — tunables. One place for every number that shapes the game,
// so the feel can be tuned without touching the logic.

export const CONFIG = {
  // Logical playfield; the canvas scales to the window.
  width: 1280,
  height: 720,

  // A round lasts this long.
  roundSeconds: 90,

  // Tiles on the rack: pairs dealt + decoys.
  rackTiles: 10,
  rackPairs: 4,
  rackDecoys: 2,

  // Scoring: a fused word earns length x 10, times the chain multiplier,
  // times 2 when a golden fragment is used. Chain grows 0.25 per success.
  basePerLetter: 10,
  chainStep: 0.25,
  chainMax: 3,
  goldenMultiplier: 2,

  // A hint highlights one true pair and costs this many points.
  hintCost: 25,

  // After this many fusions, a golden fragment appears on the rack.
  goldenEvery: 6,

  // End-of-round ranks by score.
  ranks: [
    [500, 'FORGE MASTER'],
    [300, 'MASTER SMITH'],
    [150, 'SMITH'],
    [0, 'APPRENTICE'],
  ],

  // Colours of the forge.
  colors: {
    bg: '#171310',
    bgEdge: '#241a14',
    panel: '#2a2019',
    panelEdge: '#4a3524',
    tile: '#3a2c1e',
    tileEdge: '#6b4e2e',
    tileText: '#ffe9c4',
    selected: '#ff9a3c',
    gold: '#ffd94a',
    goldEdge: '#ffae00',
    hint: '#7fe0ff',
    good: '#8dff6e',
    bad: '#ff5d5d',
    muted: '#b8a58c',
    accent: '#ffb347',
  },
};
