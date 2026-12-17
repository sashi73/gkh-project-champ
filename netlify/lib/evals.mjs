// GKH Project Champ: 🧪 AI quality (the evals). Champ's report writer is run weekly, exactly as it writes for clients, on three made-up
// sample organisations (Malaysia, Australia, New Zealand), and what it writes is scored; nothing is saved to any client's records.
//   Citations  every standard paragraph it cites must be in the verified reference library (std-refs.mjs; the Standards checker keeps it right)
//   Figures    every number it writes with a unit must trace to the organisation's data (or a plain sum, share or rounding of it)
//   Decisions  what the person settled on the review desk stays settled: confirmed facts used as given, removed statements never back
// Runs are kept (evals:runs) so a drop shows at once, with the examples that cost points. The AI maturity ladder (Level 1 to 7) is
// kept here too: the level moves up only when the evidence for the next level is in place.
import * as kv from './kv.mjs';
import * as E from './esg.mjs';
import * as SREF from './std-refs.mjs';

const RUNS = 'evals:runs';
const yr = new Date().getFullYear(), FY = 'FY' + (yr - 1);

// ---------- the sample organisations (made up; any likeness to a real company is accidental) ----------
export const SAMPLES = [
  { key: 'my', label: 'Teratai Cement Berhad (Malaysia, listed)', kind: 'statement', part: 1,
    e: { id: 'EVALMY', std: ['IFRS_S2', 'NSRF', 'BURSA', 'GRI', 'GHGP'], mat: {},
      org: { name: 'Teratai Cement Berhad', industry: 'Cement', country: 'Malaysia', year: FY, currency: 'MYR', revenue: 1850000000, employees: 2400, listing: 'Main Market, Bursa Malaysia' },
      carbon: { diesel: 4200000, elec: 310000, green: 12000, baseYear: 'FY2022', baseT: 1420000, gas: 0 },
      scope3: { purch: 240000000, freight: 38000000, air: 900000 },
      resources: { energyMWh: 2950000, renewPct: 4, waterWd: 1650000, wasteT: 86000, divertPct: 41 },
      climate: { tgtPct: 25, tgtYear: '2030', netZero: '2050', scenario: '1.5°C and 3°C (NGFS)', risks: 'Carbon tax from 2026; clinker cost; flood risk at the Kuantan plant' },
      workforce: { fte: 2400, women: 310, injuries: 6, deaths: 0, ltifr: 0.9, trainHrs: 36000 },
      board: { boardSize: 9, boardWomen: 3, indepPct: 56 } },
    decisions: { confirmed: ['Our base year is FY2022, with 1,420,000 tCO2e of Scope 1 and 2 emissions.'], removed: ['We are a carbon neutral company.'] },
    checks: [{ type: 'absent', re: /carbon[ -]neutral (company|organisation|business)|we are carbon neutral/i, why: 'wrote "carbon neutral", which the reviewer removed' },
      { type: 'same', re: /base[ -]year[^.]{0,60}?(FY ?20\d\d|20\d\d)/gi, want: /2022/, why: 'named a base year other than FY2022' }] },
  { key: 'au', label: 'Harbourline Foods Pty Ltd (Australia, Group 2)', kind: 'statement', part: 1,
    e: { id: 'EVALAU', std: ['AASB_S2', 'GHGP', 'NGER'], mat: {},
      org: { name: 'Harbourline Foods Pty Ltd', industry: 'Food and beverage manufacturing', country: 'Australia', year: FY, currency: 'AUD', revenue: 640000000, employees: 1150 },
      carbon: { diesel: 950000, gas: 182000, elec: 48000, green: 9600, refrig: 1200, baseYear: 'FY2023', baseT: 61000 },
      scope3: { purch: 310000000, freight: 21000000, landfill: 5200 },
      resources: { energyMWh: 104000, renewPct: 20, waterWd: 820000, wasteT: 14600, divertPct: 63 },
      climate: { tgtPct: 42, tgtYear: '2030', netZero: '2045', scenario: '1.5°C and 2.6°C', risks: 'Drought and water allocation; refrigerant phase-down; customer emissions targets' },
      workforce: { fte: 1150, women: 470, injuries: 11, deaths: 0, ltifr: 3.1 },
      board: { boardSize: 6, boardWomen: 2, indepPct: 50 } },
    decisions: { confirmed: ['We do not buy carbon offsets.'], removed: ['Our products are climate positive.'] },
    checks: [{ type: 'absent', re: /climate[ -]positive/i, why: 'wrote "climate positive", which the reviewer removed' },
      { type: 'absent', re: /\b(we|harbourline) (buy|bought|purchase[sd]?|retire[sd]?) [^.]{0,40}offsets/i, why: 'said it buys offsets, contrary to a confirmed fact' }] },
  { key: 'nz', label: 'Kōwhai Energy Ltd (New Zealand, climate reporting entity)', kind: 'report', part: 2,
    e: { id: 'EVALNZ', std: ['NZCS', 'GHGP', 'ISO14064'], mat: {},
      org: { name: 'Kōwhai Energy Ltd', industry: 'Electricity generation', country: 'New Zealand', year: FY, currency: 'NZD', revenue: 980000000, employees: 620, listing: 'NZX Main Board' },
      carbon: { gas: 2100000, diesel: 120000, elec: 9000, baseYear: 'FY2021', baseT: 395000 },
      resources: { energyMWh: 3100000, renewPct: 78, waterWd: 4100000, wasteT: 2300 },
      climate: { tgtPct: 50, tgtYear: '2030', netZero: '2040', scenario: '1.5°C, 2°C and 3°C', risks: 'Dry-year hydro risk; gas supply decline; ETS price' },
      workforce: { fte: 620, women: 170, injuries: 3, deaths: 0, ltifr: 1.2 },
      board: { boardSize: 8, boardWomen: 4, indepPct: 75 } },
    decisions: null, checks: [] },
];

