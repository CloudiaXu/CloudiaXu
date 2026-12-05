import { birthState, ease, randomAt, starPosition } from './star-birth-math.js?v=words-v1';
import { createTextConstellation } from './text-constellation.js?v=mobile-animation-v4';

export function createStarBirth(reduced) {
  const root = document.documentElement;
  const navigation = performance.getEntriesByType('navigation')[0];
  let skipped = reduced.matches || !!location.hash || scrollY > 20 || navigation?.type === 'back_forward';
  let startedAt = null, samples = [], edges = [], positions = [], elapsed = 0, bird, progress = 0;
  let state = birthState(0, skipped);
  const wordmark = createTextConstellation(reduced);
  const finish = () => {
    skipped = true; state = birthState(0, true); root.dataset.starBirth = 'complete';
    delete root.dataset.opening;
  };
  addEventListener('wheel', finish, { passive: true, once: true });
  addEventListener('pointerdown', event => {
    if (event.target instanceof Element && event.target.closest('a,button,summary,input,select,textarea')) finish();
  }, { passive: true });
  addEventListener('keydown', event => {
    if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' ', 'Tab', 'Escape'].includes(event.key)) finish();
  });
  let viewportWidth = innerWidth;
  addEventListener('resize', () => {
    if (innerWidth !== viewportWidth && startedAt !== null) finish();
    viewportWidth = innerWidth;
  }, { passive: true });
  reduced.addEventListener('change', () => { if (reduced.matches) finish(); });

  function prepare(baseline, count) {
    const total = innerWidth < 900 ? 170 : 310;
    samples = Array.from({ length: total }, (_, j) => {
      const i = Math.floor(j / total * count) * 3;
      return { x: (baseline[i] - 17) / 58, y: -(baseline[i + 1] + 3.5) / 58 };
    });
    // A fixed, sparse anatomical graph avoids arbitrary links and reconnect pops.
    edges = [];
    samples.forEach((a, i) => {
      samples.map((b, j) => ({ j, distance: Math.hypot(a.x - b.x, a.y - b.y) }))
        .filter(v => v.j > i && v.distance < .1 && v.distance > .008)
        .sort((a, b) => a.distance - b.distance).slice(0, 3)
        .forEach(v => edges.push([i, v.j]));
    });
  }

  function update(time, pose, journey) {
    bird = pose; progress = journey;
    if (!samples.length) return { reveal: 1 };
    if (startedAt === null) startedAt = time;
    if (journey > .025 || scrollY > 24) finish();
    elapsed = Math.max(0, time - startedAt);
    if (skipped || elapsed >= 1.9) delete root.dataset.opening;
    else if (root.dataset.opening === 'active') {
      root.style.setProperty('--opening-cover', String(1 - ease((elapsed - .2) / 1.7)));
    }
    state = birthState(elapsed, skipped);
    wordmark.update(elapsed, skipped);
    const stage = state.done ? 'complete' : elapsed < .9 ? 'stars' : 'connecting';
    if (root.dataset.starBirth !== stage) root.dataset.starBirth = stage;
    return state;
  }

  function draw(ctx, time) {
    if (!bird || !samples.length) return;
    wordmark.draw();
    const viewport = { width: innerWidth, height: innerHeight, heroHeight: bird.heroHeight };
    const hero = Math.max(0, 1 - progress);
    if (state.constellation > 0 && !state.done) {
      positions = samples.map((point, index) => starPosition(point, index, elapsed, bird, viewport, bird.phase));
      ctx.lineWidth = .55;
      const reach = Math.max(35, Math.min(125, bird.width * .17));
      for (const [i, j] of edges) {
        const a = positions[i], b = positions[j];
        const distance = Math.hypot(a.x - b.x, a.y - b.y);
        if (distance > reach) continue;
        const formed = Math.min(a.u, b.u);
        const alpha = Math.max(0, 1 - distance / reach) ** 2 * (.08 + formed * .48) * state.constellation;
        ctx.strokeStyle = `rgba(155,213,239,${alpha})`;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
      positions.forEach((point, j) => {
        const size = j % 13 === 0 ? 2 : .7 + randomAt(j, 5) * .55;
        const alpha = (.35 + randomAt(j, 6) * .6) * state.constellation;
        ctx.fillStyle = `rgba(${j % 13 === 0 ? '224,243,250' : '122,194,229'},${alpha})`;
        ctx.beginPath(); ctx.arc(point.x, point.y, size, 0, Math.PI * 2); ctx.fill();
        if (j % 13 === 0) {
          ctx.strokeStyle = `rgba(178,224,244,${alpha * .45})`;
          ctx.beginPath(); ctx.moveTo(point.x - size * 2, point.y); ctx.lineTo(point.x + size * 2, point.y);
          ctx.moveTo(point.x, point.y - size * 2); ctx.lineTo(point.x, point.y + size * 2); ctx.stroke();
        }
      });
    }
    if (hero > 0) {
      const count = innerWidth < 900 ? 14 : 32;
      for (let j = 0; j < count; j++) {
        const x = innerWidth * ((innerWidth < 900 ? .04 : .46) + randomAt(j, 21) * (innerWidth < 900 ? .92 : .53));
        const y = innerWidth < 900 ? 65 + randomAt(j, 22) * 190 : 80 + randomAt(j, 22) * (Math.min(innerHeight, bird.heroHeight) - 150);
        const pulse = reduced.matches ? .3 : .25 + Math.sin(time * .55 + j) * .12;
        ctx.fillStyle = `rgba(148,195,219,${pulse * hero})`;
        ctx.beginPath(); ctx.arc(x, y, j % 7 === 0 ? 1.3 : .65, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (reduced.matches || state.reveal < .35) return;
    const count = innerWidth < 900 ? 8 : 16;
    const tip = starPosition({ x: .28, y: -.38 }, 0, 4, bird, viewport, bird.phase);
    for (let j = 0; j < count; j++) {
      const age = (time * .22 + randomAt(j, 31)) % 1;
      const drift = j % 3 === 0 ? 1 - age : age;
      const x = tip.x + bird.width * drift * .22;
      const y = tip.y + bird.width * (-drift * .1 + Math.sin(drift * 4 + j) * drift * .025);
      const alpha = Math.sin(age * Math.PI) ** 2 * state.reveal * (hero * .5 + .08);
      ctx.fillStyle = `rgba(164,216,243,${alpha})`;
      ctx.beginPath(); ctx.arc(x, y, j % 5 === 0 ? 1.45 : .8, 0, Math.PI * 2); ctx.fill();
    }
  }
  return { prepare, update, draw, measure: wordmark.measure };
}
