// GKH Project Champ: 🤖 the agents that run inside Champ (on Netlify's scheduler), as listed in the Agent console.
// champ-agents (every hour) asks the background function to run the ones that are due this hour (Sydney time); each run is
// recorded in the console like any other agent's. Paused or retired agents, or "Pause all", are skipped.
//   bumi-nightly      every night: Bumi's audit (evidence and policies) on every ESG report that has its consultants set up
//   client-deadlines  every Monday: the reporting deadlines in the next 90 days for each report's standards, as notes to its lead
//   champ-health      every morning: the morning watch ran, the nightly tests passed, and no agent is failing or late
import * as kv from './kv.mjs';
import * as AG from './agents.mjs';
import { sydToday } from './ai.mjs';

const syd = (now = Date.now()) => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-AU', { timeZone: 'Australia/Sydney', hour: 'numeric', hourCycle: 'h23', weekday: 'short', day: 'numeric' }).formatToParts(new Date(now)).map((x) => [x.type, x.value]));
  return { hour: Number(p.hour), dow: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday), dom: Number(p.day) }; };

// which in-Champ agents are due now: on, not paused, their hour (and weekday) now, and not already run today (Sydney)
export function pick(agents, now, today, pauseAll) {
  if (pauseAll) return []; const t = syd(now), dayOf = (ms) => new Date(ms).toLocaleDateString('en-CA', { timeZone: 'Australia/Sydney' });
  return (agents || []).filter((a) => a.inChamp && a.status === 'on' && a.cron && a.cron.hour === t.hour && (a.cron.dow == null || a.cron.dow === t.dow) && (a.cron.dom == null || a.cron.dom === t.dom))
    .filter((a) => !(a.runs || []).some((r) => dayOf(r.at) === today)).map((a) => a.id);
}
export async function due(now = Date.now()) { const v = await AG.view(); return pick(v.agents, now, sydToday(now), v.pauseAll); }

async function bumiNightly() {
  const ESGB = await import('./esg-bumi.mjs'), ids = Object.keys(((await kv.get('esg-index').catch(() => null)) || { ents: {} }).ents || {}).slice(0, 80), today = sydToday();
  let done = 0, skipped = 0, findings = 0, added = 0, closed = 0; const errs = [];
  for (const id of ids) {
    const r = await ESGB.audit(id, 'Bumi (nightly agent)', today).catch((e) => ({ error: e.message }));
    if (r.error) { if (/consultants/i.test(r.error)) skipped++; else errs.push(id + ': ' + r.error); continue; }
    done++; findings += (r.findings || []).length; added += r.added || 0; closed += r.closed || 0;
  }
  return { ok: !errs.length, lead: done + ' report' + (done === 1 ? '' : 's') + ' audited: ' + findings + ' open points, ' + added + ' new notes, ' + closed + ' closed',
    summary: skipped ? skipped + ' report(s) skipped: no consultants set up yet (Stakeholders › Consultants).' : '', error: errs.slice(0, 3).join('; ') };
}

