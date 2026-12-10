// GKH Project Champ: 🔗 the crosswalk. One ESG data point, entered once, and everywhere it is reported:
// GRI, the revised ESRS (with EFRAG's datapoint ID), IFRS S2, the EU Voluntary Standard (VS) and Bursa Malaysia, and the XBRL
// concept that tags it in each taxonomy. The three XBRL exporters read their concept names from here, so a new taxonomy
// version means changing a link, not rewriting an exporter.
// It is the first part of Champ's knowledge graph. Its node types are shared with the project side so projects can join
// later: Organisation, Period, DataPoint, Observation (a value for a period), Framework, Disclosure, XbrlConcept,
// Evidence and Policy. graph(e) returns it as JSON-LD.
//
// References are to the disclosure that asks for the figure. ESRS IDs are from EFRAG's 2026 Draft List of Datapoints for
// the revised ESRS (28 August 2026); XBRL names are checked against each taxonomy in the tests.

const r_ = (v, d) => (v == null || !isFinite(v) ? null : Math.round(v * Math.pow(10, d)) / Math.pow(10, d));
const num = (v) => { if (v === '' || v == null) return null; const n = Number(String(v).replace(/,/g, '')); return isFinite(n) ? n : null; };

export const FRAMEWORKS = {
  GRI: { name: 'GRI Standards', by: 'Global Reporting Initiative' },
  ESRS: { name: 'Revised ESRS (Delegated Regulation (EU) 2026/1563)', by: 'European Commission / EFRAG' },
  ISSB: { name: 'IFRS S2 Climate-related Disclosures', by: 'ISSB (IFRS Foundation)' },
  VS: { name: 'Voluntary Sustainability Reporting Standard (VS)', by: 'European Commission / EFRAG' },
  BURSA: { name: 'Bursa Malaysia common sustainability matters', by: 'Bursa Malaysia' }
};
export const TAXONOMIES = { vs: 'VS XBRL 2026-11-17', s2: 'IFRS Sustainability Disclosure Taxonomy 2024-04-26', esrs: 'Revised ESRS XBRL (EFRAG draft) 2026-08-30' };

