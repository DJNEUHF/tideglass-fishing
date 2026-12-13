// main.ts — Tideglass submission packager.
// Copies game/ and screenshots/ beside this file into the output
// directory, runs preflight checks, and writes dossier.json via the
// vendored make.fun game kit. Runs directly under Node 22+ (erasable
// type annotations only, no build step).

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync,
  statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot: string = dirname(fileURLToPath(import.meta.url));
const gameDir: string = join(repoRoot, 'game');
const screenshotsDir: string = join(repoRoot, 'screenshots');
const outputDir: string = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const problems: string[] = [];

function listFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full: string = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listFiles(full));
    else if (entry.isFile()) out.push(full);
  }
  return out;
}

// Preflight 1: the game entry point must exist.
if (!existsSync(join(gameDir, 'index.html'))) {
  problems.push('game/index.html is missing');
}

// Preflight 2: the game must be fully offline — no network references
// of any kind inside game/.
const NETWORK_PATTERNS: RegExp[] = [
  /https?:\/\//,
  /\bfetch\s*\(/,
  /XMLHttpRequest/,
  /WebSocket/,
  /sendBeacon/,
];
let gameFiles: string[] = [];
let gameBytes: number = 0;
if (existsSync(gameDir)) {
  gameFiles = listFiles(gameDir);
  for (const file of gameFiles) {
    gameBytes += statSync(file).size;
    const rel: string = relative(repoRoot, file);
    if (Buffer.byteLength(rel, 'utf8') > CAPS.game_path_max_bytes) {
      problems.push('path too long: ' + rel);
    }
    if (/\.(html|js|css|json|txt|md)$/i.test(file)) {
      const text: string = readFileSync(file, 'utf8');
      for (const pattern of NETWORK_PATTERNS) {
        if (pattern.test(text)) {
          problems.push('network reference ' + String(pattern) + ' in ' + rel);
        }
      }
    }
  }
  if (gameFiles.length > CAPS.game_max_files) {
    problems.push('too many game files: ' + gameFiles.length);
  }
  if (gameBytes > CAPS.game_max_bytes) {
    problems.push('game too large: ' + gameBytes + ' bytes');
  }
} else {
  problems.push('game/ directory is missing');
}

// Preflight 3: 3–4 screenshots, each within the byte cap.
let screenshots: string[] = [];
if (existsSync(screenshotsDir)) {
  screenshots = listFiles(screenshotsDir)
    .filter((f: string): boolean => /\.(jpe?g|png)$/i.test(f));
  if (screenshots.length < 3 || screenshots.length > CAPS.screenshots.max) {
    problems.push('expected 3-' + CAPS.screenshots.max +
      ' screenshots, found ' + screenshots.length);
  }
  for (const shot of screenshots) {
    const size: number = statSync(shot).size;
    if (size > CAPS.screenshots.max_bytes) {
      problems.push('screenshot too large (' + size + ' bytes): ' +
        relative(repoRoot, shot));
    }
  }
} else {
  problems.push('screenshots/ directory is missing');
}

if (problems.length > 0) {
  console.error('Tideglass preflight FAILED:');
  for (const problem of problems) console.error('  - ' + problem);
  process.exit(1);
}
console.log('Tideglass preflight OK: ' + gameFiles.length +
  ' game files (' + gameBytes + ' bytes), ' + screenshots.length +
  ' screenshots, fully offline.');

// Copy the deliverables into the output directory.
mkdirSync(outputDir, { recursive: true });
cpSync(gameDir, join(outputDir, 'game'), { recursive: true });
cpSync(screenshotsDir, join(outputDir, 'screenshots'), { recursive: true });
console.log('Copied game/ and screenshots/ to ' + outputDir);

// Build and write the dossier with the competition caps. The vendored
// library reads game/ and screenshots/ from the output directory and
// returns the exact dossier.json text; the gate rebuilds it and
// compares byte for byte, so write it verbatim — no added newline,
// no reformatting.
const dossierText: string = buildDossier(outputDir, CAPS);
writeFileSync(join(outputDir, 'dossier.json'), dossierText, 'utf8');
console.log('Wrote dossier.json (' +
  Buffer.byteLength(dossierText, 'utf8') + ' bytes) to ' + outputDir);
