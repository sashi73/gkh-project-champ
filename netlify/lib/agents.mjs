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
  where: 'Claude scheduled task (cloud), using Gmail', schedule: 'Daily, starts 8:36 am Sydney time (lands about 9 am)', everyH: 24, outputs: 'Email to 9 readers; LinkedIn post text and card to Sashi' }];

const blank = () => ({ pauseAll: false, keys: [], list: SEED.map((a) => ({ ...a, status: 'on', reason: '', created: Date.now(), runs: [] })) });
async function load() { const x = (await kv.get(KEY).catch(() => null)) || blank(); SEED.forEach((s) => { if (!x.list.some((a) => a.id === s.id)) x.list.push({ ...s, status: 'on', reason: '', created: Date.now(), runs: [] }); }); return x; }
const upd = (fn) => kv.update(KEY, (x) => { x = x || blank(); fn(x); return x; }, blank);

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
