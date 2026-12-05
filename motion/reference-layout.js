const main = document.querySelector('main');
const work = document.querySelector('#work');
main.insertBefore(work, document.querySelector('#highlights'));

// Keep the real content available while matching the reference's short cadence.
const body = document.querySelector('.text-body');
const paragraphs = [...body.querySelectorAll('p')];
const aboutDetails = document.createElement('details');
aboutDetails.className = 'about-details';
const aboutSummary = document.createElement('summary');
aboutSummary.textContent = '更多關於我';
aboutDetails.append(aboutSummary, ...paragraphs.slice(1));
body.append(aboutDetails);
const facts = document.createElement('p');
facts.className = 'about-facts';
facts.textContent = '6 年開發經驗 · 7 款公開上架 · 60 篇技術文章';
body.append(facts);

document.querySelectorAll('.exp-item').forEach(item => {
  const details = document.createElement('details');
  details.className = 'experience-details';
  const summary = document.createElement('summary');
  const head = item.querySelector('.exp-head');
  summary.append(head);
  details.append(summary, ...item.childNodes);
  item.append(details);
});

const descriptions = [
  '多重身份、課程預約與金流整合。獨立開發，完成雙平台上架。',
  '從目標挑戰、即時聊天到 AI Agent，探索 Flutter 的完整產品架構。',
  '讓每一步成為遊戲進度，結合 HealthKit、任務與收藏的散步 APP。',
];
document.querySelectorAll('#work .work-card').forEach((card, index) => {
  if (index > 2) { card.remove(); return; }
  card.querySelector('p').textContent = descriptions[index];
  const link = document.createElement('a');
  link.href = './works.html';
  link.className = 'work-open';
  link.textContent = '了解更多';
  card.append(link);
});

const mark = document.querySelector('.side-icon svg').cloneNode(true);
mark.setAttribute('class', 'brand-constellation');
mark.setAttribute('aria-hidden', 'true');
document.querySelector('.brand-dot').replaceWith(mark);

const top = document.createElement('a');
top.href = '#hero';
top.className = 'back-top';
top.setAttribute('aria-label', '回到頂部');
top.textContent = '\u2191';
document.querySelector('.footer-bottom').append(top);
