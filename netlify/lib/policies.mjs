// GKH Project Champ: 📜 the organisation's governance policies, written for it.
// A governance code (MCCG, ASX Principles, the UK Code...) expects policies that many companies do not yet have on paper:
// a whistleblowing policy, an anti-bribery and corruption policy, a code of conduct and so on. Champ drafts each one for the
// organisation, from its own data (name, country, sector, size, board, what it already does), in formal policy style:
// numbered clauses, defined terms, plain English ("must", not "shall"), with a document control block. Laws are cited only
// from the list below (never invented); anything Champ does not know is left as a [bracketed placeholder] to complete.
// Every draft is marked for legal review before approval. Drafts are kept per report ('esgpol:' + id), versioned.

import * as kv from './kv.mjs';
import { llmJson, usage, checkLimit, llmSetup } from './ai.mjs';

// the policy library: what each policy covers, the governance-code themes it evidences, the Champ field that says whether the
// organisation already has one, and the kinds of law it answers to
export const POLICIES = [
  { id: 'code', title: 'Code of Conduct', themes: ['ethics'], field: ['ethics', 'code'], laws: ['gov', 'abc', 'harass', 'privacy'], covers: 'The values and the standards of behaviour expected of directors, employees and representatives: integrity, respect, conflicts, gifts, confidential information, fair dealing, speaking up and consequences.' },
  { id: 'whistle', title: 'Whistleblowing Policy', themes: ['ethics', 'risk'], field: ['ethics', 'gWhistle'], laws: ['wb'], covers: 'Who can report, what can be reported, the reporting channels (including anonymous and independent channels), how reports are received, assessed and investigated, confidentiality, protection from detriment, and board oversight.' },
  { id: 'abc', title: 'Anti-Bribery and Corruption Policy', themes: ['ethics', 'risk'], field: ['ethics', 'antiCorrupt'], laws: ['abc'], covers: 'Zero tolerance of bribery; facilitation payments; gifts, hospitality and donations; third parties and due diligence; books and records; risk assessment; training; reporting; top-level commitment and the adequate procedures expected by law.' },
  { id: 'gifts', title: 'Gifts, Entertainment and Hospitality Policy', themes: ['ethics'], laws: ['abc'], covers: 'What may be given or received, value limits, prohibited items, approval and the register, public officials, and timing around tenders and decisions.' },
  { id: 'coi', title: 'Conflicts of Interest Policy', themes: ['ethics', 'composition'], laws: ['gov'], covers: 'What a conflict is, declaring interests, the register, managing and recusing, related parties, outside roles and investments.' },
  { id: 'rpt', title: 'Related Party Transactions Policy', themes: ['roles', 'shareholders'], laws: ['gov', 'listing'], covers: 'Identifying related parties, review and approval by independent directors or the audit committee, arm\'s length terms, thresholds, disclosure and records.' },
  { id: 'securities', title: 'Securities Trading Policy', themes: ['shareholders'], laws: ['insider', 'listing'], listedOnly: true, covers: 'Inside information, who is covered, closed periods, clearance before dealing, prohibited dealings, notifications and consequences.' },
  { id: 'board', title: 'Board Charter', themes: ['roles', 'composition', 'evaluation'], laws: ['gov'], covers: 'The board\'s role and the matters reserved to it, delegation to management, the chair and CEO, committees, composition and independence, meetings, evaluation, induction and access to advice.' },
  { id: 'fitproper', title: 'Directors\' Fit and Proper Policy', themes: ['evaluation', 'composition'], laws: ['gov', 'listing'], covers: 'The criteria for appointing and re-electing directors (character, integrity, competence, time), the assessment process, declarations and annual review.' },
  { id: 'risk', title: 'Risk Management Policy', themes: ['risk'], field: ['ethics', 'erm'], laws: ['gov'], covers: 'The risk framework and appetite, roles (board, committee, management, the three lines), identifying, assessing, treating and monitoring risks, including ESG and climate risks, and reporting.' },
  { id: 'sustainability', title: 'Sustainability (ESG) Policy', themes: ['strategy', 'stakeholders'], laws: ['gov'], covers: 'The commitment to sustainability, the material topics, governance of sustainability (board oversight and management roles), targets, stakeholder engagement, reporting and review.' },
  { id: 'climate', title: 'Climate Change Policy', themes: ['strategy', 'risk'], laws: ['env'], covers: 'The climate commitment and targets, measuring Scope 1, 2 and 3 emissions, the transition plan, climate risks and adaptation, carbon credits, and reporting.' },
  { id: 'environment', title: 'Environmental Policy', themes: ['stakeholders'], laws: ['env'], covers: 'Compliance, preventing pollution, energy, water, waste and biodiversity, environmental management systems, targets, and the responsibilities of everyone.' },
  { id: 'hs', title: 'Occupational Health and Safety Policy', themes: ['stakeholders', 'risk'], laws: ['hs'], covers: 'The safety commitment, duties of the organisation, managers and workers, hazard identification and risk control, consultation, incident reporting and investigation, contractors, training and wellbeing.' },
  { id: 'rights', title: 'Human Rights and Modern Slavery Policy', themes: ['stakeholders'], field: ['rights', 'hrPolicy'], laws: ['ms', 'emp'], covers: 'Respect for internationally recognised human rights (UN Guiding Principles, ILO core conventions), forced and child labour, due diligence in operations and supply chains, grievance and remedy, and reporting.' },
  { id: 'supplier', title: 'Supplier Code of Conduct', themes: ['stakeholders'], field: ['community', 'susProc'], laws: ['ms', 'abc', 'env'], covers: 'What the organisation expects of its suppliers: ethics and anti-corruption, labour and human rights, health and safety, environment, data, sub-suppliers, audits and remedies.' },
  { id: 'harass', title: 'Anti-Discrimination and Harassment Policy', themes: ['ethics', 'stakeholders'], field: ['rights', 'antiDisc'], laws: ['harass', 'emp'], covers: 'Prohibited conduct (discrimination, bullying, sexual harassment, victimisation), the duty to prevent it, how to raise a complaint, investigation, support and consequences.' },
  { id: 'dei', title: 'Diversity, Equity and Inclusion Policy', themes: ['composition'], laws: ['harass', 'gov'], covers: 'The commitment to diversity at every level including the board, measurable objectives, fair recruitment, pay equity, flexible work, inclusion, and reporting progress.' },
  { id: 'privacy', title: 'Privacy and Personal Data Protection Policy', themes: ['technology'], field: ['ethics', 'privacy'], laws: ['privacy'], covers: 'The personal data held and why, lawful processing, notice and consent, security, retention, transfers, the rights of individuals, breach notification and the data protection officer.' },
  { id: 'infosec', title: 'Information Security Policy', themes: ['technology', 'risk'], laws: ['privacy'], covers: 'Governance of information security, classification, access control, acceptable use, incidents and response, third parties, business continuity, and the board\'s oversight of cyber risk.' },
  { id: 'competition', title: 'Fair Competition Policy', themes: ['ethics'], field: ['ethics', 'antiComp'], laws: ['comp'], covers: 'What competition law prohibits (price fixing, market sharing, bid rigging, abuse of dominance), dealings with competitors and trade associations, and reporting concerns.' },
  { id: 'remuneration', title: 'Remuneration Policy', themes: ['remuneration'], laws: ['gov', 'listing'], covers: 'The principles for the pay of directors and senior executives, fixed and variable pay, links to performance and sustainability measures, the remuneration committee, and disclosure.' }
];

