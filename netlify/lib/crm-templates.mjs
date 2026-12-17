// GKH Project Champ: 📚 Muffy's template library (Admin › CRM › ⚙ Settings › Template library, the owner only).
// A series of outreach emails kept as files in Cloudflare R2 (crm/templates/<id>.json, each environment in its own folder),
// with a copy in Netlify Blobs so the CRM never waits on R2 (the same split as the Knowledge base: R2 keeps the files).
// Without R2 set up, the library still works from Blobs alone. Each template has a series and a step (1 = the first email,
// then the follow-ups with the days to wait). A step-1 template marked "auto" is Muffy's base for everyone in its countries
// who has no template of their own and when Settings has no default: Muffy follows it and personalises the gaps.
// The starter series (AASB S2 for Australian mid-market companies) is added once; it can then be edited or deleted like any other.
import * as kv from './kv.mjs';
import * as R2 from './r2.mjs';

const IDX = 'crm:tpllib', MAX = 60, DIR = 'crm/templates/';
const str = (v, n = 300) => String(v == null ? '' : v).replace(/[\u0000-\u001f]+/g, ' ').trim().slice(0, n);
const nodash = (t) => String(t || '').replace(/[ \t]*[—–][ \t]*/g, ', ');
const idOf = (v) => str(v, 24).replace(/[^A-Za-z0-9_-]/g, '');
export const COUNTRIES = ['Australia', 'Malaysia', 'Singapore', 'United Arab Emirates', 'New Zealand'];

const AU = 'AASB S2 mid-market (Australia)';
export const SEED = [
  { id: 'L-AUS2-1', series: AU, step: 1, wait: 0, countries: ['Australia'], auto: true, name: 'AASB S2 1: audit trail and Basis of Preparation',
    subject: 'AASB S2 audit trail and Basis of Preparation for {company}',
    body: 'Dear {first_name},\n\nWith Group 2 climate reporting now under way for financial years starting 1 July 2026, many mid-market finance and risk teams are meeting the same bottleneck: building an auditor-ready Basis of Preparation and control framework without a large Big 4 engagement.\n\n' +
      'In the first year, the auditor\'s review covers governance, climate-related risks and opportunities, and Scope 1 and 2 emissions. Each needs a documented process and traceable evidence, not just narrative text.\n\n' +
      'At Global Knowledge House we help Australian mid-market teams put their AASB S2 controls in place in a fixed-scope sprint of 8 to 10 weeks:\n\n' +
      '- Governance and risk: climate risk built into your risk framework and your Audit and Risk Committee charter, in line with ASIC RG 280.\n' +
      '- Climate risks and scenarios: workshops that document your physical and transition risks and the assumptions behind them.\n' +
      '- Scope 1 and 2 and the Basis of Preparation: the calculations, methodology and an evidence trail your auditor can follow, kept in our own platform, GKH Project Champ.\n\n' +
      'Would you be open to a 15-minute call next week to compare notes on where {company} sits with its first AASB S2 report?' },
  { id: 'L-AUS2-2', series: AU, step: 2, wait: 5, countries: ['Australia'], name: 'AASB S2 2: what the auditor checks first',
    subject: 'Re: AASB S2 audit trail and Basis of Preparation for {company}',
    body: 'Dear {first_name},\n\nA short follow-up on my note about AASB S2. One point that surprises many teams: under ASSA 5010, the first-year review covers only three areas: governance, climate-related risks and opportunities, and Scope 1 and 2 emissions.\n\n' +
      'Getting those three right first is the quickest path to a clean review, and it leaves scenario analysis and Scope 3 for the years when they come into assurance.\n\n' +
      'I can share a one-page checklist of the evidence those three areas call for. Would that be useful for {company}?' },
  { id: 'L-AUS2-3', series: AU, step: 3, wait: 12, countries: ['Australia'], name: 'AASB S2 3: Group 2 or Group 3?',
    subject: 'Is {company} Group 2 or Group 3 under AASB S2?',
    body: 'Dear {first_name},\n\nOne more thought on climate reporting. A company that meets two of three tests (revenue of $50 million, assets of $25 million, 100 employees) is in Group 3, with its first year starting 1 July 2027.\n\n' +
      'A Group 3 entity reports in full only if it has material climate-related risks or opportunities. If it has none, it must say so and explain how it reached that view.\n\n' +
      'We run a short assessment that answers the question with the documented reasoning the law asks for. Happy to walk you through it in 15 minutes.' },
  { id: 'L-AUS2-4', series: AU, step: 4, wait: 21, countries: ['Australia'], name: 'AASB S2 4: closing the loop',
    subject: 'Closing the loop on AASB S2',
    body: 'Dear {first_name},\n\nI have not heard back, so I will assume the timing is not right and leave it here for now.\n\n' +
      'If AASB S2 readiness comes up for {company} later on, I would be glad to help, and my door stays open.' },
];

