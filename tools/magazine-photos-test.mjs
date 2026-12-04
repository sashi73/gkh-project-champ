// Test: the magazine with a photo on every chapter (each style): page numbers and contents right, no empty pages, and the printed page small (photos held once, as blobs). node tools/magazine-photos-test.mjs [style,style]
// Checks the PDF's page count, that each contents entry names the page its chapter starts on, the links, and a number at the foot of every page.
const { chromium } = await import('playwright').catch(() => import('/home/claude/.npm-global/lib/node_modules/playwright/index.mjs'));
import fs from 'node:fs'; import { execSync } from 'node:child_process';
const src = fs.readFileSync(process.env.SRC || 'admin/admin-magazine.js', 'utf8');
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
const P0 = await br.newPage(); const big = await P0.evaluate(() => { const out = []; for (let i = 0; i < 6; i++) { const c = document.createElement('canvas'); c.width = 800; c.height = 530; const x = c.getContext('2d'); for (let k = 0; k < 4000; k++) { x.fillStyle = 'hsl(' + ((k * 37 + i * 50) % 360) + ',70%,' + (30 + k % 40) + '%)'; x.fillRect(Math.random() * 800, Math.random() * 530, 4 + Math.random() * 30, 4 + Math.random() * 30); } for (let k = 0; k < 60000; k++) { x.fillStyle = 'hsl(' + (k % 360) + ',60%,50%)'; x.fillRect(Math.random() * 800, Math.random() * 530, 3, 3); } out.push(c.toDataURL('image/jpeg', 0.97)); } return out; }); await P0.close();
console.log('photo sizes MB', big.map((b) => (b.length / 1e6).toFixed(1)).join(','));
D.photos = big; D.photoSets = { gen: big.slice(0, 3), E: big.slice(3, 4), S: big.slice(4, 5), G: big.slice(5, 6) };
for (const st of (process.argv[2] || 'national,horizon,canopy,atlas,aurora,signal').split(',')) {
  const A = await br.newPage();
  await A.setContent('<html><body></body></html>');
  await A.evaluate((code) => { window.MBS = { api: () => Promise.reject(new Error('x')), studio: { _: { WD: (k) => k, md: (t) => '<p>' + t + '</p>', closingHtml: () => '<section class="pg cl-dis" style="width:210mm;height:297mm;page-break-after:always">Disclaimer</section><section class="pg cl-back" style="width:210mm;height:297mm">Back</section>' } } }; eval(code); }, src);
  const html = await A.evaluate(([D, st]) => window.MBS.mag.build(D, st, { cover: D.photos[0], ch: Object.fromEntries(D.chapters.map((c, i) => [i, D.photos[i % 6]])) }, window.MBS.studio._.md, window.MBS.studio._.WD), [D, st]);
  const pag = await A.evaluate(() => window.MBS.mag.paginate.toString()); await A.close();
  const B = await br.newPage({ viewport: { width: 1200, height: 900 } }); await B.setContent('<html><body></body></html>');
  if (process.env.LIGHT !== '0') { await B.evaluate((code) => { window.MBS = { api: () => Promise.reject(new Error('x')), studio: { _: {} } }; eval(code); }, src); const tl = Date.now(); const hl = await B.evaluate(([D, st]) => { window.MBS.studio._ = { WD: (k) => k, md: (t) => '<p>' + t + '</p>', closingHtml: () => '' }; const keys = D.chapters.map((c, i) => i); return window.MBS.mag._lightList([D.photos[0]].concat(keys.map((i) => D.photos[i % 6])), window).then((L) => { const P2 = { cover: L[0], ch: {} }; keys.forEach((k, i) => { P2.ch[k] = L[i + 1]; }); const h = window.MBS.mag.build(D, st, P2, window.MBS.studio._.md, window.MBS.studio._.WD); return window.MBS.mag._lighten(h, window).then((h2) => { document.open(); document.write(h2); document.close(); return h2.length; }); }); }, [D, st]); console.log(st, 'lighten ms', Date.now() - tl, 'page MB', (hl / 1e6).toFixed(2)); }
  else await B.setContent(html);
  await B.waitForTimeout(300);
  const pages = await B.evaluate((f) => (0, eval)('(' + f + ')')(window), pag);
  const marks = await B.evaluate(() => [...document.querySelectorAll('.mgsc b')].map((b) => +b.textContent).sort((x, y) => x - y));
  if (process.env.SHOT) { await B.evaluate(() => { const m = [...document.querySelectorAll('.mgsc.br')][3]; window.scrollTo({ top: m.getBoundingClientRect().top + scrollY - 450, behavior: 'instant' }); }); await B.waitForTimeout(200); await B.screenshot({ path: '/tmp/screen-' + st + '.png' });
    await B.evaluate(() => window.scrollTo({ top: document.querySelector('.tc').getBoundingClientRect().top + scrollY - 20, behavior: 'instant' })); await B.waitForTimeout(200); await B.screenshot({ path: '/tmp/screen-toc-' + st + '.png' }); }
  const toc = await B.evaluate(() => [...document.querySelectorAll('.toc li:not(.pt)')].map((li) => [li.querySelector('span').textContent, +li.querySelector('b').textContent]));
  const links = await B.evaluate(() => [...document.querySelectorAll('.toc a')].every((a) => document.querySelector(a.getAttribute('href'))));
  const f = '/tmp/mag-' + st + '.pdf'; const t0 = Date.now(); await B.pdf({ path: f, preferCSSPageSize: true, printBackground: true }); console.log(st, 'pdf ms', Date.now() - t0, 'html MB', (html.length / 1e6).toFixed(1)); await B.close();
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
