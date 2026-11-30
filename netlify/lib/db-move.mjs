// GKH Project Champ: move the data between Netlify Blobs and Postgres (README-POSTGRES.txt).
// Used by the owner-only background job (netlify/functions/db-move-background.mjs, no tokens needed on Netlify)
// and by tools/pg-move.mjs on a computer. "check", "copy" and "compare" only READ Blobs: Blobs is never changed by them,
// so it stays a full copy of the data from the moment of the move.
//   check         what is in Blobs: stores, records, files, sizes, biggest keys
//   copy          every record into Postgres (overwrites what is there)
//   only-missing  only keys Postgres doesn't have yet (records made in the minutes before the switch)
//   compare       every record in Blobs against Postgres: missing or different
//   back          going back with the newest data: Postgres records (and file bytes kept in Postgres) into Blobs
//                 (only while Champ still runs on Postgres: nothing has been saved in Blobs since the move)
// Blobs first, the database second (storage.mjs, dbSecond):
//   snapshot      a fingerprint (etag) of every Blobs record, taken when Champ switches back to Blobs (by the deploy)
//   merge         the database's newer records into Blobs, after a switch made while the database was out of reach:
//                 a record nobody has changed in Blobs since the fingerprint takes the database's version; one missing in
//                 Blobs is added; one changed in Blobs since is left as it is and listed (both were edited)
//   backup        what changed in Blobs since the last backup (by etag), into the database; records deleted in Blobs are
//                 deleted there too. Nightly (db-backup.mjs); only once the database's data is in Blobs (merge or back done)
import { q, setupDatabase } from './storage.mjs';

// the move's own bookkeeping in mbs-admin: never copied either way
export const OWN = new Set(['db-move', 'db-backup', 'db-snap', 'db-state', 'db-backup-etags']);
const ownKey = (name, key) => name === 'mbs-admin' && OWN.has(key);

// records were saved with setJSON, files (photos, receipts, PDFs, resumes) with set + metadata
const FILE_PREFIX = /^(photo|receipt|crpdf|pdocfile|ppl-cv):/;
export function classify(key, buf, metadata) {
  if (FILE_PREFIX.test(key)) return { file: true };
  if (metadata && Object.keys(metadata).length) return { file: true };
  try { return { file: false, json: JSON.parse(Buffer.from(buf).toString('utf8')) }; } catch { return { file: true }; }
}
async function pool(items, n, fn) {
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (i < items.length) { const k = i++; await fn(items[k], k); } }));
}

