export function installBrand() {
  const placeholder = document.querySelector('.brand-dot');
  if (!placeholder) return;
  const ns = 'http://www.w3.org/2000/svg';
  const mark = document.createElementNS(ns, 'svg');
  mark.setAttribute('viewBox', '0 0 40 40');
  mark.setAttribute('fill', 'none');
  mark.setAttribute('aria-hidden', 'true');
  mark.setAttribute('class', 'brand-constellation');
  const points = [[10,29],[6,27],[4,23],[5,19],[8,16],[12,16],[14,11],[18,8],[23,8],[28,11],[30,16],[34,17],[37,21],[36,26],[32,29],[10,29]];
  const outline = document.createElementNS(ns, 'polyline');
  outline.setAttribute('points', points.map(p => p.join(',')).join(' '));
  outline.setAttribute('stroke', '#8fc8eb');
  outline.setAttribute('stroke-width', '.85');
  outline.setAttribute('stroke-linejoin', 'round');
  mark.append(outline);
  const smile = document.createElementNS(ns, 'path');
  smile.setAttribute('d', 'M15.5 21.5 C15.5 28.5 25.5 28.5 25.5 21.5');
  smile.setAttribute('stroke', '#b9dff3');
  smile.setAttribute('stroke-width', '1.1');
  smile.setAttribute('stroke-linecap', 'round');
  mark.append(smile);
  [[16.5,18.5],[24.5,18.5]].forEach(([x,y]) => {
    const eye = document.createElementNS(ns, 'circle');
    eye.setAttribute('cx', x); eye.setAttribute('cy', y); eye.setAttribute('r', '1.15');
    eye.setAttribute('fill', '#c5e5f5'); mark.append(eye);
  });
  points.slice(0,-1).forEach(([x,y]) => {
    const dot = document.createElementNS(ns, 'circle');
    dot.setAttribute('cx', x); dot.setAttribute('cy', y); dot.setAttribute('r', '1');
    dot.setAttribute('fill', '#c5e5f5'); mark.append(dot);
  });
  placeholder.replaceWith(mark);
}
