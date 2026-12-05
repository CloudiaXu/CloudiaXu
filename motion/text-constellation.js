import { randomAt, wordmarkState, wordmarkPoint } from './star-birth-math.js?v=words-v1';

export function createTextConstellation(reduced, selector = '.nav,main > section,footer#contact') {
  const image = document.querySelector('.hero-text-svg');
  const canvas = document.createElement('canvas');
  canvas.id = 'text-constellation';
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const raster = document.createElement('canvas');
  const ink = raster.getContext('2d', { willReadFrequently: true });
  const candidates = [...document.querySelectorAll(selector)];
  const groups = candidates.filter(element => !candidates.some(parent => parent !== element && parent.contains(element))).map((element, index) => ({
    element, index, initial: element.matches('.nav,#hero,.page-head'), start: null, done: false,
    points: [], owners: [], imageOpacity: null,
  }));
  const photos = [...document.querySelectorAll('main img:not(.hero-text-svg):not(.hero-ref-img)')];
  const mediaStyle = document.createElement('style');
  mediaStyle.textContent = 'main img[data-media-pending]{opacity:0!important}@media print{main img[data-media-pending]{opacity:1!important}}';
  document.head.append(mediaStyle);
  groups.forEach(group => {
    group.photos = photos.filter(photo => groups.filter(candidate => candidate.element.contains(photo)).at(-1) === group);
    group.photos.forEach(photo => photo.setAttribute('data-media-pending', ''));
  });
  document.documentElement.classList.add('media-controller-ready');
  let width = 0, height = 0, vectors = [], assetReady = false, active = [], firstPass = true;
  const enteredAtAnchor = !!location.hash || scrollY > 24
    || performance.getEntriesByType('navigation')[0]?.type === 'back_forward';

  (image ? fetch(image.src) : Promise.reject()).then(response => {
    if (!response.ok) throw new Error('Wordmark asset unavailable');
    return response.text();
  }).then(source => {
    const svg = new DOMParser().parseFromString(source, 'image/svg+xml').documentElement;
    if (svg.localName !== 'svg') throw new Error('Invalid wordmark asset');
    const vertices = new Map();
    svg.querySelectorAll('circle').forEach(circle => {
      const x = Number(circle.getAttribute('cx')), y = Number(circle.getAttribute('cy'));
      const r = Number(circle.getAttribute('r'));
      if (r > 2.6 || r <= 0) return;
      const key = `${x},${y}`, previous = vertices.get(key);
      if (!previous || previous.r <= r) vertices.set(key, { x: x / 1216, y: y / 654,
        size: r > 2 ? 1.5 : .85,
        color: circle.getAttribute('fill') === '#ffffff' ? '228,238,246' : '100,185,239' });
    });
    vectors = [...vertices.values()];
  }).catch(() => {}).finally(() => { assetReady = true; });

  function restore(group) {
    if (!group.done) group.photos.forEach(photo => {
      photo.removeAttribute('data-media-pending');
      photo.setAttribute('data-media-visible', '');
      if (!reduced.matches && photo.getClientRects().length && group.start !== null) {
        photo.animate([{ opacity: 0 }, { opacity: getComputedStyle(photo).opacity }],
          { duration: 550, easing: 'ease-out' });
      }
    });
    group.owners.forEach(({ element, value, priority }) => {
      if (value) element.style.setProperty('opacity', value, priority);
      else element.style.removeProperty('opacity');
    });
    group.owners = [];
    if (group.imageOpacity) {
      if (group.imageOpacity.value) image.style.setProperty('opacity', group.imageOpacity.value, group.imageOpacity.priority);
      else image.style.removeProperty('opacity');
      group.imageOpacity = null;
    }
    group.done = true;
  }

  const revealActive = () => {
    active.forEach(restore);
    active = [];
    canvas.remove();
  };
  document.addEventListener('pointerdown', event => {
    if (event.target instanceof Element && event.target.closest('a,button,summary,input,select,textarea')) revealActive();
  }, { passive: true });
  document.addEventListener('keydown', event => {
    if (event.key === 'Tab' || event.key === 'Escape') revealActive();
  });

  function measure() {
    const w = innerWidth, h = innerHeight;
    if (w === width && h === height) return;
    // Mobile browser chrome changes height during scrolling, not the text layout.
    if (width && w !== width) groups.filter(group => group.start !== null && !group.done).forEach(restore);
    width = w; height = h;
    const ratio = Math.min(devicePixelRatio || 1, width < 600 ? 1.5 : 2);
    canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
    canvas.style.width = `${width}px`; canvas.style.height = `${height}px`;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    raster.width = width; raster.height = height;
  }

  function sample(group) {
    ink.clearRect(0, 0, width, height);
    const walker = document.createTreeWalker(group.element, NodeFilter.SHOW_TEXT);
    const range = document.createRange(), owners = new Map(), styles = new Map();
    let node;
    while ((node = walker.nextNode())) {
      const owner = node.parentElement;
      if (!node.textContent.trim() || owner.closest('svg,script,style,canvas')) continue;
      const style = styles.get(owner) || getComputedStyle(owner);
      styles.set(owner, style);
      if (style.visibility === 'hidden' || style.display === 'none') continue;
      range.selectNodeContents(node);
      const bounds = range.getBoundingClientRect();
      if (!bounds.width || bounds.bottom < 0 || bounds.top > height) continue;
      owners.set(owner, { element: owner, value: owner.style.getPropertyValue('opacity'),
        priority: owner.style.getPropertyPriority('opacity'), base: Number(style.opacity) });
      ink.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      ink.fillStyle = style.color;
      ink.textBaseline = 'alphabetic';
      let offset = 0;
      for (const character of node.textContent) {
        const start = offset; offset += character.length;
        if (!character.trim()) continue;
        range.setStart(node, start); range.setEnd(node, offset);
        const rect = range.getBoundingClientRect();
        if (!rect.width || rect.bottom < 0 || rect.top > height) continue;
        const metrics = ink.measureText(character), fontSize = parseFloat(style.fontSize);
        const ascent = metrics.fontBoundingBoxAscent ?? fontSize * .8;
        const descent = metrics.fontBoundingBoxDescent ?? fontSize * .2;
        ink.fillText(character, rect.x, rect.y + (rect.height - ascent - descent) / 2 + ascent);
      }
    }
    const pixels = ink.getImageData(0, 0, width, height).data, points = [];
    const spacing = width < 600 ? 2 : 3;
    for (let y = 0; y < height; y += spacing) {
      for (let x = 0; x < width; x += spacing) {
        const k = (y * width + x) * 4;
        if (pixels[k + 3] < 100) continue;
        points.push({ x: x + .5, y: y + scrollY + .5,
          color: `${pixels[k]},${pixels[k + 1]},${pixels[k + 2]}`, size: .7 });
      }
    }
    const max = width < 600 ? 1000 : 1700;
    group.points = points.length > max
      ? Array.from({ length: max }, (_, j) => points[Math.floor(j / max * points.length)]) : points;
    // Avoid multiplying opacity when a sentence contains nested semantic spans.
    group.owners = [...owners.values()].filter(({ element }) => {
      let ancestor = element.parentElement;
      while (ancestor && ancestor !== group.element.parentElement) {
        if (owners.has(ancestor)) return false;
        ancestor = ancestor.parentElement;
      }
      return true;
    });
    if (group.element.id === 'hero' && vectors.length) {
      const rect = image.getBoundingClientRect();
      group.points.push(...vectors.map(point => ({ ...point, x: rect.x + point.x * rect.width,
        y: rect.y + scrollY + point.y * rect.height })));
      group.imageOpacity = { value: image.style.getPropertyValue('opacity'), priority: image.style.getPropertyPriority('opacity') };
    }
  }

  function update(time, skipOpening) {
    measure();
    active = [];
    if (!assetReady) return;
    for (const group of groups) {
      if (group.done) continue;
      const rect = group.element.getBoundingClientRect();
      const visible = Math.min(rect.bottom, height) - Math.max(rect.top, 0);
      if (reduced.matches || (group.initial && skipOpening)) { restore(group); continue; }
      if (group.start === null) {
        if (visible < (group.initial ? 30 : Math.min(180, rect.height * .35))) continue;
        if (enteredAtAnchor && firstPass) { restore(group); continue; }
        sample(group);
        if (!group.points.length && !group.photos.length) { restore(group); continue; }
        group.start = time;
      }
      const phase = (time - group.start) * (group.initial ? 1 : 1.9);
      const state = wordmarkState(phase);
      if (state.done || visible < 0) { restore(group); continue; }
      // Preserve the semantic DOM and exact layout; only its ink fades.
      group.owners.forEach(({ element, base }) => element.style.setProperty('opacity', String(base * state.reveal), 'important'));
      if (group.imageOpacity) image.style.opacity = String(state.reveal);
      group.phase = phase; group.state = state;
      active.push(group);
    }
    firstPass = false;
    if (active.length && !canvas.isConnected) document.body.append(canvas);
    if (!active.length && canvas.isConnected) canvas.remove();
  }

  function draw() {
    if (!active.length || !canvas.isConnected) return;
    ctx.clearRect(0, 0, width, height);
    for (const group of active) {
      const rendered = group.points.map((point, j) => {
        const position = wordmarkPoint({ x: point.x / width, y: (point.y - scrollY) / height },
          j + group.index * 10000, group.phase);
        return { x: position.x * width, y: position.y * height, u: position.u };
      });
      ctx.lineWidth = .45;
      rendered.forEach((point, j) => {
        const source = group.points[j];
        const alpha = group.state.dots * (.5 + randomAt(j, 45) * .35);
        ctx.fillStyle = `rgba(${source.color},${alpha})`;
        ctx.beginPath(); ctx.arc(point.x, point.y, source.size, 0, Math.PI * 2); ctx.fill();
        for (let k = j + 1; k < Math.min(rendered.length, j + 4); k++) {
          const next = rendered[k], distance = Math.hypot(point.x - next.x, point.y - next.y);
          if (distance > 18 || distance < 2) continue;
          ctx.strokeStyle = `rgba(${source.color},${alpha * Math.min(point.u, next.u) * .2})`;
          ctx.beginPath(); ctx.moveTo(point.x, point.y); ctx.lineTo(next.x, next.y); ctx.stroke();
        }
      });
    }
    document.querySelectorAll('.photo-img,.work-thumb img,.brand-logo').forEach(img => {
      const r = img.getBoundingClientRect();
      if (r.width && r.bottom > 0 && r.top < height) ctx.clearRect(r.x - 3, r.y - 3, r.width + 6, r.height + 6);
    });
    if (groups[0].done) ctx.clearRect(0, 0, width, 85);
  }
  const revealAll = () => { groups.forEach(restore); active = []; canvas.remove(); };
  return { measure, update, draw, revealAll };
}
