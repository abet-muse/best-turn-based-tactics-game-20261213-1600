// Ember Banner — Ashen Vale Tactics: the hand-in program (Node 22, standard
// library only). The game itself is this directory's game/ folder: plain static
// files a desktop browser plays offline. This program copies game/ and
// screenshots/ to the output directory and writes dossier.json there with the
// vendored make.fun library, exactly as the gate rebuilds it.
//
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play locally: node serve.ts   (then open http://localhost:8080)

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The gate's caps for this bounty: 4 screenshots of at most 256 KiB, at most
// 993 entries and 48 MiB under game/, paths of at most 1000 bytes.
const gateCaps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
}

try {
  const dossier = buildDossier(outputDir, gateCaps);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  // The dossier embeds the four screenshots and the game's source outline; the
  // judge reads that, so its size is the entry's vital sign — print it plainly.
  console.log(`Ember Banner handed in: dossier.json is ${dossier.length} bytes.`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: buildDossier refused this entry: ${err.message}`);
    console.error('Fix the named file or cap, re-run this program locally, and only then submit.');
    process.exitCode = 1;
  } else {
    throw err;
  }
}
