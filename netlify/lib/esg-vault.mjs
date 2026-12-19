// 🗄 The Sustainability vault: one per organisation, across every reporting year.
//   It keeps (1) the data as it is gathered, month by month (electricity, fuels, water, waste, safety, people…),
//   (2) the evidence behind it (bills, invoices, meter reads, certificates), filed by year and month, and
//   (3) the target, so the organisation can see year on year whether it is getting better and whether it is on track.
//   The analysis joins the vault's months with the ESG reports of the same organisation (a report is the authority for its year).
//   Storage: svault:<key> = { key, name, fyStart, target, records[], docs[], rev }; files in R2 under svault/<key>/ or kept here up to 3.5 MB.
//   Method: docs/ESG-REGISTRY.md §7c (the GKH ESG Progress Index).
import * as kv from './kv.mjs';
import * as E from './esg.mjs';
import * as LR from './lawreg.mjs';
import { COUNTRIES } from './countries.mjs';
import { STATES, STATE_ABBR } from './states.mjs';

const str = (s, n = 300) => String(s ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, n);
const num = (v) => { if (v === '' || v == null) return null; const n = Number(String(v).replace(/,/g, '')); return Number.isFinite(n) ? n : null; };
const r2 = (n, d = 1) => (n == null || !Number.isFinite(n) ? null : Math.round(n * 10 ** d) / 10 ** d);
const uid = () => Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase();
const MAX_FILE = 3.5 * 1024 * 1024;
export const keyOf = (name) => String(name || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

// the data gathered month by month: [field, label, unit, how a year adds up]
export const METRICS = [
  ['carbon.elec', 'Electricity bought', 'MWh', 'sum', 'Energy'], ['carbon.green', 'Renewable electricity', 'MWh', 'sum', 'Energy'], ['resources.energyMWh', 'Total energy used', 'MWh', 'sum', 'Energy'], ['resources.solarExport', 'Solar exported to the grid', 'MWh', 'sum', 'Energy'], ['cost.elec', 'Electricity cost', 'local currency', 'sum', 'Energy'],
  ['carbon.diesel', 'Diesel', 'L', 'sum', 'Fuels'], ['carbon.petrol', 'Petrol', 'L', 'sum', 'Fuels'], ['carbon.jet', 'Jet fuel', 'L', 'sum', 'Fuels'], ['carbon.lpg', 'LPG', 'L', 'sum', 'Fuels'], ['carbon.gas', 'Natural gas', 'GJ', 'sum', 'Fuels'], ['carbon.refrig', 'Refrigerant top-up', 'kg', 'sum', 'Fuels'],
  ['resources.waterWd', 'Water withdrawn', 'm3', 'sum', 'Water and waste'], ['resources.wasteT', 'Waste generated', 't', 'sum', 'Water and waste'], ['scope3.landfill', 'Waste to landfill', 't', 'sum', 'Water and waste'], ['scope3.recycled', 'Waste recycled', 't', 'sum', 'Water and waste'],
  ['scope3.freight', 'Freight', 'tonne-km', 'sum', 'Value chain'], ['scope3.air', 'Flights', 'passenger-km', 'sum', 'Value chain'], ['scope3.car', 'Business car travel', 'km', 'sum', 'Value chain'], ['scope3.hotel', 'Hotel nights', 'nights', 'sum', 'Value chain'], ['scope3.purch', 'Purchased goods and services', 'k$', 'sum', 'Value chain'], ['scope3.supplierT', 'Supplier emissions (your share)', 'tCO2e', 'sum', 'Value chain'],
  ['workforce.fte', 'Workforce', 'FTE', 'avg', 'People and safety'], ['workforce.hours', 'Hours worked', 'hours', 'sum', 'People and safety'], ['workforce.injuries', 'Recordable injuries', '', 'sum', 'People and safety'], ['workforce.deaths', 'Fatalities', '', 'sum', 'People and safety'],
  ['workforce.hires', 'New hires', '', 'sum', 'People and safety'], ['workforce.leavers', 'Leavers', '', 'sum', 'People and safety'], ['community.invest', 'Community investment', '$', 'sum', 'People and safety'], ['org.revenue', 'Revenue', 'M', 'sum', 'Business']];
// ❓ what each measure is, its unit, how the year adds up and what it feeds (shown beside the measure, and given to Champ when it explains a tab)
export const METRIC_HELP = {
  'carbon.elec': 'All grid electricity bought in the month, in MWh (1 MWh = 1,000 kWh), from the bills or the meter readings. It gives Scope 2 emissions (location-based and market-based) and energy use.',
  'carbon.green': 'Renewable electricity in MWh: the part of the electricity bought covered by renewable contracts or certificates (green tariff, PPA, RECs), which lowers market-based Scope 2, plus solar from your own panels used on site. When a bill shows only the solar exported, Champ simulates the solar used on site from the daily grid use (greyed, marked Simulated): it adds to the energy used and does not change Scope 2. Type a figure to replace it.',
  'resources.energyMWh': 'All energy used, from fuels and electricity, in MWh. Leave it blank and it is worked out from the fuels and electricity (shown greyed). It gives energy intensity.',
  'cost.elec': 'What the electricity cost in the month, in the site\'s own currency: from the bill (usage, supply charge, less any solar credit), or worked out from the site\'s tariff (greyed) when there is no bill. Optional.',
  'resources.solarExport': 'Electricity from your own solar panels sent to the grid (the "solar export" or feed-in line on the bill). Kept for the record: it is not renewable electricity you bought and does not reduce Scope 2.',
  'carbon.diesel': 'Diesel burnt in vehicles, generators and equipment you own or control, in litres. Scope 1.', 'carbon.petrol': 'Petrol burnt in vehicles and equipment you own or control, in litres. Scope 1.',
  'carbon.jet': 'Jet fuel (Jet A-1) burnt in aircraft you operate, in litres. Scope 1.', 'carbon.lpg': 'LPG used in forklifts, kitchens or heating, in litres. Scope 1.', 'carbon.gas': 'Natural gas used, in GJ, as on the gas bill. Scope 1.',
  'carbon.refrig': 'Refrigerant gas topped up in air conditioning and refrigeration, in kg (what was added is what leaked). Scope 1, at the gas\'s global warming potential.',
  'resources.waterWd': 'Water taken from the mains, bores, rivers or rainwater in the month, in cubic metres (m3). It gives water use and water intensity.',
  'resources.wasteT': 'All waste produced, in tonnes, from the waste contractor\'s reports.', 'scope3.landfill': 'Waste sent to landfill, in tonnes. Scope 3 category 5.', 'scope3.recycled': 'Waste recycled or composted, in tonnes. Scope 3 category 5, and the share diverted from landfill.',
  'scope3.freight': 'Goods moved for you by others, in tonne-km (tonnes carried times km travelled). Scope 3 category 4.', 'scope3.air': 'Business flights, in passenger-km, from the travel agent. Scope 3 category 6.',
  'scope3.car': 'Business travel in cars you do not own (hire cars, taxis, own cars claimed), in km. Scope 3 category 6.', 'scope3.hotel': 'Hotel nights on business. Scope 3 category 6.',
  'scope3.purch': 'Money spent on goods and services in the month, in thousands (k) of the report currency. Scope 3 category 1, estimated from spend.', 'scope3.supplierT': 'Emissions your suppliers report for what they made for you (your share), in tCO2e. Replaces the spend estimate where you have it.',
  'workforce.fte': 'Full-time equivalent employees at the month end (two half-time staff count as one). The year shows the average of the months, not the sum.',
  'workforce.hours': 'Total hours worked by employees (and contractors you count) in the month. It gives the LTIFR: lost-time injuries per million hours worked.',
  'workforce.injuries': 'Recordable injuries in the month (needing more than first aid). Added up for the year.', 'workforce.deaths': 'Work-related fatalities in the month. Leave blank if none were recorded; type 0 to show none occurred.',
  'workforce.hires': 'Employees who joined in the month.', 'workforce.leavers': 'Employees who left in the month (any reason). With the workforce it gives the turnover rate.',
  'community.invest': 'Money given to community programmes, donations and sponsorships in the month, in the report currency.',
  'org.revenue': 'Revenue (turnover) booked in the month, in millions of the report currency: 26.05 means 26.05 million. The year column adds the months (the total should match the revenue in the financial statements). It is used only to work out intensities, such as tCO2e, MWh and m3 of water per million of revenue, so the figures stay comparable as the business grows.' };
const MK = new Map(METRICS.map((m) => [m[0], m]));
export const FOLDERS = [['reports', '📘 Published reports'], ['energy', '⚡ Energy bills'], ['fuel', '⛽ Fuel'], ['water', '💧 Water and waste'], ['travel', '✈ Travel and freight'], ['people', '👥 People and safety'], ['governance', '⚖ Governance'], ['certs', '🏅 Certificates'], ['other', '🗂 Other']];
const FK = new Set(FOLDERS.map((f) => f[0]));

// ---------- the vault document ----------
const blank = (key, name) => ({ key, name, fyStart: 1, target: {}, records: [], docs: [], rev: 0 });
export async function get(key) { key = keyOf(key); return key ? (await kv.get('svault:' + key)) || null : null; }
function cleanTarget(t) {
  t = t && typeof t === 'object' ? t : {};
  return { baseYear: num(t.baseYear), baseT: num(t.baseT), tgtPct: num(t.tgtPct) == null ? null : Math.max(0, Math.min(100, num(t.tgtPct))), tgtYear: num(t.tgtYear), nzYear: num(t.nzYear), scope: ['1+2', '1+2+3'].includes(t.scope) ? t.scope : '1+2' };
}

// every organisation with an ESG report or a vault, with its reports by year
export async function orgs() {
  const idx = ((await kv.get('esg-index')) || { ents: {} }).ents || {}, vi = ((await kv.get('svault-index')) || { v: {} }).v || {}, out = {};
  Object.values(idx).forEach((x) => { const k = keyOf(x.name); if (!k) return; const o = out[k] = out[k] || { key: k, name: x.name, reports: [], vault: false }; o.reports.push({ id: x.id, year: x.year || '' }); });
  Object.values(vi).forEach((v) => { const o = out[v.key] = out[v.key] || { key: v.key, name: v.name, reports: [] }; o.vault = true; o.records = v.records; o.docs = v.docs; o.updated = v.updated; });
  return Object.values(out).sort((a, b) => a.name.localeCompare(b.name));
}
export async function touchIndex(v) { await kv.update('svault-index', (x) => { x.v = x.v || {}; x.v[v.key] = { key: v.key, name: v.name, records: v.records.length, docs: v.docs.length, updated: Date.now() }; return x; }, () => ({ v: {} })); }
async function reportsOf(key) {
  const idx = ((await kv.get('esg-index')) || { ents: {} }).ents || {}, L = [];
  for (const x of Object.values(idx)) if (keyOf(x.name) === key) { const e = await E.get(x.id); if (e) L.push(e); }
  return L;
}
const fyOf = (period, start) => { const [y, m] = period.split('-').map(Number); return start <= 1 ? y : m >= start ? y + 1 : y; };   // a financial year is named after the year it ends in
const yearOfReport = (e) => { const o = e.org || {}, m = String(o.year || '').match(/(\d{4})(?:\s*[-/]\s*(\d{2,4}))?/); if (m) return m[2] ? Number(m[2].length === 2 ? m[1].slice(0, 2) + m[2] : m[2]) : Number(m[1]); return o.to ? Number(o.to.slice(0, 4)) : null; };

export async function open(key, name, by) {
  key = keyOf(key || name); if (!key) return { error: 'Name the organisation', code: 400 };
  let v = await get(key);
  if (!v) {
    const reps = await reportsOf(key), last = reps.sort((a, b) => (yearOfReport(b) || 0) - (yearOfReport(a) || 0))[0], o = (last && last.org) || {}, c = (last && last.climate) || {}, cb = (last && last.carbon) || {};
    v = blank(key, str(name || o.name || key, 120)); v.fyStart = o.from ? Number(o.from.slice(5, 7)) || 1 : 1;
    v.target = cleanTarget({ baseYear: cb.baseYear, baseT: cb.baseT, tgtPct: c.tgtPct, tgtYear: c.tgtYear, nzYear: num(String(c.netZero || '').match(/\d{4}/)), scope: '1+2' });
    v.created = Date.now(); v.by = str(by, 80);
    const fresh = v; v = await kv.update('svault:' + key, (x) => x || fresh, () => null);   // created once: a vault another person opened at the same moment is kept
    await touchIndex(v);
  }
  return { vault: v };
}

// ---------- 🏢 optional detail: sites (offices, warehouses, plants) and vehicles (with their fuel cards) ----------
// Off by default: a figure for the month is typed once, lumped together. Switched on for Energy, Fuels or Water and waste, each measure
// is typed per site (and per vehicle for the liquid fuels), beside a "Not allocated" figure for the rest; the month's total is always the
// sum of them all, so the report, the index and the target are the same whichever way the data is kept.
export const DETAIL = {
  energy: { cat: 'Energy', label: 'by site', metrics: ['carbon.elec', 'carbon.green', 'resources.energyMWh', 'resources.solarExport', 'cost.elec'] },
  fuels: { cat: 'Fuels', label: 'by site and vehicle', metrics: ['carbon.diesel', 'carbon.petrol', 'carbon.jet', 'carbon.lpg', 'carbon.gas', 'carbon.refrig'], vehicles: ['carbon.diesel', 'carbon.petrol', 'carbon.lpg', 'carbon.jet'] },
  water: { cat: 'Water and waste', label: 'by site', metrics: ['resources.waterWd', 'resources.wasteT', 'scope3.landfill', 'scope3.recycled'] } };
export const SITE_KINDS = ['Office', 'Warehouse or depot', 'Plant or factory', 'Retail store', 'Data centre', 'Laboratory', 'Site or project', 'Residential or accommodation', 'Other'];
export const VEH_KINDS = ['Car', 'Ute or 4WD', 'Van', 'Truck', 'Bus', 'Motorcycle', 'Forklift', 'Generator', 'Plant or machinery', 'Boat', 'Aircraft', 'Other'];
export const VEH_FUELS = [['Diesel', 'carbon.diesel'], ['Petrol', 'carbon.petrol'], ['LPG', 'carbon.lpg'], ['Jet fuel', 'carbon.jet'], ['Hybrid (petrol)', 'carbon.petrol'], ['Electric', ''], ['Other', '']];
export const fuelMetric = (fuel) => ((VEH_FUELS.find((f) => f[0] === fuel) || [])[1] || '');
const groupOf = (metric) => Object.keys(DETAIL).find((g) => DETAIL[g].metrics.includes(metric)) || null;
// a record's site: '' (not allocated), or a site or vehicle of this vault that can carry this measure; null when it cannot
function siteOk(v, metric, site) {
  site = str(site, 24); if (!site) return '';
  const g = groupOf(metric); if (!g) return null;
  if ((v.sites || []).some((x) => x.id === site)) return site;
  const veh = (v.vehicles || []).find((x) => x.id === site); if (veh && (DETAIL[g].vehicles || []).includes(metric) && fuelMetric(veh.fuel) === metric) return site;
  return null;
}
const money = (v) => { const n = num(v); return n != null && n >= 0 && n < 1e5 ? Math.round(n * 1e5) / 1e5 : null; };
const area = (v) => { const n = num(v); return n != null && n >= 0 && n < 1e8 ? n : null; };
function cleanSite(x, old) { return { id: old ? old.id : 'S' + uid(), name: str(x.name, 80) || 'Site', country: str(x.country, 60), state: str(x.state, 60), kind: SITE_KINDS.includes(x.kind) ? x.kind : 'Office', area: area(x.area), meter: str(x.meter, 60), entity: str(x.entity, 120), note: str(x.note, 200), retired: !!x.retired, at: Date.now(),
  rate: money(x.rate), supply: money(x.supply), currency: str(x.currency, 3).toUpperCase(), tariffNote: str(x.tariffNote, 200), fit: money(x.fit),
  gridF: num(x.gridF) > 0 && num(x.gridF) < 3 ? Math.round(num(x.gridF) * 10000) / 10000 : null,   // a grid factor for a site whose country has none in the library (kgCO2e/kWh)
  solarKw: num(x.solarKw) > 0 && num(x.solarKw) < 100000 ? Math.round(num(x.solarKw) * 100) / 100 : null, dayShare: num(x.dayShare) >= 5 && num(x.dayShare) <= 95 ? Math.round(num(x.dayShare)) : null }; }
function cleanVeh(x, old) { const c = String(x.card4 || '').replace(/\D/g, '').slice(-4);   // a fuel card is kept by its last four digits only
  const yr = num(x.year); return { id: old ? old.id : 'V' + uid(), name: str(x.name, 80) || 'Vehicle', rego: str(x.rego, 20).toUpperCase(), kind: VEH_KINDS.includes(x.kind) ? x.kind : 'Car', fuel: VEH_FUELS.some((f) => f[0] === x.fuel) ? x.fuel : 'Diesel', own: ['Owned', 'Leased', 'Hired'].includes(x.own) ? x.own : 'Owned',
    card4: c.length === 4 ? c : '', cardCo: str(x.cardCo, 40), site: str(x.site, 24), year: yr > 1950 && yr < 2100 ? yr : null, note: str(x.note, 200), retired: !!x.retired, at: Date.now() }; }
export async function saveSetup(key, body, by) {
  key = keyOf(key); let err = null;
  const v = await kv.update('svault:' + key, (x) => {
    if (!x) { err = { error: 'Open the vault first', code: 404 }; return x; }
    const used = new Set((x.records || []).map((r) => r.site).filter(Boolean));   // a site or vehicle with data is retired, never deleted, so its months stay
    if (body.detail && typeof body.detail === 'object') { x.detail = { ...(x.detail || {}) }; Object.keys(DETAIL).forEach((g) => { if (g in body.detail) x.detail[g] = !!body.detail[g]; }); }
    if (Array.isArray(body.sites)) { const old = new Map((x.sites || []).map((s) => [s.id, s])), kept = body.sites.slice(0, 200).map((s) => cleanSite(s || {}, old.get(s && s.id)));
      (x.sites || []).forEach((s) => { if (!kept.some((k) => k.id === s.id) && used.has(s.id)) kept.push({ ...s, retired: true }); }); x.sites = kept; }
    if (Array.isArray(body.vehicles)) { const old = new Map((x.vehicles || []).map((s) => [s.id, s])), kept = body.vehicles.slice(0, 500).map((s) => cleanVeh(s || {}, old.get(s && s.id)));
      (x.vehicles || []).forEach((s) => { if (!kept.some((k) => k.id === s.id) && used.has(s.id)) kept.push({ ...s, retired: true }); }); x.vehicles = kept; }
    (x.vehicles || []).forEach((k) => { if (k.site && !(x.sites || []).some((s) => s.id === k.site)) k.site = ''; });
    simulateSolar(x); simulateCost(x); x.rev = (x.rev || 0) + 1; x.updated = Date.now(); return x;
  }, () => null);
  if (err) return err;
  await touchIndex(v);
  return { vault: v };
}

// ---------- 📅 the months: one value per metric per month (adding the same month again replaces it) ----------
export async function saveData(key, body, by) {
  key = keyOf(key); if (Array.isArray(body.set) && body.set.length > 600) return { error: 'Send at most 600 values at a time (this file has ' + body.set.length + '): the console sends them in batches.', code: 400 };
  const set = Array.isArray(body.set) ? body.set : [], del = new Set((Array.isArray(body.del) ? body.del : []).map(String));
  let err = null;
  const v = await kv.update('svault:' + key, (x) => {
    if (!x) { err = { error: 'Open the vault first', code: 404 }; return x; }
    x.records = (x.records || []).filter((r) => !del.has(r.id));
    set.forEach((s) => {
      const period = /^\d{4}-(0[1-9]|1[0-2])$/.test(String(s.period || '')) ? s.period : null, m = MK.get(String(s.metric || '')), val = num(s.value), site = siteOk(x, m && m[0], s.site);
      if (!period || !m || site == null) return;
      const i = x.records.findIndex((r) => r.period === period && r.metric === m[0] && (r.site || '') === site);
      if (val == null) { if (i >= 0) x.records.splice(i, 1); return; }
      const rec = { id: i >= 0 ? x.records[i].id : 'R' + uid(), period, metric: m[0], value: val, source: ['Manual', 'Bill', 'Import', 'Meter'].includes(s.source) ? s.source : 'Manual', note: str(s.note, 200), file: str(s.file, 120), by: str(by, 80), at: Date.now(), ...(site ? { site } : {}) };
      if (i >= 0) x.records[i] = rec; else x.records.push(rec);
    });
    if (body.target) x.target = cleanTarget(body.target);
    if (body.fyStart != null) x.fyStart = Math.max(1, Math.min(12, Number(body.fyStart) || 1));
    simulateSolar(x); simulateCost(x); x.rev = (x.rev || 0) + 1; x.updated = Date.now(); return x;
  }, () => null);
  if (err) return err;
  await touchIndex(v);
  return { vault: v };
}

// the electricity bills already read into the ESG reports, spread over the months they cover (by days)
export async function billsToMonths(key, by) {
  key = keyOf(key); const reps = await reportsOf(key), acc = {}; let n = 0;
  reps.forEach((e) => (e.bills || []).forEach((b) => {
    if (!b.from || !b.to || b.kwh == null) return; const a = Date.parse(b.from), z = Date.parse(b.to) + 864e5, days = (z - a) / 864e5; if (!(days > 0)) return; n++;
    for (let t = a; t < z; t += 864e5) { const d = new Date(t), p = d.toISOString().slice(0, 7); acc[p] = acc[p] || { kwh: 0, green: 0 }; acc[p].kwh += b.kwh / days; acc[p].green += (b.green || 0) / days; }
  }));
  const set = []; Object.keys(acc).forEach((p) => { set.push({ period: p, metric: 'carbon.elec', value: r2(acc[p].kwh / 1000, 3), source: 'Bill', note: 'From the electricity bills in the ESG reports' }); set.push({ period: p, metric: 'carbon.green', value: r2(acc[p].green / 1000, 3), source: 'Bill', note: 'From the electricity bills' }); });   // a month with no renewable kWh is 0, replacing any earlier value
  if (!set.length) return { error: 'No electricity bills with a billing period were found in this organisation\'s ESG reports.', code: 400 };
  const r = await saveData(key, { set }, by); return { ...r, bills: n, months: Object.keys(acc).length };
}

// ---------- 📎 evidence: files by year, month and folder ----------
export async function addDoc(ctx, body, by) {
  const key = keyOf(body.key), v = await get(key); if (!v) return { error: 'Open the vault first', code: 404 };
  const period = /^\d{4}-(0[1-9]|1[0-2])$/.test(String(body.period || '')) ? body.period : new Date().toISOString().slice(0, 7), folder = FK.has(body.folder) ? body.folder : 'other';
  const id = 'D' + uid(), name = str(body.name, 160).replace(/[\\/]/g, '-') || 'document';
  let r2k = '', hasFile = false;
  if (body.r2Key) { const R2 = await import('./r2.mjs'); if (R2.ready() && R2.keyOk(String(body.r2Key), `svault/${key}/`)) { r2k = String(body.r2Key); hasFile = true; } }
  if (!hasFile && body.file) { const buf = Buffer.from(String(body.file), 'base64'); if (buf.length && buf.length <= MAX_FILE) { await kv.putFile(`svfile:${key}:${id}`, buf, { name, type: str(body.type, 100) }); hasFile = true; } }
  if (!hasFile) return { error: 'The file could not be kept (over 3.5 MB needs file storage set up). Try a smaller file.', code: 400 };
  const tags = (Array.isArray(body.tags) ? body.tags : []).slice(0, 8).map((t) => str(t, 60)).filter(Boolean);
  const d = { id, period, folder, name, type: str(body.type, 100), size: Math.max(0, Number(body.size) || 0), r2: r2k || undefined, at: Date.now(), by: str(by, 80), uid: str(ctx && ctx.uid, 40), note: str(body.note, 300), tags, auto: !!body.auto, reportId: str(body.reportId, 24) };
  // a document filed again under the same name in the same folder (a report written again) replaces the earlier copy
  let old = [];
  const nv = await kv.update('svault:' + key, (x) => { old = body.replace ? (x.docs || []).filter((y) => y.folder === folder && y.name === name) : []; x.docs = (x.docs || []).filter((y) => !old.includes(y)).concat([d]); x.rev = (x.rev || 0) + 1; x.updated = Date.now(); return x; }, () => null);
  for (const o of old) { if (o.r2 && o.r2 !== r2k) { const R2 = await import('./r2.mjs'); await R2.del(o.r2).catch(() => {}); } await kv.del(`svfile:${key}:${o.id}`).catch(() => {}); }
  await touchIndex(nv);
  return { doc: d, vault: nv, replaced: old.length };
}
export async function uploadUrl(body) {
  const key = keyOf(body.key); if (!(await get(key))) return { error: 'Open the vault first', code: 404 };
  const R2 = await import('./r2.mjs'); if (!R2.ready()) return { r2: false };
  const k = `svault/${key}/${Date.now().toString(36)}-${str(body.name, 100).replace(/[^\w.-]+/g, '_')}`;
  return { r2: true, key: k, url: R2.presign('PUT', k, { expires: 900 }) };
}
export async function file(key, id) {
  key = keyOf(key); const v = await get(key), d = v && (v.docs || []).find((x) => x.id === id); if (!d) return { error: 'File not found', code: 404 };
  if (d.r2) { const R2 = await import('./r2.mjs'); const url = R2.presign('GET', d.r2, { expires: 300, download: d.name }); if (url) return { name: d.name, url }; }
  const b = await kv.getFile(`svfile:${key}:${id}`); if (b) return { name: d.name, type: d.type || 'application/octet-stream', file: b.buf.toString('base64') };
  return { error: 'The file is not there any more.', code: 404 };
}
export async function removeDoc(ctx, key, id) {
  key = keyOf(key); const v = await get(key), d = v && (v.docs || []).find((x) => x.id === id); if (!d) return { error: 'File not found', code: 404 };
  if (!(ctx.owner || ['CEO', 'PMO Director'].includes(ctx.role) || (ctx.uid && d.uid === ctx.uid))) return { error: 'Only the person who filed it, the CEO, the PMO Director or the super user can delete it.', code: 403 };
  if (d.r2) { const R2 = await import('./r2.mjs'); await R2.del(d.r2).catch(() => {}); }
  await kv.del(`svfile:${key}:${id}`).catch(() => {});
  const nv = await kv.update('svault:' + key, (x) => { x.docs = (x.docs || []).filter((y) => y.id !== id); x.rev = (x.rev || 0) + 1; return x; }, () => null);
  await touchIndex(nv);
  return { vault: nv };
}

/* ---------- 📈 the analysis: year by year, the GKH ESG Progress Index, and the path to the target ----------
   A year comes from its ESG report when there is one; otherwise from the months in the vault, calculated with the factors of the
   organisation's latest report. Index: base year = 100. Each part compares this year with the base year ("lower is better" parts
   use base ÷ now, "higher is better" use now ÷ base, each ratio held between 0.25 and 4); the index is their weighted average × 100,
   over the parts measured in both years. */
export const INDEX_PARTS = [
  ['ghg', 'Scope 1 and 2 emissions intensity', 'lower', 30, 0], ['s3', 'Scope 3 emissions intensity', 'lower', 10, 0], ['renew', 'Renewable electricity share', 'higher', 10, 5], ['energy', 'Energy intensity', 'lower', 5, 0],
  ['water', 'Water intensity', 'lower', 5, 0], ['divert', 'Waste diverted from landfill', 'higher', 5, 5], ['ltifr', 'Lost time injury frequency (LTIFR)', 'lower', 10, 0.5], ['womenMgmt', 'Women in management', 'higher', 7.5, 5],
  ['training', 'Training hours per employee', 'higher', 7.5, 1], ['gov', 'Governance score', 'higher', 10, 5]];
export const INDEX_METHOD = 'GKH ESG Progress Index v1 (2026-11)';
function measures(e, c) {
  const em = c.em, o = e.org || {}, rev = o.revenue > 0 ? o.revenue : null, per = (v) => (v == null ? null : rev ? v / rev : v), cb = e.carbon || {}, rs = e.resources || {}, w = e.workforce || {};
  const s12 = em.s1t == null && em.s2loc == null ? null : (em.s1t || 0) + (em.s2loc || 0);
  return { rev, cur: o.currency || '', s1: em.s1t, s2: em.s2loc, s3: em.s3t, s12, total: em.total, perRev: !!rev, ghg: per(s12), s3i: per(em.s3t), renew: rs.renewPct != null ? rs.renewPct : cb.elec > 0 && cb.green != null ? (cb.green / cb.elec) * 100 : null,
    energy: per(em.energy), water: per(rs.waterWd), divert: rs.divertPct != null ? rs.divertPct : rs.wasteT > 0 && e.scope3 && e.scope3.recycled != null ? (e.scope3.recycled / rs.wasteT) * 100 : null,
    ltifr: w.ltifr != null ? w.ltifr : w.hours > 0 && w.injuries != null ? (w.injuries * 1e6) / w.hours : null, womenMgmt: c.soc.womenMgmtPct, training: w.trainHrs, gov: c.gov.score, esg: c.esg, env: c.env.score, soc: c.soc.score };
}

// ☀ own solar used on site, simulated. A bill shows only what the panels sent to the grid; what the site used itself never reaches a meter.
// For each site and month with solar exported, electricity bought and no renewable figure of its own: the daylight part of the site's use
// is met by the panels, so with a daylight share f of all use, solar used = bought × f / (1 − f). Capped at the export (at most half of what the
// panels make is used on site without a battery) and, when the system size is known, at what it can make that month less the export.
// Kept as renewable electricity with the source "Simulated": it adds to the energy used, never to the electricity bought, and never lowers Scope 2.
const TROPIC = new Set(['malaysia', 'singapore', 'indonesia', 'thailand', 'philippines', 'vietnam', 'brunei', 'sri lanka', 'india', 'cambodia', 'myanmar', 'laos', 'papua new guinea', 'kenya', 'uganda', 'rwanda', 'nigeria', 'ghana']);
const SOUTH = new Set(['australia', 'new zealand', 'south africa', 'argentina', 'chile', 'uruguay']);
const YIELD_S = [5.0, 4.6, 4.0, 3.3, 2.7, 2.4, 2.6, 3.3, 4.1, 4.7, 5.0, 5.2];   // kWh a day per kW of panels, after losses, temperate southern hemisphere
export function solarYield(country, period) { const c = String(country || '').toLowerCase(), m = +String(period).slice(5, 7) - 1;
  if (TROPIC.has(c)) return 3.8; return SOUTH.has(c) ? YIELD_S[m] : YIELD_S[(m + 6) % 12]; }
export function dayShareOf(site) { if (site && site.dayShare) return site.dayShare / 100; return site && site.kind === 'Residential or accommodation' ? 0.4 : 0.6; }
export function simulateSolar(x) {
  x.records = (x.records || []).filter((r) => !(r.metric === 'carbon.green' && r.source === 'Simulated'));
  const at = new Map(); x.records.forEach((r) => at.set(r.metric + '|' + r.period + '|' + (r.site || ''), r));
  const sites = new Map((x.sites || []).map((q) => [q.id, q])), r4 = (v) => Math.round(v * 10000) / 10000; let n = 0;
  x.records.filter((r) => r.metric === 'resources.solarExport' && Number(r.value) > 0).forEach((ex) => {
    const k = '|' + ex.period + '|' + (ex.site || ''), g = at.get('carbon.elec' + k); if (at.has('carbon.green' + k) || !g || !(Number(g.value) > 0)) return;
    const so = sites.get(ex.site) || null, f = dayShareOf(so), y = +ex.period.slice(0, 4), mo = +ex.period.slice(5, 7), days = new Date(Date.UTC(y, mo, 0)).getUTCDate();
    let s = Math.min(Number(g.value) * f / (1 - f), Number(ex.value)), gen = null;
    if (so && so.solarKw) { gen = so.solarKw * solarYield(so.country, ex.period) * days / 1000; if (gen > ex.value) s = Math.min(s, gen - ex.value); }
    s = r4(s); if (!(s > 0)) return; n++;
    x.records.push({ id: 'R' + uid(), period: ex.period, metric: 'carbon.green', value: s, source: 'Simulated', ...(ex.site ? { site: ex.site } : {}), by: 'Champ', at: Date.now(),
      note: str('Simulated solar used on site: grid use ' + Math.round(Number(g.value) * 1e6 / days) / 1000 + ' kWh a day, ' + Math.round(f * 100) + '% of the day\'s use in daylight met by the panels' + (gen != null ? ', ' + so.solarKw + ' kW system makes about ' + r4(gen) + ' MWh this month' : '') + '. Not bought: Scope 2 is unchanged.', 300) }); });
  return n;
}

// 💲 published tariffs, for a site with no tariff of its own (per kWh and per day, tax included). Australia: the AER Default Market Offer
// 2026-27 flat-rate caps (1 Jul 2026 to 30 Jun 2027) and IPART's 2026-27 all-day solar feed-in benchmark (3.4 to 6.5 c/kWh, mid-point 5).
// Malaysia: TNB RP4 from 1 Jul 2025 (44.43 sen/kWh up to 1,500 kWh a month, RM10 a month retail charge); TNB pays no feed-in on net metering.
const TARIFFS = {
  ausgrid: { rate: 0.3314, supply: 1.66, fit: 0.05, currency: 'AUD', src: 'AER Default Market Offer 2026-27, Ausgrid flat rate (33.14 c/kWh, $1.66 a day); IPART feed-in benchmark mid-point 5 c/kWh' },
  endeavour: { rate: 0.3373, supply: 1.85, fit: 0.05, currency: 'AUD', src: 'AER Default Market Offer 2026-27, Endeavour Energy flat rate (33.73 c/kWh, $1.85 a day); IPART feed-in benchmark mid-point 5 c/kWh' },
  essential: { rate: 0.3501, supply: 2.72, fit: 0.05, currency: 'AUD', src: 'AER Default Market Offer 2026-27, Essential Energy flat rate (35.01 c/kWh, $2.72 a day); IPART feed-in benchmark mid-point 5 c/kWh' },
  energex: { rate: 0.2797, supply: 1.92, fit: 0.05, currency: 'AUD', src: 'AER Default Market Offer 2026-27, Energex flat rate (27.97 c/kWh, $1.92 a day)' },
  sapn: { rate: 0.4190, supply: 1.80, fit: 0.05, currency: 'AUD', src: 'AER Default Market Offer 2026-27, SA Power Networks flat rate (41.90 c/kWh)' },
  tnb: { rate: 0.4443, supply: 0.33, fit: 0, currency: 'MYR', src: 'TNB tariff from 1 Jul 2025 (RP4): 44.43 sen/kWh up to 1,500 kWh a month, RM10 a month retail charge; AFA changes monthly' } };
function nswZone(pc) { if ((pc >= 2500 && pc <= 2535) || (pc >= 2555 && pc <= 2574) || (pc >= 2745 && pc <= 2786) || (pc >= 2115 && pc <= 2118) || (pc >= 2145 && pc <= 2179)) return 'endeavour'; if (pc >= 2000 && pc <= 2339) return 'ausgrid'; return 'essential'; }
export function tariffOf(x, so) {
  if (!so) return null; if (so.rate != null || so.supply != null) return { rate: so.rate || 0, supply: so.supply || 0, fit: so.fit || 0, currency: so.currency || '', src: so.tariffNote || 'the site\'s tariff' };
  const c = String(so.country || '').toLowerCase(), st = String(so.state || '').toLowerCase();
  if (c === 'malaysia' && !/sabah|sarawak/.test(st)) return TARIFFS.tnb;
  if (c !== 'australia') return null;
  if (/queensland|^qld/.test(st)) return TARIFFS.energex; if (/south australia|^sa$/.test(st)) return TARIFFS.sapn;
  if (/new south wales|^nsw/.test(st)) { const txt = (x.records || []).filter((r) => r.site === so.id && r.source === 'Bill').map((r) => r.note || '').join(' ') + ' ' + (so.note || ''), m = txt.match(/\bNSW\s*(2\d{3})\b/i) || txt.match(/\b(2\d{3})\b/);
    const z = m ? nswZone(+m[1]) : 'ausgrid'; return { ...TARIFFS[z], src: TARIFFS[z].src + (m ? ' (postcode ' + m[1] + ')' : ' (no postcode on the bills: check the network)') }; }
  return null;
}
// the month's electricity cost estimated where no bill gave it: kWh bought × rate + days × daily charge − solar exported × feed-in
export function simulateCost(x) {
  x.records = (x.records || []).filter((r) => !(r.metric === 'cost.elec' && r.source === 'Simulated'));
  const at = new Map(); x.records.forEach((r) => at.set(r.metric + '|' + r.period + '|' + (r.site || ''), r)); let n = 0;
  (x.sites || []).forEach((so) => { const t = tariffOf(x, so); if (!t) return; if (!so.currency && t.currency) so.currency = t.currency;   // the site takes the currency of the tariff it is priced on
    x.records.filter((r) => r.metric === 'carbon.elec' && r.site === so.id && Number(r.value) > 0).forEach((g) => { const k = '|' + g.period + '|' + so.id; if (at.has('cost.elec' + k)) return;
      const y = +g.period.slice(0, 4), mo = +g.period.slice(5, 7), days = new Date(Date.UTC(y, mo, 0)).getUTCDate(), kwh = Number(g.value) * 1000, ex = at.get('resources.solarExport' + k), exk = ex ? Number(ex.value) * 1000 : 0;
      const v = Math.round((kwh * t.rate + days * t.supply - exk * (t.fit || 0)) * 100) / 100; n++;
      x.records.push({ id: 'R' + uid(), period: g.period, metric: 'cost.elec', value: v, source: 'Simulated', site: so.id, by: 'Champ', at: Date.now(),
        note: str('Estimated ' + (t.currency || '') + ': ' + Math.round(kwh) + ' kWh × ' + t.rate + ' + ' + days + ' days × ' + t.supply + (exk && t.fit ? ' − ' + Math.round(exk) + ' kWh exported × ' + t.fit : '') + '. From ' + t.src + '. Upload the bill to replace it with the charges.', 300) }); }); });
  return n;
}
// 🧹 bills filed before the checks existed: the same bill twice (a different account wording), and solar export read as renewable electricity
export function tidyBills(x) {
  x.records = x.records || []; x.billLog = x.billLog || []; let fixed = 0; const r4 = (v) => Math.round(v * 10000) / 10000;
  const seen = new Map(); x.billLog.slice().forEach((e) => { const sig = String(e.sig || '').split('|'), id = [e.metric, e.site || '', sig[2] || '', sig[3] || '', JSON.stringify(Object.entries(e.parts || {}).map(([p, v]) => [p, r4(v)]))].join('#');
    if (!seen.has(id)) { seen.set(id, e); return; }
    Object.entries(e.parts || {}).forEach(([p, val]) => { const i = x.records.findIndex((r) => r.period === p && r.metric === e.metric && (r.site || '') === (e.site || '') && r.source === 'Bill'); if (i < 0) return;
      const nv = r4(Number(x.records[i].value) - val); if (nv <= 1e-6) x.records.splice(i, 1); else x.records[i] = { ...x.records[i], value: nv, note: str((x.records[i].note || '') + ' · the same bill filed twice, counted once', 200) }; });
    x.billLog = x.billLog.filter((q) => q !== e); fixed++; });
  const key = (r, m) => m + '|' + r.period + '|' + (r.site || '');
  const idx = new Map(x.records.map((r) => [key(r, r.metric), r]));
  x.records.forEach((r) => { if (r.metric !== 'carbon.green' || r.source !== 'Bill') return; const el = idx.get(key(r, 'carbon.elec'));
    if (idx.has(key(r, 'resources.solarExport')) || !(el && Number(r.value) > Number(el.value) + 1e-9)) return;
    r.metric = 'resources.solarExport'; r.note = str((r.note || '') + ' · moved: it was the solar exported, read as renewable', 200); fixed++;
    x.billLog.forEach((e) => { if (e.metric === 'carbon.green' && (e.site || '') === (r.site || '') && (e.parts || {})[r.period] != null) e.metric = 'resources.solarExport'; }); });
  return fixed;
}
const TIDY = 4;
export async function analyse(key) {
  key = keyOf(key); let v = await get(key);
  if (v && v.tidied !== TIDY) v = (await kv.update('svault:' + key, (x) => { if (!x) return x; tidyBills(x); simulateSolar(x); simulateCost(x); x.tidied = TIDY; x.rev = (x.rev || 0) + 1; return x; }, () => null)) || v;
  const reps = await reportsOf(key);
  if (!v && !reps.length) return { error: 'Nothing for this organisation yet', code: 404 };
  const fyStart = (v && v.fyStart) || 1, recs = (v && v.records) || [], latest = reps.slice().sort((a, b) => (yearOfReport(b) || 0) - (yearOfReport(a) || 0))[0] || null;
  // months gathered, by financial year
  const byFy = {}; recs.forEach((r) => { const fy = fyOf(r.period, fyStart); (byFy[fy] = byFy[fy] || []).push(r); });
  const years = new Set(Object.keys(byFy).map(Number)); reps.forEach((e) => { const y = yearOfReport(e); if (y) years.add(y); });
  const rows = [...years].sort((a, b) => a - b).map((fy) => {
    const rep = reps.find((e) => yearOfReport(e) === fy), R = byFy[fy] || [], months = [...new Set(R.map((r) => r.period))].length;
    let e = rep, from = 'report';
    if (!rep) {   // a year with no report: the vault's months, with the latest report's factors and settings
      e = structuredClone(latest || { org: {} }); from = 'months'; ['carbon', 'scope3', 'resources', 'workforce', 'community', 'org'].forEach((s) => { e[s] = { ...(e[s] || {}) }; });
      // keep the latest report's factors and settings (factor fields start with f + a capital, plus the factor set, GWP and base year); clear every other number, then fill what the months supply
      const KEEP = /^(f[A-Z]|fset$|refGwp$|baseYear$|baseT$)/;
      ['carbon', 'scope3', 'resources', 'workforce', 'community'].forEach((sec) => Object.keys(e[sec]).forEach((k) => { if (!KEEP.test(k) && typeof e[sec][k] === 'number') delete e[sec][k]; }));
      METRICS.forEach(([f, , , how]) => { const [s, k] = f.split('.'), L = R.filter((r) => r.metric === f && r.source !== 'Simulated'); if (s === 'org') delete e[s][k]; if (!L.length) return; const t = L.reduce((a, r) => a + r.value, 0); (e[s] = e[s] || {})[k] = how === 'avg' ? t / L.length : t; });
      ['renewPct', 'divertPct'].forEach((k) => delete e.resources[k]); ['ltifr', 'trainHrs'].forEach((k) => delete e.workforce[k]); e.bills = []; e.avoid = []; e.credits = [];
    }
    const c = E.compute(E.clean(e)), m = measures(e, c);
    // what the months add up to, beside the report, so a gap shows
    const sums = {}; METRICS.forEach(([f, , , how]) => { const L = R.filter((r) => r.metric === f); if (L.length) sums[f] = r2(how === 'avg' ? L.reduce((a, r) => a + r.value, 0) / L.length : L.reduce((a, r) => a + r.value, 0), 2); });
    return { fy, label: (fyStart > 1 ? 'FY' : '') + fy, from, reportId: rep ? rep.id : '', months, partial: !rep && months < 12, m, sums, coverage: Object.fromEntries(METRICS.map(([f]) => [f, R.filter((r) => r.metric === f).map((r) => r.period)]).filter((x) => x[1].length)) };
  });
  // 📈 the index
  const full = rows.filter((r) => !r.partial), base = full[0] || rows[0], idx = [];
  rows.forEach((r) => {
    let sw = 0, sv = 0; const parts = [];
    INDEX_PARTS.forEach(([k, label, dir, w, eps]) => {
      const key2 = k === 's3' ? 's3i' : k, b = base && base.m[key2], n = r.m[key2];
      if (b == null || n == null || (base.m.perRev !== r.m.perRev && ['ghg', 's3i', 'energy', 'water'].includes(key2))) { parts.push({ k, label, dir, w, base: b, now: n, ratio: null }); return; }
      const num0 = dir === 'lower' ? b + eps : n + eps, den = dir === 'lower' ? n + eps : b + eps;   // 0 ÷ 0 is no change; something ÷ 0 is the most improvement (or the most decline) the index allows
      let ratio = den === 0 ? (num0 === 0 ? 1 : 4) : num0 / den; if (!Number.isFinite(ratio)) ratio = 1; ratio = Math.max(0.25, Math.min(4, ratio));
      sw += w; sv += w * ratio; parts.push({ k, label, dir, w, base: r2(b, 3), now: r2(n, 3), ratio: r2(ratio, 3) });
    });
    idx.push({ fy: r.fy, label: r.label, value: sw && !r.partial ? r2((sv / sw) * 100, 1) : null, weight: sw, parts, partial: r.partial, months: r.months });   // a year still being gathered gets no index until its 12 months are in
  });
  idx.forEach((x, i) => { const p = idx.slice(0, i).reverse().find((y) => y.value != null); x.yoy = p && x.value != null ? r2((x.value / p.value - 1) * 100, 1) : null; });
  // 🎯 the target path (straight line from the base year to the target, then to net zero)
  const T = (v && v.target) || {}, sc = T.scope || '1+2', actual = (r) => (sc === '1+2+3' ? r.m.total : r.m.s12);
  const baseYear = T.baseYear || (base && base.fy) || null, baseRow = rows.find((r) => r.fy === baseYear), baseT = T.baseT != null ? T.baseT : baseRow ? actual(baseRow) : null;
  const tgtT = baseT != null && T.tgtPct > 0 && T.tgtYear ? baseT * (1 - T.tgtPct / 100) : null;
  const path = (y) => { if (baseT == null || !baseYear) return null; if (T.tgtYear && tgtT != null && y <= T.tgtYear) return y <= baseYear ? baseT : baseT + ((tgtT - baseT) * (y - baseYear)) / (T.tgtYear - baseYear);
    if (T.nzYear && T.tgtYear && tgtT != null && y > T.tgtYear) return y >= T.nzYear ? 0 : tgtT - (tgtT * (y - T.tgtYear)) / (T.nzYear - T.tgtYear); if (T.nzYear && tgtT == null) return y <= baseYear ? baseT : y >= T.nzYear ? 0 : baseT - (baseT * (y - baseYear)) / (T.nzYear - baseYear); return null; };
  // a year still being gathered is compared at its annual rate (the months so far × 12 ÷ months), and marked as such
  const track = rows.map((r) => { const a0 = actual(r), a = a0 != null && r.partial && r.months ? (a0 * 12) / r.months : a0, p = path(r.fy), gap = a == null || p == null ? null : p === 0 ? (a <= 0 ? 0 : 100) : r2((a / p - 1) * 100, 1);   // a path at zero: on track only at zero
    return { fy: r.fy, label: r.label, actual: r2(a, 1), toDate: r.partial ? r2(a0, 1) : null, annualised: !!(r.partial && r.months), months: r.months, path: r2(p, 1), gap, partial: r.partial, status: gap == null ? '' : gap <= 0 ? 'On track' : gap <= 5 ? 'Close' : 'Off track' }; });
  const lastFull = [...track].reverse().find((t) => t.actual != null && !t.partial);
  const need = lastFull && tgtT != null && T.tgtYear > lastFull.fy && lastFull.actual > 0 ? r2((1 - Math.pow(tgtT / lastFull.actual, 1 / (T.tgtYear - lastFull.fy))) * 100, 1) : null;
  const done = lastFull && baseT && tgtT != null && baseT !== tgtT ? r2(((baseT - lastFull.actual) / (baseT - tgtT)) * 100, 0) : null;
  const sofar = lastFull && baseT && lastFull.fy > baseYear ? r2((1 - Math.pow(lastFull.actual / baseT, 1 / (lastFull.fy - baseYear))) * 100, 1) : null;
  return { key, name: (v && v.name) || (latest && latest.org.name) || key, fyStart, method: INDEX_METHOD, metrics: METRICS, detailGroups: DETAIL, siteKinds: SITE_KINDS, vehKinds: VEH_KINDS, vehFuels: VEH_FUELS, orgEntities: latest ? LR.entitiesOf(latest) : [], countries: COUNTRIES.map((c) => [c[0], c[1]]), states: STATES, stateAbbr: STATE_ABBR, help: METRIC_HELP, currency: (latest && latest.org && latest.org.currency) || "", folders: FOLDERS, vault: v, reports: reps.map((e) => ({ id: e.id, year: e.org.year, fy: yearOfReport(e) })),
    rows: rows.map((r) => ({ ...r, m: Object.fromEntries(Object.entries(r.m).map(([k, x]) => [k, typeof x === 'number' ? r2(x, 3) : x])) })), base: base ? base.fy : null, index: idx,
    target: { ...T, scope: sc, baseYear, baseT: r2(baseT, 1), tgtT: r2(tgtT, 1), track, needPct: need, achievedPct: done, ratePct: sofar, latest: lastFull ? lastFull.fy : null } };
}

// for Ask Champ: the trend in a few lines
export async function champFacts(key) {
  const a = await analyse(key).catch(() => null); if (!a || a.error) return null;
  return { organisation: a.name, index_method: a.method, progress_index: a.index.map((x) => ({ year: x.label, index: x.value, yoy_pct: x.yoy, partial_year: x.partial })), emissions_vs_target: a.target.track, target: { base_year: a.target.baseYear, base_tCO2e: a.target.baseT, cut_pct: a.target.tgtPct, by: a.target.tgtYear, net_zero: a.target.nzYear, annual_cut_needed_pct: a.target.needPct, achieved_pct_of_cut: a.target.achievedPct } };
}

/* ---------- 📄 any utility or fuel bill, read (text from the PDF, or OCR in the browser), spread over the months it covers ---------- */
// each line → a vault measure, converted to the measure's unit
const BILL_KINDS = { electricity: ['carbon.elec', { kwh: 0.001, mwh: 1, gwh: 1000 }], 'renewable electricity': ['carbon.green', { kwh: 0.001, mwh: 1 }], 'solar exported': ['resources.solarExport', { kwh: 0.001, mwh: 1 }], 'natural gas': ['carbon.gas', { gj: 1, mj: 0.001, kwh: 0.0036, mwh: 3.6, therm: 0.105506, m3: 0.0386 }],
  water: ['resources.waterWd', { m3: 1, kl: 1, ml: 1000, l: 0.001 }], diesel: ['carbon.diesel', { l: 1, kl: 1000 }], petrol: ['carbon.petrol', { l: 1, kl: 1000 }], lpg: ['carbon.lpg', { l: 1, kl: 1000 }], 'jet fuel': ['carbon.jet', { l: 1, kl: 1000 }],
  'waste to landfill': ['scope3.landfill', { t: 1, kg: 0.001 }], 'waste recycled': ['scope3.recycled', { t: 1, kg: 0.001 }] };
const BILL_SYS2 = 'You read utility and fuel bills (electricity, gas, water, diesel, petrol, LPG, jet fuel, waste collection) for sustainability reporting. The text may come from OCR and contain errors: read carefully and never guess. Return JSON only. ' +
  'For each quantity actually used or delivered in the billing period (not demand kW, not meter readings on their own, not previous bills), give one line. Leave a value null when the bill does not show it. ' +
  'Electricity sent to the grid from the customer\'s own solar panels ("Solar Export", "feed-in", "export", a credit per kWh) is kind "solar exported", never "renewable electricity". "renewable electricity" is only a renewable product the customer bought (GreenPower, a green tariff or certificates), shown on the bill as such. ' +
  'A bill often has several lines (usage, solar export, GreenPower): give every one. For each line give the supply address and the account, NMI or supply point id exactly as printed.';
// a real calendar day (2026-02-31 is refused, not read as 3 March)
const realDay = (x) => { const s = String(x || ''); if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null; const t = Date.parse(s + 'T00:00:00Z'); return Number.isFinite(t) && new Date(t).toISOString().slice(0, 10) === s ? s : null; };
export async function readAnyBill(text, file, key) {
  const { llmJson, llmSetup, checkLimit, usage } = await import('./ai.mjs');
  if (!llmSetup()) return { error: 'AI is not set up yet: add LLM_API_KEY (DeepSeek) in Netlify.' };
  try { await checkLimit(); } catch (e) { return { error: e.message }; }
  text = String(text || '').slice(0, 24000); if (text.replace(/\s/g, '').length < 40) return { error: '“' + str(file, 120) + '” has no readable text, even after OCR. Try a clearer scan or a photo in good light.' };
  const r = await llmJson([{ role: 'system', content: BILL_SYS2 }, { role: 'user', content: JSON.stringify({ task: 'Keys: "supplier":"", "kind_of_bill":"", "lines":[{"kind":"one of: ' + Object.keys(BILL_KINDS).join(', ') + '","qty":number,"unit":"kWh, MWh, GJ, MJ, m3, kL, L, t or kg as printed","from":"YYYY-MM-DD","to":"YYYY-MM-DD","site":"site or supply address","account":"account, NMI or meter number","cost":number or null,"currency":"AUD…"}], "charges":{"total":"the total of the bill for this supply in the period, tax included, a credit as a negative number, or null","currency":"AUD…","rate_per_kwh":"the usage rate per kWh (or per unit), or null","daily_supply":"the supply or service charge per day, or null"}, "warnings":["anything unclear, under 20 words each"]', file: str(file, 120), bill_text: text }) }],
    { maxTokens: 1800, timeoutMs: 120000, temperature: 0 }).catch((e) => ({ error: e.message }));
  if (r.error) return { error: r.error };
  await usage(1, r.used || 0).catch(() => {});
  const d = r.data || {}, ymd = realDay, warnings = (Array.isArray(d.warnings) ? d.warnings : []).slice(0, 6).map((x) => str(x, 200)).filter(Boolean);
  const lines = (Array.isArray(d.lines) ? d.lines : []).slice(0, 20).map((x) => { x = x && typeof x === 'object' ? x : {}; const k = BILL_KINDS[String(x.kind || '').toLowerCase()], u = String(x.unit || '').toLowerCase().replace(/[^a-z0-9]/g, ''), q = num(x.qty), from = ymd(x.from), to = ymd(x.to);
    if (!k) { if (x.kind) warnings.push('Skipped "' + str(x.kind, 40) + '": not a measure the vault keeps.'); return null; }
    const f = k[1][u]; if (q == null || f == null) { warnings.push('Skipped ' + x.kind + ': ' + (q == null ? 'no quantity' : 'unit "' + str(x.unit, 12) + '" not understood') + '.'); return null; }
    if (!from || !to || to < from) { warnings.push('Skipped ' + x.kind + ': the billing period is not clear.'); return null; }
    const m = MK.get(k[0]); return { kind: String(x.kind).toLowerCase(), metric: k[0], label: m[1], unit: m[2], qty: q, qtyUnit: str(x.unit, 12), value: Math.round(q * f * 10000) / 10000, from, to, site: str(x.site, 120), account: str(x.account, 60), cost: num(x.cost), currency: str(x.currency, 3) }; }).filter(Boolean);
  // a "renewable electricity" line larger than the electricity bought on the same bill is exported solar, read as the wrong kind
  const used = lines.filter((l) => l.metric === 'carbon.elec').reduce((a, l) => a + l.value, 0);
  lines.forEach((l) => { if (l.metric === 'carbon.green' && l.value > used + 1e-9) { const m = MK.get('resources.solarExport'); l.metric = m[0]; l.label = m[1]; l.kind = 'solar exported'; warnings.push('Read a renewable line larger than the electricity bought as solar exported to the grid; change it if the bill says GreenPower.'); } });
  // spread each line over the months of its billing period, by days
  const months = {}; lines.forEach((l) => { const a = Date.parse(l.from + 'T00:00:00Z'), b = Date.parse(l.to + 'T00:00:00Z'), days = Math.max(1, Math.round((b - a) / 864e5) + 1); if (days > 400) { warnings.push('Skipped spreading ' + l.kind + ': a billing period over 400 days.'); return; }
    for (let t = a; t <= b; t += 864e5) { const p = new Date(t).toISOString().slice(0, 7), k = p + '|' + l.metric; months[k] = (months[k] || 0) + l.value / days; } });
  const alloc = Object.entries(months).map(([k, v]) => { const [period, metric] = k.split('|'); return { period, metric, value: Math.round(v * 10000) / 10000 }; }).sort((a, b) => (a.period < b.period ? -1 : a.period > b.period ? 1 : a.metric.localeCompare(b.metric)));
  const last = lines.reduce((a, l) => (l.to > a ? l.to : a), '').slice(0, 7);
  // 🏢 which of the vault's sites this bill is for (its meter or NMI, the address, the currency): a guess the review shows and the user can change
  let guess = null; if (key) { const v = await kv.get('svault:' + keyOf(key)).catch(() => null); if (v) guess = siteForBill(v, lines, str(d.currency || (lines[0] || {}).currency, 3)); }
  const ch = d.charges && typeof d.charges === 'object' ? d.charges : {}, charges = { total: num(ch.total), currency: str(ch.currency || (lines[0] || {}).currency, 3).toUpperCase(), rate: num(ch.rate_per_kwh), supply: num(ch.daily_supply) };
  return { supplier: str(d.supplier, 120), kind: str(d.kind_of_bill, 60), lines, months: alloc, site: guess, charges, period: last || null, folder: lines.some((l) => /water|waste/.test(l.kind)) ? 'water' : lines.some((l) => /diesel|petrol|lpg|jet/.test(l.kind)) ? 'fuel' : 'energy', warnings, tokens: r.used || 0 };
}

// 🏢 a bill matched to a site: its account, NMI or supply point to a site's meter; else the supply address to a site's name, state or
// country; else the bill's currency to the one site in that country. Returns { id, name, how } or null.
const CUR_ISO = { AUD: 'Australia', MYR: 'Malaysia', SGD: 'Singapore', NZD: 'New Zealand', IDR: 'Indonesia', AED: 'United Arab Emirates', SAR: 'Saudi Arabia', QAR: 'Qatar', OMR: 'Oman', BHD: 'Bahrain', KWD: 'Kuwait', INR: 'India', GBP: 'United Kingdom', USD: 'United States', CAD: 'Canada', PHP: 'Philippines', THB: 'Thailand', VND: 'Vietnam', LKR: 'Sri Lanka', KES: 'Kenya', RWF: 'Rwanda', PGK: 'Papua New Guinea', CNY: 'China', HKD: 'Hong Kong', JPY: 'Japan' };
const AU_ABBR = { 'new south wales': 'nsw', victoria: 'vic', queensland: 'qld', 'south australia': 'sa', 'western australia': 'wa', tasmania: 'tas', 'northern territory': 'nt', 'australian capital territory': 'act' };
export function siteForBill(v, lines, currency) {
  const sites = (v.sites || []).filter((x) => !x.retired); if (!sites.length) return null;
  const nz = (t) => String(t || '').toLowerCase().replace(/[^a-z0-9]/g, ''), words = (t) => String(t || '').toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2);
  const toks = new Set(); lines.forEach((l) => String(l.account || '').split(/[\s\/,;|]+/).map(nz).filter((t) => t.length >= 5).forEach((t) => toks.add(t)));
  const pick = (L, how) => (L.length === 1 ? { id: L[0].id, name: L[0].name, how } : null);
  let r = pick(sites.filter((x) => { const m = String(x.meter || '').split(/[\s\/,;|]+/).map(nz).filter((t) => t.length >= 5); return m.some((t) => [...toks].some((k) => k === t || k.includes(t) || t.includes(k))); }), 'its meter or NMI');
  if (r) return r;
  const addr = ' ' + lines.map((l) => String(l.site || '')).join(' ').toLowerCase() + ' ';
  if (addr.trim()) { r = pick(sites.filter((x) => { const st = String(x.state || '').toLowerCase(), ab = AU_ABBR[st]; return words(x.name).some((w) => !/^(office|site|operation|operations|plant|depot|warehouse|head|branch|the|and)$/.test(w) && addr.includes(w)) || (st && addr.includes(st)) || (ab && new RegExp('[^a-z]' + ab + '[^a-z]').test(addr)); }), 'the supply address');
    if (r) return r; }
  const cty = CUR_ISO[String(currency || '').toUpperCase()]; if (cty) { r = pick(sites.filter((x) => String(x.country || '').toLowerCase() === cty.toLowerCase()), 'the currency (' + String(currency).toUpperCase() + ')'); if (r) return r; }
  return null;
}
// ↪ a year's "Not allocated" figures for a measure moved onto a site (added to what the site has)
export async function moveRecords(key, { metric, periods, to }, by) {
  key = keyOf(key); let err = null, moved = 0; const P = new Set((Array.isArray(periods) ? periods : []).filter((p) => /^\d{4}-(0[1-9]|1[0-2])$/.test(String(p))));
  const v = await kv.update('svault:' + key, (x) => {
    if (!x) { err = { error: 'Open the vault first', code: 404 }; return x; }
    const site = siteOk(x, metric, to); if (!site) { err = { error: 'Choose a site that can hold this measure', code: 400 }; return x; }
    moved = 0; x.records = x.records || [];
    x.records.filter((r) => r.metric === metric && !r.site && P.has(r.period)).forEach((r) => { const j = x.records.findIndex((q) => q.metric === metric && q.period === r.period && q.site === site);
      if (j >= 0) { x.records[j] = { ...x.records[j], value: Math.round((Number(x.records[j].value) + Number(r.value)) * 10000) / 10000, note: str((x.records[j].note ? x.records[j].note + ' + ' : '') + 'moved from Not allocated', 200), by: str(by, 80), at: Date.now() }; r._gone = true; }
      else { r.site = site; r.note = str((r.note ? r.note + ' · ' : '') + 'moved from Not allocated', 200); r.by = str(by, 80); r.at = Date.now(); }
      moved++; });
    x.records = x.records.filter((r) => !r._gone); simulateSolar(x); simulateCost(x); x.rev = (x.rev || 0) + 1; x.updated = Date.now(); return x;
  }, () => null);
  if (err) return err;
  await touchIndex(v).catch(() => {});
  return { vault: v, moved };
}

