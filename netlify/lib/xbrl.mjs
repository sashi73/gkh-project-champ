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
  PercentageGapInPayBetweenFemaleAndMaleEmployees: 'percentItemType', PercentageOfEmployeesCoveredByCollectiveBargainingAgreements: 'percentItemType', AverageNumberOfAnnualTrainingHoursPerEmployee: 'decimalItemType',
  RateOfRecordableWorkRelatedAccidentsInTheReportingPeriod: 'decimalItemType', TotalNumberOfConvictionsForTheViolationOfAntiCorruptionAndAntiBriberyLaws: 'decimalItemType', TotalAmountOfFinesForTheViolationOfAnticorruptionAndAntibriberyLaws: 'monetaryItemType',
  OverallPercentageOfWasteDivertedToRecyclingMass: 'percentItemType', OverallPercentageOfWasteDivertedToPreparationForReuseMass: 'percentItemType',
  // the Comprehensive Module (C1 to C9)
  DescriptionOfSignificantGroupsOfProductsAndOrServicesOffered: 'textBlockItemType', DescriptionOfKeyElementsOfStrategyThatRelatesToOrAffectsSustainabilityIssues: 'textBlockItemType', DescriptionOfPracticesPoliciesAndOrFutureInitiatives: 'textBlockItemType',
  GreenhouseGasEmissionReductionTargetBaseYear: 'gYearItemType', GreenhouseGasEmissionReductionTargetYear: 'gYearItemType', DisclosureOfListOfMainActionsTheEntitySeeksInOrderToAchieveItsTargets: 'textBlockItemType',
  StatusOfImplementationOfATransitionPlanInRelationToClimateChangeMitigation: 'enumerationItemType', DescriptionOfATransitionPlanForClimateChangeMitigationIncludingAnExplanationOfHowItIsContributingToReduceGhgEmissions: 'textBlockItemType',
  DescriptionOfClimateRelatedHazardsAndClimateRelatedTransitionEvents: 'textBlockItemType', PotentialAdverseEffectsOfClimateRisksThatMayAffectItsFinancialPerformanceOrBusinessOperationsInTheShortMediumOrLongTermIndicatingWhetherItAssessesTheRisksToBeHighMediumOrLow: 'textBlockItemType',
  EmployeeTurnoverRate: 'percentItemType', FemaleToMaleRatioAtManagementLevelForTheReportingPeriod: 'decimalItemType', UndertakingHasACodeOfConductOrHumanRightsPolicyForItsOwnWorkforce: 'booleanItemType', UndertakingHasAComplaintHandlingMechanismForItsOwnWorkforce: 'booleanItemType',
  GenderDiversityRatioInGovernanceBody: 'decimalItemType', OnlyFemaleMembersInGovernanceBody: 'booleanItemType', OnlyFemaleMembersInManagement: 'booleanItemType'
};
export const MEMBERS = ['OptionBBasicModuleAndComprehensiveModuleMember', 'BaselineYearMember', 'TargetYearMember', 'ReportingScopesAxis', 'ATransitionPlanHasAlreadyBeenAdoptedMember', 'AdoptionOfATransitionPlanIsPlannedInTheFutureMember', 'ATransitionPlanIsNotInPlaceAndItIsNotPlannedToBeAdoptedMember', 'OptionABasicModuleOnlyMember', 'IndividualMember', 'ConsolidatedMember', 'HeadcountMember', 'Full-TimeEquivalentFTEMember', 'AtTheEndOfTheReportingPeriodMember', 'RenewableEnergyMember', 'NonRenewableEnergyMember', 'BreakdownOfEnergyConsumptionAxis'];
const UNIT_OF = { energyItemType: 'MWh', ghgEmissionsItemType: 'tCO2e', volumeItemType: 'm3', massItemType: 't', decimalItemType: 'pure', integerItemType: 'pure', percentItemType: 'pure' };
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
      '<div style="display:none">' + header + '</div><h1>' + x(o.name || '') + '</h1><p class="meta">' + x(sub) + ' · ' + x(from) + ' to ' + x(to) + ' · Machine-readable figures tagged with ' + x(STD.name) + ' (' + STD.version + ')</p>' + (STD.banner ? '<p style="background:#fef3c7;border:1px solid #f59e0b;border-radius:6px;padding:8px 10px;font-size:13px">' + x(STD.banner) + '</p>' : '') + body +
      '<p class="meta" style="margin-top:28px">Prepared with GKH Project Champ. Figures come from the organisation\'s data in Champ; emissions are Champ\'s calculation with the factor set named in the report.</p></body></html>';
    return { html, tagged: facts.length, facts: facts.map((f) => ({ concept: P + ':' + f.concept, label: f.label, sect: f.sect })), missing, file: String(o.name || 'report').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-') + '-' + file + '-' + to.slice(0, 4) + '.xhtml', taxonomy: { name: STD.name, version: STD.version, entry: STD.entry } };
  };
  const W0 = { o, from, to, cur, country, N, T, E, B, Y, page, missing, facts, lang: 'en' }; return W0;
}

