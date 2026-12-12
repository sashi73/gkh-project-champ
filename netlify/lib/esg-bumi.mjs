// 🌍 Bumi's audit of an ESG report. She acts like an auditor: every figure in the report is checked against the Sustainability Vault
//  of the same organisation and year (the months gathered, and the bills, invoices or certificates behind them).
//  A figure with nothing behind it, a figure that does not match the vault, a year with missing months, or vault figures with no document:
//  each becomes a 🗒 sticky note on the report's section, written by "Bumi", @mentioning the responsible consultant for that area
//  (E → the Environmental Lead, S → the Social Lead, G → the Governance Lead; anything else shared between the project lead and the QA auditor), tagged #proof #bumi and due on the matching task of the project plan (or in 7 days).
//  Her notes stay on the ESG report. Each gap is also an issue in the report's RAID log and, when the report runs as a project, in the plan's Issues
//  (one per gap, updated, resolved when the gap is gone); and she sets the plan's resources by her best guess, keeping any choice of yours.
//  Running the audit again does not repeat a note: an open note on the same figure stays, and a note whose gap is gone is ticked done by Bumi.
//  Bumi also makes an educated guess at the lead consultant (an area lead, never the project manager) and names them on the plan's lead tasks.
//  The last audit (the checklist) is kept as esgbumi:<id>, for the Excel and PDF download.
import * as kv from './kv.mjs';
import * as EN from './esg-notes.mjs';
import * as EC from './esg-control.mjs';
import * as V from './esg-vault.mjs';
import * as EP from './esg-project.mjs';
import * as Pl from './plan.mjs';
import * as PL from './policies.mjs';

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
const AREA_OF = { carbon: 'env', resources: 'env', scope3: 'env', workforce: 'soc', community: 'soc', org: 'gov', policies: 'gov' };
const ROLE_OF = { env: /environment/i, soc: /social/i, gov: /governance/i };
// the vault folder where the evidence for a measure is filed
const FOLDER_OF = (f) => (/^carbon\.(elec|green)|^resources\.energy/.test(f) ? 'energy' : /^carbon\./.test(f) ? 'fuel' : /^resources\.(water|waste)|^scope3\.(landfill|recycled)/.test(f) ? 'water'
  : /^scope3\./.test(f) ? 'travel' : /^(workforce|community)\./.test(f) ? 'people' : 'reports');
// the project plan task each area's work is due on
const TASK_OF = { env: /ghg|inventory|emission|data collection/i, scope3: /scope 3|supplier|inventory|data collection/i, soc: /social|workforce|stakeholder|data collection/i, gov: /governance|board|data collection/i,
  setup: /kick|setup|set up|data request|evidence list/i, vault: /evidence|data collection/i, qa: /review|qa|quality|assurance/i };
const AREA_NAME = { env: 'Environmental', soc: 'Social', gov: 'Governance', avoid: 'Carbon avoidance', scope3: 'Scope 3', setup: 'Setup', vault: 'Sustainability Vault', qa: 'QA' };

// 🧭 the project manager: the plan's manager, or the consultant titled project manager / project lead
const isPm = (x, pmName) => /project (manager|lead|director)/i.test(x.role || '') || (pmName && nameLike(x.name, pmName));
const nameLike = (a, b) => { const w = (s) => String(s || '').toLowerCase().replace(/^dr\.?\s+/, '').split(/\s+/).filter(Boolean); const A = w(a), B = w(b); return !!A.length && !!B.length && A[0] === B[0] && A[A.length - 1] === B[B.length - 1]; };
export function findPm(people, pmName) { return people.find((x) => /project (manager|lead|director)/i.test(x.role || '')) || people.find((x) => pmName && nameLike(x.name, pmName)) || null; }
// 🧑‍💼 Bumi's educated guess at the lead consultant: never the project manager; one of the area leads (E, S or G),
//  the one whose area has the most gaps (gaps: { env: n, soc: n, gov: n }), then the widest cover
export function guessLead(con, gaps, pmName) {
  const C = (con || []).filter((x) => x.email && !isPm(x, pmName)); if (!C.length) return null;
  gaps = gaps || {};
  const leadOf = (x) => Object.keys(ROLE_OF).filter((a) => /lead/i.test(x.role || '') && ROLE_OF[a].test(x.role || ''));
  const score = (x) => (/lead|principal|head/i.test(x.role || '') ? 100 : 0) + leadOf(x).reduce((t, a) => t + 10 + (gaps[a] || 0), 0) + (x.areas || []).length * 0.5 + (x.kind === 'Contractor' ? 0 : 1);
  return C.slice().sort((a, b) => score(b) - score(a))[0];
}

