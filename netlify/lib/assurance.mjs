// GKH Project Champ: 📦 the assurance pack. One press gathers what an auditor asks for into one ZIP file:
//   README.txt           what is inside, the entity, the period, the lock and the data's fingerprint (SHA-256) to check data.json against
//   data.json, data.csv  every figure as signed off (data.json is exactly what the fingerprint covers)
//   workings.csv         each emissions line: the activity, the factor (and whether the set's default or the organisation's own), the result
//   factors.csv          the emission factors used, with their set and source
//   audit-trail.csv      every change: who, when, what (including lock and unlock, with the reason)
//   sign-off/            the directors' declaration (Australia), the review-desk decisions, the lock history
//   reports/             the latest written statement and report (text, by section)
//   evidence/            the bills and records filed in the Sustainability Vault (up to 80 files and 60 MB; the rest listed in evidence/INDEX.csv)
// The ZIP is kept in R2 (or the file store) and handed out by a short-lived link.
import * as kv from './kv.mjs';
import * as E from './esg.mjs';
import { zip } from './zip.mjs';
import * as REC from './sus-records.mjs';

const csvCell = (v) => { const t = v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v); return /[",\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };
const csv = (rows) => '\ufeff' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
const fmt = (n) => (n == null || n === '' ? '' : Math.round(+n * 1000) / 1000);
const safe = (s) => String(s || 'file').replace(/[^\w.\- ]+/g, '_').slice(0, 90);

export function workings(e) {
  const c = E.compute(e), em = c.em, cb = e.carbon || {}, s3 = e.scope3 || {}, rows = [['Scope', 'Source', 'Activity', 'Unit', 'Factor (kg CO2e per unit, implied)', 'Factor from', 'tCO2e']];
  const unit = (sec, k) => { const f = (E.SECTIONS.find((s) => s.id === sec) || { fields: [] }).fields.find((x) => x[0] === k); return f ? [f[1], typeof f[3] === 'string' ? f[3] : ''] : [k, '']; };
  const own = { diesel: 'fDiesel', petrol: 'fPetrol', jet: 'fJet', lpg: 'fLpg', gas: 'fGas' };
  Object.entries(em.s1 || {}).forEach(([k, t]) => { if (t == null) return; const q = cb[k], [lab, u] = unit('carbon', k); rows.push(['Scope 1', lab, q, u, q ? fmt((t * 1000) / q) : '', k === 'refrig' ? (cb.refGwp ? 'Own GWP' : 'Default GWP 1924') : cb[own[k]] != null && cb[own[k]] !== '' ? 'Own factor' : em.setLabel, fmt(t)]); });
  (em.elecSites || []).forEach((x) => { rows.push(['Scope 2 (location)', 'Electricity, ' + x.country, x.mwh, 'MWh', fmt(x.factor * 1000), x.set || em.setLabel, fmt(x.loc)]); rows.push(['Scope 2 (market)', 'Electricity, ' + x.country + ' less renewable ' + (x.green || 0) + ' MWh', x.mwh, 'MWh', '', 'Market-based', fmt(x.mkt)]); });
  Object.entries(em.s3 || {}).forEach(([k, t]) => { if (t == null) return; const q = k === 'fuelEnergy' ? null : s3[k], [lab, u] = k === 'fuelEnergy' ? ['Fuel- and energy-related activities (category 3)', ''] : unit('scope3', k); rows.push(['Scope 3', lab, q, u, q ? fmt((t * 1000) / q) : '', k === 'fuelEnergy' ? 'Derived from Scope 1 and 2' : 'Champ default or own', fmt(t)]); });
  rows.push(['Total', 'Scope 1 + 2 (location) + 3', '', '', '', '', fmt(em.total)], ['Total', 'Scope 1 + 2 (market) + 3', '', '', '', '', fmt(em.totalMkt)]);
  return { rows, set: em.setLabel };
}
function dataRows(e) { const rows = [['Section', 'Field', 'Value', 'Unit']]; E.SECTIONS.forEach((sec) => sec.fields.forEach((f) => { const v = (e[sec.id] || {})[f[0]]; if (v == null || v === '') return; rows.push([sec.title, f[1], v, typeof f[3] === 'string' ? f[3] : '']); })); return rows; }

async function evidence(e) {   // the vault's files, newest first, within the caps
  const SV = await import('./esg-vault.mjs'), v = await SV.get((e.org || {}).name).catch(() => null), docs = ((v && v.docs) || []).slice().sort((a, b) => (b.at || 0) - (a.at || 0));
  const out = [], index = [['File', 'Folder', 'Month', 'Size (bytes)', 'In this pack']]; let total = 0;
  for (const d of docs) {
    let buf = null; if (out.length < 80 && total < 60e6 && (d.size || 0) < 25e6) {
      try { const f = await SV.file(v.key, d.id); if (f.url) { const r = await fetch(f.url, { signal: AbortSignal.timeout(30000) }); if (r.ok) buf = Buffer.from(await r.arrayBuffer()); } else if (f.file) buf = Buffer.from(f.file, 'base64'); } catch (x) { buf = null; } }
    if (buf) { total += buf.length; out.push({ name: 'evidence/' + safe(d.folder || 'other') + '/' + safe(d.name), data: buf }); }
    index.push([d.name, d.folder || '', d.month || d.period || '', d.size || (buf ? buf.length : ''), buf ? 'yes' : 'no (see the vault)']);
  }
  return { files: out, index, vault: v ? v.name : '' };
}

export async function build(id, by) {
  const e = await E.get(id); if (!e) return { error: 'This reporting entity was not found', code: 404 };
  const o = e.org || {}, hash = await E.dataHash(e), when = new Date(), files = [];
  const W = workings(e), ev = await evidence(e), AU = E.compute(e).asrs;
  const docs = {}; for (const k of ['statement', 'report']) { const d = await kv.get('esgdoc:' + e.id + ':' + k).catch(() => null); if (d && d.sections) docs[k] = d; }
  const notes = await kv.get('esgnotes:' + e.id).catch(() => null);
  const readme = ['ASSURANCE PACK: ' + (o.name || '') + ', ' + (o.year || '') + (o.from ? ' (' + o.from + ' to ' + (o.to || '') + ')' : ''),
    'Prepared by GKH Project Champ for ' + by + ' on ' + when.toISOString().slice(0, 16).replace('T', ' ') + ' UTC.', '',
    e.lock ? 'DATA LOCKED on ' + new Date(e.lock.at).toISOString().slice(0, 10) + ' by ' + e.lock.by + ' after sign-off.' : 'NOTE: the data is NOT locked. Lock it in Champ once it is signed off, so the figures cannot change after this pack.',
    'Fingerprint of the signed-off data (SHA-256 of data.json): ' + hash + (e.lock ? (e.lock.hash === hash ? ' (matches the lock)' : ' (CHANGED since the lock: see the audit trail)') : ''), '',
    'Standards: ' + (e.std || []).join(', '), 'Factor set: ' + (W.set || ''), AU ? 'Australia: ' + (AU.group ? 'Group ' + AU.group : 'not in scope') + '; ' + (AU.classified.why || []).join(' ') : '', '',
    'Contents:', '  data.json / data.csv    every figure as signed off', '  workings.csv            each emissions line: activity, factor, result', '  factors.csv             the factors set and sources used',
    '  audit-trail.csv         every change, who and when', '  assumptions.csv         the assumptions and judgements register, with the basis and source of each',
    '  scenarios.csv           the quantified scenario analysis: inputs and results by scenario and year', '  RECORDS.txt             the sustainability records register and the date to keep them until', '  sign-off/               directors\' declaration, review decisions, lock history', '  reports/                the latest written statement and report', '  evidence/               files from the Sustainability Vault' + (ev.vault ? ' (' + ev.vault + ')' : ''), ''].filter((x) => x != null).join('\r\n');
  files.push({ name: 'README.txt', data: readme });
  files.push({ name: 'data.json', data: JSON.stringify(E.lockedData(e), null, 2) }, { name: 'data.csv', data: csv(dataRows(e)) }, { name: 'workings.csv', data: csv(W.rows) });
  const fac = [['Key', 'Label', 'Value', 'Source']]; Object.entries(e.efsrc || {}).forEach(([k, v]) => fac.push([k, (v || {}).label || '', (v || {}).value ?? '', (v || {}).source || (v || {}).url || ''])); fac.push(['set', W.set || '', '', 'Champ factor library']); files.push({ name: 'factors.csv', data: csv(fac) });
  files.push({ name: 'audit-trail.csv', data: csv([['When (UTC)', 'Who', 'What']].concat((e.log || []).slice().reverse().map((l) => [new Date(l.at).toISOString().slice(0, 19).replace('T', ' '), l.by, l.what]))) });
  { const C = E.compute(e), RG = C.records, SR = C.scen;
    files.push({ name: 'assumptions.csv', data: csv([['Area', 'Assumption or statement', 'Basis (reasonable grounds)', 'Source', 'Owner', 'Reviewed', 'Status', 'From']].concat(RG.assumptions.list.map((x) => [x.area, x.text, x.basis, x.source, x.owner, x.date, x.status, x.from]))) });
    files.push({ name: 'scenarios.csv', data: csv([['Scenario', 'Warming by 2100 (C)', 'Source', 'Year', 'Scope 1 (tCO2e)', 'Carbon price', 'Carbon cost (m)', 'Energy cost (m)', 'Physical loss (m)', 'Total (m)', '% of revenue', 'Material']].concat((SR.rows || []).map((r) => { const s = (SR.scenarios || []).find((x) => x.id === r.scenario) || {}; return [r.name, r.temp, s.source || '', r.year, r.emissions, r.price, fmt(r.carbon), fmt(r.energy), fmt(r.physical), fmt(r.total), fmt(r.pctRev), r.material == null ? '' : r.material ? 'yes' : 'no']; }))) });
    files.push({ name: 'RECORDS.txt', data: ['SUSTAINABILITY RECORDS REGISTER', '', RG.keepUntil ? 'Keep until: ' + RG.keepUntil + ' (' + RG.years + ' years after the reporting period).' : 'Keep for ' + RG.years + ' years after the reporting period (period end not recorded).', ''].concat(RG.rows.map((r) => (r.ok ? '[x] ' : '[ ] ') + r.what + ': ' + r.state)).concat(RG.assumptions.gaps.length ? ['', 'Gaps:'].concat(RG.assumptions.gaps.map((g) => '- ' + g)) : []).join('\r\n') }); }
  if (AU && AU.declaration) { const d = AU.declaration; files.push({ name: 'sign-off/directors-declaration.txt', data: [d.title, '', d.body, '', d.after, '', 'Directors: ' + (d.signed.join(', ') || '(not yet recorded)'), 'Date: ' + (d.date || ''), 'Status: ' + d.status, '', d.note].join('\r\n') }); }
  files.push({ name: 'sign-off/lock-history.csv', data: csv([['Locked', 'By', 'Fingerprint', 'Unlocked', 'By', 'Reason']].concat((e.lockHistory || []).map((h) => [new Date(h.at).toISOString().slice(0, 10), h.by, h.hash, new Date(h.unlockedAt).toISOString().slice(0, 10), h.unlockedBy, h.reason])).concat(e.lock ? [[new Date(e.lock.at).toISOString().slice(0, 10), e.lock.by, e.lock.hash, '', '', '(locked now)']] : [])) });
  if (notes) files.push({ name: 'sign-off/review-notes.json', data: JSON.stringify(notes, null, 2) });
  Object.entries(docs).forEach(([k, d]) => files.push({ name: 'reports/' + k + (d.lang && d.lang !== 'en' ? '-' + d.lang : '') + '.json', data: JSON.stringify({ written: d.at || d.written || null, lang: d.lang, sections: d.sections, decided: d.decided || undefined }, null, 2) }));
  files.push(...ev.files, { name: 'evidence/INDEX.csv', data: csv(ev.index) });
  const buf = zip(files), name = safe((o.name || 'Entity') + ' ' + (o.year || '')) + ' assurance pack.zip', key = 'esgpack/' + e.id + '/' + when.getTime() + '.zip';
  let link = null; const R2 = await import('./r2.mjs');
  if (R2.ready()) { await R2.put(key, buf, 'application/zip'); link = R2.presign('GET', key, { expires: 3600, download: name }); }
  else { await kv.putFile(key, buf, { type: 'application/zip' }); }
  await kv.update('esg:' + e.id, (cur) => { if (!cur) return cur; cur.packs = (cur.packs || []).concat([{ at: when.getTime(), by: String(by).slice(0, 60), key, size: buf.length, files: files.length, hash, locked: !!e.lock }]).slice(-20); return cur; }, () => null);
  return { name, key, url: link, size: buf.length, files: files.length, evidence: ev.files.length, evidenceListed: ev.index.length - 1, hash, locked: !!e.lock };
}
// a fresh link to a pack made earlier (the link lasts an hour)
export async function linkFor(id, key) {
  const e = await E.get(id); if (!e) return { error: 'Not found', code: 404 }; const p = (e.packs || []).find((x) => x.key === key); if (!p) return { error: 'That pack is not there any more', code: 404 };
  const R2 = await import('./r2.mjs'); if (R2.ready()) return { url: R2.presign('GET', key, { expires: 3600, download: safe(((e.org || {}).name || 'Entity') + ' ' + ((e.org || {}).year || '')) + ' assurance pack.zip' }) };
  const f = await kv.getFile(key); return f ? { file: f.buf.toString('base64'), name: 'assurance pack.zip' } : { error: 'The pack is not there any more', code: 404 };
}
