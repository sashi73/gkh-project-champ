// 🔗 Client form: a private link through which a client fills in its own ESG data (the ESG & Sustainability panel's questions,
//   the Sustainability vault's monthly figures, achievements and evidence files), no account needed.
//   On Submit everything goes straight into the console: the answers into the ESG report, the months into the vault, the files
//   into the vault's folders. Where the console already held a different value, the client's value goes in and the old one is
//   kept on the request ("replaced"), so a consultant can put it back with one click.
//   Storage: cform:<ESG entity id> = { list: [request] }; cftok:<sha256 of the link token> = { eid, id } (the token itself is never kept).
import * as kv from './kv.mjs';
import * as E from './esg.mjs';
import * as SV from './esg-vault.mjs';
import { createHash, randomBytes } from 'node:crypto';
import { sendEmail } from './shared.mjs';

const str = (s, n = 300) => String(s ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, n);
const num = (v) => { if (v === '' || v == null) return null; const n = Number(String(v).replace(/[, ]/g, '')); return Number.isFinite(n) ? n : null; };
const uid = () => 'CF' + Date.now().toString(36).toUpperCase() + randomBytes(2).toString('hex').toUpperCase();
const hash = (t) => createHash('sha256').update(String(t)).digest('hex');
const idOk = (id) => String(id || '').replace(/[^A-Z0-9]/gi, '').slice(0, 24);
const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const empty = (v) => v == null || v === '' || (Array.isArray(v) && !v.length);

// the questions: every field of the panel except the emission-factor settings, which are the consultant's choice
const INTERNAL = (sec, k) => (sec === 'carbon' && k === 'fset') || ((sec === 'carbon' || sec === 'scope3') && /^f[A-Z]/.test(k));
export const PARTS = () => E.SECTIONS.map((s) => ({ id: s.id, title: s.title })).concat([{ id: 'vault', title: 'Monthly figures (Sustainability vault)' }, { id: 'achieve', title: 'Achievements this year' }, { id: 'docs', title: 'Evidence files' }]);
function questions(parts) {
  return E.SECTIONS.filter((s) => parts.includes(s.id)).map((s) => ({ id: s.id, title: s.title, fields: s.fields.filter(([k]) => !INTERNAL(s.id, k)).map(([k, label, t, opts, hint]) => ({ id: s.id + '.' + k, label, type: t, unit: typeof opts === 'string' ? opts : t === 'p' ? '%' : '', options: Array.isArray(opts) ? opts : null, hint: str(hint, 300) })) }));
}
const FIELDS = () => { const m = new Map(); E.SECTIONS.forEach((s) => s.fields.forEach(([k, label, t, opts]) => { if (!INTERNAL(s.id, k)) m.set(s.id + '.' + k, { sec: s.id, k, label, t, opts }); })); return m; };
function cleanVal(f, v) {
  if (v == null || v === '') return null;
  if (f.t === 'n' || f.t === 'p') { const n = num(v); return n == null ? null : f.t === 'p' ? Math.max(0, Math.min(100, n)) : n; }
  if (f.t === 's' || f.t === 'y') return Array.isArray(f.opts) && f.opts.includes(v) ? v : null;
  if (f.t === 'd') return /^\d{4}-\d{2}-\d{2}$/.test(String(v)) ? String(v) : null;
  return str(v, f.t === 'l' ? 3000 : 400) || null;
}
// the 12 months of the chosen year, from the vault's first month of the financial year
function monthsOf(fy, fyStart) { const out = []; let y = fyStart <= 1 ? fy : fy - 1, m = fyStart <= 1 ? 1 : fyStart; for (let i = 0; i < 12; i++) { out.push(y + '-' + String(m).padStart(2, '0')); m++; if (m > 12) { m = 1; y++; } } return out; }

async function listOf(eid) { return (await kv.get('cform:' + eid)) || { list: [] }; }
const pub = (r) => ({ id: r.id, label: r.label, email: r.email, due: r.due || '', emails: (r.emails || []).slice(-10), parts: r.parts, fy: r.fy, status: r.status, created: r.created, by: r.by, saved: r.saved || null, submitted: r.submitted || null, contact: r.contact || {},
  applied: r.applied || null, live: r.live || {}, people: r.people || {}, done: Object.keys(r.done || {}), submittedBy: r.submittedBy || null, replaced: (r.replaced || []).map((x, i) => ({ ...x, i })).filter((x) => !x.restored), returnMsg: r.returnMsg || '', note: r.note || '', progress: progress(r) });