// ➕ a bill's lines added into the vault: each line spread over its months (by days) and ADDED to what is there (two meters, two sites),
// never twice: a line already added (same measure, account and period) is skipped
const BILL_METRICS = new Set(Object.values(BILL_KINDS).map((k) => k[0]));
export async function addBill(key, body, by) {
  key = keyOf(key); const ymd = realDay, file = str(body.file, 120);
  const lines = (Array.isArray(body.lines) ? body.lines : []).slice(0, 20).map((l) => ({ metric: String(l.metric || ''), value: num(l.value), from: ymd(l.from), to: ymd(l.to), account: str(l.account, 60), site: str(l.site, 120), siteId: str(l.siteId != null ? l.siteId : body.siteId, 24) }))
    .filter((l) => BILL_METRICS.has(l.metric) && l.value != null && l.value >= 0 && l.from && l.to && l.to >= l.from && (Date.parse(l.to) - Date.parse(l.from)) / 864e5 <= 400);
  if (!lines.length) return { error: 'No usable lines on this bill: each needs a measure, a quantity and a billing period.', code: 400 };
  // lines for the same measure, account and period (peak and off-peak, two tariffs) are one quantity: added together first
  const byS = new Map(); lines.forEach((l) => { const sig = [l.metric, l.account.toLowerCase(), l.from, l.to].join('|'), o = byS.get(sig + '|' + l.siteId); if (o) o.value += l.value; else byS.set(sig + '|' + l.siteId, { ...l, sig }); });
  const merged = [...byS.values()];
  let err = null, added = 0, skipped = 0, replaced = 0, months = new Set();
  const v = await kv.update('svault:' + key, (x) => {
    if (!x) { err = { error: 'Open the vault first', code: 404 }; return x; }
    added = 0; skipped = 0; replaced = 0; months = new Set();   // counted again on each attempt: only the save that lands is reported
    x.billSigs = x.billSigs || []; x.records = (x.records || []).filter((r) => r.source !== 'Simulated');   // estimates out first: a bill replaces them, never adds to them
    if (x.billSigs.length + merged.length > 20000) { err = { error: 'This vault has 20,000 bill lines on record: ask GKH to archive older years before adding more.', code: 400 }; return x; }   // signatures are never dropped, so a bill can never count twice
    x.billLog = x.billLog || [];
    if (body.replace) {   // ♻ filed wrongly: what this bill added before comes out first (by its own log; a bill from before the log, by its file), then it goes in again
      const sigs = new Set(merged.map((l) => l.sig)), old = x.billLog.filter((e) => sigs.has(e.sig) || (file && e.file === file));
      old.forEach((e) => { Object.entries(e.parts || {}).forEach(([p, val]) => { const i = x.records.findIndex((r) => r.period === p && r.metric === e.metric && (r.site || '') === (e.site || ''));
        if (i < 0) return; const nv = Math.round((Number(x.records[i].value) - val) * 10000) / 10000; if (nv <= 1e-6) x.records.splice(i, 1); else x.records[i] = { ...x.records[i], value: nv, at: Date.now() }; }); });
      const gone = new Set(old.map((e) => e.sig)); x.billLog = x.billLog.filter((e) => !old.includes(e));
      if (!old.length && file) { const before = x.records.length; x.records = x.records.filter((r) => !(r.source === 'Bill' && r.file === file && !/ \+ /.test(r.note || ''))); replaced = before - x.records.length; }
      else replaced = old.length;
      x.billSigs = x.billSigs.filter((g) => !sigs.has(g) && !gone.has(g));
    }
    const auto = body.siteId == null && !lines.some((l) => l.siteId) ? siteForBill(x, merged, body.currency) : null;
    const ch = body.charges && typeof body.charges === 'object' ? body.charges : null, el = merged.find((l) => l.metric === 'carbon.elec');
    if (ch && num(ch.total) != null && el && !merged.some((l) => l.metric === 'cost.elec')) merged.push({ ...el, metric: 'cost.elec', value: Math.round(num(ch.total) * 100) / 100, sig: ['cost.elec', el.account.toLowerCase(), el.from, el.to].join('|') });   // no site chosen: matched, as in the review
    merged.forEach((l) => { const sig = l.sig, site = siteOk(x, l.metric, l.siteId || (auto && auto.id) || '') || '';
      if (x.billSigs.includes(sig) || x.billLog.some((e) => { const q = String(e.sig || '').split('|'); return e.metric === l.metric && (e.site || '') === site && q[2] === l.from && q[3] === l.to && Math.abs(Object.values(e.parts || {}).reduce((t, v) => t + v, 0) - l.value) < 1e-6; })) { skipped++; return; }   // the same bill again, even with the account written differently
      x.billSigs.push(sig); added++;
      if (site && l.account) { const so = (x.sites || []).find((q) => q.id === site); if (so && !so.meter) so.meter = str(l.account, 60); }
      if (site && l.metric === 'carbon.elec' && ch && (num(ch.rate) != null || num(ch.supply) != null)) { const so = (x.sites || []).find((q) => q.id === site);   // the site learns its tariff from the bill, for the months without one
        if (so) { if (num(ch.rate) != null) so.rate = money(ch.rate); if (num(ch.supply) != null) so.supply = money(ch.supply); if (ch.currency) so.currency = str(ch.currency, 3).toUpperCase(); so.tariffNote = str('From the bill ' + (file || '') + ' (' + l.from + ' to ' + l.to + ')', 200); } }   // the site learns its meter, so the next bill matches by it
      const a = Date.parse(l.from + 'T00:00:00Z'), b = Date.parse(l.to + 'T00:00:00Z'), days = Math.round((b - a) / 864e5) + 1, part = {};
      for (let t = a; t <= b; t += 864e5) { const p = new Date(t).toISOString().slice(0, 7); part[p] = (part[p] || 0) + l.value / days; }
      x.billLog.push({ sig, file, metric: l.metric, site, parts: part, at: Date.now() }); if (x.billLog.length > 20000) x.billLog = x.billLog.slice(-20000);
      Object.entries(part).forEach(([p, val]) => { months.add(p); const i = x.records.findIndex((r) => r.period === p && r.metric === l.metric && (r.site || '') === site), old = i >= 0 ? Number(x.records[i].value) || 0 : 0;
        const rec = { id: i >= 0 ? x.records[i].id : 'R' + uid(), period: p, metric: l.metric, value: Math.round((old + val) * 10000) / 10000, source: 'Bill', note: str(((i >= 0 && x.records[i].note) ? x.records[i].note + ' + ' : '') + (file || 'bill') + (l.site ? ' (' + l.site + ')' : ''), 200), file, by: str(by, 80), at: Date.now(), ...(site ? { site } : {}) };
        if (i >= 0) x.records[i] = rec; else x.records.push(rec); }); });
    simulateSolar(x); simulateCost(x); x.rev = (x.rev || 0) + 1; x.updated = Date.now(); return x;
  }, () => null);
  if (err) return err;
  await touchIndex(v).catch(() => {});   // the figures are saved: a slow index update does not undo them
  return { vault: v, added, skipped, replaced, months: months.size };
}

