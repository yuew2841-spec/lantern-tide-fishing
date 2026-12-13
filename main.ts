// Lantern Tide's hand-in program (Node 22+, standard library only). The game
// itself is the static site under game/ — plain files a desktop browser
// loads offline. This program copies game/ and screenshots/ beside it into
// /output (or MAKEFUN_OUTPUT_DIR outside the grader) and writes
// /output/dossier.json with the vendored make.fun library, so the judge's
// summary is built from exactly the files handed in.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//   node serve.ts        # play it locally on http://localhost:8080

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps: at most 4 screenshots of 256 KiB each, at most 993
// entries and 48 MiB under game/, no game/ path over 1000 bytes, and the
// dossier text held to 160 KiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`Lantern Tide handed in: game/, screenshots/ and dossier.json are in ${out}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`No dossier.json written — the entry breaks a cap: ${err.message}`);
  console.error('Check screenshots/ (3-4 images, each at most 256 KiB) and game/ (size and file count).');
  process.exitCode = 1;
}
