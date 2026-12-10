// GKH Project Champ: Blobs first, the database second (storage.mjs, db-move.mjs). Needs a Postgres it can wipe:
//   CHAMP_TEST_DATABASE_URL=postgres://user@host:port/db node tools/blobs-first-test.mjs
// The story: Champ ran on the database for a while (newer data only there), switches back to Blobs while the database is out
// of reach, takes the fingerprint, keeps working, then brings the database's newer data across without losing what was saved
// in Blobs since; the nightly backup then copies only what changed; and a read that fails in Blobs comes from the database.
import path from 'node:path';
import os from 'node:os';
import fs from 'node:fs';
import { BlobsServer } from '@netlify/blobs/server';

const URL_ = process.env.CHAMP_TEST_DATABASE_URL;
if (!URL_) { console.log('SKIP  set CHAMP_TEST_DATABASE_URL to a Postgres you can wipe'); process.exit(0); }
const results = [], ok = (area, name, pass, detail = '') => { results.push(!!pass); console.log(`${pass ? 'PASS' : 'FAIL'}  [${area}] ${name}${!pass && detail ? '  ' + detail : ''}`); };

const dir = path.join(os.tmpdir(), 'champ-blobs-first'); fs.rmSync(dir, { recursive: true, force: true });
const server = new BlobsServer({ directory: dir, token: 'tok', port: 0 }); const { port } = await server.start();
process.env.NETLIFY_BLOBS_CONTEXT = Buffer.from(JSON.stringify({ siteID: 'champ', token: 'tok', edgeURL: `http://localhost:${port}`, uncachedEdgeURL: `http://localhost:${port}`, apiURL: `http://localhost:${port}` })).toString('base64');
process.env.CHAMP_DATABASE_URL = URL_;
const S = await import('../netlify/lib/storage.mjs'), M = await import('../netlify/lib/db-move.mjs');
await S.setupDatabase(); await S.q('TRUNCATE champ_kv, champ_files');
const { listStores } = await import('@netlify/blobs');
const run = (mode) => M.run(mode, { blobs: (n) => S.blobStore(n), listStores: () => listStores() });
const B = await S.blobStore('mbs-jobs'), P = S.pgStore('mbs-jobs'), bget = (k) => B.get(k, { type: 'json' }), pget = (k) => P.get(k, { type: 'json' });

// 1. before: the move to the database (Blobs = the data at that moment), then work saved only in the database
for (const k of ['a', 'b', 'c', 'd']) await B.setJSON(k, { v: k + '0' });
process.env.CHAMP_DB = 'postgres';
await run('copy');
await P.setJSON('a', { v: 'a1-db' });     // changed in the database only
await P.setJSON('b', { v: 'b1-db' });     // changed in the database, and later in Blobs too
await P.setJSON('e', { v: 'e1-db' });     // new in the database
await P.setJSON('c', { v: 'c1-db' });     // changed in the database, later deleted in Blobs
const back0 = await run('snapshot').catch((e) => ({ err: e.message }));   // refused through the job while on postgres (checked in the job); the tool itself still works

// 2. the switch back to Blobs (the database out of reach): the fingerprint, then work in Blobs
process.env.CHAMP_DB = 'blobs';
ok('Switch', 'Blobs first with the database second when CHAMP_DATABASE_URL is set', S.dbSecond() && !S.usingPostgres());
const snap = await run('snapshot');
ok('Fingerprint', 'every Blobs record fingerprinted', snap.ok && snap.records >= 4, JSON.stringify(snap));
const kv = await import('../netlify/lib/kv.mjs');
await kv.set('b', { v: 'b2-blobs' });     // changed in Blobs after the switch
await kv.set('f', { v: 'f-blobs' });      // new in Blobs after the switch
await B.delete('c');                      // deleted in Blobs after the switch
const bk0 = await run('backup');
ok('Backup', 'the nightly backup waits until the database\'s data is in Blobs (it would overwrite it)', bk0.skipped && !bk0.ok && (await pget('a')).v === 'a1-db');

// 3. the database is reachable again: its newer data across
const mg = await run('merge');
ok('Merge', 'a record changed only in the database takes the database\'s version', (await bget('a')).v === 'a1-db');
ok('Merge', 'a record new in the database is added to Blobs', (await bget('e')).v === 'e1-db');
ok('Merge', 'a record changed in Blobs since the switch is kept and listed', (await bget('b')).v === 'b2-blobs' && mg.conflicts.some((x) => /changed in both\s+mbs-jobs\s+b$/.test(x)), JSON.stringify(mg.conflicts));
ok('Merge', 'a record deleted in Blobs since the switch stays deleted and is listed', (await bget('c')) === null && mg.conflicts.some((x) => /deleted in Blobs\s+mbs-jobs\s+c$/.test(x)));
ok('Merge', 'new work in Blobs is untouched', (await bget('f')).v === 'f-blobs' && (await bget('d')).v === 'd0');
ok('Merge', 'the report counts it', mg.ok && mg.added >= 1 && mg.kept === 2, JSON.stringify({ a: mg.added, u: mg.updated, k: mg.kept }));

// 4. the nightly backup: everything the first time, then only what changed
const bk1 = await run('backup');
ok('Backup', 'the first backup copies Blobs into the database, deletions too', bk1.ok && (await pget('b')).v === 'b2-blobs' && (await pget('f')).v === 'f-blobs' && (await pget('c')) === null, JSON.stringify(bk1));
await kv.set('d', { v: 'd2' });
const bk2 = await run('backup');
ok('Backup', 'the next backup copies only what changed', bk2.ok && bk2.changed === 1 && (await pget('d')).v === 'd2', JSON.stringify({ changed: bk2.changed }));
const bk3 = await run('backup');
ok('Backup', 'nothing changed: nothing copied', bk3.ok && bk3.changed === 0 && bk3.deleted === 0);

// 5. 🛟 a read that fails in Blobs comes from the database; a save never goes there
const broken = { get: async () => { throw new Error('Blobs is down'); }, getWithMetadata: async () => { throw new Error('Blobs is down'); }, list: async () => { throw new Error('Blobs is down'); }, setJSON: async () => { throw new Error('Blobs is down'); } };
const fb = S.withFallback(broken, 'mbs-jobs');
ok('Fallback', 'a read from Blobs that fails is read from the database', (await fb.get('d', { type: 'json' })).v === 'd2');
ok('Fallback', 'a listing too', (await fb.list()).blobs.some((x) => x.key === 'e'));
let saveErr = ''; try { await fb.setJSON('z', { v: 1 }); } catch (e) { saveErr = e.message; }
ok('Fallback', 'a save is not sent to the database (the two never drift apart)', saveErr === 'Blobs is down' && (await pget('z')) === null);
const live = await S.getStore({ name: 'mbs-jobs' });
ok('Fallback', 'getStore gives Blobs (with the fallback) and reads normally', (await live.get('f', { type: 'json' })).v === 'f-blobs');
process.env.CHAMP_DB_BACKUP = 'off';
ok('Switch', 'CHAMP_DB_BACKUP=off turns the database second choice off', !S.dbSecond());

await S.closeDatabase(); await server.stop();
const failed = results.filter((x) => !x).length;
console.log(`\n${results.length - failed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