const VS = { prefix: 'vs', name: TAXONOMY.name, version: TAXONOMY.version, entry: TAXONOMY.entry, ns: TAXONOMY.ns, concepts: CONCEPTS, dims: { ren: ['vs:BreakdownOfEnergyConsumptionAxis', 'vs:RenewableEnergyMember'], non: ['vs:BreakdownOfEnergyConsumptionAxis', 'vs:NonRenewableEnergyMember'], base: ['vs:ReportingScopesAxis', 'vs:BaselineYearMember'], tgt: ['vs:ReportingScopesAxis', 'vs:TargetYearMember'] } };
const r_ = (v, d) => (v == null ? null : Math.round(v * Math.pow(10, d)) / Math.pow(10, d));
export function build({ e, calc, countries, doc, module }) {
  const comp = module === 'comprehensive', W = writer(VS, { e, countries }), { o, from, to, cur, country, N, T, E, B, Y } = W, em = (calc && calc.em) || {}, wf = e.workforce || {}, rs = e.resources || {}, cb = e.carbon || {}, missing = W.missing, r = r_;
  if (!from || !to) return { error: 'Add the reporting period (start and end dates) in the Organisation tab first: every XBRL figure needs its period.' };
  const many = o.entities && String(o.entities).trim().split(/\n/).length > 1;
  // B1 basis for preparation
  E('BasisForPreparation', comp ? 'OptionBBasicModuleAndComprehensiveModuleMember' : 'OptionABasicModuleOnlyMember', 'Basis for preparation', comp ? 'Basic Module and Comprehensive Module' : 'Basic Module only', 'B1');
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
  if (num(rs.recyclePct) != null || num(rs.reusePct) != null) { N('OverallPercentageOfWasteDivertedToRecyclingMass', num(rs.recyclePct), 'Waste diverted to recycling (by mass)', { dp: 1, pct: true, sect: 'B7' }); N('OverallPercentageOfWasteDivertedToPreparationForReuseMass', num(rs.reusePct), 'Waste prepared for reuse (by mass)', { dp: 1, pct: true, sect: 'B7' }); }
  else if (num(rs.divertPct) != null) missing.push({ sect: 'B7', label: 'Waste diverted to recycling and to reuse', why: 'add the recycling and reuse shares in Resources (Champ holds only the combined share)' });
  // B8 workforce, B9 health and safety, B10 pay and training
  const women = num(wf.women);
  N('NumberOfFemaleEmployees', women, 'Number of female employees', { sect: 'B8' });
  if (women != null && empN != null && empN >= women) N('NumberOfMaleEmployees', empN - women, 'Number of male employees', { sect: 'B8' });
  N('NumberOfRecordableWorkRelatedAccidentsInTheReportingPeriod', num(wf.injuries), 'Recordable work-related accidents', { sect: 'B9' });
  N('SumOfFatalitiesAsAResultOfRecordableWorkRelatedAccidentsAndRecordableWorkRelatedIllHealth', num(wf.deaths), 'Fatalities', { sect: 'B9' });
  // the VS rate: recordable accidents per 200,000 hours worked (about 100 full-time workers a year)
  const inj = num(wf.injuries), hrs = num(wf.hours);
  if (inj != null && hrs) N('RateOfRecordableWorkRelatedAccidentsInTheReportingPeriod', r((inj / hrs) * 200000, 2), 'Rate of recordable work-related accidents (per 200,000 hours worked)', { dp: 2, sect: 'B9' });
  else missing.push({ sect: 'B9', label: 'Rate of recordable work-related accidents', why: 'add the hours worked in Workforce: the rate is accidents per 200,000 hours' });
  N('PercentageGapInPayBetweenFemaleAndMaleEmployees', num(wf.payGap), 'Gender pay gap', { dp: 1, pct: true, sect: 'B10' });
  N('PercentageOfEmployeesCoveredByCollectiveBargainingAgreements', num(wf.bargain), 'Covered by collective bargaining', { dp: 1, pct: true, sect: 'B10' });
  N('AverageNumberOfAnnualTrainingHoursPerEmployee', num(wf.trainHrs), 'Average annual training hours per employee', { dp: 1, sect: 'B10' });
  const eth = e.ethics || {};
  N('TotalNumberOfConvictionsForTheViolationOfAntiCorruptionAndAntiBriberyLaws', num(eth.convictions), 'Convictions for corruption or bribery', { sect: 'B11' });
  if (num(eth.corruptFines) != null) { if (/^[A-Z]{3}$/.test(cur)) N('TotalAmountOfFinesForTheViolationOfAnticorruptionAndAntibriberyLaws', num(eth.corruptFines), 'Fines for corruption or bribery', { dp: 0, money: true, sect: 'B11' }); else missing.push({ sect: 'B11', label: 'Fines for corruption or bribery', why: 'no currency' }); }
  else missing.push({ sect: 'B11', label: 'Fines for corruption or bribery', why: 'add the fines (0 if none) in Ethics' });
  if (comp) comprehensive(W, { e, em, doc });
  const mod = comp ? 'Basic and Comprehensive Modules' : 'Basic Module';
  return W.page((o.name || 'Report') + ': sustainability report, Voluntary Standard (VS) ' + mod + ', ' + from + ' to ' + to, 'Sustainability report on the Voluntary Standard (VS) for SMEs, ' + mod,
    Object.assign({ B1: 'B1 · Basis for preparation', B3: 'B3 · Energy and greenhouse gas emissions', B6: 'B6 · Water', B7: 'B7 · Resource use, circular economy and waste', B8: 'B8 · Workforce: general characteristics', B9: 'B9 · Workforce: health and safety', B10: 'B10 · Workforce: remuneration, collective bargaining and training', B11: 'B11 · Convictions and fines for corruption and bribery' },
      comp ? { C1: 'C1 · Strategy: business model and sustainability initiatives', C2: 'C2 · Practices, policies and future initiatives', C3: 'C3 · GHG reduction targets and climate transition', C4: 'C4 · Climate risks', C5: 'C5 · Additional workforce characteristics', C6: 'C6 · Human rights policies and processes', C8: 'C8 · Revenues from certain sectors', C9: 'C9 · Gender diversity in the governance body' } : {}), comp ? 'VS-Comprehensive' : 'VS-Basic');
}