// blobs(name) -> a Blobs store, listStores() -> { stores }, filesIntoDb: also copy file bytes (only off Netlify)
export async function run(mode, { blobs, listStores, filesIntoDb = false, log = () => {} }) {
  const rep = { mode, started: Date.now(), stores: [], problems: [], records: 0, files: 0, recordBytes: 0, fileBytes: 0, biggest: [] };
  const names = mode === 'back' || mode === 'merge' ? null : ((await listStores()).stores || []).filter((s) => !s.startsWith('deploy:'));
  if (!['check', 'snapshot', 'backup'].includes(mode)) await setupDatabase();

  async function readAll(name) {
    const st = await blobs(name), out = [];
    // the move's own report (mbs-admin / db-move) is not data: it is left where it is
    const list = (await st.list()).blobs.filter((b) => !ownKey(name, b.key));
    await pool(list, 12, async (b) => {
      const r = await st.getWithMetadata(b.key, { type: 'arrayBuffer' });
      if (r) out.push({ key: b.key, buf: Buffer.from(r.data), metadata: r.metadata || {} });
    });
    return out.sort((a, b) => (a.key < b.key ? -1 : 1));
  }

  const admin = async () => blobs('mbs-admin');
  const etagsOf = async (name) => { const m = {}; for (const b of (await (await blobs(name)).list()).blobs) if (!ownKey(name, b.key)) m[b.key] = b.etag; return m; };

  // 📸 the fingerprint of Blobs at the switch
  if (mode === 'snapshot') {
    const snap = { at: Date.now(), stores: {} };
    for (const name of names) { snap.stores[name] = await etagsOf(name); rep.records += Object.keys(snap.stores[name]).length; rep.stores.push({ store: name, records: Object.keys(snap.stores[name]).length }); }
    await (await admin()).setJSON('db-snap', snap);
    rep.finished = Date.now(); rep.ok = true; return rep;
  }

  // 🔀 the database's newer records into Blobs, keeping anything changed in Blobs since the switch
  if (mode === 'merge') {
    const snap = await (await admin()).get('db-snap', { type: 'json' }).catch(() => null);
    if (!snap) { rep.ok = false; rep.error = 'There is no fingerprint of Blobs from the switch, so changes made in Blobs since could be overwritten. Take one first (it marks what is in Blobs now as changed by you).'; rep.finished = Date.now(); return rep; }
    rep.added = 0; rep.updated = 0; rep.kept = 0; rep.conflicts = [];
    const stores = (await q('SELECT DISTINCT store FROM champ_kv')).map((r) => r.store);
    for (const name of stores) {
      const st = await blobs(name), now = await etagsOf(name), was = snap.stores[name] || {};
      const rows = (await q('SELECT key, val FROM champ_kv WHERE store = $1', [name])).filter((r) => !ownKey(name, r.key));
      let a = 0, u = 0, k = 0;
      await pool(rows, 12, async (r) => {
        if (!(r.key in now)) { if (r.key in was) { k++; rep.conflicts.push(`deleted in Blobs  ${name}  ${r.key}`); return; } await st.setJSON(r.key, r.val); a++; return; }
        if (now[r.key] === was[r.key]) { await st.setJSON(r.key, r.val); u++; return; }
        k++; rep.conflicts.push(`changed in both   ${name}  ${r.key}`);
      });
      rep.added += a; rep.updated += u; rep.kept += k; rep.records += rows.length; rep.stores.push({ store: name, records: rows.length, added: a, updated: u, kept: k });
      log(`${name}: ${a} added, ${u} brought up to date, ${k} kept as they are in Blobs`);
    }
    rep.conflicts = rep.conflicts.slice(0, 300);
    await (await admin()).setJSON('db-state', { reconciled: true, at: Date.now(), by: 'merge' });
    rep.finished = Date.now(); rep.ok = true; return rep;
  }

  // 💾 the nightly backup: what changed in Blobs since the last one, into the database
  if (mode === 'backup') {
    const state = await (await admin()).get('db-state', { type: 'json' }).catch(() => null);
    if (!state || !state.reconciled) { rep.ok = false; rep.skipped = true; rep.error = 'Waiting for the database\'s data to be brought into Blobs first (merge), so the backup cannot overwrite it.'; rep.finished = Date.now(); return rep; }
    await setupDatabase();
    const man = (await (await admin()).get('db-backup-etags', { type: 'json' }).catch(() => null)) || {}, next = {};
    rep.changed = 0; rep.deleted = 0;
    for (const name of names) {
      const st = await blobs(name), now = await etagsOf(name), prev = man[name] || {};
      // the first backup has nothing to compare with: what the database holds that Blobs no longer has is gone
      const had = man[name] ? Object.keys(prev) : (await q('SELECT key FROM champ_kv WHERE store = $1 UNION SELECT key FROM champ_files WHERE store = $1', [name])).map((r) => r.key).filter((k) => !ownKey(name, k));
      const changed = Object.keys(now).filter((k) => prev[k] !== now[k]), gone = had.filter((k) => !(k in now));
      const recs = [], files = [];
      await pool(changed, 12, async (key) => {
        const r = await st.getWithMetadata(key, { type: 'arrayBuffer' }); if (!r) return;
        const buf = Buffer.from(r.data), c = classify(key, buf, r.metadata || {});
        if (c.file) files.push({ key, meta: r.metadata || {} }); else recs.push({ key, val: JSON.stringify(c.json) });
      });
      for (let i = 0; i < recs.length; i += 200) { const part = recs.slice(i, i + 200);
        await q(`INSERT INTO champ_kv (store, key, val) SELECT $1, k, v::json FROM unnest($2::text[], $3::text[]) AS t(k, v)
          ON CONFLICT (store, key) DO UPDATE SET val = EXCLUDED.val, ver = champ_kv.ver + 1, updated_at = now()`, [name, part.map((r) => r.key), part.map((r) => r.val)]); }
      for (const f of files) await q(`INSERT INTO champ_files (store, key, data, meta) VALUES ($1, $2, NULL, $3::json)
          ON CONFLICT (store, key) DO UPDATE SET meta = EXCLUDED.meta, ver = champ_files.ver + 1, updated_at = now()`, [name, f.key, JSON.stringify(f.meta)]);   // file bytes stay in Blobs
      if (gone.length) { await q('DELETE FROM champ_kv WHERE store = $1 AND key = ANY($2::text[])', [name, gone]); await q('DELETE FROM champ_files WHERE store = $1 AND key = ANY($2::text[])', [name, gone]); }
      next[name] = now; rep.changed += recs.length + files.length; rep.deleted += gone.length; rep.records += Object.keys(now).length;
      rep.stores.push({ store: name, records: Object.keys(now).length, changed: recs.length + files.length, deleted: gone.length });
    }
    await (await admin()).setJSON('db-backup-etags', next);   // only once every store is backed up
    rep.finished = Date.now(); rep.ok = true; return rep;
  }

  if (mode === 'back') {
    const stores = (await q('SELECT DISTINCT store FROM champ_kv UNION SELECT DISTINCT store FROM champ_files')).map((r) => r.store);
    for (const name of stores) {
      const st = await blobs(name);
      const rows = await q('SELECT key, val FROM champ_kv WHERE store = $1', [name]);
      await pool(rows, 12, async (r) => { await st.setJSON(r.key, r.val); });
      const files = await q('SELECT key, data, meta FROM champ_files WHERE store = $1 AND data IS NOT NULL', [name]);
      await pool(files, 6, async (f) => { await st.set(f.key, new Blob([f.data]), { metadata: f.meta || {} }); });
      rep.stores.push({ store: name, records: rows.length, files: files.length }); rep.records += rows.length; rep.files += files.length;
      log(`${name}: ${rows.length} records${files.length ? `, ${files.length} files` : ''} back in Blobs`);
    }
    await (await admin()).setJSON('db-state', { reconciled: true, at: Date.now(), by: 'back' });
    rep.finished = Date.now(); rep.ok = true;
    return rep;
  }

  for (const name of names) {
    const all = await readAll(name);
    const recs = [], files = [];
    let rb = 0, fb = 0;
    for (const x of all) {
      const c = classify(x.key, x.buf, x.metadata);
      if (c.file) { files.push(x); fb += x.buf.length; } else { recs.push({ key: x.key, val: JSON.stringify(c.json) }); rb += x.buf.length; }
      rep.biggest.push({ store: name, key: x.key, bytes: x.buf.length, file: c.file });
    }
    const s = { store: name, records: recs.length, files: files.length, recordBytes: rb, fileBytes: fb };
    rep.records += recs.length; rep.files += files.length; rep.recordBytes += rb; rep.fileBytes += fb;

    if (mode === 'copy' || mode === 'only-missing') {
      const conflict = (t, cols) => (mode === 'only-missing' ? 'DO NOTHING' : `DO UPDATE SET ${cols}, ver = ${t}.ver + 1, updated_at = now()`);
      for (let i = 0; i < recs.length; i += 200) {
        const part = recs.slice(i, i + 200);
        await q(`INSERT INTO champ_kv (store, key, val) SELECT $1, k, v::json FROM unnest($2::text[], $3::text[]) AS t(k, v)
          ON CONFLICT (store, key) ${conflict('champ_kv', 'val = EXCLUDED.val')}`, [name, part.map((r) => r.key), part.map((r) => r.val)]);
      }
      for (const f of files) {
        await q(`INSERT INTO champ_files (store, key, data, meta) VALUES ($1, $2, $3, $4::json)
          ON CONFLICT (store, key) ${conflict('champ_files', 'data = EXCLUDED.data, meta = EXCLUDED.meta')}`, [name, f.key, filesIntoDb ? f.buf : null, JSON.stringify(f.metadata)]);
      }
    }
    if (mode === 'compare') {
      const m = new Map((await q('SELECT key, val FROM champ_kv WHERE store = $1', [name])).map((r) => [r.key, JSON.stringify(r.val)]));
      const fileRows = new Set((await q('SELECT key FROM champ_files WHERE store = $1', [name])).map((r) => r.key));
      for (const x of all) {
        const c = classify(x.key, x.buf, x.metadata);
        if (c.file) { if (!fileRows.has(x.key)) rep.problems.push(`missing file  ${name}  ${x.key}`); continue; }
        if (!m.has(x.key)) rep.problems.push(`missing       ${name}  ${x.key}`);
        else if (m.get(x.key) !== JSON.stringify(c.json)) rep.problems.push(`different     ${name}  ${x.key}`);
      }
    }
    rep.stores.push(s);
    log(`${name}: ${recs.length} records, ${files.length} files`);
  }
  if (mode === 'copy' || mode === 'only-missing') { await q('ANALYZE champ_kv'); await q('ANALYZE champ_files'); }
  rep.biggest = rep.biggest.sort((a, b) => b.bytes - a.bytes).slice(0, 15);
  rep.problems = rep.problems.slice(0, 200);
  rep.finished = Date.now(); rep.ok = !rep.problems.length;
  return rep;
}
