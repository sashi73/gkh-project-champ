// GKH Project Champ: 📈 quantified climate scenario analysis (ESG › Environment › Scenarios).
// The organisation's own emissions path meets each scenario's carbon price, energy price and physical-hazard paths, and Champ works out the
// financial effects for 2030, 2040 and 2050: carbon cost, energy cost and expected physical loss, as money and as a share of revenue,
// with a resilience check against operating profit. Plain arithmetic, no AI: the same inputs always give the same numbers.
// The scenario values (carbon prices, energy index, hazard multipliers) are entered from the source the organisation uses, with that
// source recorded: Champ ships the scenario designs, never invented prices. Every input becomes a line of the assumptions register.
//   e.scen = { list: [{ id, lib, name, temp, source, prices: {2030,2040,2050}, energy: {…}, hazard: {…} }], inputs: { cover, pass, spend, margin, threshold }, sites: [{ id, site, hazard, value, revDay, prob, damage, down }] }
export const YEARS = [2030, 2040, 2050];
export const LIBRARY = [
  { id: 'nz2050', name: 'Orderly 1.5°C', temp: 1.5, source: 'NGFS Net Zero 2050', physical: 'SSP1-2.6', note: 'Australia\'s required 1.5°C scenario. Check the warming against the NGFS release you use.' },
  { id: 'below2', name: 'Below 2°C', temp: null, source: 'NGFS Below 2°C', physical: 'SSP1-2.6', note: 'Optional: a gradual transition.' },
  { id: 'delayed', name: 'Delayed transition', temp: null, source: 'NGFS Delayed Transition', physical: 'SSP2-4.5', note: 'Optional: late, abrupt policy action and higher carbon prices after 2030.' },
  { id: 'current', name: 'Current policies (hot house)', temp: 3, source: 'NGFS Current Policies', physical: 'SSP2-4.5 or SSP3-7.0', note: 'Satisfies Australia\'s scenario well above 2°C (2.5°C or more). Check the warming against the NGFS release you use.' },
  { id: 'stress', name: 'High-emissions stress test', temp: null, source: 'IPCC SSP5-8.5 (physical stress)', physical: 'SSP5-8.5', note: 'Optional: physical risk at its worst.' },
];
export const HAZARDS = ['Flood', 'Bushfire', 'Cyclone or storm', 'Extreme heat', 'Drought and water shortage', 'Coastal inundation and sea-level rise', 'Other'];

const str = (s, n = 200) => String(s ?? '').replace(/[\u0000-\u001F]/g, ' ').trim().slice(0, n);
const num = (v) => { if (v === '' || v == null) return null; const n = Number(String(v).replace(/[, ]/g, '')); return Number.isFinite(n) ? n : null; };
const pct = (v) => { const n = num(v); return n == null ? null : Math.max(0, Math.min(100, n)); };
const rid = () => 'S' + Math.random().toString(36).slice(2, 10).toUpperCase();
const path = (o) => { const out = {}; YEARS.forEach((y) => { const v = num((o || {})[y]); if (v != null) out[y] = v; }); return out; };

export function clean(s) {
  s = s && typeof s === 'object' ? s : {};
  const libIds = new Set(LIBRARY.map((x) => x.id)), i = s.inputs || {};
  return {
    list: (Array.isArray(s.list) ? s.list : []).slice(0, 8).map((x) => { x = x && typeof x === 'object' ? x : {}; const t = num(x.temp);
      return { id: str(x.id, 16).replace(/[^A-Za-z0-9]/g, '') || rid(), lib: libIds.has(x.lib) ? x.lib : 'own', name: str(x.name, 80) || 'Scenario', temp: t == null ? null : Math.max(0, Math.min(8, t)), source: str(x.source, 200),
        prices: path(x.prices), energy: path(x.energy), hazard: path(x.hazard) }; }),
    inputs: { cover: pct(i.cover), pass: pct(i.pass), spend: num(i.spend), margin: num(i.margin), threshold: pct(i.threshold) },
    sites: (Array.isArray(s.sites) ? s.sites : []).slice(0, 40).map((x) => { x = x && typeof x === 'object' ? x : {};
      return { id: str(x.id, 16).replace(/[^A-Za-z0-9]/g, '') || rid(), site: str(x.site, 120), hazard: HAZARDS.includes(x.hazard) ? x.hazard : 'Other', value: num(x.value), revDay: num(x.revDay), prob: pct(x.prob), damage: pct(x.damage), down: num(x.down) }; }),
  };
}
export const empty = () => clean({});

