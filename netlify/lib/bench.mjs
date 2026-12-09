// 📚 Benchmarking against the best published ESG and sustainability reports, as evidence.
// One scorecard of 30 practices that leading reports show. Each benchmark report is read once by the AI and scored against it:
// only the scores and a short note of where each practice was found are kept, never the report's wording (it is the company's).
// Champ's own reports are scored on the same scorecard, from their data and text, without an AI call, every time one is written,
// and set against their peers (same sector and country when the library has 3 or more, then the sector, then everyone):
// the median, the top quarter, and the practices most leaders show that this report does not. The score joins Champ's rewards
// (learn.mjs), the gaps in writing become rules, and the library grows as reports come out. The library is GKH's: the
// environments read it, never write it.
import * as kv from './kv.mjs';
import { envNow, runIn } from './envctx.mjs';

const has = (v) => v != null && String(v).trim() !== '' && !/^(n\/?a|none|no|tbc|tbd|to confirm|unknown|-)$/i.test(String(v).trim());
const cnt = (o, ks) => ks.filter((k) => has((o || {})[k])).length;
const lvl = (n, full, part) => (n >= full ? 1 : n >= part ? 0.5 : 0);
const text = (doc) => (doc && doc.sections ? Object.values(doc.sections).filter((v) => typeof v === 'string').join('\n') : '');

