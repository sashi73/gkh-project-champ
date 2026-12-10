// 🧠 Champ's learning: reinforcement learning around the model (the model's own weights cannot be trained through the API).
// Every piece of writing is an episode on a trajectory: Champ picks an instruction variant (a multi-armed bandit, Thompson sampling)
// and is shown the playbook of rules it has learned; the result earns a reward (the automatic checks, how much of a draft the person
// took, and their 👍 / 👎); rewards update which variant is picked and which rules stay on, and 👎 reasons and repeated check
// findings are distilled into new rules. Rejected and preferred texts are kept as pairs, ready for fine-tuning a model later.
// Each environment learns in its own store (envctx.mjs); GKH's rules and experience also inform the environments (one way only).
// Rules are style and method only: they never carry a client's figures or names.
import * as kv from './kv.mjs';
import { envNow, runIn } from './envctx.mjs';

// the instruction variants (arms) of each kind of writing; v0 is the baseline
export const ARMS = {
  report: [['v0', 'Baseline', ''],
    ['v1', 'Evidence first', 'Lead each section with the most decision-useful figure from the data, then explain what it means; give every figure its unit and year; one figure per claim at most.'],
    ['v2', 'Plain and precise', 'Prefer short sentences and plain words. Replace every generic claim with a specific fact from the data or a [to confirm: …] marker, and drop adjectives the data cannot support.']],
  statement: [['v0', 'Baseline', ''],
    ['v1', 'Evidence first', 'Lead each section with the most decision-useful figure from the data, then explain what it means; give every figure its unit and year.'],
    ['v2', 'Plain and precise', 'Prefer short sentences and plain words. Replace every generic claim with a specific fact from the data or a [to confirm: …] marker.']],
  govFill: [['v0', 'Baseline', ''],
    ['v1', 'Name the evidence', 'For each theme name the document, policy or field in the data that shows it; where none does, say exactly what is missing.'],
    ['v2', 'Short and firm', 'Keep each theme to 50-70 words: what we do, who does it, how often.']],
  matFill: [['v0', 'Baseline', ''],
    ['v1', 'Figures first', 'Use a figure from the data in every "why" where one exists.'],
    ['v2', 'Stakeholder lens', 'Name the stakeholder group and the concrete effect on them in every "why".']]
};
export const SLOT_NAMES = { report: 'ESG report', statement: 'Sustainability statement', govFill: 'Governance code register drafts', matFill: 'Material topic drafts' };
const EP_MAX = 600, RULE_MAX = 60, PAIR_MAX = 300;
const uid = () => 'L' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const clamp = (x) => Math.max(0, Math.min(1, Number(x) || 0));
const mean = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : null);

const eps = async () => ((await kv.get('learn:ep').catch(() => null)) || { list: [] }).list || [];
const rulesOf = async () => ((await kv.get('learn:rules').catch(() => null)) || { list: [] }).list || [];
const gkh = (fn) => (envNow() ? runIn('', fn) : null);   // GKH's own learning, read (never written) from an environment

// Thompson sampling on a Beta posterior: fractional rewards count as part successes; GKH's experience is a half-weight prior in an environment
function gamma(k) { if (k < 1) return gamma(k + 1) * Math.pow(Math.random(), 1 / k); const d = k - 1 / 3, c = 1 / Math.sqrt(9 * d);
  for (;;) { let z, v; do { z = gauss(); v = 1 + c * z; } while (v <= 0); v = v * v * v; const u = Math.random(); if (u < 1 - 0.0331 * z ** 4 || Math.log(u) < 0.5 * z * z + d * (1 - v + Math.log(v))) return d * v; } }
