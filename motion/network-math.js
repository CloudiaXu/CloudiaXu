export const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
export const smooth = value => value * value * (3 - 2 * value);

export function braidOffset(strand, strands, fraction, time, amplitude = 18) {
  const phase = strand / strands * Math.PI * 2;
  const envelope = Math.sin(clamp(fraction) * Math.PI);
  return envelope * amplitude * (Math.sin(fraction * Math.PI * 4 + time * .22 + phase)
    + .24 * Math.sin(fraction * Math.PI * 7 - time * .15 + phase * 1.7));
}

export function ringPoint(index, count, cx, cy, rx, ry = rx, turns = 1) {
  const angle = index / count * Math.PI * 2 * turns;
  return { x: cx + Math.cos(angle) * rx, y: cy + Math.sin(angle) * ry };
}

export function pathPoint(vertices, fraction) {
  const lengths = vertices.slice(1).map((p, i) => Math.hypot(p.x - vertices[i].x, p.y - vertices[i].y));
  const total = lengths.reduce((a, b) => a + b, 0);
  let distance = clamp(fraction) * total;
  for (let i = 0; i < lengths.length; i++) {
    if (distance <= lengths[i] || i === lengths.length - 1) {
      const u = lengths[i] ? distance / lengths[i] : 0;
      return { x: vertices[i].x + (vertices[i + 1].x - vertices[i].x) * u,
        y: vertices[i].y + (vertices[i + 1].y - vertices[i].y) * u };
    }
    distance -= lengths[i];
  }
  return { ...vertices[0] };
}

export function spring(node, x, y, dt, instant = false) {
  if (instant) { node.x = x; node.y = y; node.vx = node.vy = 0; return; }
  // Bound substeps so a resumed tab or slow touch frame cannot explode.
  const steps = Math.max(1, Math.ceil(dt / .012));
  const h = Math.min(dt, .06) / steps;
  for (let i = 0; i < steps; i++) {
    node.vx += ((x - node.x) * 95 - node.vx * 18) * h;
    node.vy += ((y - node.y) * 95 - node.vy * 18) * h;
    node.x += node.vx * h;
    node.y += node.vy * h;
  }
}

export function linkOpacity(distance, reach) {
  return smooth(clamp(1 - distance / reach));
}
