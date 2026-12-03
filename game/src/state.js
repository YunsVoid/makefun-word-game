// Meltword — the game state: screens, rack, fusing, chain, timer, score.
//
// The rack always holds whole pairs (so a true fusion is always possible)
// plus a couple of decoy fragments. Fusing two tiles removes them and deals
// a fresh pair into the freed slots; a dud only shakes the tiles and breaks
// the chain. Nothing here touches the canvas: render.js draws this state.

import { CONFIG } from './config.js';
import { ALL_FRAGMENTS, WORD_PAIRS, fuseWord } from './words.js';
import { makeRng, pick, shuffle } from './random.js';

export function rankFor(score) {
  for (const [at, name] of CONFIG.ranks) if (score >= at) return name;
  return 'APPRENTICE';
}

export function chainMultiplier(chain) {
  return Math.min(1 + CONFIG.chainStep * Math.max(0, chain - 1), CONFIG.chainMax);
}

export function createGame(seed = 1) {
  const rng = makeRng(seed);
  const game = {
    seed,
    screen: 'menu', // menu | play | end
    timeLeft: CONFIG.roundSeconds,
    score: 0,
    chain: 0,
    bestChain: 0,
    fused: 0,
    attempts: 0,
    duds: 0,
    hintsUsed: 0,
    goldenUsed: 0,
    tiles: [], // {id, text, golden, selected, shake, born}
    selected: [], // tile ids, in click order
    lastFuse: null, // {word, points, golden, at}
    lastDud: null, // {a, b, at}
    hintPair: null, // [id, id] highlighted by a hint
    fusionsSinceGold: 0,
    deck: shuffle(rng, WORD_PAIRS.map((_, i) => i)),
    deckPos: 0,
    muted: false,
    over: false,
    particles: [],
    now: 0,
    _nextTileId: 1,
  };

  function dealPairInto(slots) {
    // Take the next unused pair from the shuffled deck (reshuffle at end).
    if (game.deckPos >= game.deck.length) {
      game.deck = shuffle(rng, WORD_PAIRS.map((_, i) => i));
      game.deckPos = 0;
    }
    const [a, b] = WORD_PAIRS[game.deck[game.deckPos++]];
    for (const text of [a, b]) {
      const slot = slots.shift();
      game.tiles[slot] = {
        id: game._nextTileId++,
        text,
        golden: false,
        selected: false,
        shake: 0,
        born: game.now,
      };
    }
  }

  function dealDecoyInto(slots) {
    const slot = slots.shift();
    game.tiles[slot] = {
      id: game._nextTileId++,
      text: pick(rng, ALL_FRAGMENTS),
      golden: false,
      selected: false,
      shake: 0,
      born: game.now,
    };
  }

  function dealRack() {
    game.tiles = new Array(CONFIG.rackTiles).fill(null);
    const slots = shuffle(rng, [...Array(CONFIG.rackTiles).keys()]);
    for (let i = 0; i < CONFIG.rackPairs; i++) dealPairInto(slots);
    for (let i = 0; i < CONFIG.rackDecoys; i++) dealDecoyInto(slots);
  }

  function maybeGold() {
    if (game.fusionsSinceGold < CONFIG.goldenEvery) return;
    game.fusionsSinceGold = 0;
    const plain = game.tiles.filter((t) => t && !t.golden);
    if (plain.length) pick(rng, plain).golden = true;
  }

  function tileById(id) {
    return game.tiles.find((t) => t && t.id === id) ?? null;
  }

  game.start = function start() {
    game.screen = 'play';
    game.timeLeft = CONFIG.roundSeconds;
    game.score = 0;
    game.chain = 0;
    game.bestChain = 0;
    game.fused = 0;
    game.attempts = 0;
    game.duds = 0;
    game.hintsUsed = 0;
    game.goldenUsed = 0;
    game.selected = [];
    game.lastFuse = null;
    game.lastDud = null;
    game.hintPair = null;
    game.fusionsSinceGold = 0;
    game.over = false;
    game.particles = [];
    dealRack();
  };

  game.select = function select(id) {
    if (game.screen !== 'play' || game.over) return;
    const tile = tileById(id);
    if (!tile) return;
    const at = game.selected.indexOf(id);
    if (at >= 0) {
      game.selected.splice(at, 1);
      tile.selected = false;
      return;
    }
    if (game.selected.length >= 2) return;
    game.selected.push(id);
    tile.selected = true;
    if (game.selected.length === 2) game.tryFuse();
  };

  game.tryFuse = function tryFuse() {
    const [idA, idB] = game.selected;
    const a = tileById(idA);
    const b = tileById(idB);
    game.attempts++;
    game.hintPair = null;
    const word = a && b ? fuseWord(a.text, b.text) : null;
    if (word) {
      const golden = a.golden || b.golden;
      if (golden) game.goldenUsed++;
      const base = word.length * CONFIG.basePerLetter;
      const mult = chainMultiplier(game.chain + 1) * (golden ? CONFIG.goldenMultiplier : 1);
      const points = Math.round(base * mult);
      game.score += points;
      game.chain++;
      game.bestChain = Math.max(game.bestChain, game.chain);
      game.fused++;
      game.fusionsSinceGold++;
      game.lastFuse = { word, points, golden, at: game.now };
      game.lastDud = null;
      // Burst of sparks from the fused tiles (by rack slot; render places them).
      const fusedSlots = [];
      game.tiles.forEach((t, i) => {
        if (t && (t.id === idA || t.id === idB)) fusedSlots.push(i);
      });
      for (const slot of fusedSlots) {
        for (let i = 0; i < 14; i++) {
          game.particles.push({
            slot,
            vx: (rng() - 0.5) * 320,
            vy: -rng() * 260 - 40,
            life: 0.7 + rng() * 0.5,
            age: 0,
            golden,
          });
        }
      }
      // Free the two slots and deal a fresh pair into them.
      const slots = [];
      game.tiles.forEach((t, i) => {
        if (t && (t.id === idA || t.id === idB)) {
          game.tiles[i] = null;
          slots.push(i);
        }
      });
      game.selected = [];
      dealPairInto(slots);
      maybeGold();
    } else {
      game.duds++;
      game.chain = 0;
      game.lastDud = { a: a?.text ?? '', b: b?.text ?? '', at: game.now };
      game.lastFuse = null;
      for (const t of [a, b]) if (t) t.shake = 0.45;
      game.selected = [];
      if (a) a.selected = false;
      if (b) b.selected = false;
    }
  };

  game.hint = function hint() {
    if (game.screen !== 'play' || game.over) return null;
    if (game.score < CONFIG.hintCost) return null;
    // Find any true pair currently on the rack.
    const live = game.tiles.filter(Boolean);
    for (let i = 0; i < live.length; i++) {
      for (let j = i + 1; j < live.length; j++) {
        if (fuseWord(live[i].text, live[j].text)) {
          game.score -= CONFIG.hintCost;
          game.hintsUsed++;
          game.hintPair = [live[i].id, live[j].id];
          return game.hintPair;
        }
      }
    }
    return null;
  };

  /** Advance the clock by dt seconds; ends the round at zero. */
  game.tick = function tick(dt) {
    game.now += dt;
    for (const t of game.tiles) if (t && t.shake > 0) t.shake = Math.max(0, t.shake - dt);
    game.particles = game.particles.filter((p) => (p.age += dt) < p.life);
    if (game.screen !== 'play' || game.over) return;
    game.timeLeft = Math.max(0, game.timeLeft - dt);
    if (game.timeLeft <= 0) {
      game.over = true;
      game.screen = 'end';
    }
  };

  game.accuracy = function accuracy() {
    return game.attempts ? Math.round((game.fused / game.attempts) * 100) : 100;
  };

  game.rank = function rank() {
    return rankFor(game.score);
  };

  dealRack();
  return game;
}
