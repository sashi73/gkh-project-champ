// 🧭 The Control registers of an ESG report: 👥 Stakeholders, 🧩 RAID log and 📘 Lessons learned.
//  The same idea as a project's registers, shaped for sustainability reporting: stakeholder groups with their interest,
//  influence and the material topics they raise (GRI 2-29); risks, assumptions, issues and dependencies against the report's
//  sections; lessons from each reporting cycle. Kept apart from the report (esgctl:<id>), so a register never clashes with the form.
//  A RAID item with an owner and a date shows in that person's 🎯 Today (myday.mjs reads them with forOwner).
import * as kv from './kv.mjs';

const MAX = 400;
const idOf = (id) => String(id || '').replace(/[^A-Z0-9]/gi, '').slice(0, 24);
const str = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, n);
const ymd = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? v : '');
const pick = (v, L, d) => (L.includes(v) ? v : d);
const int15 = (v, d) => { const n = Math.round(Number(v)); return n >= 1 && n <= 5 ? n : d; };
const key = (id) => 'esgctl:' + id;

export const KINDS = ['stk', 'raid', 'lessons', 'con'];
// 🧑‍💼 consultants: the people doing the work internally, and the parts of the report each one covers
export const CON_AREAS = { env: 'Environmental', soc: 'Social', gov: 'Governance', avoid: 'Carbon avoidance and credits', scope3: 'Scope 3', setup: 'Setup', vault: 'Sustainability Vault (evidence)', qa: 'QA (quality assurance)' };
export const GROUPS = ['Investors and shareholders', 'Lenders and insurers', 'Board and executives', 'Employees and unions', 'Customers', 'Suppliers and contractors',
  'Communities', 'Indigenous peoples', 'Regulators and government', 'NGOs and civil society', 'Industry bodies', 'Rating agencies and assurers', 'Media', 'Other'];
export const METHODS = ['Survey', 'Interview', 'Workshop', 'Meeting', 'AGM or investor call', 'Site visit', 'Grievance channel', 'Newsletter', 'Other'];
export const AREAS = ['org', 'material', 'carbon', 'scope3', 'resources', 'climate', 'workforce', 'rights', 'community', 'board', 'ethics', 'certs', 'avoid', 'credits', 'pricing', 'statement', 'report', 'other'];
export const STATUS = { R: ['Open', 'Closed'], A: ['Unchecked', 'Holds', 'Does not hold'], I: ['Open', 'In progress', 'Resolved'], D: ['Waiting', 'At risk', 'Delivered'] };
export const CATS = ['Data collection', 'Emission factors', 'Scope 3 and suppliers', 'Materiality', 'Stakeholder engagement', 'Assurance', 'Disclosure and standards', 'Targets and transition plan', 'Governance', 'Systems and tools', 'Timeline', 'Other'];
const HML = ['High', 'Medium', 'Low'];

