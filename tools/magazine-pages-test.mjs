// Test: the magazine's page numbers against Chrome's real PDF, in every style (node tools/magazine-pages-test.mjs [style,style]).
// Checks the PDF's page count, that each contents entry names the page its chapter starts on, the links, and a number at the foot of every page.
const { chromium } = await import('playwright').catch(() => import('/home/claude/.npm-global/lib/node_modules/playwright/index.mjs'));
import fs from 'node:fs'; import { execSync } from 'node:child_process';
const src = fs.readFileSync('admin/admin-magazine.js', 'utf8');
const lorem = (n) => Array.from({ length: n }, (_, i) => 'Sentence ' + i + ' about emissions, water, people and governance in the reporting year, with figures and context for readers.').join(' ');
const chapters = []; let no = 0;
const mk = (title, kind) => { const b = [];
  if (kind === 'short') b.push({ t: 'p', text: lorem(3) });
  if (kind === 'long') { for (let k = 0; k < 9; k++) { b.push({ t: 'h', text: 'Part ' + k }); b.push({ t: 'p', text: lorem(7) }); if (k % 3 === 1) b.push({ t: 'cards', cols: 2, items: [1, 2, 3, 4].map((x) => ({ title: 'Card ' + x, text: lorem(3) })) }); if (k % 3 === 2) b.push({ t: 'callout', title: 'Note', text: lorem(4) }); } }
  if (kind === 'table') { b.push({ t: 'p', text: lorem(4) }); b.push({ t: 'table', title: 'Index', head: ['Standard', 'Ref', 'Disclosure', 'Status'], rows: Array.from({ length: 70 }, (_, i) => ['GRI ' + i, '30' + i, lorem(1), 'Reported']) }); }
  if (kind === 'stats') { b.push({ t: 'stats', items: [{ v: '1.33', l: 'PUE' }, { v: '27%', l: 'Renewable' }, { v: '640', l: 'People' }] }); b.push({ t: 'p', text: lorem(12) }); }
  chapters.push({ title, no: ++no, blocks: b, lead: kind === 'short' ? '' : 'Lead text for ' + title }); };