// 📏 what fits the organisation: every company needs the core conduct policies (and in Malaysia, section 17A of the MACC Act
// applies to every commercial organisation, whatever its size); board-level policies are expected of listed companies,
// recommended for large ones and optional for small and medium unlisted companies
const CORE = new Set(['code', 'whistle', 'abc', 'hs', 'harass', 'privacy']), BOARD = new Set(['board', 'fitproper', 'rpt', 'remuneration', 'securities', 'dei', 'coi', 'risk']);
export function tierOf(id, fit) {
  const lv = (fit && fit.level) || 'optional';
  if (CORE.has(id)) return { tier: 'core', label: 'Recommended for every company' };
  if (BOARD.has(id)) return lv === 'expected' ? { tier: 'core', label: 'Expected of a listed company' } : lv === 'recommended' ? { tier: 'good', label: 'Recommended for a large company' } : { tier: 'optional', label: 'Optional at this size' };
  return { tier: 'good', label: 'Good practice' };
}
// laws by country, by kind: only well-established statutes and codes, named here so the AI cites from this list and never invents one
const LAWS = {
  MY: { abc: ['Malaysian Anti-Corruption Commission Act 2009, including section 17A (corporate liability) and the Guidelines on Adequate Procedures (T.R.U.S.T. principles)'], wb: ['Whistleblower Protection Act 2010'], privacy: ['Personal Data Protection Act 2010 (as amended in 2024)'], hs: ['Occupational Safety and Health Act 1994 (as amended in 2022)'], emp: ['Employment Act 1955'], harass: ['Anti-Sexual Harassment Act 2022', 'Employment Act 1955 (Part XVA, sexual harassment)'], ms: ['Anti-Trafficking in Persons and Anti-Smuggling of Migrants Act 2007'], insider: ['Capital Markets and Services Act 2007 (insider trading)'], gov: ['Companies Act 2016', 'Malaysian Code on Corporate Governance 2021'], listing: ['Bursa Malaysia Listing Requirements'], env: ['Environmental Quality Act 1974'], comp: ['Competition Act 2010'] },
  AU: { abc: ['Criminal Code Act 1995 (Cth), Division 70 (bribery of foreign public officials, including the failure to prevent foreign bribery offence)'], wb: ['Corporations Act 2001 (Cth), Part 9.4AAA (whistleblower protections)', 'ASIC Regulatory Guide 270'], privacy: ['Privacy Act 1988 (Cth) and the Australian Privacy Principles'], hs: ['Work Health and Safety Act 2011 (or the equivalent law in each state and territory)'], emp: ['Fair Work Act 2009 (Cth)'], harass: ['Sex Discrimination Act 1984 (Cth), including the positive duty to prevent sexual harassment', 'Fair Work Act 2009 (Cth)'], ms: ['Modern Slavery Act 2018 (Cth)'], insider: ['Corporations Act 2001 (Cth), Part 7.10 (insider trading)'], gov: ['Corporations Act 2001 (Cth)', 'ASX Corporate Governance Council Principles and Recommendations'], listing: ['ASX Listing Rules'], env: ['the environmental protection laws of each state and territory', 'Environment Protection and Biodiversity Conservation Act 1999 (Cth)'], comp: ['Competition and Consumer Act 2010 (Cth)'] },
  SG: { abc: ['Prevention of Corruption Act 1960'], privacy: ['Personal Data Protection Act 2012'], hs: ['Workplace Safety and Health Act 2006'], emp: ['Employment Act 1968'], insider: ['Securities and Futures Act 2001 (insider trading)'], gov: ['Companies Act 1967', 'Code of Corporate Governance 2018'], listing: ['SGX Listing Rules'], comp: ['Competition Act 2004'] },
  GB: { abc: ['Bribery Act 2010, including section 7 (failure to prevent bribery)'], wb: ['Public Interest Disclosure Act 1998'], privacy: ['UK General Data Protection Regulation and the Data Protection Act 2018'], hs: ['Health and Safety at Work etc. Act 1974'], emp: ['Employment Rights Act 1996'], harass: ['Equality Act 2010'], ms: ['Modern Slavery Act 2015'], insider: ['UK Market Abuse Regulation'], gov: ['Companies Act 2006', 'UK Corporate Governance Code'], listing: ['the FCA\'s UK Listing Rules'], comp: ['Competition Act 1998'], fraud: ['Economic Crime and Corporate Transparency Act 2023 (failure to prevent fraud)'] },
  US: { abc: ['Foreign Corrupt Practices Act of 1977'], wb: ['Sarbanes-Oxley Act of 2002 (section 806)', 'Dodd-Frank Wall Street Reform and Consumer Protection Act (SEC whistleblower program)'], insider: ['Securities Exchange Act of 1934 and SEC Rule 10b-5'], hs: ['Occupational Safety and Health Act of 1970'], harass: ['Title VII of the Civil Rights Act of 1964'], comp: ['Sherman Act'] },
  ID: { abc: ['Law No. 31 of 1999 on the Eradication of Corruption, as amended by Law No. 20 of 2001'], privacy: ['Law No. 27 of 2022 on Personal Data Protection'], gov: ['Law No. 40 of 2007 on Limited Liability Companies'] },
  KE: { abc: ['Anti-Bribery Act 2016'], privacy: ['Data Protection Act 2019'], wb: ['[to confirm: whistleblower protection that applies]'] },
  AE: { privacy: ['Federal Decree-Law No. 45 of 2021 on the Protection of Personal Data'] },
  SA: { privacy: ['Personal Data Protection Law (Royal Decree M/19 of 2021)'] }
};
const EU_LAWS = { wb: ['Directive (EU) 2019/1937 on the protection of persons who report breaches of Union law (and the national law that transposes it)'], privacy: ['General Data Protection Regulation (EU) 2016/679'], insider: ['Market Abuse Regulation (EU) No 596/2014'] };
const EU = new Set(['AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE']);
// the international frameworks every policy may refer to
const INTL = { abc: ['UN Convention against Corruption', 'ISO 37001 (anti-bribery management systems)'], ms: ['UN Guiding Principles on Business and Human Rights', 'ILO Declaration on Fundamental Principles and Rights at Work'], wb: ['ISO 37002 (whistleblowing management systems)'], hs: ['ISO 45001'], env: ['ISO 14001'], privacy: ['ISO/IEC 27701'], gov: ['OECD Guidelines for Multinational Enterprises on Responsible Business Conduct'] };

