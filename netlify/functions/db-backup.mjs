// GKH Project Champ: 💾 the nightly backup of Blobs into the database (Blobs first, the database second: storage.mjs).
// Every night at 2:00 am Sydney time Netlify runs this; it asks the background job (up to 15 minutes) to copy what changed in
// Blobs that day into the database (db-move.mjs "backup"). Nothing happens when Champ runs on the database, when there is no
// database, or before the database's own data has been brought into Blobs. The database is woken once, here.
import * as A from '../lib/admin-lib.mjs';
import { sydToday } from '../lib/ai.mjs';
import { dbSecond } from '../lib/storage.mjs';

export default async () => {
  try {
    if (!dbSecond()) return new Response('off');
    await A.ensureSecret();
    const site = String(process.env.URL || process.env.DEPLOY_PRIME_URL || '').replace(/\/+$/, '');
    if (site) await fetch(site + '/.netlify/functions/db-move-background', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-MBS-Admin': '1', 'X-Champ-Cron': A.cronToken(sydToday()) }, body: JSON.stringify({ mode: 'backup' }) });
  } catch (e) { console.error('Nightly backup: ' + e.message); }
  return new Response('ok');
};
export const config = { schedule: '0 15 * * *' };   // 15:00 UTC: 2:00 am AEDT, 1:00 am AEST
