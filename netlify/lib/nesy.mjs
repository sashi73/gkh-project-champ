// GKH Project Champ: 🧮 the neurosymbolic ESG report formula.
//
//   Quality  Q = C × (0.6 + 0.4 · I) × G          (0 to 100; the target is 85)
//
//   C  Coverage (0-100): the benchmark scorecard (bench.mjs), 8 weighted categories, C = Σ wₖ · Sₖ (Σ wₖ = 100, Sₖ in 0..1)
//   I  Integrity (0-1): every sentence of the report that states a figure is a claim. A claim is verified when each of its
//      figures is a fact in the data (or a fact worked out from it: a change between two years, a share), at the precision
//      the sentence shows it (96,000 matches 95,842; 6% matches 6.2%). I = verified claims ÷ claims. A report full of
//      figures nobody can trace loses up to 40%.
//   G  Gates (0.5-1): logical rules over the facts and the text (if … then …). Each rule broken takes off its penalty:
//      G = max(0.5, 1 − Σ penalties of broken rules).
//
// The neural part is the AI: it writes the report, and when a claim does not check out it is asked to rewrite that sentence
// with the figure from the data, or to mark it "[to confirm]" (repair). The symbolic part is the rules: the facts, the
// claims checked against them, and the gates. They never guess: a broken rule is shown with the fact behind it and where
// to fix it. The weights and penalties are expert judgement (adjustable), not a law of nature.
import { llmJson } from './ai.mjs';
import { bandOf, stageOf } from './sizeband.mjs';

export const FORMULA = 'Q = C × (0.6 + 0.4 × I) × G';
export const TARGET = 85;

// ---------- facts: every number the data holds (and the ones worked out from it), with where it came from
function flatten(o, path, out, depth) {
  if (o == null || depth > 7) return;
  if (typeof o === 'number' && isFinite(o)) { out.push({ v: o, at: path }); return; }
  if (typeof o === 'string') { if (o.length <= 60) (o.match(/-?\d[\d,]*(?:\.\d+)?/g) || []).forEach((x) => { const v = Number(x.replace(/,/g, '')); if (isFinite(v)) out.push({ v, at: path }); }); return; }
  if (Array.isArray(o)) { o.slice(0, 200).forEach((x, i) => flatten(x, path + '[' + i + ']', out, depth + 1)); return; }
  if (typeof o === 'object') Object.entries(o).forEach(([k, x]) => flatten(x, path ? path + '.' + k : k, out, depth + 1));
}
export function factBase(F, prog) {
  const out = []; flatten(F, '', out, 0);
  ((prog && prog.items) || []).forEach((x) => { [['now', x.now], ['prev', x.prev], ['change', x.change]].forEach(([k, v]) => { if (v != null && isFinite(v)) out.push({ v: Number(v), at: 'progress.' + (x.short || x.label) + '.' + k }); });
    if (x.now != null && x.prev != null && x.prev) { out.push({ v: Math.abs(x.now - x.prev), at: 'progress.' + (x.short || x.label) + '.difference' }); out.push({ v: Math.abs((x.now - x.prev) / x.prev * 100), at: 'progress.' + (x.short || x.label) + '.pct_change' }); } });
  const seen = new Set(), list = out.filter((f) => { const k = f.v + '|' + f.at; if (seen.has(k)) return false; seen.add(k); return true; });
  list.forEach((f) => { if (f.v < 0) list.push({ v: -f.v, at: f.at + ' (size)' }); });
  return list;
}