function progress(r) { const n = Object.keys(r.answers || {}).length + Object.keys(r.monthly || {}).length + (r.achieve || []).length + (r.docs || []).length; return n; }
async function newToken(eid, id) { const t = randomBytes(24).toString('base64url'), h = hash(t); await kv.set('cftok:' + h, { eid, id }); return { t, h }; }

// ---------- the console's side ----------
export async function list(eid) { eid = idOk(eid); const e = await E.get(eid); if (!e) return { error: 'This reporting entity was not found', code: 404 }; return { requests: (await listOf(eid)).list.map(pub), parts: PARTS() }; }
export async function create(eid, body, by) {
  eid = idOk(eid); const e = await E.get(eid); if (!e) return { error: 'This reporting entity was not found', code: 404 };
  if (!str((e.org || {}).name)) return { error: 'Give the organisation a name first: the vault is filed under it.', code: 400 };
  const label = str(body.label, 120) || 'Sustainability team', all = PARTS().map((p) => p.id), parts = (Array.isArray(body.parts) ? body.parts : all).filter((p) => all.includes(p));
  if (!parts.length) return { error: 'Choose at least one part for the client to fill in.', code: 400 };
  const yr = Number(String(body.fy || (e.org || {}).year || '').replace(/\D/g, '').slice(0, 4)) || new Date().getFullYear(), id = uid(), { t, h } = await newToken(eid, id);
  const due = /^\d{4}-\d{2}-\d{2}$/.test(String(body.due || '')) ? body.due : '';
  const r = { id, label, email: str(body.email, 300), due, parts, fy: yr, note: str(body.note, 800), status: 'sent', created: Date.now(), by: str(by, 80), tok: h, vk: SV.keyOf((e.org || {}).name), answers: {}, monthly: {}, achieve: [], docs: [] };
  let err = null;
  await kv.update('cform:' + eid, (x) => { x = x || { list: [] }; if (x.list.length >= 30) { err = { error: 'This report has 30 client links: delete old ones first.', code: 400 }; return x; } x.list.unshift(r); return x; }, { list: [] });
  if (err) { await kv.del('cftok:' + h).catch(() => {}); return err; }
  return { request: pub(r), token: t };
}
export async function relink(eid, id) {
  eid = idOk(eid); let old = null, found = false; const { t, h } = await newToken(eid, id);
  await kv.update('cform:' + eid, (x) => { x = x || { list: [] }; const r = x.list.find((y) => y.id === id); found = !!r; if (r) { old = r.tok; r.tok = h; } return x; }, { list: [] });
  if (!found) { await kv.del('cftok:' + h).catch(() => {}); return { error: 'That link is no longer there.', code: 404 }; }
  if (old) await kv.del('cftok:' + old).catch(() => {});
  return { token: t };
}
export async function remove(eid, id) {
  eid = idOk(eid); let tok = null;
  await kv.update('cform:' + eid, (x) => { x = x || { list: [] }; const r = x.list.find((y) => y.id === id); if (r) tok = r.tok; x.list = x.list.filter((y) => y.id !== id); return x; }, { list: [] });
  if (tok) await kv.del('cftok:' + tok).catch(() => {});
  return { ok: true };   // what was already pulled into the console stays there
}
export async function reopen(eid, id, msg, by) {
  eid = idOk(eid); let out = null;
  await kv.update('cform:' + eid, (x) => { x = x || { list: [] }; const r = x.list.find((y) => y.id === id); if (r && r.status === 'submitted') { r.status = 'returned'; r.returnMsg = str(msg, 800) || 'Please check and complete your answers.'; r.returnedBy = str(by, 80); r.returnedAt = Date.now(); out = r; } return x; }, { list: [] });
  return out ? { request: pub(out) } : { error: 'Only a submitted form can be reopened.', code: 409 };
}
// 📅 change the due date or the email on file
export async function setDue(eid, id, body) {
  eid = idOk(eid); let out = null; const due = /^\d{4}-\d{2}-\d{2}$/.test(String(body.due || '')) ? body.due : '';
  await kv.update('cform:' + eid, (x) => { x = x || { list: [] }; const r = x.list.find((y) => y.id === id); if (r) { r.due = due; if (body.email != null) r.email = str(body.email, 300); out = r; } return x; }, { list: [] });
  return out ? { request: pub(out) } : { error: 'That link is no longer there.', code: 404 };
}
// ✉ email the link (or a reminder). The link itself is never stored, so the email carries the one just made in the console,
//  or a new one (the earlier link then stops working: the console says so before sending).
const fmtDue = (d) => (d ? new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '');
const escH = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export async function email(eid, id, body, by, origin) {
  eid = idOk(eid); const e = await E.get(eid); if (!e) return { error: 'This reporting entity was not found', code: 404 };
  const L = await listOf(eid), r = L.list.find((y) => y.id === id); if (!r) return { error: 'That link is no longer there.', code: 404 };
  const to = String(body.to || '').split(/[,;\s]+/).map((x) => x.trim()).filter(Boolean).slice(0, 10);
  if (!to.length || to.some((x) => !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x))) return { error: 'Type one or more email addresses, separated by commas.', code: 400 };
  const subject = str(body.subject, 200), msg = str(body.message, 6000); if (!subject || !msg) return { error: 'Write a subject and a message.', code: 400 };
  const site = /^https:\/\/[a-z0-9.-]+$/i.test(String(origin || '')) || /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(String(origin || '')) ? origin : '';
  if (!site) return { error: 'The link address could not be worked out. Reload the console and try again.', code: 400 };
  // a new link is only put in place once the email has gone: if sending fails, the link already copied keeps working
  let tok = String(body.token || ''), nh = null; if (!(tok && /^[A-Za-z0-9_-]{30,40}$/.test(tok) && hash(tok) === r.tok)) { const n = await newToken(eid, id); tok = n.t; nh = n.h; }
  const url = site + '/client.html#t=' + tok, org = (e.org || {}).name || 'your organisation', due = /^\d{4}-\d{2}-\d{2}$/.test(String(body.due || '')) ? body.due : r.due || '';
  const aLink = '<a href="' + escH(url) + '" style="color:#0f7a5c;font-weight:bold">' + escH(url) + '</a>';
  const html = '<div style="font:15px/1.6 Arial,sans-serif;color:#16302a;max-width:620px">' + escH(msg).split(/\n{2,}/).map((p) => '<p style="margin:0 0 14px">' + p.replace(/\n/g, '<br>').split('{link}').join(aLink) + '</p>').join('') +
    '<p style="margin:22px 0"><a href="' + escH(url) + '" style="background:#0f7a5c;color:#fff;text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:8px;display:inline-block">Open the ESG data form</a></p>' +
    (due ? '<p style="margin:0 0 14px;background:#fff6e0;border:1px solid #f1d58a;border-radius:8px;padding:10px 12px"><b>Please submit by ' + escH(fmtDue(due)) + '.</b></p>' : '') +
    '<p style="margin:0 0 6px;font-size:13px;color:#5d6f69">If the button does not work, copy this address into your browser:<br>' + escH(url) + '</p><p style="font-size:13px;color:#5d6f69">This link is private to ' + escH(org) + '. Anyone with it can fill in the form, so share it only with colleagues who are helping.</p></div>';
  const text = msg.split('{link}').join(url) + '\n\nOpen the ESG data form: ' + url + (due ? '\n\nPlease submit by ' + fmtDue(due) + '.' : '') + '\n\nThis link is private to ' + org + '. Share it only with colleagues who are helping.';
  // ✉ manual: the person sends it from their own email app (no Resend needed); Champ only gives the final text, with the link in it
  const sent = body.manual ? { ok: true } : await sendEmail({ to: to.join(','), subject, html, text });
  if (!sent || !sent.ok) { if (nh) await kv.del('cftok:' + nh).catch(() => {}); }
  if (!sent || !sent.ok) return { error: (sent && sent.reason) || 'The email could not be sent', code: sent && sent.skipped ? 400 : 502, notSetUp: !!(sent && sent.skipped) };
  let out = null, oldTok = null;
  await kv.update('cform:' + eid, (x) => { x = x || { list: [] }; const q = x.list.find((y) => y.id === id); if (q && nh) { oldTok = q.tok; q.tok = nh; } if (q) { q.emails = (q.emails || []).concat([{ at: Date.now(), to: to.join(', '), by: str(by, 80), kind: body.kind === 'reminder' ? 'reminder' : 'request', subject, manual: !!body.manual }]).slice(-30); if (due) q.due = due; if (!q.email) q.email = to.join(', '); out = q; } return x; }, { list: [] });
  if (oldTok && oldTok !== nh) await kv.del('cftok:' + oldTok).catch(() => {});
  return { request: out ? pub(out) : null, sent: to.length, token: tok, manual: !!body.manual, to: to.join(','), subject, text };
}
// ↩ put back the value the console had before the client's answer replaced it
export async function restore(eid, id, idx, by) {
  eid = idOk(eid); const L = await listOf(eid), r = L.list.find((y) => y.id === id); if (!r) return { error: 'That link is no longer there.', code: 404 };
  const x = (r.replaced || [])[Number(idx)]; if (!x || x.restored) return { error: 'Already put back.', code: 409 };
  if (x.kind === 'field') { const e = await E.get(eid); if (!e) return { error: 'This reporting entity was not found', code: 404 }; const [sec, k] = x.id.split('.');
    const s = await E.save(eid, { patch: { [sec]: { ...(e[sec] || {}), [k]: x.ours } }, source: 'put back after the client form' }, by); if (s && s.error) return s; }
  else { const key = SV.keyOf(x.key); const s = await SV.saveData(key, { set: [{ metric: x.metric, period: x.period, value: x.ours, source: x.oursSource || 'Manual', note: 'Put back after the client form' }] }, by); if (s && s.error) return s; }
  await kv.update('cform:' + eid, (y) => { y = y || { list: [] }; const q = y.list.find((z) => z.id === id); if (q && q.replaced && q.replaced[Number(idx)]) q.replaced[Number(idx)].restored = Date.now(); return y; }, { list: [] });
  return { ok: true };
}