// the reporting year, from the period end (or the year label)
function yearOf(o) { const m = String(o.to || o.year || '').match(/(20\d\d)/); return m ? +m[1] : new Date().getUTCFullYear(); }
// the share of today's Scope 1 left in a given year, following the organisation's own target and net-zero year (flat once reached; none = business as usual)
export function remaining(e, year) {
  const cl = (e && e.climate) || {}, cb = (e && e.carbon) || {}, o = (e && e.org) || {}, now = yearOf(o);
  const base = num(String(cb.baseYear || '').match(/20\d\d/)?.[0]) || now, pts = [[base, 0]];
  const ty = num(String(cl.tgtYear || '').match(/20\d\d/)?.[0]), tp = pct(cl.tgtPct), nz = num(String(cl.netZero || '').match(/20\d\d/)?.[0]);
  if (ty && tp != null && ty > base) pts.push([ty, tp]); if (nz && nz > (pts[pts.length - 1][0])) pts.push([nz, 100]);
  const cut = (y) => { if (y <= pts[0][0]) return 0; for (let k = 1; k < pts.length; k++) { const [y0, c0] = pts[k - 1], [y1, c1] = pts[k]; if (y <= y1) return c0 + ((c1 - c0) * (y - y0)) / (y1 - y0); } return pts[pts.length - 1][1]; };
  const left = (y) => 1 - cut(y) / 100, ln = left(now);
  return { share: ln > 0 ? Math.max(0, left(year) / ln) : 0, path: pts.length > 1 ? 'target' : 'business as usual' };
}

// the results: one row per scenario and year, the worst case, the resilience check and what is missing
export function run(e, em) {
  const S = e && e.scen ? clean(e.scen) : empty(), o = (e && e.org) || {}, I = S.inputs, rev = num(o.revenue), s1 = em && em.s1t != null ? em.s1t : null;
  const cover = I.cover == null ? 100 : I.cover, pass = I.pass == null ? 0 : I.pass, thr = I.threshold == null ? 1 : I.threshold, issues = [], defaults = [];
  if (!S.list.length) return { rows: [], scenarios: [], issues: [], defaults, ready: false, cur: o.currency || '' };
  if (I.cover == null) defaults.push('All Scope 1 emissions treated as priced (100%): a shadow carbon price view. Set the share actually covered by a carbon price.');
  if (I.pass == null) defaults.push('No carbon cost passed on to customers (0%).');
  if (I.threshold == null) defaults.push('An effect of 1% of revenue or more is treated as material.');
  if (s1 == null) issues.push('No Scope 1 emissions yet: carbon cost cannot be worked out (Environment › Scope 1 & 2).');
  if (rev == null) issues.push('No revenue: effects cannot be shown as a share of revenue (Organisation › Revenue).');
  const rows = [];
  S.list.forEach((sc) => {
    if (sc.temp == null) issues.push(sc.name + ': record the warming it reaches by 2100 (°C).');
    if ((Object.keys(sc.prices).length || Object.keys(sc.energy).length || Object.keys(sc.hazard).length) && !sc.source) issues.push(sc.name + ': record the source of its values (e.g. NGFS Phase V, the release and download date).');
    if (!Object.keys(sc.prices).length) issues.push(sc.name + ': no carbon price path entered.');
    YEARS.forEach((y) => {
      const R = remaining(e, y), E = s1 == null ? null : s1 * R.share, P = sc.prices[y];
      const carbon = E == null || P == null ? null : (E * (cover / 100) * P * (1 - pass / 100)) / 1e6;
      const energy = I.spend == null || sc.energy[y] == null ? null : I.spend * (sc.energy[y] - 1);
      const mult = sc.hazard[y] == null ? 1 : sc.hazard[y];
      let physical = null; S.sites.forEach((x) => { if (x.prob == null) return; const p = (x.prob / 100) * mult, dmg = x.value != null && x.damage != null ? x.value * p * (x.damage / 100) : 0, down = x.revDay != null && x.down != null ? (x.revDay * x.down * p) / 1000 : 0; physical = (physical || 0) + dmg + down; });
      const parts = [carbon, energy, physical].filter((v) => v != null), total = parts.length ? parts.reduce((a, b) => a + b, 0) : null;
      rows.push({ scenario: sc.id, name: sc.name, temp: sc.temp, year: y, emissions: E == null ? null : Math.round(E), price: P ?? null, carbon, energy, physical, total, pctRev: total != null && rev ? (total / rev) * 100 : null, material: total != null && rev ? (total / rev) * 100 >= thr : null, path: R.path });
    });
  });
  const worst = rows.filter((r) => r.total != null).sort((a, b) => b.total - a.total)[0] || null;
  const resilience = worst && I.margin != null ? { worst, margin: I.margin, within: worst.total < I.margin, text: worst.name + ' in ' + worst.year + ': total effect ' + fm(worst.total) + ' against operating profit of ' + fm(I.margin) + (worst.total < I.margin ? ' (within the buffer)' : ' (exceeds the buffer)') } : null;
  if (worst && I.margin == null) issues.push('Add operating profit (millions) to test resilience against the worst case.');
  return { rows, scenarios: S.list.map((x) => ({ id: x.id, name: x.name, temp: x.temp, source: x.source })), worst, resilience, issues: [...new Set(issues)], defaults, ready: rows.some((r) => r.total != null), cur: o.currency || '', threshold: thr };
}
const fm = (v) => (v == null ? 'n/a' : (Math.round(v * 100) / 100).toLocaleString('en-AU') + 'm');

