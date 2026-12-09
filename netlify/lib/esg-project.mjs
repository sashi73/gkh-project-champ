/* GKH Project Champ: 📋 an ESG & Sustainability report run as a project, set up in one step.
   - the program "ESG & Sustainability Program" (made once, then shared by every ESG project)
   - the project "<Company> ESG & Sustainability Project": a consulting plan scaled to the dates (Gantt, critical path), hourly
     consultant costs, the contract type and margin, and billing milestones (none for an internal project)
   - its Control tabs filled from the ESG report: stakeholders (the Sponsor first), RAID log and lessons; the charter drafted
   - linked both ways (esgproj:<eid> and plan.esgLink), so the work can be run from the ESG pane or the project view */
import * as kv from './kv.mjs';

export const PROGRAM = 'ESG & Sustainability Program';
const str = (v, n) => String(v ?? '').replace(/[\u0000-\u001F]/g, ' ').trim().slice(0, n);
const ymdOk = (s) => (/^\d{4}-\d{2}-\d{2}$/.test(String(s || '')) && !isNaN(Date.parse(s)) ? String(s) : '');
const d0 = (s) => new Date(s + 'T00:00:00Z'), ymd = (d) => d.toISOString().slice(0, 10);
const addDays = (s, n) => ymd(new Date(d0(s).getTime() + n * 864e5));
const isWork = (s) => { const w = d0(s).getUTCDay(); return w !== 0 && w !== 6; };
// working days from start to end, both counted
export function workDays(a, b) { let n = 0; for (let s = a; s <= b && n < 800; s = addDays(s, 1)) if (isWork(s)) n++; return n; }
// the end date after n working days from the start (the start counts)
export function endAfter(a, n) { let s = a, k = isWork(a) ? 1 : 0; while (k < n) { s = addDays(s, 1); if (isWork(s)) k++; } return s; }

// the default billing plan: the share of the contract raised at each milestone (they add up to 100%)
export const BILLING = [['Initiation complete', 20], ['Training and data collection complete', 30], ['Draft delivered', 20], ['Final delivery', 20], ['Close-out and handover', 10]];

// the consulting plan: [name, weight (share of the working days), who ('L' lead consultant, 'A' analyst, 'C' the client, no cost), predecessors (by key), key]
// milestones have weight 0; the data collection streams run side by side, so the critical path runs through Scope 3
const PHASES = [
  ['Initiation', [['Kick-off meeting with the sponsor and the ESG team', 0.03, 'L', [], 'k1'], ['Confirm the scope, reporting boundary, period and standards', 0.05, 'L', ['k1'], 'k2'],
    ['Project charter and plan approved', 0.03, 'L', ['k2'], 'k3'], ['Initiation complete', 0, '', ['k3'], 'm1']]],
  ['Training and data collection', [['ESG awareness and data-owner training', 0.06, 'L', ['m1'], 'k4'], ['Issue the data request templates and evidence list', 0.03, 'A', ['k4'], 'k5'],
    ['Collect Scope 1 and 2 activity data (fuel, electricity, refrigerants)', 0.15, 'A', ['k5'], 'k6'], ['Collect Scope 3 and supplier data', 0.18, 'A', ['k5'], 'k7'],
    ['Collect social and governance data', 0.12, 'A', ['k5'], 'k8'], ['Materiality assessment and stakeholder engagement', 0.12, 'L', ['k4'], 'k9'],
    ['Validate the data and close the gaps', 0.06, 'A', ['k6', 'k7', 'k8'], 'k10'], ['Training and data collection complete', 0, '', ['k9', 'k10'], 'm2']]],
  ['Analysis and drafting', [['GHG inventory and emission factors', 0.07, 'A', ['m2'], 'k11'], ['Targets, climate risks and SDG mapping', 0.05, 'L', ['m2'], 'k12'],
    ['Draft the Sustainability Statement and ESG Report', 0.09, 'L', ['k11', 'k12'], 'k13'], ['Draft delivered', 0, '', ['k13'], 'm3']]],
  ['Review and final delivery', [['Client review and comments', 0.06, 'C', ['m3'], 'k14'], ['Revisions and assurance readiness', 0.05, 'L', ['k14'], 'k15'],
    ['Management and board sign-off', 0.03, 'C', ['k15'], 'k16'], ['Final design and publication', 0.03, 'A', ['k16'], 'k17'], ['Final delivery', 0, '', ['k17'], 'm4']]],
  ['Close-out', [['Lessons learned and handover', 0.02, 'L', ['m4'], 'k18'], ['Close-out and handover', 0, '', ['k18'], 'm5']]]
];
const CRIT = ['k1', 'k2', 'k3', 'k4', 'k5', 'k7', 'k10', 'k11', 'k13', 'k14', 'k15', 'k16', 'k17', 'k18'];   // the longest path through the weights