// a data point: id, label, unit, where it lives in Champ, how its value is worked out, what it is called in each framework, its XBRL concepts
// ctx: { e, em } (em: Champ's emissions calculation)
export const DATAPOINTS = [
  { id: 'energy.total', label: 'Total energy consumption', unit: 'MWh', dp: 1, from: 'Resources › energy (or fuels and electricity converted)', value: ({ e, em }) => num((e.resources || {}).energyMWh) ?? (em.energy != null ? em.energy : null),
    refs: { GRI: '302-1', ESRS: 'E1-7 · ESRS26_E1-7_01', VS: 'B3', BURSA: 'C4' }, xbrl: { vs: 'TotalEnergyConsumption', esrs: 'TotalEnergyConsumptionRelatedToTheUndertakingSOwnOperations' } },
  { id: 'ghg.scope1', label: 'Gross Scope 1 GHG emissions', unit: 'tCO2e', dp: 1, from: 'Carbon › fuels and refrigerants (Champ\'s calculation)', value: ({ em }) => em.s1t,
    refs: { GRI: '305-1', ESRS: 'E1-8 · ESRS26_E1-8_01', ISSB: 'IFRS S2 §29(a)(i)(1)', VS: 'B3', BURSA: 'C11' }, xbrl: { vs: 'GrossScope1GreenhouseGasEmissions', s2: 'AbsoluteGrossScope1GHGEmissions', esrs: 'AbsoluteGrossScope1GhgEmissionsGeneratedDuringTheReportingPeriod' } },
  { id: 'ghg.scope2loc', label: 'Gross location-based Scope 2 GHG emissions', unit: 'tCO2e', dp: 1, from: 'Carbon › electricity (grid factors)', value: ({ em }) => em.s2loc,
    refs: { GRI: '305-2', ESRS: 'E1-8 · ESRS26_E1-8_03', ISSB: 'IFRS S2 §29(a)(i)(2)', VS: 'B3', BURSA: 'C11' }, xbrl: { vs: 'GrossLocationBasedScope2GreenhouseGasEmissions', s2: 'AbsoluteGrossLocationbasedScope2GHGEmissions', esrs: 'AbsoluteGrossLocationBasedScope2GhgEmissionsGeneratedDuringTheReportingPeriod' } },
  { id: 'ghg.scope2mkt', label: 'Gross market-based Scope 2 GHG emissions', unit: 'tCO2e', dp: 1, from: 'Carbon › electricity and renewable contracts', value: ({ em }) => em.s2mkt,
    refs: { GRI: '305-2', ESRS: 'E1-8 · ESRS26_E1-8_04', ISSB: 'IFRS S2 §29(a)(i)(2)', VS: 'B3', BURSA: 'C11' }, xbrl: { vs: 'GrossMarketBasedScope2GreenhouseGasEmissions', s2: 'AbsoluteGrossMarketbasedScope2GHGEmissions', esrs: 'AbsoluteGrossMarketBasedScope2GhgEmissionsGeneratedDuringTheReportingPeriod' } },
  { id: 'ghg.scope3', label: 'Gross Scope 3 GHG emissions', unit: 'tCO2e', dp: 1, from: 'Scope 3 › categories (Champ\'s calculation)', value: ({ em }) => (em.s3t ? em.s3t : null),
    refs: { GRI: '305-3', ESRS: 'E1-8 · ESRS26_E1-8_05 (significant categories)', ISSB: 'IFRS S2 §29(a)(i)(3)', VS: 'B3', BURSA: 'C11' }, xbrl: { vs: 'GrossScope3GreenhouseGasEmissions', s2: 'AbsoluteGrossScope3GHGEmissions', esrs: 'AbsoluteSignificantGrossScope3GhgEmissionsGeneratedDuringTheReportingPeriod' } },
  { id: 'water.withdrawn', label: 'Total water withdrawn', unit: 'm3', dp: 1, from: 'Resources › water withdrawn', value: ({ e }) => num((e.resources || {}).waterWd),
    refs: { GRI: '303-3', ESRS: 'E3-4 · ESRS26_E3-4_03', VS: 'B6', BURSA: 'C9' }, xbrl: { vs: 'TotalAmountOfWaterWithdrawnFromAllSites', esrs: 'TotalWaterWithdrawals' } },
  { id: 'waste.total', label: 'Total waste generated', unit: 't', dp: 2, from: 'Resources › total waste', value: ({ e }) => num((e.resources || {}).wasteT),
    refs: { GRI: '306-3', ESRS: 'E5-5 · ESRS26_E5-5_06', VS: 'B7', BURSA: 'C10' }, xbrl: { vs: 'TotalWasteGeneratedMass', esrs: 'TotalWeightOfWasteGenerated' } },
  { id: 'waste.diverted', label: 'Waste diverted from disposal', unit: '%', dp: 1, pct: true, from: 'Resources › waste diverted from landfill', value: ({ e }) => num((e.resources || {}).divertPct),
    refs: { GRI: '306-4', ESRS: 'E5-5 · ESRS26_E5-5_07', BURSA: 'C10' }, xbrl: { esrs: 'ProportionOfWasteDivertedFromDisposalPercentageOfTotalWasteGenerated' } },
  { id: 'people.employees', label: 'Number of employees (head count)', unit: 'people', dp: 0, from: 'Organisation › employees', value: ({ e }) => num((e.org || {}).employees),
    refs: { GRI: '2-7', ESRS: 'S1-5 · ESRS26_S1-5_01', VS: 'B1 / B8', BURSA: 'C3' }, xbrl: { vs: 'NumberOfEmployees', esrs: 'TotalNumberOfEmployeesHeadCountAtTheEndOfThePeriod' } },
  { id: 'people.women', label: 'Women employees', unit: 'people', dp: 0, from: 'Workforce › women', value: ({ e }) => num((e.workforce || {}).women),
    refs: { GRI: '405-1', ESRS: 'S1-5 · ESRS26_S1-5_01 (by gender)', VS: 'B8', BURSA: 'C3' }, xbrl: { vs: 'NumberOfFemaleEmployees', esrs: 'TotalNumberOfEmployeesHeadCountAtTheEndOfThePeriod [GenderAxis: Females]' } },
  { id: 'people.bargaining', label: 'Employees covered by collective bargaining', unit: '%', dp: 1, pct: true, from: 'Workforce › collective bargaining', value: ({ e }) => num((e.workforce || {}).bargain),
    refs: { GRI: '2-30', ESRS: 'S1-7 · ESRS26_S1-7_01', VS: 'B10' }, xbrl: { vs: 'PercentageOfEmployeesCoveredByCollectiveBargainingAgreements', esrs: 'PercentageOfItsTotalEmployeesCoveredByCollectiveBargainingAgreements' } },
  { id: 'people.training', label: 'Average training hours per employee', unit: 'hours', dp: 1, from: 'Workforce › training hours', value: ({ e }) => num((e.workforce || {}).trainHrs),
    refs: { GRI: '404-1', ESRS: 'S1-12 · ESRS26_S1-12_02', VS: 'B10', BURSA: 'C6' }, xbrl: { vs: 'AverageNumberOfAnnualTrainingHoursPerEmployee', esrs: 'AverageNumberOfTrainingHoursPerEmployee' } },
  { id: 'people.paygap', label: 'Gender pay gap', unit: '%', dp: 1, pct: true, from: 'Workforce › gender pay gap', value: ({ e }) => num((e.workforce || {}).payGap),
    refs: { GRI: '405-2', ESRS: 'S1-15 · ESRS26_S1-15_01', VS: 'B10' }, xbrl: { vs: 'PercentageGapInPayBetweenFemaleAndMaleEmployees', esrs: 'GenderPayGap' } },
  { id: 'safety.accidents', label: 'Recordable work-related accidents', unit: 'cases', dp: 0, from: 'Workforce › recordable injuries', value: ({ e }) => num((e.workforce || {}).injuries),
    refs: { GRI: '403-9', ESRS: 'S1-13 · ESRS26_S1-13_04', VS: 'B9', BURSA: 'C5' }, xbrl: { vs: 'NumberOfRecordableWorkRelatedAccidentsInTheReportingPeriod', esrs: 'NumberOfRecordableWorkRelatedAccidentsAmongOwnWorkforce' } },
  { id: 'safety.fatalities', label: 'Fatalities from work-related accidents', unit: 'people', dp: 0, from: 'Workforce › fatalities', value: ({ e }) => num((e.workforce || {}).deaths),
    refs: { GRI: '403-9', ESRS: 'S1-13 · ESRS26_S1-13_02', VS: 'B9', BURSA: 'C5' }, xbrl: { vs: 'SumOfFatalitiesAsAResultOfRecordableWorkRelatedAccidentsAndRecordableWorkRelatedIllHealth', esrs: 'NumberOfFatalitiesFromWorkRelatedAccidentsSubjectToLegalRestrictions' } },
  { id: 'conduct.convictions', label: 'Convictions for corruption or bribery', unit: 'cases', dp: 0, from: 'Ethics › convictions', value: ({ e }) => num((e.ethics || {}).convictions),
    refs: { GRI: '205-3', ESRS: 'G1-4 · ESRS26_G1-4_01', VS: 'B11', BURSA: 'C1' }, xbrl: { vs: 'TotalNumberOfConvictionsForTheViolationOfAntiCorruptionAndAntiBriberyLaws', esrs: 'NumberOfConvictionsAndSanctionsForViolationOfAntiCorruptionAndAntiBriberyLaws' } },
  { id: 'conduct.fines', label: 'Fines for corruption or bribery', unit: 'currency', dp: 0, money: true, from: 'Ethics › fines', value: ({ e }) => num((e.ethics || {}).corruptFines),
    refs: { GRI: '2-27', ESRS: 'G1-4 · ESRS26_G1-4_02', VS: 'B11' }, xbrl: { vs: 'TotalAmountOfFinesForTheViolationOfAnticorruptionAndAntibriberyLaws', esrs: 'AmountOfFinesForViolationOfAntiCorruptionAndAntiBriberyLaws' } },
  { id: 'board.independent', label: 'Independent board members', unit: '%', dp: 1, pct: true, from: 'Board › independent directors', value: ({ e }) => num((e.board || {}).indepPct),
    refs: { GRI: '2-9', ESRS: 'GOV-1 · ESRS26_GOV-1_01' }, xbrl: { esrs: 'PercentageOfIndependentBoardMembers' } },
  { id: 'board.women', label: 'Women on the board', unit: 'people', dp: 0, from: 'Board › women on the board', value: ({ e }) => num((e.board || {}).boardWomen),
    refs: { GRI: '405-1', ESRS: 'GOV-1 · ESRS26_GOV-1_03 (as a ratio of women to men)', VS: 'C9 (as a ratio)', BURSA: 'C3' }, xbrl: {} },
  { id: 'climate.carbonPrice', label: 'Internal carbon price', unit: 'currency per tCO2e', dp: 2, money: true, from: 'Climate › internal carbon price', value: ({ e }) => { const v = num((e.climate || {}).carbonPrice); return v != null && v > 0 ? v : null; },
    refs: { ESRS: 'E1-10', ISSB: 'IFRS S2 §29(f)' }, xbrl: { s2: 'PriceForEachMetricTonneOfGHGEmissionsUsedToAssessCostsOfGHGEmissions' } },
  { id: 'climate.target', label: 'GHG reduction target', unit: '%', dp: 1, pct: true, from: 'Climate › reduction target', value: ({ e }) => num((e.climate || {}).tgtPct),
    refs: { ESRS: 'E1-6', ISSB: 'IFRS S2 §33-36', VS: 'C3' }, xbrl: { s2: 'TargetValuePercentage' } }
];
const BY = Object.fromEntries(DATAPOINTS.map((d) => [d.id, d]));
export const dataPoint = (id) => BY[id] || null;
// the XBRL name of a data point in one taxonomy (vs, s2, esrs); throws on a missing link, so an exporter can never tag the wrong thing quietly
export function concept(id, tax) { const d = BY[id]; if (!d) throw new Error('Unknown data point ' + id); const c = (d.xbrl || {})[tax]; if (!c || /\[/.test(c)) throw new Error('No ' + tax + ' concept for ' + id); return c; }
export function valueOf(id, ctx) { const d = BY[id]; if (!d) return null; const v = d.value({ e: ctx.e || {}, em: ctx.em || {} }); return v == null ? null : r_(Number(v), d.dp); }

// the crosswalk for one report: each data point with its value, its source and where it is reported
export function table(e, calc) {
  const em = (calc && calc.em) || {}, ctx = { e, em }, cur = String((e.org || {}).currency || '').toUpperCase();
  const rows = DATAPOINTS.map((d) => ({ id: d.id, label: d.label, unit: d.money ? (d.unit === 'currency' ? cur || 'currency' : d.unit.replace('currency', cur || 'currency')) : d.unit, value: valueOf(d.id, ctx), from: d.from, refs: d.refs, xbrl: d.xbrl }));
  const filled = rows.filter((r) => r.value != null).length, uses = rows.reduce((a, r) => a + (r.value != null ? Object.keys(r.refs).length + Object.keys(r.xbrl).length : 0), 0);
  return { frameworks: FRAMEWORKS, taxonomies: TAXONOMIES, rows, filled, total: rows.length, uses };
}

// 🕸 the knowledge graph of one report, as JSON-LD: shared node types, so the project side can join later
const NS = 'https://gkhconsultancy.com/champ/ontology#';
export function graph(e, calc) {
  const o = e.org || {}, T = table(e, calc), org = 'urn:champ:org:' + (e.id || 'x'), per = org + ':period:' + (o.from || '') + '_' + (o.to || ''), nodes = [];
  nodes.push({ '@id': org, '@type': 'champ:Organisation', 'champ:name': o.name || '', 'champ:country': o.country || '', 'champ:industry': o.industry || '' });
  nodes.push({ '@id': per, '@type': 'champ:Period', 'champ:start': o.from || null, 'champ:end': o.to || null, 'champ:of': { '@id': org } });
  Object.entries(FRAMEWORKS).forEach(([k, f]) => nodes.push({ '@id': 'urn:champ:framework:' + k, '@type': 'champ:Framework', 'champ:name': f.name, 'champ:issuer': f.by }));
  Object.entries(TAXONOMIES).forEach(([k, n]) => nodes.push({ '@id': 'urn:champ:taxonomy:' + k, '@type': 'champ:Taxonomy', 'champ:name': n }));
  T.rows.forEach((r) => {
    const dpId = 'urn:champ:datapoint:' + r.id;
    nodes.push({ '@id': dpId, '@type': 'champ:DataPoint', 'champ:label': r.label, 'champ:unit': r.unit, 'champ:source': r.from,
      'champ:reportedUnder': Object.entries(r.refs).map(([k, ref]) => ({ '@type': 'champ:Disclosure', 'champ:framework': { '@id': 'urn:champ:framework:' + k }, 'champ:reference': ref })),
      'champ:taggedAs': Object.entries(r.xbrl).map(([k, c]) => ({ '@type': 'champ:XbrlConcept', 'champ:taxonomy': { '@id': 'urn:champ:taxonomy:' + k }, 'champ:name': c })) });
    if (r.value != null) nodes.push({ '@id': dpId + ':' + (e.id || 'x') + ':' + (o.to || ''), '@type': 'champ:Observation', 'champ:of': { '@id': dpId }, 'champ:organisation': { '@id': org }, 'champ:period': { '@id': per }, 'champ:value': r.value, 'champ:unit': r.unit });
  });
  return { '@context': { champ: NS, '@vocab': NS }, '@graph': nodes };
}
