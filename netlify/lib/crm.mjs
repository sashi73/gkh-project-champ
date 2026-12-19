// GKH Project Champ: 🐶 CRM and Muffy, the outreach agent (Admin › CRM, the owner only).
// Muffy finds the decision-makers of companies that are into ESG and sustainability (Chief Sustainability Officers, heads of
// sustainability, CEOs and CFOs) in Australia, Malaysia, Singapore, the UAE and New Zealand, through Monid's people API; DeepSeek reads each one
// and says why GKH should reach them now; Muffy keeps the best few a day and drafts the email and a LinkedIn note. Nothing is sent
// until Sashi checks the details and presses Send: the email goes from the GKH mailbox (ceo@gkhconsultancy.com, by SMTP), with a
// one-line opt-out. The inbox (IMAP) tells Champ who replied, which emails bounced and who opted out.
// Settings (Netlify environment): MONID_API_KEY; CRM_SMTP_HOST, CRM_SMTP_PORT (465), CRM_SMTP_USER, CRM_SMTP_PASS; CRM_IMAP_HOST,
// CRM_IMAP_PORT (993) (the user and password are the SMTP ones unless CRM_IMAP_USER / CRM_IMAP_PASS are set); CRM_FROM_NAME.
import * as kv from './kv.mjs';
import { llmJson } from './ai.mjs';

