// GKH Project Champ: 🌡️ quantified climate scenario analysis (IFRS S2 / AASB S2 paragraph 22: climate resilience)
// Each scenario has a family, a warming level and a source, and assumptions for each horizon year: a carbon price, electricity and fuel price changes,
// physical losses (revenue and assets) and a demand shift. Champ applies them to the organisation's own figures (emissions on its planned pathway,
// energy spend, revenue, assets) and gives the yearly financial effect of each scenario, and a resilience rating.
// The preset assumptions are Champ's starting points for each family; the organisation confirms or replaces them from the source it names.

export const FAMILIES = ['Orderly (early, smooth action)', 'Disorderly (late, abrupt action)', 'Hot house world (current policies)', 'Other'];
export const YEARS = [2030, 2040, 2050];
export const KEYS = [['carbon', 'Carbon price', '$/tCO2e'], ['elec', 'Electricity price', '% change'], ['fuel', 'Gas and fuel price', '% change'], ['phys', 'Revenue lost to physical hazards', '% of revenue'], ['asset', 'Asset damage', '% of assets a year'], ['demand', 'Demand for our products', '% change']];
const O = (c, e, f, p, a, d) => ({ carbon: c, elec: e, fuel: f, phys: p, asset: a, demand: d });
const ORD = [O(150, 15, 30, 0.2, 0.05, 1), O(250, 5, 50, 0.3, 0.08, 2), O(350, -5, 60, 0.4, 0.1, 3)];
const DIS = [O(20, 5, 10, 0.2, 0.05, 0), O(300, 25, 70, 0.35, 0.09, -1), O(400, 10, 80, 0.5, 0.12, 1)];
const HOT = [O(15, 5, 5, 0.4, 0.1, 0), O(25, 10, 10, 0.9, 0.25, -1), O(35, 15, 15, 1.6, 0.45, -3)];
// [name, family index, warming by 2100 (°C, approximate), source, starting assumptions]
export const PRESETS = [
  ['NGFS Net Zero 2050', 0, 1.5, 'NGFS climate scenarios (Network for Greening the Financial System)', ORD],
  ['NGFS Below 2°C', 0, 1.7, 'NGFS climate scenarios (Network for Greening the Financial System)', ORD],
  ['NGFS Delayed Transition', 1, 1.8, 'NGFS climate scenarios (Network for Greening the Financial System)', DIS],
  ['NGFS Nationally Determined Contributions (NDCs)', 2, 2.6, 'NGFS climate scenarios (Network for Greening the Financial System)', HOT],
  ['NGFS Current Policies', 2, 3.0, 'NGFS climate scenarios (Network for Greening the Financial System)', HOT],
  ['IEA Net Zero Emissions by 2050 (NZE)', 0, 1.5, 'IEA World Energy Outlook', ORD],
  ['IEA Stated Policies (STEPS)', 2, 2.4, 'IEA World Energy Outlook', HOT],
  ['IPCC SSP1-1.9', 0, 1.4, 'IPCC Sixth Assessment Report (AR6)', ORD],
  ['IPCC SSP1-2.6', 0, 1.8, 'IPCC Sixth Assessment Report (AR6)', ORD],
  ['IPCC SSP2-4.5', 2, 2.7, 'IPCC Sixth Assessment Report (AR6)', HOT],
  ['IPCC SSP5-8.5', 2, 4.4, 'IPCC Sixth Assessment Report (AR6)', HOT]];
const TARIFF = { Australia: { elec: 250, gas: 14, fuel: 1.9 }, 'New Zealand': { elec: 250, gas: 20, fuel: 2.5 }, Malaysia: { elec: 450, gas: 40, fuel: 2.2 }, Singapore: { elec: 280, gas: 25, fuel: 2.8 } };

const num = (v) => (v === '' || v == null || !isFinite(+v) ? null : +v);
const str = (v, n) => String(v == null ? '' : v).trim().slice(0, n);
export const presetFor = (name) => { const n = String(name || '').toLowerCase(); return PRESETS.find((p) => n.includes(p[0].toLowerCase())) || PRESETS.find((p) => n.includes(p[0].toLowerCase().replace(/^(ngfs|iea|ipcc) /, '').replace(/ \(.*\)$/, ''))) || null; };
const familyFrom = (name, t) => { const p = presetFor(name); if (p) return p[1]; if (/delay|disorder/i.test(name)) return 1; if (/net zero|nze|1\.5|below 2|paris|orderly|ssp1/i.test(name)) return 0; if (/current|hot house|steps|ndc|ssp[2-5]/i.test(name)) return 2; return t != null ? (t <= 2 ? 0 : 2) : 3; };
const startFor = (fam) => (fam === 0 ? ORD : fam === 1 ? DIS : HOT);

