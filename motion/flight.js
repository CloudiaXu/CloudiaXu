// One persistent flock of particle identities. Scroll position is the shared
// clock for page and bird; elapsed time is used only for continuous wingbeats.
import { createReferenceBird } from './reference-bird.js?v=stars-v1';
import { createLivingNetwork } from './living-network.js?v=mobile-animation-v4';
import { braidOffset } from './network-math.js';

export function createFlight({ scene, baseline, count, birdCount, waveCount, graphics }) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const sections = [...document.querySelectorAll('main > section, footer#contact')];
  const network = createLivingNetwork({ reduced, sections });
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const smooth = v => v * v * (3 - 2 * v);
  const wing = new Float32Array(count), tail = new Float32Array(count);
  let bounds = [], progress = 0, phase = 0, previous = performance.now();
  let pose;
  let referenceBird;
  let particlesReady = false;
  scene.particles.points.visible = false;
  scene.particles.links.visible = false;
  const mobile = () => innerWidth < 900;
  const measure = () => {
    bounds = sections.map(el => ({ top: el.getBoundingClientRect().top + scrollY, height: el.offsetHeight }));
  };
  // Observe layout only. Wheel, touch, keyboard, history and anchor scrolling
  // belong entirely to the browser: no locks, thresholds, cancellation or panels.
  const observer = new ResizeObserver(measure);
  observer.observe(document.body);
  sections.forEach(el => observer.observe(el));
  addEventListener('resize', measure, { passive: true });
  document.fonts.ready.then(measure);
  measure();
  function scrollProgress() {
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - innerHeight);
    const inset = mobile() ? 132 : 150;
    const stops = bounds.map((b, i) => i === 0 ? 0 : clamp(b.top - inset, 0, maxScroll));
    let index = 0;
    while (index < bounds.length - 1 && scrollY >= stops[index + 1] - .5) index++;
    const current = bounds[index], next = bounds[index + 1];
    const departure = Math.min(stops[index + 1] ?? maxScroll, stops[index] + Math.max(0, current.height - innerHeight));
    progress = index + (next ? clamp((scrollY - departure) / Math.max(1, stops[index + 1] - departure), 0, 1) : 0);
    const journey = String(Math.round(progress));
    if (document.documentElement.dataset.journey !== journey) document.documentElement.dataset.journey = journey;
    const crossing = String(!mobile() && progress % 1 > .08 && progress % 1 < .92);
    if (document.documentElement.dataset.transitioning !== crossing) document.documentElement.dataset.transitioning = crossing;
    return progress;
  }

  function prepare() {
    network.prepareBird(baseline, birdCount);
    scene.particles.opts.color = 0x86cfff;
    scene.particles.fillParticleColors();
    createReferenceBird(scene, graphics).then(mesh => {
      referenceBird = mesh;
    }).catch(error => console.error('[reference bird]', error));
    for (let j = 0; j < count; j++) {
      if (j >= birdCount && j < birdCount + waveCount) continue;
      const k = j * 3, secondary = j >= birdCount + waveCount;
      const px = secondary ? 360 + (baseline[k] - 17 + 28) / 56 * 510 : 350 + (baseline[k] - 17 + 29) / 58 * 530;
      const py = secondary ? 30 + (.5 - (baseline[k + 1] - 1.5) / (56 * 380 / 510)) * 380 : 15 + (.5 - (baseline[k + 1] + 3.5) / (58 * 540 / 530)) * 540;
      wing[j] = smooth(clamp((px - 585) / 215, 0, 1)) * (1 - smooth(clamp((py - 235) / 130, 0, 1)));
      tail[j] = smooth(clamp((px - 630) / 175, 0, 1)) * smooth(clamp((py - 350) / 140, 0, 1));
    }
  }
  // Seven small, distinct choreographies, all within the reserved flight lane.
  // hover, oval, rising S, figure eight, ascending scan, banking arc, landing.
  const choreography = [
    t => [Math.sin(t * .5) * 7, Math.sin(t * .8) * 9, .025 * Math.sin(t * .7), 1],
    t => [Math.cos(t * .6) * 13, Math.sin(t * .6) * 21, .06 * Math.sin(t * .6), .85],
    t => [Math.sin(t * .6) * 13, Math.sin(t * 1.2) * 16, .09 * Math.cos(t * .6), 1.2],
    t => [Math.sin(t * .7) * 15, Math.sin(t * 1.4) * 15, .1 * Math.cos(t * .7), 1.4],
    t => [Math.sin(t * .45) * 6, Math.sin(t * .65) * 27, .05 * Math.cos(t * .65), 1.1],
    t => [Math.cos(t * .55) * 17, Math.sin(t * .55) * 12, .13 * Math.sin(t * .55), .95],
    t => [Math.sin(t * .4) * 4, Math.sin(t * .55) * 4, .02 * Math.sin(t * .55), .6],
  ];
  function targets(time) {
    // Brightness setup rewrites sizes after prepare(). Suppress the legacy bird
    // after that setup, before any rendered frame, independent of image loading.
    if (!particlesReady) {
      for (let j = 0; j < count; j++) {
        if (j >= birdCount && j < birdCount + waveCount) {
          const f = (j - birdCount) / Math.max(1, waveCount - 1);
          scene.particles.particleSizes[j] *= .28 * (.05 + Math.sin(f * Math.PI) ** .6);
        } else {
          scene.particles.particleSizes[j] = 0;
          scene.particles.noLinkFlags[j] = 1;
        }
      }
      scene.particles.sizeAttr.needsUpdate = true;
      scene.particles.points.visible = true;
      scene.particles.links.visible = true;
      particlesReady = true;
    }
    const now = performance.now(), dt = Math.min((now - previous) / 1000, .05); previous = now;
    const p = scrollProgress(), i = Math.floor(p), u = smooth(p - i), next = Math.min(i + 1, 6);
    const a = choreography[i](time), b = choreography[next](time);
    const motion = a.map((v, k) => reduced.matches ? 0 : v + (b[k] - v) * u);
    // Integrate frequency: multiplying time by speed would jump the wing phase.
    phase += dt * Math.PI * 2 / 1.8 * motion[3];
    const compact = mobile(), hero = 1 - smooth(clamp(p, 0, 1));
    const anchor = index => ({
      x: index === 0 ? innerWidth * .77 : innerWidth * (index % 2 ? .18 : .82),
      y: index === 0 ? bounds[0].height * .49 : 100,
      width: index === 0 ? Math.min(840, innerWidth * .54, bounds[0].height * .92) : 82,
    });
    const from = anchor(i), to = anchor(next), fraction = p - i;
    // Rise alongside the outgoing panel, cross above all text, then descend
    // into the opposite lane. Continuous at both ends, also when reversing.
    const across = smooth(clamp((fraction - .22) / .56, 0, 1));
    const climb = smooth(clamp(fraction / .28, 0, 1));
    const descend = smooth(clamp((fraction - .72) / .28, 0, 1));
    const corridor = 96;
    const mobileHero = innerWidth <= 600
      ? { x: innerWidth * .65, y: 164, width: Math.min(220, innerWidth * .62) }
      : { x: innerWidth * .78, y: 145, width: 200 };
    const desired = compact
      ? { x: innerWidth * (.5 + .23 * Math.cos(p * Math.PI)) * (1 - hero) + mobileHero.x * hero,
          y: 94 + (mobileHero.y - 94) * hero, width: 84 + (mobileHero.width - 84) * hero }
      : { x: from.x + (to.x - from.x) * across,
          y: from.y + (corridor - from.y) * climb + (to.y - corridor) * descend,
          width: from.width + (68 - from.width) * climb + (to.width - 68) * descend };
    if (!pose) pose = desired;
    const follow = reduced.matches ? 1 : 1 - Math.exp(-dt * 24);
    for (const key of ['x', 'y', 'width']) pose[key] += (desired[key] - pose[key]) * follow;
    const height = 2 * scene.camera.position.z * Math.tan(Math.PI / 8), worldPerPx = height / innerHeight;
    const scale = pose.width * worldPerPx / 58;
    // Keep the same constellation density as the bird changes size. A fixed
    // world-space link radius joins the entire small bird into a white blob.
    scene.particles.opts.linkDistance = 4.5 * scale;
    scene.particles.points.material.uniforms.uPixelRatio.value = Math.min(devicePixelRatio, 2) * scale;
    scene.particles.links.material.opacity = .55;
    const angle = motion[2] + (reduced.matches ? 0 : Math.sin(Math.PI * u) * .13);
    const c = Math.cos(angle), s = Math.sin(angle), out = scene.particles.target;
    const hoverWeight = compact ? .25 : (1 - Math.sin(Math.PI * fraction) ** 2) * (.25 + .75 * hero);
    const xCenter = (pose.x + motion[0] * hoverWeight - innerWidth / 2) * worldPerPx;
    const yCenter = (innerHeight / 2 - pose.y - motion[1] * hoverWeight) * worldPerPx;
    const birth = network.step(time, p, { x: pose.x + motion[0] * hoverWeight,
      y: pose.y + motion[1] * hoverWeight, width: pose.width, angle, phase, heroHeight: bounds[0].height });
    if (referenceBird) {
      referenceBird.position.set(xCenter, yCenter, 0);
      referenceBird.scale.setScalar(scale);
      referenceBird.rotation.z = angle;
      referenceBird.material.uniforms.uPhase.value = phase;
      referenceBird.material.uniforms.uMotion.value = reduced.matches ? 0 : 1;
      referenceBird.material.uniforms.uReveal.value = birth.reveal;
    }
    for (let j = 0; j < count; j++) {
      const k = j * 3;
      if (j >= birdCount && j < birdCount + waveCount) {
        // The decorative hero river belongs to the document, not the flying bird.
        const strands = compact ? 4 : 7, waveIndex = j - birdCount;
        const strand = waveIndex % strands;
        const f = Math.min(1, (Math.floor(waveIndex / strands) + strand / strands * .65)
          / Math.max(1, Math.ceil(waveCount / strands) - 1));
        out[k] = (f - .5) * innerWidth * worldPerPx;
        out[k + 1] = (innerHeight / 2 - (bounds[0].height - 64) + scrollY
          + braidOffset(strand, strands, f, reduced.matches ? 0 : time, compact ? 14 : 22)) * worldPerPx;
        out[k + 2] = 0;
        continue;
      }
      const w = wing[j], t = tail[j];
      // A shared phase and a fixed shoulder keep neighboring feathers attached.
      // The weight tends smoothly to zero at the shoulder, including z motion.
      const flap = reduced.matches ? 0 : w * .12 * Math.sin(phase);
      const dx = baseline[k] - 12, dy = baseline[k + 1] + 1;
      const localX = baseline[k] - 17 + dx * (Math.cos(flap) - 1) - dy * Math.sin(flap);
      const localY = baseline[k + 1] + 3.5 + dx * Math.sin(flap) + dy * (Math.cos(flap) - 1) + t * .25 * Math.sin(phase - 1);
      out[k] = xCenter + (localX * c - localY * s) * scale;
      out[k + 1] = yCenter + (localX * s + localY * c) * scale;
      out[k + 2] = (baseline[k + 2] + w * .8 * Math.cos(phase)) * scale;
    }
  }
  return { prepare, targets, reduced };
}