const KEY = 'crm:contacts', SET = 'crm:settings', EPS = 'crm:monid-eps', BRO = 'crm:brochure';
const env = (k) => String(process.env[k] || '').trim();
const str = (v, n = 300) => String(v == null ? '' : v).replace(/[\u0000-\u001f]+/g, ' ').trim().slice(0, n);
const nodash = (t) => String(t || '').replace(/\s*[—–]\s*/g, ', ');
// ✍️ the email's light formatting: **bold**, *italic*, ==GKH green==; plain() takes the marks off for the text version
export const plain = (t) => String(t || '').replace(/\*\*(.+?)\*\*/g, '$1').replace(/==(.+?)==/g, '$1').replace(/(^|[^*\w])\*(?!\s)([^*\n]+?)\*(?!\w)/g, '$1$2');
export const mdHtml = (t) => String(t || '').replace(/[&<>"]/g, (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[x])).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/==(.+?)==/g, '<span style="color:#0f5132;font-weight:600">$1</span>').replace(/(^|[^*\w])\*(?!\s)([^*\n]+?)\*(?!\w)/g, '$1<i>$2</i>');
export const aboutLines = (t) => String(t || '').split(/\n+/).map((l) => l.replace(/^[•\-*\s]+/, '').trim()).filter(Boolean);
// ℹ️ About GKH as small print: a few short points at 8 pt, grey, under a hairline
export const aboutHtml = (t) => { const e = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), L = aboutLines(t);
  return '<div style="font-size:8pt;line-height:1.4;color:#6b7280;margin-top:16px;border-top:1px solid #e5e7eb;padding-top:8px"><b>About GKH</b>' + (L.length > 1 ? '<ul style="margin:3px 0 0 14px;padding:0">' + L.map((l) => '<li style="margin:0">' + e(l) + '</li>').join('') + '</ul>' : ' ' + e(L[0] || '')) + '</div>'; };
export const SEASON_V = '20261219d';   // bump when the season's picture changes, so Outlook doesn't show the old one from its cache
// ✂️ a sign-off the AI (or a pasted draft) left at the end of the message comes off: Champ adds the sender's own signature once
export const unsign = (t) => String(t || '').replace(/\n+\s*(warm|kind|best|with best|warmest)?\s*(regards|wishes)\s*,?\s*\n[\s\S]{0,300}$/i, '').replace(/\n+\s*(yours sincerely|sincerely|cheers)\s*,?\s*\n[^\n]{0,80}(\n[^\n]{0,80}){0,4}$/i, '').trimEnd();
// ✍️ the signature in HTML: the name large, the rest small, LinkedIn as a small link
export function signHtml(sign, name, linkedin) { const e = (t) => String(t).replace(/[&<>"]/g, (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[x]));
  const L = String(sign || '').split('\n'), ni = Math.max(0, L.findIndex((l) => name && l.trim().toLowerCase() === String(name).trim().toLowerCase()));
  return L.map((l, i) => i < ni ? '<span style="font-size:11pt;color:#1f2937">' + e(l) + '</span>' : i === ni ? '<span style="font-size:14pt;font-weight:700;color:#1b365d">' + e(l) + '</span>' : '<span style="font-size:9pt;color:#475569">' + e(l) + '</span>').join('<br>') +
    (linkedin ? '<br><a href="' + e(linkedin) + '" style="font-size:9pt;color:#0a66c2;text-decoration:none">' + e(String(linkedin).replace(/^https?:\/\/(www\.)?/, '')) + '</a>' : ''); }
export const TYPES = ['prospect', 'client', 'partner', 'vendor', 'competitor', 'reseller'];
export const STATUSES = ['new', 'ready', 'linkedin', 'sent', 'replied', 'meeting', 'customer', 'bounced', 'optout', 'notnow'];
export const COUNTRIES = ['Australia', 'Malaysia', 'Singapore', 'United Arab Emirates', 'New Zealand'];
const DEF = { perCountry: 5, countries: COUNTRIES.slice(), titles: ['Chief Sustainability Officer', 'Head of Sustainability', 'Chief Executive Officer', 'Chief Financial Officer'],
  linkedin: 'https://www.linkedin.com/in/sashi-sivam', fromName: 'Sashi Sivam',
  about: 'Boutique consulting firm incorporated in Malaysia, with offices in Sydney and Kuala Lumpur\nProjects in 8 countries, and outreach in 14 through our affiliate partners\nMost of our consultants hold a PhD or an MBA, with more than 20 years in consulting\nClients from government institutions to medium-sized enterprises, since 2010\nLarge, complex programmes: Rwanda\'s national ID roll-out, Malaysia\'s National E-Commerce Strategy, the MyKad security review\nFormer Directors General, Chief Advisors, CEOs and Lead Scientists among our consultants\nPublished journal papers and white papers; regular speakers at international seminars\nA zero-discrimination employer that records and reuses every project\'s lessons',   // ℹ️ small print at the foot of every email (Settings › About GKH)
  site: 'https://gkhpmo.com', auto: true, minFit: 60,
  focus: 'Introduce myself as CEO of Global Knowledge House (GKH) and architect of GKH Project Champ. Show how Champ positions the organisation as a front runner in ESG and sustainability: ISSB / IFRS S2-ready statements and reports, carbon accounting for Scope 1, 2 and 3, a verified standards library and AI that keeps the evidence and deadlines in order. Ask for a 20-minute demo.',
  signature: 'Sashi Sivam\nCEO and Co-Founder, Global Knowledge House (GKH)\nArchitect of GKH Project Champ\nSydney and Kuala Lumpur · gkhpmo.com',
  // ✉️ who sends: each has a role (for the pitch) and a signature (phone and email are added in Settings, never kept in the code)
  senders: [{ id: 'sashi', name: 'Sashi Kumar Sivam', role: 'CEO and Program Director, GKH', sign: 'Warm regards,\nSashi Kumar Sivam\nPMP, PMI-ACP, CSM, CSPO, LSSGB, ESG-P\nCEO & Program Director, GKH Sdn. Bhd.' },
    { id: 'marc', name: 'Marc Levingston', role: 'Chief Marketing Officer, GKH', sign: 'Warm regards,\nMarc Levingston\nChief Marketing Officer, GKH (Global Knowledge House)' },
    { id: 'goban', name: 'Goban Arasu', role: 'Co-Founder and QA Auditor, GKH', sign: 'Warm regards,\nGoban Arasu\nCo-Founder, GKH (Global Knowledge House)' }] };
const signOf = (c, S) => { const x = senderOf(c, S), t = x.sign || x.name; return { sender: x, text: t, linkedin: x.id === 'sashi' && !/linkedin\.com/i.test(t) ? S.linkedin : '' }; };   // not twice when the signature already has it   // Sashi's LinkedIn goes with his signature only
export const senderOf = (c, S) => { const L = (S.senders && S.senders.length ? S.senders : DEF.senders); return L.find((x) => x.id === (c && c.sender)) || L[0]; };

// ---------- settings and contacts ----------
const ABOUT_OLD = 'Global Knowledge House (GKH) is a boutique consulting firm incorporated in Malaysia. Since its inception, GKH has carried out consultancy projects in 8 countries, and through its affiliate partners it now has outreach in 14 countries. Most of GKH\'s consultants hold a PhD or an MBA and, more importantly, have been consulting for more than 20 years. By employing and working with the best in the field, GKH offers leading-edge solutions to its clients, as the projects it has undertaken since 2010 show. GKH\'s clients range from government institutions to medium-sized private enterprises. To date, GKH and its consultants have handled some of the largest and most complex programmes in the world, from the national ID roll-out in Rwanda to Malaysia\'s National E-Commerce Strategy and the MyKad security review. GKH contributes to the scientific community: its consultants have published numerous journal papers and white papers and speak regularly at international seminars, and they have held key positions in leading organisations, including Director General, Chief Advisor, CEO and Lead Scientist. GKH practises a zero-discrimination policy, especially in employment, so our consultants come from varied backgrounds, genders and ethnicities. GKH is constantly involved in research and innovation: every project\'s experience is recorded, and this continuous refinement lets us apply that knowledge to future projects.';   // the earlier paragraph: kept in Settings, it gives way to the eight points
export async function settings() { const s = (await kv.get(SET).catch(() => null)) || {}; delete s.perDay; if (s.about === ABOUT_OLD.replace(/\\'/g, "'")) delete s.about;
  if (Array.isArray(s.countries) && !s.nz) { if (!s.countries.includes('New Zealand')) s.countries.push('New Zealand'); s.nz = true; await kv.set(SET, s).catch(() => {}); }   /* New Zealand added 17 Dec 2026 */
  const o = { ...DEF, ...s }; o.perDay = o.perCountry * o.countries.length; return o; }
export async function saveSettings(f) {
  const cur = await settings(), n = { ...cur };
  if (f.perCountry != null) n.perCountry = Math.max(1, Math.min(8, +f.perCountry || 5));
  if (Array.isArray(f.countries)) { n.countries = f.countries.map((c) => str(c, 60)).filter(Boolean).slice(0, 8); n.nz = true; }
  if (Array.isArray(f.titles)) n.titles = f.titles.map((c) => str(c, 80)).filter(Boolean).slice(0, 8);
  ['linkedin', 'fromName', 'site'].forEach((k) => { if (f[k] != null) n[k] = str(f[k], 200); });
  ['focus', 'signature'].forEach((k) => { if (f[k] != null) n[k] = String(f[k]).slice(0, 2000); });
  if (Array.isArray(f.templates)) n.templates = f.templates.slice(0, 10).map((t, i) => ({ id: str(t.id, 24).replace(/[^A-Za-z0-9_-]/g, '') || 'T' + Date.now().toString(36) + i, name: str(t.name, 80) || 'Template ' + (i + 1), subject: str(t.subject, 200), body: String(t.body || '').replace(/\r\n/g, '\n').slice(0, 6000), mode: t.mode === 'exact' ? 'exact' : 'guide' })).filter((t) => t.body.trim());
  if (f.defaultTemplate != null) n.defaultTemplate = str(f.defaultTemplate, 24);
  if (f.pointers != null) n.pointers = (Array.isArray(f.pointers) ? f.pointers : String(f.pointers).split('\n')).map((x) => str(x, 300)).filter(Boolean).slice(0, 12);
  if (Array.isArray(f.senders)) n.senders = f.senders.slice(0, 6).map((x, i) => ({ id: str(x.id, 20).toLowerCase().replace(/[^a-z0-9]/g, '') || 's' + i, name: str(x.name, 80), role: str(x.role, 120), sign: String(x.sign || '').slice(0, 600) })).filter((x) => x.name);
  if (f.about != null) n.about = String(f.about).replace(/[\u0000-\u0008\u000b-\u001f]+/g, ' ').trim().slice(0, 3000);
  if (f.offer != null) n.offer = str(f.offer, 300); if (f.offerUntil != null) n.offerUntil = /^\d{4}-\d{2}-\d{2}$/.test(String(f.offerUntil)) ? String(f.offerUntil) : '';   // 🎁 the deal in pitches, only as you wrote it
  if (f.auto != null) n.auto = !!f.auto; if (f.minFit != null) n.minFit = Math.max(0, Math.min(100, +f.minFit || 0));
  await kv.set(SET, n); return n;
}
async function all() { const x = (await kv.get(KEY).catch(() => null)) || {}; return Array.isArray(x.list) ? x.list : []; }
const upd = (fn) => kv.update(KEY, (x) => { x = x && Array.isArray(x.list) ? x : { list: [] }; fn(x.list); return x; }, { list: [] });
const keyOf = (c) => (c.linkedin ? 'li:' + String(c.linkedin).toLowerCase().replace(/[?#].*$/, '').replace(/\/+$/, '') : '') || (c.email ? 'em:' + String(c.email).toLowerCase() : '') || 'nm:' + (str(c.name, 80) + '|' + str(c.company, 80)).toLowerCase();
const rid = () => 'C' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase();
const hist = (c, what) => { c.history = (c.history || []).concat([{ at: Date.now(), what: str(what, 300) }]).slice(-60); c.lastAt = Date.now(); };

export async function list() {
  const L = await all(), S = await settings(), m0 = new Date(); m0.setDate(1); m0.setHours(0, 0, 0, 0);
  const sentM = L.filter((c) => c.sentAt && c.sentAt >= +m0).length, cust = L.filter((c) => c.status === 'customer' && (c.lastAt || 0) >= +m0).length;
  return { list: L, settings: S, statuses: STATUSES, ready: { monid: !!env('MONID_API_KEY'), smtp: !!(env('CRM_SMTP_HOST') && env('CRM_SMTP_USER') && env('CRM_SMTP_PASS')), imap: !!(env('CRM_IMAP_HOST') || env('CRM_SMTP_HOST')), deepseek: true },
    month: { sent: sentM, replied: L.filter((c) => c.repliedAt && c.repliedAt >= +m0).length, meetings: L.filter((c) => c.status === 'meeting').length, customers: cust, goal: 3 },
    brochure: await brochureInfo(), lastFind: (await kv.get('crm:lastfind').catch(() => null)) || null, lastSync: (await kv.get('crm:lastsync').catch(() => null)) || null, lastQueue: (await kv.get('crm:lastqueue').catch(() => null)) || null, brain: await brain(), hunter: !!env('HUNTER_API_KEY'), backups: await backups() };
}
const FIELDS = ['name', 'hon', 'title', 'company', 'country', 'city', 'email', 'phone', 'linkedin', 'website', 'notes', 'why', 'angle'];
export async function save(id, f, by) {
  if (f.email && !/^(mailto:)?[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(String(f.email).trim())) return { error: 'That email address doesn\'t look right: check it and try again.', code: 400 };
  let out = null; await upd((L) => { let c = id ? L.find((x) => x.id === id) : null;
    if (!c) { c = { id: rid(), status: 'new', found: 'manual', created: Date.now(), history: [] }; L.unshift(c); hist(c, 'Added by ' + str(by, 80)); }
    FIELDS.forEach((k) => { if (f[k] != null) c[k] = str(f[k], k === 'why' || k === 'notes' ? 1500 : 300); });
    if (f.email != null) { const em = str(f.email, 160).toLowerCase().replace(/^mailto:/, '');
      if (em && em !== c.email) {   // an email you found yourself: Muffy stops looking, the person is ready, and a draft is written if there isn't one
        c.email = em; c.emailVerified = !!f.emailVerified; c.emailSource = f.emailSource ? str(f.emailSource, 80) : 'Added by you'; c.emailWait = false; c.nextTry = 0;
        if (c.status === 'linkedin' || c.status === 'new' || c.status === 'bounced') c.status = 'ready'; if (!c.draft || !c.draft.body) c.needDraft = true; hist(c, 'Email added by ' + str(by, 60) + ': ' + em); }
      else if (!em && c.email) { hist(c, 'Email removed by ' + str(by, 60)); c.email = ''; c.emailVerified = false; c.emailSource = ''; if (c.status === 'ready') c.status = 'linkedin'; } }
    if (f.template != null) c.template = str(f.template, 24);
    if (f.sentAt === 0 && c.sentAt) { c.sentAt = 0; hist(c, 'Sent mark taken off by ' + str(by, 60)); }
    if (f.kind && TYPES.includes(f.kind) && f.kind !== (c.kind || 'prospect')) { hist(c, 'Type: ' + (c.kind || 'prospect') + ' → ' + f.kind + ' (' + str(by, 60) + ')'); c.kind = f.kind; }
    if (f.status && STATUSES.includes(f.status) && f.status !== c.status) { hist(c, 'Status: ' + c.status + ' → ' + f.status + ' (' + str(by, 60) + ')'); c.status = f.status; }
    if (f.sender != null) c.sender = str(f.sender, 20).toLowerCase().replace(/[^a-z0-9]/g, '');
    if (f.draft) c.draft = { subject: nodash(str(f.draft.subject, 200)), body: nodash(String(f.draft.body || '').slice(0, 6000)), li: nodash(str(f.draft.li, 600)), template: f.draft.template ? str(f.draft.template, 80) : undefined, pitch: /^(report|some|none|unknown)$/.test(f.draft.pitch || '') ? f.draft.pitch : undefined, season: f.draft.season ? str(f.draft.season, 30) : undefined, offer: f.draft.offer ? str(f.draft.offer, 300) : undefined };
    out = c; }); return { contact: out };
}
export async function remove(id) { await upd((L) => { const i = L.findIndex((x) => x.id === id); if (i >= 0) L.splice(i, 1); }); return { ok: true }; }

// ---------- Monid (https://monid.ai), Simple Free Tools: free, with daily limits per workspace ----------
// /free/linkedin/search {title, company, location, keywords, limit ≤10} → {people:[{name, headline, title, company, location, linkedinUrl}]} (a few seconds; no match = 404)
// /free/people/enrich {url} or {firstName, lastName, companyDomain} → work email, verified, employer {name, domain} (up to a minute; none = 404; 503 = try later)
export const EP = { profile: '/free/linkedin/enrich', search: '/free/linkedin/search', describe: '/free/people/search-by-description', email: '/free/people/enrich' };
async function monid(path, body, method = 'POST', ms = 120000) {
  const k = env('MONID_API_KEY'); if (!k) throw new Error('Add MONID_API_KEY in Netlify (Site configuration › Environment variables), from app.monid.ai › API keys.');
  const r = await fetch('https://api.monid.ai' + path, { method, headers: { Authorization: 'Bearer ' + k, 'Content-Type': 'application/json' }, body: method === 'GET' ? undefined : JSON.stringify(body || {}), signal: AbortSignal.timeout(ms) }).catch((e) => { if (/abort|timeout/i.test(e.name + e.message)) { const x = new Error('Monid took too long'); x.slow = true; throw x; } throw e; });
  const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch (e) { j = { raw: t.slice(0, 500) }; }
  if (r.status >= 400 && j && j.runId && j.providerResponse) return j;   // the provider refused (404 none, 503 busy): readRun says so plainly
  if (r.status === 429) { const e = new Error('Monid 429: ' + str((j && (j.message || j.error && (j.error.message || j.error))) || t, 160)); e.rate = true; const m = /retry after (\d+)/i.exec(e.message); e.wait = m ? +m[1] : 30; e.daily = /day|daily|quota/i.test(e.message); throw e; }
  if (r.status >= 400) throw new Error(r.status === 503 ? 'Monid is busy: Muffy tries again tomorrow' : 'Monid ' + r.status + ': ' + str((j && (j.message || j.error && (j.error.message || j.error))) || t, 200)); return j;
}
// one run: { ok, status (the provider's HTTP status), output, error }; a 404 is "nothing found", a 503 "try later"
export function run(endpoint, body, ms = 120000) { return runAt('sft', endpoint, { body }, ms); }   // ms: how long Muffy is willing to wait for this one
export async function runAt(provider, endpoint, input, ms = 120000) {
  const t0 = Date.now(); let j = await monid('/v1/run', { provider, endpoint, input, maxCost: 0, tag: 'muffy' }, 'POST', ms);
  for (let i = 0; i < 40 && /^(RUNNING|PENDING|QUEUED)$/i.test(String(j.status || '')); i++) { if (Date.now() - t0 > ms) { const x = new Error('Monid took too long'); x.slow = true; throw x; } await new Promise((ok) => setTimeout(ok, 4000)); j = await monid('/v1/runs/' + encodeURIComponent(j.runId), null, 'GET'); }
  return readRun(j);
}
export function readRun(j) {
  const st = String((j && j.status) || '').toUpperCase(), pr = (j && j.providerResponse) || {}, http = +pr.httpStatus || (st === 'COMPLETED' ? 200 : 0);
  if (st === 'BLOCKED') return { ok: false, status: 0, error: 'Monid blocked the run: ' + str(j.reason || 'check the Monid workspace', 200) };
  if (st && st !== 'COMPLETED') return { ok: false, status: 0, error: 'Monid run ' + st.toLowerCase() };
  if (http >= 300) { const e = pr.error && (pr.error.error || pr.error); return { ok: false, status: http, error: str((e && (e.message || e.code)) || 'HTTP ' + http, 200) }; }
  return { ok: true, status: 200, output: j.output };
}
export function people(out) {   // the people in a search reply, tidied
  const P = (out && (out.people || out.results || out.items)) || (Array.isArray(out) ? out : []);
  const seen = new Set();
  return P.map((o) => ({ name: str(o.name, 80), title: str(o.title || o.headline, 160), company: str(o.company, 120), location: str(o.location, 120), headline: str(o.headline, 300),
    linkedin: /linkedin\.com\/in\//i.test(o.linkedinUrl || '') ? str(o.linkedinUrl, 200) : '' }))
    .filter((p) => p.name && (p.title || p.company)).filter((p) => { const k = (p.linkedin || p.name + '|' + p.company).toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; });
}
export function emailOf(out) {   // the enrich reply: {email, verified, employer:{name, domain}} (read loosely: the shape may grow)
  const o = (out && (out.person || out.result || out)) || {}, em = String(o.email || o.workEmail || o.work_email || '').trim().toLowerCase();
  const emp = o.employer || {};
  return { email: /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(em) ? em : '', verified: o.verified === true || /^(verified|valid|deliverable)$/i.test(String(o.verified || o.status || '')), domain: str(emp.domain || o.companyDomain, 120), employer: str(emp.name, 120) };
}
// ---------- Muffy's judgement for emails ----------
// He remembers how Monid has been behaving (crm:brain). Monid gets a time limit when Hunter.io can step in (30 s, else 90 s). Three
// slow or busy answers in a row and he goes to Hunter first for 45 minutes. Hunter's free lookups are few (25 a month), so he spends
// them on the best fits: anyone 60+ while the month's lookups outnumber its days left, else only 80+ (any fit when you press Find email).
// Hunter is far more accurate with the company's web address, so he works those out (DeepSeek, kept in crm:domains).
const BRAIN = 'crm:brain', DOMS = 'crm:domains';
export async function brain() { const b = (await kv.get(BRAIN).catch(() => null)) || {}; return { slowRun: 0, monidAvoidUntil: 0, monidOk: 0, monidSlow: 0, monidBusy: 0, monidNone: 0, hunterUsed: 0, hunterFound: 0, ...b }; }
const remember = (fn) => kv.update(BRAIN, (b) => { b = { slowRun: 0, monidAvoidUntil: 0, ...(b || {}) }; fn(b); return b; }, {}).catch(() => {});
export async function hunterBudget(force) {   // Hunter's own count of this month's lookups (asked at most every 3 hours)
  const k = env('HUNTER_API_KEY'); if (!k) return null;
  const b = await brain(); if (!force && b.hunter && b.hunter.at > Date.now() - 3 * 3600e3) return b.hunter;
  try { const r = await fetch('https://api.hunter.io/v2/account?api_key=' + encodeURIComponent(k), { signal: AbortSignal.timeout(15000) }), j = await r.json(), q = ((j.data || {}).requests || {}).searches || {};
    const h = { at: Date.now(), used: +q.used || 0, available: +q.available || 0, left: Math.max(0, (+q.available || 0) - (+q.used || 0)), reset: (j.data || {}).reset_date || '' };
    await remember((x) => { x.hunter = h; }); return h; } catch (e) { return b.hunter || { left: 0, error: e.message }; }
}
export function hunterFit(budget, fit, manual) {   // is this person worth one of the few Hunter lookups?
  if (!budget || !(budget.left > 0)) return false; if (manual) return true;
  const d = new Date(), daysLeft = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate() - d.getDate() + 1;
  return (+fit || 0) >= (budget.left >= daysLeft ? 60 : 80);
}
export async function domainFor(c) {   // the company's own web domain: what we have, what Muffy has learnt, or DeepSeek's answer
  const have = String(c.website || '').replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/.*$/, '').toLowerCase(); if (have) return have;
  const key = String(c.company || '').toLowerCase().trim(); if (!key) return '';
  const D = (await kv.get(DOMS).catch(() => null)) || {}; if (D[key] !== undefined) return D[key];
  const r = await llmJson([{ role: 'system', content: 'Give the main corporate email domain of the company named, in the country given, as JSON {"domain":"example.com"}. Use only a domain you are confident is the company\'s own. If unsure, answer {"domain":""}.' },
    { role: 'user', content: JSON.stringify({ company: c.company, country: c.country }) }], { maxTokens: 60, timeoutMs: 30000, temperature: 0 }).catch(() => null);
  const dom = String((r && r.data && r.data.domain) || '').toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/.*$/, '');
  const ok = /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(dom) ? dom : '';
  await kv.update(DOMS, (x) => { x = x || {}; x[key] = ok; return x; }, {}).catch(() => {}); return ok;
}
// one person's work email, Muffy's way. Returns {email, verified, domain, via, why} or {error, none, retry, rate, wait, daily, why}
export async function findEmail(c, { manual = false, hunterOnly = false } = {}) {
  const parts = String(c.name || '').replace(/\(.*?\)|,.*$/g, '').replace(/\b(Dr|Datuk|Dato'?|Tan Sri|Puan|Encik|Mr|Mrs|Ms|PhD|MBA)\.?\b/gi, '').trim().split(/\s+/).filter(Boolean), first = parts[0] || '', last = parts.slice(1).join(' ') || '';
  const B = await brain(), list = await backups(), canHunter = list.some((b) => hunterFit(b, c.fit, manual)), why = [];
  const monidFirst = !(canHunter && B.monidAvoidUntil > Date.now());
  const askHunter = async (reason) => {   // the backups in order, each only while it has lookups left for someone of this fit
    if (!list.length) return null;
    if (!canHunter) { why.push(list.some((b) => b.left > 0) ? 'kept the backups for better fits' : 'the backups are used up this month'); return null; }
    const dom = await domainFor(c), P0 = { first, last, domain: dom, company: c.company, linkedin: c.linkedin };
    for (const b of list) { if (!hunterFit(b, c.fit, manual)) continue; const P = BACKUPS.find((x) => x.id === b.id);
      why.push(reason + ', so I asked ' + P.name + (dom ? ' (' + dom + ')' : '')); reason = 'no luck';
      const h = await P.find(P0, env(P.key), env(P.key2 || '')).catch((x) => ({ error: x.message }));
      await remember((x) => { x.bk = x.bk || {}; const m = x.bk[P.id] && x.bk[P.id].m === month() ? x.bk[P.id] : { m: month(), used: 0, found: 0 };
        if (h && h.email) { m.used++; m.found++; } else if (!P.freeMiss && !(h && h.off)) m.used++; if (h && h.off) m.off = h.error; x.bk[P.id] = m;
        if (P.id === 'hunter') { x.hunterUsed = (x.hunterUsed || 0) + 1; if (h && h.email) x.hunterFound = (x.hunterFound || 0) + 1; if (x.hunter && h && h.email) x.hunter.left = Math.max(0, (x.hunter.left || 0) - 1); } });
      if (h && h.error) why.push(h.error); if (h && h.email) return { ...h, domain: h.domain || dom, via: P.name }; }
    return null;
  };
  if (hunterOnly) { const h = await askHunter('Monid\'s free lookups for today are used'); return h ? { ...h, why: why.join('; ') } : { error: 'The backups had no email', retry: true, why: why.join('; ') }; }
  if (!monidFirst) { const h = await askHunter('Monid has been slow lately'); if (h) return { ...h, why: why.join('; ') }; }
  const body = c.linkedin ? { url: c.linkedin } : c.website ? { firstName: first, lastName: last || '-', companyDomain: await domainFor(c) } : null;
  let mon = null;
  if (body && (monidFirst || !mon)) {
    const t0 = Date.now();
    try { const r = await run(EP.email, body, canHunter ? 30000 : 90000);
      if (r.ok) { const e = emailOf(r.output); await remember((x) => { x.slowRun = 0; x.monidOk = (x.monidOk || 0) + 1; x.monidMs = Math.round(((x.monidMs || 0) * 4 + (Date.now() - t0)) / 5); });
        if (e.email) return { ...e, via: 'Monid', why: why.join('; ') }; mon = { error: 'No work email found', none: true, domain: e.domain }; }
      else { mon = { error: r.status === 404 ? 'No work email found' : r.status === 503 ? 'Monid is busy' : r.error, none: r.status === 404, retry: r.status === 503 || !r.status };
        await remember((x) => { if (r.status === 404) { x.slowRun = 0; x.monidNone = (x.monidNone || 0) + 1; } else { x.slowRun = (x.slowRun || 0) + 1; x.monidBusy = (x.monidBusy || 0) + 1; if (x.slowRun >= 3) x.monidAvoidUntil = Date.now() + 45 * 60e3; } }); } }
    catch (x) { if (x.rate && !canHunter) throw x;
      mon = { error: x.slow ? 'Monid took too long' : x.rate ? 'Monid is rate-limited' : x.message, retry: true, rate: !!x.rate, wait: x.wait, daily: x.daily };
      if (x.slow || !x.rate) await remember((b) => { b.slowRun = (b.slowRun || 0) + 1; b.monidSlow = (b.monidSlow || 0) + 1; if (b.slowRun >= 3) b.monidAvoidUntil = Date.now() + 45 * 60e3; }); }
  }
  if (monidFirst) { const h = await askHunter(mon ? (mon.none ? 'Monid had no email' : mon.error) : 'no LinkedIn link for Monid'); if (h) return { ...h, why: why.join('; ') }; }
  const res = mon || { error: 'Add their LinkedIn link or company website first.' }; if (res.rate && !canHunter) { const e = new Error(res.error); Object.assign(e, res); throw e; }
  return { ...res, retry: res.retry || (res.rate && !res.daily), why: why.join('; ') };
}
async function hunter({ first, last, domain, company }) {   // Hunter.io's email finder: name plus the company's domain (or name)
  const k = env('HUNTER_API_KEY'); if (!k || !first || !last || !(domain || company)) return null;
  const q = new URLSearchParams({ first_name: first, last_name: last, api_key: k }); if (domain) q.set('domain', domain); else q.set('company', company);
  const r = await fetch('https://api.hunter.io/v2/email-finder?' + q, { signal: AbortSignal.timeout(30000) }), j = await r.json().catch(() => ({}));
  if (r.status === 429 || r.status === 402) return { error: 'Hunter: this month\'s free lookups are used', off: true };
  const d = (j && j.data) || {}; if (!d.email || (+d.score || 0) < (domain ? 60 : 75)) return null;
  return { email: String(d.email).toLowerCase(), verified: (d.verification || {}).status === 'valid', domain: d.domain || domain };
}

// ---------- the backups: free plans that Champ may call, each on only when its key is in Netlify ----------
// Order: the ones that charge nothing for a miss first. Muffy keeps count of each one's month and stops using one that says
// it is used up, or that its plan doesn't allow this (Apollo's free plan may not), until next month.
const PERSONAL = /@(gmail|googlemail|yahoo|ymail|hotmail|outlook|live|msn|icloud|me|aol|proton|protonmail)\./i;
export const workEmail = (e) => { e = String(e || '').trim().toLowerCase(); return /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/.test(e) && !PERSONAL.test(e) && !/not_unlocked|example\.(com|org)|domain\.com$/.test(e) ? e : ''; };
function emailsIn(v, out = [], d = 0) { if (d > 7 || v == null) return out; if (typeof v === 'string') { const m = v.match(/[^@\s"'<>,;:]+@[^@\s"'<>,;:]+\.[a-z]{2,}/gi); if (m) out.push(...m); } else if (typeof v === 'object') Object.values(v).forEach((x) => emailsIn(x, out, d + 1)); return out; }
const refused = (st) => st === 401 || st === 403;
export const BACKUPS = [
  { id: 'getprospect', name: 'GetProspect', key: 'GETPROSPECT_API_KEY', month: 50, freeMiss: true, async find(p, k) {
      const r = await fetch('https://api.getprospect.com/v2/email/find', { method: 'POST', headers: { 'x-api-key': k, 'Content-Type': 'application/json' }, body: JSON.stringify({ data: { first_name: p.first, last_name: p.last, domain: p.domain || undefined, company: p.domain ? undefined : p.company } }), signal: AbortSignal.timeout(60000) });
      if (r.status === 402) return { error: 'GetProspect: this month\'s free emails are used', off: true }; if (refused(r.status)) return { error: 'GetProspect refused the key', off: true }; if (r.status >= 400) return null;
      const d = ((await r.json().catch(() => ({}))).data) || {}; const e = workEmail(d.email); return e && /valid/i.test(d.status || 'valid') ? { email: e, verified: /^valid$/i.test(d.status || '') } : null; } },
  { id: 'apollo', name: 'Apollo', key: 'APOLLO_API_KEY', month: 75, freeMiss: true, async find(p, k) {
      const r = await fetch('https://api.apollo.io/api/v1/people/match', { method: 'POST', headers: { 'x-api-key': k, 'Content-Type': 'application/json', 'Cache-Control': 'no-cache' }, body: JSON.stringify({ first_name: p.first, last_name: p.last, organization_name: p.company, domain: p.domain || undefined, linkedin_url: p.linkedin || undefined, reveal_personal_emails: false, reveal_phone_number: false }), signal: AbortSignal.timeout(30000) });
      const t = await r.text(); if (refused(r.status) || (r.status === 422 && /plan|upgrade|access/i.test(t))) return { error: 'Apollo\'s free plan doesn\'t allow email lookups from other apps', off: true };
      if (r.status === 402 || r.status === 429 || /insufficient credits/i.test(t)) return { error: 'Apollo: this month\'s credits are used', off: true }; if (r.status >= 400) return null;
      let j = {}; try { j = JSON.parse(t); } catch (e) {} const pp = j.person || {}, e = workEmail(pp.email); return e ? { email: e, verified: /verified/i.test(pp.email_status || ''), domain: (pp.organization || {}).primary_domain || p.domain } : null; } },
  { id: 'hunter', name: 'Hunter', key: 'HUNTER_API_KEY', month: 25, freeMiss: true, async find(p) { return hunter({ first: p.first, last: p.last, domain: p.domain, company: p.company }); } },
  { id: 'tomba', name: 'Tomba', key: 'TOMBA_API_KEY', key2: 'TOMBA_API_SECRET', month: 25, async find(p, k, k2) {
      const q = new URLSearchParams({ first_name: p.first, last_name: p.last }); if (p.domain) q.set('domain', p.domain); else q.set('company', p.company);
      const r = await fetch('https://api.tomba.io/v1/email-finder?' + q, { headers: { 'X-Tomba-Key': k, 'X-Tomba-Secret': k2 }, signal: AbortSignal.timeout(30000) });
      if (r.status === 402 || r.status === 429) return { error: 'Tomba: this month\'s free searches are used', off: true }; if (refused(r.status)) return { error: 'Tomba refused the key', off: true }; if (r.status >= 400) return null;
      const d = ((await r.json().catch(() => ({}))).data) || {}; const e = workEmail(d.email); return e && (+d.score || 0) >= 60 ? { email: e, verified: (+d.score || 0) >= 90 } : null; } },
  { id: 'lusha', name: 'Lusha', key: 'LUSHA_API_KEY', month: 40, async find(p, k) {
      const q = new URLSearchParams(p.linkedin ? { linkedinUrl: p.linkedin } : { firstName: p.first, lastName: p.last }); if (!p.linkedin) { if (p.domain) q.set('companyDomain', p.domain); else q.set('companyName', p.company); }
      const r = await fetch('https://api.lusha.com/v2/person?' + q, { headers: { api_key: k }, signal: AbortSignal.timeout(30000) });
      if (r.status === 402 || r.status === 429) return { error: 'Lusha: this month\'s free credits are used', off: true }; if (refused(r.status)) return { error: 'Lusha refused the key', off: true }; if (r.status >= 400) return null;
      const e = emailsIn(await r.json().catch(() => ({}))).map(workEmail).find(Boolean); return e ? { email: e, verified: false } : null; } },
];
const month = () => new Date().toISOString().slice(0, 7);
export async function backups() {   // each configured backup with what is left of its month
  const B = await brain(), bk = B.bk || {}, out = [];
  for (const P of BACKUPS) { if (!env(P.key) || (P.key2 && !env(P.key2))) continue;
    const m = bk[P.id] && bk[P.id].m === month() ? bk[P.id] : { used: 0, found: 0 };
    let left = Math.max(0, P.month - (m.used || 0)); if (P.id === 'hunter') { const h = await hunterBudget(); if (h && h.available) left = h.left; }
    out.push({ id: P.id, name: P.name, left: m.off ? 0 : left, found: m.found || 0, off: m.off || '' }); }
  return out;
}
export async function canBackup(fit, manual) { return (await backups()).some((b) => hunterFit(b, fit, manual)); }
// ---------- what companies publish: their sustainability reports and contact pages ----------
// Listed companies print a sustainability contact (an email, often a phone) in their reports. Muffy searches for the report and
// the person, reads the snippets, and reads the report itself (PDFs too) when the snippets aren't enough (Monid's free web search
// and page reader, TinyFish). He keeps only the company's own addresses: the person's own is used; a team address and phone are
// offered to you with the page they came from.
const PHONE = /(?:\+\s?\d{1,3}|\(0?\d{1,4}\)|\b0\d{1,3})[\s.\-()]*\d{1,4}[\s.\-]?\d{3,4}(?:[\s.\-]?\d{3,4})?/g;
const ROLE = /sustainab|esg|climate|csr|environment|green|carbon/i, IR = /^(ir|investor|investors|investor\.?relations?)[._-]?|_ir@|ir_/i;
export function contactsIn(text, src) {   // the emails in a text, each with a phone printed near it
  const out = [], t = String(text || '');
  for (const m of t.matchAll(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g)) { const e = workEmail(m[0].replace(/^mailto:/i, '').replace(/[.)]+$/, '')); if (!e) continue;
    const near = t.slice(Math.max(0, m.index - 260), m.index + m[0].length + 160), ph = (near.match(PHONE) || []).map((x) => x.replace(/\s+/g, ' ').trim()).filter((x) => x.replace(/\D/g, '').length >= 8)[0] || '';
    out.push({ email: e, phone: ph, near: near.replace(/\s+/g, ' ').slice(0, 300), src }); }
  return out;
}
function sameCompany(email, dom, company) {   // the company's own address (its domain, or a domain carrying its name)
  const ed = String(email).split('@')[1] || '', base = String(dom || '').split('.')[0], word = (String(company || '').toLowerCase().match(/[a-z0-9]{4,}/) || [''])[0];
  return (dom && (ed === dom || ed.endsWith('.' + dom))) || (base.length >= 4 && ed.includes(base)) || (word && ed.replace(/[^a-z0-9]/g, '').includes(word));
}
export function sortFound(found, c, dom) {   // the person's own address, the sustainability team, investor relations, others
  const parts = String(c.name || '').toLowerCase().replace(/\(.*?\)|,.*$/g, '').split(/\s+/).filter((x) => x.length >= 3);
  const mine = found.filter((f) => sameCompany(f.email, dom, c.company)), seen = new Set(), uniq = mine.filter((f) => !seen.has(f.email) && seen.add(f.email));
  const score = (f) => { const lp = f.email.split('@')[0]; return parts.length && parts.filter((p) => lp.includes(p)).length >= Math.min(2, parts.length) ? 100 : ROLE.test(lp) ? 60 : IR.test(f.email) ? 40 : 10; };
  return uniq.map((f) => ({ ...f, kind: score(f) === 100 ? 'person' : score(f) === 60 ? 'sustainability' : score(f) === 40 ? 'investor relations' : 'general', s: score(f) })).sort((a, b) => b.s - a.s);
}
export async function webSearch(query, purpose) { const r = await runAt('tinyfish', '/free/search', { queryParams: { query, purpose } }, 60000).catch(() => null); return r && r.ok ? ((r.output || {}).results || []) : []; }
export async function webRead(urls, purpose) {
  const r = await runAt('tinyfish', '/free/fetch', { body: { urls: urls.slice(0, 3), purpose, format: 'markdown', per_url_timeout_ms: 90000 } }, 110000).catch(() => null);
  return r && r.ok ? ((r.output || {}).results || []).map((x) => ({ url: x.final_url || x.url, title: x.title || '', text: String(x.text || x.markdown || x.content || '').slice(0, 2500000) })) : [];
}
export async function readPublished(c) {
  const dom = await domainFor(c), purpose = 'Find the published sustainability or investor contact email and phone of this company, and this person\'s own work email if it is published';
  const yr = new Date().getFullYear(), found = [], pages = [];
  const res = (await webSearch(c.company + ' sustainability report ' + (yr - 1) + ' contact email', purpose)).concat(await webSearch('"' + String(c.name).replace(/\(.*?\)|,.*$/g, '').trim() + '" ' + c.company + ' email', purpose));
  res.forEach((x) => { found.push(...contactsIn(x.snippet, { url: x.url, title: x.title })); if (/sustainab|annual.?report|esg|contact/i.test(x.url + ' ' + x.title)) pages.push(x); });
  let sorted = sortFound(found, c, dom);
  if (!sorted.some((f) => f.kind === 'person' || f.kind === 'sustainability') && pages.length) {   // the snippets weren't enough: read the report itself
    const urls = [...new Set(pages.filter((x) => sameCompany('a@' + (String(x.url).split('/')[2] || '').replace(/^www\./, ''), dom, c.company) || /\.pdf($|\?)/i.test(x.url)).map((x) => x.url))].slice(0, 3);
    for (const pg of await webRead(urls, purpose)) found.push(...contactsIn(pg.text, { url: pg.url, title: pg.title }));
    sorted = sortFound(found, c, dom);
  }
  return { at: Date.now(), domain: dom, person: sorted.find((f) => f.kind === 'person') || null, team: sorted.filter((f) => f.kind !== 'person').slice(0, 4).map(({ s, ...f }) => f), searched: res.length };
}
// ---------- 🔍 ESG gap analysis: what the company publishes, against what its country and size require, and how to pitch it ----------
const GAP_RULES = { ...{}, Australia: 'Australia (Corporations Act Ch 2M, AASB S2): Group 1 from FYs beginning 1 Jan 2025 (two of revenue A$500m, assets A$1b, 500 staff, or NGER publishers); Group 2 from 1 Jul 2026 (two of A$200m, A$500m, 250 staff, other NGER reporters, asset owners A$5b+); Group 3 from 1 Jul 2027 (two of A$100m revenue, A$50m assets, 100 staff: the raised thresholds for FYs from 1 Jul 2027; before that A$50m, A$25m, 100). Required: governance, strategy, risks and opportunities, two scenarios (1.5°C and 2.5°C+), transition plan, Scope 1 and 2 (Scope 3 from year 2), targets, directors\' declaration; assurance phased in. Group 3 may state it has no material climate risks.',
  Malaysia: 'Malaysia (NSRF, IFRS S1 and S2 via Bursa Listing Requirements): Group 1 Main Market issuers with market cap RM2b+ from 2025, Group 2 other Main Market issuers from 2026, Group 3 ACE Market from 2027 (large non-listed companies deferred). Transition reliefs: climate first, Scope 3 relief, qualitative scenario analysis allowed. Assurance voluntary; reasonable assurance of Scope 1 and 2 mandatory for Group 1 from periods beginning 1 Jan 2028.',
  Singapore: 'Singapore (SGX, ISSB-based climate disclosures): STI constituents first; non-STI issuers with market cap S$1b+ later; smaller listed issuers from FY2030; limited assurance of Scope 1 and 2 from FY2029 for listed companies; large non-listed companies (revenue S$1b+, assets S$0.5b+) from FY2030.',
  'New Zealand': 'New Zealand (Financial Markets Conduct Act, XRB Aotearoa NZ Climate Standards NZ CS 1 to 3): climate reporting entities (listed issuers over NZ$1b market value or quoted debt from 31 March 2026, up from NZ$60m; growth-market issuers excluded; large banks and insurers; managed investment schemes being removed): smaller listed companies report voluntarily report scenario analysis (1.5°C, 3°C+ and a third), transition plan, Scope 1, 2 and 3, targets; assurance of GHG emissions required.',
  'United Arab Emirates': 'UAE: Federal Decree-Law 11 of 2024 on climate change requires emissions measurement, reporting and reduction plans for public and private entities; SCA and ADX/DFM ESG disclosure guidance for listed companies; Net Zero 2050.' };
function excerpt(t, n) {   // the parts of a long report that speak to ESG reporting
  const KW = /scope\s*[123]|greenhouse|emission|tcfd|issb|ifrs\s*s[12]|aasb\s*s2|nzcs|xrb|nsrf|bursa|gri\b|sasb|cdp|sbti|science[- ]based|net[- ]zero|target|scenario|transition plan|assurance|assured|climate|materiality|sustainability (report|statement)|tnfd|biodiversity|modern slavery|human rights|board|governance/i;
  const paras = String(t || '').split(/\n{2,}/).map((x) => x.trim()).filter((x) => x.length > 40); const out = []; let len = 0;
  paras.slice(0, 12).forEach((x) => { if (len < 2500) { out.push(x.slice(0, 600)); len += Math.min(600, x.length); } });   // the opening: who they are
  for (const x of paras) { if (len > n) break; if (KW.test(x) && !out.includes(x.slice(0, 600))) { out.push(x.slice(0, 900)); len += Math.min(900, x.length); } }
  return out.join('\n\n').slice(0, n);
}
export async function gapFor(id) {
  const c = (await all()).find((x) => x.id === id); if (!c) return { error: 'Not found', code: 404 };
  if (!c.company) return { error: 'Add the company name first.', code: 400 };
  const dom = await domainFor(c).catch(() => ''), yr = new Date().getFullYear(), purpose = 'Read this company\'s ESG, sustainability or annual report to see what it discloses on climate, emissions, targets, standards and assurance';
  const res = (await webSearch(c.company + ' sustainability report ' + (yr - 1), purpose)).concat(await webSearch(c.company + ' annual report ' + (yr - 1) + ' climate emissions', purpose));
  const hostOf = (u) => (String(u || '').split('/')[2] || '').replace(/^www\./, '').toLowerCase(), mine = (u) => dom && (hostOf(u) === dom || hostOf(u).endsWith('.' + dom));
  const pick = []; res.filter((x) => mine(x.url) && /\.pdf($|\?)/i.test(x.url) && /sustainab|esg|annual|climate|impact|tcfd/i.test(x.url + ' ' + x.title)).concat(res.filter((x) => mine(x.url) && /sustainab|esg|climate|annual|investor/i.test(x.url + ' ' + x.title)))
    .forEach((x) => { if (pick.length < 2 && !pick.includes(x.url)) pick.push(x.url); });
  if (dom && pick.length < 3) pick.push('https://' + dom);
  if (!pick.length) res.slice(0, 2).forEach((x) => pick.push(x.url));
  const pages = (await webRead(pick, purpose)).filter((p) => p.text && p.text.length > 200);
  if (!pages.length) return { error: 'Muffy couldn\'t read ' + c.company + '\'s report or website just now. Check the company website on their card, or try again later.', code: 502 };
  const S = await settings();
  const r = await llmJson([{ role: 'system', content: 'You are the ESG analyst of GKH (Global Knowledge House), a consultancy whose product GKH Project Champ prepares ISSB / IFRS S2, AASB S2, NSRF and XRB-ready sustainability statements and reports, carbon accounting (Scope 1, 2, 3), scenario analysis, and assurance-ready evidence. ' +
      'From the documents given (the company\'s own report and website) and the rules for its country, assess its current ESG standing, what it is required to report and by when, and the gaps. Be strictly evidence-based: say what a document shows and cite it by url; when something is not in what you read, say "not found in what we read", never that the company does not do it. ' +
      'Judge its likely reporting group from its listing and size where the documents show them, and say how sure you are. Then say which GKH offer fits the gaps and suggest an email angle: respectful, specific, pointing to one or two real gaps with their deadlines, never alarmist. No em or en dashes. ' +
      'Answer JSON {"summary":"2 or 3 sentences","standing":{"standards":[""],"scope12":"disclosed|partly|not found","scope3":"disclosed|partly|not found","targets":"","scenario_analysis":"","transition_plan":"","assurance":""},"requirements":{"regime":"","likely_group":"","from":"","sure":"high|medium|low","what":""},' +
      '"gaps":[{"gap":"","why":"","deadline":"","source":"url or empty"}],"offer":"which GKH Project Champ service fits","angle":"one-sentence email angle","opening":"a first line for the email that names one real gap politely","sources":["url"],' +
      '"maturity":"report (they publish a sustainability or ESG report) | some (ESG only in an annual report or website) | none (nothing found)","strengths":[{"what":"a specific, genuine achievement or practice worth praising, with its figure if given","source":"url"}],"in_scope":"yes | not yet | no | unsure (are the mandatory rules on them, given their listing and size?)","first_year":"their first mandatory reporting period, if any","questions":["three short, respectful board-level questions that make them feel the gap"]}. 2 to 5 gaps, most pressing first. 1 to 3 strengths, only ones the documents show (none if nothing is found).' },
    { role: 'user', content: JSON.stringify({ company: c.company, country: c.country, website: dom, contact: { name: c.name, title: c.title }, rules_for_country: GAP_RULES[c.country] || REG[c.country] || 'Use the ISSB (IFRS S1 and S2) baseline and any local rules you know for this country; say if unsure.',
      documents: pages.map((p) => ({ url: p.url, title: p.title, text: excerpt(p.text, 14000) })) }) }], { maxTokens: 2600, timeoutMs: 150000, temperature: 0.2 }).catch((e) => ({ error: e.message }));
  if (!r || r.error || !r.data) return { error: 'The AI could not finish the analysis: ' + ((r && r.error) || 'no answer') + '. Try again.', code: 502 };
  const d = r.data, st = d.standing || {}, rq = d.requirements || {}, urls = pages.map((p) => p.url);
  const gap = { at: Date.now(), summary: nodash(str(d.summary, 700)),
    standing: { standards: (Array.isArray(st.standards) ? st.standards : []).map((x) => str(x, 60)).filter(Boolean).slice(0, 10), scope12: str(st.scope12, 40), scope3: str(st.scope3, 40), targets: nodash(str(st.targets, 240)), scenario_analysis: nodash(str(st.scenario_analysis, 240)), transition_plan: nodash(str(st.transition_plan, 240)), assurance: nodash(str(st.assurance, 240)) },
    requirements: { regime: nodash(str(rq.regime, 200)), likely_group: nodash(str(rq.likely_group, 160)), from: str(rq.from, 80), sure: /^(high|medium|low)$/.test(rq.sure) ? rq.sure : 'low', what: nodash(str(rq.what, 500)) },
    gaps: (Array.isArray(d.gaps) ? d.gaps : []).slice(0, 5).map((g) => ({ gap: nodash(str(g && g.gap, 200)), why: nodash(str(g && g.why, 300)), deadline: str(g && g.deadline, 80), source: urls.includes(g && g.source) ? g.source : '' })).filter((g) => g.gap),
    offer: nodash(str(d.offer, 300)), angle: nodash(str(d.angle, 300)), opening: nodash(str(d.opening, 300)), sources: urls,
    maturity: /^report/i.test(d.maturity) ? 'report' : /^some/i.test(d.maturity) ? 'some' : 'none', in_scope: /^yes/i.test(d.in_scope) ? 'yes' : /^not yet/i.test(d.in_scope) ? 'not yet' : /^no/i.test(d.in_scope) ? 'no' : 'unsure', first_year: nodash(str(d.first_year, 120)),
    strengths: (Array.isArray(d.strengths) ? d.strengths : []).slice(0, 3).map((x) => ({ what: nodash(str(x && x.what, 240)), source: urls.includes(x && x.source) ? x.source : '' })).filter((x) => x.what),
    questions: (Array.isArray(d.questions) ? d.questions : []).slice(0, 3).map((q) => nodash(str(q, 240))).filter(Boolean) };
  let out = null; await upd((L) => { const x = L.find((y) => y.id === id); if (!x) return; x.gap = gap; if (gap.angle) x.angle = gap.angle; if (!x.website && dom) x.website = dom; if (x.draft && x.draft.body) x.needDraft = false;
    hist(x, 'ESG gap analysis: ' + gap.gaps.length + ' gap' + (gap.gaps.length === 1 ? '' : 's') + ' from ' + urls.length + ' source' + (urls.length === 1 ? '' : 's') + (gap.gaps[0] ? '; first: ' + gap.gaps[0].gap : '')); out = x; });
  return { contact: out, gap };
}
// ---------- a person you found yourself: paste their LinkedIn link ----------
// Muffy reads the public profile (Monid's free LinkedIn lookup), works out the country, judges the fit and says why, then looks up
// the work email (Monid, then the backups) and reads what the company publishes, and writes the draft if an email turns up.
const PLACES = [['United Arab Emirates', /dubai|abu dhabi|sharjah|\buae\b|emirates/i], ['Malaysia', /malaysia|kuala lumpur|selangor|penang|johor|sarawak|sabah|putrajaya/i], ['Singapore', /singapore/i],
  ['New Zealand', /new zealand|auckland|wellington|christchurch|aotearoa/i], ['Australia', /australia|sydney|melbourne|brisbane|perth|adelaide|canberra|hobart|nsw|victoria|queensland/i]];
export const countryOfPlace = (loc) => { for (const [c, re] of PLACES) if (re.test(String(loc || ''))) return c; return ''; };
export function liUrl(u) { const m = String(u || '').trim().match(/^(?:https?:\/\/)?(?:[a-z]{2,3}\.)?linkedin\.com\/in\/([A-Za-z0-9\-_%]{3,100})/i); return m ? 'https://www.linkedin.com/in/' + m[1].replace(/\/+$/, '') : ''; }
export async function addFromLinkedIn(url, by) {
  const li = liUrl(url); if (!li) return { error: 'Paste a LinkedIn profile link, like https://www.linkedin.com/in/name', code: 400 };
  const have = (await all()).find((x) => keyOf(x) === keyOf({ linkedin: li })); if (have) return { contact: have, already: true };
  const r = await run(EP.profile, { url: li }, 60000).catch((e) => ({ ok: false, error: e.message }));
  if (!r.ok) return { error: r.status === 404 ? 'That LinkedIn profile is private or doesn\'t exist.' : 'Couldn\'t read the profile: ' + (r.error || 'Monid is busy, try again in a minute'), code: 502 };
  const o = (r.output && (r.output.person || r.output)) || {}, exp = Array.isArray(o.experience) ? o.experience[0] || {} : {};
  const p = { name: str(o.name || [o.firstName, o.lastName].filter(Boolean).join(' '), 80), title: str(o.title || exp.title || o.headline, 160), company: str(o.company || exp.company || exp.companyName, 120), location: str(o.location, 120), headline: str(o.headline || o.bio, 400), linkedin: li };
  if (!p.name) return { error: 'The profile came back without a name: add them by hand instead.', code: 502 };
  p.country = countryOfPlace(p.location) || str(p.location.split(',').pop(), 60);
  const S = await settings(), scored = (await analyse([p], S).catch(() => []))[0] || {};
  const c = { id: rid(), created: Date.now(), found: 'manual', source: 'Added from a LinkedIn link', status: 'linkedin', history: [], ...p, fit: scored.fit || 0, why: scored.why || '', angle: scored.angle || '', emailWait: true, emailTries: 0, needDraft: true };
  hist(c, 'Added from their LinkedIn link by ' + str(by, 60) + (c.fit ? ' (fit ' + c.fit + ')' : ''));
  await upd((L) => { L.unshift(c); });
  // the email and what the company publishes, straight away
  const e = await findEmail(c, { manual: true }).catch((x) => ({ error: x.message }));
  const pub = await readPublished(c).catch(() => null);
  let out = null; await upd((L) => { const x = L.find((y) => y.id === c.id); if (!x) return; x.emailTries = 1;
    if (e && e.email) { x.email = e.email; x.emailVerified = !!e.verified; x.emailSource = (e.via || 'Monid') + ' (work email)' + (e.verified ? ', verified' : ''); if (e.domain && !x.website) x.website = e.domain; x.emailWait = false; x.status = 'ready'; hist(x, 'Work email found (' + (e.via || 'Monid') + '): ' + e.email + (e.why ? '. ' + e.why : '')); }
    else { x.emailWait = !(e && e.none); x.nextTry = Date.now() + 3600e3; hist(x, 'Email lookup: ' + ((e && e.error) || 'nothing yet') + '; Muffy tries again in the hourly rounds'); }
    if (pub) usePublished(x, pub); out = x; });
  if (out && out.email && out.needDraft) { const d = await draftFor(out, S).catch(() => null); if (d && d.body) await upd((L) => { const x = L.find((y) => y.id === c.id); if (x) { x.draft = d; x.needDraft = false; hist(x, 'Draft written by Muffy'); out = x; } }); }
  return { contact: out };
}

export async function readFor(id) {   // read one person's company now (the panel button), and use what was found
  const c = (await all()).find((x) => x.id === id); if (!c) return { error: 'Not found', code: 404 };
  const r = await readPublished(c); let out = null; await upd((L) => { const x = L.find((y) => y.id === id); if (x) { usePublished(x, r); out = x; } }); return { contact: out, found: r };
}
function usePublished(x, r) {
  x.readAt = r.at; x.published = { person: r.person, team: r.team, domain: r.domain };
  if (r.person && !x.email) { x.email = r.person.email; x.emailVerified = false; x.emailSource = 'Published: ' + str(r.person.src.title || r.person.src.url, 90); x.emailWait = false; x.nextTry = 0;
    if (x.status === 'linkedin' || x.status === 'new') x.status = 'ready'; if (!x.draft || !x.draft.body) x.needDraft = true; hist(x, 'Work email found in what the company publishes: ' + r.person.email + ' (' + str(r.person.src.url, 140) + ')'); }
  const t = r.team[0]; if (t && t.phone && !x.phone) { x.phone = t.phone; x.phoneSource = 'Published: ' + str(t.src.title || t.src.url, 90); }
  if (t) hist(x, 'Published contact: ' + t.email + (t.phone ? ', tel ' + t.phone : '') + ' (' + t.kind + ', ' + str(t.src.url, 140) + ')');
  else if (!r.person) hist(x, 'Read what ' + (x.company || 'the company') + ' publishes: no contact email printed');
}

export async function lookupEmail(id) {   // the "Find email" button
  const c = (await all()).find((x) => x.id === id); if (!c) return { error: 'Not found', code: 404 };
  const e = await findEmail(c, { manual: true }).catch((x) => ({ error: x.rate ? 'Monid is busy for a moment: try again in a minute' : x.message, retry: true, rate: !!x.rate })); let out = null;
  await upd((L) => { const x = L.find((y) => y.id === id); if (!x) return; if (!e.rate) x.emailTries = (x.emailTries || 0) + 1;
    if (e.email) { x.email = e.email; x.emailVerified = e.verified; x.emailSource = (e.via || 'Monid') + ' (work email)' + (e.verified ? ', verified' : ''); if (e.domain && !x.website) x.website = e.domain; if (x.status === 'linkedin' || x.status === 'new') x.status = 'ready'; hist(x, 'Work email found (' + (e.via || 'Monid') + '): ' + e.email + (e.verified ? ' (verified)' : ' (not verified)') + (e.why ? '. ' + e.why : '')); }
    else { x.emailWait = !!e.retry; hist(x, 'Email lookup: ' + e.error + (e.why ? '. ' + e.why : '')); } out = x; });
  return { contact: out, error: e.email ? undefined : e.error };
}
export async function monidTest() { const r = await run(EP.search, { title: 'Chief Sustainability Officer', location: 'Malaysia', limit: 3 }); return { ok: r.ok, error: r.error, people: r.ok ? people(r.output).length : 0 }; }

// ---------- Muffy: find, read, keep the best, draft ----------
const REG = { Australia: 'mandatory climate reporting under AASB S2 (ASRS) phased in from 2025 for large entities, with Group 2 from July 2026 and Group 3 from July 2027',
  Malaysia: 'Bursa Malaysia\'s enhanced sustainability reporting and the National Sustainability Reporting Framework (ISSB-based) phasing in for Main and ACE Market issuers',
  Singapore: 'SGX climate reporting aligned to ISSB for listed issuers, with large non-listed companies to follow',
  'New Zealand': 'mandatory climate-related disclosures under the Aotearoa New Zealand Climate Standards (XRB) for large listed issuers, banks, insurers and investment managers, with assurance of greenhouse gas emissions now required',
  'United Arab Emirates': 'the UAE climate law requiring emissions measurement and reporting, Net Zero 2050, and ESG disclosure guidance from SCA, ADX and DFM' };
async function analyse(cands, S) {
  const r = await llmJson([{ role: 'system', content: 'You are Muffy, the research agent of GKH (Global Knowledge House), an ESG consultancy whose product GKH Project Champ writes ISSB / IFRS S2-ready sustainability statements and reports, does carbon accounting (Scope 1, 2, 3) and keeps ESG evidence and deadlines in order. ' +
      'For each candidate decide how well they fit an introduction from GKH: the person decides or strongly influences ESG reporting (Chief Sustainability Officer, head of sustainability, CEO, CFO), and their organisation is into ESG and sustainability or faces mandatory reporting. Use only what is given plus general knowledge of the country\'s rules; do not invent facts about the person. ' +
      'Answer JSON {"people":[{"i":0,"fit":0-100,"why":"2 or 3 plain sentences: why reach this person now","angle":"the one Champ benefit to lead with"}]}. No em or en dashes.' },
    { role: 'user', content: JSON.stringify({ rules_by_country: REG, candidates: cands.map((c, i) => ({ i, name: c.name, title: c.title, company: c.company, location: c.location, headline: c.headline, country: c.country })) }) }], { maxTokens: 3000, timeoutMs: 120000 });
  return ((r && r.data && r.data.people) || []).map((x) => ({ ...cands[+x.i], fit: Math.max(0, Math.min(100, +x.fit || 0)), why: nodash(str(x.why, 900)), angle: nodash(str(x.angle, 300)) })).filter((x) => x.name);
}
// your own templates: {first_name} {last_name} {name} {title} {company} {country} {why} {angle} {my_linkedin} are filled in for each person
export function fillTemplate(t, c, S) {
  const nm = String(c.name || '').replace(/\(.*?\)|,.*$/g, '').trim(), parts = nm.split(/\s+/);
  const v = { first_name: parts[0] || '', last_name: parts.slice(1).join(' '), name: nm, title: c.title || '', company: c.company || '', country: c.country || '', why: c.why || '', angle: c.angle || '', my_linkedin: (S && S.linkedin) || '' };
  const f = (x) => String(x || '').replace(/\{\{?\s*([a-z_]+)\s*\}?\}/gi, (m, k) => (v[k.toLowerCase()] != null ? v[k.toLowerCase()] : m));
  return { subject: f(t.subject), body: f(t.body) };
}
export const templateFor = (c, S) => { const T = S.templates || [], id = c.template || S.defaultTemplate || ''; return id === 'none' ? null : T.find((t) => t.id === id) || (c.template ? null : null); };
// 🎯 the client pitch (contacts marked Client): praise what is real, open the next chapter, let them feel the need through questions, picture the outcome,
// a phased roadmap (no promised timeline), certainty in GKH, the in-house objection answered, and a close with two meeting times. Three variations by what they publish, by country.
export function meetingSlots(now = Date.now()) {   // next Tuesday 10 am and Thursday 2 pm (Sydney), at least two days out, skipping the Christmas break
  const syd = (t) => new Date(new Date(t).toLocaleString('en-US', { timeZone: 'Australia/Sydney' })), d = syd(now + 2 * 864e5); d.setHours(0, 0, 0, 0);
  if ((d.getMonth() === 11 && d.getDate() >= 20) || (d.getMonth() === 0 && d.getDate() < 6)) { d.setFullYear(d.getMonth() === 11 ? d.getFullYear() + 1 : d.getFullYear(), 0, 6); }
  const next = (dow) => { const x = new Date(d); while (x.getDay() !== dow) x.setDate(x.getDate() + 1); return x; }, f = (x) => x.toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long' });
  const tue = next(2), thu = next(4); return [f(tue) + ' at 10 am', f(thu < tue ? new Date(thu.getTime() + 7 * 864e5) : thu) + ' at 2 pm'];
}
const PITCH = {
  report: 'VARIATION A (they publish a sustainability or ESG report): open with genuine, specific praise of one or two strengths from "their_strengths" (name the figure), say organisations that have done the hard work are best placed to lead, then "the next chapter".',
  some: 'VARIATION B (ESG appears only in their annual report or website, no standalone report): open with genuine praise of what they already do (from "their_strengths": values, people, community, safety, efficiency), and the idea that they do more than they get credit for: a proper report tells that story to customers, lenders and investors, and the new rules make it timely.',
  unknown: 'VARIATION D (their reports have not been read yet): open with genuine praise of the organisation from what is known ("reason_we_picked_them", their role, what the company is known for); say nothing about what they do or do not report; the next chapter is what the rules (or their customers and lenders) now ask of organisations like theirs.',
  none: 'VARIATION C (nothing on ESG found): open with genuine praise of the business itself from what is known (its growth, reputation, customers, what it is known for), then that the question of climate and sustainability reporting is now arriving for organisations like theirs (rules, customers\' supplier questionnaires, banks), and starting right is far easier than catching up. Never imply they are doing badly.' };
const pitched = (c) => !c.kind || c.kind === 'client' || c.kind === 'prospect';   // partners, vendors, competitors and resellers keep the plain introduction
// 🎆 the New Year season (10 December to 31 January, Sydney time): the pitch opens and closes with a warm New Year wish tied to their plans for the year
export function season(now = Date.now()) { const d = new Date(new Date(now).toLocaleString('en-US', { timeZone: 'Australia/Sydney' })), m = d.getMonth(), day = d.getDate();
  if (m === 11 && day >= 10) return { name: 'New Year', year: d.getFullYear() + 1 }; if (m === 0) return { name: 'New Year', year: d.getFullYear() }; return null; }
export function offerNow(S, now = Date.now()) { if (!S.offer) return null; if (S.offerUntil && Date.parse(S.offerUntil + 'T23:59:59+11:00') < now) return null; return { text: S.offer, until: S.offerUntil ? new Date(S.offerUntil + 'T12:00:00Z').toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' }) : '' }; }
async function clientPitch(c, S, mine) {
  const g = c.gap || {}, maturity = g.maturity || 'unknown', slots = meetingSlots(), ss = season(), deal = offerNow(S), rules = GAP_RULES[c.country] || REG[c.country] || 'Use the ISSB (IFRS S1 and S2) baseline and local rules you know; if unsure, speak of what customers, lenders and investors now ask for.';
  const r = await llmJson([{ role: 'system', content: 'Write a persuasive, consultative email from ' + senderOf(c, S).name + ' (' + (senderOf(c, S).role || 'GKH') + '; GKH is Global Knowledge House, whose CEO and Co-Founder is Sashi Kumar Sivam) to the person given (a client or a prospect). Style: a respected adviser, warm and diplomatic, confident; the straight-line approach done honestly: win attention with genuine, specific praise, build certainty in the offer, GKH and Sashi, let them feel the need through questions, then a clear close. Never attack, never lecture, never alarm; no hype, no invented facts or figures, no prices, no em or en dashes, no "I hope this email finds you well". ' +
      PITCH[maturity] + ' ' +
      'JURISDICTION: follow "rules_for_country" for their country exactly, and "in_scope": if "yes" or "not yet", say when their first mandatory period starts (from "first_year" or the rules) and what is new for them, in plain words; if "no" or "unsure", do not say they are required to report: speak of what customers, lenders, investors and tenders now expect, and of being ready if the rules reach them. Use only the regime and dates that apply to their country. ' +
      'STRUCTURE, with short plain headings: 1) the opening praise; 2) the next chapter: what is new for them (two to four points, from "their_gaps" and the rules), framed as new for everyone; 3) two or three short board-level questions (use "their_questions" if given), then "if you hesitated on even one, you are not alone"; 4) "Picture ..." the outcome a year from now; 5) "How we get you there", the fixed GKH framework: use these four phases with this wording, changing only the words in angle brackets to fit them, and never add weeks, months or an overall timeline (for a large organisation, Scope 3, the international boundary and assurance cannot honestly be promised by a date before scoping): "Phase 1: A readiness review and gap-closure roadmap, building on your existing <their latest report, e.g. ISSB statement, sustainability report, or records> and data." "Phase 2: Scope 1 and 2 made assurance-ready, and Scope 3 screened and built category by category, starting with the most material." "Phase 3: Quantitative scenario analysis, including transition risks, and a transition plan developed with your leadership." "Phase 4: Report, sign-off and support through to <the assurance that applies to them: reasonable assurance, limited assurance, or assurance readiness when none is required yet>." Then exactly: "We move as fast as your data allows, often faster than teams expect, and we agree the pace and scope with you after the readiness review." (for variation C, Phase 1 builds on "your existing records and data"); 6) why GKH: GKH Project Champ puts data, evidence, calculations and report in one place, consultants work side by side with their team, and they are among the leading experts in the field: most hold a PhD or an MBA and have more than 20 years in consulting; built on 25 years of leading major programmes across 16 countries; work at a pace few can match once the data is in, every figure traceable to its source, fees around half of a Big 4 engagement; then, tactfully and in one sentence only (never a sales list or a separate section), mention that through our partner channel we can also support their governance, risk and compliance (GRC), including cybersecurity, so climate, risk and cyber assurance can sit together under one roof; 7) answer the thought "our team could do this in-house" graciously (many can, given time; we bring speed, certainty and a report the directors can sign with confidence); 8) a short recap under a bold heading such as **Why this matters now**, in the confident, persuasive style of a master salesperson who sells by finding the need first: in three to four sentences, restate the need in their own terms (what the coming year asks of them, and what is at stake for the board, investors, lenders, customers and their reputation if it is not ready), then the certainty we bring (a clear phased path, the outcome they can sign with confidence, the support of a team that has done it before), and why acting now is easier than later (only real reasons: their reporting timeline and the time the work takes; no false urgency, no invented scarcity or discounts); make it feel like the natural next step, never pushy; 9) close by asking, warmly and simply, whether they would be available for a call sometime this week or next, and inviting them to suggest a time that suits them (no fixed times, no "which suits you better"). ' +
      (ss ? 'SEASON: it is the ' + ss.name + ' season. Blend the New Year wish smartly with their next reporting chapter. The subject joins the two in one line, for example "A prosperous, bright ' + ss.year + ' for TM: building on a strong first ISSB statement". Right after the salutation, open with one warm sentence that does the same, for example "As you set priorities for ' + ss.year + ', may it be a prosperous, bright year of steady progress for TM and your team, and a fine moment to build on your strong first ISSB statement." (use their company\'s short name and their real standing). Then end with a brief New Year wish before the sign-off; make ' + ss.year + ' the year their reporting leads. ' : '') +
      'NEED AND DEAL: people act when they feel a need or see a great deal. The need comes from the questions and the timing. ' + (deal ? 'The deal is exactly this offer from GKH, stated as written and with its end date, placed just before the close: "' + deal.text + '"' + (deal.until ? ' (until ' + deal.until + ')' : '') + '. Never change it or add another. ' : 'There is no special offer: the value is the deal (a clear phased path at a fast pace, about half Big 4 fees, every figure traceable); never invent a discount, free item, deadline or timeline. ') +
      '400 to 560 words. SALUTATION: begin "Dear <honorific> <first name>," with "honorific" when it is given (Ms, Mr, Dr, Datuk and so on); when it is not, use Dr if the name or title shows a doctorate, Ms or Mr only when the first name makes it clear, otherwise the first name alone. ' +
      'FORMATTING (the email goes out formatted in Outlook): make each short heading bold with **like this**, bold two to four key phrases (a deadline, the phased path, the outcome), put one or two phrases in *italics* (a question or the picture of the future), and mark one key outcome with ==like this== (shown in GKH green). Use the marks sparingly; never format whole sentences of a paragraph. Do not add a signature or an opt-out line (added after). ' +
      (mine.length ? 'Sashi\'s pointers in "my_pointers" win over everything above (except: no prices, no em or en dashes, no invented facts). ' + (c.draft && c.draft.body ? 'Revise "current_draft" to follow them. ' : '') : '') +
      'The LinkedIn note is under 280 characters, warm, no pitch. Answer JSON {"subject":"a subject naming their company and the benefit","body":"","li":""}.' },
    { role: 'user', content: JSON.stringify({ person: { name: c.name, honorific: c.hon || undefined, title: c.title, company: c.company, country: c.country }, variation: maturity, rules_for_country: rules, in_scope: g.in_scope || 'unsure', first_year: g.first_year || undefined,
      their_strengths: (g.strengths || []).map((x) => x.what), their_standing: g.standing, their_gaps: (g.gaps || []).slice(0, 4).map((x) => x.gap + (x.deadline ? ' (' + x.deadline + ')' : '')), their_questions: g.questions, summary: g.summary,
      reason_we_picked_them: c.why, my_pointers: mine.length ? mine : undefined, current_draft: mine.length && c.draft && c.draft.body ? { subject: c.draft.subject, body: c.draft.body } : undefined }) }],
    { maxTokens: 1800, timeoutMs: 120000, temperature: 0.5 }).catch((e) => ({ error: e.message }));
  const d = (r && r.data) || {}; if (!d.body) return { error: 'Muffy could not write the pitch just now: ' + ((r && r.error) || 'no answer') + '. Try again.' };
  return { subject: nodash(str(d.subject, 160)), body: unsign(nodash(String(d.body || '').slice(0, 6000))), li: nodash(str(d.li, 300)), pitch: maturity, slots, season: ss ? ss.name : undefined, offer: deal ? deal.text : undefined };
}
export async function draftFor(c, S, pointers) {   // pointers: Sashi's key points for this draft (with his standing points from Settings)
  S = S || await settings(); const mine = [...(S.pointers || []), ...(pointers || c.pointers || [])].map((x) => str(x, 300)).filter(Boolean);
  const tpl = templateFor(c, S);
  if (tpl && tpl.mode === 'exact') { const f = fillTemplate(tpl, c, S); return { subject: nodash(f.subject || ('Introduction: GKH Project Champ for ' + (c.company || 'your team'))), body: f.body, li: '', template: tpl.name }; }
  if (pitched(c) && !tpl) { const p = await clientPitch(c, S, mine); if (!p.error) return p; }   // 🎯 clients and prospects get the consultative pitch
  const r = await llmJson([{ role: 'system', content: 'Write a first outreach email and a LinkedIn connection note from ' + senderOf(c, S).name + ' (' + (senderOf(c, S).role || 'GKH') + ') to the person given. Plain, warm, specific, under 170 words for the email; no hype, no prices, no em or en dashes, no "I hope this email finds you well". ' +
      'Open with who I am in one line and why I am writing to them specifically (use the reason given). Then two or three concrete things GKH Project Champ does for an organisation like theirs, tied to their reporting rules. ' + (senderOf(c, S).id === 'sashi' ? 'Mention my LinkedIn profile (' + S.linkedin + '). ' : '') + ' End with one clear ask: a 20-minute demo. Do not add a signature or an opt-out line (added after). ' +
      (tpl ? 'Sashi\'s own template is in "my_template": use it as the base, keeping its structure, wording and tone; fill its {placeholders} for this person; personalise only the gaps it leaves, and keep the result close to it. ' : '') +
      (mine.length ? 'Sashi has given key pointers in "my_pointers": follow every one of them closely; where they differ from the guidance above (length, the ask, what to mention, tone), the pointers win, except that there are never prices or em or en dashes. ' + (c.draft && c.draft.body ? 'Revise "current_draft" to follow them; keep what already works. ' : '') : '') +
      'When "their_gaps" is given, build the email around one or two of those real gaps from their own report (with the deadline), politely and specifically, and show how Champ closes them; never alarmist, never lecturing. ' +
      'The LinkedIn note is under 280 characters. Answer JSON {"subject":"","body":"","li":""}.' },
    { role: 'user', content: JSON.stringify({ what_to_say: S.focus, my_template: tpl ? fillTemplate(tpl, c, S) : undefined, my_pointers: mine.length ? mine : undefined, current_draft: mine.length && c.draft && c.draft.body ? { subject: c.draft.subject, body: c.draft.body } : undefined, their_gaps: c.gap && c.gap.gaps && c.gap.gaps.length ? { from_their_own_report: c.gap.gaps.slice(0, 3).map((g) => g.gap + (g.deadline ? ' (' + g.deadline + ')' : '')), suggested_opening: c.gap.opening, offer: c.gap.offer } : undefined, person: { name: c.name, title: c.title, company: c.company, country: c.country }, why_them: c.why, lead_with: c.angle }) }], { maxTokens: 1200, timeoutMs: 90000, temperature: 0.4 });
  const d = (r && r.data) || {}; return { subject: nodash(str(d.subject, 160)), body: nodash(String(d.body || '').slice(0, 4000)), li: nodash(str(d.li, 300)), template: tpl ? tpl.name : undefined };
}
export async function redraft(id, f = {}) {   // Muffy redrafts; your pointers for this person are kept with them, and "keep" adds them to every draft
  const L = await all(), c = L.find((x) => x.id === id); if (!c) return { error: 'Not found', code: 404 };
  const pts = Array.isArray(f.pointers) ? f.pointers.map((x) => str(x, 300)).filter(Boolean).slice(0, 12) : null, S = await settings();
  if (pts && f.keep) { const all2 = [...new Set([...(S.pointers || []), ...pts])].slice(0, 12); await saveSettings({ pointers: all2 }); S.pointers = all2; }
  let cc = c; if (pitched(c) && !c.gap && c.company && env('MONID_API_KEY')) { const ga = await gapFor(id).catch(() => null); if (ga && ga.contact) cc = ga.contact; }   // 🎯 a client's pitch rests on its gap analysis
  const d = await draftFor({ ...cc, pointers: pts || cc.pointers }, S, pts && f.keep ? [] : pts || undefined);
  if (pts) await upd((LL) => { const x = LL.find((y) => y.id === id); if (x) { x.pointers = f.keep ? [] : pts; hist(x, 'Redrafted with your pointers: ' + pts.join('; ').slice(0, 200) + (f.keep ? ' (kept for every draft)' : '')); } });
  return save(id, { draft: d }, 'Muffy');
}
// the email as it would go, for your own mail app (Outlook): to, subject, and the message with your signature, LinkedIn and the opt-out
export async function composeFor(id) {
  const c = (await all()).find((x) => x.id === id); if (!c) return { error: 'Not found', code: 404 };
  if (c.status === 'optout') return { error: 'This person opted out: don\'t email them.', code: 400 };
  const S = await settings(), site = String(process.env.URL || S.site || 'https://gkhpmo.com').replace(/\/+$/, ''), link = site + '/.netlify/functions/crm-optout?c=' + id + '&t=' + await optToken(id);
  const sg = signOf(c, S), text = unsign(String((c.draft || {}).body || '').trim()), optout = 'If you would rather not hear from me again, reply "unsubscribe" or use this link: ' + link;
  const body = plain(text) + '\n\n' + sg.text + (sg.linkedin ? '\n' + sg.linkedin : '') + (S.about ? '\n\nAbout GKH:\n' + aboutLines(S.about).map((l) => '• ' + l).join('\n') : '') + '\n\n' + optout;
  return { to: c.email || '', subject: (c.draft || {}).subject || '', body, kind: c.kind || 'prospect', text, sign: sg.text, linkedin: sg.linkedin, optout: link, about: S.about || '', aboutHtml: S.about ? aboutHtml(S.about) : '', sender: sg.sender.name,
    season: season() ? { name: season().name, year: season().year, img: '/img/email/gkh-seasons-greetings-' + season().year + '.jpg?v=' + SEASON_V } : null, html: mdHtml(text), signHtml: signHtml(sg.text, sg.sender.name, sg.linkedin) };
}
export async function markSent(id, how, by) {   // you sent it yourself (Outlook): Muffy marks it and watches the inbox for the reply
  let out = null; await upd((L) => { const x = L.find((y) => y.id === id); if (!x) return; x.status = 'sent'; x.sentAt = Date.now();
    x.sends = (x.sends || []).concat([{ at: Date.now(), subject: str((x.draft || {}).subject, 200), via: str(how || 'Outlook', 40), by: str(by, 80) }]).slice(-20); hist(x, 'Email sent from ' + str(how || 'Outlook', 40) + ' (marked by ' + str(by, 60) + ')'); out = x; });
  return out ? { contact: out } : { error: 'Not found', code: 404 };
}

// one round: for each country, a search for one of the titles (a different title each day, so the week covers them all; a second
// title when the first gives too few), DeepSeek reads everyone new and keeps the best few per country. Their work emails are looked
// up afterwards, a few at a time (queue below): Monid's free email lookup takes 3 a minute and up to a minute each.
const SUST = /sustainab|esg|climate|carbon|environment/i;
// Monid's free LinkedIn search allows 30 a day per workspace: Champ counts its own searches over the last 24 hours, stops at the first
// "rate limited" answer instead of trying every country again, and rests until Monid says it may search again.
const SEARCH_CAP = 28;
export async function searchRest() { const B = await brain(), now = Date.now(), recent = (B.searches || []).filter((t) => now - t < 864e5);
  const until = Math.max(B.searchRestUntil || 0, recent.length >= SEARCH_CAP ? Math.min(...recent) + 864e5 : 0); return { until: until > now ? until : 0, used: recent.length, cap: SEARCH_CAP }; }
const counted = () => remember((b) => { const now = Date.now(); b.searches = (b.searches || []).filter((t) => now - t < 864e5).concat(now); });
export async function find({ by } = {}) {
  const S = await settings(), per = S.perCountry, day = Math.floor(Date.now() / 864e5);
  const have = new Set((await all()).map(keyOf)), log = [], keep = []; let rest = (await searchRest()).until;
  if (rest) { await kv.set('crm:lastfind', { at: Date.now(), added: 0, log, rest, by }); return { added: 0, log, rest }; }
  const search = async (b) => { if ((await searchRest()).until) { const x = new Error('Monid 429: daily searches used'); x.rate = true; throw x; } await counted(); return run(EP.search, b); };
  countries: for (let ci = 0; ci < S.countries.length; ci++) {
    const country = S.countries[ci], cands = [];
    for (let k = 0; k < 2 && cands.length < per * 2; k++) {
      const title = S.titles[(day + ci + k) % S.titles.length];
      try { let r = await search(SUST.test(title) ? { title, location: country, limit: 10 } : { title, location: country, keywords: 'sustainability', limit: 10 });
        if (!r.ok && r.status === 404 && !SUST.test(title)) r = await search({ title, location: country, limit: 10 });
        if (!r.ok) { log.push(country + ' (' + title + '): ' + (r.status === 404 ? 'nobody' : r.error)); continue; }
        const P = people(r.output).map((p) => ({ ...p, country })), fresh = P.filter((p) => !have.has(keyOf(p)));
        fresh.forEach((p) => { have.add(keyOf(p)); cands.push(p); }); log.push(country + ' (' + title + '): ' + P.length + ' found, ' + fresh.length + ' new');
      } catch (e) { if (e.rate) { rest = (await searchRest()).until || Date.now() + Math.max(60, e.wait || 3600) * 1000; await remember((b) => { b.searchRestUntil = rest; });
          if (cands.length) { const sc = (await analyse(cands, S).catch(() => [])).filter((p) => p.fit >= S.minFit).sort((a, b) => b.fit - a.fit); keep.push(...sc.slice(0, per)); } break countries; }
        log.push(country + ': ' + e.message); }
    }
    if (!cands.length) continue;
    const scored = (await analyse(cands, S).catch((e) => { log.push(country + ': reading ' + e.message); return []; })).filter((p) => p.fit >= S.minFit).sort((a, b) => b.fit - a.fit);
    keep.push(...scored.slice(0, per));
  }
  let added = 0;
  await upd((L) => { keep.forEach((p) => { if (L.some((x) => keyOf(x) === keyOf(p))) return; const c = { id: rid(), created: Date.now(), found: 'muffy', source: 'Monid LinkedIn search', status: 'linkedin', history: [], ...p, emailWait: true, emailTries: 0, needDraft: true };
    hist(c, 'Found by Muffy (fit ' + p.fit + '); work email to look up'); L.unshift(c); added++; }); });
  await kv.set('crm:lastfind', { at: Date.now(), added, log, rest: rest || 0, by }); return { added, log, rest: rest || 0 };
}

// the email queue: people still without an email, a few at a time, spaced for Monid's free limits (3 a minute, about 28 a day here);
// an email found gets its draft; "busy" waits an hour, "none found" stops after the third try. Runs after each find and every hour.
export async function queue({ budgetMs = 9 * 60e3, now = false } = {}) {
  const t0 = Date.now(), today = new Date().toISOString().slice(0, 10), out = { looked: 0, found: 0, drafted: 0, left: 0 };
  let day = (await kv.get('crm:monid-day').catch(() => null)) || {}; if (day.d !== today) day = { d: today, n: 0 };
  let last = 0;
  if (now) await upd((L) => { L.forEach((x) => { if (!x.email && x.emailWait) x.nextTry = 0; }); });   // the button: everyone waiting, now
  const canLook = (c) => !c.email && c.emailWait && (c.emailTries || 0) < 5 && (c.nextTry || 0) <= Date.now(), canRead = (c) => !c.readAt && !!env('MONID_API_KEY') && (out.read || 0) < 12;
  const todo = () => all().then((L) => L.filter((c) => c.status !== 'optout' && (canLook(c) || canRead(c) || (c.needDraft && (c.email || !c.emailWait)))).sort((a, b) => (b.fit || 0) - (a.fit || 0)));
  for (let guard = 0; guard < 40 && Date.now() - t0 < budgetMs - 90e3; guard++) {
    const c = (await todo())[0]; if (!c) break;
    if (!canLook(c) && canRead(c)) {   // what the company publishes: once per person
      const r = await readPublished(c).catch((e) => ({ at: Date.now(), person: null, team: [], error: e.message })); out.read = (out.read || 0) + 1;
      await upd((L) => { const x = L.find((y) => y.id === c.id); if (x) usePublished(x, r); }); if (r.person) { out.found++; out.published = (out.published || 0) + 1; } if (r.team && r.team.length) out.teamFound = (out.teamFound || 0) + 1;
      continue;
    }
    if (canLook(c)) {
      if (day.n >= 28) {   // Monid's free day is used up: the best go to Hunter now, the rest wait for Monid's reset at midnight UTC
        const reset = Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate() + 1) + 5 * 60e3, bud = await canBackup(Math.min(+c.fit || 0, 100), false);
        if (!(bud && (+c.fit || 0) >= 80)) { await upd((L) => { const x = L.find((y) => y.id === c.id); if (x) x.nextTry = reset; }); out.waitMonid = (out.waitMonid || 0) + 1; continue; }
        const e = await findEmail(c, { hunterOnly: true }).catch((x) => ({ error: x.message }));
        await upd((L) => { const x = L.find((y) => y.id === c.id); if (!x) return;
          if (e.email) { x.email = e.email; x.emailVerified = e.verified; x.emailSource = (e.via || 'Backup') + ' (work email)' + (e.verified ? ', verified' : ''); if (e.domain && !x.website) x.website = e.domain; x.emailWait = false; x.nextTry = 0; if (x.status === 'linkedin' || x.status === 'new') x.status = 'ready'; hist(x, 'Work email found (' + (e.via || 'Backup') + '): ' + e.email + (e.verified ? ' (verified)' : ' (not verified)') + (e.why ? '. ' + e.why : '')); }
          else { x.nextTry = reset; hist(x, 'The backups had no email; Monid tries again after its daily reset'); } });
        if (e.email) { out.found++; out.hunter = (out.hunter || 0) + 1; } out.looked++; continue;
      }
      const Bq = await brain(), hunterNow = Bq.monidAvoidUntil > Date.now() && await canBackup(c.fit, false);
      const gap = 21000 - (Date.now() - last); if (last && gap > 0 && !hunterNow) await new Promise((ok) => setTimeout(ok, gap));
      last = Date.now(); day.n++; out.looked++; await kv.set('crm:monid-day', day).catch(() => {});
      let e = await findEmail(c).catch((x) => ({ error: x.message, retry: true, rate: !!x.rate, wait: x.wait, daily: x.daily }));
      if (e.rate && !e.daily) { day.n--; await new Promise((ok) => setTimeout(ok, Math.min(65, (e.wait || 30) + 2) * 1000)); last = Date.now(); continue; }   // 3 a minute: wait, then the same person again
      const limited = !!e.daily;
      await upd((L) => { const x = L.find((y) => y.id === c.id); if (!x) return; x.emailTries = (x.emailTries || 0) + 1;
        if (e.email) { x.email = e.email; x.emailVerified = e.verified; x.emailSource = (e.via || 'Monid') + ' (work email)' + (e.verified ? ', verified' : ''); if (e.domain && !x.website) x.website = e.domain; x.emailWait = false; x.nextTry = 0; if (x.status === 'linkedin' || x.status === 'new') x.status = 'ready'; hist(x, 'Work email found (' + (e.via || 'Monid') + '): ' + e.email + (e.verified ? ' (verified)' : ' (not verified)') + (e.why ? '. ' + e.why : '')); }
        else if (e.retry || limited) { x.nextTry = Date.now() + (limited ? 12 : 1) * 3600e3; x.emailTries = Math.max(0, x.emailTries - (limited ? 1 : 0)); }
        else { if (x.emailTries >= 3 || e.none) { x.emailWait = false; hist(x, 'No work email found: reach them on LinkedIn, or add it by hand'); } else x.nextTry = Date.now() + 3600e3; } });
      if (e.email) { out.found++; out[e.via && e.via !== 'Monid' ? 'hunter' : 'monid'] = (out[e.via && e.via !== 'Monid' ? 'hunter' : 'monid'] || 0) + 1; } if (limited) { out.stopped = 'Monid daily limit'; break; }
      continue;
    }
    const d = await draftFor(c).catch(() => null);
    await upd((L) => { const x = L.find((y) => y.id === c.id); if (!x) return; if (d && d.body) { x.draft = d; hist(x, 'Draft written by Muffy'); } x.needDraft = false; }); if (d) out.drafted++;
  }
  const Bz = await brain(); out.monidAvoided = Bz.monidAvoidUntil > Date.now(); out.hunterLeft = Bz.hunter ? Bz.hunter.left : null;
  out.left = (await todo()).length; await kv.set('crm:lastqueue', { at: Date.now(), ...out }).catch(() => {}); return out;
}

// ---------- brochure: one PDF attached on request ----------
async function brochureInfo() { const b = await kv.get(BRO).catch(() => null); return b && b.name ? { name: b.name, size: b.size || 0, at: b.at } : null; }
export async function setBrochure(name, data) {   // the PDF itself in the file store; its name and size in a small record
  if (!data) { await kv.del(BRO).catch(() => {}); await kv.del(BRO + ':file').catch(() => {}); return { brochure: null }; }
  const m = String(data).match(/^data:application\/pdf;base64,([A-Za-z0-9+/=]+)$/); if (!m) return { error: 'Choose a PDF file.', code: 400 };
  const buf = Buffer.from(m[1], 'base64'); if (buf.length > 4.2e6) return { error: 'The brochure is too large (up to about 4 MB).', code: 413 };
  if (buf.subarray(0, 5).toString('latin1') !== '%PDF-') return { error: 'That file is not a PDF.', code: 400 };
  await kv.putFile(BRO + ':file', buf, { type: 'application/pdf' }); await kv.set(BRO, { name: (str(name, 120) || 'GKH Project Champ').replace(/[\\/:*?"<>|]/g, '') .replace(/(\.pdf)?$/i, '.pdf'), size: buf.length, at: Date.now() });
  return { brochure: await brochureInfo() };
}

// ---------- send, after Sashi has checked the details ----------
async function secret() {   // the opt-out links' key: set once, kept in the store (or CRM_OPTOUT_SECRET)
  if (env('CRM_OPTOUT_SECRET')) return env('CRM_OPTOUT_SECRET');
  let k = await kv.get('crm:secret').catch(() => null); if (k && k.s) return k.s;
  const { randomBytes } = await import('node:crypto'); k = { s: randomBytes(24).toString('hex') }; await kv.set('crm:secret', k); return k.s;
}
export async function optToken(id) { const { createHmac } = await import('node:crypto'); return createHmac('sha256', await secret()).update('optout:' + id).digest('hex').slice(0, 24); }
export async function optOut(id, t) {
  if (!/^C[A-Z0-9]{6,20}$/.test(String(id)) || t !== await optToken(id)) return { error: 'This link is not valid.' };
  let name = ''; await upd((L) => { const c = L.find((x) => x.id === id); if (c && c.status !== 'optout') { c.status = 'optout'; hist(c, 'Opted out by the link in the email'); name = c.name; } }); return { ok: true, name };
}
export async function send(id, f, by) {
  if (!(env('CRM_SMTP_HOST') && env('CRM_SMTP_USER') && env('CRM_SMTP_PASS'))) return { error: 'Add the GKH mailbox settings in Netlify first: CRM_SMTP_HOST, CRM_SMTP_PORT, CRM_SMTP_USER and CRM_SMTP_PASS (from your web host\'s email settings).', code: 400 };
  const L = await all(), c = L.find((x) => x.id === id); if (!c) return { error: 'Not found', code: 404 };
  if (c.status === 'optout') return { error: 'This person opted out: Champ will not email them.', code: 400 };
  const to = str(f.to || c.email, 160).toLowerCase(); if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(to)) return { error: 'Check the email address.', code: 400 };
  const S = await settings(), subject = nodash(str(f.subject || (c.draft || {}).subject, 200)), body = unsign(nodash(String(f.body || (c.draft || {}).body || '').slice(0, 6000))); if (!subject || !body) return { error: 'Write the subject and the email first.', code: 400 };
  const site = String(process.env.URL || S.site || 'https://gkhpmo.com').replace(/\/+$/, ''), link = site + '/.netlify/functions/crm-optout?c=' + id + '&t=' + await optToken(id);
  // 🎆 in the New Year season the picture goes in too (from the site), right under the signature
  const ss = season(); let pic = null; if (ss) { try { const r = await fetch(site + '/img/email/gkh-seasons-greetings-' + ss.year + '.jpg', { signal: AbortSignal.timeout(15000) }); if (r.ok) pic = Buffer.from(await r.arrayBuffer()); } catch (e) { pic = null; } }
  const sg = signOf(c, S), text = plain(body.trim()) + '\n\n' + sg.text + (sg.linkedin ? '\n' + sg.linkedin : '') + (S.about ? '\n\nAbout GKH:\n' + aboutLines(S.about).map((l) => '• ' + l).join('\n') : '') + '\n\nIf you would rather not hear from me again, reply "unsubscribe" or use this link: ' + link;
  const esc = (t) => String(t).replace(/[&<>]/g, (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[x]));
  const html = '<div style="font:14px/1.6 Arial,sans-serif;color:#1f2937">' + mdHtml(body.trim()).split(/\n{2,}/).map((p) => '<p>' + p.replace(/\n/g, '<br>') + '</p>').join('') +
    '<p style="margin-top:18px;line-height:1.45">' + signHtml(sg.text, sg.sender.name, sg.linkedin) + '</p>' +
    (pic ? '<p style="margin:14px 0"><img src="cid:gkhseason" alt="Season\'s Greetings from GKH" width="1200" style="width:100%;max-width:1200px;height:auto;border:0"></p>' : '') +
    (S.about ? aboutHtml(S.about) : '') +
    '<p style="font-size:11px;color:#6b7280;margin-top:22px">If you would rather not hear from me again, reply "unsubscribe" or <a href="' + link + '" style="color:#6b7280">opt out here</a>.</p></div>';
  const attachments = pic ? [{ filename: 'gkh-seasons-greetings.jpg', content: pic, contentType: 'image/jpeg', cid: 'gkhseason' }] : []; if (f.brochure) { const b = await kv.get(BRO).catch(() => null), fl = b && await kv.getFile(BRO + ':file').catch(() => null); if (fl && fl.buf) attachments.push({ filename: b.name, content: fl.buf, contentType: 'application/pdf' }); }
  const nm = (await import('nodemailer')).default, port = +env('CRM_SMTP_PORT') || 465;
  const tr = nm.createTransport({ host: env('CRM_SMTP_HOST'), port, secure: port === 465, auth: { user: env('CRM_SMTP_USER'), pass: env('CRM_SMTP_PASS') }, connectionTimeout: 20000, greetingTimeout: 20000, socketTimeout: 30000 });
  const from = '"' + (env('CRM_FROM_NAME') || S.fromName) + '" <' + (env('CRM_FROM') || env('CRM_SMTP_USER')) + '>';
  let info; try { info = await tr.sendMail({ from, to, subject, text, html, attachments, headers: { 'List-Unsubscribe': '<' + link + '>, <mailto:' + (env('CRM_FROM') || env('CRM_SMTP_USER')) + '?subject=unsubscribe>', 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } }); }
  catch (e) { await upd((LL) => { const x = LL.find((y) => y.id === id); if (x) hist(x, 'Send failed: ' + e.message); }); return { error: 'The mail server refused: ' + str(e.message, 200), code: 502 }; }
  let out = null; await upd((LL) => { const x = LL.find((y) => y.id === id); if (!x) return; x.email = to; x.status = 'sent'; x.sentAt = Date.now(); x.msgIds = (x.msgIds || []).concat([str(info.messageId, 200)]).slice(-10);
    x.sends = (x.sends || []).concat([{ at: Date.now(), subject, brochure: attachments.some((a) => a.contentType === 'application/pdf'), by: str(by, 80) }]).slice(-20); hist(x, 'Email sent: “' + subject + '”' + (attachments.some((a) => a.contentType === 'application/pdf') ? ' with the brochure' : '')); out = x; });
  return { contact: out, accepted: info.accepted, rejected: info.rejected };
}

// ---------- the inbox: replies, bounces and opt-outs ----------
export function classify(m, contacts) {   // m: { from, subject, inReplyTo, references, text }
  const from = String(m.from || '').toLowerCase(), subj = String(m.subject || ''), txt = String(m.text || '').slice(0, 20000);
  if (/mailer-daemon|postmaster|mail delivery/i.test(from) || /undeliver|delivery status notification|returned mail|delivery has failed|failure notice|could not be delivered/i.test(subj)) {
    const c = contacts.find((x) => x.email && new RegExp('\\b' + x.email.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i').test(txt));
    return c ? { id: c.id, status: 'bounced', note: 'The email bounced: ' + str(subj, 120) } : null; }
  const refs = String(m.inReplyTo || '') + ' ' + String(m.references || '');
  const c = contacts.find((x) => (x.email && from.indexOf(x.email) >= 0) || (x.msgIds || []).some((id) => id && refs.indexOf(id) >= 0)); if (!c) return null;
  const first = txt.split(/\n\s*(on .{5,80} wrote:|-----original message|from:)/i)[0];
  if (/\b(unsubscribe|remove me|opt.?out|do not (contact|email)|stop emailing)\b/i.test(subj + ' ' + first)) return { id: c.id, status: 'optout', note: 'Asked not to be contacted: “' + str(subj, 100) + '”' };
  if (/out of (the )?office|automatic reply|auto.?reply|on leave/i.test(subj)) return { id: c.id, note: 'Automatic reply: ' + str(subj, 120) };
  return { id: c.id, status: 'replied', note: 'Replied: “' + str(subj, 120) + '”', excerpt: str(first.replace(/\s+/g, ' '), 400) };
}
export async function sync() {
  const host = env('CRM_IMAP_HOST') || env('CRM_SMTP_HOST'), user = env('CRM_IMAP_USER') || env('CRM_SMTP_USER'), pass = env('CRM_IMAP_PASS') || env('CRM_SMTP_PASS');
  if (!host || !user || !pass) return { error: 'Add the mailbox settings in Netlify (CRM_IMAP_HOST, or the SMTP ones) to read replies.', code: 400 };
  const L = (await all()).filter((c) => c.sentAt); if (!L.length) { await kv.set('crm:lastsync', { at: Date.now(), seen: 0, changes: 0 }); return { seen: 0, changes: 0 }; }
  const since = new Date(Math.min(...L.map((c) => c.sentAt)) - 864e5), { ImapFlow } = await import('imapflow'), { simpleParser } = await import('mailparser').catch(() => ({ simpleParser: null }));
  const cl = new ImapFlow({ host, port: +env('CRM_IMAP_PORT') || 993, secure: (+env('CRM_IMAP_PORT') || 993) === 993, auth: { user, pass }, logger: false, socketTimeout: 60000 });
  const found = []; let seen = 0;
  await cl.connect(); const lock = await cl.getMailboxLock('INBOX');
  try { for await (const msg of cl.fetch({ since }, { envelope: true, source: true }, { uid: true })) { seen++; if (seen > 400) break;
      const env0 = msg.envelope || {}, raw = msg.source ? msg.source.toString('utf8') : '', head = raw.split(/\r?\n\r?\n/)[0] || '';
      let text = raw.slice(head.length, head.length + 30000); if (simpleParser) { try { const p = await simpleParser(msg.source); text = (p.text || '') + '\n' + String(raw.match(/Final-Recipient:[^\n]+|Original-Recipient:[^\n]+/gi) || []).slice(0, 400); } catch (e) { /* the raw text then */ } }
      const r = classify({ from: ((env0.from || [])[0] || {}).address || '', subject: env0.subject || '', inReplyTo: env0.inReplyTo || '', references: (head.match(/^References:(.*(\r?\n[ \t].*)*)/mi) || [])[1] || '', text: text + '\n' + raw.slice(0, 2000) }, L);
      if (r) found.push({ ...r, at: env0.date ? +new Date(env0.date) : Date.now(), uid: msg.uid }); } }
  finally { lock.release(); await cl.logout().catch(() => {}); }
  let changes = 0; const RANK = { sent: 1, replied: 3, bounced: 2, optout: 9, meeting: 5, customer: 6 };
  await upd((LL) => { found.forEach((r) => { const c = LL.find((x) => x.id === r.id); if (!c) return; const key = 'uid:' + r.uid; if ((c.seenMail || []).includes(key)) return; c.seenMail = (c.seenMail || []).concat([key]).slice(-60);
    hist(c, r.note); if (r.excerpt) c.lastReply = { at: r.at, text: r.excerpt }; if (r.status === 'replied') c.repliedAt = c.repliedAt || r.at;
    if (r.status && (RANK[r.status] || 0) >= (RANK[c.status] || 0) && !(c.status === 'meeting' || c.status === 'customer') || r.status === 'optout') { c.status = r.status; } changes++; }); });
  await kv.set('crm:lastsync', { at: Date.now(), seen, changes }); return { seen, changes };
}