// the eight weighted categories of a 100-point report-quality assessment (the weights add to 100); the target is 85 and above
export const CATS = [['Strategy and materiality', 15], ['Governance and accountability', 10], ['Climate strategy and transition', 20], ['Environmental performance', 10], ['Social performance', 15], ['Metrics and data quality', 15], ['Independent assurance', 10], ['Presentation and design', 5]];
export const AREAS = CATS.map((c) => c[0]);
export const TARGET = 85;
const words = (doc) => text(doc).split(/(?<=[.!?])\s+/).filter((t) => t.length > 30);
// [id, category, practice, what the AI looks for in a benchmark report, how Champ's own report is scored, a writing practice (true) or a data one]
export const CRIT = [
  ['c1', 0, 'Standards named and applied', 'names the reporting standards or frameworks it reports against (e.g. GRI, IFRS S1/S2, ESRS, TCFD, SASB) and says how it applies them', (x) => lvl((x.e.std || []).length, 2, 1)],
  ['c3', 0, 'A completed double materiality assessment', 'presents the outcome of a double materiality assessment (impact and financial ratings per topic), not only the process or a future update', (x) => { const m = Object.values(x.e.mat || {}).filter((t) => t && t.imp && t.fin); return lvl(m.length, 5, 1); }],
  ['c4', 0, 'Boundary and data period stated', 'states the boundary and the period the performance data covers, including where it differs from the year in the title', (x) => lvl(cnt(x.e.org, ['boundary', 'from', 'to']), 3, 1)],
  ['st1', 0, 'ESG tied to the business strategy and financial planning', 'links sustainability to the business model, strategy, capital spending and financial planning rather than presenting it as a separate activity', (x) => lvl((String(((x.doc || {}).sections || {}).strategy || '').length > 400 ? 1 : 0) + (has((x.e.climate || {}).finEffects) ? 1 : 0), 2, 1)],
  ['g1', 1, 'Board oversight of sustainability', 'names the board committees that oversee sustainability and climate, and the management council or officer accountable', (x) => lvl(cnt(x.e.board, ['susCommittee']) + cnt(x.e.climate, ['boardClimate']), 2, 1)],
  ['g2', 1, 'Pay linked to sustainability targets', 'links executive pay or performance objectives to sustainability or climate targets and says how', (x) => lvl(cnt(x.e.climate, ['climatePay']) + cnt(x.e.board, ['execEsg']), 1, 1)],
  ['g3', 1, 'Board composition disclosed', 'gives board size, independence and gender diversity', (x) => lvl(cnt(x.e.board, ['boardSize', 'indepPct', 'boardWomen']), 3, 1)],
  ['g4', 1, 'Governance code applied, with explanations', 'reports how it applies its national corporate governance code, with explanations for any departure', (x) => { const r = Object.values(x.e.govreg || {}).filter((t) => t && t.st && (t.how || t.st === 'Not applicable')).length; return r >= 10 ? 1 : r >= 4 ? 0.5 : 0; }],
  ['g5', 1, 'Ethics: code, anti-corruption, whistleblowing, risk management', 'has a code of conduct, anti-corruption policy, whistleblowing channel and an enterprise risk framework, and reports on them', (x) => lvl(cnt(x.e.ethics, ['code', 'antiCorrupt', 'gWhistle', 'erm']), 3, 1)],
  ['t1', 2, 'Quantified emissions target with a base year', 'sets an emissions reduction target with a percentage, target year and base year (ideally science-based)', (x) => lvl(cnt(x.e.climate, ['tgtPct', 'tgtYear']) + (has((x.e.carbon || {}).baseYear) ? 1 : 0), 3, 1)],
  ['t2', 2, 'A pathway with interim milestones', 'states a net-zero or long-term goal and a quantified pathway with interim (ideally annual) milestones to 2030', (x) => lvl(cnt(x.e.climate, ['netZero', 'tgtYear', 'tgtS3Pct']), 2, 1)],
  ['t5', 2, 'A transition plan', 'describes a climate transition plan: the actions, investment and timeline to meet its targets', (x) => (has((x.e.climate || {}).transition) ? 1 : 0)],
  ['cl1', 2, 'Sector decarbonisation levers quantified', 'quantifies the main levers of its sector with targets and progress: e.g. for aviation the share of sustainable fuel, fleet renewal and fuel efficiency; for logistics the electric or alternative-fuel fleet', (x) => { const t = String((x.e.climate || {}).transition || ''); return /\d/.test(t) && t.length > 120 ? 1 : has(t) ? 0.5 : 0; }],
  ['b5', 2, 'Climate risks and opportunities with financial effects', 'describes climate risks and opportunities and their (expected) financial effects', (x) => lvl(cnt(x.e.climate, ['risks', 'opps', 'finEffects']), 3, 1)],
  ['b6', 2, 'Climate scenario analysis', 'reports climate scenario analysis (e.g. 1.5°C and a higher-warming scenario) and its results', (x) => (has((x.e.climate || {}).scenario) ? 1 : 0)],
  ['q2', 3, 'Scope 1, 2 (both methods) and 3 reported', 'reports Scope 1, Scope 2 location- and market-based, and Scope 3 emissions in tCO2e', (x) => { const m = x.calc.em; return lvl((m.s1t != null ? 1 : 0) + (m.s2loc != null ? 1 : 0) + (m.s2mkt != null ? 1 : 0) + (m.s3t ? 1 : 0), 4, 2); }],
  ['q3', 3, 'Intensity measures', 'reports emissions intensity (per revenue, unit of output or employee)', (x) => (x.calc.em.intensity != null || x.calc.em.perFte != null ? 1 : 0)],
  ['q4', 3, 'Energy, water and waste quantified', 'gives energy use by source, water withdrawal and waste quantities', (x) => lvl(cnt(x.e.resources, ['energyMWh', 'waterWd', 'wasteT']), 3, 1)],
  ['c5', 3, 'Scope 3 by category, with methods and exclusions', 'reports Scope 3 by category, the estimation methods, and why any category is left out', (x) => lvl((x.calc.em.s3t ? 1 : 0) + (has((x.e.scope3 || {}).excluded) ? 1 : 0), 2, 1)],
  ['q5', 4, 'Safety and people figures', 'gives safety rates (e.g. LTIFR) over several years, workforce diversity and training figures', (x) => lvl(cnt(x.e.workforce, ['ltifr', 'women', 'trainHrs', 'womenMgmt']), 3, 1)],
  ['so1', 4, 'Human rights and the supply chain', 'covers human rights, modern slavery and child labour, a supplier code and supplier audits', (x) => lvl(cnt(x.e.rights, ['hrPolicy', 'modernSlavery', 'childLabour']) + cnt(x.e.community, ['supCode', 'supAudit']), 4, 2)],
  ['so2', 4, 'Community investment and development quantified', 'quantifies community investment, volunteering and people development (e.g. tuition or training spend)', (x) => lvl(cnt(x.e.community, ['invest', 'volHrs']) + cnt(x.e.workforce, ['trainHrs']), 2, 1)],
  ['b2', 4, 'Negative events disclosed', 'discloses fines, incidents, breaches, corruption cases or fatalities, even when the count is zero', (x) => lvl(cnt(x.e.ethics, ['corruptCases', 'breaches']) + cnt(x.e.resources, ['envFines']) + cnt(x.e.workforce, ['incidents', 'deaths']), 3, 1)],
  ['q1', 5, 'Claims backed by figures', 'most statements of performance carry a number with its unit and year rather than a general claim', (x) => { const S = words(x.doc); if (!S.length) return 0; const r = S.filter((t) => /\d/.test(t)).length / S.length; return r >= 0.35 ? 1 : r >= 0.2 ? 0.5 : 0; }, true],
  ['m5', 5, 'Achievements kept apart from plans', 'separates what was actually achieved from initiatives that are planned or proposed, and labels each', (x) => { const S = words(x.doc); if (!S.length) return 0; const r = S.filter((t) => /\b(will|plans? to|aims? to|intends? to|proposed|going to)\b/i.test(t)).length / S.length; return r < 0.2 ? 1 : r < 0.35 ? 0.5 : 0; }, true],
  ['t3', 5, 'Progress against last year', 'shows this year against previous years for its key measures', (x) => (x.prog && x.prog.prev && (x.prog.items || []).filter((i) => i.prev != null).length >= 3 ? 1 : x.prog && x.prog.prev ? 0.5 : 0)],
  ['m3', 5, 'Three years of data side by side', 'its data tables or appendix show at least three years side by side for energy, emissions and safety', (x) => (x.prog && (x.prog.items || []).filter((i) => i.prev != null).length >= 5 ? 1 : x.prog && x.prog.prev ? 0.5 : 0)],
  ['t4', 5, 'Says plainly where it is off track', 'names measures that worsened or targets that are behind, and why', (x) => { const worse = x.prog ? x.prog.worse || 0 : 0; if (!worse) return 1; return /(increase[ds]?|rose|worse|behind|did not|missed|off track|fell short|higher than)/i.test(text(x.doc)) ? 1 : 0; }, true],
  ['m1', 5, 'Base year and recalculation policy', 'states the base year, the base-year emissions and when it recalculates them', (x) => lvl(cnt(x.e.carbon, ['baseYear', 'baseT', 'baseBasis']), 3, 1)],
  ['m2', 5, 'Methods and emission factors named', 'explains the calculation methods and names the emission factor sources', (x) => (Object.keys(x.e.efsrc || {}).length >= 2 ? 1 : has((x.e.carbon || {}).fset) ? 0.5 : 0)],
  ['m4', 5, 'Estimates, offsets and data limitations disclosed', 'says which figures are estimated, how much relies on offsets, and the limits of its data', (x) => (/(estimat|limitation|data gap|assum|offset)/i.test(text(x.doc)) ? 1 : 0), true],
  ['b3', 5, 'No unsupported claims', 'makes no performance claim without evidence nearby (no vague "leading" or "world-class" without data)', (x) => { const n = ((x.doc || {}).checks || []).length; return !x.doc ? 0 : n === 0 ? 1 : n <= 5 ? 0.5 : 0; }, true],
  ['b4', 5, 'Nothing left unconfirmed', 'a finished document: no placeholders or missing figures', (x) => { const n = (x.doc || {}).toConfirm; return !x.doc ? 0 : n === 0 ? 1 : n <= 5 ? 0.5 : 0; }],
  ['b1', 6, 'Assurance level, provider and standard stated', 'states whether the figures are externally assured, by whom, at what level (limited or reasonable) and to which standard', (x) => lvl(cnt(x.e.org, ['assurance', 'assureStatus', 'assurer']), 3, 1)],
  ['a2', 6, 'Assurance covers the core figures, scope stated precisely', 'says exactly which figures the assurance covers (at least Scope 1 and 2), and which it does not', (x) => (has((x.e.org || {}).assureStatus) && /(scope [123]|isae|aa1000|limited assurance|reasonable assurance)/i.test(text(x.doc)) ? 1 : has((x.e.org || {}).assureStatus) ? 0.5 : 0)],
  ['p1', 7, 'Key figures and highlights up front', 'opens with the year\'s key figures and highlights, so a reader sees the results first', (x) => (x.doc ? 1 : 0)],
  ['p2', 7, 'Concise and easy to navigate', 'is concise (around 100 pages or fewer), with contents, clear chapters, charts and a data appendix', (x) => (x.doc ? 1 : 0)]
];
export const WRITING = new Set(CRIT.filter((c) => c[5]).map((c) => c[0]));
// the weighted 100-point score: each category's share of its weight, from the practices in it
const inCat = (k) => CRIT.filter((c) => c[1] === k);
// a practice scored null does not apply at the company's size (sizeband.mjs): it leaves its category, and a category with
// nothing left gives its weight to the others, so the weights still add up to 100
const applies = (s, c) => (s || {})[c[0]] !== null;
function weights(s) { const live = CATS.map((c, k) => inCat(k).some((x) => applies(s, x))), sum = CATS.reduce((a, c, k) => a + (live[k] ? c[1] : 0), 0) || 100; return CATS.map((c, k) => (live[k] ? (c[1] * 100) / sum : 0)); }
export function catScores(s) { const W = weights(s); return CATS.map(([name, w0], k) => { const L = inCat(k).filter((c) => applies(s, c)), v = L.length ? L.reduce((a, c) => a + (Number((s || {})[c[0]]) || 0), 0) / L.length : 0, w = Math.round(W[k] * 10) / 10; return { name, weight: w, base: w0, points: Math.round(W[k] * v * 10) / 10, na: !L.length }; }); }
const total = (s) => Math.round(catScores(s).reduce((a, c) => a + c.points, 0));
const gain = (c, v, s) => { if (s && !applies(s, c)) return 0; const W = weights(s), L = inCat(c[1]).filter((x) => applies(s, x)); return L.length ? (W[c[1]] / L.length) * (1 - (v || 0)) : 0; };   // the points a practice adds when it is fully shown