function beta(a, b) { const x = gamma(a), y = gamma(b); return x / (x + y); }
function gauss() { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
export function armStats(list, slot) {
  return (ARMS[slot] || []).map(([id, name]) => { const R = list.filter((e) => e.slot === slot && e.v === id && e.r != null).map((e) => e.r); return { id, name, n: R.length, mean: mean(R) }; });
}

// the policy for one piece of writing: the variant to use and the rules to follow (and the text that goes into the instructions)
export async function policy(slot) {
  const L = await eps(), prior = (await gkh(eps)) || [], A = ARMS[slot] || ARMS.report;
  let best = A[0], top = -1;
  A.forEach((arm) => { const mine = L.filter((e) => e.slot === slot && e.v === arm[0] && e.r != null), pr = prior.filter((e) => e.slot === slot && e.v === arm[0] && e.r != null);
    const s = mine.reduce((a, e) => a + e.r, 0) + 0.5 * pr.reduce((a, e) => a + e.r, 0), f = mine.reduce((a, e) => a + (1 - e.r), 0) + 0.5 * pr.reduce((a, e) => a + (1 - e.r), 0);
    const draw = beta(1 + s, 1 + f); if (draw > top) { top = draw; best = arm; } });
  const own = (await rulesOf()).filter((r) => r.on), shared = ((await gkh(rulesOf)) || []).filter((r) => r.on).map((r) => ({ ...r, shared: true }));
  const pick = own.concat(shared).filter((r) => !r.slot || r.slot === slot || (r.slot === 'docs' && (slot === 'report' || slot === 'statement')))
    .sort((a, b) => (score(b) - score(a))).slice(0, 12);
  const text = (best[2] ? ' Writing approach: ' + best[2] : '') + (pick.length ? ' Lessons learned from earlier reviews of this work (follow them; they never override the data or the accuracy rules): ' + pick.map((r, i) => (i + 1) + '. ' + r.rule).join(' ') : '');
  return { slot, v: best[0], vName: best[1], rules: pick.map((r) => r.id), text };
}
const score = (r) => (r.n ? r.sum / r.n : 0.6) + (r.by === 'person' || r.by === 'review' ? 0.05 : 0);

// the automatic reward of a document: fewer gaps, flags, rule fixes and missing parts earn more
export function docReward(rec) {
  const tc = Number(rec.toConfirm) || 0, ch = (rec.checks || []).length, fx = (rec.fixed || []).length, part = (rec.partial || []).length ? 1 : 0;
  return clamp(1 - Math.min(0.5, 0.02 * tc) - Math.min(0.4, 0.03 * ch) - 0.15 * part - Math.min(0.1, 0.01 * fx));
}
// one episode: written when the writing is done, with its automatic reward (a draft's is set when the person takes it)
export async function episode(p) {
  const ep = { id: uid(), at: Date.now(), slot: p.slot, v: p.v, rules: p.rules || [], esg: p.esg || '', kind: p.kind || '', ver: p.ver || 0, rev: p.rev || 0, auto: p.auto == null ? null : clamp(p.auto), human: null, r: p.auto == null ? null : clamp(p.auto), checks: p.checks || 0, toConfirm: p.toConfirm || 0, by: p.by || '' };
  // writing the same document again soon after, on the same data, says the last one was not good enough
  let redo = null;
  await kv.update('learn:ep', (x) => { x = x || { list: [] }; const L = x.list || [];
    const last = L.find((e) => e.esg && e.esg === ep.esg && e.kind === ep.kind && e.slot === ep.slot);
    if (last && !last.redo && last.rev === ep.rev && ep.at - last.at < 45 * 60000 && last.human == null && last.r != null) { redo = { rules: last.rules, old: last.r }; last.redo = 1; last.r = clamp(last.r * 0.6); redo.now = last.r; }
    L.unshift(ep); x.list = L.slice(0, EP_MAX); return x; }, () => ({ list: [] }));
  if (redo) await credit(redo.rules, redo.now, 0, redo.old);
  if (ep.r != null) await credit(ep.rules, ep.r, 1);
  return ep;
}
// the rules that were followed share the episode's reward: each keeps a running mean; a rule that keeps doing worse than the rest is switched off
async function credit(ids, r, nAdd, rOld) {
  if (!ids || !ids.length) return;
  const all = (await eps()).filter((e) => e.r != null), base = mean(all.map((e) => e.r)) || 0.6;
  await kv.update('learn:rules', (x) => { x = x || { list: [] }; (x.list || []).forEach((rule) => { if (!ids.includes(rule.id)) return;
    rule.n = (rule.n || 0) + nAdd; rule.sum = (rule.sum || 0) + r - (rOld || 0);
    if (rule.on && rule.by !== 'person' && rule.by !== 'review' && rule.n >= 6 && rule.sum / rule.n < base - 0.1) { rule.on = false; rule.offWhy = 'Switched off by Champ: episodes that followed it scored ' + Math.round(100 * rule.sum / rule.n) + ' against ' + Math.round(100 * base) + ' on average'; } }); return x; }, () => ({ list: [] }));
}
// the person's feedback: a draft taken (share of it), or 👍 / 👎 with a reason on a document (or one of its parts)
export async function feedback(f, by) {
  const id = String(f.ep || '').slice(0, 20); let found = null, rOld = null;
  await kv.update('learn:ep', (x) => { x = x || { list: [] }; const e = (x.list || []).find((y) => y.id === id); if (!e) return x;
    rOld = e.r;
    if (f.took != null && f.of) { e.human = clamp(Number(f.took) / Number(f.of)); e.r = e.human; }
    if (f.thumb) { e.human = f.thumb > 0 ? 1 : 0; e.r = clamp(e.auto == null ? e.human : 0.5 * e.auto + 0.5 * e.human); e.part = String(f.part || '').slice(0, 40); e.why = String(f.why || '').slice(0, 400); }
    found = e; return x; }, () => ({ list: [] }));
  if (!found) return { error: 'That piece of writing is no longer in Champ\'s memory.' };
  await credit(found.rules, found.r, rOld == null ? 1 : 0, rOld || 0);
  if (f.thumb && f.why) await kv.update('learn:pending', (x) => { x = x || { list: [] }; x.list = [{ why: String(f.why).slice(0, 400), part: found.part || '', slot: found.slot, good: f.thumb > 0, at: Date.now(), by: String(by || '').slice(0, 60) }].concat(x.list || []).slice(0, 40); return x; }, () => ({ list: [] }));
  // a preference pair for fine-tuning later: the text of a part marked 👎, and the next version of it marked 👍
  if (f.thumb && f.text) await kv.update('learn:pairs', (x) => { x = x || { list: [], open: {} }; x.open = x.open || {}; const k = found.esg + ':' + found.kind + ':' + (found.part || 'all');
    if (f.thumb < 0) x.open[k] = { rejected: String(f.text).slice(0, 6000), why: found.why || '', at: Date.now() };
    else if (x.open[k]) { x.list = [{ part: found.part || 'all', slot: found.slot, rejected: x.open[k].rejected, chosen: String(f.text).slice(0, 6000), why: x.open[k].why, at: Date.now() }].concat(x.list || []).slice(0, PAIR_MAX); delete x.open[k]; }
    return x; }, () => ({ list: [], open: {} }));
  return { ok: true, r: found.r, pending: !!(f.thumb && f.why) };
}
// 📝 the learning step: 👎 / 👍 reasons and findings the checks keep repeating become short, general rules (an AI call; the caller supplies it)
export async function distill(ask, extra) {
  const P = ((await kv.get('learn:pending').catch(() => null)) || { list: [] }).list || [], rules = await rulesOf();
  const findings = (extra || []).slice(0, 30);
  if (!P.length && findings.length < 3) return { added: 0 };
  const r = await ask({ system: 'You turn reviewers\' feedback on AI-written ESG and sustainability reports into short, general writing rules for the AI. ' +
      'A rule must be about method, accuracy, structure or style, never about one client: no company names, places, people or figures. Each rule is one sentence under 30 words, starting with a verb. ' +
      'Skip feedback that is about missing data (that is for the person to fill in, not a writing rule). Never repeat or contradict an existing rule; return at most 3 new rules. Return JSON only: {"rules":[{"rule":"","slot":"docs|govFill|matFill|all"}]}.',
    user: { feedback: P.map((p) => ({ said: p.why, about: p.part || p.slot, verdict: p.good ? 'good, keep doing this' : 'needs work' })), repeated_check_findings: findings, existing_rules: rules.map((x) => x.rule) } });
  const out = ((r && r.rules) || []).filter((x) => x && typeof x.rule === 'string' && x.rule.length > 12 && x.rule.length < 260).slice(0, 3);
  const clean = (s) => s.toLowerCase().replace(/[^a-z ]/g, '').split(' ').filter((w) => w.length > 3);
  const near = (a, b) => { const A = new Set(clean(a)), B = clean(b); return B.filter((w) => A.has(w)).length >= Math.max(4, 0.7 * B.length); };
  let added = 0;
  await kv.update('learn:rules', (x) => { x = x || { list: [] }; x.list = x.list || [];
    out.forEach((n) => { if (x.list.some((r0) => near(r0.rule, n.rule))) return; x.list.unshift({ id: uid(), rule: n.rule.trim(), slot: ['docs', 'govFill', 'matFill'].includes(n.slot) ? n.slot : '', on: true, by: 'champ', from: P.length ? 'reviewer feedback' : 'repeated check findings', at: Date.now(), n: 0, sum: 0 }); added++; });
    x.list = x.list.slice(0, RULE_MAX); return x; }, () => ({ list: [] }));
  await kv.set('learn:pending', { list: [] });
  return { added };
}
// rules from elsewhere (a GKH sample report read in): the same checks as learned ones (no near-duplicates, the cap)
export async function addRules(list, from, by, max) {
  const out = (list || []).filter((x) => x && typeof x.rule === 'string' && x.rule.length > 12 && x.rule.length < 260).slice(0, max || 6), rules = await rulesOf();
  const words = (t) => t.toLowerCase().replace(/[^a-z ]/g, '').split(' ').filter((w) => w.length > 3), near = (a, b) => { const A = new Set(words(a)), B = words(b); return B.filter((w) => A.has(w)).length >= Math.max(4, 0.7 * B.length); };
  let added = 0;
  await kv.update('learn:rules', (x) => { x = x || { list: [] }; x.list = x.list || []; added = 0;
    out.forEach((n) => { if (x.list.some((r0) => near(r0.rule, n.rule))) return; x.list.unshift({ id: uid(), rule: n.rule.trim(), slot: ['docs', 'govFill', 'matFill'].includes(n.slot) ? n.slot : 'docs', on: true, by: /^Expert review/.test(String(from || '')) ? 'review' : 'sample', from: String(from || '').slice(0, 120), who: String(by || '').slice(0, 60), at: Date.now(), n: 0, sum: 0 }); added++; });
    x.list = x.list.slice(0, RULE_MAX); return x; }, () => ({ list: [] }));
  return added;
}
// 🎓 lessons from an expert review of four reports (a benchmark of FedEx, Maybank and two GKH airline reports, December 2026): added once, as GKH's rules
export const REVIEW_RULES = [
  'Separate what was actually achieved this year from initiatives that are planned or proposed, and label each plainly.',
  'Give every emissions target its base year, target year and interim milestones (ideally annual) to 2030.',
  'State the period the performance data covers wherever it differs from the year in the report title.',
  'Show at least three years of data side by side for energy, emissions and safety, in the text and the data appendix.',
  'Name exactly what external assurance covers (which scopes and indicators), the provider, the level and the standard used.',
  'Explain which Scope 3 categories are included, how each is estimated, and why the others are left out.',
  'Link the climate strategy to financial planning, capital spending and board accountability, not only to commitments.',
  'For transport and aviation, quantify the main decarbonisation levers (alternative fuel share, fleet renewal, fuel efficiency) with targets and progress.',
  'Present the outcome of the double materiality assessment, with impact and financial ratings per topic, not only the process.',
  'Say plainly how much of any reduction relies on offsets or estimates.'
];
export async function seedReview() {
  if (envNow()) return 0; const flag = await kv.get('learn:seeded:review').catch(() => null); if (flag) return 0;
  const n = await addRules(REVIEW_RULES.map((rule) => ({ rule, slot: 'docs' })), 'Expert review of four reports (Dec 2026)', 'GKH', REVIEW_RULES.length);
  await kv.set('learn:seeded:review', { at: Date.now(), n }); return n;
}
// the person's own rules, switching a rule on or off, and removing one
export async function ruleSave(f, by) {
  const id = String(f.id || ''), text = String(f.rule || '').trim().slice(0, 260);
  const x = await kv.update('learn:rules', (x) => { x = x || { list: [] }; x.list = x.list || []; const r = id && x.list.find((y) => y.id === id);
    if (f.del && r) x.list = x.list.filter((y) => y.id !== id);
    else if (r) { if (f.on != null) { r.on = !!f.on; if (r.on) delete r.offWhy; } if (text && text !== r.rule) { r.rule = text; r.edited = Date.now(); r.editedBy = String(by || '').slice(0, 60); } if (f.slot != null && ['', 'docs', 'govFill', 'matFill'].includes(f.slot)) r.slot = f.slot; }
    else if (text) x.list.unshift({ id: uid(), rule: text, slot: ['docs', 'govFill', 'matFill'].includes(f.slot) ? f.slot : '', on: true, by: 'person', who: String(by || '').slice(0, 60), from: 'added by hand', at: Date.now(), n: 0, sum: 0 });
    return x; }, () => ({ list: [] }));
  return { rules: x.list };
}
// the trajectory: every episode's reward over time, the moving average, each variant's share, the rules, and the pairs collected
export async function overview() {
  const L = await eps(), R = await rulesOf(), shared = ((await gkh(rulesOf)) || []).filter((r) => r.on), pairs = ((await kv.get('learn:pairs').catch(() => null)) || { list: [] }).list || [];
  const done = L.filter((e) => e.r != null).slice().reverse(), avg = (a) => (a.length ? Math.round(100 * mean(a.map((e) => e.r))) : null);
  const traj = done.map((e, i) => ({ at: e.at, slot: e.slot, r: Math.round(100 * e.r), ma: Math.round(100 * mean(done.slice(Math.max(0, i - 9), i + 1).map((x) => x.r))) }));
  return { episodes: L.length, scored: done.length, first10: avg(done.slice(0, 10)), last10: avg(done.slice(-10)), traj: traj.slice(-300),
    slots: Object.keys(ARMS).map((s) => ({ slot: s, name: SLOT_NAMES[s], n: done.filter((e) => e.slot === s).length, avg: avg(done.filter((e) => e.slot === s)), arms: armStats(L, s) })),
    rules: R, shared: envNow() ? shared.map((r) => ({ rule: r.rule, slot: r.slot })) : [], pending: (((await kv.get('learn:pending').catch(() => null)) || { list: [] }).list || []).length,
    pairs: pairs.length, recent: L.slice(0, 20).map((e) => ({ at: e.at, slot: e.slot, v: e.v, r: e.r == null ? null : Math.round(100 * e.r), auto: e.auto == null ? null : Math.round(100 * e.auto), human: e.human, why: e.why || '', redo: !!e.redo, rules: e.rules.length })) };
}
export async function pairsJsonl() { const P = ((await kv.get('learn:pairs').catch(() => null)) || { list: [] }).list || []; return P.map((p) => JSON.stringify({ prompt: 'Write the "' + p.part + '" section of a ' + (SLOT_NAMES[p.slot] || 'report') + '.', rejected: p.rejected, chosen: p.chosen, feedback: p.why })).join('\n'); }
