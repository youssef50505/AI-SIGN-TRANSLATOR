import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { findRemoteResources, findPictographs, checkDist, REQUIRED } from '../scripts/gates.mjs';

test('a remote script or stylesheet is a third-party load', () => {
  assert.deepEqual(findRemoteResources('<script src="https://cdn.example.com/a.js"></script>'), ['https://cdn.example.com/a.js']);
  assert.deepEqual(findRemoteResources('<link rel="stylesheet" href="https://fonts.example.com/x.css">'), ['https://fonts.example.com/x.css']);
  assert.deepEqual(findRemoteResources('body { background: url("https://img.example.com/a.png") }'), ['https://img.example.com/a.png']);
});

test('a link to another site is not a load', () => {
  assert.deepEqual(findRemoteResources('<a href="https://github.com/youssef50505">source</a>'), []);
  assert.deepEqual(findRemoteResources('<script src="/assets/index.js"></script>'), []);
});

test('pictographs are found in text', () => {
  assert.deepEqual(findPictographs('Saved \u{2705} done'), ['\u2705']);
  assert.deepEqual(findPictographs('plain words'), []);
});

const buildFixture = async (files) => {
  const root = await mkdtemp(path.join(tmpdir(), 'gates-'));
  for (const required of REQUIRED) {
    await mkdir(path.join(root, path.dirname(required)), { recursive: true });
    await writeFile(path.join(root, required), '');
  }
  for (const [name, body] of Object.entries(files)) {
    await mkdir(path.join(root, path.dirname(name)), { recursive: true });
    await writeFile(path.join(root, name), body);
  }
  return root;
};

test('a clean dist passes', async () => {
  const root = await buildFixture({ 'index.html': '<link rel="stylesheet" href="/assets/a.css"><script src="/assets/a.js"></script>' });
  try {
    assert.deepEqual(await checkDist(root), []);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('a dist that loads a CDN or holds a pictograph is refused', async () => {
  const root = await buildFixture({ 'index.html': '<script src="https://cdn.example.com/a.js"></script><p>ready \u{1F44D}</p>' });
  try {
    const problems = await checkDist(root);
    assert.ok(problems.some((p) => p.includes('third-party resource')), problems.join('\n'));
    assert.ok(problems.some((p) => p.includes('pictograph')), problems.join('\n'));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('a dist without the wasm runtime or the hand model is refused', async () => {
  const root = await buildFixture({ 'index.html': '<p>hi</p>' });
  try {
    await rm(path.join(root, 'mediapipe/hand_landmarker.task'));
    const problems = await checkDist(root);
    assert.ok(problems.some((p) => p.includes('hand_landmarker.task')), problems.join('\n'));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