// ---------- the client's side (the public form, through the private link) ----------
async function byToken(t) {
  t = String(t || ''); if (!/^[A-Za-z0-9_-]{30,40}$/.test(t)) return null;
  const h = hash(t), ix = await kv.get('cftok:' + h); if (!ix) return null;
  const L = await listOf(ix.eid), r = L.list.find((y) => y.id === ix.id && y.tok === h); return r ? { eid: ix.eid, r } : null;
}
const vkOf = (r, o) => r.vk || SV.keyOf((o || {}).name);   // 🔒 the vault a link reaches: fixed when staff made the link
async function view(eid, r) {
  const e = (await E.get(eid)) || {}, o = e.org || {}, key = vkOf(r, o), v = key ? await SV.get(key) : null, fyStart = (v && v.fyStart) || (o.from ? Number(o.from.slice(5, 7)) || 1 : 1), months = monthsOf(r.fy, fyStart);
  const Q = questions(r.parts), cur = {}; Q.forEach((s) => s.fields.forEach((f) => { const [sec, k] = f.id.split('.'), val = (e[sec] || {})[k]; if (!empty(val)) cur[f.id] = val; }));
  const recs = {}; ((v && v.records) || []).forEach((x) => { if (months.includes(x.period)) recs[x.metric + '|' + x.period] = x.value; });
  return { org: o.name || '', consultant: 'GKH Global Knowledge House', label: r.label, note: r.note || '', status: r.status, returnMsg: r.status === 'returned' ? r.returnMsg : '', fy: r.fy, parts: r.parts,
    due: r.due || '', sections: Q, current: cur, answers: r.answers || {}, contact: r.contact || {}, saved: r.saved || null, submitted: r.submitted || null,
    vault: r.parts.includes('vault') ? { months, metrics: SV.METRICS.map((m) => ({ id: m[0], label: m[1], unit: m[2], how: m[3], cat: m[4], help: (SV.METRIC_HELP || {})[m[0]] || '' })), current: recs, currency: o.currency || '' } : null,
    monthly: r.monthly || {}, achieve: r.achieve || [], whoBy: r.whoBy || {}, done: r.done || {}, live: r.live || {}, people: r.people || {}, pillars: E.ACH_PILLARS, docs: (r.docs || []).map((d) => ({ id: d.id, name: d.name, folder: d.folder, by: d.by || '' })), folders: SV.FOLDERS, applied: r.applied || null };
}
export async function formGet(t) { const f = await byToken(t); if (!f) return { error: 'This link is not valid any more. Ask your consultant for a new one.', code: 404 }; return view(f.eid, f.r); }

