// 🧠 Ask AI on an ESG report (the Ask AI tile, like a project's): the questions and answers kept for the whole team, and the
//  documents the AI reads (policies, audit letters, invoices, permits…). The answer itself is written by esg.mjs ask().
//  esgask:<id> = { log: [{ q, a, sources, followups, raid, stakeholders, by, at }], docs: [{ id, name, kind, pages, chars, by, at }] }
//  esgaskdoc:<id>:<doc> = { text }   (read in the browser; at most 10 documents, 300,000 characters each)
import * as kv from './kv.mjs';

const idOf = (id) => String(id || '').replace(/[^A-Z0-9]/gi, '').slice(0, 24);
const str = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').slice(0, n);
const key = (id) => 'esgask:' + id;
const empty = () => ({ log: [], docs: [] });
const KINDS = ['Policy', 'Audit or assurance', 'Invoice or bill', 'Permit or licence', 'Certificate', 'Report', 'Contract', 'Other'];
const MAXLOG = 60, MAXDOCS = 10, MAXTEXT = 300000;

async function entity(id) { return id ? kv.get('esg:' + id) : null; }
export async function get(id) { id = idOf(id); if (!(await entity(id))) return { error: 'This reporting entity was not found', code: 404 }; const x = { ...empty(), ...((await kv.get(key(id))) || {}) }; return { log: x.log, docs: x.docs, kinds: KINDS }; }

export async function addLog(id, e) {
  id = idOf(id); await kv.update(key(id), (x) => { x.log = (x.log || []).concat([e]).slice(-MAXLOG); return x; }, empty);
}
export async function clear(id, keep) {
  id = idOf(id); if (!(await entity(id))) return { error: 'This reporting entity was not found', code: 404 };
  const k = Math.max(0, Math.min(10, Number(keep) || 0)); let n = 0;
  const x = await kv.update(key(id), (y) => { n = (y.log || []).length; y.log = k ? (y.log || []).slice(-k) : []; return y; }, empty);
  return { log: x.log, cleared: Math.max(0, n - (x.log || []).length) };
}
export async function docAdd(id, b, by) {
  id = idOf(id); if (!(await entity(id))) return { error: 'This reporting entity was not found', code: 404 };
  const name = str(b.name, 140).trim(), text = str(b.text, MAXTEXT + 1); if (!name) return { error: 'The document has no name.', code: 400 };
  if (text.replace(/\[page \d+\]/g, '').trim().length < 20) return { error: 'No text was found in “' + name + '”. If it is a scanned PDF, save it as a text PDF or Word file first.', code: 400 };
  const doc = { id: 'D' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 5).toUpperCase(), name, kind: KINDS.includes(b.kind) ? b.kind : 'Other', pages: Math.max(0, Math.min(5000, Number(b.pages) || 0)), chars: Math.min(text.length, MAXTEXT), by: str(by, 80), at: Date.now() };
  await kv.set('esgaskdoc:' + id + ':' + doc.id, { text: text.slice(0, MAXTEXT) });   // the text first: the list never names a document whose text is missing
  let err = null;
  try { await kv.update(key(id), (x) => { err = null; x.docs = x.docs || []; if (x.docs.length >= MAXDOCS) { err = { error: 'Up to ' + MAXDOCS + ' documents: delete one first.', code: 409 }; return x; } x.docs.push(doc); return x; }, empty); }
  catch (e) { await kv.del('esgaskdoc:' + id + ':' + doc.id).catch(() => {}); throw e; }
  if (err) { await kv.del('esgaskdoc:' + id + ':' + doc.id).catch(() => {}); return err; }
  return { doc, truncated: text.length > MAXTEXT };
}
export async function docDel(id, did) {
  id = idOf(id); did = String(did || '').replace(/[^A-Z0-9]/gi, '');
  let found = false; await kv.update(key(id), (x) => { const n = (x.docs || []).length; x.docs = (x.docs || []).filter((d) => d.id !== did); found = x.docs.length < n; return x; }, empty);
  await kv.del('esgaskdoc:' + id + ':' + did).catch(() => {});
  return found ? { ok: true } : { error: 'That document is not there any more.', code: 404 };
}
// the parts of the documents that bear on the question (simple word overlap; up to about 12,000 characters)
export async function excerpts(id, q) {
  id = idOf(id); const x = (await kv.get(key(id))) || {}, docs = x.docs || []; if (!docs.length) return [];
  const words = new Set(String(q || '').toLowerCase().match(/[a-z0-9]{4,}/g) || []), chunks = [];
  const texts = await kv.getMany(docs.map((d) => 'esgaskdoc:' + id + ':' + d.id));
  docs.forEach((d, k) => { const t = ((texts[k] || {}).text) || ''; for (let i = 0; i < t.length; i += 1500) { const c = t.slice(i, i + 1600), lc = c.toLowerCase(); let s = 0; words.forEach((w) => { if (lc.indexOf(w) >= 0) s++; }); chunks.push({ doc: d.name, kind: d.kind, i, s, c }); } });
  chunks.sort((a, b) => b.s - a.s || a.i - b.i);
  const out = []; let n = 0; for (const c of chunks) { if (n > 12000) break; if (c.s === 0 && out.length >= 2) break; out.push({ document: c.doc, kind: c.kind, text: c.c }); n += c.c.length; }
  return out;
}
export async function remove(id) { id = idOf(id); const x = (await kv.get(key(id))) || {}; for (const d of x.docs || []) await kv.del('esgaskdoc:' + id + ':' + d.id).catch(() => {}); await kv.del(key(id)).catch(() => {}); }
