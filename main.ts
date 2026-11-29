// Ember Clash — the entry program (Node 22, standard library only). It
// hands the game in: copies game/ and screenshots/ from beside this file to
// /output (or MAKEFUN_OUTPUT_DIR outside the grader) and writes
// /output/dossier.json with buildDossier from vendor/makefun-game.ts, the
// kit's library copied unchanged. Run it locally with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps: at most 4 screenshots of 256 KiB each, game/ at most
// 993 entries and 48 MiB, index.html at most 1 MiB, dossier text 160 KiB.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function listAll(dir, rel = '') {
  const found = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = rel ? `${rel}/${e.name}` : e.name;
    if (e.isDirectory()) found.push(...listAll(join(dir, e.name), p));
    else if (e.isFile()) found.push({ path: p, bytes: lstatSync(join(dir, e.name)).size });
  }
  return found;
}

// Every refusal buildDossier would make, one line each, so a local run
// shows all of them at once instead of stopping at the first.
function refusals() {
  const bad = [];
  const gameDir = join(out, 'game');
  if (!existsSync(gameDir)) return ['dossier: game/ is missing (it holds index.html and the game files)'];
  const files = listAll(gameDir);
  if (files.length > caps.game_max_files) bad.push(`dossier cap: game/ has ${files.length} entries (max ${caps.game_max_files})`);
  const total = files.reduce((s, f) => s + f.bytes, 0);
  if (total > caps.game_max_bytes) bad.push(`dossier cap: game/ files come to ${total} bytes (max ${caps.game_max_bytes})`);
  const index = files.find((f) => f.path === 'index.html');
  if (!index) bad.push('dossier: game/index.html is missing');
  else if (index.bytes > 1048576) bad.push(`dossier cap: game/index.html is ${index.bytes} bytes (max 1048576)`);
  const shotsDir = join(out, 'screenshots');
  if (!existsSync(shotsDir)) {
    bad.push('dossier: screenshots/ is missing');
  } else {
    const shots = readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort();
    if (shots.length === 0) bad.push('dossier: screenshots/ holds no image');
    if (shots.length > 4) bad.push(`dossier cap: screenshots/ has ${shots.length} files (max 4)`);
    for (const name of shots) {
      const size = lstatSync(join(shotsDir, name)).size;
      if (size > 262144) bad.push(`dossier cap: screenshots/${name} is ${size} bytes (max 262144)`);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) bad.push(`dossier: screenshots/${name} has an invalid name`);
    }
  }
  return bad;
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`dossier written to ${join(out, 'dossier.json')}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error('dossier refused:');
  for (const line of refusals()) console.error(`  ${line}`);
  if (refusals().length === 0) console.error(`  ${err.message}`);
  process.exitCode = 1;
}