// ---------- the Comprehensive Module (C1 to C9): figures from the data, the descriptions from the written report
function comprehensive(W, { e, em, doc }) {
  const { o, N, T, E, B, Y, missing } = W, cl = e.climate || {}, cb = e.carbon || {}, wf = e.workforce || {}, bd = e.board || {}, eth = e.ethics || {}, rt = e.rights || {}, D = doc && doc.sections ? doc : null, r = r_;
  // C1, C2
  T('DescriptionOfSignificantGroupsOfProductsAndOrServicesOffered', o.about, 'Significant groups of products and services', 'C1');
  T('DescriptionOfKeyElementsOfStrategyThatRelatesToOrAffectsSustainabilityIssues', part(D, 'strategy'), 'Key elements of the strategy that relate to sustainability', 'C1');
  T('DescriptionOfPracticesPoliciesAndOrFutureInitiatives', part(D, 'policies') || part(D, 'env_initiatives'), 'Practices, policies and future initiatives', 'C2');
  // C3: base year and target year, base-year and target-year emissions (Scope 1 and 2), the main actions, the transition plan
  const by = String(cb.baseYear || '').match(/\d{4}/), ty = String(cl.tgtYear || '').match(/\d{4}/), pct = num(cl.tgtPct), bl = num(cb.baseT) ?? (em.baseLoc || null), bm = num(cb.baseTMkt);
  Y('GreenhouseGasEmissionReductionTargetBaseYear', by && by[0], 'Base year', 'C3'); Y('GreenhouseGasEmissionReductionTargetYear', ty && ty[0], 'Target year', 'C3');
  if (bl != null) { N('TotalGrossLocationBasedScope1AndScope2GHGEmissions', r(bl, 1), 'Base-year Scope 1 and 2 emissions (location-based)', { dp: 1, ctxId: 'base', sect: 'C3' }); if (pct != null) N('TotalGrossLocationBasedScope1AndScope2GHGEmissions', r(bl * (1 - pct / 100), 1), 'Target-year Scope 1 and 2 emissions (location-based): ' + pct + '% below the base year', { dp: 1, ctxId: 'tgt', sect: 'C3' }); }
  else missing.push({ sect: 'C3', label: 'Base-year emissions', why: 'add the base-year emissions in Carbon' });
  if (bm != null) { N('TotalGrossMarketBasedScope1AndScope2GHGEmissions', r(bm, 1), 'Base-year Scope 1 and 2 emissions (market-based)', { dp: 1, ctxId: 'base', sect: 'C3' }); if (pct != null) N('TotalGrossMarketBasedScope1AndScope2GHGEmissions', r(bm * (1 - pct / 100), 1), 'Target-year Scope 1 and 2 emissions (market-based)', { dp: 1, ctxId: 'tgt', sect: 'C3' }); }
  if (pct == null) missing.push({ sect: 'C3', label: 'Emissions reduction target', why: 'add the target in Climate' });
  T('DisclosureOfListOfMainActionsTheEntitySeeksInOrderToAchieveItsTargets', part(D, 'transition_actions') || part(D, 'roadmap'), 'Main actions to achieve the targets', 'C3');
  const tp = String(cl.transition || '').trim();
  if (/^(yes|partly|no)$/i.test(tp)) E('StatusOfImplementationOfATransitionPlanInRelationToClimateChangeMitigation', /^yes$/i.test(tp) ? 'ATransitionPlanHasAlreadyBeenAdoptedMember' : /^partly$/i.test(tp) ? 'AdoptionOfATransitionPlanIsPlannedInTheFutureMember' : 'ATransitionPlanIsNotInPlaceAndItIsNotPlannedToBeAdoptedMember', 'Transition plan', /^yes$/i.test(tp) ? 'Adopted' : /^partly$/i.test(tp) ? 'Adoption planned' : 'Not in place and not planned', 'C3');
  if (/^(yes|partly)$/i.test(tp)) T('DescriptionOfATransitionPlanForClimateChangeMitigationIncludingAnExplanationOfHowItIsContributingToReduceGhgEmissions', part(D, 'transition_plan'), 'The transition plan and how it reduces emissions', 'C3');
  // C4
  T('DescriptionOfClimateRelatedHazardsAndClimateRelatedTransitionEvents', list(cl.risks).join('\n'), 'Climate-related hazards and transition events', 'C4');
  T('PotentialAdverseEffectsOfClimateRisksThatMayAffectItsFinancialPerformanceOrBusinessOperationsInTheShortMediumOrLongTermIndicatingWhetherItAssessesTheRisksToBeHighMediumOrLow', part(D, 'climate_risks'), 'Potential effects of climate risks (high, medium or low)', 'C4');
  // C5: turnover and the female-to-male ratio in management
  const emp = num(o.employees) ?? num(wf.fte), lv = num(wf.leavers);
  if (lv != null && emp) N('EmployeeTurnoverRate', r((lv / emp) * 100, 1), 'Employee turnover rate (leavers ÷ employees)', { dp: 1, pct: true, sect: 'C5' }); else missing.push({ sect: 'C5', label: 'Employee turnover rate', why: 'add leavers and employees' });
  const mg = num(wf.mgmt), wm = num(wf.womenMgmt);
  if (mg != null && wm != null && mg >= wm) { if (mg - wm > 0) N('FemaleToMaleRatioAtManagementLevelForTheReportingPeriod', r(wm / (mg - wm), 2), 'Female-to-male ratio in management', { dp: 2, sect: 'C5' }); else B('OnlyFemaleMembersInManagement', true, 'Management is all women', 'C5'); }
  else missing.push({ sect: 'C5', label: 'Female-to-male ratio in management', why: 'add people in management and women in management' });
  // C6
  const yn = (v) => (/^yes$/i.test(String(v || '').trim()) ? true : /^no$/i.test(String(v || '').trim()) ? false : null);
  B('UndertakingHasACodeOfConductOrHumanRightsPolicyForItsOwnWorkforce', yn(eth.code) === true || yn(rt.hrPolicy) === true ? true : yn(eth.code) === false && yn(rt.hrPolicy) === false ? false : null, 'Code of conduct or human rights policy for its own workforce', 'C6');
  B('UndertakingHasAComplaintHandlingMechanismForItsOwnWorkforce', yn(rt.sWhistle) ?? yn(eth.gWhistle), 'Complaint handling mechanism for its own workforce', 'C6');
  missing.push({ sect: 'C8', label: 'Revenues from fossil fuels, chemicals, tobacco and controversial weapons', why: 'Champ does not hold revenue by sector yet' });
  // C9: women ÷ men on the board
  const bs = num(bd.boardSize), bw = num(bd.boardWomen);
  if (bs != null && bw != null && bs >= bw) { if (bs - bw > 0) N('GenderDiversityRatioInGovernanceBody', r(bw / (bs - bw), 2), 'Gender diversity ratio on the board (women ÷ men)', { dp: 2, sect: 'C9' }); else B('OnlyFemaleMembersInGovernanceBody', true, 'The board is all women', 'C9'); }
  else missing.push({ sect: 'C9', label: 'Gender diversity ratio on the board', why: 'add board size and women on the board' });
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

// ---------- 🇪🇺 ESRS (the revised standards, Delegated Regulation (EU) 2026/1563), on EFRAG's DRAFT XBRL taxonomy (2026-08-30,
// published 18 September 2026 for consultation). Concept names can still change when EFRAG releases the final taxonomy:
// every file says so, and the version is swapped here when it does. ESRS 2 is always reported; a topical standard only when the
// person marks it material. Only figures that match a datapoint exactly are tagged; the rest are listed, never guessed.
export const ESRS_TAXONOMY = { name: 'Revised ESRS XBRL taxonomy (EFRAG draft for consultation)', version: '2026-08-30', entry: 'https://xbrl.efrag.org/taxonomy/esrs/2026-08-30/esrs.xsd', ns: 'https://xbrl.efrag.org/taxonomy/esrs/2026-08-30', draft: true };
export const ESRS_CONCEPTS = {
  // ESRS 2
  SustainabilityStatementHasBeenPreparedOnAConsolidatedOrIndividualBasis: 'enumerationItemType', SustainabilityStatementHasBeenPreparedInAccordanceWithEsrsAndVersionOfEsrsWithWhichTheSustainabilityStatementComplies: 'enumerationItemType',
  BasisForPreparationOfTheSustainabilityStatementTextBlock: 'textBlockItemType', TheRoleOfTheAdministrativeManagementAndSupervisoryBodiesInRelationToSustainabilityTextBlock: 'textBlockItemType',
  PercentageOfIndependentBoardMembers: 'percentItemType', PercentageOfMembersOfAdministrativeManagementAndSupervisoryBoardAsAverageRatioOfFemaleToMaleBoardMembers: 'percentItemType',
  StrategyBusinessModelAndValueChainTextBlock: 'textBlockItemType', InterestsAndViewsOfStakeholdersTextBlock: 'textBlockItemType', DescriptionOfTheProcessToIdentifyAndAssessMaterialImpactsRisksAndOpportunitiesAndMaterialInformationToBeReportedTextBlock: 'textBlockItemType',
  // E1 climate change
  TransitionPlanForClimateChangeMitigationTextBlock: 'textBlockItemType', TransitionPlanForClimateChangeMitigationNotInPlaceOrExpectedToBeAdopted: 'enumerationItemType', IdentificationOfClimateRelatedRisksAndScenarioAnalysisTextBlock: 'textBlockItemType',
  ResilienceInRelationToClimateChangeTextBlock: 'textBlockItemType', ActionsAndResourcesInRelationToClimateChangeMitigationAndAdaptationTextBlock: 'textBlockItemType', TargetsRelatedToClimateChangeTextBlock: 'textBlockItemType',
  EnergyConsumptionAndMixTextBlock: 'textBlockItemType', TotalEnergyConsumptionRelatedToTheUndertakingSOwnOperations: 'energyItemType',
  GrossScope1And2GhgEmissionsTextBlock: 'textBlockItemType', GrossScope3GhgEmissionsTextBlock: 'textBlockItemType', AbsoluteGrossScope1GhgEmissionsGeneratedDuringTheReportingPeriod: 'ghgEmissionsItemType',
  AbsoluteGrossLocationBasedScope2GhgEmissionsGeneratedDuringTheReportingPeriod: 'ghgEmissionsItemType', AbsoluteGrossMarketBasedScope2GhgEmissionsGeneratedDuringTheReportingPeriod: 'ghgEmissionsItemType',
  AbsoluteSignificantGrossScope3GhgEmissionsGeneratedDuringTheReportingPeriod: 'ghgEmissionsItemType', InternalCarbonPricingTextBlock: 'textBlockItemType',
  // E3 water, E5 resource use
  TotalWaterWithdrawals: 'volumeItemType', TotalWeightOfWasteGenerated: 'massItemType', ProportionOfWasteDivertedFromDisposalPercentageOfTotalWasteGenerated: 'percentItemType', ResourceOutflowsTextBlock: 'textBlockItemType',
  // S1 own workforce
  TotalNumberOfEmployeesHeadCountAtTheEndOfThePeriod: 'integerItemType', CharacteristicsOfTheUndertakingSEmployeesTextBlock: 'textBlockItemType', RateOfTurnoverOfPermanentEmployees: 'percentItemType',
  PercentageOfItsTotalEmployeesCoveredByCollectiveBargainingAgreements: 'percentItemType', DiversityMetricsTextBlock: 'textBlockItemType', AverageNumberOfTrainingHoursPerEmployee: 'decimalItemType', TrainingAndSkillsDevelopmentMetricsTextBlock: 'textBlockItemType',
  NumberOfRecordableWorkRelatedAccidentsAmongOwnWorkforce: 'integerItemType', NumberOfFatalitiesFromWorkRelatedAccidentsSubjectToLegalRestrictions: 'integerItemType', HealthAndSafetyMetricsTextBlock: 'textBlockItemType', GenderPayGap: 'percentItemType',
  // G1 business conduct
  PoliciesRelatedToBusinessConductTextBlock: 'textBlockItemType', MetricsRelatedToCorruptionOrBriberyTextBlock: 'textBlockItemType', NumberOfConvictionsAndSanctionsForViolationOfAntiCorruptionAndAntiBriberyLaws: 'integerItemType', AmountOfFinesForViolationOfAntiCorruptionAndAntiBriberyLaws: 'monetaryItemType'
};
export const ESRS_MEMBERS = ['ConsolidatedMember', 'IndividualMember', 'NotFullyCompliantToAnyAdoptedVersionOfEsrsOrVoluntaryUseOfEsrsMember', 'RevisedEsrsCommissionDelegatedRegulationEuOf3July2026AmendingDelegatedRegulationEu2023Or2772AsRegardsTheEsrsSimplificationMember', 'TransitionPlanNotInPlaceMember', 'TransitionPlanNotInPlaceButExpectedToBeAdoptedMember', 'GenderAxis', 'FemalesMember', 'MalesMember'];
export const ESRS_TOPICS = { E1: 'Climate change', E2: 'Pollution', E3: 'Water and marine resources', E4: 'Biodiversity and ecosystems', E5: 'Resource use and circular economy', S1: 'Own workforce', S2: 'Workers in the value chain', S3: 'Affected communities', S4: 'Consumers and end-users', G1: 'Business conduct' };
// Champ's topics and the ESRS topical standard each belongs to (to suggest which are material)
export const ESRS_OF_TOPIC = { ghg: 'E1', adapt: 'E1', energy: 'E1', pollution: 'E2', chemicals: 'E2', water: 'E3', biodiv: 'E4', waste: 'E5', materials: 'E5', safety: 'S1', wellbeing: 'S1', people: 'S1', labour: 'S1', dei: 'S1', rights: 'S1', supply: 'S2', community: 'S3', indigenous: 'S3', customers: 'S4', access: 'S4', cyber: 'S4', ethics: 'G1', competition: 'G1', policy: 'G1' };
const ESRS = { prefix: 'esrs', name: ESRS_TAXONOMY.name, version: ESRS_TAXONOMY.version, entry: ESRS_TAXONOMY.entry, ns: ESRS_TAXONOMY.ns, concepts: ESRS_CONCEPTS,
  dims: { fem: ['esrs:GenderAxis', 'esrs:FemalesMember'], mal: ['esrs:GenderAxis', 'esrs:MalesMember'] },
  banner: 'Tagged with EFRAG\'s DRAFT XBRL taxonomy for the revised ESRS (2026-08-30, published for consultation in September 2026). EFRAG plans to submit the final taxonomy to ESMA and the European Commission by the end of 2026, and names can still change: use this file to prepare and review, and export again on the final taxonomy before filing.' };
export function buildESRS({ e, calc, countries, doc, topics, complies }) {
  const W = writer(ESRS, { e, countries }), { o, from, to, cur, N, T, E } = W, em = (calc && calc.em) || {}, wf = e.workforce || {}, rs = e.resources || {}, cl = e.climate || {}, bd = e.board || {}, eth = e.ethics || {}, missing = W.missing, r = r_;
  if (!from || !to) return { error: 'Add the reporting period (start and end dates) in the Organisation tab first: every XBRL figure needs its period.' };
  const mat = new Set((Array.isArray(topics) ? topics : []).filter((t) => ESRS_TOPICS[t])), D = doc && doc.sections ? doc : null;
  const P = (...k) => { for (const z of k) { const t = part(D, z); if (t) return t; } return ''; };
  // ESRS 2 · general disclosures (always)
  const many = o.entities && String(o.entities).trim().split(/\n/).length > 1;
  E('SustainabilityStatementHasBeenPreparedOnAConsolidatedOrIndividualBasis', many ? 'ConsolidatedMember' : 'IndividualMember', 'Prepared on a consolidated or individual basis', many ? 'Consolidated' : 'Individual', 'G');
  E('SustainabilityStatementHasBeenPreparedInAccordanceWithEsrsAndVersionOfEsrsWithWhichTheSustainabilityStatementComplies', complies ? 'RevisedEsrsCommissionDelegatedRegulationEuOf3July2026AmendingDelegatedRegulationEu2023Or2772AsRegardsTheEsrsSimplificationMember' : 'NotFullyCompliantToAnyAdoptedVersionOfEsrsOrVoluntaryUseOfEsrsMember', 'Version of ESRS the statement complies with', complies ? 'Revised ESRS (Commission Delegated Regulation of 3 July 2026)' : 'Not fully compliant with an adopted version of ESRS / voluntary use of ESRS', 'G');
  T('BasisForPreparationOfTheSustainabilityStatementTextBlock', P('basis_of_preparation', 'about_report'), 'Basis for preparation', 'G');
  T('TheRoleOfTheAdministrativeManagementAndSupervisoryBodiesInRelationToSustainabilityTextBlock', P('governance_structure', 'board_oversight', 'sustainability_committee', 'governance'), 'Role of the board and management in sustainability', 'G');
  N('PercentageOfIndependentBoardMembers', num(bd.indepPct), 'Independent board members', { dp: 1, pct: true, sect: 'G' });
  const bs = num(bd.boardSize), bw = num(bd.boardWomen);
  if (bs != null && bw != null && bs > bw) N('PercentageOfMembersOfAdministrativeManagementAndSupervisoryBoardAsAverageRatioOfFemaleToMaleBoardMembers', r((bw / (bs - bw)) * 100, 1), 'Board gender diversity: women to men (as a percentage)', { dp: 1, pct: true, sect: 'G' });
  else missing.push({ sect: 'G', label: 'Board gender diversity', why: bs != null && bw != null && bs === bw ? 'the board is all women: a ratio of women to men cannot be expressed' : 'add board size and women on the board' });
  T('StrategyBusinessModelAndValueChainTextBlock', P('strategy', 'organisation_profile') || o.about, 'Strategy, business model and value chain', 'G');
  T('InterestsAndViewsOfStakeholdersTextBlock', P('stakeholder_engagement', 'stakeholders'), 'Interests and views of stakeholders', 'G');
  T('DescriptionOfTheProcessToIdentifyAndAssessMaterialImpactsRisksAndOpportunitiesAndMaterialInformationToBeReportedTextBlock', P('materiality', 'material_topics'), 'Process to identify and assess material impacts, risks and opportunities', 'G');
  // E1 · climate change
  if (mat.has('E1')) {
    const tp = String(cl.transition || '').trim();
    if (/^(yes|partly)$/i.test(tp)) T('TransitionPlanForClimateChangeMitigationTextBlock', P('transition_plan'), 'Transition plan for climate change mitigation', 'E1');
    else if (/^no$/i.test(tp)) E('TransitionPlanForClimateChangeMitigationNotInPlaceOrExpectedToBeAdopted', 'TransitionPlanNotInPlaceMember', 'Transition plan', 'Not in place', 'E1');
    else missing.push({ sect: 'E1', label: 'Transition plan', why: 'answer whether there is a transition plan in Climate' });
    T('IdentificationOfClimateRelatedRisksAndScenarioAnalysisTextBlock', P('scenario_analysis', 'climate_risks'), 'Climate-related risks and scenario analysis', 'E1');
    if (P('resilience')) T('ResilienceInRelationToClimateChangeTextBlock', P('resilience'), 'Resilience in relation to climate change', 'E1');
    T('ActionsAndResourcesInRelationToClimateChangeMitigationAndAdaptationTextBlock', P('transition_actions', 'roadmap'), 'Actions and resources for climate mitigation and adaptation', 'E1');
    T('TargetsRelatedToClimateChangeTextBlock', P('targets', 'metrics_targets'), 'Targets related to climate change', 'E1');
    if (P('energy')) T('EnergyConsumptionAndMixTextBlock', P('energy'), 'Energy consumption and mix', 'E1');
    N('TotalEnergyConsumptionRelatedToTheUndertakingSOwnOperations', r(num(rs.energyMWh) ?? (em.energy != null ? em.energy : null), 1), 'Total energy consumption from own operations', { dp: 1, sect: 'E1' });
    missing.push({ sect: 'E1', label: 'Energy from fossil, nuclear and renewable sources', why: 'Champ does not split grid electricity by source yet (the three must be reported together, as they add up to the total)' });
    N('AbsoluteGrossScope1GhgEmissionsGeneratedDuringTheReportingPeriod', r(em.s1t, 1), 'Gross Scope 1 GHG emissions', { dp: 1, sect: 'E1' });
    N('AbsoluteGrossLocationBasedScope2GhgEmissionsGeneratedDuringTheReportingPeriod', r(em.s2loc, 1), 'Gross location-based Scope 2 GHG emissions', { dp: 1, sect: 'E1' });
    N('AbsoluteGrossMarketBasedScope2GhgEmissionsGeneratedDuringTheReportingPeriod', r(em.s2mkt, 1), 'Gross market-based Scope 2 GHG emissions', { dp: 1, sect: 'E1' });
    if (em.s3t) N('AbsoluteSignificantGrossScope3GhgEmissionsGeneratedDuringTheReportingPeriod', r(em.s3t, 1), 'Significant gross Scope 3 GHG emissions', { dp: 1, sect: 'E1' }); else missing.push({ sect: 'E1', label: 'Significant gross Scope 3 GHG emissions', why: 'no Scope 3 in the data' });
    if (P('emissions_performance', 'ghg_methodology')) T('GrossScope1And2GhgEmissionsTextBlock', P('emissions_performance', 'ghg_methodology'), 'Gross Scope 1 and 2 GHG emissions', 'E1');
    if (P('scope3')) T('GrossScope3GhgEmissionsTextBlock', P('scope3'), 'Gross Scope 3 GHG emissions', 'E1');
    if (P('carbon_pricing')) T('InternalCarbonPricingTextBlock', P('carbon_pricing'), 'Internal carbon pricing', 'E1');
  }
  // E3 · water
  if (mat.has('E3')) N('TotalWaterWithdrawals', r(num(rs.waterWd), 1), 'Total water withdrawals', { dp: 1, sect: 'E3' });
  // E5 · resource outflows (waste)
  if (mat.has('E5')) {
    N('TotalWeightOfWasteGenerated', r(num(rs.wasteT), 2), 'Total weight of waste generated', { dp: 2, sect: 'E5' });
    N('ProportionOfWasteDivertedFromDisposalPercentageOfTotalWasteGenerated', num(rs.divertPct), 'Waste diverted from disposal (share of the total)', { dp: 1, pct: true, sect: 'E5' });
    if (P('waste')) T('ResourceOutflowsTextBlock', P('waste'), 'Resource outflows', 'E5');
  }
  // S1 · own workforce
  if (mat.has('S1')) {
    const emp = num(o.employees), women = num(wf.women);
    N('TotalNumberOfEmployeesHeadCountAtTheEndOfThePeriod', emp, 'Total number of employees (head count, end of period)', { sect: 'S1' });
    if (women != null && emp != null && emp >= women) { N('TotalNumberOfEmployeesHeadCountAtTheEndOfThePeriod', women, 'of which women', { ctxId: 'fem', sect: 'S1' }); N('TotalNumberOfEmployeesHeadCountAtTheEndOfThePeriod', emp - women, 'of which men', { ctxId: 'mal', sect: 'S1' }); }
    if (P('workforce_profile')) T('CharacteristicsOfTheUndertakingSEmployeesTextBlock', P('workforce_profile'), "Characteristics of the undertaking's employees", 'S1');
    missing.push({ sect: 'S1', label: 'Rate of turnover of permanent employees', why: 'Champ counts all leavers, not permanent employees only' });
    N('PercentageOfItsTotalEmployeesCoveredByCollectiveBargainingAgreements', num(wf.bargain), 'Employees covered by collective bargaining', { dp: 1, pct: true, sect: 'S1' });
    if (P('dei')) T('DiversityMetricsTextBlock', P('dei'), 'Diversity metrics', 'S1');
    N('AverageNumberOfTrainingHoursPerEmployee', num(wf.trainHrs), 'Average training hours per employee', { dp: 1, sect: 'S1' });
    if (P('training_development')) T('TrainingAndSkillsDevelopmentMetricsTextBlock', P('training_development'), 'Training and skills development', 'S1');
    N('NumberOfRecordableWorkRelatedAccidentsAmongOwnWorkforce', num(wf.injuries), 'Recordable work-related accidents', { sect: 'S1' });
    N('NumberOfFatalitiesFromWorkRelatedAccidentsSubjectToLegalRestrictions', num(wf.deaths), 'Fatalities from work-related accidents', { sect: 'S1' });
    missing.push({ sect: 'S1', label: 'Rate of recordable work-related accidents', why: 'the draft taxonomy gives this rate as a percentage; Champ works it out per 200,000 hours, so it stays untagged until the final taxonomy settles how it is expressed' });
    if (P('health_safety')) T('HealthAndSafetyMetricsTextBlock', P('health_safety'), 'Health and safety', 'S1');
    N('GenderPayGap', num(wf.payGap), 'Gender pay gap', { dp: 1, pct: true, sect: 'S1' });
  }
  // G1 · business conduct
  if (mat.has('G1')) {
    if (P('ethics_conduct', 'governance_code')) T('PoliciesRelatedToBusinessConductTextBlock', P('ethics_conduct', 'governance_code'), 'Policies on business conduct', 'G1');
    N('NumberOfConvictionsAndSanctionsForViolationOfAntiCorruptionAndAntiBriberyLaws', num(eth.convictions), 'Convictions and sanctions for corruption or bribery', { sect: 'G1' });
    if (num(eth.corruptFines) != null) { if (/^[A-Z]{3}$/.test(cur)) N('AmountOfFinesForViolationOfAntiCorruptionAndAntiBriberyLaws', num(eth.corruptFines), 'Fines for corruption or bribery', { dp: 0, money: true, sect: 'G1' }); else missing.push({ sect: 'G1', label: 'Fines for corruption or bribery', why: 'no currency' }); }
    else missing.push({ sect: 'G1', label: 'Fines for corruption or bribery', why: 'add the fines (0 if none) in Ethics' });
    if (P('anti_corruption')) T('MetricsRelatedToCorruptionOrBriberyTextBlock', P('anti_corruption'), 'Corruption and bribery', 'G1');
  }
  const noData = ['E2', 'E4', 'S2', 'S3', 'S4'].filter((t) => mat.has(t));
  noData.forEach((t) => missing.push({ sect: 'G', label: 'ESRS ' + t + ' ' + ESRS_TOPICS[t], why: 'marked material, but Champ does not hold its datapoints yet: report it in the sustainability statement' }));
  if (!D) missing.push({ sect: 'G', label: 'Narrative disclosures', why: 'write the ESG report first: its text fills them' });
  W.lang = D && D.lang ? D.lang : 'en';
  const sect = { G: 'ESRS 2 · General disclosures' }; ['E1', 'E3', 'E5', 'S1', 'G1'].forEach((t) => { if (mat.has(t)) sect[t] = 'ESRS ' + t + ' · ' + ESRS_TOPICS[t]; });
  const res = W.page((o.name || 'Report') + ': sustainability statement, ESRS (draft taxonomy), ' + from + ' to ' + to, 'Sustainability statement on the revised ESRS: material topics ' + ([...mat].join(', ') || 'none marked'), sect, 'ESRS-draft');
  res.draft = true; res.topics = [...mat]; return res;
}