const cleanAch = (L, parts) => !parts.includes('achieve') ? [] : (Array.isArray(L) ? L : []).slice(0, 20).map((x) => ({ pillar: E.ACH_PILLARS.some((p) => p[0] === (x || {}).pillar) ? x.pillar : 'C', what: str((x || {}).what, 160), result: str((x || {}).result, 400) })).filter((x) => x.what);

// Saves are per field: each browser sends only what that person changed ({ id: value }, null clears), with the value it saw before,
//  so several departments can work on one link at once without wiping each other's answers. Each answer keeps who gave it and when.
export async function formSave(t, body) {
  const f = await byToken(t); if (!f) return { error: 'This link is not valid any more. Ask your consultant for a new one.', code: 404 };
  const submit = body.submit === true, w = body.who || {}, who = { n: str(w.name, 60), d: str(w.dept, 60) }, c = body.contact || {}, contact = { name: str(c.name, 80), role: str(c.role, 80), email: str(c.email, 120), phone: str(c.phone, 40) };
  if (submit && (!contact.name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(contact.email))) return { error: 'Please give your name and email so your consultant can reach you about these figures.', code: 422 };
  if (submit && body.confirm !== true) return { error: 'Please tick the box to confirm the information is correct.', code: 422 };
  const F = FIELDS(), okM = new Set(SV.METRICS.map((x) => x[0])), ch = body.changes || {}, was = body.was || {};
  let err = null, out = null; const overwrote = [];
  await kv.update('cform:' + f.eid, (x) => { x = x || { list: [] }; const r = x.list.find((y) => y.id === f.r.id && y.tok === f.r.tok); err = null; overwrote.length = 0;
    if (!r) { err = { error: 'This link was withdrawn by your consultant.', code: 404 }; return x; }
    if (r.status === 'submitted') { err = { error: 'This form is submitted and already in your consultant\'s system. They can reopen it if something needs changing.', code: 409 }; return x; }
    r.answers = r.answers || {}; r.monthly = r.monthly || {}; r.whoBy = r.whoBy || {}; r.done = r.done || {}; const stamp = { ...who, at: Date.now() };
    const note = (key, cur) => { if (Object.prototype.hasOwnProperty.call(was, key) && !same(was[key], cur) && r.whoBy[key] && r.whoBy[key].n !== who.n) overwrote.push({ id: key, by: r.whoBy[key].n, theirs: cur }); };
    Object.keys(ch.answers || {}).slice(0, 400).forEach((id) => { const fd = F.get(id); if (!fd || !r.parts.includes(fd.sec)) return; const v = cleanVal(fd, ch.answers[id]); note(id, r.answers[id]); if (v == null) delete r.answers[id]; else r.answers[id] = v; r.whoBy[id] = stamp; });
    if (r.parts.includes('vault')) Object.keys(ch.monthly || {}).slice(0, 400).forEach((k) => { const [metric, period] = k.split('|'); if (!okM.has(metric) || !/^\d{4}-(0[1-9]|1[0-2])$/.test(period || '')) return; const v = num(ch.monthly[k]); note(k, r.monthly[k]); if (v == null) delete r.monthly[k]; else r.monthly[k] = v; r.whoBy[k] = stamp; });
    if (Array.isArray(ch.achieve)) { r.achieve = cleanAch(ch.achieve, r.parts); r.whoBy.achieve = stamp; }
    Object.keys(ch.done || {}).forEach((sec) => { if (!r.parts.includes(sec)) return; if (ch.done[sec]) r.done[sec] = stamp; else delete r.done[sec]; });
    if (who.n) { r.people = r.people || {}; r.people[who.n] = { d: who.d, at: Date.now() }; r.lastWho = who; }
    if (contact.name || contact.email) r.contact = contact; r.saved = Date.now();
    if (submit) { r.status = 'submitted'; r.submitted = Date.now(); r.submittedBy = { ...who, n: contact.name || who.n }; r.returnMsg = ''; } else if (r.status === 'sent') r.status = 'draft';
    out = r; return x; }, { list: [] });
  if (err) return err;
  // ⚡ live: a part ticked done goes into the console at once; a change to a part already done goes in at once too. Submit pulls in everything.
  if (submit) { const a = await apply(f.eid, out.id).catch((e) => ({ error: e.message })); if (a && a.error) console.log('client form apply: ' + a.error); }
  else { const secOf = (k) => (k.includes('|') ? 'vault' : (FIELDS().get(k) || {}).sec), live = new Set(Object.keys(ch.done || {}).filter((p) => ch.done[p] && out.parts.includes(p)));
    Object.keys(ch.answers || {}).concat(Object.keys(ch.monthly || {})).forEach((k) => { const p = secOf(k); if (p && (out.done || {})[p]) live.add(p); });
    if (Array.isArray(ch.achieve) && (out.done || {}).achieve) live.add('achieve');
    if (live.size) { const a = await apply(f.eid, out.id, [...live]).catch((e) => ({ error: e.message })); if (a && a.error) console.log('client form live apply: ' + a.error); } }
  const v = await view(f.eid, (await listOf(f.eid)).list.find((y) => y.id === out.id) || out);
  return { ...v, overwrote };
}

