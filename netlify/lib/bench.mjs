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

// [id, area, practice, what the AI looks for in a benchmark report, how Champ's own report is scored, a writing practice (true) or a data one]
export const AREAS = ['Completeness', 'Quantification', 'Targets and progress', 'Comparability and method', 'Balance and credibility', 'Governance link'];
export const CRIT = [
  ['c1', 0, 'Standards named and applied', 'names the reporting standards or frameworks it reports against (e.g. GRI, IFRS S1/S2, ESRS, TCFD) and says how it applies them', (x) => lvl((x.e.std || []).length, 2, 1)],
  ['c2', 0, 'Content index for each standard', 'has a content index (GRI index or similar) mapping each disclosure to where it is reported', (x) => { const v = Object.values(x.cover || {}); const a = v.length ? v.reduce((s, n) => s + n, 0) / v.length : 0; return a >= 80 ? 1 : a >= 50 ? 0.5 : 0; }],
  ['c3', 0, 'Material topics from a double materiality assessment', 'explains how material topics were chosen, with impact and financial materiality, and lists them', (x) => { const m = Object.values(x.e.mat || {}).filter((t) => t && (t.imp || t.fin)); return lvl(m.length, 5, 1); }],
  ['c4', 0, 'Boundary and period stated', 'states the reporting period and the boundary (which entities, consolidation approach)', (x) => lvl(cnt(x.e.org, ['boundary', 'from', 'to']), 3, 1)],
  ['c5', 0, 'Scope 3 screened, exclusions explained', 'reports Scope 3 by category and explains any category left out', (x) => lvl((x.calc.em.s3t ? 1 : 0) + (has((x.e.scope3 || {}).excluded) ? 1 : 0), 2, 1)],
  ['q1', 1, 'Claims backed by figures', 'most statements of performance carry a number with its unit and year rather than a general claim', (x) => { const S = text(x.doc).split(/(?<=[.!?])\s+/).filter((t) => t.length > 30); if (!S.length) return 0; const r = S.filter((t) => /\d/.test(t)).length / S.length; return r >= 0.35 ? 1 : r >= 0.2 ? 0.5 : 0; }, true],
  ['q2', 1, 'Scope 1, 2 (both methods) and 3 reported', 'reports Scope 1, Scope 2 location- and market-based, and Scope 3 emissions in tCO2e', (x) => { const m = x.calc.em; return lvl((m.s1t != null ? 1 : 0) + (m.s2loc != null ? 1 : 0) + (m.s2mkt != null ? 1 : 0) + (m.s3t ? 1 : 0), 4, 2); }],
  ['q3', 1, 'Intensity measures', 'reports emissions intensity (per revenue, unit of output or employee)', (x) => (x.calc.em.intensity != null || x.calc.em.perFte != null ? 1 : 0)],
  ['q4', 1, 'Energy, water and waste quantified', 'gives energy use, water withdrawal and waste quantities', (x) => lvl(cnt(x.e.resources, ['energyMWh', 'waterWd', 'wasteT']), 3, 1)],
  ['q5', 1, 'Safety and people figures', 'gives safety rates (e.g. LTIFR), workforce diversity and training figures', (x) => lvl(cnt(x.e.workforce, ['ltifr', 'women', 'trainHrs', 'womenMgmt']), 3, 1)],
  ['t1', 2, 'Quantified emissions target with a base year', 'sets an emissions reduction target with a percentage, target year and base year (ideally science-based)', (x) => lvl(cnt(x.e.climate, ['tgtPct', 'tgtYear']) + (has((x.e.carbon || {}).baseYear) ? 1 : 0), 3, 1)],
  ['t2', 2, 'Net-zero pathway with interim milestones', 'states a net-zero or long-term goal and the interim milestones on the way', (x) => lvl(cnt(x.e.climate, ['netZero', 'tgtYear', 'tgtS3Pct']), 2, 1)],
  ['t3', 2, 'Progress against last year', 'shows this year against previous years for its key measures', (x) => (x.prog && x.prog.prev && (x.prog.items || []).filter((i) => i.prev != null).length >= 3 ? 1 : x.prog && x.prog.prev ? 0.5 : 0)],
  ['t4', 2, 'Says plainly where it is off track', 'names measures that worsened or targets that are behind, and why', (x) => { const worse = x.prog ? x.prog.worse || 0 : 0; if (!worse) return 1; return /(increase[ds]?|rose|worse|behind|did not|missed|off track|fell short|higher than)/i.test(text(x.doc)) ? 1 : 0; }, true],
  ['t5', 2, 'A transition plan', 'describes a climate transition plan: the actions, investment and timeline to meet its targets', (x) => (has((x.e.climate || {}).transition) ? 1 : 0)],
  ['m1', 3, 'Base year and recalculation policy', 'states the base year, the base-year emissions and when it recalculates them', (x) => lvl(cnt(x.e.carbon, ['baseYear', 'baseT', 'baseBasis']), 3, 1)],
  ['m2', 3, 'Methods and emission factors named', 'explains the calculation methods and names the emission factor sources', (x) => (Object.keys(x.e.efsrc || {}).length >= 2 ? 1 : has((x.e.carbon || {}).fset) ? 0.5 : 0)],
  ['m3', 3, 'Prior-year comparatives in the data tables', 'its data tables show at least two years side by side', (x) => (x.prog && (x.prog.items || []).filter((i) => i.prev != null).length >= 5 ? 1 : x.prog && x.prog.prev ? 0.5 : 0)],
  ['m4', 3, 'Estimates and data limitations disclosed', 'says which figures are estimated and the limits of its data', (x) => (/(estimat|limitation|data gap|assum)/i.test(text(x.doc)) ? 1 : 0), true],
  ['b1', 4, 'Assurance level and scope stated', 'states whether the figures are externally assured, by whom, at what level and over what scope', (x) => lvl(cnt(x.e.org, ['assurance', 'assureStatus', 'assurer']), 2, 1)],
  ['b2', 4, 'Negative events disclosed', 'discloses fines, incidents, breaches, corruption cases or fatalities, even when the count is zero', (x) => lvl(cnt(x.e.ethics, ['corruptCases', 'breaches']) + cnt(x.e.resources, ['envFines']) + cnt(x.e.workforce, ['incidents', 'deaths']), 3, 1)],
  ['b3', 4, 'No unsupported claims', 'makes no performance claim without evidence nearby (no vague "leading", "world-class" without data)', (x) => { const n = ((x.doc || {}).checks || []).length; return !x.doc ? 0 : n === 0 ? 1 : n <= 5 ? 0.5 : 0; }, true],
  ['b4', 4, 'Nothing left unconfirmed', 'a finished document: no placeholders or missing figures', (x) => { const n = (x.doc || {}).toConfirm; return !x.doc ? 0 : n === 0 ? 1 : n <= 5 ? 0.5 : 0; }],
  ['b5', 4, 'Climate risks and opportunities with financial effects', 'describes climate risks and opportunities and their (expected) financial effects', (x) => lvl(cnt(x.e.climate, ['risks', 'opps', 'finEffects']), 3, 1)],
  ['b6', 4, 'Climate scenario analysis', 'reports climate scenario analysis (e.g. 1.5°C and a higher-warming scenario) and its results', (x) => (has((x.e.climate || {}).scenario) ? 1 : 0)],
  ['g1', 5, 'Board oversight of sustainability', 'names the board or committee that oversees sustainability and climate, and how often it meets on it', (x) => lvl(cnt(x.e.board, ['susCommittee']) + cnt(x.e.climate, ['boardClimate']), 2, 1)],
  ['g2', 5, 'Pay linked to sustainability targets', 'links executive pay to sustainability or climate targets and says how', (x) => lvl(cnt(x.e.climate, ['climatePay']) + cnt(x.e.board, ['execEsg']), 1, 1)],
  ['g3', 5, 'Board composition disclosed', 'gives board size, independence and gender diversity', (x) => lvl(cnt(x.e.board, ['boardSize', 'indepPct', 'boardWomen']), 3, 1)],
  ['g4', 5, 'Governance code applied, with explanations', 'reports how it applies its national corporate governance code, with explanations for any departure', (x) => { const r = Object.values(x.e.govreg || {}).filter((t) => t && t.st && (t.how || t.st === 'Not applicable')).length; return r >= 10 ? 1 : r >= 4 ? 0.5 : 0; }],
  ['g5', 5, 'Ethics: code, anti-corruption, whistleblowing', 'has a code of conduct, an anti-corruption policy and a whistleblowing channel, and reports on them', (x) => lvl(cnt(x.e.ethics, ['code', 'antiCorrupt', 'gWhistle']), 3, 1)]
];
export const WRITING = new Set(CRIT.filter((c) => c[5]).map((c) => c[0]));
const total = (s) => Math.round((100 * CRIT.reduce((a, c) => a + (Number((s || {})[c[0]]) || 0), 0)) / CRIT.length);

