// main.ts — hands Stillwater Angler in: copies game/ and screenshots/ from
// this repository to the output directory and writes dossier.json there with
// the kit's buildDossier, byte for byte as the scorer rebuilds it.
//
// Output directory: MAKEFUN_OUTPUT_DIR when set (a relative path resolves
// from the repository root, an absolute path is used as-is), else /output,
// where the grader mounts it. The directory is never deleted; files are
// written over whatever is there, and both grader runs write the same bytes.

import {
  copyFileSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync,
} from 'node:fs';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));

function outputDir(): string {
  const env = process.env.MAKEFUN_OUTPUT_DIR;
  if (!env) return '/output';
  return isAbsolute(env) ? env : resolve(repoRoot, env);
}

// Copy a directory tree of plain files, creating directories as needed and
// visiting entries in sorted order so the result never depends on the
// filesystem's own ordering.
function copyTree(from: string, to: string): number {
  let copied = 0;
  mkdirSync(to, { recursive: true });
  for (const name of readdirSync(from).sort()) {
    const src = join(from, name);
    const dst = join(to, name);
    if (statSync(src).isDirectory()) {
      copied += copyTree(src, dst);
    } else {
      copyFileSync(src, dst);
      copied++;
    }
  }
  return copied;
}

function main(): void {
  const out = outputDir();
  mkdirSync(out, { recursive: true });

  const gameDir = join(repoRoot, 'game');
  const shotsDir = join(repoRoot, 'screenshots');
  if (!existsSync(join(gameDir, 'index.html'))) {
    throw new Error('game/index.html is missing from the repository');
  }
  if (!existsSync(shotsDir)) {
    throw new Error('screenshots/ is missing from the repository');
  }

  const gameFiles = copyTree(gameDir, join(out, 'game'));
  const shotFiles = copyTree(shotsDir, join(out, 'screenshots'));

  const dossier = buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  });
  writeFileSync(join(out, 'dossier.json'), dossier);

  console.log(
    `Stillwater Angler handed in: ${gameFiles} game files, `
    + `${shotFiles} screenshots, dossier ${dossier.length} bytes -> ${out}`,
  );
}

main();