export function lawsFor(iso, kinds) {
  const L = LAWS[iso] || {}, out = { national: [], international: [] }, K = new Set(kinds || []);
  K.forEach((k) => { (L[k] || []).forEach((t) => out.national.push(t)); if (EU.has(iso)) (EU_LAWS[k] || []).forEach((t) => out.national.push(t)); (INTL[k] || []).forEach((t) => out.international.push(t)); });
  out.national = [...new Set(out.national)]; out.international = [...new Set(out.international)]; return out;
}

const str = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, n);
const arr = (v, n) => (Array.isArray(v) ? v.slice(0, n) : []);
const STATUS = ['Draft', 'Under legal review', 'Approved', 'Superseded'];

// what the organisation's data says about each policy: 'yes' (it has one), 'no' (it does not), '' (the data does not say)
export function onRecord(e) {
  const out = {};
  POLICIES.forEach((p) => { if (!p.field) { out[p.id] = ''; return; } const v = String(((e || {})[p.field[0]] || {})[p.field[1]] || '').trim();
    out[p.id] = /^(yes|formal|integrated|formal and published)$/i.test(v) ? 'yes' : /^(no|none)$/i.test(v) ? 'no' : /^(partly|basic)$/i.test(v) ? 'partly' : ''; });
  return out;
}

