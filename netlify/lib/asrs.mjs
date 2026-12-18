// GKH Project Champ: 🇦🇺 Australia's mandatory climate reporting (Corporations Act Chapter 2M, s292A to s296D; AASB S2; ASIC RG 280).
// Who must report and from when (Groups 1, 2 and 3), the Group 3 statement of no material climate risks (s296B), the two required
// scenarios, the first-years reliefs and the modified liability period, and the directors' declaration (standard or modified).
// Checked 18 Dec 2026 against ASIC's pages and the Corporations Amendment (Proprietary Company Thresholds) Regulations 2026
// (F2026L01670, registered 7 Dec 2026). Champ suggests; the organisation and its advisers confirm.

const D = (s) => Date.parse(s + 'T00:00:00Z');
export const GROUP_START = { 1: '2025-01-01', 2: '2026-07-01', 3: '2027-07-01' };
const TESTS = {   // two of three, in AUD millions and FTE at year end (s292A(3))
  1: { rev: 500, assets: 1000, fte: 500 },
  2: { rev: 200, assets: 500, fte: 250 },
  3: { rev: 50, assets: 25, fte: 100 },
};
export const ENTITY_TYPES = ['Public company (listed or a disclosing entity)', 'Public company (unlisted)', 'Proprietary company', 'Company limited by guarantee', 'Registered scheme, super fund or retail CCIV', 'Not lodging a financial report under Chapter 2M'];
export const NGER = ['Not an NGER reporter', 'NGER reporter, at or above the publication threshold (50 kt CO2-e of Scope 1 and 2)', 'NGER reporter, below the publication threshold'];
export const GROUP_CHOICES = ['Auto (from the data)', 'Group 1', 'Group 2', 'Group 3', 'Not in scope (reporting voluntarily)'];
export const auOf = (e) => { const o = (e && e.org) || {}, x = (e && e.au) || {}; return { entity: x.entity || o.auEntity || '', assets: x.assets != null ? x.assets : o.auAssets, nger: x.nger || o.auNger || '', aum: x.aum != null ? x.aum : o.auAum, group: x.group || o.auGroup || '', noMaterial: x.noMaterial || o.auNoMaterial || '', noMaterialWhy: x.noMaterialWhy || o.auNoMaterialWhy || '', directors: x.directors || o.auDirectors || '', declDate: x.declDate || o.auDeclDate || '', declResolution: x.declResolution || o.auDeclResolution || '', declStatus: x.declStatus || o.auDeclStatus || '' }; };
export const isAU = (e) => /^australia$/i.test(String(((e || {}).org || {}).country || '').trim()) || ((e || {}).std || []).includes('AASB_S2');

const num = (v) => (v == null || v === '' || isNaN(+v) ? null : +v);
function twoOfThree(t, v) {   // which of the three tests are met, and whether two are
  const met = []; if (v.rev != null && v.rev >= t.rev) met.push('revenue $' + t.rev + 'm or more'); if (v.assets != null && v.assets >= t.assets) met.push('gross assets $' + (t.assets >= 1000 ? t.assets / 1000 + 'b' : t.assets + 'm') + ' or more'); if (v.fte != null && v.fte >= t.fte) met.push(t.fte + ' or more employees');
  return { ok: met.length >= 2, met };
}
// a proprietary company lodges a financial report (and so a sustainability report) only when it is "large" (s45A): from financial years
// beginning on or after 1 July 2027 that is two of revenue $100m, gross assets $50m, 100 employees (F2026L01670); before, $50m, $25m, 100
export function largeProprietary(v, fyStart) {
  const after = fyStart && fyStart >= D('2027-07-01'), t = after ? { rev: 100, assets: 50, fte: 100 } : { rev: 50, assets: 25, fte: 100 };
  return { ...twoOfThree(t, v), test: after ? '$100m revenue, $50m gross assets, 100 employees (from FYs starting 1 July 2027)' : '$50m revenue, $25m gross assets, 100 employees' };
}

