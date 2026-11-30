// GKH Project Champ: the move between Netlify Blobs and Postgres, run on Netlify (README-POSTGRES.txt). Super user only.
// A background function (name ends in -background): the browser gets an immediate 202 and the move can take up to 15 minutes.
// It already has access to this site's Blobs, and CHAMP_DATABASE_URL gives the database, so no tokens are needed.
// The report is kept in Blobs (mbs-admin, key db-move) whichever store Champ is using; the console reads it with the
// "dbMoveStatus" action. POST { mode: check | copy | only-missing | compare | back | snapshot | merge | backup }
// The nightly backup (db-backup.mjs) comes with the scheduled-job token instead of a session, and may only run "backup".
import { listStores } from '@netlify/blobs';
import * as A from '../lib/admin-lib.mjs';
import { blobStore, usingPostgres } from '../lib/storage.mjs';
import { run } from '../lib/db-move.mjs';

const MODES = ['check', 'copy', 'only-missing', 'compare', 'back', 'snapshot', 'merge', 'backup'];
export default async (req) => {
  if (req.method !== 'POST' || req.headers.get('x-mbs-admin') !== '1') return new Response('', { status: 403 });
  await A.ensureSecret();
  let body = {};
  try { body = await req.json(); } catch { return new Response('', { status: 400 }); }
  const mode = String(body.mode || '');
  if (!MODES.includes(mode)) return new Response('', { status: 400 });
  let session = A.readSession(req);
  if (req.headers.get('x-champ-cron')) {   // 💾 the nightly backup
    const { sydToday } = await import('../lib/ai.mjs'), t = sydToday(), y = new Date(Date.parse(t) - 864e5).toISOString().slice(0, 10);
    if (mode !== 'backup' || !A.cronOk(req, [t, y])) return new Response('', { status: 403 });
    session = { u: 'Nightly backup' };
  } else if (!session || session.uid) return new Response('', { status: 403 });   // the super user only (users from Users & access have a uid)
  const key = mode === 'backup' ? 'db-backup' : 'db-move', report = async (r) => (await blobStore(A.ADMIN)).setJSON(key, r);
  // copying the database straight back over Blobs is only safe while nothing has been saved in Blobs since the move
  if (mode === 'back' && !usingPostgres()) { await report({ mode, ok: false, error: 'Champ runs on Blobs now, so copying the database straight back could overwrite work saved since. Use "Bring the database\'s newer data across" (merge) instead.', finished: Date.now() }); return new Response('', { status: 202 }); }
  if (['snapshot', 'merge', 'backup'].includes(mode) && usingPostgres()) { await report({ mode, ok: false, error: 'Champ still runs on the database (CHAMP_DB is postgres): switch to Blobs first.', finished: Date.now() }); return new Response('', { status: 202 }); }
  if (!['check', 'snapshot'].includes(mode) && !String(process.env.CHAMP_DATABASE_URL || '').trim()) { await report({ mode, ok: false, error: 'CHAMP_DATABASE_URL is not set in Netlify yet.', finished: Date.now() }); return new Response('', { status: 202 }); }
  await report({ mode, status: 'working', started: Date.now() });
  try {
    // logged before it runs, so the activity log that gets copied already has this line (check and compare only read: not logged)
    if (!['check', 'compare'].includes(mode)) await A.audit(session.u, `Data move: ${{ copy: 'copied Blobs to Postgres', 'only-missing': 'copied new Blobs records to Postgres', back: 'copied Postgres back to Blobs', snapshot: 'took the fingerprint of Blobs', merge: 'brought the database\'s newer data into Blobs', backup: 'backed Blobs up to the database' }[mode]}`);
    const r = await run(mode, { blobs: (name) => blobStore(name), listStores: () => listStores() });
    await report({ ...r, status: 'done' });
  } catch (e) {
    console.error('db move failed:', e);
    await report({ mode, status: 'error', ok: false, error: String(e && e.message || e).slice(0, 500), finished: Date.now() });
  }
  return new Response('', { status: 202 });
};