async function clientDeadlines() {
  const E = await import('./esg.mjs'), EN = await import('./esg-notes.mjs'), EC = await import('./esg-control.mjs'), ESGB = await import('./esg-bumi.mjs');
  const ids = Object.keys(((await kv.get('esg-index').catch(() => null)) || { ents: {} }).ents || {}).slice(0, 120), today = sydToday(), end = new Date(Date.parse(today) + 90 * 864e5).toISOString().slice(0, 10);
  const BY = 'Deadline watch'; let notes = 0, reports = 0; const lines = [];
  for (const id of ids) {
    const e = await E.get(id); if (!e) continue;
    const items = E.CALENDAR.filter((d) => (e.std || []).includes(d.std) && d.when >= today && d.when <= end); if (!items.length) continue;
    const con = (((await EC.get(id).catch(() => null)) || {}).con || []).filter((x) => x.email), lead = ESGB.guessLead(con, {}, null) || con[0] || null;
    const have = ((await EN.list(id).catch(() => ({ notes: [] }))).notes || []).filter((n) => n.by === BY && !n.done); reports++;
    for (const d of items) {
      const fld = ('dl_' + d.std + '_' + d.when).replace(/[^\w]/g, ''), days = Math.round((Date.parse(d.when) - Date.parse(today)) / 864e5);
      const text = (lead ? '@' + lead.name + ' ' : '') + d.what + ': ' + days + ' days to go (' + d.when.slice(8, 10) + '/' + d.when.slice(5, 7) + '/' + d.when.slice(0, 4) + '). Check this report is on track. #deadline';
      const o = have.find((n) => n.fld === fld);
      if (o) { if (o.text !== text) await EN.set(id, o.id, { text, c: days <= 30 ? 'R' : 'A', due: d.when }, null, BY).catch(() => {}); continue; }
      const r = await EN.add(id, { sec: 'standards', c: days <= 30 ? 'R' : 'A', due: d.when, fld, fldName: d.std + ' deadline', text }, BY, '').catch(() => null);
      if (r && r.note) { notes++; lines.push(((e.org || {}).name || id) + ': ' + d.what + ' (' + days + ' days)'); }
    }
  }
  if (lines.length) { try { const S = await import('./shared.mjs'); await S.sendEmail({ subject: 'Champ deadline watch: ' + lines.length + ' new deadline note(s)', text: 'New deadline notes on your clients\' ESG reports:\n\n' + lines.join('\n') + '\n\nOpen Champ to see them on each report (Standards tab).', html: '<p>New deadline notes on your clients\' ESG reports:</p><ul>' + lines.map((l) => '<li>' + l.replace(/[<>&]/g, '') + '</li>').join('') + '</ul><p>Open Champ to see them on each report (Standards tab).</p>' }); } catch (e) { console.log('deadline email: ' + e.message); } }
  return { ok: true, lead: reports + ' report(s) checked: ' + notes + ' new deadline note(s) in the next 90 days', summary: lines.slice(0, 6).join('; ') };
}

async function champHealth() {
  const probs = [];
  const w = await kv.get('watch:run').catch(() => null); if (!w || Date.now() - (w.at || 0) > 30 * 3600e3) probs.push('the morning watch has not run in the last 30 hours');
  try { const r = await fetch('https://api.github.com/repos/sashi73/gkh-project-champ/actions/runs?per_page=20', { headers: { 'User-Agent': 'gkh-champ', Accept: 'application/vnd.github+json' } }); const j = await r.json();
    const full = (j.workflow_runs || []).find((x) => /full|nightly|comprehensive/i.test(x.name || '') && x.status === 'completed' && x.event === 'schedule');
    if (full && full.conclusion !== 'success') probs.push('the nightly test suite ' + full.conclusion + ' (' + String(full.created_at || '').slice(0, 10) + ')'); } catch (e) { console.log('health: github ' + e.message); }
  const late = (await AG.alerts()).filter((a) => a.id !== 'champ-health'); late.forEach((a) => probs.push(a.name + ': ' + a.why));
  if (probs.length) { try { const S = await import('./shared.mjs'); await S.sendEmail({ subject: 'Champ health check: ' + probs.length + ' thing(s) need you', text: probs.join('\n'), html: '<ul>' + probs.map((p) => '<li>' + p.replace(/[<>&]/g, '') + '</li>').join('') + '</ul>' }); } catch (e) { console.log('health email: ' + e.message); } }
  return { ok: !probs.length, lead: probs.length ? probs.length + ' thing(s) need you' : 'All clear: watch ran, tests passed, agents on time', error: probs.join('; ') };
}