// one clean item of each kind (unknown fields dropped, lengths capped)
function clean(kind, b, old) {
  const base = { id: str(old && old.id, 24) || kind[0] + Date.now().toString(36) + Math.random().toString(36).slice(2, 5) };
  if (kind === 'stk') {
    const name = str(b.name, 120); if (!name) return { error: 'Type the stakeholder\'s name or group first.' };
    return { ...base, name, group: pick(b.group, GROUPS, 'Other'), role: str(b.role, 120), raci: pick(b.raci, ['R', 'A', 'C', 'I'], 'I'), interest: pick(b.interest, HML, 'Medium'), influence: pick(b.influence, HML, 'Medium'),
      how: pick(b.how, METHODS, ''), topics: str(b.topics, 400), last: ymd(b.last), next: ymd(b.next), email: str(b.email, 120), phone: str(b.phone, 40), note: str(b.note, 800), src: pick(b.src || (old && old.src), ['', 'org'], '') };   // src 'org': the Sponsor kept in step with the Organisation tab
  }
  if (kind === 'con') {
    const name = str(b.name, 120); if (!name) return { error: 'Type the consultant\'s name first.' };
    const phone = str(b.phone, 40).replace(/^\+\s+/, '+').replace(/\s+/g, ' ');   /* "+ 61 4…" → "+61 4…" */ if (phone && !/^\+\d{1,4}[\d\s-]{4,20}$/.test(phone)) return { error: 'Give the phone number with its country code, e.g. +61 412 345 678.' };
    const email = str(b.email, 160); if (!email) return { error: 'Add ' + name + '\'s email: it is how they sign in and receive Bumi\'s sticky notes.' }; if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: 'That email address does not look right.' };
    return { ...base, name, interest: pick(b.interest, HML, 'High'), influence: pick(b.influence, HML, 'High'), kind: b.kind === 'Contractor' ? 'Contractor' : 'Consultant', role: str(b.role, 120), areas: [...new Set((Array.isArray(b.areas) ? b.areas : []).filter((a) => CON_AREAS[a]))], email, phone };
  }
  if (kind === 'raid') {
    const type = pick(b.type, ['R', 'A', 'I', 'D'], 'R'), title = str(b.title, 200); if (!title) return { error: 'Give the item a short title first.' };
    return { ...base, type, title, detail: str(b.detail, 1200), area: pick(b.area, AREAS, 'other'), owner: str(b.owner, 120), p: int15(b.p, 3), i: int15(b.i, 3), impact: pick(b.impact, HML, 'Medium'),
      priority: pick(b.priority, ['Critical', 'High', 'Medium', 'Low'], 'Medium'), status: pick(b.status, STATUS[type], STATUS[type][0]), date: ymd(b.date), action: str(b.action, 1200), note: str(b.note || (old && old.note), 24) };   // note: the sticky note it came from
  }
  const what = str(b.what, 1200); if (!what) return { error: 'Write what happened first.' };
  return { ...base, title: str(b.title, 200), source: pick(b.source, ['', 'ai', 'library'], ''), ref: str(b.ref, 60), from: str(b.from, 160), kind: pick(b.kind, ['To improve', 'Went well'], 'To improve'), cat: pick(b.cat, CATS, 'Other'), area: pick(b.area, AREAS, 'other'), what, cause: str(b.cause, 1200), next: str(b.next, 1200),
    owner: str(b.owner, 120), date: ymd(b.date), status: pick(b.status, ['Captured', 'Actioned'], 'Captured') };
}

// 🚦 the same rules as a project's RAID log
export function rag(x, td) {
  const t = x.type;
  if (t === 'R') { if (x.status === 'Closed') return 'grey'; const s = (x.p || 3) * (x.i || 3); return s >= 15 ? 'red' : s >= 8 || (x.date && x.date < td) ? 'amber' : 'green'; }
  if (t === 'A') { if (x.status === 'Does not hold') return 'red'; if (x.status === 'Holds') return 'green'; return x.date && x.date < td ? (x.impact === 'High' ? 'red' : 'amber') : x.impact === 'High' ? 'amber' : 'green'; }
  if (t === 'I') { if (x.status === 'Resolved') return 'grey'; if (x.date && x.date < td) return 'red'; return x.priority === 'Critical' || x.priority === 'High' ? 'red' : x.priority === 'Medium' ? 'amber' : 'green'; }
  if (x.status === 'Delivered') return 'grey'; if (x.status === 'At risk' || (x.date && x.date < td)) return 'red'; return 'green';
}
export const isOpen = (x) => !['Closed', 'Holds', 'Resolved', 'Delivered'].includes(x.status);

const empty = () => ({ stk: [], raid: [], lessons: [], con: [], rev: 0 });
async function entity(id) { return id ? kv.get('esg:' + id) : null; }

export async function get(id) {
  id = idOf(id); if (!(await entity(id))) return { error: 'This reporting entity was not found', code: 404 };
  return { ...empty(), ...((await kv.get(key(id))) || {}) };
}

