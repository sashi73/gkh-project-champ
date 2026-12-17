// GKH Project Champ: 💼 the LinkedIn library (Admin › LinkedIn library, the owner only).
// Every LinkedIn post and article GKH writes (ESG Radar's daily post, the Week in ESG article, and any post Sashi pastes in) is kept
// in Champ's store: Netlify Blobs, or Postgres when Champ runs on its database, and so in the nightly database backup too.
// The library is a research corpus: searchable, with what was published and how it did, and exported as JSONL to study what works
// and to refine Champ's own writing model later.
//   li:index        { list: [ summary ] }   newest first
//   li:post:<id>    the whole post
// Agents add posts through /.netlify/functions/agent-hook { action: "post", ... } with their agent key; a repeat of the same edition updates it.
import { createHash } from 'node:crypto';
import * as kv from './kv.mjs';

const IDX = 'li:index', MAX = 5000;
const str = (v, n = 300) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, n);
const num = (v) => { if (v === '' || v == null) return null; const n = Number(String(v).replace(/[, ]/g, '')); return Number.isFinite(n) && n >= 0 ? Math.round(n) : null; };
const ymd = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? v : '');
const url = (v) => { const t = str(v, 600); return /^https?:\/\//i.test(t) ? t : ''; };
export const KINDS = ['Post', 'Article', 'Comment'];
export const STATUS = ['Draft', 'Published', 'Not used'];

export function clean(f) {
  f = f && typeof f === 'object' ? f : {};
  const text = String(f.text || '').replace(/\r\n/g, '\n').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, 60000);
  const tags = (Array.isArray(f.hashtags) ? f.hashtags : String(f.hashtags || '').split(/[\s,]+/)).map((t) => str(t, 60).replace(/^#?/, '#')).filter((t) => t.length > 1).slice(0, 30);
  if (!tags.length) (text.match(/#[\p{L}\p{N}_]+/gu) || []).slice(0, 30).forEach((t) => { if (!tags.includes(t)) tags.push(t); });
  const m = f.metrics || {};
  return { agent: str(f.agent, 40).replace(/[^\w-]/g, '') || 'manual', kind: KINDS.includes(f.kind) ? f.kind : /article/i.test(f.kind || '') ? 'Article' : 'Post', date: ymd(f.date) || new Date().toISOString().slice(0, 10),
    edition: str(f.edition, 40), title: str(f.title, 200), text, hashtags: tags, topics: (Array.isArray(f.topics) ? f.topics : String(f.topics || '').split(/,\s*/)).map((t) => str(t, 60)).filter(Boolean).slice(0, 12),
    sources: (Array.isArray(f.sources) ? f.sources : []).slice(0, 30).map((s) => (typeof s === 'string' ? { title: '', url: url(s) } : { title: str((s || {}).title, 200), url: url((s || {}).url) })).filter((s) => s.url || s.title),
    card: url(f.card), url: url(f.url), status: STATUS.includes(f.status) ? f.status : f.published ? 'Published' : 'Draft', lang: str(f.lang, 10) || 'en', notes: str(f.notes, 2000),
    metrics: { impressions: num(m.impressions), reactions: num(m.reactions), comments: num(m.comments), reposts: num(m.reposts) } };
}
const summary = (p) => ({ id: p.id, at: p.at, updated: p.updated, date: p.date, agent: p.agent, kind: p.kind, edition: p.edition, title: p.title || p.text.split('\n')[0].slice(0, 120), status: p.status, chars: p.text.length, tags: p.hashtags.slice(0, 6), url: p.url, reactions: p.metrics.reactions });
// the same edition from the same agent (or the very same text) is one post, updated rather than added twice
const keyOf = (p) => (p.edition ? 'e:' + p.agent + ':' + p.kind + ':' + p.edition : 't:' + createHash('sha256').update(p.text).digest('hex').slice(0, 24));

export async function add(f, by) {
  const p = clean(f); if (p.text.length < 20) return { error: 'A post needs its text (at least 20 characters)', code: 400 };
  const k = keyOf(p), now = Date.now(); let id = '', isNew = false;
  await kv.update(IDX, (x) => { x = x && Array.isArray(x.list) ? x : { list: [] }; const have = x.list.find((s) => s.key === k || (f.id && s.id === str(f.id, 24)));
    id = have ? have.id : 'L' + now.toString(36).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase(); isNew = !have;
    const s = { ...summary({ ...p, id, at: have ? have.at : now, updated: now }), key: k };
    x.list = [s].concat(x.list.filter((y) => y.id !== id)).sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.at - a.at).slice(0, MAX); return x; }, { list: [] });
  const old = isNew ? null : await kv.get('li:post:' + id).catch(() => null);
  const post = { ...p, id, at: old ? old.at : now, updated: now, by: old ? old.by : str(by, 60), log: ((old && old.log) || []).concat([{ at: now, by: str(by, 60), what: isNew ? 'Added' : 'Updated' }]).slice(-30) };
  await kv.set('li:post:' + id, post);
  return { post, added: isNew };
}
export async function update(id, f, by) {
  id = str(id, 24); const cur = await kv.get('li:post:' + id).catch(() => null); if (!cur) return { error: 'Not found', code: 404 };
  return add({ ...cur, ...f, metrics: { ...cur.metrics, ...((f && f.metrics) || {}) }, id }, by);
}
export async function list(q) {
  const x = (await kv.get(IDX).catch(() => null)) || { list: [] }, L = x.list.map(({ key, ...s }) => s);
  const t = str(q, 100).toLowerCase(), hit = t ? L.filter((s) => (s.title + ' ' + (s.tags || []).join(' ') + ' ' + s.edition + ' ' + s.agent).toLowerCase().includes(t)) : L;
  return { list: hit, total: L.length, published: L.filter((s) => s.status === 'Published').length, agents: [...new Set(L.map((s) => s.agent))] };
}
export async function get(id) { return kv.get('li:post:' + str(id, 24)).catch(() => null); }
export async function remove(id) {
  id = str(id, 24); await kv.update(IDX, (x) => { x = x && Array.isArray(x.list) ? x : { list: [] }; x.list = x.list.filter((s) => s.id !== id); return x; }, { list: [] }); await kv.del('li:post:' + id).catch(() => {}); return true;
}
// the whole corpus, one JSON object a line: for research and for refining the writing model
export async function exportJsonl() {
  const { list: L } = await list(''), rows = [];
  for (let i = 0; i < L.length; i += 16) { const got = await Promise.all(L.slice(i, i + 16).map((s) => get(s.id))); got.forEach((p) => { if (p) { const { log, ...rest } = p; rows.push(JSON.stringify(rest)); } }); }
  return rows.join('\n') + (rows.length ? '\n' : '');
}