// 🏅 Champ's own report on the scorecard (no AI): x = { e, calc, cover, doc, prog }
export function scoreOwn(x) { const s = {}; CRIT.forEach((c) => { let v = 0; try { v = c[4](x); } catch { v = 0; } s[c[0]] = v; }); return { scores: s, total: total(s) }; }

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
  const r = await ask({ system: 'You assess a published ESG or sustainability report against a scorecard of 30 reporting practices, as evidence for benchmarking. For each practice decide: 1 (clearly shown), 0.5 (partly) or 0 (not found in the text given). ' +
      'Judge only from the text given. The note says, in your own words, what was found and where (a section or page), under 140 characters; never copy sentences from the report. Return JSON only.',
    user: { task: 'Return {"company":"","title":"","year":"the reporting year, e.g. 2025 or FY2025","sector":"","country":"the main country","scores":[{"id":"","v":1,"note":""}]} for every practice id.', practices: CRIT.map((c) => ({ id: c[0], practice: c[2], what_to_look_for: c[3] })), file: clip(file, 160), report_text: t.slice(0, 110000) } });
  if (!r || r.error) return { error: (r && r.error) || 'The AI could not read the report.' };
  const s = {}, notes = {}; (Array.isArray(r.scores) ? r.scores : []).forEach((x) => { if (!x || !CRIT.some((c) => c[0] === x.id)) return; const v = Number(x.v); s[x.id] = v >= 1 ? 1 : v >= 0.5 ? 0.5 : 0; notes[x.id] = clip(x.note, 160); });
  if (Object.keys(s).length < 20) return { error: 'The AI scored too few practices. Try again.' };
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
export async function compare(own, sector, country) {
  const P = peersOf(await library(), sector, country), T = P.list.map((b) => b.total);
  const prevalence = Object.fromEntries(CRIT.map((c) => [c[0], P.list.length ? P.list.filter((b) => (b.scores || {})[c[0]] === 1).length / P.list.length : null]));
  const gaps = CRIT.filter((c) => (own.scores[c[0]] || 0) < 1).map((c) => ({ id: c[0], area: AREAS[c[1]], practice: c[2], ours: own.scores[c[0]] || 0, leaders: prevalence[c[0]] == null ? null : Math.round(100 * prevalence[c[0]]), writing: !!c[5] }))
    .sort((a, b) => ((b.leaders == null ? 50 : b.leaders) - (a.leaders == null ? 50 : a.leaders)) || (a.ours - b.ours));
  return { score: own.total, scores: own.scores, peers: P.list.length, group: P.group, median: pct(T, 0.5), top: pct(T, 0.75), gaps };
}
export async function summary() {
  const L = await library(), S = L.filter((b) => b.status === 'scored'), T = S.map((b) => b.total);
  return { list: L, scored: S.length, median: pct(T, 0.5), top: pct(T, 0.75), crit: CRIT.map((c) => ({ id: c[0], area: AREAS[c[1]], practice: c[2], leaders: S.length ? Math.round((100 * S.filter((b) => (b.scores || {})[c[0]] === 1).length) / S.length) : null })), areas: AREAS };
}