// add or change one item (by id); a missing id adds it
export async function save(id, kind, item, by) {
  id = idOf(id); if (!KINDS.includes(kind)) return { error: 'Which register?', code: 400 };
  if (!(await entity(id))) return { error: 'This reporting entity was not found', code: 404 };
  item = item || {}; let err = null, saved = null;
  const r = await kv.update(key(id), (x) => {
    err = null; saved = null; x[kind] = x[kind] || [];
    const i = item.id ? x[kind].findIndex((q) => q.id === item.id) : -1;
    if (item.id && i < 0) { err = { error: 'That item is not there any more: it may have been deleted.', code: 404 }; return x; }
    if (i < 0 && x[kind].length >= MAX) { err = { error: 'This register is full (' + MAX + ' items): delete some first.', code: 409 }; return x; }
    const c = clean(kind, item, i >= 0 ? x[kind][i] : null); if (c.error) { err = { ...c, code: 400 }; return x; }
    c.by = i >= 0 ? x[kind][i].by : str(by, 80); c.at = i >= 0 ? x[kind][i].at : Date.now(); if (i >= 0) { c.editedAt = Date.now(); c.editedBy = str(by, 80); }
    if (i >= 0) x[kind][i] = c; else x[kind].push(c);
    x.rev = (x.rev || 0) + 1; saved = c; return x;
  }, empty);
  return err || { item: saved, reg: { ...empty(), ...r } };
}

// 🤝 the organisation's report contact is the Sponsor in the stakeholder list: added once, then kept in step with the Organisation tab
export async function syncSponsor(id, o, by) {
  id = idOf(id); o = o || {}; const name = str(o.contact, 120); if (!name) return null;
  let done = null;
  await kv.update(key(id), (x) => {
    done = null; x.stk = x.stk || [];
    const i = x.stk.findIndex((q) => q.src === 'org'), old = i >= 0 ? x.stk[i] : null;
    const want = { name, role: 'Sponsor' + (o.contactRole ? ': ' + str(o.contactRole, 100) : ''), email: str(o.contactEmail, 120), phone: str(o.contactPhone || o.phone, 40) };
    if (old && old.name === want.name && old.role === want.role && old.email === want.email && old.phone === want.phone) return x;   // nothing changed
    if (!old && x.stk.length >= MAX) return x;
    const c = clean('stk', { group: 'Board and executives', raci: 'A', interest: 'High', influence: 'High', topics: 'The sustainability report', ...(old || {}), ...want, src: 'org' }, old);
    if (c.error) return x;
    c.by = old ? old.by : str(by, 80); c.at = old ? old.at : Date.now(); if (old) { c.editedAt = Date.now(); c.editedBy = str(by, 80); }
    if (old) x.stk[i] = c; else x.stk.push(c);
    x.rev = (x.rev || 0) + 1; done = c; return x;
  }, empty);
  return done;
}

// 🧑‍💼 many consultants at once, into one report's list or every report's: matched by email (else name), so a person is updated, never doubled
export async function conMerge(id, people, by) {
  id = idOf(id); if (!(await entity(id))) return { error: 'This reporting entity was not found', code: 404 };
  const C = []; for (const p of (Array.isArray(people) ? people : []).slice(0, 60)) { const c = clean('con', p || {}, null); if (c.error) return { error: (p && p.name ? p.name + ': ' : '') + c.error, code: 400 }; C.push(c); }
  let added = 0, updated = 0;
  const r = await kv.update(key(id), (x) => {
    added = 0; updated = 0; x.con = x.con || [];
    for (const c of C) {
      const em = c.email.toLowerCase(), i = x.con.findIndex((y) => (em && String(y.email || '').toLowerCase() === em) || String(y.name || '').toLowerCase() === c.name.toLowerCase());
      if (i >= 0) { x.con[i] = { ...x.con[i], ...c, id: x.con[i].id, by: x.con[i].by, at: x.con[i].at, editedAt: Date.now(), editedBy: str(by, 80) }; updated++; }
      else if (x.con.length < MAX) { x.con.push({ ...c, by: str(by, 80), at: Date.now() }); added++; }
    }
    x.rev = (x.rev || 0) + 1; return x;
  }, empty);
  return { added, updated, reg: { ...empty(), ...r } };
}

