// 🌍 Bumi's audit of an ESG report. She acts like an auditor: every figure in the report is checked against the Sustainability Vault
//  of the same organisation and year (the months gathered, and the bills, invoices or certificates behind them).
//  A figure with nothing behind it, a figure that does not match the vault, a year with missing months, or vault figures with no document:
//  each becomes a 🗒 sticky note on the report's section, written by "Bumi", @mentioning the responsible consultant for that area
//  (E → the Environmental Lead, S → the Social Lead, G → the Governance Lead; anything else shared between the project lead and the QA auditor), tagged #proof #bumi and due on the matching task of the project plan (or in 7 days).
//  On the project plan, each consultant gets one sticky note on their task summing up their gaps (kept up to date, never doubled).
//  Running the audit again does not repeat a note: an open note on the same figure stays, and a note whose gap is gone is ticked done by Bumi.
//  Bumi also makes an educated guess at the lead consultant, and names them on the plan's lead tasks if the plan still says "Lead ESG consultant".
//  The last audit (the checklist) is kept as esgbumi:<id>, for the Excel and PDF download.
import * as kv from './kv.mjs';
import * as EN from './esg-notes.mjs';
import * as EC from './esg-control.mjs';
import * as V from './esg-vault.mjs';
import * as EP from './esg-project.mjs';
import * as Pl from './plan.mjs';

export const BY = 'Bumi';
const idOf = (id) => String(id || '').replace(/[^A-Z0-9]/gi, '').slice(0, 24);
const key = (id) => 'esgbumi:' + id;
const r2 = (n) => Math.round(n * 100) / 100;
const fmt = (n) => (Math.abs(n) >= 1000 ? Math.round(n).toLocaleString('en-AU') : String(r2(n)));
const ymd = (d) => d.toISOString().slice(0, 10);
const plusDays = (s, n) => ymd(new Date(Date.parse(s + 'T00:00:00Z') + n * 86400000));
const fyOf = (period, start) => { const [y, m] = String(period).split('-').map(Number); return start <= 1 ? y : m >= start ? y + 1 : y; };
const yearOf = (e) => { const o = e.org || {}, m = String(o.year || '').match(/(\d{4})(?:\s*[-/]\s*(\d{2,4}))?/); if (m) return m[2] ? Number(m[2].length === 2 ? m[1].slice(0, 2) + m[2] : m[2]) : Number(m[1]); return o.to ? Number(String(o.to).slice(0, 4)) : null; };

// which area each part of the report belongs to: E (carbon, energy, water, waste, Scope 3), S (people, community), G (the organisation's own figures)
const AREA_OF = { carbon: 'env', resources: 'env', scope3: 'env', workforce: 'soc', community: 'soc', org: 'gov' };
const ROLE_OF = { env: /environment/i, soc: /social/i, gov: /governance/i };
// the vault folder where the evidence for a measure is filed
const FOLDER_OF = (f) => (/^carbon\.(elec|green)|^resources\.energy/.test(f) ? 'energy' : /^carbon\./.test(f) ? 'fuel' : /^resources\.(water|waste)|^scope3\.(landfill|recycled)/.test(f) ? 'water'
  : /^scope3\./.test(f) ? 'travel' : /^(workforce|community)\./.test(f) ? 'people' : 'reports');
// the project plan task each area's work is due on
const TASK_OF = { env: /ghg|inventory|emission|data collection/i, scope3: /scope 3|supplier|inventory|data collection/i, soc: /social|workforce|stakeholder|data collection/i, gov: /governance|board|data collection/i,
  setup: /kick|setup|set up|data request|evidence list/i, vault: /evidence|data collection/i, qa: /review|qa|quality|assurance/i };
const AREA_NAME = { env: 'Environmental', soc: 'Social', gov: 'Governance', avoid: 'Carbon avoidance', scope3: 'Scope 3', setup: 'Setup', vault: 'Sustainability Vault', qa: 'QA' };

// 🧑‍💼 Bumi's educated guess at the lead consultant: a lead / principal / director / manager title first, then Governance and Setup, then the widest cover
export function guessLead(con) {
  const C = (con || []).filter((x) => x.email); if (!C.length) return null;
  const score = (x) => (/lead|principal|director|head|manager|partner/i.test(x.role || '') ? 10 : 0) + ((x.areas || []).includes('setup') ? 3 : 0) + ((x.areas || []).includes('gov') ? 2 : 0)
    + (x.areas || []).length * 0.5 + (x.kind === 'Contractor' ? 0 : 1) + (x.influence === 'High' ? 0.5 : 0);
  return C.slice().sort((a, b) => score(b) - score(a))[0];
}

