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

export function build({ e, calc, countries, at }) {
  const o = e.org || {}, em = (calc && calc.em) || {}, wf = e.workforce || {}, rs = e.resources || {}, cb = e.carbon || {};
  const facts = [], missing = [], hidden = [];
  const from = iso(o.from), to = iso(o.to);
  if (!from || !to) return { error: 'Add the reporting period (start and end dates) in the Organisation tab first: every XBRL figure needs its period.' };
  const cur = String(o.currency || '').toUpperCase().slice(0, 3), country = (countries || []).find((c) => String(c[0]).toLowerCase() === String(o.country || '').toLowerCase());
  const scheme = o.reg ? 'https://gkhconsultancy.com/xbrl/registration/' + encodeURIComponent((country && country[1]) || 'XX') : 'https://gkhconsultancy.com/xbrl/name', ident = String(o.reg || o.name || 'entity').replace(/\s+/g, ' ').trim().slice(0, 120);
  const ctx = { c: '' }, ctxDims = { ren: ['vs:BreakdownOfEnergyConsumptionAxis', 'vs:RenewableEnergyMember'], non: ['vs:BreakdownOfEnergyConsumptionAxis', 'vs:NonRenewableEnergyMember'] }, usedCtx = new Set(['c']), usedUnits = new Set();
  const N = (concept, value, label, { dp = 0, ctxId = 'c', pct = false, money = false, sect } = {}) => {
    if (value == null || !isFinite(value)) { missing.push({ sect, label, why: 'no figure in the data' }); return; }
    const type = CONCEPTS[concept]; if (!type) throw new Error('Unknown concept ' + concept);
    const unit = money ? 'cur' : UNIT_OF[type]; usedUnits.add(unit); usedCtx.add(ctxId);
    // percentages are shown as 12.5 (%) and stored as 0.125; money in millions is shown as 1.2 (million) and stored in full
    const scale = pct ? -2 : money ? 6 : 0, shown = show(value, dp), decimals = dp - scale;
    facts.push({ sect, label, html: '<ix:nonFraction name="vs:' + concept + '" contextRef="' + ctxId + '" unitRef="u_' + unit + '" decimals="' + decimals + '" scale="' + scale + '" format="ixt:num-dot-decimal"' + (shown.sign ? ' sign="-"' : '') + '>' + shown.text + '</ix:nonFraction>', after: pct ? '%' : money ? ' million ' + cur : unit === 'pure' ? '' : ' ' + (unit === 'm3' ? 'm³' : unit), concept });
  };
  const T = (concept, text, label, sect) => { if (!String(text || '').trim()) { missing.push({ sect, label, why: 'no text in the data' }); return; } facts.push({ sect, label, block: true, html: '<ix:nonNumeric name="vs:' + concept + '" contextRef="c" escape="true"><p>' + x(text).replace(/\n+/g, '</p><p>') + '</p></ix:nonNumeric>', concept }); };
  const E = (concept, member, label, shownText, ns) => { hidden.push('<ix:nonNumeric name="vs:' + concept + '" contextRef="c">' + x((ns || TAXONOMY.ns) + '#' + member) + '</ix:nonNumeric>'); facts.push({ sect: 'B1', label, html: x(shownText) + ' <small class="tag" title="Tagged as vs:' + concept + '">tagged</small>', concept }); };
  const r = (v, d) => (v == null ? null : Math.round(v * Math.pow(10, d)) / Math.pow(10, d));

  // B1 basis for preparation
  E('BasisForPreparation', 'OptionABasicModuleOnlyMember', 'Basis for preparation', 'Basic Module only');
  E('BasisForReporting', (o.entities && String(o.entities).trim().split(/\n/).length > 1) ? 'ConsolidatedMember' : 'IndividualMember', 'Basis for reporting', (o.entities && String(o.entities).trim().split(/\n/).length > 1) ? 'Consolidated' : 'Individual');
  if (country) E('CountryOfPrimaryOperationsAndLocationOfSignificantAssets', country[1], 'Country of primary operations', country[0], TAXONOMY.country); else missing.push({ sect: 'B1', label: 'Country of primary operations', why: 'country not recognised' });
  const empN = num(o.employees), fte = num(wf.fte);
  if (empN != null || fte != null) { N('NumberOfEmployees', empN != null ? empN : fte, 'Number of employees', { dp: empN != null ? 0 : 1, sect: 'B1' }); E('TypeOfNumberOfEmployees', empN != null ? 'HeadcountMember' : 'Full-TimeEquivalentFTEMember', 'Type of number of employees', empN != null ? 'Headcount' : 'Full-time equivalent (FTE)'); E('EmployeeCountingMethodology', 'AtTheEndOfTheReportingPeriodMember', 'Employee counting methodology', 'At the end of the reporting period'); }
  else missing.push({ sect: 'B1', label: 'Number of employees', why: 'no figure in the data' });
  if (/^[A-Z]{3}$/.test(cur)) N('Turnover', num(o.revenue), 'Turnover', { dp: num(o.revenue) != null && num(o.revenue) < 10 ? 2 : 1, money: true, sect: 'B1' }); else missing.push({ sect: 'B1', label: 'Turnover', why: 'no currency' });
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
  // B11: VS asks for convictions and fines; Champ holds confirmed incidents, which are not the same
  missing.push({ sect: 'B11', label: 'Convictions and fines for corruption and bribery', why: 'Champ records confirmed incidents, not convictions and fines: add them to tag B11' });

  // ---------- the page
  const unitXml = { cur: '<xbrli:unit id="u_cur"><xbrli:measure>iso4217:' + x(cur) + '</xbrli:measure></xbrli:unit>' };
  Object.keys(UTR).forEach((u) => { unitXml[u] = '<xbrli:unit id="u_' + u + '"><xbrli:measure>' + UTR[u] + '</xbrli:measure></xbrli:unit>'; });
  const context = (id, dim) => '<xbrli:context id="' + id + '"><xbrli:entity><xbrli:identifier scheme="' + x(scheme) + '">' + x(ident) + '</xbrli:identifier></xbrli:entity><xbrli:period><xbrli:startDate>' + from + '</xbrli:startDate><xbrli:endDate>' + to + '</xbrli:endDate></xbrli:period>' + (dim ? '<xbrli:scenario><xbrldi:explicitMember dimension="' + dim[0] + '">' + dim[1] + '</xbrldi:explicitMember></xbrli:scenario>' : '') + '</xbrli:context>';
  const header = '<ix:header><ix:hidden>' + hidden.join('') + '</ix:hidden><ix:references><link:schemaRef xlink:type="simple" xlink:href="' + TAXONOMY.entry + '"/></ix:references><ix:resources>' +
    [...usedCtx].map((id) => context(id, id === 'c' ? null : ctxDims[id])).join('') + [...usedUnits].map((u) => unitXml[u]).join('') + '</ix:resources></ix:header>';
  const SECT = { B1: 'B1 · Basis for preparation', B3: 'B3 · Energy and greenhouse gas emissions', B6: 'B6 · Water', B7: 'B7 · Resource use, circular economy and waste', B8: 'B8 · Workforce: general characteristics', B9: 'B9 · Workforce: health and safety', B10: 'B10 · Workforce: remuneration, collective bargaining and training', B11: 'B11 · Convictions and fines for corruption and bribery' };
  const body = Object.keys(SECT).map((k) => { const F = facts.filter((f) => f.sect === k), M = missing.filter((m) => m.sect === k); if (!F.length && !M.length) return '';
    return '<div class="sec"><h2>' + x(SECT[k]) + '</h2>' + (F.filter((f) => !f.block).length ? '<table><tbody>' + F.filter((f) => !f.block).map((f) => '<tr><th>' + x(f.label) + '</th><td>' + f.html + x(f.after || '') + '</td></tr>').join('') + '</tbody></table>' : '') +
      F.filter((f) => f.block).map((f) => '<h3>' + x(f.label) + '</h3><div class="tb">' + f.html + '</div>').join('') +
      (M.length ? '<ul class="miss">' + M.map((m) => '<li>' + x(m.label) + ': not tagged (' + x(m.why) + ')</li>').join('') + '</ul>' : '') + '</div>'; }).join('');
  const title = (o.name || 'Report') + ': sustainability report, Voluntary Standard (VS) Basic Module, ' + from + ' to ' + to;
  const html = '<?xml version="1.0" encoding="UTF-8"?>\n<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="en" xmlns:ix="http://www.xbrl.org/2013/inlineXBRL" xmlns:ixt="http://www.xbrl.org/inlineXBRL/transformation/2020-02-12" xmlns:xbrli="http://www.xbrl.org/2003/instance" xmlns:xbrldi="http://xbrl.org/2006/xbrldi" xmlns:link="http://www.xbrl.org/2003/linkbase" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:iso4217="http://www.xbrl.org/2003/iso4217" xmlns:utr="http://www.xbrl.org/2009/utr" xmlns:vs="' + TAXONOMY.ns + '">' +
    '<head><meta http-equiv="Content-Type" content="text/html; charset=UTF-8"/><title>' + x(title) + '</title><style type="text/css">body{font-family:Arial,Helvetica,sans-serif;color:#1e293b;max-width:860px;margin:24px auto;padding:0 18px;line-height:1.5}h1{font-size:22px;margin:0 0 4px}h2{font-size:16px;border-bottom:2px solid #0b2a5b;padding-bottom:4px;margin-top:26px}h3{font-size:14px;margin:12px 0 4px}table{border-collapse:collapse;width:100%}th,td{text-align:left;padding:6px 8px;border-bottom:1px solid #e5e7eb;font-size:14px;vertical-align:top}th{width:55%;font-weight:600}.miss{color:#64748b;font-size:12.5px}.tag{font-size:10px;color:#64748b;border:1px solid #cbd5e1;border-radius:4px;padding:0 4px}.meta{color:#475569;font-size:13px}.tb p{margin:0 0 6px}</style></head><body>' +
    '<div style="display:none">' + header + '</div><h1>' + x(o.name || '') + '</h1><p class="meta">Sustainability report on the Voluntary Standard (VS) for SMEs, Basic Module · ' + x(from) + ' to ' + x(to) + ' · Machine-readable figures tagged with ' + x(TAXONOMY.name) + ' (' + TAXONOMY.version + ')</p>' + body +
    '<p class="meta" style="margin-top:28px">Prepared with GKH Project Champ' + (at ? ' on ' + x(String(at).slice(0, 10)) : '') + '. Figures come from the organisation\'s data in Champ; emissions are Champ\'s calculation with the factor set named in the report.</p></body></html>';
  return { html, tagged: facts.length + 0, facts: facts.map((f) => ({ concept: 'vs:' + f.concept, label: f.label, sect: f.sect })), missing, file: String(o.name || 'report').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-') + '-VS-Basic-' + to.slice(0, 4) + '.xhtml', taxonomy: TAXONOMY };
}