async function store(id) { return (await kv.get('esgpol:' + id).catch(() => null)) || { list: [] }; }
const brief = (p) => ({ id: p.id, type: p.type, title: p.title, version: p.version, status: p.status, lang: p.lang, at: p.at, by: p.by, approvedBy: p.approvedBy, approvedOn: p.approvedOn, reviewOn: p.reviewOn, owner: p.owner, words: p.words });
export async function list(eid) { const s = await store(eid); return s.list.map(brief); }
export async function getOne(eid, pid) { const s = await store(eid); return s.list.find((p) => p.id === pid) || null; }

// the metadata (status, approval, owner) and edited text of one policy
export async function save(eid, pid, patch, by) {
  let saved = null;
  await kv.update('esgpol:' + eid, (cur) => { const s = cur || { list: [] }, p = s.list.find((x) => x.id === pid); if (!p) return s;
    if (patch.status && STATUS.includes(patch.status)) p.status = patch.status;
    ['owner', 'approvedBy'].forEach((k) => { if (patch[k] != null) p[k] = str(patch[k], 120); });
    ['approvedOn', 'reviewOn'].forEach((k) => { if (patch[k] != null) p[k] = /^\d{4}-\d{2}-\d{2}$/.test(String(patch[k])) ? String(patch[k]) : ''; });
    if (patch.version != null) p.version = str(patch.version, 12) || p.version;
    if (Array.isArray(patch.sections)) p.sections = cleanSections(patch.sections);
    if (Array.isArray(patch.defs)) p.defs = cleanDefs(patch.defs);
    if (patch.purpose != null) p.purpose = str(patch.purpose, 1500);
    p.words = wordsOf(p); p.edited = Date.now(); p.editedBy = str(by, 60); saved = brief(p); return s; });
  return saved;
}
export async function remove(eid, pid) { await kv.update('esgpol:' + eid, (cur) => { const s = cur || { list: [] }; s.list = s.list.filter((x) => x.id !== pid); return s; }); return { ok: true }; }

const cleanSections = (S) => arr(S, 30).map((x) => ({ h: str(x && x.h, 160), clauses: arr(x && x.clauses, 40).map((c) => str(c, 2400)).filter(Boolean) })).filter((x) => x.h && x.clauses.length);
const cleanDefs = (D) => arr(D, 40).map((d) => ({ term: str(d && d.term, 80), meaning: str(d && d.meaning, 600) })).filter((d) => d.term && d.meaning);
const wordsOf = (p) => [p.purpose].concat((p.defs || []).map((d) => d.term + ' ' + d.meaning), (p.sections || []).flatMap((s) => [s.h].concat(s.clauses))).join(' ').split(/\s+/).filter(Boolean).length;

