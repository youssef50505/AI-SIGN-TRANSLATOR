// Puts MediaPipe's wasm runtime and the hand model where the built app can serve
// them itself, in public/mediapipe/ (git-ignored).
//
// The wasm comes out of the installed @mediapipe/tasks-vision package, so it is
// always the version the JS API expects. The model is downloaded once and pinned
// by sha256: a changed file fails the build instead of running silently.
import { createHash } from 'node:crypto';
import { copyFile, mkdir, readFile, writeFile, access } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const out = path.join(root, 'public', 'mediapipe');
const wasmOut = path.join(out, 'wasm');
const MODEL = {
  url: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
  file: 'hand_landmarker.task',
  sha256: 'fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1',
};
// The module variants are for bundlers that load wasm as an ES module; this app
// loads the classic build, so only the simd and nosimd runtimes are shipped.
const WASM = [
  'vision_wasm_internal.js', 'vision_wasm_internal.wasm',
  'vision_wasm_nosimd_internal.js', 'vision_wasm_nosimd_internal.wasm',
];

const exists = (file) => access(file).then(() => true, () => false);

await mkdir(wasmOut, { recursive: true });

const wasmSrc = path.join(root, 'node_modules', '@mediapipe', 'tasks-vision', 'wasm');
for (const file of WASM) {
  await copyFile(path.join(wasmSrc, file), path.join(wasmOut, file));
}

const modelPath = path.join(out, MODEL.file);
if (!(await exists(modelPath))) {
  const response = await fetch(MODEL.url);
  if (!response.ok) throw new Error(`prepare-mediapipe: model download failed with HTTP ${response.status}`);
  await writeFile(modelPath, Buffer.from(await response.arrayBuffer()));
}
const digest = createHash('sha256').update(await readFile(modelPath)).digest('hex');
if (digest !== MODEL.sha256) {
  throw new Error(`prepare-mediapipe: ${MODEL.file} has sha256 ${digest}, expected ${MODEL.sha256}`);
}
console.log('prepare-mediapipe: wasm runtime and hand model are in public/mediapipe/');
