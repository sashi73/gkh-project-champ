// /.netlify/functions/agent-hook  (GKH Project Champ: the agents check in with the Agent console)
//   Authorization: Bearer <a key made in Admin › Agent console>
//   POST { action: "check", agent: "esg-radar" }  → { go: true | false, status, reason }   before a run: stop if go is false
//   POST { action: "report", agent: "esg-radar", ok, edition?, lead?, source?, recipients?, summary?, error?, skipped? }  after a run
//   POST { action: "leads", since?: <ms> }  new website visitors and enquiries (the leads follow-up agent)
//   POST { action: "post", agent, kind: "Post"|"Article", date, edition?, title?, text, hashtags?, sources?: [{ title, url }], card?, url?, published? }  keep a LinkedIn post in the library
//   POST { action: "benchAdd", reports: [{ company, title, year, sector, country, url }] }  suggest reports for the benchmark library
import { json } from '../lib/shared.mjs';

const hits = new Map();
const limited = (who) => { const now = Date.now(), L = (hits.get(who) || []).filter((t) => now - t < 60e3); L.push(now); if (L.length > 31) L.splice(0, L.length - 31); hits.set(who, L); if (hits.size > 5000) hits.clear(); return L.length > 30; };

export default async (req, context) => {
  const ip = (context && context.ip) || req.headers.get('x-nf-client-connection-ip') || 'local';
  if (limited('ip:' + ip)) return json(429, { error: 'Too many calls: at most 30 a minute.' });
  if (req.method !== 'POST') return json(405, { error: 'Use POST.' });
  const AG = await import('../lib/agents.mjs'), secret = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '').trim();
  let k; try { k = await AG.byKey(secret); } catch (e) { console.log('agent-hook key check: ' + e.message); return json(503, { error: 'Champ could not be reached just now.' }); }
  if (!k) return json(401, { error: 'Send a valid key: Authorization: Bearer <key from Admin › Agent console>.' });
  let b; try { const t = await req.text(); if (t.length > 120000) return json(413, { error: 'At most 120 KB.' }); b = JSON.parse(t || '{}'); } catch { return json(400, { error: 'The body must be JSON.' }); }
  try {
    if (b.action === 'check') return json(200, await AG.check(b.agent, k.id));
    if (b.action === 'report') { const r = await AG.report(b.agent, b, k.id); if (r.error) return json(r.code || 400, { error: r.error });
      try { const A = await import('../lib/admin-lib.mjs'); await Promise.resolve(A.audit('Agent ' + String(b.agent || '').slice(0, 40), 'Agent console: ' + (r.run.ok ? 'run reported' : 'run FAILED') + (r.run.edition ? ' (edition ' + r.run.edition + ')' : '') + (r.run.error ? ': ' + r.run.error.slice(0, 160) : ''))); } catch (e) { console.log('agent-hook audit: ' + e.message); }
      return json(200, { ok: true }); }
    if (b.action === 'post') { const L = await import('../lib/linkedin.mjs'), r = await L.add({ ...b, agent: b.agent || 'agent' }, 'Agent ' + String(b.agent || '').slice(0, 40)); if (r.error) return json(r.code || 400, { error: r.error }); return json(200, { ok: true, id: r.post.id, added: r.added }); }   // 💼 a LinkedIn post for the library
    if (b.action === 'leads') return json(200, await AG.leadsSince(b.since));   // the leads follow-up agent
    if (b.action === 'benchAdd') { const B = await import('../lib/bench.mjs'), L = (Array.isArray(b.reports) ? b.reports : []).slice(0, 15); let added = 0;   // the benchmark scout: reports suggested for the library
      for (const f of L) { const r = await B.add({ company: f.company, title: f.title, year: f.year, sector: f.sector, country: f.country, url: f.url }, 'Benchmark scout (agent)').catch(() => ({ error: 1 })); if (!r.error) added++; }
      return json(200, { ok: true, added }); }
    return json(400, { error: 'action must be "check", "report", "post", "leads" or "benchAdd".' });
  } catch (e) { console.log('agent-hook: ' + e.message); return json(500, { error: 'That did not save. Try again in a minute.' }); }
};
