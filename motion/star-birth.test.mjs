import { test } from 'node:test';
import assert from 'node:assert/strict';
import { birthState, randomAt, starPosition, wordmarkState, wordmarkPoint } from './star-birth-math.js';

test('wordmark dots converge exactly onto the existing glyph vertices', () => {
  const source = { x: .24, y: .62 };
  const end = wordmarkPoint(source, 18, 3);
  assert.ok(Math.abs(end.x - source.x) < 1e-9 && Math.abs(end.y - source.y) < 1e-9);
  assert.equal(end.u, 1);
  assert.deepEqual(wordmarkState(3), { reveal: 1, dots: 0, done: true });
  assert.deepEqual(wordmarkState(0, true), wordmarkState(3));
  assert.deepEqual(wordmarkState(0), { reveal: 0, dots: 1, done: false });
});

test('star seeds are stable, bounded and not identical', () => {
  assert.equal(randomAt(7, 1), randomAt(7, 1));
  assert.notEqual(randomAt(7, 1), randomAt(8, 1));
  for (let i = 0; i < 100; i++) assert.ok(randomAt(i) >= 0 && randomAt(i) < 1);
});

test('formation ends with the approved bird and skips immediately when requested', () => {
  assert.deepEqual(birthState(0), { reveal: 0, constellation: 1, done: false });
  assert.deepEqual(birthState(4), { reveal: 1, constellation: 0, done: true });
  assert.deepEqual(birthState(0, true), birthState(4));
  let previous = 0;
  for (let t = 0; t <= 4; t += .01) {
    assert.ok(birthState(t).reveal >= previous);
    previous = birthState(t).reveal;
  }
});

test('the same star converges continuously to its final bird coordinate', () => {
  const source = { x: .1, y: -.2 }, bird = { x: 900, y: 400, width: 600, angle: 0 };
  const viewport = { width: 1440, height: 900, heroHeight: 850 };
  const end = starPosition(source, 10, 4, bird, viewport, 0);
  assert.ok(Math.abs(end.x - 960) < 1e-6 && Math.abs(end.y - 280) < 1e-6);
  assert.equal(end.u, 1);
  let previous = starPosition(source, 10, 0, bird, viewport);
  for (let t = .01; t <= 4; t += .01) {
    const next = starPosition(source, 10, t, bird, viewport);
    assert.ok(Math.hypot(next.x - previous.x, next.y - previous.y) < 12);
    previous = next;
  }
});
