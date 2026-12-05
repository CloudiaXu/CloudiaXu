import { braidOffset } from './network-math.js';
import { ease, randomAt } from './star-birth-math.js';
import { createTextConstellation } from './text-constellation.js?v=mobile-animation-v4';

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const projectImages = [...document.querySelectorAll('.work-card img,.resume-work-thumb')];
if (projectImages.length) {
  const dialog = document.createElement('dialog');
  dialog.className = 'project-image-dialog';
  dialog.setAttribute('aria-labelledby', 'project-image-title');
  dialog.setAttribute('aria-describedby', 'project-image-description');
  const header = document.createElement('div'); header.className = 'project-image-header';
  const title = document.createElement('h2'); title.id = 'project-image-title';
  const close = document.createElement('button'); close.type = 'button'; close.textContent = '關閉';
  close.addEventListener('click', () => dialog.close());
  header.append(title, close);
  const content = document.createElement('div'); content.className = 'project-image-content';
  const image = document.createElement('img');
  const description = document.createElement('div'); description.id = 'project-image-description';
  description.className = 'project-image-description';
  content.append(image, description);
  dialog.append(header, content); document.body.append(dialog);
  projectImages.forEach(projectImage => {
    const card = projectImage.closest('.work-card,.resume-work');
    const name = card.querySelector('h3,h4').textContent.trim();
    const source = projectImage.src, alt = projectImage.alt;
    const paragraphs = [...card.querySelectorAll('p')].map(p => p.textContent.trim());
    const button = document.createElement('button'); button.type = 'button';
    button.setAttribute('aria-haspopup', 'dialog');
    button.setAttribute('aria-label', `查看${name}的圖片與說明`);
    if (source.endsWith('/gym-app.jpg') && card.matches('.work-card')) {
      button.className = 'project-image-open'; button.textContent = '查看畫面與說明';
      projectImage.closest('.work-thumb').replaceWith(button);
    } else {
      button.className = 'project-image-thumbnail';
      projectImage.replaceWith(button); button.append(projectImage);
    }
    button.addEventListener('click', () => {
      title.textContent = name; image.alt = alt; image.src = source;
      description.replaceChildren(...paragraphs.map(text => {
        const p = document.createElement('p'); p.textContent = text; return p;
      }));
      dialog.showModal(); content.scrollTop = 0;
    });
  });
  dialog.addEventListener('click', event => {
    const r = dialog.getBoundingClientRect();
    if (event.target === dialog && (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom)) dialog.close();
  });
}
const texts = createTextConstellation(reduced,
  '.nav,.page-head,main h2,main h3,main h4,main p,main li,main dt,main dd,' +
  'main .work-label,main .chip-row,main .card-links,main .project-image-open,' +
  'main .resume-meta,main .resume-contact,main .exp-head,main .work-thumb,' +
  'main .resume-photo,main .resume-work-thumb,footer#contact');