const key = (id) => DIR + id + '.json';
// one template, cleaned: no long dashes, plain text, known countries only
export function clean(t, i = 0) {
  const id = idOf(t.id) || 'L' + Date.now().toString(36) + i;
  return { id, name: str(t.name, 80) || 'Template ' + (i + 1), series: str(t.series, 80) || 'My series', step: Math.max(1, Math.min(9, Math.round(+t.step) || 1)),
    wait: Math.max(0, Math.min(90, Math.round(+t.wait) || 0)), countries: (Array.isArray(t.countries) ? t.countries : []).filter((c) => COUNTRIES.includes(c)),
    auto: !!t.auto, mode: t.mode === 'exact' ? 'exact' : 'guide', subject: nodash(str(t.subject, 200)), body: nodash(String(t.body || '').replace(/\r\n/g, '\n').slice(0, 6000)) };
}
// the file in R2 (best effort: the Blobs copy is what the CRM reads)
async function toR2(t) {
  if (!R2.ready()) return '';
  try { await R2.put(key(t.id), Buffer.from(JSON.stringify(t, null, 2)), 'application/json'); return key(t.id); } catch { return ''; }
}

export async function list() {
  let x = await kv.get(IDX).catch(() => null);
  if (!x || !x.seeded) {   // the starter series, once
    const have = new Set(((x && x.list) || []).map((t) => t.id)), add = [];
    for (const s of SEED) if (!have.has(s.id)) { const t = { ...clean(s), builtIn: true, at: Date.now() }; t.r2 = await toR2(t); add.push(t); }
    x = await kv.update(IDX, (v) => { v = v && Array.isArray(v.list) ? v : { list: [] }; const ids = new Set(v.list.map((t) => t.id)); v.list.push(...add.filter((t) => !ids.has(t.id))); v.seeded = true; return v; }, { list: [] });
  }
  return x.list.slice().sort((a, b) => a.series.localeCompare(b.series) || a.step - b.step);
}
export async function save(f) {
  const t = clean(f || {}); if (!t.body.trim()) return { error: 'A template needs a message', code: 400 };
  t.at = Date.now(); t.r2 = await toR2(t);
  const x = await kv.update(IDX, (v) => { v = v && Array.isArray(v.list) ? v : { list: [], seeded: false }; const i = v.list.findIndex((y) => y.id === t.id);
    if (i >= 0) v.list[i] = { ...v.list[i], ...t }; else if (v.list.length < MAX) v.list.push(t); return v; }, { list: [] });
  const saved = x.list.find((y) => y.id === t.id); if (!saved) return { error: 'The library is full (' + MAX + ' templates)', code: 400 };
  return { template: saved, r2: !!t.r2 };
}
export async function remove(id) {
  id = idOf(id); if (!id) return false;
  await kv.update(IDX, (v) => { v = v && Array.isArray(v.list) ? v : { list: [] }; v.list = v.list.filter((t) => t.id !== id); v.seeded = true; return v; }, { list: [] });
  await R2.del(key(id)).catch(() => false); return true;
}
export const r2Ready = () => R2.ready();
// a short-lived link to the file in R2
export function link(id) { id = idOf(id); return id && R2.ready() ? R2.presign('GET', key(id), { expires: 600, download: id + '.json' }) : null; }
// Muffy's automatic pick: the first step of an "auto" series for the person's country
export function autoFor(c, lib) { return (lib || []).find((t) => t.auto && t.step === 1 && t.countries.includes(c.country)) || null; }
