// One persistent flock of particle identities. Scroll position is the shared
// clock for page and bird; elapsed time is used only for continuous wingbeats.
export function createFlight({ scene, baseline, count, birdCount, waveCount }) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const sections = [...document.querySelectorAll('main > section, footer#contact')];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const smooth = v => v * v * (3 - 2 * v);
  const wing = new Float32Array(count), tail = new Float32Array(count);
  let bounds = [], progress = 0, phase = 0, previous = performance.now();
  let animation = 0, selected = 0, destination = 0, lastWheel = -Infinity;
  let gestureDirection = 0, wheelTotal = 0, pose;
  const mobile = () => innerWidth < 900;
  let compactLayout = mobile();
  const measure = () => {
    if (mobile()) bounds = sections.map(el => ({ top: el.getBoundingClientRect().top + scrollY, height: el.offsetHeight }));
  };
  function paintPanels() {
    if (mobile()) return;
    document.documentElement.dataset.transitioning = String(Math.abs(progress - destination) > .001);
    sections.forEach((el, i) => {
      el.style.transform = `translate3d(0,${(i - progress) * 100}dvh,0)`;
      el.style.visibility = Math.abs(i - progress) <= 1.01 ? 'visible' : 'hidden';
      el.inert = i !== destination;
      el.style.setProperty('--flight-left', i % 2 === 1 ? 'clamp(180px, 20vw, 300px)' : '0px');
    });
  }
  function setLayout() {
    const nextCompact = mobile();
    if (nextCompact !== compactLayout) {
      cancelAnimationFrame(animation); animation = 0;
      compactLayout = nextCompact;
      if (nextCompact) {
        sections.forEach(el => { el.style.transform = ''; el.style.visibility = ''; el.inert = false; });
        requestAnimationFrame(() => { measure(); sections[selected].scrollIntoView(); });
      } else { scrollTo(0, 0); progress = selected; destination = selected; }
    }
    measure(); paintPanels();
  }
  new ResizeObserver(measure).observe(document.body);
  addEventListener('resize', setLayout);
  document.fonts.ready.then(measure);
  measure(); paintPanels();

  function scrollProgress() {
    if (mobile()) {
      let index = 0;
      while (index < bounds.length - 1 && scrollY >= bounds[index + 1].top - .5) index++;
      const current = bounds[index], next = bounds[index + 1];
      const departure = current.top + Math.max(0, current.height - innerHeight);
      progress = index + (next ? clamp((scrollY - departure) / (next.top - departure), 0, 1) : 0);
      selected = Math.round(progress);
    }
    document.documentElement.dataset.journey = String(mobile() ? Math.round(progress) : destination);
    return progress;
  }
  function blocked(target) {
    return document.querySelector('dialog[open]') || target?.closest?.('input,textarea,select,[contenteditable],dialog');
  }
  function go(index) {
    index = clamp(index, 0, sections.length - 1);
    if (mobile()) { sections[index].scrollIntoView({ behavior: reduced.matches ? 'instant' : 'smooth' }); return; }
    if (index === destination && animation) return;
    cancelAnimationFrame(animation);
    const from = progress, start = performance.now();
    destination = index;
    // Prepare the entering panel at its reading edge; keep its contents intact.
    if (index !== selected) sections[index].scrollTop = index > selected ? 0 : sections[index].scrollHeight;
    const duration = reduced.matches ? 0 : 620 + Math.max(0, Math.abs(index - from) - 1) * 100;
    function frame(now) {
      const t = duration ? clamp((now - start) / duration, 0, 1) : 1;
      progress = from + (index - from) * smooth(t);
      paintPanels();
      if (t < 1) animation = requestAnimationFrame(frame);
      else { animation = 0; selected = index; progress = index; paintPanels(); }
    }
    frame(start);
  }
  function canRead(dir) {
    const el = sections[selected];
    return dir > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 2 : el.scrollTop > 2;
  }
  addEventListener('wheel', e => {
    if (mobile() || e.ctrlKey || blocked(e.target) || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    const dir = Math.sign(e.deltaY), now = performance.now(), gap = now - lastWheel;
    if (!dir) return;
    lastWheel = now;
    if (!animation && canRead(dir)) {
      // Let the browser scroll long content directly, with no animation lock.
      if (!sections[selected].contains(e.target)) {
        e.preventDefault();
        sections[selected].scrollTop += e.deltaY * (e.deltaMode === 1 ? 16 : 1);
      }
      gestureDirection = dir; wheelTotal = 0; return;
    }
    e.preventDefault();
    if (gap > 140 || dir !== gestureDirection) { wheelTotal = 0; gestureDirection = 0; }
    if (gestureDirection === dir) return;
    wheelTotal += e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1);
    if (Math.abs(wheelTotal) < 24) return;
    gestureDirection = dir;
    go((animation ? destination : selected) + dir);
  }, { passive: false });
  addEventListener('keydown', e => {
    if (mobile() || blocked(e.target) || e.altKey || e.ctrlKey || e.metaKey || e.target?.closest?.('a,button') && e.key === ' ') return;
    const dir = ['ArrowDown', 'PageDown', ' '].includes(e.key) ? (e.shiftKey ? -1 : 1) : ['ArrowUp', 'PageUp'].includes(e.key) ? -1 : 0;
    if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); go(e.key === 'Home' ? 0 : sections.length - 1); }
    else if (dir) {
      e.preventDefault();
      if (!animation && canRead(dir)) sections[selected].scrollBy({ top: dir * innerHeight * .7, behavior: reduced.matches ? 'instant' : 'smooth' });
      else if (!e.repeat) go((animation ? destination : selected) + dir);
    }
  });
  document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href').slice(1) || 'hero';
    const i = sections.findIndex(el => el.id === id);
    if (i < 0) return;
    e.preventDefault(); history.pushState(null, '', '#' + id); go(i);
  }));
  addEventListener('hashchange', () => {
    const index = sections.findIndex(el => el.id === location.hash.slice(1));
    if (index >= 0) go(index);
  });
  const initial = sections.findIndex(el => el.id === location.hash.slice(1));
  if (initial > 0 && !mobile()) { selected = destination = initial; progress = initial; paintPanels(); }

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
    const anchor = index => ({
      x: index === 0 ? innerWidth * .79 : index % 2 ? rail / 2 : innerWidth - rail / 2,
      y: innerHeight * (index === 0 ? .47 : [.32, .4, .3, .44, .36, .32][index - 1]),
      width: index === 0 ? innerWidth * .29 : rail * .68,
    });
    const from = anchor(i), to = anchor(next), fraction = p - i;
    // Rise alongside the outgoing panel, cross above all text, then descend
    // into the opposite lane. Continuous at both ends, also when reversing.
    const across = smooth(clamp((fraction - .22) / .56, 0, 1));
    const climb = smooth(clamp(fraction / .28, 0, 1));
    const descend = smooth(clamp((fraction - .72) / .28, 0, 1));
    const corridor = 46;
    const desired = compact
      ? { x: innerWidth * (.5 + .23 * Math.cos(p * Math.PI)), y: 91, width: 99 }
      : { x: from.x + (to.x - from.x) * across,
          y: from.y + (corridor - from.y) * climb + (to.y - corridor) * descend,
          width: from.width + (68 - from.width) * climb + (to.width - 68) * descend };
    if (!pose) pose = desired;
    const follow = reduced.matches || !compact ? 1 : 1 - Math.exp(-dt * 16);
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
    const hoverWeight = compact ? 1 : 1 - Math.sin(Math.PI * fraction) ** 2;
    const xCenter = (pose.x + motion[0] * hoverWeight - innerWidth / 2) * worldPerPx;
    const yCenter = (innerHeight / 2 - pose.y - motion[1] * hoverWeight) * worldPerPx;
    for (let j = 0; j < count; j++) {
      const k = j * 3;
      if (j >= birdCount && j < birdCount + waveCount) {
        // The decorative hero river belongs to the document, not the flying bird.
        out[k] = baseline[k]; out[k + 1] = baseline[k + 1] + (compact ? scrollY : p * innerHeight) * worldPerPx; out[k + 2] = baseline[k + 2];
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