// the plan's tasks for W working days: durations scaled, then the critical path trimmed or stretched to land exactly on W
export function buildTasks(W, o) {
  const sumCrit = CRIT.reduce((a, k) => a + PHASES.flatMap((p) => p[1]).find((t) => t[4] === k)[1], 0);
  const f = W / sumCrit, tasks = [], phases = [], id = {};
  PHASES.forEach((ph, i) => { phases.push({ id: 'ph' + (i + 1), name: ph[0] }); ph[1].forEach((t) => { id[t[4]] = 't' + (tasks.length + 1); tasks.push({ key: t[4], id: id[t[4]], name: t[0], phase: 'ph' + (i + 1), dur: t[1] ? Math.max(1, Math.round(t[1] * f)) : 0, who: t[2], predK: t[3] }); }); });
  const crit = () => tasks.filter((t) => CRIT.includes(t.key)).reduce((a, t) => a + t.dur, 0);
  // land on W: the longest critical tasks take the difference
  for (let g = 0, d = W - crit(); d !== 0 && g < 400; g++, d = W - crit()) { const L = tasks.filter((t) => CRIT.includes(t.key) && (d > 0 || t.dur > 1)).sort((a, b) => b.dur - a.dur); if (!L.length) break; L[0].dur += d > 0 ? 1 : -1; }
  // keep the side streams shorter than the critical path around them
  const T = (k) => tasks.find((t) => t.key === k);
  ['k6', 'k8'].forEach((k) => { T(k).dur = Math.min(T(k).dur, T('k7').dur); });
  T('k9').dur = Math.min(T('k9').dur, T('k5').dur + T('k7').dur + T('k10').dur);
  T('k12').dur = Math.min(T('k12').dur, T('k11').dur);
  const R = { L: { name: o.leadName || 'Lead ESG consultant', rate: o.rateLead, hpd: 6 }, A: { name: o.analystName || 'ESG analyst', rate: o.rateAnalyst, hpd: 7.5 }, C: { name: o.clientName || 'Client sustainability lead', rate: 0, hpd: 2 } };
  return { phases, tasks: tasks.map((t) => { const r = R[t.who]; return { id: t.id, name: t.name, phase: t.phase, dur: t.dur, pred: t.predK.map((k) => id[k]), pct: 0, status: 'Not started',
    ...(r ? { res: [r.name], qty: Math.round(t.dur * r.hpd * 10) / 10, crew: 1, unit: 'h', rate: r.rate, basis: r.rate ? t.dur + ' d x ' + r.hpd + ' h/d @ ' + r.rate + '/h' : 'Client time (not billed)' } : { res: [] }) }; }), ms: tasks.filter((t) => !t.dur).map((t) => t.id) };
}