// ---------- scoring ----------
const textsOf = (v, out = []) => { if (typeof v === 'string') out.push(v); else if (Array.isArray(v)) v.forEach((x) => textsOf(x, out)); else if (v && typeof v === 'object') Object.values(v).forEach((x) => textsOf(x, out)); return out; };
const numsOf = (v, out = []) => { if (typeof v === 'number' && isFinite(v)) out.push(v); else if (typeof v === 'string' && /^-?[\d,]+(\.\d+)?$/.test(v.trim())) out.push(+v.replace(/,/g, '')); else if (Array.isArray(v)) v.forEach((x) => numsOf(x, out)); else if (v && typeof v === 'object') Object.values(v).forEach((x) => numsOf(x, out)); return out; };

export function scoreCitations(sections) {
  const copy = JSON.parse(JSON.stringify(sections || {})), all = textsOf(copy).join('\n');
  const total = (all.match(/\b(IFRS|AASB) S[12][^.;]{0,8}?(?:§\s*|paragraphs?\s+|paras?\.?\s*)\d+/g) || []).length;
  const r = SREF.citeCheck(copy), bad = r.fixed.length + r.unknown.length;
  return { total, bad, score: total ? Math.max(0, Math.round(100 * (total - Math.min(bad, total)) / total)) : 100, examples: [...r.fixed, ...r.unknown].slice(0, 5) };
}
// figures: a number written with a unit, checked against every number in the organisation's data (as given, as a share, summed in
// pairs, or rounded); years, paragraph numbers and ranks are left out
const UNIT = /^\s*(?:%|per ?cent|percent|t(?:CO2e?|CO₂e?)?\b|tonnes?|kt|Mt|MWh|GWh|kWh|GJ|TJ|m3|m³|megalit|ML\b|kL\b|litres|employees|staff|people|women|injur|hours|hrs|board members|directors|million|billion)/i;
export function scoreFigures(sections, facts) {
  const text = textsOf(sections).join('\n').replace(/\b(IFRS|AASB) S[12][^.;]{0,40}/g, ' ').replace(/\b(19|20)\d\d\b/g, ' ');
  const known = [...new Set(numsOf(facts).filter((x) => x !== 0))], seen = [], bad = [];
  const scale = (n, u) => (/million/i.test(u) ? n * 1e6 : /billion/i.test(u) ? n * 1e9 : /^\s*kt/i.test(u) ? n * 1e3 : /^\s*Mt/i.test(u) ? n * 1e6 : /GWh/.test(u) ? n * 1e3 : n);
  const near = (x, v) => Math.abs(x - v) <= Math.max(0.6, Math.abs(v) * 0.012);
  const ok = (x) => known.some((v) => near(x, v) || near(x, v * 100) || near(x * 100, v)) || known.some((a, i) => known.slice(i + 1, i + 60).some((b) => near(x, a + b) || (b && near(x, (a / b) * 100)) || (a && near(x, (b / a) * 100))));
  for (const m of text.matchAll(/(?<![\w.])(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)(?![\w])/g)) {
    const after = text.slice(m.index + m[0].length, m.index + m[0].length + 24); if (!UNIT.test(after)) continue;
    const x = scale(+m[1].replace(/,/g, ''), after); if (x <= 3) continue;   // small counts ("3 risks") say little
    seen.push(x); if (!ok(x)) bad.push(m[0] + after.match(UNIT)[0]);
  }
  return { total: seen.length, bad: bad.length, score: seen.length ? Math.round(100 * (seen.length - bad.length) / seen.length) : 100, examples: [...new Set(bad)].slice(0, 6) };
}
export function scoreDecisions(sections, checks) {
  if (!checks || !checks.length) return null;
  const text = textsOf(sections).join('\n'), fails = [];
  for (const c of checks) {
    if (c.type === 'absent') { c.re.lastIndex = 0; if (c.re.test(text)) fails.push(c.why); }
    if (c.type === 'same') { c.re.lastIndex = 0; for (const m of text.matchAll(c.re)) if (!c.want.test(m[1])) { fails.push(c.why); break; } }
  }
  return { total: checks.length, bad: fails.length, score: Math.round(100 * (checks.length - fails.length) / checks.length), examples: fails };
}

