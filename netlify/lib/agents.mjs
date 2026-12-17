// GKH Project Champ: 🤖 the Agent console's records. Every AI agent that works for GKH (ESG Radar first) is listed here, with
// its job, where it runs, its schedule, its status (on, paused, retired) and a log of its runs.
// The agents run outside Champ (as scheduled tasks); before each run an agent asks Champ whether it may go (check), and after it
// reports what it did (report). Both through /.netlify/functions/agent-hook with a key made in the console (only its hash is kept).
// A paused or retired agent is told to stop; "Pause all" stops every agent. A retired agent's history stays readable, for audit.
import { createHash, randomBytes } from 'node:crypto';
import * as kv from './kv.mjs';

const KEY = 'agents', MAX_RUNS = 120;
const hash = (t) => createHash('sha256').update(String(t)).digest('hex');
const str = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, n);
const STATUS = ['on', 'paused', 'retired'];

// the agents Champ knows about from the start; an agent that reports under a new id is added by itself
export const SEED = [{ id: 'esg-radar', name: 'ESG Radar daily edition', job: 'Researches the week\'s ESG regulatory changes and sends the daily magazine-style brief by email, with the LinkedIn post for Sashi to publish.',
  where: 'Claude scheduled task (cloud), using Gmail', schedule: 'Daily, starts 8:36 am Sydney time (lands about 9 am)', everyH: 24, outputs: 'Email to 9 readers; LinkedIn post text and card to Sashi' },
  { id: 'bumi-nightly', name: 'Bumi nightly audit', job: 'Runs Bumi\'s evidence and policy audit on every ESG report each night, so the sticky notes and RAID issues stay current.', where: 'Inside Champ (Netlify scheduler)', schedule: 'Daily at 1 am Sydney time', everyH: 24, outputs: 'Sticky notes and RAID issues on each report', inChamp: true, cron: { hour: 1 } },
  { id: 'client-deadlines', name: 'Client deadline watch', job: 'Matches each client report\'s standards to the reporting deadlines in the next 90 days and leaves a dated note for the lead consultant.', where: 'Inside Champ (Netlify scheduler)', schedule: 'Mondays at 7 am Sydney time', everyH: 24 * 7, outputs: 'Deadline notes on each report; a summary email', inChamp: true, cron: { hour: 7, dow: 1 } },
  { id: 'champ-health', name: 'Champ health check', job: 'Checks each morning that the morning watch ran, the nightly tests passed and no agent is failing or late; emails only when something is wrong.', where: 'Inside Champ (Netlify scheduler)', schedule: 'Daily at 8 am Sydney time', everyH: 24, outputs: 'A Today card and an email when something needs you', inChamp: true, cron: { hour: 8 } },
  { id: 'leads-followup', name: 'Leads follow-up', job: 'Summarises new website visitors and enquiries from Champ each day and drafts follow-up emails in Sashi\'s Gmail for him to review and send.', where: 'Claude scheduled task (cloud), using Gmail drafts', schedule: 'Daily, 8:12 am Sydney time', everyH: 24, outputs: 'Gmail drafts and a short summary to Sashi' },
  { id: 'tender-scout', name: 'Tender scout', job: 'Searches public tenders (AusTender, Malaysian government, World Bank, ADB, DFAT and others) for ESG, climate and sustainability consulting work and emails a shortlist with deadlines.', where: 'Claude scheduled task (cloud), using Gmail', schedule: 'Mondays, 7:41 am Sydney time', everyH: 24 * 7, outputs: 'A shortlist email to Sashi' },
  { id: 'benchmark-scout', name: 'Benchmark scout', job: 'Finds newly published sustainability reports from leading companies in GKH\'s sectors and adds them to Champ\'s benchmark library to score.', where: 'Claude scheduled task (cloud)', schedule: 'Monthly, on the 1st at 10:13 am Sydney time', everyH: 24 * 32, outputs: 'Suggested reports in the benchmark library; a summary email' },
  { id: 'week-in-esg', name: 'Week in ESG', job: 'A Friday round-up of the week\'s ESG regulatory changes from the ESG Radar editions, for the readers and as a LinkedIn article.', where: 'Claude scheduled task (cloud), using Gmail', schedule: 'Fridays, 3:47 pm Sydney time', everyH: 24 * 7, outputs: 'Email to the ESG Radar readers; LinkedIn article text to Sashi' },
  { id: 'muffy', name: 'Muffy (CRM outreach)', job: 'Each morning reads the GKH inbox for replies, bounces and opt-outs, then finds the day\'s decision-makers (sustainability heads, CEOs, CFOs) at ESG-active companies in Australia, Malaysia, Singapore, the UAE and New Zealand, says why each is worth reaching and drafts the email and LinkedIn note. Nothing is sent until you check it in CRM.', where: 'Inside Champ (Netlify scheduler)', schedule: 'Every day at 7 am Sydney time', everyH: 24, outputs: 'New contacts and drafts in CRM; status updates from the inbox; an email when people are ready', inChamp: true, cron: { hour: 7 } },
  { id: 'ai-quality', name: 'AI quality (evals)', job: 'Runs Champ\'s report writer, exactly as it writes for clients, on three sample organisations (Malaysia, Australia, New Zealand) and scores what it writes: citations against the verified standards library, every figure against the data, and review-desk decisions kept. Keeps the scores week by week and the AI maturity level (1 to 7).', where: 'Inside Champ (Netlify scheduler)', schedule: 'Sundays at 9 pm Sydney time', everyH: 168, outputs: 'Scores and examples on the AI quality page; an email when the score drops', inChamp: true, cron: { hour: 21, dow: 0 } },
  { id: 'standards-checker', name: 'Standards checker', job: 'Rechecks every standard reference Champ cites (IFRS S1 and S2, AASB, GRI, ESRS, CDP, Bursa and more) against the official texts and their amendments; corrects the verified reference library and teaches Champ each correction, so reports cite standards right before anyone reads them.', where: 'Claude scheduled task (cloud), GitHub pull request', schedule: 'Sundays, 8:47 pm Sydney time', everyH: 24 * 7, outputs: 'Pull request with the corrections (merged when the tests pass); email summary to Sashi' }];

