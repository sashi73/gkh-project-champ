// GKH Project Champ: 📦 the daily backup to your own computer (the third copy, after Blobs and the database).
// A Windows script (made in Admin > Data explorer > "Where the data lives") calls this every day with the backup key and saves
// every record and file into a dated zip on the C drive. The key can only read a backup: it cannot sign in or change anything.
// It is shown once when made, kept only as a hash (mbs-admin / backup-key), and can be revoked; each use is logged.
//   GET ?what=stores                    { at, stores: [{ store, count }] }
//   GET ?store=<name>&cursor=<n>        { items: [{ key, json } | { key, file: base64, meta }], next: <n> | null }  (pages of about 3 MB)
// Header: X-Champ-Backup: <key>
import crypto from 'node:crypto';
import { listStores } from '@netlify/blobs';
import { blobStore } from '../lib/storage.mjs';
import { classify, OWN } from '../lib/db-move.mjs';

const json = (code, o) => new Response(JSON.stringify(o), { status: code, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const hash = (k) => crypto.createHash('sha256').update(String(k)).digest('hex');
const PAGE = 3 * 1024 * 1024;   // a response stays well under Netlify's 6 MB limit, even with base64

export default async (req) => {
  const key = String(req.headers.get('x-champ-backup') || '').trim();
  const adm = await blobStore('mbs-admin'), rec = await adm.get('backup-key', { type: 'json' }).catch(() => null);
  if (!key || !rec || !rec.hash || key.length < 40 || !crypto.timingSafeEqual(Buffer.from(hash(key)), Buffer.from(rec.hash))) return json(403, { error: 'Not a valid backup key (it may have been revoked).' });
  const u = new URL(req.url), what = u.searchParams.get('what'), name = u.searchParams.get('store');
  const stores = ((await listStores()).stores || []).filter((s) => !s.startsWith('deploy:'));
  if (what === 'stores') {
    const out = [];
    for (const s of stores) out.push({ store: s, count: (await (await blobStore(s)).list()).blobs.filter((b) => !(s === 'mbs-admin' && (OWN.has(b.key) || b.key === 'backup-key'))).length });
    await adm.setJSON('backup-key', { ...rec, last: Date.now() }).catch(() => {});
    try { const A = await import('../lib/admin-lib.mjs'); await A.audit('Backup to a computer', 'Daily backup downloaded (' + out.length + ' stores)'); } catch {}
    return json(200, { at: Date.now(), stores: out });
  }
  if (!name || !stores.includes(name)) return json(400, { error: 'Which store?' });
  const st = await blobStore(name), keys = (await st.list()).blobs.map((b) => b.key).filter((k) => !(name === 'mbs-admin' && (OWN.has(k) || k === 'backup-key'))).sort();
  let i = Math.max(0, Number(u.searchParams.get('cursor')) || 0), size = 0;
  const items = [];
  for (; i < keys.length && (size < PAGE || !items.length); i++) {
    const r = await st.getWithMetadata(keys[i], { type: 'arrayBuffer' }); if (!r) continue;
    const buf = Buffer.from(r.data), c = classify(keys[i], buf, r.metadata || {});
    if (c.file) { items.push({ key: keys[i], file: buf.toString('base64'), meta: r.metadata || {} }); size += buf.length * 1.34; }
    else { items.push({ key: keys[i], json: c.json }); size += buf.length; }
  }
  return json(200, { store: name, items, next: i < keys.length ? i : null, total: keys.length });
};