// for the report writer: the numbers to quote, never to invent
export function forWriter(R) {
  if (!R || !R.ready) return undefined;
  return { method: 'Quantified by GKH Project Champ: carbon cost = Scope 1 on the organisation\'s own reduction path x share priced x scenario carbon price x (1 - pass-through); energy cost = energy spend x (scenario energy index - 1); physical = expected annual loss of each site (chance x damage, plus downtime). Amounts in millions of ' + (R.cur || 'the reporting currency') + '.',
    scenarios: R.scenarios, results: R.rows.map((r) => ({ scenario: r.name, warming_c: r.temp, year: r.year, carbon_cost_m: rnd(r.carbon), energy_cost_m: rnd(r.energy), physical_loss_m: rnd(r.physical), total_m: rnd(r.total), share_of_revenue_pct: rnd(r.pctRev), material: r.material })),
    resilience: R.resilience ? R.resilience.text : undefined, assumptions: R.defaults, rules: 'Quote these figures as calculated; name each scenario with its warming; do not add numbers that are not here.' };
}
const rnd = (v) => (v == null ? null : Math.round(v * 100) / 100);

// every input as an assumption, for the assumptions register and the auditor
export function assumptions(e) {
  const S = e && e.scen ? clean(e.scen) : empty(), I = S.inputs, out = [], cur = ((e || {}).org || {}).currency || '';
  if (!S.list.length) return out;
  S.list.forEach((sc) => { out.push({ area: 'Scenario analysis', text: sc.name + ' (' + (sc.temp != null ? sc.temp + '°C by 2100' : 'warming not recorded') + '): carbon price ' + YEARS.map((y) => y + ' ' + (sc.prices[y] ?? 'n/a')).join(', ') + ' ' + cur + '/tCO2e; energy index ' + YEARS.map((y) => y + ' ' + (sc.energy[y] ?? 'n/a')).join(', ') + '; hazard multiplier ' + YEARS.map((y) => y + ' ' + (sc.hazard[y] ?? '1')).join(', '), basis: sc.source ? 'Values taken from ' + sc.source : '', source: sc.source, from: 'Scenario analysis' }); });
  out.push({ area: 'Financial effects', text: 'Share of Scope 1 under a carbon price ' + (I.cover ?? 100) + '%; carbon cost passed to customers ' + (I.pass ?? 0) + '%; energy spend ' + (I.spend ?? 'n/a') + 'm; operating profit ' + (I.margin ?? 'n/a') + 'm; materiality threshold ' + (I.threshold ?? 1) + '% of revenue', basis: '', source: '', from: 'Scenario analysis' });
  S.sites.filter((x) => x.prob != null).forEach((x) => out.push({ area: 'Physical risk', text: (x.site || 'Site') + ', ' + x.hazard + ': annual chance today ' + x.prob + '%, damage ' + (x.damage ?? 'n/a') + '% of an asset value of ' + (x.value ?? 'n/a') + 'm, downtime ' + (x.down ?? 'n/a') + ' days at ' + (x.revDay ?? 'n/a') + ' thousand a day', basis: '', source: '', from: 'Scenario analysis' }));
  return out;
}