export function cleanScen(s) {
  s = s && typeof s === 'object' ? s : {}; const b = s.base || {};
  const list = (Array.isArray(s.list) ? s.list : []).slice(0, 6).map((x) => { x = x || {}; const fam = FAMILIES.includes(x.family) ? x.family : FAMILIES[3];
    return { name: str(x.name, 120), family: fam, temp: num(x.temp), source: str(x.source, 200), coverage: num(x.coverage) == null ? 100 : Math.max(0, Math.min(100, num(x.coverage))), note: str(x.note, 400),
      years: YEARS.map((y, i) => { const r = ((x.years || [])[i]) || {}; const o = { y }; KEYS.forEach(([k]) => { o[k] = num(r[k]); }); return o; }) }; }).filter((x) => x.name);
  return { list, base: { elecTariff: num(b.elecTariff), gasTariff: num(b.gasTariff), fuelPrice: num(b.fuelPrice), assets: num(b.assets), margin: num(b.margin) } };
}
// a register entry from a preset name (the starting assumptions of its family)
export function fromPreset(name) { const p = PRESETS.find((x) => x[0] === name) || presetFor(name); if (!p) return null;
  return { name: p[0], family: FAMILIES[p[1]], temp: p[2], source: p[3], coverage: 100, years: YEARS.map((y, i) => ({ y, ...p[4][i] })) }; }

// the scenarios in use: the register, or else the two named in Climate (with their family's starting assumptions)
function listOf(e) {
  const L = ((e.scen || {}).list || []).filter((x) => x.name); if (L.length) return { list: L, assumed: false };
  const cl = e.climate || {}, out = [];
  [[cl.scenLowName, cl.scenLow], [cl.scenHighName, cl.scenHigh]].forEach(([n, t]) => { if (!n && t == null) return; const name = n || (t <= 2 ? 'Lower-warming scenario' : 'Higher-warming scenario'), p = presetFor(name), fam = familyFrom(name, t);
    out.push({ name, family: FAMILIES[fam], temp: t != null ? +t : p ? p[2] : null, source: p ? p[3] : /ngfs/i.test(name) ? PRESETS[0][3] : /iea/i.test(name) ? 'IEA World Energy Outlook' : /ipcc|ssp/i.test(name) ? 'IPCC Sixth Assessment Report (AR6)' : '', coverage: 100, years: YEARS.map((y, i) => ({ y, ...startFor(fam)[i] })) }); });
  return { list: out, assumed: true };
}