// 🎯 who answers: E gaps go to the Environmental Lead, S to the Social Lead, G to the Governance Lead
//  (the lead by title, else a lead with that area, else anyone with that area); everything else is shared in turn
//  between the project lead and the QA auditor.
export function areaLead(area, people) {
  const re = ROLE_OF[area], lead = (x) => /lead/i.test(x.role || ''), has = (x) => (x.areas || []).includes(area);
  return (re && people.find((x) => lead(x) && re.test(x.role || ''))) || people.find((x) => lead(x) && has(x)) || people.find(has) || null;
}
// 🗂 the plan's resources, Bumi's best guess by what each task is about
const TASK_WHO = [
  [/kick-?off|confirm the scope|charter|close-?out|sign-?off|handover|lessons|approv/i, 'pm'],
  [/validat|quality|\bqa\b|assurance|review|check/i, 'qa'],
  [/scope 3|supplier/i, 'env2'],
  [/social and governance/i, 'socgov'],
  [/scope 1|scope 2|ghg|emission|inventory|climate|carbon|energy|tcfd|target|transition|environment/i, 'env'],
  [/materiality|stakeholder|social|workforce|community|human rights/i, 'soc'],
  [/governance|board|ethics|polic/i, 'gov'],
  [/training|data request|template|evidence list|data collection|data-owner/i, 'setup'],
  [/draft|write|report|statement|recommend|sdg|disclos|design|publication/i, 'lead']];
export function taskPeople(name, people, pm, lead) {
  const rule = TASK_WHO.find((r) => r[0].test(name || '')); if (!rule) return null;
  const qa = people.find((x) => /\bqa\b|audit/i.test(x.role || '')) || people.find((x) => (x.areas || []).includes('qa'));
  const env = areaLead('env', people), soc = areaLead('soc', people), gov = areaLead('gov', people);
  const env2 = people.find((x) => x !== env && /lead/i.test(x.role || '') && ROLE_OF.env.test(x.role || '')) || env;
  const setup = people.filter((x) => x !== pm && x !== qa && (x.areas || []).includes('setup')).sort((a, b) => (/assist/i.test(b.role || '') ? 1 : 0) - (/assist/i.test(a.role || '') ? 1 : 0))[0] || lead;
  const W = { pm: [pm || lead], qa: [qa || lead], env: [env || lead], env2: [env2 || lead], socgov: [soc || lead, gov || lead], soc: [soc || lead], gov: [gov || lead], setup: [setup], lead: [lead] }[rule[1]];
  const names = [...new Set((W || []).filter(Boolean).map((x) => x.name))]; return names.length ? names : null;
}
// what no area lead covers is shared between the project manager (the project lead) and the QA auditor
export function sharePool(people, pm, lead) {
  const qa = people.find((x) => /\bqa\b|audit/i.test(x.role || '')) || people.find((x) => (x.areas || []).includes('qa'));
  return [pm || lead, qa].filter((x, i, a) => x && a.findIndex((y) => y && y.email === x.email) === i);
}