// 📎 an evidence file, straight into the vault (folder and month chosen by the client), tagged as from the client form
export async function formUpload(t, body) {
  const f = await byToken(t); if (!f) return { error: 'This link is not valid any more. Ask your consultant for a new one.', code: 404 };
  if (!f.r.parts.includes('docs')) return { error: 'This link does not take files.', code: 400 };
  if (f.r.status === 'submitted') return { error: 'This form is submitted. Your consultant can reopen it.', code: 409 };
  if ((f.r.docs || []).length >= 40) return { error: 'This form holds at most 40 files.', code: 400 };
  const e = await E.get(f.eid), o = (e && e.org) || {}, key = vkOf(f.r, o); if (!key) return { error: 'Your consultant has not set up the organisation yet.', code: 400 };
  if (!(await SV.get(key))) await SV.open(key, o.name, 'Client form');
  if (body.urlOnly) return SV.uploadUrl({ key, name: body.name });
  const period = /^\d{4}-(0[1-9]|1[0-2])$/.test(String(body.period || '')) ? body.period : (monthsOf(f.r.fy, 1)[11]);
  const who = str(((body.who || {}).name) || ((f.r.contact || {}).name) || f.r.label, 80) + (((body.who || {}).dept) ? ' (' + str(body.who.dept, 60) + ')' : '');
  const d = await SV.addDoc({}, { key, period, folder: body.folder, name: body.name, type: body.type, size: body.size, r2Key: body.r2Key, file: body.file, tags: [o.name, 'From the client form', f.r.label].filter(Boolean), note: 'Uploaded by ' + who + ' through the client form', reportId: f.eid }, 'Client: ' + who);
  if (d.error) return d;
  await kv.update('cform:' + f.eid, (x) => { x = x || { list: [] }; const r = x.list.find((y) => y.id === f.r.id); if (r) { r.docs = (r.docs || []).concat([{ id: d.doc.id, name: d.doc.name, folder: d.doc.folder, at: Date.now(), by: who }]); r.saved = Date.now(); if (r.status === 'sent') r.status = 'draft'; } return x; }, { list: [] });
  return { doc: { id: d.doc.id, name: d.doc.name, folder: d.doc.folder } };
}

