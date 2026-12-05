import { clamp, smooth, ringPoint, pathPoint, spring, linkOpacity, braidOffset } from './network-math.js';
import { createStarBirth } from './star-birth.js?v=mobile-animation-v4';

const makeNode = () => ({ x: 0, y: 0, vx: 0, vy: 0 });

export function createLivingNetwork({ reduced, sections }) {
  const canvas = document.createElement('canvas');
  canvas.id = 'living-network';
  canvas.setAttribute('aria-hidden', 'true');
  document.querySelector('#scene').before(canvas);
  const context = canvas.getContext('2d', { willReadFrequently: true });
  const starBirth = createStarBirth(reduced);
  const pointer = { x: -10000, y: -10000, active: false };
  const media = matchMedia('(max-width: 600px)');
  const coarse = matchMedia('(pointer: coarse)');
  let width = 0, height = 0, ratio = 1, dirty = true, needsPaint = true, lastDraw = -1;
  let frames = [], masks = [], bounds = [], initialized = false;
  const nodes = Array.from({ length: 156 }, makeNode);
  const spines = sections.map(() => Array.from({ length: 7 }, () => Array.from({ length: 44 }, makeNode)));
  const spineReady = sections.map(() => false);
  const surfaces = [];
  let pointerStrength = 0;

  const notes = [...document.querySelectorAll('.thinking-card')];
  const icons = [...document.querySelectorAll('.service-icon')];
  document.querySelectorAll('.work-card,.thinking-card,.footer-card,.photo-ring,.service-icon').forEach((element, index) => {
    const layer = document.createElement('canvas');
    layer.className = 'living-surface';
    layer.setAttribute('aria-hidden', 'true');
    element.prepend(layer);
    surfaces.push({ element, canvas: layer, ctx: layer.getContext('2d', { willReadFrequently: true }),
      nodes: Array.from({ length: element.classList.contains('footer-card') ? 74 : 48 }, makeNode),
      index, noteIndex: notes.indexOf(element), iconIndex: icons.indexOf(element),
      width: 0, height: 0, hover: false, initialized: false });
    element.addEventListener('pointerenter', () => { if (!coarse.matches) surfaces[index].hover = true; });
    element.addEventListener('pointerleave', () => { surfaces[index].hover = false; });
    element.addEventListener('focusin', () => { surfaces[index].hover = true; });
    element.addEventListener('focusout', () => { surfaces[index].hover = false; });
  });

  addEventListener('pointermove', event => {
    if (event.pointerType === 'touch') return;
    pointer.x = event.clientX; pointer.y = event.clientY; pointer.active = true;
  }, { passive: true });
  document.addEventListener('pointerleave', () => { pointer.active = false; });
  addEventListener('blur', () => { pointer.active = false; });
  addEventListener('scroll', () => { needsPaint = true; }, { passive: true });
  addEventListener('resize', () => { dirty = true; initialized = false; spineReady.fill(false); }, { passive: true });
  reduced.addEventListener('change', () => { dirty = true; initialized = false; });
  const observer = new ResizeObserver(() => { dirty = true; });
  observer.observe(document.body);
  sections.forEach(section => observer.observe(section));
  document.fonts.ready.then(() => { dirty = true; });
  document.querySelectorAll('img').forEach(img => img.addEventListener('load', () => { dirty = true; }, { once: true }));

  function rectangle(element) {
    const r = element.getBoundingClientRect();
    return { x: r.x, y: r.y + scrollY, width: r.width, height: r.height };
  }

  function getMasks(element) {
    const result = [], walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    let text;
    while ((text = walker.nextNode())) {
      if (!text.textContent.trim() || text.parentElement.closest('svg,script,style,canvas')) continue;
      if (getComputedStyle(text.parentElement).visibility === 'hidden') continue;
      range.selectNodeContents(text);
      for (const r of range.getClientRects()) {
        if (r.width && r.height) result.push({ x: r.x, y: r.y + scrollY, width: r.width, height: r.height });
      }
    }
    element.querySelectorAll('img').forEach(img => {
      if (img.getClientRects().length) result.push(rectangle(img));
    });
    return result;
  }

  function sizeCanvas(layer, ctx, w, h) {
    const pw = Math.round(w * ratio), ph = Math.round(h * ratio);
    if (layer.width !== pw || layer.height !== ph) {
      layer.width = pw; layer.height = ph;
      layer.style.width = `${w}px`; layer.style.height = `${h}px`;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    }
  }

  function measure() {
    width = innerWidth; height = innerHeight;
    ratio = Math.min(devicePixelRatio || 1, media.matches ? 1.5 : 2);
    sizeCanvas(canvas, context, width, height);
    starBirth.measure();
    bounds = sections.map(rectangle);
    masks = getMasks(document.querySelector('main')).concat(getMasks(document.querySelector('#contact')));
    const photo = rectangle(document.querySelector('.photo-frame'));
    const icons = [...document.querySelectorAll('.service-icon')].map(rectangle);
    const works = [...document.querySelectorAll('.work-card')].map(rectangle);
    const notes = [...document.querySelectorAll('.thinking-card')].map(rectangle);
    const experiences = [...document.querySelectorAll('.exp-item')].map(rectangle);
    const footer = rectangle(document.querySelector('.footer-card'));
    const sectionFrame = (index, fn) => Array.from({ length: nodes.length }, (_, j) => fn(j, j / nodes.length, bounds[index]));
    frames = [
      sectionFrame(0, (j, u, b) => {
        const strand = Math.floor(j * 7 / nodes.length);
        const start = Math.ceil(strand * nodes.length / 7), end = Math.ceil((strand + 1) * nodes.length / 7);
        const f = (j - start) / Math.max(1, end - start - 1);
        return { x: width * f, y: b.y + b.height - 60 + braidOffset(strand, 7, f, 0, 22) };
      }),
      sectionFrame(1, (j, u) => ringPoint(j * 17 % nodes.length, nodes.length, photo.x + photo.width / 2, photo.y + photo.height / 2,
        photo.width / 2 + 23 + Math.sin(u * 35) * 22, photo.height / 2 + 23 + Math.sin(u * 27) * 19)),
      sectionFrame(2, (j, u) => {
        const group = j % icons.length, b = icons[group], f = Math.floor(j / icons.length) / (nodes.length / icons.length);
        return iconPoint(group, f, b);
      }),
      sectionFrame(3, (j, u) => {
        const b = works[j % works.length], f = Math.floor(j / works.length) / (nodes.length / works.length);
        return perimeter(b, f, 7);
      }),
      sectionFrame(4, (j, u) => {
        const b = notes[j % notes.length], f = Math.floor(j / notes.length) / (nodes.length / notes.length);
        return notePoint(j % notes.length, f, b);
      }),
      sectionFrame(5, (j, u) => {
        const b = experiences[j % experiences.length], f = Math.floor(j / experiences.length) / (nodes.length / experiences.length);
        return { x: b.x - 9 + Math.sin(f * Math.PI * 4) * 4, y: b.y + f * b.height };
      }),
      sectionFrame(6, (j, u) => ({ x: footer.x + 14 + u * (footer.width - 28),
        y: footer.y + footer.height * (.5 + .27 * Math.sin(u * Math.PI * 5)) + (j % 3 - 1) * 15 })),
    ];
    surfaces.forEach(surface => {
      surface.rect = rectangle(surface.element);
      surface.width = surface.rect.width; surface.height = surface.rect.height;
      surface.photoRadius = photo.width / 2 + 23;
      sizeCanvas(surface.canvas, surface.ctx, surface.width, surface.height);
      surface.masks = getMasks(surface.element);
    });
    dirty = false;
  }

  function perimeter(b, fraction, inset) {
    return pathPoint([
      { x: b.x + inset, y: b.y + inset }, { x: b.x + b.width - inset, y: b.y + inset },
      { x: b.x + b.width - inset, y: b.y + b.height - inset },
      { x: b.x + inset, y: b.y + b.height - inset }, { x: b.x + inset, y: b.y + inset },
    ], fraction);
  }

  function iconPoint(group, u, b) {
    const x = b.x + b.width / 2, y = b.y + b.height / 2, r = b.width * .42;
    if (group === 0) {
      return pathPoint([{ x: x - r, y: y - r * .4 }, { x, y: y - r }, { x: x + r, y: y - r * .4 },
        { x: x + r, y: y + r * .5 }, { x, y: y + r }, { x: x - r, y: y + r * .5 },
        { x: x - r, y: y - r * .4 }, { x: x + r, y: y + r * .5 }, { x, y: y + r }, { x, y: y - r }], u);
    }
    if (group === 1) return pathPoint([
      { x: x - r, y: y - r * .8 }, { x: x + r * .25, y: y - r * .8 },
      { x: x + r, y }, { x: x + r * .25, y: y + r * .8 },
      { x: x - r, y: y + r * .8 }, { x: x - r * .5, y },
      { x: x + r, y }, { x: x + r, y: y + r },
    ], u);
    return ringPoint(u * 52, 52, x, y, u < .65 ? r : r * .5, (u < .65 ? r : r * .5));
  }

  function notePoint(group, u, b) {
    const cx = b.x + b.width - 61, cy = b.y + b.height / 2 + 14;
    if (group === 0 || group === 2) {
      const angle = u * 52 * 2.3999632297;
      const radius = Math.sqrt(u);
      return { x: cx + Math.cos(angle) * radius * 48,
        y: cy + Math.sin(angle) * radius * (group === 0 ? 66 : 55) };
    }
    if (group === 1) return pathPoint([{ x: cx - 40, y: cy + 55 }, { x: cx + 35, y: cy + 15 },
      { x: cx - 30, y: cy - 12 }, { x: cx + 32, y: cy - 58 }], u);
  }

  function animateNode(node, target, index, time, dt, localPointer, force, instant) {
    const life = reduced.matches ? 0 : 1;
    const phase = index * .34;
    const breathe = Math.sin(time * .64 + phase * .12);
    let x = target.x + life * (Math.cos(time * .38 + phase) * 3 + breathe * Math.sin(phase) * 2.5);
    let y = target.y + life * (Math.sin(time * .43 + phase) * 3 + breathe * Math.cos(phase) * 2.5);
    const dx = x - localPointer.x, dy = y - localPointer.y, distance = Math.hypot(dx, dy);
    const influence = smooth(clamp(1 - distance / 135)) * force * life;
    x += dx / Math.max(distance, 1) * influence * 20;
    y += dy / Math.max(distance, 1) * influence * 20;
    spring(node, x, y, dt, instant || reduced.matches);
  }

  function drawGraph(ctx, points, time, reach, opacity, active) {
    ctx.lineWidth = .6;
    for (let i = 0; i < points.length; i++) {
      const a = points[i];
      for (let j = i + 1; j < Math.min(points.length, i + 10); j++) {
        const b = points[j], distance = Math.hypot(a.x - b.x, a.y - b.y);
        if (distance > reach || distance < 8) continue;
        const alpha = linkOpacity(distance, reach) * opacity * .52;
        ctx.strokeStyle = `rgba(119,191,222,${alpha})`;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        if (!reduced.matches && (i + j) % 19 === 0) {
          const u = ((time * .16 + i * .13) % 1);
          ctx.fillStyle = `rgba(204,239,250,${alpha * 1.5})`;
          ctx.beginPath(); ctx.arc(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u, 1.1, 0, Math.PI * 2); ctx.fill();
        }
      }
      const pulse = reduced.matches ? .65 : .5 + Math.sin(time * .9 + i * .7) * .2;
      ctx.fillStyle = `rgba(${i % 9 === 0 ? '222,244,250' : '119,196,230'},${Math.min(1, (pulse + active * .25) * opacity * 1.7)})`;
      ctx.beginPath(); ctx.arc(a.x, a.y, i % 9 === 0 ? 1.65 : .95, 0, Math.PI * 2); ctx.fill();
    }
  }

  function clearMasks(ctx, rects, originX, originY) {
    rects.forEach(r => ctx.clearRect(r.x - originX - 5, r.y - originY - 4, r.width + 10, r.height + 8));
  }

  function step(time, progress, bird) {
    const birth = starBirth.update(time, bird, progress);
    if (!canvas.isConnected) return birth;
    if (document.hidden) { lastDraw = -1; return birth; }
    const now = time;
    const interval = media.matches ? 1 / 30 : 1 / 60;
    if (lastDraw >= 0 && now - lastDraw < interval && !dirty) return birth;
    if (reduced.matches && !dirty && !needsPaint && initialized) return birth;
    const dt = lastDraw < 0 ? interval : Math.min(now - lastDraw, .06);
    lastDraw = now;
    if (dirty) measure();
    pointerStrength += ((pointer.active && !coarse.matches ? 1 : 0) - pointerStrength) * (1 - Math.exp(-dt * 6));
    context.clearRect(0, 0, width, height);
    const i = Math.min(6, Math.floor(progress)), u = smooth(progress - i), next = Math.min(6, i + 1);
    const count = media.matches ? 94 : nodes.length;
    for (let j = 0; j < count; j++) {
      const sourceIndex = Math.floor(j / count * nodes.length);
      const a = frames[i][sourceIndex], b = frames[next][sourceIndex];
      animateNode(nodes[j], { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u - scrollY }, j,
        time, dt, pointer, pointerStrength, !initialized);
    }
    const visible = nodes.slice(0, count);
    drawGraph(context, visible, time, media.matches ? 66 : 100, .64, pointerStrength);
    bounds.forEach((b, sectionIndex) => {
      if (sectionIndex === 0 || b.y - scrollY < -30 || b.y - scrollY > height + 30) return;
      const strands = media.matches ? 4 : 7, samples = media.matches ? 28 : 44;
      const clock = reduced.matches ? 0 : time;
      for (let strand = 0; strand < strands; strand++) {
        const line = spines[sectionIndex][strand];
        for (let j = 0; j < samples; j++) {
          const f = j / (samples - 1);
          animateNode(line[j], { x: b.x + f * b.width,
            y: b.y - scrollY + braidOffset(strand, strands, f, clock, media.matches ? 14 : 19) },
          j + strand * 7, time, dt, pointer, pointerStrength * .6, !spineReady[sectionIndex]);
          if (j) {
            const a = line[j - 1], node = line[j];
            const fade = Math.sin(f * Math.PI) ** .65;
            const depth = .65 + .35 * Math.sin(f * Math.PI * 4 + strand * Math.PI * 2 / strands + clock * .22);
            context.lineWidth = strand % 3 === 0 ? .65 : .45;
            context.strokeStyle = `rgba(135,202,229,${fade * depth * (strand % 3 === 0 ? .3 : .2)})`;
            context.beginPath(); context.moveTo(a.x, a.y); context.lineTo(node.x, node.y); context.stroke();
            if ((j + strand) % 5 === 0) {
              context.fillStyle = `rgba(194,230,244,${fade * .62})`;
              context.beginPath(); context.arc(node.x, node.y, 1.1, 0, Math.PI * 2); context.fill();
            }
          }
        }
      }
      spineReady[sectionIndex] = true;
    });
    starBirth.draw(context, time);
    clearMasks(context, masks, 0, scrollY);
    context.clearRect(0, 0, width, 72);
    initialized = true;

    surfaces.forEach(surface => {
      const b = surface.rect, screenY = b.y - scrollY;
      if (screenY > height + 80 || screenY + b.height < -80) return;
      const ctx = surface.ctx;
      ctx.clearRect(0, 0, b.width, b.height);
      const p = { x: pointer.x - b.x, y: pointer.y - screenY };
      const n = media.matches ? 32 : surface.nodes.length;
      for (let j = 0; j < n; j++) {
        const f = j / n;
        let target;
        if (surface.element.classList.contains('thinking-card')) {
          target = notePoint(surface.noteIndex, f, { x: 0, y: 0, width: b.width, height: b.height });
        } else if (surface.element.classList.contains('photo-ring')) {
          target = ringPoint(j * 17 % n, n, b.width / 2, b.height / 2,
            surface.photoRadius + Math.sin(f * 35) * 22, surface.photoRadius + Math.sin(f * 27) * 19);
        } else if (surface.element.classList.contains('service-icon')) {
          target = iconPoint(surface.iconIndex, f, { x: 0, y: 0, width: b.width, height: b.height });
        } else if (surface.element.classList.contains('footer-card')) {
          target = { x: 16 + f * (b.width - 32), y: b.height * (.5 + .28 * Math.sin(f * Math.PI * 5)) + (j % 3 - 1) * 12 };
        } else target = perimeter({ x: 0, y: 0, width: b.width, height: b.height }, f, 7);
        animateNode(surface.nodes[j], target, j, time + surface.index * .4, dt, p,
          pointerStrength * (surface.hover ? 1 : .25), !surface.initialized);
      }
      drawGraph(ctx, surface.nodes.slice(0, n), time + surface.index * .4,
        surface.element.classList.contains('footer-card') ? 160 : 95, surface.hover ? .92 : .65, surface.hover ? 1 : 0);
      clearMasks(ctx, surface.masks, b.x, b.y);
      surface.initialized = true;
    });
    needsPaint = false;
    return birth;
  }
  return { step, prepareBird: starBirth.prepare };
}