// 🧩 the usual risks, issues, assumptions and dependencies of an ESG reporting engagement: used for any register the report has nothing in
const STARTER = {
  risks: [['Activity data arrives late or incomplete', 'Data owners are busy with year-end and the data sits in several systems.', 4, 4, 'Mitigate', 'Issue the data request in week 1 with due dates, and chase weekly.'],
    ['Scope 3 supplier data is not available', 'Suppliers have no carbon data, or answer slowly.', 4, 3, 'Mitigate', 'Use spend-based estimates first; replace them as supplier figures arrive.'],
    ['Evidence is not good enough for assurance', 'Figures are entered without invoices, meter readings or certificates behind them.', 3, 4, 'Mitigate', 'File the evidence in the Sustainability Vault as each figure is entered.'],
    ['Reporting standards or rules change during the cycle', 'Regulators update disclosure rules and emission factors.', 2, 3, 'Accept', 'Check the current versions at the start and before the final draft.'],
    ['Key people are not available for reviews and sign-off', 'Management and board calendars are full near reporting deadlines.', 3, 3, 'Mitigate', 'Book the review and sign-off meetings at kick-off.']],
  issues: [['The reporting boundary is not yet confirmed', 'Which entities and sites are in the report must be agreed before data collection.', 'High'],
    ['No data owner named for some areas', 'Each area of the report needs one person who provides and answers for its data.', 'Medium']],
  assumptions: [['Data owners answer data requests within five working days', 'High'], ['The emission factor set for the country is accepted by the client and the assurer', 'Medium'], ['The previous year\'s figures are available as the comparison', 'Medium']],
  deps: [['Finance year-end figures (revenue, spend by supplier)', 'Another team'], ['Utility bills, fuel cards and meter readings', 'Supplier'], ['Board approval of the final report', 'Approval']]
};
// ESG registers → the project's Control tabs
function controlFrom(ctl, sponsor, start, by) {
  const todayish = start;
  const stk = (ctl.stk || []).slice(0, 60);
  const stakeholders = stk.map((x, i) => ({ id: 's' + (i + 1), name: x.name, role: x.role || x.group || '', raci: x.raci || 'I', email: x.email || '', phone: x.phone || '' }));
  if (sponsor && !stakeholders.some((x) => x.name.toLowerCase() === sponsor.toLowerCase())) stakeholders.unshift({ id: 's0', name: sponsor, role: 'Sponsor', raci: 'A' });
  // the consultants doing the work: Responsible, with the parts of the report they cover
  (ctl.con || []).slice(0, 40).forEach((x, i) => { if (stakeholders.some((y) => y.name.toLowerCase() === String(x.name).toLowerCase())) return; stakeholders.push({ id: 'c' + (i + 1), ...conStk(x) }); });
  const R = (ctl.raid || []).filter((x) => !['Closed', 'Holds', 'Resolved', 'Delivered'].includes(x.status));
  const risks = R.filter((x) => x.type === 'R').map((x, i) => ({ id: 'r' + (i + 1), title: x.title, cause: x.detail || '', p: x.p || 3, i: x.i || 3, response: 'Mitigate', action: x.action || '', owner: x.owner || '', review: x.date || '', status: 'Open', raised: todayish }));
  const issues = R.filter((x) => x.type === 'I').map((x, i) => ({ id: 'i' + (i + 1), title: x.title, detail: x.detail || '', priority: x.priority || 'Medium', owner: x.owner || '', raised: todayish, due: x.date || '', status: x.status === 'In progress' ? 'In progress' : 'Open' }));
  const assumptions = R.filter((x) => x.type === 'A').map((x, i) => ({ id: 'a' + (i + 1), title: x.title, detail: x.detail || '', owner: x.owner || '', check: x.date || '', impact: x.impact || 'Medium', status: 'Unchecked', raised: todayish }));
  const extDeps = R.filter((x) => x.type === 'D').map((x, i) => ({ id: 'd' + (i + 1), title: x.title, kind: 'Client', party: x.owner || '', need: x.date || '', owner: x.owner || '', status: x.status === 'At risk' ? 'At risk' : 'Waiting', note: x.detail || '', raised: todayish }));
  const W = (n) => addDays(start, n), from = { risks: !!risks.length, issues: !!issues.length, assumptions: !!assumptions.length, extDeps: !!extDeps.length };
  if (!risks.length) STARTER.risks.forEach((r, i) => risks.push({ id: 'r' + (i + 1), title: r[0], cause: r[1], p: r[2], i: r[3], response: r[4], action: r[5], owner: '', review: W(14), status: 'Open', raised: start }));
  if (!issues.length) STARTER.issues.forEach((r, i) => issues.push({ id: 'i' + (i + 1), title: r[0], detail: r[1], priority: r[2], owner: '', raised: start, due: W(7), status: 'Open' }));
  if (!assumptions.length) STARTER.assumptions.forEach((r, i) => assumptions.push({ id: 'a' + (i + 1), title: r[0], detail: '', owner: '', check: W(10), impact: r[1], status: 'Unchecked', raised: start }));
  if (!extDeps.length) STARTER.deps.forEach((r, i) => extDeps.push({ id: 'd' + (i + 1), title: r[0], kind: r[1], party: '', need: W(10), owner: '', status: 'Waiting', raised: start }));
  const lessons = (ctl.lessons || []).slice(0, 60).map((x, i) => ({ id: 'l' + (i + 1), title: x.title || str(x.what, 120), category: 'ESG', phase: '', impact: x.kind === 'Went well' ? 'positive' : 'negative', what: x.what || '', cause: x.cause || '', rec: x.next || '', status: 'Draft', reuse: true, source: 'manual' }));
  return { stakeholders, risks, issues, assumptions, extDeps, lessons, from };
}