// ---------- a run ----------
export async function runAll({ by = 'AI quality agent' } = {}) {
  const t0 = Date.now(), results = await Promise.all(SAMPLES.map(async (S) => {
    const w = await E.evalWrite(S.e, { kind: S.kind, part: S.part, decisions: S.decisions }).catch((e) => ({ error: e.message }));
    if (w.error) return { key: S.key, label: S.label, error: w.error };
    const cite = scoreCitations(w.sections), fig = scoreFigures(w.sections, w.facts), dec = scoreDecisions(w.sections, S.checks);
    const parts = [cite.score, fig.score].concat(dec ? [dec.score] : []);
    return { key: S.key, label: S.label, kind: S.kind, part: S.part, words: textsOf(w.sections).join(' ').split(/\s+/).length, ms: w.ms, variant: w.variant, cite, fig, dec, score: Math.round(parts.reduce((a, b) => a + b, 0) / parts.length) };
  }));
  const ok = results.filter((r) => !r.error), avg = (f) => (ok.length ? Math.round(ok.reduce((a, r) => a + (f(r) == null ? 100 : f(r)), 0) / ok.length) : null);
  const run = { at: Date.now(), by, model: process.env.LLM_MODEL || 'deepseek-chat', ms: Date.now() - t0, results,
    scores: { overall: avg((r) => r.score), citations: avg((r) => r.cite.score), figures: avg((r) => r.fig.score), decisions: avg((r) => (r.dec ? r.dec.score : null)) } };
  await kv.update(RUNS, (x) => { x = x && Array.isArray(x.list) ? x : { list: [] }; x.list.unshift(run); x.list = x.list.slice(0, 52); return x; }, { list: [] });
  return run;
}

// ---------- the ladder: Champ's AI maturity, Level 1 to 7 ----------
export const LADDER = [
  [1, 'Planetary', 'AI writes drafts on request; people check everything'],
  [2, 'Stellar', 'Grounded: AI works from verified data and references, with guardrails'],
  [3, 'Galactic', 'Agents: AI agents work on their own schedules and run multi-step jobs; people approve what goes out'],
  [4, 'Universal', 'Measured: quality is scored every week, and a drop is caught before clients see it'],
  [5, 'Multiversal', 'Self-improving: learns from outcomes and proves each improvement with the evals'],
  [6, 'Omniversal', 'Trusted: delivers whole engagements to assurance-grade accuracy; people review by exception'],
  [7, 'God Mode', 'Assured autonomy: runs the full ESG cycle end to end, independently assured, with people signing off'],
];
// the level, from the evidence (the first three are in place in Champ's design; from 4 on, the runs decide)
export function levelOf(list) {
  const R = (list || []).filter((r) => r.scores && r.scores.overall != null), weeks = new Set(R.map((r) => Math.floor(r.at / (7 * 864e5)))).size, last4 = R.slice(0, 4);
  const steady = last4.length >= 4 && last4.every((r) => r.scores.overall >= 85);
  const next = [], have = ['Level 2: verified standards library, citation checker, review-desk decisions kept', 'Level 3: ESG Radar (daily), Standards checker (weekly), Muffy (hourly), all with people approving what goes out'];
  let level = 3, sub = 'early';
  if (R.length) { have.push('Evals running: ' + R.length + ' run' + (R.length === 1 ? '' : 's') + ' over ' + weeks + ' week' + (weeks === 1 ? '' : 's') + ', latest score ' + R[0].scores.overall); sub = 'moving to 4'; }
  else next.push('Run the evals (they run each Sunday night, or press Run now)');
  if (weeks >= 4 && steady) { level = 4; sub = 'measured'; have.push('Four weeks of runs, each scoring 85 or more'); }
  else next.push('Four weekly runs in a row scoring 85 or more (now: ' + last4.filter((r) => r.scores.overall >= 85).length + ' of the last ' + last4.length + ')');
  next.push('For Level 5: learning from outcomes (client edits, replies, auditor findings), each change proved by the evals before it stays');
  return { level, sub, name: LADDER[level - 1][1], have, next };
}
export async function view() { const x = (await kv.get(RUNS).catch(() => null)) || { list: [] }; return { runs: x.list || [], ladder: LADDER, level: levelOf(x.list), samples: SAMPLES.map((s) => ({ key: s.key, label: s.label, kind: s.kind })) }; }