// 🎯 who answers: E gaps go to the Environmental Lead, S to the Social Lead, G to the Governance Lead
//  (the lead by title, else a lead with that area, else anyone with that area); everything else is shared in turn
//  between the project lead and the QA auditor.
export function areaLead(area, people) {
  const re = ROLE_OF[area], lead = (x) => /lead/i.test(x.role || ''), has = (x) => (x.areas || []).includes(area);
  return (re && people.find((x) => lead(x) && re.test(x.role || ''))) || people.find((x) => lead(x) && has(x)) || people.find(has) || null;
}
export function sharePool(people, lead) {
  const qa = people.find((x) => /\bqa\b|audit/i.test(x.role || '')) || people.find((x) => (x.areas || []).includes('qa'));
  return [lead, qa].filter((x, i, a) => x && a.findIndex((y) => y && y.email === x.email) === i);
}

// 🔎 the findings: what an auditor would question
export function findings(e, vault) {
  const out = [], fy = yearOf(e), fyStart = (vault && vault.fyStart) || 1, recs = ((vault && vault.records) || []).filter((r) => fyOf(r.period, fyStart) === fy),
    docs = ((vault && vault.docs) || []).filter((d) => d.period && fyOf(d.period, fyStart) === fy);
  V.METRICS.forEach(([f, label, unit, how]) => {
    const [sec, k] = f.split('.'), v = Number((e[sec] || {})[k]);
    if (!Number.isFinite(v) || v === 0) return;   // nothing entered: nothing to question
    const L = recs.filter((r) => r.metric === f), u = unit ? ' ' + unit : '';
    const base = { metric: f, label, sec, unit, report: v };
    if (!L.length) { out.push({ ...base, c: 'R', kind: 'No evidence', vault: null, months: 0, msg: label + ' is reported as ' + fmt(v) + u + ' for ' + (fy || 'the year') + ', but the Sustainability Vault has nothing behind it. Please file the bills, invoices or meter readings and enter the months.' }); return; }
    const t = L.reduce((a, r) => a + r.value, 0), vv = how === 'avg' ? t / L.length : t, months = new Set(L.map((r) => r.period)).size, issues = [];
    let c = 'G';
    const diff = vv ? Math.abs(v - vv) / Math.abs(vv) : 1;
    if (diff > 0.05 && Math.abs(v - vv) > 0.5) { issues.push('the report says ' + fmt(v) + u + ' but the vault adds up to ' + fmt(vv) + u + ' (' + Math.round(diff * 100) + '% apart)'); c = diff > 0.2 ? 'R' : 'A'; }
    if (months < 12) { issues.push('only ' + months + ' of 12 months are in the vault'); if (c === 'G') c = 'A'; }
    const hasDoc = L.some((r) => r.file) || docs.some((d) => d.folder === FOLDER_OF(f));
    if (!hasDoc) { issues.push('no bill, invoice or certificate is filed for it'); if (c === 'G') c = 'A'; }
    if (!issues.length) return;
    out.push({ ...base, c, kind: diff > 0.05 && Math.abs(v - vv) > 0.5 ? 'Does not match' : months < 12 ? 'Months missing' : 'No document', vault: r2(vv), months,
      msg: label + ' (' + (fy || 'the year') + '): ' + issues.join('; ') + '. Please check the figure and file the evidence in the Sustainability Vault.' });
  });
  return out;
}

export async function last(id) { id = idOf(id); return (await kv.get(key(id))) || null; }