// ⬇ Submit pulls everything into the console at once: answers into the ESG report (one save, logged with who submitted),
//   months into the vault, achievements into the register. A different value already there is replaced and kept on the request.
export async function apply(eid, id, only) {   // only: the parts to pull in (a part marked done); none: everything (Submit)
  const want = (p) => !only || only.includes(p);
  const L = await listOf(eid), r = L.list.find((y) => y.id === id); if (!r) return { error: 'That link is no longer there.' };
  const e = await E.get(eid); if (!e) return { error: 'This reporting entity was not found' };
  const F = FIELDS(), patch = {}, replaced = [], who = str((only && r.lastWho && r.lastWho.n) || ((r.contact || {}).name) || r.label, 80), ppl = Object.keys(r.people || {}).map((n) => n + (r.people[n].d ? ' (' + r.people[n].d + ')' : '')),
    whoLine = who + (only ? (r.lastWho && r.lastWho.d ? ' (' + r.lastWho.d + ')' : '') : ((r.contact || {}).role ? ', ' + r.contact.role : '') + (ppl.length > 1 ? '; answers from ' + ppl.join(', ') : ''));
  let nF = 0, nM = 0, nA = 0;
  Object.keys(r.answers || {}).forEach((fid) => { const f = F.get(fid); if (!f || !want(f.sec)) return; const v = r.answers[fid], cur = (e[f.sec] || {})[f.k];
    if (same(cur, v)) return; if (!empty(cur) && !same(cur, (r.last || {})[fid])) replaced.push({ kind: 'field', id: fid, label: f.label, ours: cur, theirs: v });
    patch[f.sec] = patch[f.sec] || { ...(e[f.sec] || {}) }; patch[f.sec][f.k] = v; nF++; });
  const had = new Set((e.achieve || []).map((x) => String(x.what || '').toLowerCase())), add = want('achieve') ? (r.achieve || []).filter((x) => !had.has(x.what.toLowerCase())) : [];
  if (add.length) { patch.achieve = (e.achieve || []).concat(add.map((x) => ({ pillar: x.pillar, what: x.what, result: x.result, status: 'Done', when: (e.org || {}).year || String(r.fy), story: '', photos: [] }))); nA = add.length; }
  if (Object.keys(patch).length) { const s = await E.save(eid, { patch, source: 'the client form, ' + (only ? 'part marked done (' + only.map((p) => (PARTS().find((x) => x.id === p) || {}).title || p).join(', ') + ') by ' : 'submitted by ') + whoLine }, 'Client: ' + who); if (s && s.error) return s; }
  // the months: into the vault, as imported from the client form
  const o = (await E.get(eid)).org || {}, key = vkOf(r, e.org);   // the vault from before this form's answers were applied
  if (key && want('vault') && Object.keys(r.monthly || {}).length) {
    if (!(await SV.get(key))) await SV.open(key, o.name, 'Client form');
    const v = await SV.get(key), byK = {}; ((v && v.records) || []).forEach((x) => { byK[x.metric + '|' + x.period] = x; });
    const set = [];
    Object.keys(r.monthly).forEach((k) => { const [metric, period] = k.split('|'), val = r.monthly[k], cur = byK[k]; if (cur && Number(cur.value) === Number(val)) return;
      if (cur && !/client form/i.test(cur.note || '')) replaced.push({ kind: 'month', key, metric, period, label: ((SV.METRICS.find((m) => m[0] === metric) || [])[1] || metric) + ', ' + period, ours: cur.value, oursSource: cur.source, theirs: val });
      set.push({ metric, period, value: val, source: 'Import', note: 'Client form: ' + who }); });
    for (let i = 0; i < set.length; i += 500) { const s = await SV.saveData(key, { set: set.slice(i, i + 500) }, 'Client: ' + who); if (s && s.error) return s; }
    nM = set.length;
    // the vault's months are logged on the report too, so the change log shows every part the client sent
    if (nM) await E.save(eid, { patch: {}, source: 'the client form: ' + nM + ' monthly figure' + (nM === 1 ? '' : 's') + ' into the Sustainability vault, ' + (only ? 'part marked done by ' : 'submitted by ') + whoLine }, 'Client: ' + who).catch(() => {});
  }
  const applied = { at: Date.now(), by: whoLine, fields: nF, months: nM, achievements: nA, files: (r.docs || []).length, replaced: replaced.length };
  const doneLast = {}; Object.keys(r.answers || {}).forEach((k) => { const f = F.get(k); if (f && want(f.sec)) doneLast[k] = r.answers[k]; });
  await kv.update('cform:' + eid, (x) => { x = x || { list: [] }; const q = x.list.find((y) => y.id === id); if (q) { if (only) { q.live = q.live || {}; only.forEach((p) => { q.live[p] = { at: Date.now(), by: whoLine, fields: nF, months: nM, achievements: nA }; }); } else q.applied = applied; q.last = { ...(q.last || {}), ...doneLast }; q.replaced = (q.replaced || []).concat(replaced).slice(-200); } return x; }, { list: [] });
  return applied;
}
