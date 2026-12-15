import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const srcDir = resolve(rootDir, 'node_modules', 'stockfish.js');
const destDir = resolve(rootDir, 'public', 'engine');

mkdirSync(destDir, { recursive: true });

const files = ['stockfish.js', 'stockfish.wasm'];
for (const file of files) {
  const from = resolve(srcDir, file);
  const to = resolve(destDir, file);
  if (!existsSync(from)) {
    throw new Error(`Missing Stockfish engine file: ${from}`);
  }
  copyFileSync(from, to);
  console.log(`[copy-engine] Copied ${file} -> public/engine/${file}`);
}