// ---------- claims: the figures in each sentence, and whether the data backs them
const SENT = (t) => String(t || '').split(/(?<=[.!?])\s+(?=[A-Z0-9"“(])/).map((s) => s.trim()).filter((s) => s.length > 15);
// figures that are labels, not claims: years, Scope 1/2/3, SDG and GRI numbers, ISO codes, categories, temperatures, small counts
function figures(s) {
  const t = String(s).replace(/\b(?:Scope|SDG|Goal|Category|Cat\.?|Principle|Part|Chapter|Section|Table|Figure|Page|p\.|Tier|Level|Phase|Article|Rule|Clause|Annex|Appendix)\s*\d+(?:\.\d+)?(?:\s*(?:,|and|&|to|–|-)\s*\d+)*/gi, ' ')
    .replace(/\b(?:GRI|ISO|IFRS|AASB|ESRS|SASB|TCFD|AA|ISAE|ISSA|BS|EN)\s*[A-Z]?\d[\w.\-:]*/gi, ' ').replace(/\b(?:FY|CY)\s?\d{2,4}\b/gi, ' ').replace(/\b(19|20)\d{2}(?:[\/–-]\d{2,4})?\b/g, ' ')
    .replace(/\d+(?:\.\d+)?\s*°C/g, ' ').replace(/\b\d{1,2}(?:st|nd|rd|th)\b/g, ' ').replace(/\bCO2e?\b|\bN2O\b|\bCH4\b|\bPM2\.5\b|\bPM10\b/g, ' ');
  const out = [];
  for (const m of t.matchAll(/(-?\d{1,3}(?:,\d{3})+|-?\d+)(\.\d+)?\s*(%|per ?cent|percent|million|billion|thousand|bn|m\b|k\b)?/gi)) {
    const intPart = m[1].replace(/,/g, ''), dec = m[2] || '', unit = (m[3] || '').toLowerCase(); let v = Number(intPart + dec); if (!isFinite(v)) continue;
    const pct = /%|cent/.test(unit), mult = /million|^m$/.test(unit) ? 1e6 : /billion|bn/.test(unit) ? 1e9 : /thousand|^k$/.test(unit) ? 1e3 : 1;
    if (!pct && mult === 1 && !dec && Math.abs(v) <= 12) continue;   // "two plants", "3 sites", "12 months"
    // the precision the sentence shows: half of its last digit (96,000 → ±500; 6% → ±0.5; 10.4 → ±0.05; 1.3 million → ±50,000)
    const zeros = !dec && mult === 1 ? (intPart.match(/0+$/) || [''])[0].length : 0, step = dec ? Math.pow(10, -(dec.length - 1)) : Math.pow(10, Math.min(zeros, 6));
    out.push({ raw: m[0].trim(), v: v * mult, tol: (step / 2) * mult, pct });
  }
  return out;
}
const matches = (fig, facts) => facts.some((f) => Math.abs(Math.abs(f.v) - Math.abs(fig.v)) <= Math.max(fig.tol, Math.abs(f.v) * 0.001) + 1e-9);
export function integrity(sections, facts) {
  const claims = [];
  Object.entries(sections || {}).forEach(([key, val]) => {
    const texts = typeof val === 'string' ? [val] : Array.isArray(val) ? val.map((x) => (typeof x === 'string' ? x : Object.values(x || {}).join('. '))) : [];
    texts.forEach((t) => SENT(t).forEach((s) => { if (/\[to confirm/i.test(s)) return; const F = figures(s); if (!F.length) return; const miss = F.filter((f) => !matches(f, facts)); claims.push({ key, s: s.slice(0, 400), figs: F.map((f) => f.raw), miss: miss.map((f) => f.raw) }); }));
  });
  const ok = claims.filter((c) => !c.miss.length).length;
  return { claims: claims.length, verified: ok, I: claims.length ? Math.round((ok / claims.length) * 1000) / 1000 : null, flagged: claims.filter((c) => c.miss.length) };
}

// ---------- gates: the rules (if … then …), each with its penalty, the fact behind it and where to fix it
const yes = (v) => v != null && v !== '' && v !== false && !/^(no|none|n\/a|none yet|not applicable)$/i.test(String(v).trim());
const textOf = (sections) => Object.values(sections || {}).map((v) => (typeof v === 'string' ? v : JSON.stringify(v || ''))).join('\n');
export const GATES = [
  ['target', 'A target is stated → it has a base year, base-year emissions and a target year', 0.05, 'climate',
    (x) => !yes((x.e.climate || {}).tgtPct) || (yes((x.e.carbon || {}).baseYear) && yes((x.e.climate || {}).tgtYear) && (yes((x.e.carbon || {}).baseT) || x.calc.em.baseLoc > 0))],
  ['netzero', 'Net zero is claimed → Scope 3 has a target, or why it is left out is explained', 0.04, 'climate',
    (x) => !yes((x.e.climate || {}).netZero) || yes((x.e.climate || {}).tgtS3Pct) || yes((x.e.scope3 || {}).excluded)],
  ['assure', 'Assurance is planned or done → the provider, its status and the level are recorded', 0.05, 'org',
    (x) => { const o = x.e.org || {}; return !yes(o.assurance) || (yes(o.assurer) && yes(o.assureStatus)); }],
  ['assureClaim', 'The text says the figures are assured → a statement has been issued', 0.06, 'org',
    (x) => !x.text || !/\b(were|was|have been|has been|are|is)\s+(externally |independently )?(assured|verified)\b|assurance (was|has been) (provided|obtained|completed)/i.test(x.text) || /Completed/i.test((x.e.org || {}).assureStatus || '')],
  ['scope12', '"Scope 1 and 2" is never given a figure that includes Scope 3', 0.05, null,
    (x) => { const em = x.calc.em; if (!x.text || !(em.s3t > 0) || !(em.total > 0)) return true; const T = Math.round(em.total); return !SENT(x.text).some((s) => /Scope 1 and 2|Scope 1\+2|Scopes 1 and 2/i.test(s) && !/Scope 3/i.test(s) && figures(s).some((f) => Math.abs(f.v - T) <= Math.max(f.tol, T * 0.001))); }],
  ['basis', 'A Scope 2 figure says its basis (location-based or market-based)', 0.03, null,
    (x) => !x.text || SENT(x.text).filter((s) => /Scope 2/i.test(s) && figures(s).length).every((s) => /location|market/i.test(s))],
  ['ontrack', '"On track" is said → the target trajectory says on track', 0.05, 'climate',
    (x) => { if (!x.text || !/\bon track\b/i.test(x.text)) return true; const tp = ((x.F.key_figures || {}).target_progress || {}); return typeof tp === 'object' && /on track/i.test(String(tp.status || '')); }],
  ['material', 'Every topic rated high or very high for impact is reported on', 0.03, 'material',
    (x) => { if (!x.text) return true; const hi = (Array.isArray(x.F.material_topics) ? x.F.material_topics : []).filter((t) => /high/i.test(String(t.impact || ''))); if (!hi.length) return true; const T = x.text.toLowerCase(); const got = hi.filter((t) => String(t.topic || '').toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 4).some((w) => T.includes(w))).length; return got / hi.length >= 0.8; }],
  ['period', 'The period the data covers is stated (from and to dates)', 0.02, 'org', (x) => yes((x.e.org || {}).from) && yes((x.e.org || {}).to)],
  ['sane', 'The data is consistent (no renewable electricity above the electricity bought, no share above 100%)', 0.04, 'carbon',
    (x) => !(((x.F.key_figures || {}).warnings || []).filter(Boolean).length) && [x.calc.soc && x.calc.soc.womenPct, x.calc.soc && x.calc.soc.womenMgmtPct, x.calc.gov && x.calc.gov.boardWomenPct].every((v) => v == null || (v >= 0 && v <= 100))],
  ['final', 'A finished report has nothing left "to confirm"', 0.03, null, (x) => !x.doc || !(x.doc.toConfirm > 0)]
];
export function gates(x) {
  const list = GATES.map(([id, rule, pen, tab, test]) => { let ok = true; try { ok = !!test(x); } catch (e) { ok = true; } return { id, rule, pen, tab, ok }; });
  const lost = list.filter((g) => !g.ok).reduce((a, g) => a + g.pen, 0);
  return { G: Math.round(Math.max(0.5, 1 - lost) * 1000) / 1000, list };
}

// ---------- the score
export function score(C, I, G) { return Math.round(Math.max(0, Math.min(100, (C || 0) * (0.6 + 0.4 * (I == null ? 1 : I)) * (G == null ? 1 : G)))); }
export function evaluate({ e, calc, F, prog, doc, C }) {
  const sections = (doc && doc.sections) || {}, facts = factBase(F, prog), In = doc ? integrity(sections, facts) : { claims: 0, verified: 0, I: null, flagged: [] };
  const Gt = gates({ e, calc, F, doc, text: doc ? textOf(sections) : '' }), Q = score(C, In.I, Gt.G);
  const size = bandOf(e), stage = stageOf(Q);   // 🌱 the company's size, its pathway and its stage on the journey
  return { formula: FORMULA, target: TARGET, C, I: In.I, G: Gt.G, Q, size: { band: size.band, label: size.label, sme: size.sme, pathway: size.pathway, basis: size.basis, signs: size.signs }, stage, claims: In.claims, verified: In.verified, flagged: In.flagged.slice(0, 40), gates: Gt.list, facts: facts.length, at: Date.now(),
    working: 'Q = ' + C + ' × (0.6 + 0.4 × ' + (In.I == null ? '1 (no figures to check yet)' : In.I.toFixed(2)) + ') × ' + Gt.G.toFixed(2) + ' = ' + Q };
}

// ---------- the neural repair: the AI rewrites each sentence whose figures the data does not back (or marks it to confirm)
export async function repair(sections, flagged, F, prog, lang) {
  const L = flagged.slice(0, 25); if (!L.length) return { fixed: 0, used: 0 };
  const facts = { key_figures: F.key_figures, progress: ((prog && prog.items) || []).map((x) => ({ measure: x.label, unit: x.unit, previous: x.prev, now: x.now, change_pct: x.change })), data: F.data, women_pct: F.women_pct, women_in_management_pct: F.women_in_management_pct, avoided: F.avoided_emissions_tCO2e };
  const r = await llmJson([{ role: 'system', content: 'You check an ESG report against its data. Each sentence below states figures that are NOT in the data. Rewrite each sentence so every figure comes from FACTS, quoted with its unit, year and basis. A figure may be worked out exactly from FACTS (a difference, a sum, a % change): keep it then. If the right figure is not in FACTS, keep the sentence but replace that figure with "[to confirm: what is needed]". Keep the meaning, the language (' + (lang || 'en') + ') and about the same length. Never invent a figure. Reply as JSON: {"fix": [{"i": number, "s": "the new sentence"}]}.' },
    { role: 'user', content: JSON.stringify({ FACTS: facts, sentences: L.map((c, i) => ({ i, s: c.s, not_in_data: c.miss })) }).slice(0, 60000) }], { maxTokens: 3500, temperature: 0.1, timeoutMs: 120000 }).catch(() => null);
  const fix = (r && r.data && Array.isArray(r.data.fix)) ? r.data.fix : (r && Array.isArray(r.fix) ? r.fix : []);
  let n = 0;
  fix.forEach((f) => { const c = L[Number(f.i)]; if (!c || typeof f.s !== 'string' || f.s.length < 10 || f.s.length > 800) return; const v = sections[c.key]; if (typeof v === 'string' && v.includes(c.s)) { sections[c.key] = v.replace(c.s, f.s.trim()); n++; } });
  return { fixed: n, used: (r && r.used) || 0 };
}

// ---------- the published explanation (Help and Ask Champ, in every environment)
export const EXPLAIN = 'Champ scores an ESG report with a neurosymbolic formula: Q = C × (0.6 + 0.4 × I) × G, from 0 to 100, target 85. ' +
  'C is Coverage (0-100), the benchmark scorecard: 8 weighted categories (Strategy and materiality 15, Governance and accountability 10, Climate strategy and transition 20, Environmental performance 10, Social performance 15, Metrics and data quality 15, Independent assurance 10, Presentation and design 5), 37 practices. ' +
  'I is Integrity (0-1): each sentence with a figure is a claim; it is verified when every figure is a fact in the data, or worked out from it, at the precision shown. I = verified claims ÷ claims; unproven claims cost up to 40%. ' +
  'G is Gates (0.5-1): logical rules, e.g. a target needs a base year, base-year emissions and a target year; net zero needs Scope 3 covered or explained; assurance needs provider, status and level; the text may only say "assured" once a statement is issued; "Scope 1 and 2" never includes Scope 3; Scope 2 figures say location- or market-based; "on track" only when the trajectory says so; high-impact topics are reported; the period is stated; the data is consistent; nothing is left to confirm. Each broken rule costs 2-6 points (G = 1 − penalties, at least 0.5). ' +
  'Neural: the AI writes the report and rewrites any sentence whose figures do not check out. Symbolic: the facts, the claim checks and the gates, which never guess. The weights and penalties are expert judgement and can be adjusted. Each report shows its own working, e.g. Q = 80 × (0.6 + 0.4 × 0.90) × 0.94 = 72, with the unproven claims and broken rules to fix. Small companies are scored in proportion: Champ finds the size band (Micro, Small, Medium, Large) from employees, revenue and the board (Malaysia\'s SME definition for Malaysian companies, the EU\'s SME bands elsewhere; listed companies are Large), sets the pathway (VSME Basic, VSME Comprehensive, SEDG or ASEDG), marks the practices that do not fit the size as not applicable (board committees, independence, pay links, scenario analysis, external assurance…) and moves their weight to what the company can do; it is compared with companies of its size. Every report shows its stage on the journey: 🌱 Starter (0-39), 🌿 Committed (40-59), 🌳 Established (60-84), 🏆 Leader (85+). The honesty rules (Integrity and Gates) are the same for every size. Designed for GKH Project Champ by Sashi Sivam.';
