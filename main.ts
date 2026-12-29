// HEFT entry point for make.fun (Node 22, standard library only).
// Writes fresh copies of game/ and screenshots/ into /output (or MAKEFUN_OUTPUT_DIR) via
// readFileSync + writeFileSync (never cpSync or copyFileSync) and emits /output/dossier.json
// using the unchanged kit library in vendor/makefun-game.ts.

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Recursively write fresh copies of regular files from `srcDir` into `dstDir` in sorted order. */
function emitTreeFresh(srcDir: string, dstDir: string): void {
  mkdirSync(dstDir, { recursive: true });
  const entries = readdirSync(srcDir, { withFileTypes: true }).sort((a, b) =>
    a.name < b.name ? -1 : a.name > b.name ? 1 : 0,
  );
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    const srcPath = join(srcDir, entry.name);
    const dstPath = join(dstDir, entry.name);
    if (entry.isDirectory()) {
      emitTreeFresh(srcPath, dstPath);
    } else if (entry.isFile()) {
      const bytes = readFileSync(srcPath);
      writeFileSync(dstPath, bytes);
    }
  }
}

function main(): void {
  mkdirSync(OUT_DIR, { recursive: true });
  emitTreeFresh(join(ROOT, 'game'), join(OUT_DIR, 'game'));
  const shotsSrc = join(ROOT, 'screenshots');
  const shotsDst = join(OUT_DIR, 'screenshots');
  mkdirSync(shotsDst, { recursive: true });
  if (existsSync(shotsSrc)) {
    emitTreeFresh(shotsSrc, shotsDst);
  }
  try {
    const dossierBytes = buildDossier(OUT_DIR, CAPS);
    writeFileSync(join(OUT_DIR, 'dossier.json'), dossierBytes);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`main.ts: buildDossier refused output (${err.limit ?? 'rule'}): ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
}

main();
