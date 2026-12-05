import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pathPoint, ringPoint, spring, linkOpacity, braidOffset } from './network-math.js';

test('braid strands taper, stay bounded and cross rather than run in parallel', () => {
  for (let strand = 0; strand < 7; strand++) {
    assert.ok(Math.abs(braidOffset(strand, 7, 0, 0)) < 1e-9);
    assert.ok(Math.abs(braidOffset(strand, 7, 1, 10)) < 1e-9);
    for (let j = 0; j <= 100; j++) assert.ok(Math.abs(braidOffset(strand, 7, j / 100, 12)) <= 18 * 1.24);
  }
  const gaps = Array.from({ length: 100 }, (_, j) => braidOffset(0, 7, j / 100, 3) - braidOffset(3, 7, j / 100, 3));
  assert.ok(gaps.some(v => v > 1) && gaps.some(v => v < -1));
});

test('paths cover every segment uniformly and retain endpoints', () => {
  const vertices = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 30 }];
  assert.deepEqual(pathPoint(vertices, 0), vertices[0]);
  assert.deepEqual(pathPoint(vertices, .5), { x: 10, y: 10 });
  assert.deepEqual(pathPoint(vertices, 1), vertices[2]);
  assert.deepEqual(pathPoint([{ x: 1, y: 2 }, { x: 1, y: 2 }], .5), { x: 1, y: 2 });
});

test('rings remain closed with a stable center', () => {
  const a = ringPoint(0, 40, 100, 50, 20), b = ringPoint(40, 40, 100, 50, 20);
  assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 1e-9);
});

test('springs converge at 30, 60 and 120Hz without changing identity', () => {
  for (const fps of [30, 60, 120]) {
    const node = { x: 0, y: 0, vx: 0, vy: 0 };
    for (let frame = 0; frame < fps * 3; frame++) spring(node, 100, 200, 1 / fps);
    assert.ok(Math.hypot(node.x - 100, node.y - 200) < .001);
    spring(node, -20, -40, 10);
    assert.ok(Number.isFinite(node.x) && Number.isFinite(node.y));
    spring(node, 10, 20, .016, true);
    assert.deepEqual(node, { x: 10, y: 20, vx: 0, vy: 0 });
  }
});

test('links fade continuously at their distance threshold', () => {
  assert.equal(linkOpacity(100, 100), 0);
  assert.equal(linkOpacity(120, 100), 0);
  assert.equal(linkOpacity(0, 100), 1);
  assert.ok(linkOpacity(99, 100) < .001);
  assert.ok(linkOpacity(30, 100) > linkOpacity(70, 100));
});