const canvas = document.createElement('canvas');
canvas.id = 'subpage-network';
canvas.setAttribute('aria-hidden', 'true');
document.body.prepend(canvas);
const ctx = canvas.getContext('2d');
const resume = !!document.querySelector('.resume');
const touchLayout = matchMedia('(max-width: 899px), (any-pointer: coarse)');
const head = document.querySelector('.page-head');
const mark = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
mark.setAttribute('viewBox', '0 0 40 40');
mark.classList.add('brand-constellation');
mark.setAttribute('aria-hidden', 'true');
const vertices = [[7,15],[25,4],[34,4],[34,26],[16,37],[7,37],[7,15],[16,15],[34,4],[34,26],[16,26],[16,37],[16,15],[25,4],[25,26],[7,37]];
const line = document.createElementNS(mark.namespaceURI, 'polyline');
line.setAttribute('points', vertices.map(p => p.join(',')).join(' '));
line.setAttribute('fill', 'none'); line.setAttribute('stroke', '#61b7e1'); line.setAttribute('stroke-width', '.7');
mark.append(line);
vertices.slice(0,6).forEach(([x,y]) => {
  const dot = document.createElementNS(mark.namespaceURI, 'circle');
  dot.setAttribute('cx', x); dot.setAttribute('cy', y); dot.setAttribute('r', '1.5'); dot.setAttribute('fill', '#b6dff2'); mark.append(dot);
});
document.querySelector('.brand-dot').replaceWith(mark);
let width, height, bounds = [], masks = [], dirty = true, start, last = -1;
let skip = !!location.hash || performance.getEntriesByType('navigation')[0]?.type === 'back_forward';
const elements = [...document.querySelectorAll('.page-head,.works-group,.work-card,.resume-head,.resume-section,.footer-card')];
const rect = element => { const r = element.getBoundingClientRect(); return { x:r.x, y:r.y+scrollY, width:r.width, height:r.height }; };
function measure() {
  width = innerWidth; height = innerHeight;
  const ratio = Math.min(devicePixelRatio || 1, width < 600 ? 1.5 : 2);
  canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
  canvas.style.width = `${width}px`; canvas.style.height = `${height}px`;
  ctx.setTransform(ratio,0,0,ratio,0,0);
  bounds = elements.map(element => ({ element, ...rect(element) }));
  masks = [];
  const walker = document.createTreeWalker(document.querySelector('main'), NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  let node;
  while ((node = walker.nextNode())) {
    if (!node.textContent.trim() || node.parentElement.closest('script,style,canvas')) continue;
    range.selectNodeContents(node);
    for (const r of range.getClientRects()) if (r.width) masks.push({ x:r.x-4,y:r.y+scrollY-3,width:r.width+8,height:r.height+6 });
  }
  document.querySelectorAll('main img').forEach(image => masks.push(rect(image)));
  dirty = false;
}
const observer = new ResizeObserver(() => { dirty = true; });
observer.observe(document.body); elements.forEach(element => observer.observe(element));
addEventListener('resize', () => { dirty = true; });
document.fonts.ready.then(() => { dirty = true; });
for (const event of ['wheel','scroll','keydown']) addEventListener(event, () => { skip = true; }, { passive:true,once:true });
addEventListener('pointerdown', event => {
  if (event.target instanceof Element && event.target.closest('a,button,summary,input,select,textarea')) skip = true;
}, { passive:true });
addEventListener('beforeprint', texts.revealAll);
function graph(points, alpha, reach = 65) {
  for (let i=0;i<points.length;i++) {
    const a=points[i];
    for (let j=i+1;j<Math.min(points.length,i+5);j++) {
      const b=points[j], d=Math.hypot(a.x-b.x,a.y-b.y);
      if (d>reach) continue;
      ctx.strokeStyle=`rgba(125,199,232,${alpha*(1-d/reach)*.6})`;
      ctx.lineWidth=.65; ctx.beginPath(); ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
    }
    ctx.fillStyle=`rgba(157,216,241,${alpha*(i%9===0?.95:.5)})`;
    ctx.beginPath();ctx.arc(a.x,a.y,i%9===0?1.7:.8,0,Math.PI*2);ctx.fill();
  }
}
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden || now-last < (width<600?33:16)) return;
  last=now; if (start===undefined) start=now;
  const elapsed=(now-start)/1000, time=reduced.matches?4:4*ease(elapsed/4);
  if(dirty) measure();
  texts.update(elapsed,skip); texts.draw();
  ctx.clearRect(0,0,width,height);
  const appear=reduced.matches||skip?1:ease((elapsed-.15)/1.6);
  ctx.globalAlpha=appear;
  const title=rect(head.querySelector('h1')), compact=width<600;
  const range=document.createRange(); range.selectNodeContents(head.querySelector('h1'));
  const titleInk=range.getBoundingClientRect();
  const radius=compact?34:48;
  const cx=titleInk.right+24+radius*.95, cy=title.y-scrollY+title.height*.45;
  const orbit=Array.from({length:160},(_,j)=>{
    const f=j/159, angle=f*Math.PI*(resume?12:10)+time*1.15+Math.sin(time*1.4-f*Math.PI*2)*.28;
    const morph=reduced.matches?1:ease((elapsed-.3)/2);
    const settle = Math.sin(time*Math.PI/4)**2;
    const breathing = 1 + Math.sin(time*3)*.16*settle;
    // A continuous rising helix: fixed turns accumulate rather than reset.
    const target={x:cx+(f-.5)*radius*1.9*breathing+Math.cos(angle)*radius*.16,
      y:cy+Math.sin(angle)*radius*.36*(1+Math.sin(time*1.4-f*6)*.12)-(f-.5)*radius*.85};
    return { x:target.x+(randomAt(j,2)-.5)*width*.4*(1-morph),
      y:target.y+(randomAt(j,3)-.5)*height*.4*(1-morph) };
  });
  ctx.strokeStyle='rgba(139,211,241,.4)';
  ctx.beginPath();ctx.moveTo(titleInk.right+7,cy);ctx.lineTo(orbit[0].x,orbit[0].y);ctx.stroke();
  ctx.fillStyle='rgba(177,226,245,.8)';
  ctx.beginPath();ctx.arc(titleInk.right+7,cy,1.5,0,Math.PI*2);ctx.fill();
  ctx.lineWidth=.8;
  orbit.forEach((point,j)=>{
    if(!j) return;
    const depth=.5+.5*Math.cos(j/159*Math.PI*(resume?12:10)+time*1.15);
    ctx.strokeStyle=`rgba(139,211,241,${.28+depth*.48})`;
    ctx.beginPath();ctx.moveTo(orbit[j-1].x,orbit[j-1].y);ctx.lineTo(point.x,point.y);ctx.stroke();
  });
  orbit.forEach((point,j)=>{
    if(j%3) return;
    ctx.fillStyle=`rgba(177,226,245,${j%15===0?.95:.5})`;
    ctx.beginPath();ctx.arc(point.x,point.y,j%15===0?1.8:.8,0,Math.PI*2);ctx.fill();
  });
  if(!reduced.matches && elapsed<4) for(let spark=0;spark<3;spark++) {
    const u=(time*.16+spark/3)%1, position=u*159;
    const i=Math.min(158,Math.floor(position)), f=position-i;
    const x=orbit[i].x+(orbit[i+1].x-orbit[i].x)*f;
    const y=orbit[i].y+(orbit[i+1].y-orbit[i].y)*f;
    ctx.fillStyle=`rgba(220,245,255,${Math.sin(u*Math.PI)**2*(1-ease((elapsed-3)/1))})`;
    ctx.beginPath();ctx.arc(x,y,compact?1.8:2.3,0,Math.PI*2);ctx.fill();
  }
  bounds.forEach((b,index)=>{
    // Document-attached CSS rails stay sharp during mobile inertial scrolling.
    if (resume && touchLayout.matches) return;
    const top=b.y-scrollY;
    if(top>height+30 || top+b.height< -30) return;
    if(b.element.matches('.footer-card')) {
      for(let strand=0;strand<(compact?3:5);strand++){
        const points=Array.from({length:44},(_,j)=>({x:b.x+j/43*b.width,
          y:top+(b.element===head?b.height:0)+braidOffset(strand,5,j/43,time,compact?10:17)}));
        graph(points,.48,90);
      }
    } else if(b.element.matches('.resume-section')) {
      const points=Array.from({length:Math.min(90,Math.ceil(b.height/14))},(_,j)=>({x:b.x+3*Math.sin(j*.4+time*.4),y:top+j*14}));
      graph(points,.7,30);
    } else if(b.element.matches('.work-card')) {
      const points=Array.from({length:36},(_,j)=>({x:b.x+j/35*b.width,y:top+Math.sin(j*.5+time*.6+index)*3}));
      graph(points,.6,80);
    }
  });
  masks.forEach(r=>ctx.clearRect(r.x,r.y-scrollY,r.width,r.height));
  ctx.clearRect(0,0,width,85);
  ctx.globalAlpha=1;
}
requestAnimationFrame(frame);