export async function remove(id, kind, iid) {
  id = idOf(id); if (!KINDS.includes(kind)) return { error: 'Which register?', code: 400 };
  if (!(await entity(id))) return { error: 'This reporting entity was not found', code: 404 };
  let gone = null;
  const r = await kv.update(key(id), (x) => { gone = null; x[kind] = x[kind] || []; const i = x[kind].findIndex((q) => q.id === iid); if (i >= 0) { gone = x[kind][i]; x[kind].splice(i, 1); x.rev = (x.rev || 0) + 1; } return x; }, empty);
  return gone ? { ok: true, item: gone, reg: { ...empty(), ...r } } : { error: 'That item is not there any more.', code: 404 };
}

// RAID items still open, with an owner and a date, from every ESG report (for 🎯 Today)
export async function forOwner(isMine) {
  const idx = (await kv.get('esg-index')) || { ents: {} }, ids = Object.keys(idx.ents || {}), out = [];
  for (let i = 0; i < ids.length; i += 200) {   // every report, read 200 at a time
    const b = ids.slice(i, i + 200), all = await kv.getMany(b.map(key));
    b.forEach((id, k) => { ((all[k] || {}).raid || []).forEach((x) => { if (isOpen(x) && x.date && x.owner && isMine(x.owner)) out.push({ esg: id, entity: (idx.ents[id] || {}).name || 'ESG report', item: x }); }); });
  }
  return out;
}

// 📚 the lessons library: lessons from every other ESG report, the ones closest to this report first (same industry, country, words)
const WORDS = (t) => new Set(String(t || '').toLowerCase().match(/[a-z]{4,}/g) || []);
export async function library(id, q, limit = 60) {
  id = idOf(id); const idx = (await kv.get('esg-index')) || { ents: {} }, me = (idx.ents || {})[id] || {}, ids = Object.keys(idx.ents || {}).filter((x) => x !== id), out = [];
  const meE = id ? await entity(id) : null, ind = ((meE && meE.org) || {}).industry || '', cty = ((meE && meE.org) || {}).country || '', qw = WORDS(q);
  for (let i = 0; i < ids.length; i += 200) {
    const b = ids.slice(i, i + 200), all = await kv.getMany(b.map(key)), ents = await kv.getMany(b.map((x) => 'esg:' + x));
    b.forEach((rid, k) => { const o = ((ents[k] || {}).org) || {}; ((all[k] || {}).lessons || []).forEach((l) => {
      const text = [l.title, l.what, l.cause, l.next, l.cat].join(' '), w = WORDS(text); let score = (o.industry && o.industry === ind ? 3 : 0) + (o.country && o.country === cty ? 2 : 0) + (l.status === 'Actioned' ? 1 : 0) + (l.next ? 1 : 0);
      if (qw.size) { let hit = 0; qw.forEach((x) => { if (w.has(x) || text.toLowerCase().indexOf(x) >= 0) hit++; }); if (!hit) return; score += hit * 3; }
      out.push({ rid, iid: l.id, company: o.name || (idx.ents[rid] || {}).name || 'ESG report', industry: o.industry || '', country: o.country || '', year: o.year || '', kind: l.kind, cat: l.cat, area: l.area, title: l.title || '', what: l.what, cause: l.cause, next: l.next, score }); }); });
  }
  out.sort((a, b) => b.score - a.score); return { lessons: out.slice(0, Math.max(1, Math.min(200, limit))), total: out.length, me: me.name || '' };
}