// ⇩ the report's Scope 1 and 2 inputs from Data by month: the months of the report's period, added up per measure, with the electricity
// split by the country of each site (a figure not allocated to a site counts in the main country). Only measures with at least one month are taken.
const S12 = ['carbon.elec', 'carbon.green', 'carbon.diesel', 'carbon.petrol', 'carbon.jet', 'carbon.lpg', 'carbon.gas', 'carbon.refrig'];
// ☀ solar exported and own solar used in the report's period, by country (a figure with no site counts in the main country)
export async function solarFor(e) {
  const v = await get((e.org || {}).name); if (!v || !(v.records || []).length) return [];
  const PS = new Set(periodMonths(e, v.fyStart)), main = String((e.org || {}).country || '').trim() || 'Main country', siteC = new Map((v.sites || []).map((q) => [q.id, String(q.country || '').trim()])), by = {};
  v.records.forEach((r) => { if (!PS.has(r.period)) return; const ex = r.metric === 'resources.solarExport', us = r.metric === 'carbon.green' && r.source === 'Simulated'; if (!ex && !us) return;
    const c = (r.site && siteC.get(r.site)) || main, o = by[c] = by[c] || { country: c, exported: 0, used: 0, ms: new Set() }; o[ex ? 'exported' : 'used'] += Number(r.value || 0); o.ms.add(r.period); });
  return Object.values(by).map((o) => ({ country: o.country, exported: o.exported, used: o.used, months: o.ms.size }));
}
export function periodMonths(e, fyStart = 1) {
  const o = (e && e.org) || {}, ym = (d) => (/^\d{4}-\d{2}/.test(String(d || '')) ? String(d).slice(0, 7) : null);
  let a = ym(o.from), b = ym(o.to);
  if (!a || !b) { const y = yearOfReport(e); if (!y) return []; const s = fyStart || 1; b = b || (s === 1 ? y + '-12' : y + '-' + String(s - 1).padStart(2, '0')); a = a || (s === 1 ? y + '-01' : (y - 1) + '-' + String(s).padStart(2, '0')); }
  const out = []; let [y, m] = a.split('-').map(Number); const [y2, m2] = b.split('-').map(Number);
  for (let i = 0; i < 36 && (y < y2 || (y === y2 && m <= m2)); i++) { out.push(y + '-' + String(m).padStart(2, '0')); m++; if (m > 12) { m = 1; y++; } }
  return out;
}
export async function forReport(e) {
  const v = await get((e.org || {}).name); if (!v || !(v.records || []).length) return null;
  const P = periodMonths(e, v.fyStart), PS = new Set(P); if (!P.length) return null;
  const R = v.records.filter((r) => PS.has(r.period) && S12.includes(r.metric) && r.source !== 'Simulated'); if (!R.length) return null;   // own solar used on site was never bought: Scope 2 is left alone
  // electricity by place: a site in another country, or in another state of the main country (an Australian state has its own grid factor), gets its own line
  const main = String((e.org || {}).country || '').trim(), addr = String((e.org || {}).address || '').toLowerCase(), gf = {};
  const hqF = E.gridFor(addr || main);
  const placeOf = (s) => { const c = String(s.country || '').trim(), st = String(s.state || '').trim(); if (!st || c.toLowerCase() !== main.toLowerCase()) return c;   // another country: its own line, by country as before
    const g = E.gridFor(st + ', ' + c); return g.region && hqF.region && g.factor !== hqF.factor && !addr.includes(st.toLowerCase()) ? st + ', ' + c : c; };   // another state of the main country with its own grid factor (Victoria, Tasmania …)
  const siteC = new Map((v.sites || []).map((s) => { const k = placeOf(s); if (s.gridF) gf[k] = s.gridF; return [s.id, k]; }));
  const sums = {}, months = {}, byC = {};
  R.forEach((r) => { sums[r.metric] = (sums[r.metric] || 0) + Number(r.value || 0); (months[r.metric] = months[r.metric] || new Set()).add(r.period);
    if (r.metric === 'carbon.elec' || r.metric === 'carbon.green') { const c = (r.site && siteC.get(r.site)) || main || 'Main country', o = byC[c] = byC[c] || { elec: 0, green: 0 }; o[r.metric === 'carbon.elec' ? 'elec' : 'green'] += Number(r.value || 0); } });
  const r4 = (x) => Math.round(x * 10000) / 10000, values = {}; Object.keys(sums).forEach((k) => { values[k] = r4(sums[k]); });
  const SX = v.records.filter((r) => PS.has(r.period) && r.metric === 'resources.solarExport'); if (SX.length) { values['carbon.solarExport'] = r4(SX.reduce((t, r) => t + Number(r.value || 0), 0)); months['carbon.solarExport'] = new Set(SX.map((r) => r.period)); }   // shown on the card for the record
  if (values['carbon.elec'] != null && values['carbon.green'] == null) values['carbon.green'] = 0;   // the bills show no renewable bought
  const other = Object.entries(byC).filter(([c]) => c.toLowerCase() !== main.toLowerCase() && c !== 'Main country').map(([c, o]) => c + ' · ' + r4(o.elec) + ' · ' + r4(o.green) + (gf[c] ? ' · ' + gf[c] : ''));
  return { key: v.key, name: v.name, months: P.length, have: Object.fromEntries(Object.entries(months).map(([k, s]) => [k, s.size])), values, byCountry: Object.fromEntries(Object.entries(byC).map(([c, o]) => [c, { elec: r4(o.elec), green: r4(o.green) }])), elecOther: values['carbon.elec'] != null ? other.join('\n') : null };
}
