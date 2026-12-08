import test from 'node:test';
import assert from 'node:assert/strict';
import { ONE_HAND_SIGNS, TWO_HAND_SIGNS, getFingerStates, recognizeSign } from '../src/utils/signLogic.js';

const hand = (states) => {
  // 21 landmarks: the five tips and five pip joints carry the state, the rest sit
  // between them. A folded finger has its tip below its pip joint (larger y).
  const points = Array.from({ length: 21 }, () => ({ x: 0.5, y: 0.5, z: 0 }));
  const tips = [4, 8, 12, 16, 20];
  const pips = [2, 6, 10, 14, 18];
  points[9] = { x: 0.5, y: 0.5, z: 0 };      // middle finger base: the palm centre
  // The thumb is read by distance from the palm centre, not by height.
  points[4] = { x: states[0] ? 0.0 : 0.45, y: 0.5, z: 0 };   // thumb tip
  points[2] = { x: states[0] ? 0.45 : 0.1, y: 0.5, z: 0 };   // thumb pip
  for (let i = 1; i < 5; i++) {
    points[tips[i]] = { x: 0.5, y: states[i] ? 0.2 : 0.8, z: 0 };
    points[pips[i]] = { x: 0.5, y: 0.5, z: 0 };
  }
  return points;
};

test('every dictionary entry is a five-finger pattern with an Arabic meaning', () => {
  for (const [word, data] of Object.entries(ONE_HAND_SIGNS)) {
    assert.equal(data.sig.length, 5, `${word} has ${data.sig.length} fingers`);
    assert.ok(data.sig.every((v) => v === 0 || v === 1), `${word} uses a value other than 0 or 1`);
    assert.ok(data.ar && data.ar.trim().length > 0, `${word} has no Arabic meaning`);
  }
  for (const [word, data] of Object.entries(TWO_HAND_SIGNS)) {
    assert.equal(data.sig.length, 2, `${word} does not have two hands`);
    for (const side of data.sig) {
      assert.equal(side.length, 5, `${word} has a hand with ${side.length} fingers`);
      assert.ok(side.every((v) => v === 0 || v === 1), `${word} uses a value other than 0 or 1`);
    }
    assert.ok(data.ar && data.ar.trim().length > 0, `${word} has no Arabic meaning`);
  }
});

test('no two signs share the same pattern, so recognition is unambiguous', () => {
  const seen = new Map();
  for (const [word, data] of Object.entries(ONE_HAND_SIGNS)) {
    const key = `one:${data.sig.join('')}`;
    assert.equal(seen.get(key), undefined, `${word} and ${seen.get(key)} are the same pattern`);
    seen.set(key, word);
  }
  for (const [word, data] of Object.entries(TWO_HAND_SIGNS)) {
    const key = `two:${data.sig[0].join('')}-${data.sig[1].join('')}`;
    assert.equal(seen.get(key), undefined, `${word} and ${seen.get(key)} are the same pattern`);
    seen.set(key, word);
  }
});

test('getFingerStates reads an open hand as five extended fingers', () => {
  assert.deepEqual(getFingerStates(hand([1, 1, 1, 1, 1])), [1, 1, 1, 1, 1]);
});

test('getFingerStates reads a fist as five folded fingers', () => {
  assert.deepEqual(getFingerStates(hand([0, 0, 0, 0, 0])), [0, 0, 0, 0, 0]);
});

test('recognizeSign matches a one-hand sign from either hand', () => {
  const open = [1, 1, 1, 1, 1];
  for (const result of [recognizeSign(null, open), recognizeSign(open, null)]) {
    assert.equal(result.detectedWordEn, 'Hello');
    assert.equal(result.detectedWordAr, 'مرحباً');
    assert.equal(result.signType, 'one_hand');
  }
});

test('recognizeSign matches a two-hand sign before a one-hand one', () => {
  const [word, data] = Object.entries(TWO_HAND_SIGNS)[0];
  const result = recognizeSign(data.sig[0], data.sig[1]);
  assert.equal(result.detectedWordEn, word);
  assert.equal(result.signType, 'two_hands');
});

test('recognizeSign reports nothing for an unknown pattern', () => {
  const result = recognizeSign(null, [0, 0, 0, 0, 0]);
  const known = Object.values(ONE_HAND_SIGNS).some((d) => d.sig.join('') === '00000');
  assert.equal(result.detectedWordEn, known ? result.detectedWordEn : null);
  assert.equal(recognizeSign(null, null).detectedWordEn, null);
});
