import assert from 'node:assert/strict';
import { test } from 'node:test';
import { insideBird } from './bird-sampling.js';

test('preserves disconnected upper and right feathers as bird anatomy', () => {
  for (const [x, y] of [[430, 180], [535, 240], [685, 140], [820, 250], [750, 420]]) {
    assert.equal(insideBird(x, y), true, `${x},${y} must be retained`);
  }
});

test('rejects the text, navigation, river and background outside the bird', () => {
  for (const [x, y] of [[200, 200], [650, 30], [430, 340], [600, 500], [870, 80]]) {
    assert.equal(insideBird(x, y), false, `${x},${y} must be excluded`);
  }
});
