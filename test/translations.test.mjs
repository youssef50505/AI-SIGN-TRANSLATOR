import test from 'node:test';
import assert from 'node:assert/strict';
import { UI_TRANSLATIONS } from '../src/utils/translations.js';
import { findPictographs } from '../scripts/gates.mjs';

const languages = Object.keys(UI_TRANSLATIONS);

test('both languages define the same keys', () => {
  const [first, ...rest] = languages;
  const expected = Object.keys(UI_TRANSLATIONS[first]).sort();
  for (const language of rest) {
    assert.deepEqual(Object.keys(UI_TRANSLATIONS[language]).sort(), expected, `${language} does not match ${first}`);
  }
});

test('no label is empty', () => {
  for (const language of languages) {
    for (const [key, value] of Object.entries(UI_TRANSLATIONS[language])) {
      assert.equal(typeof value, 'string', `${language}.${key} is not a string`);
      assert.ok(value.trim().length > 0, `${language}.${key} is empty`);
    }
  }
});

test('no label carries a pictograph', () => {
  for (const language of languages) {
    for (const [key, value] of Object.entries(UI_TRANSLATIONS[language])) {
      assert.deepEqual(findPictographs(value), [], `${language}.${key} still holds a pictograph`);
    }
  }
});