// a consultant (or contractor) as a project stakeholder: Responsible, with the parts of the report they cover
const AREAS = { env: 'Environmental', soc: 'Social', gov: 'Governance', avoid: 'Carbon avoidance and credits', scope3: 'Scope 3', setup: 'Setup', vault: 'Sustainability Vault', qa: 'QA' };
function conStk(x) { return { name: x.name, role: str((x.kind || 'Consultant') + (x.role ? ': ' + x.role : '') + ((x.areas || []).length ? ' (' + x.areas.map((a) => AREAS[a] || a).join(', ') + ')' : ''), 120), raci: 'R', email: x.email || '', phone: x.phone || '' }; }
// 🔁 the report's consultants into its project's stakeholders (added or updated, matched by email, else name); nothing when there is no project
export async function syncConsultants(eid, by) {
  const L = await linkOf(eid); if (!L || !L.core) return null;
  const Pl = await import('./plan.mjs'), EC = await import('./esg-control.mjs'), plan = await Pl.get(L.core); if (!plan) return null;
  const con = ((await EC.get(eid).catch(() => ({}))) || {}).con || []; if (!con.length) return { core: L.core, added: 0, updated: 0 };
  const S0 = plan.stakeholders = plan.stakeholders || []; let added = 0, updated = 0;
  for (const x of con) {
    const em = String(x.email || '').toLowerCase(), i = S0.findIndex((y) => (em && String(y.email || '').toLowerCase() === em) || String(y.name || '').toLowerCase() === String(x.name).toLowerCase()), st = conStk(x);
    if (i >= 0) { const was = JSON.stringify(S0[i]); S0[i] = { ...S0[i], ...st, raci: S0[i].raci || 'R' }; if (JSON.stringify(S0[i]) !== was) updated++; }
    else { S0.push({ id: 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), ...st }); added++; }
  }
  if (!added && !updated) return { core: L.core, added, updated };
  const r = await Pl.save(L.core, plan, plan.rev, by);
  return r && r.conflict ? { core: L.core, error: 'Someone was editing the project: try again.' } : { core: L.core, added, updated };
}

export async function linkOf(eid) { return (await kv.get('esgproj:' + eid).catch(() => null)) || null; }