export function classify(e) {
  const o = (e && e.org) || {}, au = auOf(e), w = (e && e.workforce) || {};
  const v = { rev: num(o.revenue), assets: num(au.assets), fte: num(w.fte) != null ? num(w.fte) : num(o.employees) };
  const fyStart = o.from ? Date.parse(o.from) : null, type = au.entity || '', nger = au.nger || '', aum = num(au.aum);
  const notes = [], missing = [];
  if (v.rev == null) missing.push('revenue (AUD millions)'); if (v.assets == null) missing.push('consolidated gross assets (AUD millions)'); if (v.fte == null) missing.push('employees (FTE at year end)'); if (!type) missing.push('entity type'); if (!fyStart) missing.push('the period start date');
  if (o.currency && !/AUD/i.test(o.currency)) notes.push('Revenue is in ' + o.currency + ': the thresholds are in Australian dollars, so convert before relying on this.');
  if (num(w.fte) == null && num(o.employees) != null) notes.push('Employees taken from the headcount: the test counts full-time equivalents at year end (Workforce › FTE).');
  let group = 0, why = [];
  if (/^Not lodging/.test(type)) { why.push('It does not lodge a financial report under Chapter 2M, so the climate reporting rules do not apply to it.'); }
  else {
    const g1 = twoOfThree(TESTS[1], v), g2 = twoOfThree(TESTS[2], v), g3 = twoOfThree(TESTS[3], v), owner = /Registered scheme/.test(type);
    if (g1.ok) { group = 1; why.push('Meets two of the Group 1 tests: ' + g1.met.join(', ') + '.'); }
    else if (/at or above the publication/.test(nger)) { group = 1; why.push('NGER reporter at or above the publication threshold.'); }
    else if (g2.ok) { group = 2; why.push('Meets two of the Group 2 tests: ' + g2.met.join(', ') + '.'); }
    else if (/^NGER reporter/.test(nger)) { group = 2; why.push('NGER reporter (Group 2 covers every other NGER reporter).'); }
    else if (owner && aum != null && aum >= 5000) { group = 2; why.push('Asset owner with $5 billion or more of assets.'); }
    else if (g3.ok && !owner) { group = 3; why.push('Meets two of the Group 3 tests: ' + g3.met.join(', ') + '.'); }
    else why.push('Meets fewer than two of the size tests for any group' + (g3.met.length ? ' (meets: ' + g3.met.join(', ') + ')' : '') + '.');
    if (group && /^Proprietary/.test(type)) { const lp = largeProprietary(v, fyStart);
      if (!lp.ok) { why.push('But as a proprietary company it is not "large" (two of ' + lp.test + '), so it does not lodge a financial report and need not prepare a sustainability report, unless ASIC, its shareholders or a foreign parent require it to lodge.'); notes.push('Large proprietary test changed by the Corporations Amendment (Proprietary Company Thresholds) Regulations 2026, registered 7 Dec 2026; Treasury is consulting on further changes.'); group = 0; } }
  }
  const start = group ? D(GROUP_START[group]) : null, inForce = !!(group && fyStart && fyStart >= start);
  const label = group ? 'Group ' + group : 'Not in scope';
  return { group, label, why, notes, missing, inForce, from: group ? 'Financial years beginning on or after ' + new Date(start).toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '',
    firstYear: !!(inForce && fyStart && fyStart < start + 365 * 864e5), values: v };
}
// the group used: what the person chose, else Champ's
export function groupOf(e) { const ch = auOf(e).group || ''; const m = ch.match(/^Group (\d)/); if (m) return +m[1]; if (/^Not in scope/.test(ch)) return 0; return classify(e).group; }

// ---------- the two scenarios (Corporations Act s296D; Climate Change Act 2022 s3(a)(i) and (ii)): one at 1.5°C, one well exceeding 2°C ----------
// ASIC's guidance reads "well exceeding 2°C" as 2.5°C or more; the scenarios come from the scenario analysis module, else the text field
export function scenarioCheck(e) {
  const list = [], add = (t, src) => { if (t != null && isFinite(+t)) list.push({ t: +t, src }); };
  ((e && e.scen && e.scen.list) || []).forEach((s) => add(s.temp, s.name || 'scenario'));
  const cl = (e && e.climate) || {}; add(cl.scenLow, cl.scenLowName || 'Lower-warming scenario'); add(cl.scenHigh, cl.scenHighName || 'Higher-warming scenario');
  const txt = String(((e && e.climate) || {}).scenario || '');
  for (const m of txt.matchAll(/(\d(?:\.\d)?)\s*(?:°|º|deg(?:rees?)?\s*)?\s*C\b/gi)) add(m[1], 'Scenario analysis text');
  const low = list.find((x) => x.t <= 1.5), high = list.find((x) => x.t >= 2.5);
  const msg = low && high ? '' : 'An Australian climate report needs scenario analysis with at least two scenarios: one at 1.5°C and one well exceeding 2°C (2.5°C or more), as the Corporations Act requires (s296D, by reference to subparagraphs 3(a)(i) and (ii) of the Climate Change Act 2022). ' +
    (!low && !high ? 'Neither is recorded yet.' : !low ? 'The 1.5°C scenario is missing.' : 'The scenario well above 2°C (2.5°C or more) is missing.') + ' Record them in Climate (lower- and higher-warming scenarios) or in Scenario analysis.';
  return { ok: !!(low && high), low, high, found: list.map((x) => x.t), msg };
}