// ▶ run the audit (by: who asked for it)
export async function audit(id, by, today) {
  id = idOf(id); const e = await kv.get('esg:' + id); if (!e) return { error: 'This reporting entity was not found', code: 404 };
  today = /^\d{4}-\d{2}-\d{2}$/.test(String(today || '')) ? today : ymd(new Date());
  const ctl = await EC.get(id); const con = (ctl && ctl.con) || [], people = con.filter((x) => x.email);
  if (!people.length) return { error: 'Set up the responsible consultants first (Stakeholders › Consultants, each with an email and an area): they are who Bumi\'s sticky notes go to.', code: 400 };
  const lead = guessLead(con), org = (e.org || {}).name || '';
  const vault = org ? await V.get(V.keyOf(org)).catch(() => null) : null;
  // the project plan, for the due dates and the plan's sticky notes
  const link = await EP.linkOf(id).catch(() => null), core = link && link.core, plan = core ? await Pl.get(core).catch(() => null) : null;
  const taskFor = (area) => { if (!plan) return null; const T = (plan.tasks || []).filter((t) => t.dur > 0); return T.find((t) => (TASK_OF[area] || TASK_OF.vault).test(t.name) && (t.pct || 0) < 100) || T.find((t) => (TASK_OF[area] || TASK_OF.vault).test(t.name)) || null; };
  const dueFor = (area) => { const t = taskFor(area); return t && t.ef && t.ef >= today ? t.ef : plusDays(today, 7); };

  const pool = sharePool(people, lead); let turn = 0;
  const assign = (x, area) => { let who = area ? areaLead(area, people) : null, a = area;
    if (!who) { who = pool.length ? pool[turn++ % pool.length] : null; a = who && /\bqa\b|audit/i.test(who.role || '') ? 'qa' : 'setup'; }
    return { ...x, owner: who ? who.name : '', email: who ? who.email : '', area: a, areaName: AREA_NAME[a] || a, due: dueFor(a) }; };
  const F = [];
  if (!vault) F.push(assign({ metric: 'vault', label: 'Sustainability Vault', sec: 'org', c: 'R', kind: 'No vault', report: null, vault: null, months: 0,
    msg: 'There is no Sustainability Vault for ' + (org || 'this organisation') + ' yet, so none of the figures can be traced to evidence. Please open the vault and file the year\'s bills, invoices and records.' }, null));
  findings(e, vault).forEach((x) => F.push(assign(x, AREA_OF[x.sec] || null)));

  // 🗒 the report's sticky notes: one per finding, not repeated; Bumi ticks off her own notes whose gap has gone
  const SEC = (s) => (EN.SECS.includes(s) ? s : 'records');
  const have = ((await EN.list(id)).notes || []).filter((n) => n.by === BY);
  const openBy = new Map(have.filter((n) => !n.done).map((n) => [n.fld, n]));
  let added = 0, closed = 0;
  for (const x of F) {
    const fld = x.metric.replace(/[^\w]/g, '_'), text = (x.owner ? '@' + x.owner + ' ' : '') + x.msg + ' #proof #bumi';
    if (openBy.has(fld)) { const o = openBy.get(fld); x.note = o.id; if (o.text !== text) await EN.set(id, o.id, { text, c: x.c, due: x.due }, null, BY); continue; }   // the same gap: brought up to date (a new owner, figure or date)
    const r = await EN.add(id, { sec: SEC(x.sec), c: x.c, due: x.due, fld, fldName: x.label, text }, BY, '');
    if (r.note) { x.note = r.note.id; added++; }
  }
  const want = new Set(F.map((x) => x.metric.replace(/[^\w]/g, '_')));
  for (const n of have) if (!n.done && n.fld && !want.has(n.fld)) { const r = await EN.set(id, n.id, { done: true }, null, BY); if (r.note) closed++; }

  // 📌 the project plan: one note per consultant on their task (updated, never doubled); the lead named on the lead tasks
  let planNotes = 0, leadSet = false;
  if (plan && core) {
    for (let tries = 0; tries < 3; tries++) {
      const P = await Pl.get(core); if (!P) break;
      planNotes = 0; leadSet = false;
      if (lead) (P.tasks || []).forEach((t) => { if (Array.isArray(t.res) && t.res.includes('Lead ESG consultant')) { t.res = t.res.map((n) => (n === 'Lead ESG consultant' ? lead.name : n)); leadSet = true; } });
      const pre = ('bumi:' + id + ':').replace(/[^\w: -]/g, '');
      (P.tasks || []).forEach((t) => (t.stickies || []).forEach((n) => { if (String(n.linked || '').indexOf(pre) === 0 && !n.done) { n.done = true; n.doneBy = BY; } }));   // the earlier summaries, whoever they were for
      const per = {}; F.forEach((x) => { if (x.owner) (per[x.owner] = per[x.owner] || []).push(x); });
      Object.keys(per).forEach((name) => {
        const L = per[name], area = L[0].area, T = (P.tasks || []).find((t) => t.id === (taskFor(area) || {}).id) || (P.tasks || []).find((t) => t.dur > 0); if (!T) return;
        const lk = ('bumi:' + id + ':' + name).replace(/[^\w: -]/g, '').slice(0, 80);
        const red = L.filter((x) => x.c === 'R').length;
        T.stickies = T.stickies || [];
        T.stickies.push({ id: 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), c: red ? 'R' : 'A', by: BY, at: Date.now(), due: L.map((x) => x.due).sort()[0] || '', linked: lk,
          text: '@' + name + ' Bumi found ' + L.length + ' evidence gap' + (L.length === 1 ? '' : 's') + ' in the ESG report' + (org ? ' for ' + org : '') + ': ' + L.slice(0, 4).map((x) => x.label).join(', ') + (L.length > 4 ? ' and ' + (L.length - 4) + ' more' : '') + '. The details are on the report\'s sticky notes. #proof #bumi' });
        planNotes++;
      });
      const s = await Pl.save(core, P, P.rev, BY); if (!s.conflict) break;
    }
  }
  const res = { at: Date.now(), by: String(by || '').slice(0, 80), org, year: yearOf(e), lead: lead ? { name: lead.name, role: lead.role || '', email: lead.email } : null, leadSet, project: core ? (link.name || core) : '', planNotes,
    added, closed, findings: F, people: people.map((x) => ({ name: x.name, areas: x.areas || [] })), noEmail: con.filter((x) => !x.email).map((x) => x.name) };
  await kv.set(key(id), res);
  return res;
}