// 📋 set it up: o = { start, end, days, ctype, rateLead, rateAnalyst, margin, contract, bill: [5 percentages], manager }
export async function setup(eid, o, by) {   // o.currency: a code (AUD, USD …); the plan's rates, budget and contract are in it
  const E = await import('./esg.mjs'), Pl = await import('./plan.mjs'), J = await import('./jobs.mjs'), PG = await import('./programs.mjs'), B = await import('./billing.mjs'), EC = await import('./esg-control.mjs');
  const e = await E.get(eid); if (!e) return { error: 'This reporting entity was not found', code: 404 };
  const was = await linkOf(e.id);
  if (was && was.core && (await Pl.get(was.core))) return { core: was.core, existed: true };
  // the dates: a start, and an end or a number of working days (one gives the other)
  const start = ymdOk(o.start); if (!start) return { error: 'Choose the start date.', code: 400 };
  let end = ymdOk(o.end), W = Math.round(Number(o.days) || 0);
  if (end) { if (end <= start) return { error: 'The end date must be after the start date.', code: 400 }; W = workDays(start, end); }
  else if (W > 0) end = endAfter(start, W); else return { error: 'Give the end date or the duration in working days.', code: 400 };
  if (W < 15 || W > 400) return { error: 'The project needs between 15 and 400 working days (it has ' + W + ').', code: 400 };
  const P = Pl.CTYPES, ctype = P[o.ctype] ? o.ctype : 'fixed', internal = ctype === 'internal';
  const num = (v, a, b, d) => { const n = Number(v); return isNaN(n) || v === '' || v == null ? d : Math.max(a, Math.min(b, n)); };
  const rateLead = num(o.rateLead, 0, 5000, 250), rateAnalyst = num(o.rateAnalyst, 0, 5000, 150), margin = internal ? 0 : num(o.margin, 0, 90, 20);
  const CT = await import('./countries.mjs'), want = str(o.currency, 3).toUpperCase(), currency = CT.CURRENCIES.includes(want) ? want : CT.CURRENCIES.includes(String((e.org || {}).currency || '')) ? e.org.currency : 'AUD';   // the project's currency: chosen on the form, else the report's
  if (o.currency && !CT.CURRENCIES.includes(want)) return { error: 'That currency is not known: use a code such as AUD, USD, GBP, MYR, SAR or SGD.', code: 400 };
  const pcts = BILLING.map((b, i) => num((o.bill || [])[i], 0, 100, b[1]));
  const tot = Math.round(pcts.reduce((a, b) => a + b, 0) * 10) / 10;
  if (!internal && tot !== 100) return { error: 'The billing milestones add up to ' + tot + '%: make them 100%.', code: 400 };
  // claim the link first, so two clicks never make two projects
  let mine = false;
  const again = !!o.again && was && was.core && !(await Pl.get(was.core));   // its plan is not here (e.g. still in the database after a switch to Blobs): set it up again
  await kv.update('esgproj:' + e.id, (x) => { mine = false; if (x && ((x.core && !again) || (x.pending && Date.now() - x.pending < 120000))) return x; mine = true; return { pending: Date.now(), by, was: again ? was.core : undefined }; }, () => null);
  if (!mine) { const x = await linkOf(e.id); return x && x.core ? { core: x.core, existed: true } : { error: 'The project is being set up already: wait a moment and open it again.', code: 409 }; }
  try {
    const org = e.org || {}, company = str(org.name || e.name, 100), pname = company + ' ESG & Sustainability Project', manager = str(o.manager, 80) || str(by, 80), sponsor = str(org.contact, 80);
    // the program (made once)
    const progs = await PG.list(); let prog = progs.find((p) => p.name.toLowerCase() === PROGRAM.toLowerCase());
    if (!prog) prog = (await PG.save({ name: PROGRAM, manager, objective: 'Sustainability Statements and ESG Reports for clients, run as projects: data collection, analysis, drafting and delivery.', status: 'active' }, by)).program;
    const core = await J.nextCore('P');
    await J.create({ core, name: company, email: str(org.contactEmail, 160), phone: str(org.contactPhone || org.phone, 40), suburb: str(org.country, 80), service: pname,
      summary: 'The ' + (org.year || '') + ' Sustainability Statement and ESG Report for ' + company + ', run as a project from the ESG & Sustainability pane.', program: prog.name, manager, sponsor, source: 'Project Champ' }, by);
    await J.setProgram(core, prog.name); await J.setStage(core, 'won', by);
    const T = buildTasks(W - 1, { rateLead, rateAnalyst, clientName: sponsor || undefined });   // a milestone falls on the working day after its task, so the work fills W - 1 days and the close-out lands on the end date
    const C = controlFrom((await EC.get(e.id).catch(() => ({}))) || {}, sponsor, start, by);
    const std = (e.std || []).join(', ');
    const plan = Pl.clean({ name: pname, start, weekends: false, esgLink: e.id, currency, phases: T.phases, tasks: T.tasks, ...C,
      charter: { objective: 'Deliver ' + company + '\'s ' + (org.year || '') + ' Sustainability Statement and ESG Report' + (std ? ' to ' + std : '') + ', on time and on budget, with every figure backed by evidence and ready for assurance.',
        background: str(org.about || (company + ' operates in ' + (org.industry || 'its sector') + (org.country ? ' in ' + org.country : '') + '.'), 800) + ' This project runs its ESG & Sustainability reporting cycle' + (org.from && org.to ? ' for the period ' + org.from.split('-').reverse().join('/') + ' to ' + org.to.split('-').reverse().join('/') : '') + '.',
        inScope: ['- Kick-off, scope, reporting boundary and standards confirmed', '- ESG awareness and data-owner training', '- Data collection: Scope 1 and 2, Scope 3 and suppliers, social and governance',
          '- Materiality assessment and stakeholder engagement', '- GHG inventory, targets, climate risks and SDG mapping', '- Draft and final Sustainability Statement and ESG Report', '- Assurance readiness: the evidence for each figure',
          '- Reporting boundary: ' + (org.boundary || 'to be confirmed') + (org.entities ? ' (' + str(org.entities, 300) + ')' : '')].join('\n'),
        outScope: ['- The external assurance engagement itself', '- Implementing reduction initiatives or capital works', '- Data outside the reporting period or boundary', '- Translation into other languages, unless agreed by change request'].join('\n'),
        deliverables: ['- Data request templates and evidence list', '- Training session and materials', '- GHG inventory (Scope 1, 2 and 3)', '- Materiality assessment and matrix', '- Draft Sustainability Statement and ESG Report', '- Final Sustainability Statement and ESG Report (PDF and Word)', '- Lessons learned and handover'].join('\n'),
        acceptance: 'The final report signed off by management' + (sponsor ? ' (' + sponsor + ')' : '') + '; every figure traced to its evidence; the disclosures meet ' + (std || 'the chosen standards') + '.',
        assumptions: 'Data owners are available for training and answer data requests within five working days. The emission factor set for ' + (org.country || 'the country') + ' is accepted by the client and the assurer.',
        customer: company, manager, docVersion: '0.1', docStatus: 'Draft' },
      budgetCfg: { cont: 10, res: 5, margin, gst: 10, ctype, gain: 50, pain: 50 } }, core);
    Pl.schedule(plan); const R0 = Pl.rollup(plan, start); plan.charter.budget = R0.BAC;
    plan.baseline = { at: Date.now(), by, finish: plan.tasks.reduce((a, t) => (t.ef && t.ef > a ? t.ef : a), ''), BAC: R0.BAC, why: 'Set up from the ESG & Sustainability report', tasks: Object.fromEntries(plan.tasks.map((t) => [t.id, { es: t.es, ef: t.ef, cost: Pl.taskCost(t) }])) };
    const s = await Pl.save(core, plan, 0, by); if (s && s.conflict) throw new Error('A plan already exists for ' + core);
    await Pl.setModule(core, 'swms', false); await Pl.setModule(core, 'bom', true);   // consulting work: no safe work method statement; the BOM / BOQ stays for any purchases
    let contract = 0;
    if (!internal) {
      contract = Math.round(Number(o.contract) || 0) || Math.round(R0.BAC * (1 + margin / 100) / 100) * 100;
      const msMap = Object.fromEntries(T.ms.map((tid, i) => [tid, pcts[i]]));
      const b = await B.saveBill(core, { contract, ms: msMap }, by); if (b.error) throw new Error(b.error);
    }
    await kv.set('esgproj:' + e.id, { core, at: Date.now(), by, program: prog.name, name: pname });
    return { core, name: pname, program: prog.name, start, end, days: W, ctype, currency, contract, budget: R0.BAC, tasks: plan.tasks.length, stakeholders: C.stakeholders.length, raid: C.risks.length + C.issues.length + C.assumptions.length + C.extDeps.length, risks: C.risks.length, issues: C.issues.length, fromReport: C.from };
  } catch (err) {
    await kv.update('esgproj:' + e.id, (x) => (x && x.core ? x : null), () => null).catch(() => {});   // free the claim, so it can be tried again
    return { error: 'The project could not be set up: ' + err.message, code: 500 };
  }
}