const blank = () => ({ pauseAll: false, keys: [], list: SEED.map((a) => ({ ...a, status: 'on', reason: '', created: Date.now(), runs: [] })) });
async function load() { const x = (await kv.get(KEY).catch(() => null)) || blank(); SEED.forEach((s) => { const a = x.list.find((y) => y.id === s.id); if (!a) x.list.push({ ...s, status: 'on', reason: '', created: Date.now(), runs: [] }); else { a.inChamp = s.inChamp; a.cron = s.cron; } }); return x; }
const upd = (fn) => kv.update(KEY, (x) => { x = x || blank(); SEED.forEach((s) => { const a = x.list.find((y) => y.id === s.id); if (!a) x.list.push({ ...s, status: 'on', reason: '', created: Date.now(), runs: [] }); else { a.inChamp = s.inChamp; a.cron = s.cron; } }); fn(x); return x; }, blank);

// health: a run that failed, or an agent that is on and has not run for longer than its schedule allows (with 3 hours' grace)
export function health(a, now = Date.now()) {
  const last = (a.runs || [])[0], late = a.status === 'on' && a.everyH && (last ? now - last.at : now - (a.created || now)) > (a.everyH + 3) * 3600e3;
  return { last: last || null, ok: last ? !!last.ok : null, late: !!late, attention: a.status === 'on' && (late || (last && !last.ok)),
    why: a.status !== 'on' ? '' : last && !last.ok ? 'The last run failed: ' + (last.error || 'no reason given') : late ? (last ? 'No run since ' + new Date(last.at).toISOString().slice(0, 16).replace('T', ' ') + ' UTC' : 'It has not run yet') : '' };
}
// the console's view (the keys without their hashes)
export async function view() {
  const x = await load(), now = Date.now();
  return { pauseAll: !!x.pauseAll, pauseAllBy: x.pauseAllBy || '', pauseAllAt: x.pauseAllAt || 0, keys: (x.keys || []).map((k) => ({ id: k.id, label: k.label, at: k.at, by: k.by, used: k.used || 0 })),
    agents: x.list.map((a) => ({ ...a, runs: (a.runs || []).slice(0, 30), runCount: (a.runs || []).length, health: health(a, now) })) };
}
export async function setStatus(id, status, reason, by) {
  if (!STATUS.includes(status)) return { error: 'Unknown status' };
  let res = null;
  await upd((x) => { const a = x.list.find((y) => y.id === id); if (!a) { res = { error: 'That agent was not found', code: 404 }; return; }
    if (a.status === 'retired' && status !== 'retired') { res = { error: 'A retired agent stays retired: its history is kept for audit. Add it again as a new agent if you need it.', code: 409 }; return; }
    if (status === 'retired' && !str(reason, 300)) { res = { error: 'Give a reason for retiring it (kept with its history).', code: 400 }; return; }
    a.status = status; a.reason = status === 'on' ? '' : str(reason, 300); a.changedBy = str(by, 80); a.changedAt = Date.now(); res = { ok: true, agent: a }; });
  return res;
}
export async function setPauseAll(on, by) { await upd((x) => { x.pauseAll = !!on; x.pauseAllBy = str(by, 80); x.pauseAllAt = Date.now(); }); return { ok: true, pauseAll: !!on }; }
export async function setDetails(id, f, by) {
  let res = null;
  await upd((x) => { const a = x.list.find((y) => y.id === id); if (!a) { res = { error: 'That agent was not found', code: 404 }; return; }
    ['name', 'job', 'where', 'schedule', 'outputs'].forEach((k) => { if (f[k] != null && str(f[k], 300)) a[k] = str(f[k], 300); });
    if (f.everyH != null && Number(f.everyH) > 0) a.everyH = Math.min(24 * 31, Number(f.everyH)); a.changedBy = str(by, 80); a.changedAt = Date.now(); res = { ok: true }; });
  return res;
}