export function analyse(e, em) {
  const { list, assumed } = listOf(e); if (!list.length) return null;
  const o = e.org || {}, cb = e.carbon || {}, cl = e.climate || {}, base = (e.scen || {}).base || {}, T = TARIFF[o.country] || { elec: 180, gas: 15, fuel: 2 };
  const rev = num(o.revenue), assets = num(base.assets) != null ? num(base.assets) : num(o.auAssets), margin = (num(base.margin) != null ? num(base.margin) : 30) / 100;
  const elecT = num(base.elecTariff) != null ? num(base.elecTariff) : T.elec, gasT = num(base.gasTariff) != null ? num(base.gasTariff) : T.gas, fuelP = num(base.fuelPrice) != null ? num(base.fuelPrice) : T.fuel;
  const elecSpend = ((num(cb.elec) || 0) * elecT) / 1e6, fuelSpend = ((num(cb.gas) || 0) * gasT + ((num(cb.diesel) || 0) + (num(cb.petrol) || 0) + (num(cb.jet) || 0) + (num(cb.lpg) || 0)) * fuelP) / 1e6;   // $M a year
  const s1 = em.s1t || 0, s2 = em.s2mkt != null ? em.s2mkt : em.s2loc || 0, nowY = +(String(o.to || o.year || '').match(/20\d\d/) || [new Date().getFullYear()])[0];
  // our planned pathway for Scope 1: straight to the target, then on to 90% below the base year by the net-zero year
  const baseT = num(cb.baseT), tgt = num(cl.tgtPct), tgtY = num(cl.tgtYear), nz = num(cl.netZero), share = s1 + s2 > 0 ? s1 / (s1 + s2) : 1;
  const pathS1 = (y) => { if (!baseT || !tgt || !tgtY || y <= nowY) return { t: s1, planned: false }; const now12 = s1 + s2, at = (yr, v) => v;
    const tgtV = baseT * (1 - tgt / 100), nzV = nz ? baseT * 0.1 : tgtV; let v;
    if (y <= tgtY) v = now12 + ((tgtV - now12) * (y - nowY)) / Math.max(1, tgtY - nowY); else if (nz && y < nz) v = tgtV + ((nzV - tgtV) * (y - tgtY)) / Math.max(1, nz - tgtY); else v = nz ? nzV : tgtV;
    return { t: Math.max(0, at(y, v)) * share, planned: true }; };
  const M = (x) => Math.round(x * 100) / 100;
  const scen = list.map((s) => {
    const years = (s.years || []).map((a) => { const p = pathS1(a.y), cov = (s.coverage == null ? 100 : s.coverage) / 100, price = a.carbon || 0;
      const carbon = (p.t * cov * price) / 1e6, carbonNoPlan = (s1 * cov * price) / 1e6, energy = elecSpend * (a.elec || 0) / 100 + fuelSpend * (a.fuel || 0) / 100;
      const physical = (rev || 0) * (a.phys || 0) / 100 + (assets || 0) * (a.asset || 0) / 100, demand = -(rev || 0) * (a.demand || 0) / 100 * margin, total = carbon + energy + physical + demand;
      return { y: a.y, price, s1: Math.round(p.t), planned: p.planned, carbon: M(carbon), carbonNoPlan: M(carbonNoPlan), energy: M(energy), physical: M(physical), demand: M(demand), total: M(total), pct: rev ? Math.round((total / rev) * 1000) / 10 : null, a }; });
    const worst = years.reduce((m, x) => (x.pct != null && (m == null || x.pct > m.pct) ? x : m), null), pct = worst ? worst.pct : null;
    return { name: s.name, family: s.family, temp: s.temp, source: s.source, coverage: s.coverage, note: s.note, years, worst: worst ? { y: worst.y, total: worst.total, pct } : null,
      rating: pct == null ? 'Not rated (revenue not recorded)' : pct < 1 ? 'Resilient' : pct < 3 ? 'Moderately exposed' : 'Significantly exposed' };
  });
  const fams = new Set(scen.map((s) => s.family)), worst = scen.filter((s) => s.worst).sort((a, b) => b.worst.pct - a.worst.pct)[0];
  const cur = o.currency || '';
  const conclusion = worst ? 'Across ' + scen.length + ' scenario' + (scen.length === 1 ? '' : 's') + ', the largest yearly effect is ' + cur + ' ' + worst.worst.total.toFixed(1) + ' million (' + worst.worst.pct + '% of revenue) under ' + worst.name + ' in ' + worst.worst.y + '. ' +
    (worst.worst.pct < 1 ? 'The business is resilient to the climate pathways tested.' : worst.worst.pct < 3 ? 'The business is moderately exposed: the effects can be absorbed, with the transition plan and adaptation actions in place.' : 'The business is significantly exposed: the strategy, transition plan and adaptation actions respond to this.') : '';
  const planned = scen.some((s) => s.years.some((y) => y.planned)), saved = scen.map((s) => s.years.reduce((a, y) => a + (y.carbonNoPlan - y.carbon), 0)).reduce((m, x) => Math.max(m, x), 0);
  return { list: scen, assumed, families: fams.size, base: { revenue: rev, assets, margin: margin * 100, elecSpend: M(elecSpend), fuelSpend: M(fuelSpend), elecTariff: elecT, gasTariff: gasT, fuelPrice: fuelP, s1: Math.round(s1), s2: Math.round(s2), from: nowY, currency: cur },
    conclusion, planNote: planned ? 'Scope 1 follows the organisation\'s planned pathway to its ' + tgtY + ' target' + (nz ? ' and net zero by ' + nz : '') + '; the plan avoids up to ' + cur + ' ' + saved.toFixed(1) + ' million of carbon cost across the years shown.' : 'Scope 1 is held at this year\'s level (no target recorded).',
    method: 'Yearly effect = carbon price × Scope 1 on the planned pathway × share covered + change in electricity and fuel spend + revenue lost to physical hazards + asset damage − profit from the demand change (' + Math.round(margin * 100) + '% margin). Effects are before tax and not discounted.' };
}
// for the report writer: the scenarios and their figures, so the prose uses these and no others
export function forWriter(A) { if (!A) return undefined;
  return { use_only_these: 'Describe exactly these scenarios, their assumptions and figures, and do not add others. Money is in ' + (A.base.currency || 'the reporting currency') + ' million a year.' + (A.assumed ? ' The assumptions are starting points for each scenario family, to be confirmed.' : ''),
    scenarios: A.list.map((s) => ({ name: s.name, family: s.family, warming_c: s.temp, source: s.source, rating: s.rating, by_year: s.years.map((y) => ({ year: y.y, carbon_price: y.price, carbon_cost: y.carbon, energy_cost: y.energy, physical: y.physical, demand: y.demand, total: y.total, pct_of_revenue: y.pct })) })),
    conclusion: A.conclusion, pathway: A.planNote, method: A.method }; }
export function csv(A) { if (!A) return []; const rows = [['Scenario', 'Family', 'Warming (°C)', 'Source', 'Year', 'Carbon price', 'Scope 1 (tCO2e)', 'Carbon cost ($M)', 'Energy cost ($M)', 'Physical ($M)', 'Demand ($M)', 'Total ($M)', '% of revenue', 'Rating']];
  A.list.forEach((s) => s.years.forEach((y) => rows.push([s.name, s.family, s.temp, s.source, y.y, y.price, y.s1, y.carbon, y.energy, y.physical, y.demand, y.total, y.pct, s.rating]))); return rows; }