async function muffy() {   // 🐶 each morning: read the GKH inbox for replies, bounces and opt-outs, find the day's decision-makers (5 a country), then start on their emails
  const C = await import('./crm.mjs'), S = await C.settings(), bits = [], errs = [];
  if (process.env.CRM_SMTP_HOST || process.env.CRM_IMAP_HOST) { const y = await C.sync().catch((e) => ({ error: e.message })); if (y.error) errs.push('inbox: ' + y.error); else bits.push(y.changes + ' inbox update(s)'); }
  let found = 0; if (S.auto && process.env.MONID_API_KEY) { const f = await C.find({ by: 'Muffy' }).catch((e) => ({ error: e.message })); if (f.error) errs.push('finding: ' + f.error); else { found = f.added; bits.push(f.added + ' new decision-maker(s)'); } }
  else if (!process.env.MONID_API_KEY) errs.push('add MONID_API_KEY to let Muffy find people');
  const q = await C.queue({ budgetMs: 9 * 60e3 }).catch((e) => ({ error: e.message })); if (q.error) errs.push('emails: ' + q.error); else bits.push(q.found + ' email(s) found, ' + q.left + ' still to look up');
  if (found) { try { const SH = await import('./shared.mjs'); await SH.sendEmail({ subject: 'Muffy: ' + found + ' decision-makers found today', text: 'Woof! Muffy found ' + found + ' decision-makers at ESG-active companies. He looks up their work emails through the day and writes a draft for each. Check and send from Champ › CRM.\n\n' + bits.join('\n'), html: '<p>Woof! Muffy found <b>' + found + '</b> decision-makers at ESG-active companies. He looks up their work emails through the day and writes a draft for each. Check and send from <b>Champ › CRM</b>.</p>' }); } catch (e) { console.log('muffy email: ' + e.message); } }
  return { ok: !errs.length, lead: bits.join('; ') || 'Nothing new', error: errs.join('; ') };
}
export async function muffyHourly() {   // between 8 am and 9 pm Sydney: the inbox, then the next few emails (not when Muffy is paused)
  const h = +new Intl.DateTimeFormat('en-AU', { timeZone: 'Australia/Sydney', hour: 'numeric', hourCycle: 'h23' }).format(new Date()); if (h < 8 || h > 21) return null;
  const c = await AG.check('muffy'); if (!c.go) return null;
  const C = await import('./crm.mjs');
  if (process.env.CRM_SMTP_HOST || process.env.CRM_IMAP_HOST) await C.sync().catch(() => null);
  return process.env.MONID_API_KEY ? C.queue({ budgetMs: 8 * 60e3 }) : null;
}

async function aiQuality() {   // 🧪 the weekly evals; an email when the score falls by 10 or more, or below 80
  const V = await import('./evals.mjs'), before = ((await V.view()).runs || [])[0], run = await V.runAll({ by: 'AI quality agent' }), sc = run.scores || {};
  const errs = run.results.filter((r) => r.error).map((r) => r.label + ': ' + r.error);
  const drop = before && before.scores && sc.overall != null && before.scores.overall - sc.overall >= 10;
  if (sc.overall != null && (drop || sc.overall < 80)) { try { const SH = await import('./shared.mjs'); const lines = run.results.filter((r) => !r.error).map((r) => r.label + ': ' + r.score + ' (' + [...r.cite.examples, ...r.fig.examples, ...((r.dec || {}).examples || [])].slice(0, 3).join('; ') + ')');
    await SH.sendEmail({ subject: 'Champ AI quality: score ' + sc.overall + (drop ? ' (down from ' + before.scores.overall + ')' : ''), text: 'The weekly evals scored ' + sc.overall + '. Citations ' + sc.citations + ', figures ' + sc.figures + ', decisions ' + sc.decisions + '.\n\n' + lines.join('\n') + '\n\nDetails: Champ › AI quality.', html: '<p>The weekly evals scored <b>' + sc.overall + '</b>' + (drop ? ' (down from ' + before.scores.overall + ')' : '') + '. Citations ' + sc.citations + ', figures ' + sc.figures + ', decisions ' + sc.decisions + '.</p><p>' + lines.join('<br>') + '</p><p>Details: Champ › AI quality.</p>' }); } catch (e) { console.log('evals email: ' + e.message); } }
  return { ok: !errs.length && sc.overall != null, lead: sc.overall == null ? 'No score' : 'Score ' + sc.overall + ' (citations ' + sc.citations + ', figures ' + sc.figures + ', decisions ' + sc.decisions + ')', error: errs.join('; ') };
}

const JOBS = { 'bumi-nightly': bumiNightly, 'client-deadlines': clientDeadlines, 'champ-health': champHealth, muffy, 'ai-quality': aiQuality };
export async function runOne(id) { const f = JOBS[id]; if (!f) return { error: 'Not an in-Champ agent' }; const c = await AG.check(id); if (!c.go) return { skipped: true, reason: c.reason };
  let r; try { r = await f(); } catch (e) { r = { ok: false, error: e.message }; }
  await AG.report(id, r); return r; }
export async function runDue(now) { const ids = await due(now), out = {}; for (const id of ids) out[id] = await runOne(id); return out; }