// 🏅 Champ's own report on the scorecard (no AI): x = { e, calc, cover, doc, prog }
export function scoreOwn(x) { const na = new Set(x.na || []), s = {}; CRIT.forEach((c) => { if (na.has(c[0])) { s[c[0]] = null; return; } let v = 0; try { v = c[4](x); } catch { v = 0; } s[c[0]] = v; }); return { scores: s, total: total(s), na: [...na] }; }

// the library (GKH's own store; read from an environment, never written there)
const fromGkh = (fn) => (envNow() ? runIn('', fn) : fn());
export async function library() { return fromGkh(async () => ((await kv.get('bench:lib').catch(() => null)) || { list: [] }).list || []); }
async function libSave(fn) { if (envNow()) throw new Error('The benchmark library is kept by GKH.'); return (await kv.update('bench:lib', (x) => { x = x || { list: [] }; x.list = x.list || []; fn(x.list); return x; }, () => ({ list: [] }))).list; }
const bid = () => 'B' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const clip = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);

// 🔎 a starter set to approve: widely followed reports in GKH's sectors and markets (links to the companies' own sustainability pages; the PDF is added to score it)
export const STARTERS = [
  ['A.P. Moller - Maersk', 'Logistics & Warehousing', 'Denmark', 'https://www.maersk.com/sustainability'],
  ['DHL Group', 'Logistics & Warehousing', 'Germany', 'https://group.dhl.com'],
  ['Singapore Airlines', 'Aviation', 'Singapore', 'https://www.singaporeair.com'],
  ['Qantas Group', 'Aviation', 'Australia', 'https://www.qantas.com'],
  ['BHP', 'Mining', 'Australia', 'https://www.bhp.com/sustainability'],
  ['Anglo American', 'Mining', 'United Kingdom', 'https://www.angloamerican.com/sustainability'],
  ['Standard Bank Group', 'Banking & Finance', 'South Africa', 'https://www.standardbank.com'],
  ['Maybank', 'Banking & Finance', 'Malaysia', 'https://www.maybank.com'],
  ['Tenaga Nasional', 'Utilities', 'Malaysia', 'https://www.tnb.com.my'],
  ['Unilever', 'Consumer Goods', 'United Kingdom', 'https://www.unilever.com/sustainability/']
];
// reports added to the suggestions after the first seeding (each once, by company)
const LATER = [['FedEx', 'Logistics & Warehousing', 'United States', 'https://images.fedex.com/content/dam/fedex/us-united-states/sustainability/gcrs/FedEx_2024_ESG_Report.pdf', '2024 ESG Report', 'FY2023 data (year to 31 May 2023)']];
// the same company under two names ("FedEx" and "FedEx Corporation", "DHL" and "DHL Group"): the core of the name, without the legal words
const CORE = (s) => norm(String(s || '').replace(/\b(corporation|corp|group|holdings?|limited|ltd|berhad|bhd|plc|inc|incorporated|company|co|a\/s|ag|sa|nv|se|pte|llc|tbk)\b\.?/gi, ''));
export const sameCompany = (a, b) => { const x = CORE(a), y = CORE(b); return !!x && !!y && (x === y || (x.length >= 4 && y.startsWith(x)) || (y.length >= 4 && x.startsWith(y))); };
export async function topUp(by) {
  if (envNow()) return; const L = await library();
  // a suggestion Champ added for a company already in the library under another name (scored, or there first) is taken off, unless its file was added
  const dup = L.filter((b) => b.source === 'Champ suggested' && b.status !== 'scored' && !b.r2 && L.some((o) => o.id !== b.id && sameCompany(o.company, b.company) && (o.status === 'scored' || (o.at || 0) < (b.at || 0))));
  if (dup.length) await libSave((list) => { for (let i = list.length - 1; i >= 0; i--) if (dup.some((d) => d.id === list[i].id)) list.splice(i, 1); });
  const L2 = dup.length ? await library() : L, miss = LATER.filter((x) => !L2.some((b) => sameCompany(b.company, x[0]))); if (!miss.length) return;
  await libSave((list) => { miss.forEach(([company, sector, country, url, title, year]) => list.push({ id: bid(), company, title, year, sector, country, url, status: 'suggested', at: Date.now(), by: clip(by, 60), source: 'Champ suggested' })); });
}
export async function seed(by) {
  const L = await library(); if (L.length) return L;
  return libSave((list) => { STARTERS.forEach(([company, sector, country, url]) => list.push({ id: bid(), company, title: 'Latest sustainability report', year: '', sector, country, url, status: 'suggested', at: Date.now(), by: clip(by, 60), source: 'Champ suggested' })); });
}
export async function add(f, by) {
  const company = clip(f.company, 120); if (!company) return { error: 'Name the company.' };
  const L = await libSave((list) => { list.unshift({ id: bid(), company, title: clip(f.title, 160) || 'Sustainability report', year: clip(f.year, 12), sector: clip(f.sector, 80), country: clip(f.country, 60), url: /^https?:\/\//.test(f.url || '') ? clip(f.url, 400) : '', status: 'suggested', at: Date.now(), by: clip(by, 60), source: 'Added by hand' }); });
  return { list: L };
}
// 📁 the report files themselves are kept in R2 (bench/...), so the library holds the originals as well as their scores
export async function uploadUrl(name) {
  if (envNow()) return { error: 'The benchmark library is kept by GKH.' };
  const R2 = await import('./r2.mjs'); if (!R2.ready()) return { r2: false };
  const k = 'bench/' + Date.now().toString(36) + '-' + clip(name, 100).replace(/[^\w.-]+/g, '_');
  return { r2: true, key: k, url: R2.presign('PUT', k, { expires: 1800 }) };
}
export async function fileUrl(id) {
  const b = (await library()).find((x) => x.id === id); if (!b || !b.r2) return { error: 'No file is kept for this report.' };
  const R2 = await import('./r2.mjs'); return { url: R2.presign('GET', b.r2, { expires: 300, download: b.file || 'report.pdf' }) };
}
export async function edit(f) {
  const id = clip(f.id, 20);
  let gone = null;
  const L = await libSave((list) => { const i = list.findIndex((b) => b.id === id); if (i < 0) return; if (f.del) { gone = list[i].r2 || null; list.splice(i, 1); return; } const b = list[i];
    ['company', 'title', 'year', 'sector', 'country'].forEach((k) => { if (f[k] != null) b[k] = clip(f[k], k === 'title' ? 160 : 120); }); if (f.approve) b.approved = true; });
  if (gone) { const R2 = await import('./r2.mjs'); await R2.del(gone).catch(() => {}); }
  return { list: L };
}
// ✨ a benchmark report read by the AI and scored (ask is the AI call, given by the caller); only scores and short notes are kept
export async function scoreReport(id, textIn, file, ask, by, more = {}) {
  const L = await library(), b = id ? L.find((x) => x.id === id) : null;
  const t = String(textIn || ''); if (t.length < 2000) return { error: 'Too little text could be read from this file: is it a scanned PDF?' };
  const r = await ask({ system: 'You assess a published ESG or sustainability report against a scorecard of reporting practices, as evidence for benchmarking. For each practice decide: 1 (clearly shown), 0.5 (partly) or 0 (not found in the text given). ' +
      'Judge only from the text given. The note says, in your own words, what was found and where (a section or page), under 140 characters; never copy sentences from the report. Return JSON only.',
    user: { task: 'Return {"company":"","title":"","year":"the reporting year, e.g. 2025 or FY2025","sector":"","country":"the main country","scores":[{"id":"","v":1,"note":""}]} for every practice id.', practices: CRIT.map((c) => ({ id: c[0], practice: c[2], what_to_look_for: c[3] })), file: clip(file, 160), report_text: t.slice(0, 110000) } });
  if (!r || r.error) return { error: (r && r.error) || 'The AI could not read the report.' };
  const s = {}, notes = {}; (Array.isArray(r.scores) ? r.scores : []).forEach((x) => { if (!x || !CRIT.some((c) => c[0] === x.id)) return; const v = Number(x.v); s[x.id] = v >= 1 ? 1 : v >= 0.5 ? 0.5 : 0; notes[x.id] = clip(x.note, 160); });
  if (Object.keys(s).length < CRIT.length - 8) return { error: 'The AI scored too few practices. Try again.' };
  const rec = { company: clip(r.company || (b && b.company), 120) || clip(file, 80), title: clip(r.title, 160) || (b && b.title) || 'Sustainability report', year: clip(r.year, 12), sector: (b && b.sector) || clip(r.sector, 80), country: (b && b.country) || clip(r.country, 60), scores: s, notes, total: total(s), status: 'scored', scoredAt: Date.now(), file: clip(file, 160), approved: true, own: !!more.own, ...(more.r2 && /^bench\/[\w.-]+$/.test(more.r2) ? { r2: more.r2, size: Number(more.size) || 0 } : {}) };
  const list = await libSave((list) => { const i = b ? list.findIndex((x) => x.id === b.id) : -1; if (i >= 0) Object.assign(list[i], rec); else list.unshift({ id: bid(), url: '', at: Date.now(), by: clip(by, 60), source: 'Added by hand', ...rec }); });
  const report = list.find((x) => x.company === rec.company && x.scoredAt === rec.scoredAt);
  // ✍️ one of GKH's own sample reports: Champ also learns how it is written (structure, style, how it handles evidence), as rules without any figures or names
  let lessons = 0;
  if (more.own) { const w = await ask({ system: 'You read a sustainability report written by GKH, the consultancy that uses this AI, as an example of the writing it wants. Draw out what makes it good to learn from: its structure, how it leads with evidence, how it handles targets, gaps and assurance, its tone. ' +
      'Write each as a short, general writing rule for the AI (one sentence under 30 words, starting with a verb). Never include the client\'s name, places, people or any figure. At most 6 rules. Return JSON only: {"rules":[{"rule":"","slot":"docs"}]}.', user: { report_text: t.slice(0, 60000) } });
    const LR = await import('./learn.mjs'); lessons = await LR.addRules((w && w.rules) || [], 'GKH sample: ' + (rec.title || rec.company), by).catch(() => 0); }
  return { report, lessons, tokens: r._used || 0 };
}
// the peers of a report: its sector and country (3 or more), else its sector (3 or more), else every scored report
const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z]/g, '');
export function peersOf(L, sector, country) {
  const S = L.filter((b) => b.status === 'scored'), bySec = S.filter((b) => norm(b.sector) && norm(b.sector) === norm(sector)), both = bySec.filter((b) => norm(b.country) === norm(country));
  if (both.length >= 3) return { group: (sector || '') + ' in ' + (country || ''), list: both };
  if (bySec.length >= 3) return { group: sector, list: bySec };
  return { group: S.length ? 'all benchmark reports' : '', list: S };
}
const pct = (a, p) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y), i = (s.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i); return Math.round(s[lo] + (s[hi] - s[lo]) * (i - lo)); };
// this report against its peers: the score, the median and top quarter, and the gaps that most leaders do not have
export async function compare(own, sector, country, size) {
  // a small company is compared with reports of its own size only (the library's leading reports are large companies' reports)
  const sme = size && size.sme, P = sme ? { group: (size.label || '') + ' companies', list: (await library()).filter((b) => b.status === 'scored' && b.size === size.band) } : peersOf(await library(), sector, country), T = P.list.length >= 3 ? P.list.map((b) => b.total) : sme ? [] : P.list.map((b) => b.total);
  const prevalence = Object.fromEntries(CRIT.map((c) => [c[0], P.list.length ? P.list.filter((b) => (b.scores || {})[c[0]] === 1).length / P.list.length : null]));
  const gaps = CRIT.filter((c) => own.scores[c[0]] !== null && (own.scores[c[0]] || 0) < 1).map((c) => ({ id: c[0], area: AREAS[c[1]], practice: c[2], ours: own.scores[c[0]] || 0, leaders: prevalence[c[0]] == null ? null : Math.round(100 * prevalence[c[0]]), writing: !!c[5] }))
    .sort((a, b) => ((b.leaders == null ? 50 : b.leaders) - (a.leaders == null ? 50 : a.leaders)) || (a.ours - b.ours));
  gaps.forEach((g) => { g.pts = Math.round(10 * gain(CRIT.find((c) => c[0] === g.id), g.ours, own.scores)) / 10; });
  // the road to the target: the gaps worth the most points first, until the score reaches 85
  const road = []; let at = own.total; gaps.slice().sort((a, b) => b.pts - a.pts).forEach((g) => { if (at >= TARGET) return; road.push(g); at += g.pts; });
  return { score: own.total, target: TARGET, cats: catScores(own.scores), scores: own.scores, na: own.na || [], size: size || null, peers: T.length ? P.list.length : 0, group: P.group, median: pct(T, 0.5), top: pct(T, 0.75), gaps, road: road.map((g) => g.id), reach: Math.round(at) };
}
export async function summary() {
  const L = await library(), S = L.filter((b) => b.status === 'scored'), T = S.map((b) => b.total);
  return { list: L, scored: S.length, target: TARGET, cats: CATS.map((c) => ({ name: c[0], weight: c[1] })), median: pct(T, 0.5), top: pct(T, 0.75), crit: CRIT.map((c) => ({ id: c[0], area: AREAS[c[1]], practice: c[2], leaders: S.length ? Math.round((100 * S.filter((b) => (b.scores || {})[c[0]] === 1).length) / S.length) : null })), areas: AREAS };
}
