// GKH Project Champ: 🗄 sustainability records (ESG › Reporting › Records).
// Two registers an auditor and a regulator ask for:
//   - the assumptions and judgements register (e.asm): every forward-looking statement and estimate with its basis, so the organisation
//     can show reasonable grounds for it; scenario inputs join it automatically (climate-scen.mjs)
//   - the records register: what Champ holds about how the report was prepared, and the date to keep it until. Australia's Corporations Act
//     requires sustainability records (working papers, methods, assumptions, evidence) to be kept for seven years; failing that is an offence.
// A report with records to keep cannot be deleted before that date.
import * as SCEN from './climate-scen.mjs';

export const AREAS = ['Scenario analysis', 'Transition plan', 'Climate targets', 'Financial effects', 'Physical risk', 'Scope 3 estimate', 'Emissions estimate', 'Materiality judgement', 'Other forward-looking statement'];
export const STATUS = ['Draft', 'Reviewed', 'Approved by the board'];
export const KEEP_YEARS = 7;
const FORWARD = new Set(['Scenario analysis', 'Transition plan', 'Climate targets', 'Financial effects', 'Physical risk', 'Other forward-looking statement']);
const str = (s, n = 400) => String(s ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, n);
const ymd = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? v : '');

export function cleanAsm(L) {
  return (Array.isArray(L) ? L : []).slice(0, 120).map((x) => { x = x && typeof x === 'object' ? x : {};
    return { id: str(x.id, 16).replace(/[^A-Za-z0-9]/g, '') || 'A' + Math.random().toString(36).slice(2, 10).toUpperCase(), area: AREAS.includes(x.area) ? x.area : 'Other forward-looking statement', text: str(x.text, 1000), basis: str(x.basis, 1500), source: str(x.source, 400), owner: str(x.owner, 80), date: ymd(x.date), status: STATUS.includes(x.status) ? x.status : 'Draft' }; })
    ;
}
// the register as the auditor sees it: the organisation's own lines, then the scenario inputs; a forward-looking line needs its basis
export function assumptions(e) {
  const own = cleanAsm((e || {}).asm).filter((x) => x.text).map((x) => ({ ...x, from: 'Register' })), derived = SCEN.assumptions(e).map((x, i) => ({ id: 'SCEN' + i, owner: '', date: '', status: 'From the data', ...x }));
  const gaps = own.filter((x) => FORWARD.has(x.area) && x.basis.length < 20).map((x) => x.area + ': "' + x.text.slice(0, 80) + (x.text.length > 80 ? '…' : '') + '" has no basis recorded. A forward-looking statement needs reasonable grounds.');
  derived.filter((x) => x.area === 'Scenario analysis' && !x.source).forEach((x) => gaps.push('Scenario analysis: "' + x.text.slice(0, 60) + '…" has no source recorded.'));
  return { list: own.concat(derived), own: own.length, derived: derived.length, gaps };
}
// keep until: seven years after the end of the reporting period (or the sign-off, if no period end is recorded)
export function keepUntil(e) {
  const o = (e || {}).org || {}, end = Date.parse(o.to || '') || ((e || {}).lock || {}).at || null; if (!end) return null;
  const d = new Date(end); d.setUTCFullYear(d.getUTCFullYear() + KEEP_YEARS); return d.toISOString().slice(0, 10);
}
// a report holds records worth keeping once it has been signed off, written up or packed for the auditor
export const hasRecords = (e) => !!(e && (e.lock || (e.lockHistory || []).length || (e.packs || []).length || (e.docs || []).length));
export function guardDelete(e, now = Date.now()) {
  const k = keepUntil(e); if (!hasRecords(e) || !k || Date.parse(k) <= now) return null;
  return 'This report\'s sustainability records must be kept until ' + new Date(Date.parse(k)).toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) + ' (seven years after the reporting period). It cannot be deleted before then.';
}
export function register(e) {
  const A = assumptions(e), d = (e || {}).docs || [], P = (e || {}).packs || [], L = (e || {}).lock, ser = (e || {}).scen && (e.scen.list || []).length;
  const rows = [
    ['Signed-off data and its fingerprint', L ? 'Locked ' + new Date(L.at).toISOString().slice(0, 10) + ' by ' + L.by : 'Not locked yet', !!L],
    ['Change log (who changed what, when)', ((e || {}).log || []).length + ' entries', ((e || {}).log || []).length > 0],
    ['Emissions workings and emission factors', 'In every evidence pack (workings.csv, factors.csv)', true],
    ['Assumptions and judgements register', A.own + ' recorded, ' + A.derived + ' from the scenario inputs' + (A.gaps.length ? '; ' + A.gaps.length + ' without a basis or source' : ''), A.own + A.derived > 0 && !A.gaps.length],
    ['Scenario analysis inputs and results', ser ? ser + ' scenarios' : 'None yet', !!ser],
    ['Directors\' declaration', (((e || {}).org || {}).auDeclStatus) || 'Not started', /Signed/.test((((e || {}).org || {}).auDeclStatus) || '')],
    ['Statements and reports written', d.length + ' versions', d.length > 0],
    ['Evidence packs for the auditor', P.length ? P.length + ', latest ' + new Date(P[P.length - 1].at).toISOString().slice(0, 10) : 'None yet', P.length > 0],
    ['Bills and source documents', 'In the Sustainability Vault (and in each evidence pack)', true],
  ].map(([what, state, ok]) => ({ what, state, ok }));
  return { keepUntil: keepUntil(e), years: KEEP_YEARS, protected: hasRecords(e), rows, assumptions: A };
}