chapters.push({ divider: true, part: 'Part 1', title: 'Introduction', list: ['a', 'b'] });
mk('Message from the CEO', 'short'); mk('The year in review', 'short'); mk('About this report', 'long'); mk('Governance and strategy', 'stats'); mk('Material topics', 'long');
chapters.push({ divider: true, part: 'Part 2', title: 'Environment' });
mk('Climate', 'long'); mk('Energy', 'short'); mk('Water', 'stats'); mk('Waste', 'long');
chapters.push({ divider: true, part: 'Part 3', title: 'Social and governance' });
mk('People', 'long'); mk('Safety', 'short'); mk('Community', 'stats'); mk('Ethics', 'long'); mk('Content index', 'table'); mk('Conclusion', 'short');
const D = { title: 'Harbourline Test', kicker: 'ESG Report', subtitle: 'FY2026 · test', footer: 'ESG report · Harbourline Test', toc: true, chapters, lang: 'en' };
const br = await chromium.launch(); const results = [];
for (const st of (process.argv[2] || 'national,horizon,canopy,atlas,aurora,signal').split(',')) {
  const A = await br.newPage();
  await A.setContent('<html><body></body></html>');
  await A.evaluate((code) => { window.MBS = { api: () => Promise.reject(new Error('x')), studio: { _: { WD: (k) => k, md: (t) => '<p>' + t + '</p>', closingHtml: () => '<section class="pg cl-dis" style="width:210mm;height:297mm;page-break-after:always">Disclaimer</section><section class="pg cl-back" style="width:210mm;height:297mm">Back</section>' } } }; eval(code); }, src);
  const html = await A.evaluate(([D, st]) => window.MBS.mag.build(D, st, { ch: {} }, window.MBS.studio._.md, window.MBS.studio._.WD), [D, st]);
  const pag = await A.evaluate(() => window.MBS.mag.paginate.toString()); await A.close();
  const B = await br.newPage({ viewport: { width: 1200, height: 900 } }); await B.setContent(html); await B.waitForTimeout(300);
  const pages = await B.evaluate((f) => (0, eval)('(' + f + ')')(window), pag);
  const marks = await B.evaluate(() => [...document.querySelectorAll('.mgsc b')].map((b) => +b.textContent).sort((x, y) => x - y));
  if (process.env.SHOT) { await B.evaluate(() => { const m = [...document.querySelectorAll('.mgsc.br')][3]; window.scrollTo({ top: m.getBoundingClientRect().top + scrollY - 450, behavior: 'instant' }); }); await B.waitForTimeout(200); await B.screenshot({ path: '/tmp/screen-' + st + '.png' });
    await B.evaluate(() => window.scrollTo({ top: document.querySelector('.tc').getBoundingClientRect().top + scrollY - 20, behavior: 'instant' })); await B.waitForTimeout(200); await B.screenshot({ path: '/tmp/screen-toc-' + st + '.png' }); }
  const toc = await B.evaluate(() => [...document.querySelectorAll('.toc li:not(.pt)')].map((li) => [li.querySelector('span').textContent, +li.querySelector('b').textContent]));
  const links = await B.evaluate(() => [...document.querySelectorAll('.toc a')].every((a) => document.querySelector(a.getAttribute('href'))));
  const f = '/tmp/mag-' + st + '.pdf'; await B.pdf({ path: f, preferCSSPageSize: true, printBackground: true }); await B.close();
  const n = +execSync(`pdfinfo ${f} | grep Pages | awk '{print $2}'`).toString().trim();
  const txt = []; for (let p = 1; p <= n; p++) txt.push(execSync(`pdftotext -layout -f ${p} -l ${p} ${f} -`).toString());
  const errs = [];
  { const blank = []; for (let p = 2; p < n; p++) { const L = txt[p - 1].split('\n').map((l) => l.trim()).filter(Boolean).filter((l) => !/^ESG report · Harbourline Test\s*\d*$/.test(l) && !/^\d+$/.test(l)); if (!L.length) blank.push(p); } if (blank.length) errs.push('blank pages: ' + blank.join(',')); }
  { const want = []; for (let p = 2; p < n; p++) want.push(p); const missing = want.filter((p) => !marks.includes(p)); if (missing.length) errs.push('screen: no marker for pages ' + missing.join(',')); if (marks.length !== new Set(marks).size) errs.push('screen: a page marked twice'); }
  if (n !== pages) errs.push('PDF has ' + n + ' pages, paginate said ' + pages);
  toc.forEach(([t, pg]) => { const real = txt.findIndex((x, i) => i > 1 && x.split('\n').some((l) => { const u = l.trim().toUpperCase(), T = t.toUpperCase(); return u === T || u.startsWith(T + '  '); })) + 1; if (real !== pg) errs.push(`"${t}" listed p${pg}, starts p${real}`); });
  for (let p = 2; p < n; p++) { const lines = txt[p - 1].split('\n').map((l) => l.trim()).filter(Boolean); const last = lines.slice(-3).join(' '); if (!lines.some((l) => new RegExp('(^|\\s)' + p + '$').test(l))) errs.push('page ' + p + ' foot: ' + last.slice(-60)); }
  const annots = execSync(`python3 -c "import sys;d=open('${f}','rb').read();print(d.count(b'/Link'))"`).toString().trim();
  results.push(st + ': ' + n + ' pages, links ' + annots + (links ? '' : ' (broken)') + (errs.length ? '\n   ' + errs.slice(0, 8).join('\n   ') + (errs.length > 8 ? '\n   +' + (errs.length - 8) + ' more' : '') : '  ✓ all page numbers right'));
}
await br.close(); console.log(results.join('\n'));
