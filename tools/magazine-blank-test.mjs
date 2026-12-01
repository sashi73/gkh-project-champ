// Test: no empty pages when a chapter's content ends near the foot of a page (node tools/magazine-blank-test.mjs [style]).
// A one-page chapter ends with a table at 21 lengths around the page foot; Chrome must print no page that holds only the footer,
// and the contents must still name the right pages. (Chrome drops leftover bottom space instead of starting a page for it.)
const { chromium } = await import('playwright').catch(() => import('/home/claude/.npm-global/lib/node_modules/playwright/index.mjs'));
import fs from 'node:fs'; import { execSync } from 'node:child_process';
const src = fs.readFileSync('admin/admin-magazine.js', 'utf8'), st = process.argv[2] || 'signal';
const s1 = (n) => Array.from({ length: n }, (_, i) => 'Line ' + i + ' of the report text, on energy, water, people and governance.').join(' ');
const br = await chromium.launch(), out = [];
for (let n = 20; n <= 60; n += 2) {
  const D = { title: 'Blank test', kicker: 'ESG Report', subtitle: 'FY2026', footer: 'Blank test footer', toc: true, chapters: [
    { title: 'Opening', no: 1, blocks: [{ t: 'p', text: s1(40) }], lead: 'Lead' },
    { title: 'About this report', no: 2, blocks: [{ t: 'p', text: s1(n) }, { t: 'table', head: ['Item', 'Detail'], rows: [['Assurance', 'Reasonable'], ['Standards', 'GRI, TCFD'], ['Factor set', 'EMA grid'], ['Scoring method', 'GKH v1'], ['Contact', '']] }], lead: 'Lead' },
    { title: 'Our organisation', no: 3, blocks: [{ t: 'p', text: s1(30) }], lead: 'Lead' }] };
  const A = await br.newPage(); await A.setContent('<html><body></body></html>');
  await A.evaluate((code) => { window.MBS = { api: () => Promise.reject(new Error('x')), studio: { _: { WD: (k) => k, md: (t) => '<p>' + t + '</p>', closingHtml: () => '' } } }; eval(code); }, src);
  const html = await A.evaluate(([D, st]) => window.MBS.mag.build(D, st, { ch: {} }, window.MBS.studio._.md, window.MBS.studio._.WD), [D, st]);
  const pag = await A.evaluate(() => window.MBS.mag.paginate.toString()); await A.close();
  const B = await br.newPage(); await B.setContent(html); await B.waitForTimeout(150);
  const pages = await B.evaluate((f) => (0, eval)('(' + f + ')')(window), pag);
  const toc = await B.evaluate(() => [...document.querySelectorAll('.toc li:not(.pt)')].map((li) => [li.querySelector('span').textContent, +li.querySelector('b').textContent]));
  await B.pdf({ path: '/tmp/blank.pdf', preferCSSPageSize: true, printBackground: true }); await B.close();
  const np = +execSync("pdfinfo /tmp/blank.pdf | grep Pages | awk '{print $2}'").toString().trim(), txt = [];
  for (let p = 1; p <= np; p++) txt.push(execSync(`pdftotext -layout -f ${p} -l ${p} /tmp/blank.pdf -`).toString());
  const e = [];
  if (np !== pages) e.push('PDF ' + np + ' pages, counted ' + pages);
  for (let p = 2; p <= np; p++) if (!txt[p - 1].split('\n').map((l) => l.trim()).filter(Boolean).some((l) => !/^Blank test footer\s*\d*$/.test(l) && !/^\d+$/.test(l))) e.push('page ' + p + ' empty');
  toc.forEach(([t, pg]) => { const real = txt.findIndex((x, i) => i > 1 && x.split('\n').some((l) => l.trim().toUpperCase() === t.toUpperCase())) + 1; if (real !== pg) e.push(`"${t}" listed ${pg}, starts ${real}`); });
  if (e.length) out.push('lines ' + n + ': ' + e.join('; '));
}
await br.close(); console.log(out.length ? st + ': ' + out.length + ' of 21 lengths wrong\n  ' + out.join('\n  ') : st + ': 21 lengths, no empty page, contents right ✓');
