// One persistent flock of particle identities. Scroll position is the shared
// clock for page and bird; elapsed time is used only for continuous wingbeats.
export function createFlight({ scene, baseline, count, birdCount, waveCount }) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const sections = [...document.querySelectorAll('main > section, footer#contact')];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const smooth = v => v * v * (3 - 2 * v);
  const wing = new Float32Array(count), tail = new Float32Array(count);
  let bounds = [], progress = 0, phase = 0, previous = performance.now();
  let animation = 0, locked = false, lastWheel = 0, direction = 0;
  let pose;
  const mobile = () => innerWidth < 900;
  const measure = () => {
    bounds = sections.map(el => ({ top: el.getBoundingClientRect().top + scrollY, height: el.offsetHeight }));
  };
  new ResizeObserver(measure).observe(document.body);
  addEventListener('resize', measure);
  document.fonts.ready.then(measure);
  measure();

  function scrollProgress() {
    let index = 0;
    while (index < bounds.length - 1 && scrollY >= bounds[index + 1].top - .5) index++;
    const current = bounds[index], next = bounds[index + 1];
    const departure = current.top + Math.max(0, current.height - innerHeight);
    progress = index + (next ? clamp((scrollY - departure) / (next.top - departure), 0, 1) : 0);
    document.documentElement.dataset.journey = String(Math.round(progress));
    return progress;
  }
  function blocked(target) {
    return document.querySelector('dialog[open]') || target?.closest?.('input,textarea,select,[contenteditable],dialog');
  }
  function travel(y) {
    cancelAnimationFrame(animation);
    const from = scrollY, start = performance.now();
    const destination = clamp(y, 0, document.documentElement.scrollHeight - innerHeight);
    direction = Math.sign(destination - from);
    if (reduced.matches) { scrollTo(0, destination); locked = false; return; }
    locked = true;
    function frame(now) {
      const t = clamp((now - start) / 950, 0, 1);
      // Quintic easing gives both the bird and page zero speed at either end.
      const ease = t * t * t * (t * (t * 6 - 15) + 10);
      scrollTo(0, from + (destination - from) * ease);
      if (t < 1) animation = requestAnimationFrame(frame);
      else { animation = 0; locked = false; }
    }
    animation = requestAnimationFrame(frame);
  }
  function step(dir, amount) {
    measure();
    let i = 0;
    while (i < bounds.length - 1 && scrollY >= bounds[i + 1].top - 2) i++;
    const start = bounds[i].top, end = start + Math.max(0, bounds[i].height - innerHeight);
    if (dir > 0 && scrollY < end - 2) travel(Math.min(end, scrollY + amount));
    else if (dir < 0 && scrollY > start + 2) travel(Math.max(start, scrollY - amount));
    else if (dir > 0 && bounds[i + 1]) travel(bounds[i + 1].top);
    else if (dir < 0 && bounds[i - 1]) travel(bounds[i - 1].top + Math.max(0, bounds[i - 1].height - innerHeight));
  }
  addEventListener('wheel', e => {
    if (e.ctrlKey || blocked(e.target) || Math.abs(e.deltaX) > Math.abs(e.deltaY) || reduced.matches) return;
    const dir = Math.sign(e.deltaY), now = performance.now(), gap = now - lastWheel;
    if (!dir) return;
    e.preventDefault();
    lastWheel = now;
    if ((locked || gap < 180) && dir === direction) return;
    step(dir, Math.max(innerHeight * .72, Math.abs(e.deltaY)));
  }, { passive: false });
  addEventListener('keydown', e => {
    if (blocked(e.target) || e.altKey || e.ctrlKey || e.metaKey || e.target?.closest?.('a,button') && e.key === ' ') return;
    const dir = ['ArrowDown', 'PageDown', ' '].includes(e.key) ? (e.shiftKey ? -1 : 1) : ['ArrowUp', 'PageUp'].includes(e.key) ? -1 : 0;
    if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); travel(e.key === 'Home' ? 0 : bounds.at(-1).top); }
    else if (dir) { e.preventDefault(); if (!locked || dir !== direction) step(dir, innerHeight * .8); }
  });
  document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href').slice(1) || 'hero';
    const i = sections.findIndex(el => el.id === id);
    if (i < 0) return;
    e.preventDefault(); measure(); history.pushState(null, '', '#' + id); travel(bounds[i].top);
  }));
  let touch;
  addEventListener('touchstart', e => {
    if (e.touches.length !== 1 || blocked(e.target)) { touch = null; return; }
    measure();
    touch = { x: e.touches[0].clientX, y: e.touches[0].clientY, scroll: scrollY, horizontal: false };
  }, { passive: true });
  addEventListener('touchmove', e => {
    if (!touch || e.touches.length !== 1 || reduced.matches) return;
    const dx = e.touches[0].clientX - touch.x, dy = touch.y - e.touches[0].clientY;
    if (Math.abs(dx) > Math.abs(dy)) { touch.horizontal = true; return; }
    if (Math.abs(dy) > 8) e.preventDefault();
  }, { passive: false });
  addEventListener('touchend', e => {
    if (!touch || touch.horizontal || reduced.matches) return;
    const dy = touch.y - e.changedTouches[0].clientY;
    if (Math.abs(dy) > 35) step(Math.sign(dy), Math.max(Math.abs(dy) * 1.5, innerHeight * .65));
    touch = null;
  }, { passive: true });

  function prepare() {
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
    const now = performance.now(), dt = Math.min((now - previous) / 1000, .05); previous = now;
    const p = scrollProgress(), i = Math.floor(p), u = smooth(p - i), next = Math.min(i + 1, 6);
    const a = choreography[i](time), b = choreography[next](time);
    const motion = a.map((v, k) => reduced.matches ? 0 : v + (b[k] - v) * u);
    // Integrate frequency: multiplying time by speed would jump the wing phase.
    phase += dt * Math.PI * 2 / 1.8 * motion[3];
    const compact = mobile(), hero = 1 - smooth(clamp(p, 0, 1));
    const rail = Math.min(300, Math.max(180, innerWidth * .2));
    const desired = compact
      ? { x: innerWidth * (.5 + .15 * Math.sin(p * 1.4)), y: 91, width: 99 }
      : { x: innerWidth - rail / 2 - hero * innerWidth * .09, y: innerHeight * (.32 + hero * .16), width: rail * .68 + hero * innerWidth * .15 };
    if (!pose) pose = desired;
    const follow = reduced.matches ? 1 : 1 - Math.exp(-dt * 16);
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
    const xCenter = (pose.x + motion[0] - innerWidth / 2) * worldPerPx;
    const yCenter = (innerHeight / 2 - pose.y - motion[1]) * worldPerPx;
    for (let j = 0; j < count; j++) {
      const k = j * 3;
      if (j >= birdCount && j < birdCount + waveCount) {
        // The decorative hero river belongs to the document, not the flying bird.
        out[k] = baseline[k]; out[k + 1] = baseline[k + 1] + scrollY * worldPerPx; out[k + 2] = baseline[k + 2];
        continue;
      }
      const w = wing[j], t = tail[j];
      const flap = reduced.matches ? 0 : w * .16 * Math.sin(phase - w * .4);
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
