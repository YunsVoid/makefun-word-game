// Meltword — the hand-in program (Node 22, standard library only).
//
// The game is plain static files in game/ (index.html and its ES modules,
// no library, no network request). This program copies game/ and
// screenshots/ from beside this file to /output and writes
// /output/dossier.json, the summary the judge reads, with the vendored
// make.fun library. Outside the grader, MAKEFUN_OUTPUT_DIR stands in for
// /output:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Serve the game locally with `node serve.ts`, then open http://localhost:8080.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The gate's own caps (competition.yaml): 160 KiB of dossier text, at most
// 4 screenshots of 256 KiB each, game/ within 993 entries and 48 MiB, every
// path under game/ within 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`wrote ${join(out, 'dossier.json')}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`dossier refused: ${err.message} (limit: ${err.limit ?? 'input'})`);
  console.error(listOverflows(join(out, 'game'), join(out, 'screenshots')));
  process.exitCode = 1;
}

// One line per measurement that is over a cap, so a local run shows what to
// fix before submitting.
function listOverflows(gameDir: string, shotsDir: string): string {
  const lines: string[] = [];
  const countEntries = (dir: string): number => {
    let n = 0;
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      n++;
      if (e.isDirectory()) n += countEntries(join(dir, e.name));
    }
    return n;
  };
  const sumBytes = (dir: string): number => {
    let n = 0;
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name);
      if (e.isDirectory()) n += sumBytes(p);
      else n += statSync(p).size;
    }
    return n;
  };
  const gameEntries = countEntries(gameDir);
  const gameBytes = sumBytes(gameDir);
  if (gameEntries > 993) lines.push(`game: ${gameEntries} entries, over the 993 cap`);
  if (gameBytes > 50331648) lines.push(`game: ${gameBytes} bytes, over the 48 MiB cap`);
  const shots = readdirSync(shotsDir);
  if (shots.length > 4) lines.push(`screenshots: ${shots.length} files, over the 4 cap`);
  for (const s of shots) {
    const size = statSync(join(shotsDir, s)).size;
    if (size > 262144) lines.push(`screenshots/${s}: ${size} bytes, over the 256 KiB cap`);
  }
  return lines.length ? lines.join('\n') : 'no local measurement is over a cap; see the refusal above';
}
