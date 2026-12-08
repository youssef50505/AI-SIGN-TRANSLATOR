// Publish gates: what a build is not allowed to ship.
//   1. the page loads nothing from another origin
//   2. no pictograph reaches the interface
//   3. the files the app needs at runtime are present in dist/
import { promises as fs } from 'node:fs';
import path from 'node:path';

// An emoji, a dingbat, a hand glyph: anything the interface should say in words.
// The variation selector stands on its own so it never sits inside a class with
// other characters, which would make the class misleading.
export const PICTOGRAPH = /[\u{1F000}-\u{1FAFF}\u{2190}-\u{21FF}\u{2300}-\u{27BF}\u{2B00}-\u{2BFF}\u{1F1E6}-\u{1F1FF}]|\uFE0F/u;

// A resource the page loads. A plain link to another site is not a request.
const REMOTE = /\bsrc\s*=\s*["'](https?:\/\/[^"']+)["']|<link[^>]+href\s*=\s*["'](https?:\/\/[^"']+)["']|url\(\s*["']?(https?:\/\/[^"')]+)/gi;

export const findRemoteResources = (text) =>
  [...text.matchAll(REMOTE)].map((match) => match[1] ?? match[2] ?? match[3]);

export const findPictographs = (text) => [...text.matchAll(new RegExp(PICTOGRAPH, 'gu'))].map((m) => m[0]);

const walk = async (dir) => {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(full)));
    else files.push(full);
  }
  return files;
};

// Files the built app cannot start without.
export const REQUIRED = [
  'index.html',
  'mediapipe/hand_landmarker.task',
  'mediapipe/wasm/vision_wasm_internal.wasm',
  'mediapipe/wasm/vision_wasm_nosimd_internal.wasm',
];

export const checkDist = async (root) => {
  const problems = [];
  const files = await walk(root);
  for (const required of REQUIRED) {
    if (!files.includes(path.join(root, required))) problems.push(`dist/${required} is missing`);
  }
  for (const file of files) {
    if (!/\.(html|css|js|mjs|json|svg|txt)$/.test(file)) continue;
    const rel = path.relative(root, file);
    const text = await fs.readFile(file, 'utf8');
    for (const url of findRemoteResources(text)) problems.push(`${rel} loads a third-party resource: ${url}`);
    const glyphs = findPictographs(text);
    if (glyphs.length) problems.push(`${rel} contains ${glyphs.length} pictograph(s): ${[...new Set(glyphs)].join(' ')}`);
  }
  return problems;
};

if (import.meta.filename === process.argv[1]) {
  const root = path.resolve(process.argv[2] ?? 'dist');
  const problems = await checkDist(root);
  if (problems.length) {
    for (const problem of problems) console.error(`gates: ${problem}`);
    console.error('gates: the publish gates refused this build');
    process.exit(1);
  }
  console.log(`gates: dist/ passes (no third-party loads, no pictographs, runtime files present)`);
}