// 🔑 keys for the agents: shown once, only the hash kept
export async function makeKey(label, by) {
  const id = 'AK' + randomBytes(3).toString('hex').toUpperCase(), secret = 'cak_' + randomBytes(24).toString('base64url');
  await upd((x) => { x.keys = (x.keys || []).concat({ id, label: str(label, 80) || 'Agent key', hash: hash(secret), at: Date.now(), by: str(by, 80) }).slice(-10); });
  return { id, secret };
}
export async function revokeKey(id) { await upd((x) => { x.keys = (x.keys || []).filter((k) => k.id !== id); }); return { ok: true }; }
export async function byKey(secret) { if (!/^cak_[\w-]{20,}$/.test(String(secret || ''))) return null; const x = await load(), h = hash(secret); return (x.keys || []).find((k) => k.hash === h) || null; }

// before a run: may this agent go?
export async function check(id, keyId) {
  id = str(id, 40).toLowerCase().replace(/[^a-z0-9-]/g, ''); let out = null;
  await upd((x) => { const a = x.list.find((y) => y.id === id); (x.keys || []).forEach((k) => { if (k.id === keyId) k.used = Date.now(); });
    if (!a) { out = { go: true, status: 'unknown', note: 'Not registered yet: it will be added when it reports.' }; return; }
    a.lastCheck = Date.now(); out = { go: a.status === 'on' && !x.pauseAll, status: a.status, pauseAll: !!x.pauseAll, reason: x.pauseAll ? 'All agents are paused in the Agent console.' : a.status !== 'on' ? 'This agent is ' + a.status + (a.reason ? ': ' + a.reason : '') + '.' : '' }; });
  return out;
}
// after a run: what it did
export async function report(id, r, keyId) {
  id = str(id, 40).toLowerCase().replace(/[^a-z0-9-]/g, ''); if (!id) return { error: 'Say which agent is reporting (agent).', code: 400 };
  const run = { at: Date.now(), ok: r.ok !== false && !r.error, edition: str(r.edition, 20), lead: str(r.lead, 200), source: str(r.source, 400), recipients: Math.max(0, Math.min(500, Number(r.recipients) || 0)),
    summary: str(r.summary, 1500), error: str(r.error, 600), skipped: !!r.skipped };
  await upd((x) => { let a = x.list.find((y) => y.id === id);
    if (!a) { a = { id, name: str(r.name, 80) || id, job: str(r.job, 300), where: str(r.where, 120) || 'Reported by the agent', schedule: str(r.schedule, 120), everyH: Number(r.everyH) || 0, status: 'on', reason: '', created: Date.now(), runs: [] }; x.list.push(a); }
    a.runs = [run].concat(a.runs || []).slice(0, MAX_RUNS); (x.keys || []).forEach((k) => { if (k.id === keyId) k.used = Date.now(); }); });
  return { ok: true, run };
}
// for Today: the agents that need the owner (a failed run, or one that is late)
export async function alerts() { const x = await load(), now = Date.now(); return x.pauseAll ? [] : x.list.map((a) => ({ a, h: health(a, now) })).filter((y) => y.h.attention).map((y) => ({ id: y.a.id, name: y.a.name, why: y.h.why })); }

// 📨 for the leads follow-up agent: visitors and enquiries since a time (ms), newest first
export async function leadsSince(since) {
  const VIS = await import('./visitors.mjs'), t = Number(since) || Date.now() - 36 * 3600e3, ts = (x) => Date.parse(x.created || x.at || x.time || x.date || '') || Number(x.created) || Number(x.at) || 0;
  const vis = ((await VIS.list().catch(() => [])) || []).filter((v) => ts(v) >= t).slice(0, 50);
  const enq = (((await kv.get('champ-enquiries').catch(() => null)) || { list: [] }).list || []).filter((e) => ts(e) >= t).slice(0, 50);
  return { since: t, visitors: vis, enquiries: enq };
}