const LANGS = { en: 'English', ms: 'Bahasa Malaysia', id: 'Bahasa Indonesia', zh: 'Simplified Chinese', ta: 'Tamil', ar: 'Arabic', fr: 'French', de: 'German', es: 'Spanish', pt: 'Portuguese', ja: 'Japanese', ko: 'Korean', th: 'Thai', vi: 'Vietnamese', hi: 'Hindi', fa: 'Persian', ur: 'Urdu', sw: 'Swahili', rw: 'Kinyarwanda' };

// ✨ write one policy for the organisation (the background job calls this)
export async function write(e, facts, { type, lang, iso, by }) {
  const P = POLICIES.find((p) => p.id === type); if (!P) return { error: 'Unknown policy' };
  if (!llmSetup()) return { error: 'AI is not set up yet: add LLM_API_KEY (DeepSeek) in Netlify.' };
  try { await checkLimit(); } catch (err) { return { error: err.message }; }
  const o = e.org || {}, laws = lawsFor(iso, P.laws), L = LANGS[lang] ? lang : 'en';
  const sys = 'You are a senior corporate governance and compliance lawyer who drafts company policies. Draft the ' + P.title + ' of the organisation described, ready for its board to review and approve. ' +
    'STYLE: a formal policy in modern plain-English legal drafting, as listed companies publish them: numbered sections and clauses, short sentences, defined terms with initial capitals used consistently, "must" for obligations and "may" for permissions (never "shall"), the organisation as "the Company" (or "the Group" if it has subsidiaries), no marketing language, no emojis. ' +
    'TAILOR it to the organisation: its name, country, sector, size, structure and what the data shows it already has (committees, channels, training, certifications). Write in proportion to its size: a small company gets a shorter, practical policy without board committees it does not have. ' +
    'NEVER INVENT FACTS: no names of people, committees, hotlines, e-mail addresses, amounts or dates that are not in the data. Where the policy needs one, write a placeholder in square brackets saying what to fill in, e.g. [Name and contact details of the Whistleblowing Officer] or [amount, e.g. MYR 500]. ' +
    'LAWS: cite only laws and frameworks from the list given (never another statute, section number or case). If the list is empty, refer to "the laws that apply to the Company" and add one clause saying the Company will confirm the specific legal requirements with its legal adviser. Never quote a law. ' +
    'Cover at least: purpose; scope (who and what it applies to); definitions; the policy statement; the substance listed under "covers"; roles and responsibilities; how to raise concerns or report breaches; consequences of breach; training and communication; records; monitoring and review (at least every two years, or sooner when the law changes). ' +
    'Write the whole policy in ' + LANGS[L] + ' (keep the names of laws, standards and organisations as they are officially written). Return JSON only.';
  const user = { task: 'Return {"title":"","purpose":"one paragraph","defs":[{"term":"","meaning":""}],"sections":[{"h":"section heading","clauses":["one clause per item, without its number"]}]}. 8 to 14 sections; 1,500 to 3,000 words in all (less for a micro or small company). Put Purpose, Scope and Definitions first and Review last; do not number anything yourself.',
    policy: { title: P.title, covers: P.covers }, organisation: facts, laws_you_may_cite: laws, already_on_record: onRecord(e)[P.id] || 'unknown' };
  const r = await llmJson([{ role: 'system', content: sys }, { role: 'user', content: JSON.stringify(user) }], { maxTokens: 7000, timeoutMs: 300000, temperature: 0.2 }).catch((err) => ({ error: err.message }));
  if (r.error) return { error: r.error };
  await usage(1, r.used || 0);
  const d = r.data || {}, sections = cleanSections(d.sections), defs = cleanDefs(d.defs);
  if (sections.length < 4) return { error: 'The AI did not write a full policy. Try again.' };
  const s0 = await store(e.id), prev = s0.list.filter((x) => x.type === P.id), ver = prev.length ? (Math.max(...prev.map((x) => parseFloat(x.version) || 1)) + 0.1).toFixed(1) : '1.0';
  const pol = { id: P.id + '-' + Date.now().toString(36), type: P.id, title: str(d.title, 160) || P.title, purpose: str(d.purpose, 1500), defs, sections, lang: L, version: ver, status: 'Draft', owner: '', approvedBy: '', approvedOn: '', reviewOn: '',
    org: str(o.name, 160), laws, at: Date.now(), by: str(by, 60), tokens: r.used || 0 };
  pol.words = wordsOf(pol);
  await kv.update('esgpol:' + e.id, (cur) => { const s = cur || { list: [] }; s.list.push(pol); if (s.list.length > 120) s.list = s.list.slice(-120); return s; });
  return { policy: pol, tokens: r.used || 0 };
}