// ---------- the first years: reliefs and the modified liability period ----------
const R0 = (e) => { const o = (e && e.org) || {}, g = groupOf(e), fy = o.from ? Date.parse(o.from) : null; return !!(g && fy && fy >= D(GROUP_START[g])); };
export function reliefs(e) {
  const g = groupOf(e), o = (e && e.org) || {}, fyStart = o.from ? Date.parse(o.from) : null, out = [];
  if (!g || !fyStart) return { group: g, list: out };
  const first = fyStart < D(GROUP_START[g]) + 365 * 864e5, inML = fyStart >= D('2025-01-01') && fyStart < D('2028-01-01');
  if (first) { out.push({ k: 'scope3', name: 'First-year Scope 3 relief', text: 'In its first reporting year the entity need not disclose Scope 3 emissions (AASB S2, paragraph C4(b)). It may still disclose some Scope 3 voluntarily.', applies: true });
    out.push({ k: 'comparatives', name: 'No comparatives in the first year', text: 'No comparative information is needed in the first annual reporting period (AASB S2, paragraph C3).', applies: true }); }
  if (inML) out.push({ k: 'liability', name: 'Modified liability period', text: 'For financial years starting from 1 January 2025 to 31 December 2027, statements about Scope 3 emissions, scenario analysis and transition plans are protected: only ASIC can bring action over them, and only in limited cases (s1707D).', applies: true });
  if (g === 1 && fyStart < D('2026-01-01')) out.push({ k: 'forward', name: 'Forward-looking statements (first year, Group 1)', text: 'In the first year, all forward-looking climate statements in the sustainability report are also protected.', applies: true });
  if (!R0(e)) out.push({ k: 'voluntary', name: 'Reporting before it is required', text: 'A report prepared voluntarily before the entity\'s group starts can also have the modified liability settings, where s1707DA applies and the report contains a signed directors\' declaration saying so. Confirm this with your advisers.', applies: false });
  out.push({ k: 'declaration', name: inML ? 'Modified directors\' declaration' : 'Directors\' declaration', text: inML ? 'For financial years starting from 1 January 2025 to 31 December 2027, the directors declare whether, in their opinion, the entity has taken reasonable steps to ensure the substantive provisions are in accordance with the Act (s296A, modified).' : 'The directors declare whether, in their opinion, the substantive provisions of the sustainability report are in accordance with the Act, including the sustainability standards (s296A).', applies: true });
  return { group: g, first, modifiedLiability: inML, list: out };
}

// ---------- the directors' declaration: the text, from the data; Champ drafts, the board and its advisers confirm ----------
export function declaration(e) {
  const o = (e && e.org) || {}, au = auOf(e), R = reliefs(e), name = o.name || 'the entity', yr = o.year || 'the financial year';
  const dirs = String(au.directors || '').split(/\n+/).map((x) => x.trim()).filter(Boolean);
  const body = R.modifiedLiability
    ? 'In the directors\' opinion, ' + name + ' has taken reasonable steps to ensure that the substantive provisions of the sustainability report for ' + yr + ' are in accordance with the Corporations Act 2001, including section 296C (compliance with sustainability standards) and section 296D (climate statement disclosures).'
    : 'In the directors\' opinion, the substantive provisions of the sustainability report of ' + name + ' for ' + yr + ' are in accordance with the Corporations Act 2001, including section 296C (compliance with sustainability standards) and section 296D (climate statement disclosures).';
  return { title: 'Directors\' declaration', modified: !!R.modifiedLiability, body, after: 'This declaration is made in accordance with a resolution of the directors' + (au.declResolution ? ' (' + au.declResolution + ')' : '') + '.',
    signed: dirs, date: au.declDate || '', status: au.declStatus || 'Not started', note: 'Drafted by Champ from the data: the board and its advisers confirm the wording before signing.' };
}
// the Group 3 statement that there are no material climate-related financial risks or opportunities (s296B(1))
export function noMaterial(e) {
  const au = auOf(e), g = groupOf(e);
  if (!/^Yes/.test(au.noMaterial || '')) return null;
  if (g !== 3) return { error: 'Only a Group 3 entity can state that it has no material climate risks or opportunities (s296B). Champ has it as ' + (g ? 'Group ' + g : 'not in scope') + '.' };
  if (String(au.noMaterialWhy || '').trim().length < 80) return { error: 'Explain how the entity determined that it has no material climate-related financial risks or opportunities (s296B): at least a few sentences, with the records kept.' };
  return { statement: 'For ' + (((e.org || {}).year) || 'the financial year') + ', ' + (((e.org || {}).name) || 'the entity') + ' has no material financial risks or opportunities relating to climate.', how: String(au.noMaterialWhy).trim() };
}

// everything for one Australian entity, for the page and the report writer
export function forEntity(e) {
  if (!isAU(e)) return null;
  const c = classify(e), g = groupOf(e), nm = noMaterial(e), sc = scenarioCheck(e), R = reliefs(e), dec = declaration(e);
  // in force for the group that applies (chosen or classified): the report's year starts on or after the group's start
  const o = e.org || {}, fyStart = o.from ? Date.parse(o.from + 'T00:00:00Z') : null, start = g ? Date.parse(GROUP_START[g] + 'T00:00:00Z') : null, inForce = !!(g && fyStart && fyStart >= start);
  const groupFrom = g ? new Date(start).toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '';
  // reports are held back only when the rules apply: an in-scope group whose year has started, or a report written to AASB S2
  const applies = !!g && (inForce || (e.std || []).includes('AASB_S2'));
  return { classified: c, group: g, chosen: auOf(e).group || 'Auto (from the data)', inForce, groupFrom, noMaterial: nm, scenarios: sc, reliefs: R.list, modifiedLiability: !!R.modifiedLiability, firstYear: !!R.first, declaration: dec,
    blocking: !applies || (nm && nm.statement) ? null : (sc.ok ? null : sc.msg) };
}
