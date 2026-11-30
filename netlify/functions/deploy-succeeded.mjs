// GKH Project Champ: after every successful deploy Netlify calls this. It loads the sample data once (sample-once.mjs),
// and on the first deploy back on Blobs takes the fingerprint of Blobs (db-move.mjs "snapshot").
import { runOnce, runOnce2, runOnce2b } from '../lib/sample-once.mjs';
export default async () => {
  try { const m = await runOnce('Champ (sample data)'); console.log(m ? `Sample data: ${m.programs.length} programs, ${m.projects.length} projects, ${m.companies.length} companies` : 'Sample data: already loaded'); }
  catch (e) { console.error('Sample data: ' + e.message); }
  try { const m2 = await runOnce2('Champ (sample data)'); if (m2) console.log(`Sample data set 2: ${m2.companies.length} companies, ${m2.vaults.length} vaults, ${m2.suppliers.length} supplier replies`); }
  catch (e) { console.error('Sample data set 2: ' + e.message); }
  try { const d = await runOnce2b('Champ (sample data)'); if (d) console.log('Sample carbon-market data added: ' + d.join(', ')); } catch (e) { console.error('Sample carbon-market data: ' + e.message); }
  // 📸 the first deploy on Blobs while the database still holds newer data: the fingerprint of Blobs, before anyone saves anything,
  // so the database's newer records can be brought across later without overwriting what is saved in Blobs from now on
  try {
    const S = await import('../lib/storage.mjs');
    if (S.dbSecond()) {
      const adm = await S.blobStore('mbs-admin'), state = await adm.get('db-state', { type: 'json' }).catch(() => null), snap = await adm.get('db-snap', { type: 'json' }).catch(() => null);
      if (!(state && state.reconciled) && !snap) {
        const { listStores } = await import('@netlify/blobs'), { run } = await import('../lib/db-move.mjs');
        const r = await run('snapshot', { blobs: (n) => S.blobStore(n), listStores: () => listStores() });
        console.log('Blobs fingerprint taken: ' + r.records + ' records');
      }
    }
  } catch (e) { console.error('Blobs fingerprint: ' + e.message); }
  return new Response('ok');
};
