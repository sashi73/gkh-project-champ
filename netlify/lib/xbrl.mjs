// GKH Project Champ: 🏷 the report as Inline XBRL, on the Voluntary Standard (VS) for SMEs, Basic Module.
// The figures Champ already holds are written into a readable page, each tagged with its official name from EFRAG's VS XBRL
// taxonomy (2026-11-17, the version that follows the European Commission's Delegated Regulation on the voluntary standard,
// which grew out of the VSME). A bank's or a customer's system can read the figures straight from the page.
// Only figures that match a taxonomy concept exactly are tagged; anything Champ cannot tag faithfully is listed, never guessed.
// Phase 1: the Basic Module (B1, B3, B6, B7, B8, B9, B10, B11). Later: the Comprehensive Module, then IFRS S2.

export const TAXONOMY = { name: 'EFRAG Voluntary Standard (VS) XBRL taxonomy', version: '2026-11-17', entry: 'https://xbrl.efrag.org/taxonomy/vs/2026-11-17/vs-all.xsd', ns: 'https://xbrl.efrag.org/taxonomy/vs/2026-11-17/vs', country: 'https://xbrl.org/2024/iso3166' };
// every concept this export uses, with its data type, as in the taxonomy (checked against EFRAG's files in the tests)
export const CONCEPTS = {
  BasisForPreparation: 'enumerationItemType', BasisForReporting: 'enumerationItemType', Turnover: 'monetaryItemType', NumberOfEmployees: 'decimalItemType', TypeOfNumberOfEmployees: 'enumerationItemType',
  EmployeeCountingMethodology: 'enumerationItemType', CountryOfPrimaryOperationsAndLocationOfSignificantAssets: 'enumerationItemType', DescriptionOfSustainabilityRelatedCertificationsOrLabels: 'textBlockItemType',
  IntroductionAndOrEntitySpecificInformation: 'textBlockItemType', TotalEnergyConsumption: 'energyItemType', EnergyConsumptionFromElectricity: 'energyItemType', EnergyConsumptionFromFuels: 'energyItemType',
  GrossScope1GreenhouseGasEmissions: 'ghgEmissionsItemType', GrossLocationBasedScope2GreenhouseGasEmissions: 'ghgEmissionsItemType', GrossMarketBasedScope2GreenhouseGasEmissions: 'ghgEmissionsItemType',
  TotalGrossLocationBasedScope1AndScope2GHGEmissions: 'ghgEmissionsItemType', TotalGrossMarketBasedScope1AndScope2GHGEmissions: 'ghgEmissionsItemType', GrossScope3GreenhouseGasEmissions: 'ghgEmissionsItemType',
  TotalGrossLocationBasedGHGEmissions: 'ghgEmissionsItemType', TotalGrossMarketBasedGHGEmissions: 'ghgEmissionsItemType', TotalAmountOfWaterWithdrawnFromAllSites: 'volumeItemType',
  TotalHazardousWasteGeneratedMass: 'massItemType', TotalNonHazardousWasteGeneratedMass: 'massItemType', TotalWasteGeneratedMass: 'massItemType', NumberOfFemaleEmployees: 'decimalItemType', NumberOfMaleEmployees: 'decimalItemType',
  NumberOfRecordableWorkRelatedAccidentsInTheReportingPeriod: 'decimalItemType', SumOfFatalitiesAsAResultOfRecordableWorkRelatedAccidentsAndRecordableWorkRelatedIllHealth: 'decimalItemType',
  PercentageGapInPayBetweenFemaleAndMaleEmployees: 'percentItemType', PercentageOfEmployeesCoveredByCollectiveBargainingAgreements: 'percentItemType', AverageNumberOfAnnualTrainingHoursPerEmployee: 'decimalItemType'
};
export const MEMBERS = ['OptionABasicModuleOnlyMember', 'IndividualMember', 'ConsolidatedMember', 'HeadcountMember', 'Full-TimeEquivalentFTEMember', 'AtTheEndOfTheReportingPeriodMember', 'RenewableEnergyMember', 'NonRenewableEnergyMember', 'BreakdownOfEnergyConsumptionAxis'];
const UNIT_OF = { energyItemType: 'MWh', ghgEmissionsItemType: 'tCO2e', volumeItemType: 'm3', massItemType: 't', decimalItemType: 'pure', percentItemType: 'pure' };
const UTR = { MWh: 'utr:MWh', tCO2e: 'utr:tCO2e', m3: 'utr:m3', t: 'utr:t', pure: 'xbrli:pure' };

const x = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const num = (v) => { if (v === '' || v == null) return null; const n = Number(String(v).replace(/,/g, '')); return isFinite(n) ? n : null; };
const iso = (d) => (/^\d{4}-\d{2}-\d{2}$/.test(String(d || '')) ? String(d) : null);
const yes = (v) => /^(yes|true|y)$/i.test(String(v || '').trim());

// a figure as shown, with its precision: the iXBRL "decimals" is how many decimal places of the stored value are reliable
function show(v, dp) { const f = Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp }); return { text: f, sign: v < 0 }; }

