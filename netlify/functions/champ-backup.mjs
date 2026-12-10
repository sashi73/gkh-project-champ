// GKH Project Champ: 📦 the daily backup to your own computer (the third copy, after Blobs and the database).
// A Windows script (made in Admin > Data explorer > "Where the data lives") calls this every day with the backup key and saves
// every record and file into a dated zip on the C drive. The key can only read a backup: it cannot sign in or change anything.
// It is shown once when made, kept only as a hash (mbs-admin / backup-key), and can be revoked; each use is logged.
//   GET ?what=stores                    { at, stores: [{ store, count }] }
//   GET ?store=<name>&after=<key>       { items: [{ key, json } | { key, file: base64, meta }], next: <n> | null, after: <key> | null }  (pages under 6 MB; ?cursor=<n> for older scripts)
// Header: X-Champ-Backup: <key>
import crypto from 'node:crypto';
import { listStores } from '@netlify/blobs';
import { blobStore } from '../lib/storage.mjs';
import { classify, OWN } from '../lib/db-move.mjs';

const json = (code, o) => new Response(JSON.stringify(o), { status: code, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const hash = (k) => crypto.createHash('sha256').update(String(k)).digest('hex');
const PAGE = 4 * 1024 * 1024;   // encoded bytes in one page: with base64 and JSON it stays under Netlify's 6 MB limit
// 🔐 never in a backup: the key that signs sessions, the backup key itself, sign-in lockouts, and the database mover's own bookkeeping
const SECRET = (k) => k === 'session-key' || k === 'backup-key' || k === 'backup-key-used' || k.startsWith('fail:');
const skip = (s, k) => s === 'mbs-admin' && (OWN.has(k) || SECRET(k));

export default async (req) => {
  const key = String(req.headers.get('x-champ-backup') || '').trim();
  const adm = await blobStore('mbs-admin'), rec = await adm.get('backup-key', { type: 'json' }).catch(() => null);
  if (!key || !rec || !rec.hash || key.length < 40 || !crypto.timingSafeEqual(Buffer.from(hash(key)), Buffer.from(rec.hash))) return json(403, { error: 'Not a valid backup key (it may have been revoked).' });
  const u = new URL(req.url), what = u.searchParams.get('what'), name = u.searchParams.get('store');
  const stores = ((await listStores()).stores || []).filter((s) => !s.startsWith('deploy:'));
  if (what === 'stores') {
    const out = [];
    for (const s of stores) out.push({ store: s, count: (await (await blobStore(s)).list()).blobs.filter((b) => !skip(s, b.key)).length });
    await adm.setJSON('backup-key-used', { last: Date.now(), hash: rec.hash.slice(0, 12) }).catch(() => {});   // its own record: never written back over the key (a revoke stays revoked)
    try { const A = await import('../lib/admin-lib.mjs'); await A.audit('Backup to a computer', 'Daily backup downloaded (' + out.length + ' stores)'); } catch {}
    return json(200, { at: Date.now(), stores: out });
  }
  if (!name || !stores.includes(name)) return json(400, { error: 'Which store?' });
  const st = await blobStore(name), keys = (await st.list()).blobs.map((b) => b.key).filter((k) => !skip(name, k)).sort();
  // ?after=<the last key sent> (so a record deleted between pages never makes the next one skipped); ?cursor=<n> still works for older scripts
  const after = u.searchParams.has('after') ? u.searchParams.get('after') : null;
  let i = after != null ? keys.findIndex((k) => k > after) : Math.max(0, Number(u.searchParams.get('cursor')) || 0), size = 0; if (i < 0) i = keys.length;
  const items = [];
  for (; i < keys.length && (size < PAGE || !items.length); i++) {
    const r = await st.getWithMetadata(keys[i], { type: 'arrayBuffer' }); if (!r) continue;
    const buf = Buffer.from(r.data), c = classify(keys[i], buf, r.metadata || {}), add = c.file ? Math.ceil(buf.length / 3) * 4 + 200 : buf.length + 100;
    if (items.length && size + add > PAGE) break;   // this one starts the next page (checked before it is added)
    if (c.file) items.push({ key: keys[i], file: buf.toString('base64'), meta: r.metadata || {} });
    else items.push({ key: keys[i], json: c.json });
    size += add;
  }
  const last = items.length ? items[items.length - 1].key : after;
  return json(200, { store: name, items, next: i < keys.length ? i : null, after: i < keys.length ? last : null, total: keys.length });
};
