// GKH Project Champ: 🤖 the hourly tick for the agents that run inside Champ (Admin › Agent console).
// Each hour it asks the background function (up to 15 minutes) to run the in-Champ agents due this hour, Sydney time:
// Bumi's nightly audit, the client deadline watch and the health check. Paused or retired agents are skipped.
import * as A from '../lib/admin-lib.mjs';
import { sydToday } from '../lib/ai.mjs';

export default async () => {
  try {
    await A.ensureSecret();
    const site = String(process.env.URL || process.env.DEPLOY_PRIME_URL || '').replace(/\/+$/, '');
    if (site) await fetch(site + '/.netlify/functions/planai-background', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-MBS-Admin': '1', 'X-Champ-Cron': A.cronToken(sydToday()) }, body: JSON.stringify({ mode: 'agentsCron', id: 'agents' + Date.now().toString(36) }) });
  } catch (e) { console.error('Champ agents: ' + e.message); }
  return new Response('ok');
};
export const config = { schedule: '5 * * * *' };   // five past every hour (UTC); the agents pick their own hour in Sydney time