// one writer for every standard: the prefix and namespace of its taxonomy, its entry point, its sections
function writer(STD, { e, countries }) {
  const o = e.org || {}, facts = [], missing = [], hidden = [], from = iso(o.from), to = iso(o.to), P = STD.prefix;
  const cur = String(o.currency || '').toUpperCase().slice(0, 3), country = (countries || []).find((c) => String(c[0]).toLowerCase() === String(o.country || '').toLowerCase());
  const scheme = o.reg ? 'https://gkhconsultancy.com/xbrl/registration/' + encodeURIComponent((country && country[1]) || 'XX') : 'https://gkhconsultancy.com/xbrl/name', ident = String(o.reg || o.name || 'entity').replace(/\s+/g, ' ').trim().slice(0, 120);
  const usedCtx = new Set(['c']), usedUnits = new Set(), dims = STD.dims || {};
  const N = (concept, value, label, { dp = 0, ctxId = 'c', pct = false, money = false, millions = false, sect } = {}) => {
    if (value == null || !isFinite(value)) { missing.push({ sect, label, why: 'no figure in the data' }); return; }
    const type = STD.concepts[concept]; if (!type) throw new Error('Unknown concept ' + concept);
    const unit = money ? 'cur' : UNIT_OF[type]; usedUnits.add(unit); usedCtx.add(ctxId);
    const scale = pct ? -2 : millions ? 6 : 0, shown = show(value, dp), decimals = dp - scale;
    facts.push({ sect, label, concept, html: '<ix:nonFraction name="' + P + ':' + concept + '" contextRef="' + ctxId + '" unitRef="u_' + unit + '" decimals="' + decimals + '" scale="' + scale + '" format="ixt:num-dot-decimal"' + (shown.sign ? ' sign="-"' : '') + '>' + shown.text + '</ix:nonFraction>', after: pct ? '%' : money ? (millions ? ' million ' : ' ') + cur : unit === 'pure' ? '' : ' ' + (unit === 'm3' ? 'm³' : unit) });
  };
  const T = (concept, text, label, sect) => { if (!STD.concepts[concept]) throw new Error('Unknown concept ' + concept); if (!String(text || '').trim()) { missing.push({ sect, label, why: 'no text in the data' }); return; } facts.push({ sect, label, block: true, concept, html: '<ix:nonNumeric name="' + P + ':' + concept + '" contextRef="c" escape="true"><p>' + x(text).replace(/\n+/g, '</p><p>') + '</p></ix:nonNumeric>' }); };
  const E = (concept, members, label, shownText, sect, ns) => { if (!STD.concepts[concept]) throw new Error('Unknown concept ' + concept); const L = [].concat(members); hidden.push('<ix:nonNumeric name="' + P + ':' + concept + '" contextRef="c">' + x(L.map((m) => (ns || STD.ns) + '#' + m).join(' ')) + '</ix:nonNumeric>'); facts.push({ sect, label, concept, html: x(shownText) + ' <small class="tag" title="Tagged as ' + P + ':' + concept + '">tagged</small>' }); };
  const B = (concept, value, label, sect) => { if (!STD.concepts[concept]) throw new Error('Unknown concept ' + concept); if (value == null) { missing.push({ sect, label, why: 'not answered in the data' }); return; } hidden.push('<ix:nonNumeric name="' + P + ':' + concept + '" contextRef="c">' + (value ? 'true' : 'false') + '</ix:nonNumeric>'); facts.push({ sect, label, concept, html: (value ? 'Yes' : 'No') + ' <small class="tag" title="Tagged as ' + P + ':' + concept + '">tagged</small>' }); };
  const Y = (concept, year, label, sect) => { if (!STD.concepts[concept]) throw new Error('Unknown concept ' + concept); if (!/^\d{4}$/.test(String(year || ''))) { missing.push({ sect, label, why: 'no year in the data' }); return; } facts.push({ sect, label, concept, html: '<ix:nonNumeric name="' + P + ':' + concept + '" contextRef="c">' + String(year) + '</ix:nonNumeric>' }); };
  const page = (title, sub, SECT, file) => {
    const unitXml = { cur: '<xbrli:unit id="u_cur"><xbrli:measure>iso4217:' + x(cur) + '</xbrli:measure></xbrli:unit>' };
    Object.keys(UTR).forEach((u) => { unitXml[u] = '<xbrli:unit id="u_' + u + '"><xbrli:measure>' + UTR[u] + '</xbrli:measure></xbrli:unit>'; });
    const context = (id, dim) => '<xbrli:context id="' + id + '"><xbrli:entity><xbrli:identifier scheme="' + x(scheme) + '">' + x(ident) + '</xbrli:identifier></xbrli:entity><xbrli:period><xbrli:startDate>' + from + '</xbrli:startDate><xbrli:endDate>' + to + '</xbrli:endDate></xbrli:period>' + (dim ? '<xbrli:scenario><xbrldi:explicitMember dimension="' + dim[0] + '">' + dim[1] + '</xbrldi:explicitMember></xbrli:scenario>' : '') + '</xbrli:context>';
    const header = '<ix:header>' + (hidden.length ? '<ix:hidden>' + hidden.join('') + '</ix:hidden>' : '') + '<ix:references><link:schemaRef xlink:type="simple" xlink:href="' + STD.entry + '"/></ix:references><ix:resources>' + [...usedCtx].map((id) => context(id, id === 'c' ? null : dims[id])).join('') + [...usedUnits].map((u) => unitXml[u]).join('') + '</ix:resources></ix:header>';
    const body = Object.keys(SECT).map((k) => { const F = facts.filter((f) => f.sect === k), M = missing.filter((m) => m.sect === k); if (!F.length && !M.length) return '';
      return '<div class="sec"><h2>' + x(SECT[k]) + '</h2>' + (F.filter((f) => !f.block).length ? '<table><tbody>' + F.filter((f) => !f.block).map((f) => '<tr><th>' + x(f.label) + '</th><td>' + f.html + x(f.after || '') + '</td></tr>').join('') + '</tbody></table>' : '') +
        F.filter((f) => f.block).map((f) => '<h3>' + x(f.label) + '</h3><div class="tb">' + f.html + '</div>').join('') + (M.length ? '<ul class="miss">' + M.map((m) => '<li>' + x(m.label) + ': not tagged (' + x(m.why) + ')</li>').join('') + '</ul>' : '') + '</div>'; }).join('');
    const html = '<?xml version="1.0" encoding="UTF-8"?>\n<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="' + x(W0.lang || 'en') + '" xmlns:ix="http://www.xbrl.org/2013/inlineXBRL" xmlns:ixt="http://www.xbrl.org/inlineXBRL/transformation/2020-02-12" xmlns:xbrli="http://www.xbrl.org/2003/instance" xmlns:xbrldi="http://xbrl.org/2006/xbrldi" xmlns:link="http://www.xbrl.org/2003/linkbase" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:iso4217="http://www.xbrl.org/2003/iso4217" xmlns:utr="http://www.xbrl.org/2009/utr" xmlns:' + P + '="' + STD.ns + '">' +
      '<head><meta http-equiv="Content-Type" content="text/html; charset=UTF-8"/><title>' + x(title) + '</title><style type="text/css">body{font-family:Arial,Helvetica,sans-serif;color:#1e293b;max-width:860px;margin:24px auto;padding:0 18px;line-height:1.5}h1{font-size:22px;margin:0 0 4px}h2{font-size:16px;border-bottom:2px solid #0b2a5b;padding-bottom:4px;margin-top:26px}h3{font-size:14px;margin:12px 0 4px}table{border-collapse:collapse;width:100%}th,td{text-align:left;padding:6px 8px;border-bottom:1px solid #e5e7eb;font-size:14px;vertical-align:top}th{width:55%;font-weight:600}.miss{color:#64748b;font-size:12.5px}.tag{font-size:10px;color:#64748b;border:1px solid #cbd5e1;border-radius:4px;padding:0 4px}.meta{color:#475569;font-size:13px}.tb p{margin:0 0 6px}</style></head><body>' +
      '<div style="display:none">' + header + '</div><h1>' + x(o.name || '') + '</h1><p class="meta">' + x(sub) + ' · ' + x(from) + ' to ' + x(to) + ' · Machine-readable figures tagged with ' + x(STD.name) + ' (' + STD.version + ')</p>' + body +
      '<p class="meta" style="margin-top:28px">Prepared with GKH Project Champ. Figures come from the organisation\'s data in Champ; emissions are Champ\'s calculation with the factor set named in the report.</p></body></html>';
    return { html, tagged: facts.length, facts: facts.map((f) => ({ concept: P + ':' + f.concept, label: f.label, sect: f.sect })), missing, file: String(o.name || 'report').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-') + '-' + file + '-' + to.slice(0, 4) + '.xhtml', taxonomy: { name: STD.name, version: STD.version, entry: STD.entry } };
  };
  const W0 = { o, from, to, cur, country, N, T, E, B, Y, page, missing, facts, lang: 'en' }; return W0;
}

const VS = { prefix: 'vs', name: TAXONOMY.name, version: TAXONOMY.version, entry: TAXONOMY.entry, ns: TAXONOMY.ns, concepts: CONCEPTS, dims: { ren: ['vs:BreakdownOfEnergyConsumptionAxis', 'vs:RenewableEnergyMember'], non: ['vs:BreakdownOfEnergyConsumptionAxis', 'vs:NonRenewableEnergyMember'] } };
const r_ = (v, d) => (v == null ? null : Math.round(v * Math.pow(10, d)) / Math.pow(10, d));
export function build({ e, calc, countries }) {
  const W = writer(VS, { e, countries }), { o, from, to, cur, country, N, T, E } = W, em = (calc && calc.em) || {}, wf = e.workforce || {}, rs = e.resources || {}, cb = e.carbon || {}, missing = W.missing, r = r_;
  if (!from || !to) return { error: 'Add the reporting period (start and end dates) in the Organisation tab first: every XBRL figure needs its period.' };
  const many = o.entities && String(o.entities).trim().split(/\n/).length > 1;
  // B1 basis for preparation
  E('BasisForPreparation', 'OptionABasicModuleOnlyMember', 'Basis for preparation', 'Basic Module only', 'B1');
  E('BasisForReporting', many ? 'ConsolidatedMember' : 'IndividualMember', 'Basis for reporting', many ? 'Consolidated' : 'Individual', 'B1');
  if (country) E('CountryOfPrimaryOperationsAndLocationOfSignificantAssets', country[1], 'Country of primary operations', country[0], 'B1', TAXONOMY.country); else missing.push({ sect: 'B1', label: 'Country of primary operations', why: 'country not recognised' });
  const empN = num(o.employees), fte = num(wf.fte);
  if (empN != null || fte != null) { N('NumberOfEmployees', empN != null ? empN : fte, 'Number of employees', { dp: empN != null ? 0 : 1, sect: 'B1' }); E('TypeOfNumberOfEmployees', empN != null ? 'HeadcountMember' : 'Full-TimeEquivalentFTEMember', 'Type of number of employees', empN != null ? 'Headcount' : 'Full-time equivalent (FTE)', 'B1'); E('EmployeeCountingMethodology', 'AtTheEndOfTheReportingPeriodMember', 'Employee counting methodology', 'At the end of the reporting period', 'B1'); }
  else missing.push({ sect: 'B1', label: 'Number of employees', why: 'no figure in the data' });
  if (/^[A-Z]{3}$/.test(cur)) N('Turnover', num(o.revenue), 'Turnover', { dp: num(o.revenue) != null && num(o.revenue) < 10 ? 2 : 1, money: true, millions: true, sect: 'B1' }); else missing.push({ sect: 'B1', label: 'Turnover', why: 'no currency' });
  T('IntroductionAndOrEntitySpecificInformation', o.about, 'About the undertaking', 'B1');
  const certs = Object.entries({ 'ISO 14001 environmental management': rs.iso14001, 'ISO 45001 safety management': (e.certs || {}).iso45001, 'ISO 9001 quality management': (e.certs || {}).iso9001, 'ISO 27001 information security': (e.certs || {}).iso27001 }).filter(([, v]) => yes(v) || /certified|yes/i.test(String(v || ''))).map(([k]) => k);
  if (certs.length) T('DescriptionOfSustainabilityRelatedCertificationsOrLabels', 'The undertaking holds: ' + certs.join('; ') + '.', 'Certifications and labels', 'B1');
  // B3 energy and greenhouse gas emissions (Champ's calculation; the default reporting scope: as currently stated)
  const energy = num(rs.energyMWh) ?? (em.energy != null ? em.energy : null), elec = (em.elecSites || []).reduce((a, s) => a + (s.mwh || 0), 0) || num(cb.elec), green = (em.elecSites || []).reduce((a, s) => a + (s.green || 0), 0) || num(cb.green) || 0;
  N('TotalEnergyConsumption', r(energy, 1), 'Total energy consumption', { dp: 1, sect: 'B3' });
  if (elec) { N('EnergyConsumptionFromElectricity', r(elec, 1), 'Energy consumption from electricity (total)', { dp: 1, sect: 'B3' }); if (green) { N('EnergyConsumptionFromElectricity', r(green, 1), 'of which renewable', { dp: 1, ctxId: 'ren', sect: 'B3' }); N('EnergyConsumptionFromElectricity', r(Math.max(0, elec - green), 1), 'of which non-renewable', { dp: 1, ctxId: 'non', sect: 'B3' }); } }
  if (energy != null && elec) N('EnergyConsumptionFromFuels', r(Math.max(0, energy - elec), 1), 'Energy consumption from fuels', { dp: 1, sect: 'B3' });
  N('GrossScope1GreenhouseGasEmissions', r(em.s1t, 1), 'Gross Scope 1 GHG emissions', { dp: 1, sect: 'B3' });
  N('GrossLocationBasedScope2GreenhouseGasEmissions', r(em.s2loc, 1), 'Gross location-based Scope 2 GHG emissions', { dp: 1, sect: 'B3' });
  N('GrossMarketBasedScope2GreenhouseGasEmissions', r(em.s2mkt, 1), 'Gross market-based Scope 2 GHG emissions', { dp: 1, sect: 'B3' });
  N('TotalGrossLocationBasedScope1AndScope2GHGEmissions', r(em.s12, 1), 'Total location-based Scope 1 and 2 GHG emissions', { dp: 1, sect: 'B3' });
  N('TotalGrossMarketBasedScope1AndScope2GHGEmissions', r(em.s12mkt, 1), 'Total market-based Scope 1 and 2 GHG emissions', { dp: 1, sect: 'B3' });
  if (em.s3t) { N('GrossScope3GreenhouseGasEmissions', r(em.s3t, 1), 'Gross Scope 3 GHG emissions', { dp: 1, sect: 'B3' }); N('TotalGrossLocationBasedGHGEmissions', r(em.total, 1), 'Total location-based GHG emissions', { dp: 1, sect: 'B3' }); N('TotalGrossMarketBasedGHGEmissions', r(em.totalMkt, 1), 'Total market-based GHG emissions', { dp: 1, sect: 'B3' }); }
  // B6 water, B7 waste
  N('TotalAmountOfWaterWithdrawnFromAllSites', r(num(rs.waterWd), 1), 'Total water withdrawn', { dp: 1, sect: 'B6' });
  const waste = num(rs.wasteT), haz = num(rs.hazT);
  N('TotalWasteGeneratedMass', r(waste, 2), 'Total waste generated', { dp: 2, sect: 'B7' });
  if (haz != null) { N('TotalHazardousWasteGeneratedMass', r(haz, 2), 'Hazardous waste', { dp: 2, sect: 'B7' }); if (waste != null) N('TotalNonHazardousWasteGeneratedMass', r(Math.max(0, waste - haz), 2), 'Non-hazardous waste', { dp: 2, sect: 'B7' }); }
  if (num(rs.divertPct) != null) missing.push({ sect: 'B7', label: 'Waste diverted from landfill', why: 'VS asks for recycling and reuse separately; Champ holds the combined share' });
  // B8 workforce, B9 health and safety, B10 pay and training
  const women = num(wf.women);
  N('NumberOfFemaleEmployees', women, 'Number of female employees', { sect: 'B8' });
  if (women != null && empN != null && empN >= women) N('NumberOfMaleEmployees', empN - women, 'Number of male employees', { sect: 'B8' });
  N('NumberOfRecordableWorkRelatedAccidentsInTheReportingPeriod', num(wf.injuries), 'Recordable work-related accidents', { sect: 'B9' });
  N('SumOfFatalitiesAsAResultOfRecordableWorkRelatedAccidentsAndRecordableWorkRelatedIllHealth', num(wf.deaths), 'Fatalities', { sect: 'B9' });
  if (num(wf.ltifr) != null) missing.push({ sect: 'B9', label: 'Rate of recordable work-related accidents', why: 'Champ holds the lost-time injury rate, which counts only lost-time injuries' });
  N('PercentageGapInPayBetweenFemaleAndMaleEmployees', num(wf.payGap), 'Gender pay gap', { dp: 1, pct: true, sect: 'B10' });
  N('PercentageOfEmployeesCoveredByCollectiveBargainingAgreements', num(wf.bargain), 'Covered by collective bargaining', { dp: 1, pct: true, sect: 'B10' });
  N('AverageNumberOfAnnualTrainingHoursPerEmployee', num(wf.trainHrs), 'Average annual training hours per employee', { dp: 1, sect: 'B10' });
  missing.push({ sect: 'B11', label: 'Convictions and fines for corruption and bribery', why: 'Champ records confirmed incidents, not convictions and fines: add them to tag B11' });
  return W.page((o.name || 'Report') + ': sustainability report, Voluntary Standard (VS) Basic Module, ' + from + ' to ' + to, 'Sustainability report on the Voluntary Standard (VS) for SMEs, Basic Module',
    { B1: 'B1 · Basis for preparation', B3: 'B3 · Energy and greenhouse gas emissions', B6: 'B6 · Water', B7: 'B7 · Resource use, circular economy and waste', B8: 'B8 · Workforce: general characteristics', B9: 'B9 · Workforce: health and safety', B10: 'B10 · Workforce: remuneration, collective bargaining and training', B11: 'B11 · Convictions and fines for corruption and bribery' }, 'VS-Basic');
}

// ---------- 🌍 IFRS S2 (climate), on the IFRS Sustainability Disclosure Taxonomy 2024 (the ISSB's taxonomy, from the IFRS Foundation)
export const S2_TAXONOMY = { name: 'IFRS Sustainability Disclosure Taxonomy', version: '2024-04-26', entry: 'https://xbrl.ifrs.org/taxonomy/ifrs_sds/2024-04-26/ifrs_sds_2024-04-26.xsd', ns: 'https://xbrl.ifrs.org/taxonomy/2024-04-26/ifrs-sds' };
export const S2_CONCEPTS = { IdentityOfGovernanceBodysOrIndividualsResponsibleForOversightOfRisksAndOpportunitiesExplanatory: 'textBlockItemType', ClimaterelatedPerformanceMetricsAreIncludedInRemunerationPolicies: 'booleanItemType', DescriptionOfRiskOrOpportunityExplanatory: 'textBlockItemType', EntityHasClimaterelatedTransitionPlan: 'booleanItemType', ClimaterelatedTransitionPlanExplanatory: 'textBlockItemType', OtherDisclosuresAboutCurrentAndAnticipatedFinancialEffectsOfRisksAndOpportunitiesExplanatory: 'textBlockItemType', EntityUsesClimaterelatedScenarioAnalysisToInformIdentificationOfClimaterelatedRisks: 'booleanItemType', HowAndWhenClimaterelatedScenarioAnalysisWasCarriedOutExplanatory: 'textBlockItemType', ProcessesAndRelatedPoliciesToIdentifyAssessPrioritiseAndMonitorRisksExplanatory: 'textBlockItemType', AbsoluteGrossScope1GHGEmissions: 'ghgEmissionsItemType', AbsoluteGrossLocationbasedScope2GHGEmissions: 'ghgEmissionsItemType', AbsoluteGrossMarketbasedScope2GHGEmissions: 'ghgEmissionsItemType', AbsoluteGrossScope3GHGEmissions: 'ghgEmissionsItemType', AbsoluteGrossScope1And2GHGEmissions: 'ghgEmissionsItemType', AbsoluteGrossScope12And3GHGEmissions: 'ghgEmissionsItemType', MeasurementApproachUsedInCalculatingGHGEmissionsIfMeasuredInAccordanceWithGHGProtocol: 'enumerationItemType', CategoriesIncludedWithinMeasureOfScope3GHGEmissions: 'enumerationSetItemType', ApproachUsedToMeasureGHGEmissionsExplanatory: 'textBlockItemType', EmissionFactorsUsedInCalculatingGHGEmissionsExplanatory: 'textBlockItemType', EntityAppliesCarbonPriceInDecisionmaking: 'booleanItemType', PriceForEachMetricTonneOfGHGEmissionsUsedToAssessCostsOfGHGEmissions: 'monetaryItemType', DescriptionOfSpecificQuantitativeOrQualitativeTargetSetOrRequiredToMeetExplanatory: 'textBlockItemType', BasePeriodFromWhichProgressForTargetIsMeasured: 'gYearItemType', TargetValuePercentage: 'percentItemType', PeriodOverWhichTargetApplies: 'stringItemType', DetailsOfInclusionWithinScope3GHGEmissionsExplanatory: 'textBlockItemType', ExtentToWhichAndHowAchievingNetGreenhouseEmissionsTargetReliesOnUseOfCarbonCreditsExplanatory: 'textBlockItemType', AssessmentOfClimateResilienceExplanatory: 'textBlockItemType', ExplanationOfWhetherAndHowCarbonPriceIsAppliedInDecisionmakingExplanatory: 'textBlockItemType' };
export const S2_MEMBERS = ['ControlApproachMember', 'EquityShareApproachMember', 'Category1PurchasedGoodsAndServicesMember', 'Category2CapitalGoodsMember', 'Category3FuelAndEnergyrelatedActivitiesNotIncludedInScope1OrScope2Member', 'Category4UpstreamTransportationAndDistributionMember', 'Category5WasteGeneratedInOperationsMember', 'Category6BusinessTravelMember', 'Category7EmployeeCommutingMember'];
const S2 = { prefix: 'ifrs-sds', name: S2_TAXONOMY.name, version: S2_TAXONOMY.version, entry: S2_TAXONOMY.entry, ns: S2_TAXONOMY.ns, concepts: S2_CONCEPTS };
// Champ's Scope 3 lines and the GHG Protocol categories they belong to
const S3CAT = { purch: 'Category1PurchasedGoodsAndServicesMember', supplier: 'Category1PurchasedGoodsAndServicesMember', capex: 'Category2CapitalGoodsMember', fuelEnergy: 'Category3FuelAndEnergyrelatedActivitiesNotIncludedInScope1OrScope2Member', freight: 'Category4UpstreamTransportationAndDistributionMember', landfill: 'Category5WasteGeneratedInOperationsMember', recycled: 'Category5WasteGeneratedInOperationsMember', air: 'Category6BusinessTravelMember', car: 'Category6BusinessTravelMember', hotel: 'Category6BusinessTravelMember', commute: 'Category7EmployeeCommutingMember' };
const S3NAME = (m) => m.replace(/^Category(\d+)/, 'Category $1: ').replace(/Member$/, '').replace(/([a-z])([A-Z])/g, '$1 $2').replace('Energyrelated', 'Energy-related').trim();
const said = (v) => { const t = String(v == null ? '' : v).trim(); return t && !/^(no|none|n\/a|not yet|none yet|not applicable|-)$/i.test(t) ? t : ''; };
const list = (v) => (Array.isArray(v) ? v : String(v || '').split(/\n+/)).map((t) => String(t).trim()).filter(Boolean);
// the written report's text for a part (a string, or a list of items), when Champ has written one
const part = (doc, k) => { const v = ((doc || {}).sections || {})[k]; if (!v) return ''; if (typeof v === 'string') return v; if (Array.isArray(v)) return v.map((it) => (typeof it === 'string' ? it : Object.values(it || {}).filter((z) => typeof z === 'string' || typeof z === 'number').join(' · '))).join('\n'); return ''; };
const ynp = (v) => (/^(yes|partly)$/i.test(String(v || '').trim()) ? true : /^no$/i.test(String(v || '').trim()) ? false : null);
export function buildS2({ e, calc, countries, doc }) {
  const W = writer(S2, { e, countries }), { o, from, to, cur, N, T, E, B, Y } = W, em = (calc && calc.em) || {}, cl = e.climate || {}, cbn = e.carbon || {}, missing = W.missing, r = r_;
  if (!from || !to) return { error: 'Add the reporting period (start and end dates) in the Organisation tab first: every XBRL figure needs its period.' };
  // Governance
  const D = doc && doc.sections ? doc : null;   // the narrative comes from the written report (in its language); the yes/no answers and figures from the data
  T('IdentityOfGovernanceBodysOrIndividualsResponsibleForOversightOfRisksAndOpportunitiesExplanatory', part(D, 'climate_governance') || part(D, 'board_oversight'), 'Body or individuals responsible for oversight of climate-related risks and opportunities', 'gov');
  B('ClimaterelatedPerformanceMetricsAreIncludedInRemunerationPolicies', /^(yes|no|true|false)$/i.test(String(cl.climatePay || '').trim()) ? yes(cl.climatePay) : null, 'Climate-related performance metrics are included in remuneration policies', 'gov');
  // Strategy
  const ro = part(D, 'climate_risks') ? part(D, 'climate_risks') + (part(D, 'opportunities') ? '\n' + part(D, 'opportunities') : '') : list(cl.risks).map((t) => 'Risk: ' + t).concat(list(cl.opps).map((t) => 'Opportunity: ' + t)).join('\n');
  T('DescriptionOfRiskOrOpportunityExplanatory', ro, 'Climate-related risks and opportunities', 'str');
  T('OtherDisclosuresAboutCurrentAndAnticipatedFinancialEffectsOfRisksAndOpportunitiesExplanatory', part(D, 'climate_strategy'), 'Climate strategy and the current and anticipated effects', 'str');
  B('EntityHasClimaterelatedTransitionPlan', ynp(cl.transition), 'The entity has a climate-related transition plan', 'str');
  if (ynp(cl.transition)) T('ClimaterelatedTransitionPlanExplanatory', part(D, 'transition_plan'), 'Climate-related transition plan', 'str');
  B('EntityUsesClimaterelatedScenarioAnalysisToInformIdentificationOfClimaterelatedRisks', ynp(cl.scenario), 'Climate-related scenario analysis informs the identification of climate-related risks', 'str');
  if (ynp(cl.scenario)) T('HowAndWhenClimaterelatedScenarioAnalysisWasCarriedOutExplanatory', part(D, 'scenario_analysis'), 'How and when the scenario analysis was carried out', 'str');
  if (part(D, 'resilience')) T('AssessmentOfClimateResilienceExplanatory', part(D, 'resilience'), 'Climate resilience', 'str');
  // Risk management
  T('ProcessesAndRelatedPoliciesToIdentifyAssessPrioritiseAndMonitorRisksExplanatory', part(D, 'climate_risk_management') || part(D, 'risk_management'), 'Processes to identify, assess, prioritise and monitor climate-related risks', 'risk');
  // Metrics: GHG emissions (Champ's calculation, GHG Protocol)
  N('AbsoluteGrossScope1GHGEmissions', r(em.s1t, 1), 'Gross Scope 1 GHG emissions', { dp: 1, sect: 'met' });
  N('AbsoluteGrossLocationbasedScope2GHGEmissions', r(em.s2loc, 1), 'Gross location-based Scope 2 GHG emissions', { dp: 1, sect: 'met' });
  N('AbsoluteGrossMarketbasedScope2GHGEmissions', r(em.s2mkt, 1), 'Gross market-based Scope 2 GHG emissions', { dp: 1, sect: 'met' });
  N('AbsoluteGrossScope1And2GHGEmissions', r(em.s12, 1), 'Gross Scope 1 and 2 GHG emissions (location-based)', { dp: 1, sect: 'met' });
  if (em.s3t) { N('AbsoluteGrossScope3GHGEmissions', r(em.s3t, 1), 'Gross Scope 3 GHG emissions', { dp: 1, sect: 'met' }); N('AbsoluteGrossScope12And3GHGEmissions', r(em.total, 1), 'Gross Scope 1, 2 and 3 GHG emissions (location-based)', { dp: 1, sect: 'met' }); }
  else missing.push({ sect: 'met', label: 'Gross Scope 3 GHG emissions', why: 'no Scope 3 in the data' });
  const cats = [...new Set(Object.entries(em.s3 || {}).filter(([k, v]) => v > 0 && S3CAT[k]).map(([k]) => S3CAT[k]))].sort((a, b) => Number(a.match(/\d+/)[0]) - Number(b.match(/\d+/)[0]));
  if (cats.length) E('CategoriesIncludedWithinMeasureOfScope3GHGEmissions', cats, 'Scope 3 categories included', cats.map(S3NAME).join('; '), 'met');
  if (said((e.scope3 || {}).excluded)) T('DetailsOfInclusionWithinScope3GHGEmissionsExplanatory', 'Categories not reported, and why: ' + said(e.scope3.excluded), 'Scope 3 categories left out, and why', 'met');
  const appr = String(o.boundary || '');
  if (/control/i.test(appr)) E('MeasurementApproachUsedInCalculatingGHGEmissionsIfMeasuredInAccordanceWithGHGProtocol', 'ControlApproachMember', 'GHG Protocol consolidation approach', appr + ' (control approach)', 'met');
  else if (/equity/i.test(appr)) E('MeasurementApproachUsedInCalculatingGHGEmissionsIfMeasuredInAccordanceWithGHGProtocol', 'EquityShareApproachMember', 'GHG Protocol consolidation approach', 'Equity share', 'met');
  else missing.push({ sect: 'met', label: 'GHG Protocol consolidation approach', why: 'set the consolidation approach in the Organisation tab' });
  T('ApproachUsedToMeasureGHGEmissionsExplanatory', part(D, 'ghg_methodology') || 'Measured in accordance with the GHG Protocol Corporate Standard' + (appr ? ', ' + appr.toLowerCase() + ' approach' : '') + '. Scope 2 is reported location-based and market-based; market-based Scope 2 applies the grid factor only to electricity not covered by renewable contracts.' + (calc && calc.method ? ' Calculation: ' + calc.method + '.' : ''), 'Approach used to measure GHG emissions', 'met');
  const sites = (em.elecSites || []).filter((s) => s.mwh).map((s) => s.country + ' grid ' + s.factor + ' tCO2e/MWh');
  T('EmissionFactorsUsedInCalculatingGHGEmissionsExplanatory', 'Emission factor set: ' + (em.setLabel || cbn.fset || 'as stated in the report') + '.' + (sites.length ? ' Electricity: ' + sites.join('; ') + '.' : ''), 'Emission factors used', 'met');
  const icp = num(cl.carbonPrice);
  B('EntityAppliesCarbonPriceInDecisionmaking', icp != null && icp > 0 ? true : said(cl.carbonPrice) || icp === 0 ? false : null, 'The entity applies a carbon price in decision-making', 'met');
  if (part(D, 'carbon_pricing')) T('ExplanationOfWhetherAndHowCarbonPriceIsAppliedInDecisionmakingExplanatory', part(D, 'carbon_pricing'), 'How the carbon price is applied', 'met');
  if (icp != null && icp > 0) { if (/^[A-Z]{3}$/.test(cur)) N('PriceForEachMetricTonneOfGHGEmissionsUsedToAssessCostsOfGHGEmissions', icp, 'Carbon price per tonne of CO2e', { dp: 2, money: true, sect: 'met' }); else missing.push({ sect: 'met', label: 'Carbon price', why: 'no currency' }); }
  // Targets
  const tgt = num(cl.tgtPct), by = String((e.carbon || {}).baseYear || '').match(/\d{4}/), ty = String(cl.tgtYear || '').match(/\d{4}/);
  if (tgt != null) {
    T('DescriptionOfSpecificQuantitativeOrQualitativeTargetSetOrRequiredToMeetExplanatory', 'Reduce gross Scope 1 and 2 GHG emissions by ' + tgt + '%' + (ty ? ' by ' + ty[0] : '') + (by ? ' against a ' + by[0] + ' base year' : '') + '.' + (num(cl.tgtS3Pct) != null ? ' Scope 3: reduce by ' + num(cl.tgtS3Pct) + '%' + (String(cl.tgtS3Year || '').match(/\d{4}/) ? ' by ' + String(cl.tgtS3Year).match(/\d{4}/)[0] : '') + '.' : '') + (said(cl.netZero) ? ' Net zero: ' + said(cl.netZero) + '.' : '') + (said(cl.sbti) ? ' Science Based Targets initiative: ' + said(cl.sbti) + '.' : ''), 'Climate-related targets', 'tgt');
    N('TargetValuePercentage', tgt, 'Target value (reduction)', { dp: 1, pct: true, sect: 'tgt' });
    Y('BasePeriodFromWhichProgressForTargetIsMeasured', by && by[0], 'Base period', 'tgt');
    if (by || ty) facts2(W, 'PeriodOverWhichTargetApplies', (by ? by[0] : from.slice(0, 4)) + ' to ' + (ty ? ty[0] : ''), 'Period over which the target applies', 'tgt');
  } else missing.push({ sect: 'tgt', label: 'Climate-related targets', why: 'no target in the data' });
  if (num(cl.offsets) > 0) T('ExtentToWhichAndHowAchievingNetGreenhouseEmissionsTargetReliesOnUseOfCarbonCreditsExplanatory', num(cl.offsets).toLocaleString('en-US') + ' tCO2e of carbon credits were used in the period.', 'Reliance on carbon credits', 'tgt');
  if (!D) missing.push({ sect: 'gov', label: 'Narrative disclosures (governance, strategy, risk management)', why: 'write the ESG report first: its text fills them' });
  W.lang = D && D.lang ? D.lang : 'en';
  return W.page((o.name || 'Report') + ': climate-related disclosures, IFRS S2, ' + from + ' to ' + to, 'Climate-related disclosures under IFRS S2', { gov: 'Governance', str: 'Strategy', risk: 'Risk management', met: 'Metrics: greenhouse gas emissions and carbon pricing', tgt: 'Targets' }, 'IFRS-S2');
}
// a short text (stringItemType) fact
function facts2(W, concept, text, label, sect) { W.facts.push({ sect, label, concept, html: '<ix:nonNumeric name="ifrs-sds:' + concept + '" contextRef="c">' + x(text) + '</ix:nonNumeric>' }); }
