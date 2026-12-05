const clamp = value => Math.max(0, Math.min(1, value));
export const ease = value => { const t = clamp(value); return clamp(t * t * t * (t * (t * 6 - 15) + 10)); };

export function randomAt(index, salt = 0) {
  let value = Math.imul(index + 1, 374761393) ^ Math.imul(salt + 1, 668265263);
  value = Math.imul(value ^ value >>> 13, 1274126177);
  return ((value ^ value >>> 16) >>> 0) / 4294967296;
}

export function birthState(elapsed, skip = false) {
  if (skip) return { reveal: 1, constellation: 0, done: true };
  return { reveal: ease((elapsed - 1.85) / 1.7),
    constellation: 1 - ease((elapsed - 2.55) / 1.15), done: elapsed >= 3.7 };
}

export function wordmarkState(elapsed, skip = false) {
  if (skip) return { reveal: 1, dots: 0, done: true };
  return { reveal: ease((elapsed - .8) / 1.35), dots: 1 - ease((elapsed - 1.7) / .85), done: elapsed >= 2.55 };
}

export function wordmarkPoint(source, index, elapsed) {
  const delay = .08 + randomAt(index, 41) * .32 + source.x * .18;
  const u = ease((elapsed - delay) / 1.4);
  const x = .08 + randomAt(index, 42) * .82, y = .13 + randomAt(index, 43) * .66;
  const arc = Math.sin(u * Math.PI) * .035;
  return { x: x + (source.x - x) * u + arc * Math.sin(index),
    y: y + (source.y - y) * u + arc * Math.cos(index), u };
}

export function starPosition(source, index, elapsed, bird, viewport, phase = 0) {
  const mobile = viewport.width < 900;
  const sx = mobile ? .05 : .45, span = mobile ? .9 : .54;
  const startX = viewport.width * (sx + randomAt(index, 1) * span);
  const startY = mobile ? 72 + randomAt(index, 2) * 175
    : 90 + randomAt(index, 2) * Math.max(100, Math.min(viewport.height, viewport.heroHeight) - 200);
  const delay = .12 + randomAt(index, 3) * .6 + (source.x + .5) * .3;
  const u = ease((elapsed - delay) / 2.2);
  const angle = bird.angle || 0;
  const wing = ease((source.x + .06) / .4) * (1 - ease((source.y + .1) / .25));
  const flap = wing * .12 * Math.sin(phase);
  const dx = source.x + 5 / 58, dy = source.y + 2.5 / 58;
  const localX = -5 / 58 + dx * Math.cos(flap) + dy * Math.sin(flap);
  const localY = -2.5 / 58 - dx * Math.sin(flap) + dy * Math.cos(flap);
  const endX = bird.x + (localX * Math.cos(angle) + localY * Math.sin(angle)) * bird.width;
  const endY = bird.y + (-localX * Math.sin(angle) + localY * Math.cos(angle)) * bird.width;
  const arc = Math.sin(u * Math.PI) * (mobile ? 17 : 45);
  return { x: startX + (endX - startX) * u + arc * Math.sin(randomAt(index, 4) * Math.PI * 2),
    y: startY + (endY - startY) * u + arc * Math.cos(randomAt(index, 4) * Math.PI * 2), u };
}