// 🔎 the findings: what an auditor would question
export function findings(e, vault) {
  const out = [], fy = yearOf(e), fyStart = (vault && vault.fyStart) || 1, recs = ((vault && vault.records) || []).filter((r) => fyOf(r.period, fyStart) === fy),
    docs = ((vault && vault.docs) || []).filter((d) => d.period && fyOf(d.period, fyStart) === fy);
  V.METRICS.forEach(([f, label, unit, how]) => {
    const [sec, k] = f.split('.'), v = Number((e[sec] || {})[k]);
    // Champ's estimates (own solar used on site, cost from a tariff) are left out: they are neither in the report's figure nor evidence
    if (!Number.isFinite(v) || v === 0) return;   // nothing entered: nothing to question
    const L = recs.filter((r) => r.metric === f && r.source !== 'Simulated'), u = unit ? ' ' + unit : '';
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

// 📜 the policies: only those this organisation should have, by its type and size (every company, its sector, listed, large) are raised when
//  missing; good-practice and optional policies never are. A draft awaiting approval, and an approved policy past its review date, are raised too.
export function policyFindings(st, today) {
  const out = [], base = (x) => ({ metric: 'policies.' + x.id, label: x.title, sec: 'policies', unit: '', report: null, vault: null, months: 0 });
  (st.rows || []).forEach((x) => {
    const why = x.label.replace(/^Recommended: /, '').replace(/^Recommended /, 'recommended ').replace(/^Required /, 'required ').replace(/^Expected /, 'expected ');
    if (x.expected && x.state === 'gap') out.push({ ...base(x), c: 'R', kind: 'Policy not in place', msg: x.title + ': ' + why.charAt(0).toLowerCase() + why.slice(1) + ', but the data says it is not in place. Champ can draft it in Governance › Policies for legal review and board approval.' });
    else if (x.expected && x.state === 'unknown') out.push({ ...base(x), c: 'A', kind: 'Policy not recorded', msg: x.title + ' (' + x.label.toLowerCase() + '): the report does not say whether it is in place. Record it, or draft it in Governance › Policies.' });
    else if (x.state === 'developing' || (x.expected && x.state === 'partly')) out.push({ ...base(x), c: 'A', kind: 'Policy not approved', msg: x.title + (x.version ? ' v' + x.version + ' is ' + String(x.draftStatus).toLowerCase() : ' is only partly in place') + ': complete it, have it reviewed and approved by the board, then record the approval date.' });
    if (x.state === 'approved' && x.reviewOn && x.reviewOn < today) out.push({ ...base(x), c: 'A', kind: 'Policy review overdue', msg: x.title + ' v' + x.version + ' was due for review on ' + x.reviewOn.slice(8, 10) + '/' + x.reviewOn.slice(5, 7) + '/' + x.reviewOn.slice(0, 4) + ': review it and record the new approval.' });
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
  const org = (e.org || {}).name || '';
  const vault = org ? await V.get(V.keyOf(org)).catch(() => null) : null;
  // the project plan, for the due dates and the plan's sticky notes
  const link = await EP.linkOf(id).catch(() => null), core = link && link.core, plan = core ? await Pl.get(core).catch(() => null) : null;
  const taskFor = (area) => { if (!plan) return null; const T = (plan.tasks || []).filter((t) => t.dur > 0); return T.find((t) => (TASK_OF[area] || TASK_OF.vault).test(t.name) && (t.pct || 0) < 100) || T.find((t) => (TASK_OF[area] || TASK_OF.vault).test(t.name)) || null; };
  const dueFor = (area) => { const t = taskFor(area); return t && t.ef && t.ef >= today ? t.ef : plusDays(today, 7); };

  const pm = findPm(people, plan && plan.charter && plan.charter.manager);
  const o0 = e.org || {}, listed = !!String(o0.listing || '').trim() && !/^(no|not listed|private|unlisted)/i.test(String(o0.listing));
  const { govApplies } = await import('./esg.mjs'), pst = PL.status(e, await PL.list(id).catch(() => []), govApplies(e), listed), PF = policyFindings(pst, today);
  const F0 = findings(e, vault).concat(PF), gaps = {}; F0.forEach((x) => { const a = AREA_OF[x.sec]; if (a) gaps[a] = (gaps[a] || 0) + 1; });
  const lead = guessLead(con, gaps, plan && plan.charter && plan.charter.manager), prev = await last(id);
  const pool = sharePool(people, pm, lead); let turn = 0;
  const assign = (x, area) => { let who = area ? areaLead(area, people) : null, a = area;
    if (!who) { who = pool.length ? pool[turn++ % pool.length] : null; a = who && /\bqa\b|audit/i.test(who.role || '') ? 'qa' : 'setup'; }
    return { ...x, owner: who ? who.name : '', email: who ? who.email : '', area: a, areaName: AREA_NAME[a] || a, due: dueFor(a) }; };
  const F = [];
  if (!vault) F.push(assign({ metric: 'vault', label: 'Sustainability Vault', sec: 'org', c: 'R', kind: 'No vault', report: null, vault: null, months: 0,
    msg: 'There is no Sustainability Vault for ' + (org || 'this organisation') + ' yet, so none of the figures can be traced to evidence. Please open the vault and file the year\'s bills, invoices and records.' }, null));
  F0.forEach((x) => F.push(assign(x, AREA_OF[x.sec] || null)));

  // 🗒 the report's sticky notes: one per finding, not repeated; Bumi ticks off her own notes whose gap has gone
  const SEC = (s) => (EN.SECS.includes(s) ? s : 'records');
  const have = ((await EN.list(id)).notes || []).filter((n) => n.by === BY);
  const fk = (f) => String(f || '').replace(/^(carbon|resources|scope3|workforce|community|org)[._]/, '').replace(/^policies\./, 'pol_');   // policies.<id> → pol_<id>: one note per policy (the notes keep letters, digits and _ only)   // carbon.elec (or an earlier carbon_elec) → elec, the form field's key
  const openBy = new Map(have.filter((n) => !n.done).map((n) => [n.sec + ':' + fk(n.fld), n]));
  let added = 0, closed = 0;
  for (const x of F) {
    const fld = fk(x.metric), text = (x.owner ? '@' + x.owner + ' ' : '') + x.msg + ' #proof #bumi', ok = SEC(x.sec) + ':' + fld;
    if (openBy.has(ok)) { const o = openBy.get(ok); x.note = o.id; if (o.text !== text || o.fld !== fld) await EN.set(id, o.id, { text, c: x.c, due: x.due, fld }, null, BY); continue; }   // the same gap: brought up to date (a new owner, figure or date)
    const r = await EN.add(id, { sec: SEC(x.sec), c: x.c, due: x.due, fld, fldName: x.label, text }, BY, '');
    if (r.note) { x.note = r.note.id; added++; }
  }
  const want = new Set(F.map((x) => SEC(x.sec) + ':' + fk(x.metric)));
  for (const n of have) if (!n.done && n.fld && !want.has(n.sec + ':' + fk(n.fld))) { const r = await EN.set(id, n.id, { done: true }, null, BY); if (r.note) closed++; }

  // 🧩 the ESG report's RAID log: one issue per gap (linked to its sticky note), resolved when the gap is gone
  let raidIssues = 0;
  { const R = ((await EC.get(id)) || {}).raid || [], A = { carbon: 'carbon', scope3: 'scope3', resources: 'resources', workforce: 'workforce', community: 'community', org: 'org' }, TAG = '🌍 Bumi: ', seen = new Set();
    for (const x of F) {
      seen.add(x.label); const o = R.find((q) => q.type === 'I' && String(q.title || '').indexOf(TAG + x.label + ':') === 0 && q.status !== 'Resolved');
      const it = { type: 'I', title: (TAG + x.label + ': ' + x.kind).slice(0, 200), detail: x.msg, area: A[x.sec] || 'other', owner: x.owner, priority: x.c === 'R' ? 'High' : 'Medium', status: o ? o.status : 'Open', date: '', action: (x.sec === 'policies' ? 'Draft or complete the policy in Governance › Policies, have it reviewed and approved by the board, and record the approval' : 'File the evidence in the Sustainability Vault and correct the figure if needed') + (x.due ? ', by ' + x.due.slice(8, 10) + '/' + x.due.slice(5, 7) + '/' + x.due.slice(0, 4) : '') + '. (Bumi\'s sticky note carries the due date to ' + (x.owner || 'the owner') + '\'s Today.)', note: x.note || '' };
      const r = await EC.save(id, 'raid', o ? { ...o, ...it, id: o.id } : it, BY); if (!r.error) raidIssues++;
    }
    for (const q of R) if (q.type === 'I' && String(q.title || '').indexOf(TAG) === 0 && q.status !== 'Resolved' && !seen.has(String(q.title).slice(TAG.length).split(':')[0])) await EC.save(id, 'raid', { ...q, status: 'Resolved', action: 'Closed by Bumi on ' + today + ': the evidence is now in the Sustainability Vault.' }, BY);
  }
  // 📌 the project plan: Bumi's best guess at each task's resources, and every gap as an issue (no sticky notes there)
  let planIssues = 0, leadSet = false, resSet = (prev && prev.resSet) || {}, resN = 0;
  if (plan && core) {
    for (let tries = 0; tries < 3; tries++) {
      const P = await Pl.get(core); if (!P) break;
      // 🗂 resources: a task still on a placeholder ("Lead ESG consultant", "ESG analyst") or on what Bumi put there before gets her best guess; a choice of yours is kept
      const before = (prev && prev.resSet) || {}, generic = ['Lead ESG consultant', 'ESG analyst'].concat(prev && prev.leadSet && prev.lead ? [prev.lead.name] : []);
      resSet = {}; resN = 0;
      (P.tasks || []).forEach((t) => {
        if (!(t.dur > 0) || !Array.isArray(t.res) || !t.res.length) return;
        const mine = (before[t.id] || []).concat(generic); if (!t.res.every((n) => mine.includes(n))) return;
        const want = taskPeople(t.name, people, pm, lead); if (!want) return;
        if (want.join('|') !== t.res.join('|')) { t.res = want; resN++; } resSet[t.id] = want;
      });
      leadSet = resN > 0 || Object.keys(resSet).length > 0;
      // 🧩 every gap is an issue on the plan, so the work to close it is tracked; one issue per gap, closed when the gap is gone
      const TAG = '🌍 Bumi: ', iss = (P.issues = P.issues || []), seen = new Set(); planIssues = 0;
      F.forEach((x) => {
        const title = (TAG + x.label + ': ' + x.kind).slice(0, 200), o = iss.find((q) => q.title.indexOf(TAG + x.label + ':') === 0 && q.status !== 'Resolved');
        const it = { title, detail: x.msg.slice(0, 800), priority: x.c === 'R' ? 'High' : 'Medium', owner: x.owner, due: x.due, status: o ? o.status : 'Open' };
        seen.add(x.label);
        if (o) { Object.assign(o, it); planIssues++; } else if (iss.length < 100) { iss.push({ id: 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), raised: today, resolution: '', ...it }); planIssues++; }
      });
      iss.forEach((q) => { if (q.title.indexOf(TAG) === 0 && q.status !== 'Resolved') { const lbl = q.title.slice(TAG.length).split(':')[0]; if (!seen.has(lbl)) { q.status = 'Resolved'; q.resolution = 'Closed by Bumi on ' + today + ': the evidence is now in the Sustainability Vault.'; } } });
      const pre = ('bumi:' + id + ':').replace(/[^\w: -]/g, '');
      (P.tasks || []).forEach((t) => (t.stickies || []).forEach((n) => { if (String(n.linked || '').indexOf(pre) === 0 && !n.done) { n.done = true; n.doneBy = BY; } }));   // Bumi's notes live on the ESG report only: any summary she left on the plan earlier is ticked off
      const s = await Pl.save(core, P, P.rev, BY); if (!s.conflict) break;
    }
  }
  const res = { at: Date.now(), by: String(by || '').slice(0, 80), org, year: yearOf(e), lead: lead ? { name: lead.name, role: lead.role || '', email: lead.email } : null, leadSet, project: core ? (link.name || core) : '', planIssues, resN, resSet, raidIssues,
    policies: { inPlace: pst.inPlace, expected: pst.expected, expectedMet: pst.expectedMet, raised: PF.length }, pm: pm ? pm.name : '', shared: pool.map((x) => x.name), added, closed, findings: F, people: people.map((x) => ({ name: x.name, areas: x.areas || [] })), noEmail: con.filter((x) => !x.email).map((x) => x.name) };
  await kv.set(key(id), res);
  return res;
}
