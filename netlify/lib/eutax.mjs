/* GKH Project Champ: the EU appendix of the ESG report.
   When the organisation operates mainly in the EU/EEA, or has entities or sites there, the report gets two appendices:
   1. EU Taxonomy disclosures: the Article 8 KPIs (share of turnover, CapEx and OpEx that is taxonomy-eligible and aligned),
      on Delegated Regulation (EU) 2026/73 (published 8 January 2026, applies from 1 January 2026; FY2025 could choose).
   2. EU legislation data points: the ESRS data points that other EU laws rely on (ESRS 2, Appendix B: SFDR, Pillar 3,
      the Benchmark Regulation and the EU Climate Law), each marked reported (with the chapter), not material or not relevant.
   Nothing here is written by the AI: figures come from the organisation's data, and a figure not entered is said to be missing. */
import { COUNTRIES, countryOf } from './countries.mjs';

// EU member states, and the EEA states that apply the Taxonomy Regulation too
export const EU_ISO = ['AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE'];
export const EEA_ISO = ['NO', 'IS', 'LI'];
const ALL = new Set([...EU_ISO, ...EEA_ISO]);
// cities people write in "entities and sites" without the country (city → ISO)
const CITIES = { paris: 'FR', lyon: 'FR', marseille: 'FR', berlin: 'DE', hamburg: 'DE', munich: 'DE', münchen: 'DE', frankfurt: 'DE', cologne: 'DE', düsseldorf: 'DE', dusseldorf: 'DE', stuttgart: 'DE',
  amsterdam: 'NL', rotterdam: 'NL', 'the hague': 'NL', eindhoven: 'NL', brussels: 'BE', antwerp: 'BE', dublin: 'IE', cork: 'IE', madrid: 'ES', barcelona: 'ES', valencia: 'ES', milan: 'IT', rome: 'IT', turin: 'IT',
  lisbon: 'PT', porto: 'PT', vienna: 'AT', warsaw: 'PL', krakow: 'PL', kraków: 'PL', wroclaw: 'PL', gdansk: 'PL', prague: 'CZ', budapest: 'HU', bucharest: 'RO', sofia: 'BG', athens: 'GR', zagreb: 'HR', ljubljana: 'SI',
  bratislava: 'SK', copenhagen: 'DK', stockholm: 'SE', gothenburg: 'SE', helsinki: 'FI', oslo: 'NO', tallinn: 'EE', riga: 'LV', vilnius: 'LT', valletta: 'MT', nicosia: 'CY', limassol: 'CY', reykjavik: 'IS' };
export const EU_CITIES = Object.keys(CITIES);
const NAME = Object.fromEntries(COUNTRIES.map((c) => [c[1], c[0]]));
const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const WORDS = [...[...ALL].map((iso) => [String(NAME[iso] || '').toLowerCase(), iso]), ['holland', 'NL'], ['czech republic', 'CZ'], ['czechia', 'CZ'], ...Object.entries(CITIES)].filter((w) => w[0]);
const RX = new RegExp('(?:^|[^\\p{L}])(' + WORDS.map((w) => esc(w[0])).sort((a, b) => b.length - a.length).join('|') + ')(?![\\p{L}])', 'giu');
const ISO_OF = Object.fromEntries(WORDS);

// does the EU appendix apply? main: the main country of operation is in the EU/EEA; entities: EU/EEA countries named in the entities and sites
export function euOf(e) {
  const o = (e && e.org) || {}, c = countryOf(o.country), main = !!(c && ALL.has(c[1])), found = new Set(main ? [c[1]] : []);
  for (const m of String(o.entities || '').matchAll(RX)) { const iso = ISO_OF[m[1].toLowerCase()]; if (iso) found.add(iso); }
  const countries = [...found].map((iso) => NAME[iso]).filter(Boolean);
  if (!main && !countries.length) return { applies: false, level: null, countries: [] };
  return { applies: true, level: main ? 'main' : 'entities', countries,
    why: main ? 'The main country of operation (' + c[0] + ') is in the ' + (EU_ISO.includes(c[1]) ? 'EU' : 'EEA') + '.' : 'The entities and sites include operations in ' + countries.join(', ') + '.' };
}

/* ---------- 1. EU Taxonomy ---------- */
export const OBJECTIVES = [['CCM', 'Climate change mitigation', /mitigat|ccm\b/i], ['CCA', 'Climate change adaptation', /adapt|cca\b/i], ['WTR', 'Sustainable use and protection of water and marine resources', /water|marine|wtr\b/i],
  ['CE', 'Transition to a circular economy', /circular|\bce\b/i], ['PPC', 'Pollution prevention and control', /pollut|ppc\b/i], ['BIO', 'Protection and restoration of biodiversity and ecosystems', /biodiv|ecosystem|bio\b/i]];
export const TAX_LAW = 'Delegated Regulation (EU) 2026/73';
const num = (x) => (x == null || x === '' || !isFinite(+x) ? null : +x);
const yes = (x) => x != null && x !== '';

export function taxonomy(e) {
  const o = (e && e.org) || {}, pc = (x) => { const n = num(x); return n == null ? null : Math.max(0, Math.min(100, n)); };
  const kpi = (label, total, el, al, note) => { el = pc(el); al = pc(al); const fix = el != null && al != null && al > el; if (fix) el = al;   // aligned is part of eligible
    return { kpi: label, total: num(total), eligible: el, aligned: al, eligibleNotAligned: el != null && al != null ? Math.round((el - al) * 10) / 10 : null, notEligible: el != null ? Math.round((100 - el) * 10) / 10 : null, note: note || (fix ? 'Eligible raised to the aligned share: aligned activities are eligible.' : '') }; };
  const opexExempt = /^Not material/.test(o.euTaxOpexMat || '');
  const kpis = [kpi('Turnover', o.revenue, o.euTaxTurnElig, o.euTaxTurnAlign), kpi('Capital expenditure (CapEx)', o.euTaxCapex, o.euTaxCapexElig, o.euTaxCapexAlign),
    opexExempt ? { kpi: 'Operating expenditure (OpEx)', total: num(o.euTaxOpex), eligible: null, aligned: null, eligibleNotAligned: null, notEligible: null, note: 'OpEx is not material to the business model: exempt from the eligibility and alignment assessment.' } : kpi('Operating expenditure (OpEx)', o.euTaxOpex, o.euTaxOpexElig, o.euTaxOpexAlign)];
  // activities: one per line "activity · objective · eligible or aligned" (a code such as 7.7 or 8.1 can lead the activity)
  const acts = String(o.euTaxActs || '').split(/\n+/).map((l) => l.split(/\s*[·|;]\s*/).map((s) => s.trim())).filter((p) => p[0]).slice(0, 40)
    .map((p) => { const ob = OBJECTIVES.find((x) => x[2].test(p[1] || '')); return { activity: p[0], objective: ob ? ob[1] : p[1] || '', code: ob ? ob[0] : '', status: /align/i.test(p[2] || '') && !/not\s+align/i.test(p[2] || '') ? 'Aligned' : /elig/i.test(p[2] || '') || p[2] ? 'Eligible, not aligned' : 'Eligible' }; });
  const objs = OBJECTIVES.filter((x) => acts.some((a) => a.code === x[0])).map((x) => x[1]);
  // minimum safeguards (Article 18): human rights, bribery and corruption, taxation and fair competition, from the organisation's own answers
  const ok = (v) => v != null && v !== '' && !/^(No|None|Not)/i.test(String(v)), r = (e && e.rights) || {}, et = (e && e.ethics) || {};
  const safeguards = [['Human rights', r.hrPolicy], ['Bribery and corruption', et.antiCorrupt], ['Taxation', et.tax], ['Fair competition', et.antiComp]].map(([area, v]) => ({ area, met: v == null || v === '' ? null : ok(v) }));
  const entered = kpis.some((k) => k.eligible != null || k.aligned != null) || acts.length > 0 || opexExempt;
  return { law: TAX_LAW, threshold: o.euTaxThreshold ? !/^Not/.test(o.euTaxThreshold) : true, opexExempt, kpis, activities: acts, safeguards, objectives: objs, noObjectives: OBJECTIVES.filter((x) => !objs.includes(x[1])).map((x) => x[1]), entered, note: o.euTaxNote || '' };
}

/* ---------- 2. EU legislation data points (ESRS 2, Appendix B) ---------- */
// flags: S SFDR · P Pillar 3 · B Benchmark Regulation · L EU Climate Law
// topic: the ESRS topic the data point belongs to (null: ESRS 2 or E1 data points that are always reported)
// ch: the report chapter where Champ reports it; has: the data that answers it; rel: false when it cannot apply to this organisation
const g = (e, s, k) => ((e && e[s]) || {})[k];
const FIN = (x) => x.group === 'Financial Services';
const HIGH = (x) => ['Extractives & Minerals', 'Materials & Chemicals', 'Energy & Utilities', 'Manufacturing & Industrials', 'Food, Beverage & Agriculture', 'Transport & Logistics', 'Infrastructure & Real Estate', 'Consumer Goods & Retail'].includes(x.group);
const IND = (rx) => (x) => rx.test(x.industry || '');
const NO_FIN = 'Applies to financial institutions and benchmark administrators', NO_HIGH = 'Applies to sectors with a high climate impact';
export const EU_DP = [
  ['ESRS 2 GOV-1', '21 (d)', 'Board\'s gender diversity', 'SB', null, 'Governance performance', (x) => yes(g(x.e, 'board', 'boardWomen'))],
  ['ESRS 2 GOV-1', '21 (e)', 'Percentage of board members who are independent', 'B', null, 'Governance performance', (x) => yes(g(x.e, 'board', 'indepPct'))],
  ['ESRS 2 GOV-4', '30', 'Statement on sustainability due diligence', 'S', null, 'Human rights and Indigenous peoples', (x) => yes(g(x.e, 'rights', 'modernSlavery')) || yes(g(x.e, 'rights', 'hrPolicy'))],
  ['ESRS 2 SBM-1', '40 (d) i', 'Involvement in activities related to fossil fuel activities', 'SPB', null, 'Our organisation', () => true, IND(/Coal|Oil & Gas|Gas Utilities|Electric Utilities|Petrochem/), 'No involvement in fossil fuel activities'],
  ['ESRS 2 SBM-1', '40 (d) ii', 'Involvement in activities related to chemical production', 'SB', null, 'Our organisation', () => true, IND(/Chemical|Petrochem|Fertilis|Plastics/), 'No involvement in chemical production'],
  ['ESRS 2 SBM-1', '40 (d) iii', 'Involvement in activities related to controversial weapons', 'SB', null, 'Our organisation', () => true, IND(/Defence/), 'No involvement in controversial weapons'],
  ['ESRS 2 SBM-1', '40 (d) iv', 'Involvement in activities related to cultivation and production of tobacco', 'B', null, 'Our organisation', () => true, IND(/Tobacco/), 'No involvement in tobacco'],
  ['ESRS E1-1', '14', 'Transition plan to reach climate neutrality by 2050', 'L', null, 'Metrics, targets and transition plan', (x) => yes(g(x.e, 'climate', 'transition'))],
  ['ESRS E1-1', '16 (g)', 'Undertakings excluded from Paris-aligned benchmarks', 'PB', null, 'Metrics, targets and transition plan', () => true, IND(/Coal|Oil & Gas|Gas Utilities|Electric Utilities/), 'Not excluded from Paris-aligned benchmarks'],
  ['ESRS E1-4', '34', 'GHG emission reduction targets', 'SPB', null, 'Metrics, targets and transition plan', (x) => yes(g(x.e, 'climate', 'tgtPct'))],
  ['ESRS E1-5', '38', 'Energy consumption from fossil sources disaggregated by sources', 'S', null, 'Energy', (x) => ['diesel', 'petrol', 'jet', 'lpg', 'gas'].some((k) => yes(g(x.e, 'carbon', k))), HIGH, NO_HIGH],
  ['ESRS E1-5', '37', 'Energy consumption and mix', 'S', null, 'Energy', (x) => yes(g(x.e, 'resources', 'energyMWh')) || x.em.energy != null],
  ['ESRS E1-5', '40-43', 'Energy intensity associated with activities in high climate impact sectors', 'S', null, 'Energy', (x) => (yes(g(x.e, 'resources', 'energyMWh')) || x.em.energy != null) && yes(g(x.e, 'org', 'revenue')), HIGH, NO_HIGH],
  ['ESRS E1-6', '44', 'Gross Scope 1, 2, 3 and total GHG emissions', 'SPB', null, 'Greenhouse gas emissions', (x) => x.em.s1t != null || x.em.s2loc != null],
  ['ESRS E1-6', '53-55', 'Gross GHG emissions intensity', 'SPB', null, 'Greenhouse gas emissions', (x) => (x.em.s1t != null || x.em.s2loc != null) && yes(g(x.e, 'org', 'revenue'))],
  ['ESRS E1-7', '56', 'GHG removals and carbon credits', 'L', null, 'Avoided emissions and carbon credits', (x) => yes(g(x.e, 'climate', 'offsets')) || (x.e.credits || []).length > 0],
  ['ESRS E1-9', '66', 'Exposure of the benchmark portfolio to climate-related physical risks', 'B', null, 'Risks and opportunities', () => false, FIN, NO_FIN],
  ['ESRS E1-9', '66 (a)', 'Disaggregation of monetary amounts by acute and chronic physical risk', 'P', null, 'Risks and opportunities', () => false, FIN, NO_FIN],
  ['ESRS E1-9', '66 (c)', 'Location of significant assets at material physical risk', 'P', null, 'Risks and opportunities', () => false, FIN, NO_FIN],
  ['ESRS E1-9', '67 (c)', 'Breakdown of the carrying value of its real estate assets by energy-efficiency classes', 'P', null, 'Risks and opportunities', () => false, FIN, NO_FIN],
  ['ESRS E1-9', '69', 'Degree of exposure of the portfolio to climate-related opportunities', 'B', null, 'Risks and opportunities', () => false, FIN, NO_FIN],
  ['ESRS E2-4', '28', 'Amount of each pollutant listed in Annex II of the E-PRTR Regulation emitted to air, water and soil', 'S', 'E2', 'Biodiversity and compliance', () => false],
  ['ESRS E3-1', '9', 'Water and marine resources', 'S', 'E3', 'Water and waste', (x) => yes(g(x.e, 'resources', 'waterWd'))],
  ['ESRS E3-1', '13', 'Dedicated policy', 'S', 'E3', 'Water and waste', (x) => yes(g(x.e, 'resources', 'iso14001'))],
  ['ESRS E3-1', '14', 'Sustainable oceans and seas', 'S', 'E3', 'Water and waste', () => false],
  ['ESRS E3-4', '28 (c)', 'Total water recycled and reused', 'S', 'E3', 'Water and waste', () => false],
  ['ESRS E3-4', '29', 'Total water consumption in m3 per net revenue on own operations', 'S', 'E3', 'Water and waste', (x) => yes(g(x.e, 'resources', 'waterWd')) && yes(g(x.e, 'org', 'revenue'))],
  ['ESRS 2 IRO-1 - E4', '16 (a) i', 'Sites in or near biodiversity-sensitive areas', 'S', 'E4', 'Biodiversity and compliance', (x) => yes(g(x.e, 'resources', 'biodiv'))],
  ['ESRS 2 IRO-1 - E4', '16 (b)', 'Material negative impacts on land degradation, desertification or soil sealing', 'S', 'E4', 'Biodiversity and compliance', () => false],
  ['ESRS 2 IRO-1 - E4', '16 (c)', 'Operations affecting threatened species', 'S', 'E4', 'Biodiversity and compliance', () => false],
  ['ESRS E4-2', '24 (b)', 'Sustainable land or agriculture practices or policies', 'S', 'E4', 'Biodiversity and compliance', () => false],
  ['ESRS E4-2', '24 (c)', 'Sustainable oceans or seas practices or policies', 'S', 'E4', 'Biodiversity and compliance', () => false],
  ['ESRS E4-2', '24 (d)', 'Policies to address deforestation', 'S', 'E4', 'Biodiversity and compliance', () => false],
  ['ESRS E5-5', '37 (d)', 'Non-recycled waste', 'S', 'E5', 'Water and waste', (x) => yes(g(x.e, 'resources', 'wasteT')) && (yes(g(x.e, 'resources', 'recyclePct')) || yes(g(x.e, 'resources', 'divertPct')))],
  ['ESRS E5-5', '39', 'Hazardous waste and radioactive waste', 'S', 'E5', 'Water and waste', (x) => yes(g(x.e, 'resources', 'hazT'))],
  ['ESRS 2 SBM-3 - S1', '14 (f)', 'Risk of incidents of forced labour', 'S', 'S1', 'Human rights and Indigenous peoples', (x) => yes(g(x.e, 'rights', 'modernSlavery'))],
  ['ESRS 2 SBM-3 - S1', '14 (g)', 'Risk of incidents of child labour', 'S', 'S1', 'Human rights and Indigenous peoples', (x) => yes(g(x.e, 'rights', 'childLabour'))],
  ['ESRS S1-1', '20', 'Human rights policy commitments', 'S', 'S1', 'Human rights and Indigenous peoples', (x) => yes(g(x.e, 'rights', 'hrPolicy'))],
  ['ESRS S1-1', '21', 'Due diligence policies on issues addressed by the ILO fundamental conventions 1 to 8', 'B', 'S1', 'Human rights and Indigenous peoples', (x) => yes(g(x.e, 'rights', 'hrPolicy'))],
  ['ESRS S1-1', '22', 'Processes and measures for preventing trafficking in human beings', 'S', 'S1', 'Human rights and Indigenous peoples', (x) => yes(g(x.e, 'rights', 'modernSlavery'))],
  ['ESRS S1-1', '23', 'Workplace accident prevention policy or management system', 'S', 'S1', 'Health and safety', (x) => yes(g(x.e, 'certs', 'iso45001')) || yes(g(x.e, 'workforce', 'safetyTrain'))],
  ['ESRS S1-3', '32 (c)', 'Grievance or complaints handling mechanisms', 'S', 'S1', 'Our people', (x) => yes(g(x.e, 'rights', 'sWhistle')) || yes(g(x.e, 'community', 'grievance'))],
  ['ESRS S1-14', '88 (b) and (c)', 'Number of fatalities and number and rate of work-related accidents', 'SB', 'S1', 'Health and safety', (x) => yes(g(x.e, 'workforce', 'injuries')) || yes(g(x.e, 'workforce', 'deaths'))],
  ['ESRS S1-14', '88 (e)', 'Number of days lost to injuries, accidents, fatalities or illness', 'S', 'S1', 'Health and safety', () => false],
  ['ESRS S1-16', '97 (a)', 'Unadjusted gender pay gap', 'SB', 'S1', 'Diversity, equity and inclusion', (x) => yes(g(x.e, 'workforce', 'payGap'))],
  ['ESRS S1-16', '97 (b)', 'Excessive CEO pay ratio', 'S', 'S1', 'Cyber, privacy, tax and remuneration', () => false],
  ['ESRS S1-17', '103 (a)', 'Incidents of discrimination', 'S', 'S1', 'Diversity, equity and inclusion', () => false],
  ['ESRS S1-17', '104 (a)', 'Non-respect of the UNGPs on Business and Human Rights and the OECD Guidelines', 'SB', 'S1', 'Human rights and Indigenous peoples', () => false],
  ['ESRS 2 SBM-3 - S2', '11 (b)', 'Significant risk of child labour or forced labour in the value chain', 'S', 'S2', 'Communities, suppliers and customers', (x) => yes(g(x.e, 'community', 'supAudit'))],
  ['ESRS S2-1', '17', 'Human rights policy commitments', 'S', 'S2', 'Communities, suppliers and customers', (x) => yes(g(x.e, 'community', 'supCode'))],
  ['ESRS S2-1', '18', 'Policies related to value chain workers', 'S', 'S2', 'Communities, suppliers and customers', (x) => yes(g(x.e, 'community', 'supCode')) || yes(g(x.e, 'community', 'susProc'))],
  ['ESRS S2-1', '19', 'Non-respect of the UNGPs and the OECD Guidelines', 'SB', 'S2', 'Communities, suppliers and customers', () => false],
  ['ESRS S2-1', '19', 'Due diligence policies on issues addressed by the ILO fundamental conventions 1 to 8', 'B', 'S2', 'Communities, suppliers and customers', (x) => yes(g(x.e, 'community', 'supCode'))],
  ['ESRS S2-4', '36', 'Human rights issues and incidents connected to its upstream and downstream value chain', 'S', 'S2', 'Communities, suppliers and customers', () => false],
  ['ESRS S3-1', '16', 'Human rights policy commitments', 'S', 'S3', 'Communities, suppliers and customers', (x) => yes(g(x.e, 'rights', 'hrPolicy'))],
  ['ESRS S3-1', '17', 'Non-respect of the UNGPs, the ILO principles and the OECD Guidelines', 'SB', 'S3', 'Communities, suppliers and customers', () => false],
  ['ESRS S3-4', '36', 'Human rights issues and incidents', 'S', 'S3', 'Communities, suppliers and customers', () => false],
  ['ESRS S4-1', '16', 'Policies related to consumers and end-users', 'S', 'S4', 'Communities, suppliers and customers', (x) => yes(g(x.e, 'ethics', 'privacy'))],
  ['ESRS S4-1', '17', 'Non-respect of the UNGPs and the OECD Guidelines', 'SB', 'S4', 'Communities, suppliers and customers', () => false],
  ['ESRS S4-4', '35', 'Human rights issues and incidents', 'S', 'S4', 'Communities, suppliers and customers', () => false],
  ['ESRS G1-1', '10 (b)', 'United Nations Convention against Corruption', 'S', 'G1', 'Ethics and integrity', (x) => yes(g(x.e, 'ethics', 'antiCorrupt'))],
  ['ESRS G1-1', '10 (d)', 'Protection of whistle-blowers', 'S', 'G1', 'Ethics and integrity', (x) => yes(g(x.e, 'ethics', 'gWhistle')) || yes(g(x.e, 'rights', 'sWhistle'))],
  ['ESRS G1-4', '24 (a)', 'Fines for violation of anti-corruption and anti-bribery laws', 'SB', 'G1', 'Ethics and integrity', (x) => yes(g(x.e, 'ethics', 'corruptFines')) || yes(g(x.e, 'ethics', 'convictions'))],
  ['ESRS G1-4', '24 (b)', 'Standards of anti-corruption and anti-bribery', 'S', 'G1', 'Ethics and integrity', (x) => yes(g(x.e, 'ethics', 'antiCorrupt'))]
];
// the materiality topics (Champ's topic ids) behind each ESRS topical standard
export const TOPIC_ESRS = { ghg: 'E1', adapt: 'E1', energy: 'E1', pollution: 'E2', chemicals: 'E2', water: 'E3', biodiv: 'E4', waste: 'E5', materials: 'E5', safety: 'S1', wellbeing: 'S1', people: 'S1', labour: 'S1', dei: 'S1', rights: 'S1', supply: 'S2', community: 'S3', indigenous: 'S3', customers: 'S4', access: 'S4', cyber: 'S4', ethics: 'G1', competition: 'G1', policy: 'G1' };
export function materialEsrs(e) {
  const mat = (e && e.mat) || {}, rated = Object.values(mat).some((v) => v && (v.imp || v.fin)), on = new Set();
  Object.keys(mat).forEach((k) => { const v = mat[k] || {}; if (TOPIC_ESRS[k] && ((v.imp || 0) >= 3 || (v.fin || 0) >= 3)) on.add(TOPIC_ESRS[k]); });
  return { rated, on };
}
// group: the industry group of the organisation (from INDUSTRY_GROUPS)
export function legislation(e, em, group) {
  const x = { e: e || {}, em: em || {}, group: group || '', industry: ((e && e.org) || {}).industry || '' }, M = materialEsrs(e);
  return EU_DP.map(([dr, para, label, f, topic, ch, has, rel, relWhy]) => {
    const applies = rel ? rel(x) : true, got = applies && has(x), notMat = topic && M.rated && !M.on.has(topic);
    const status = !applies ? 'Not relevant' : got ? 'Reported' : notMat ? 'Not material' : 'Not yet reported';
    return { dr, para, label, sfdr: f.includes('S'), pillar3: f.includes('P'), benchmark: f.includes('B'), climateLaw: f.includes('L'), status, ch: got ? ch : null, why: !applies ? relWhy || '' : '' };
  });
}

export function forReport(e, em, group) {
  const eu = euOf(e); if (!eu.applies) return eu;
  const leg = legislation(e, em, group);
  return { ...eu, taxonomy: taxonomy(e), legislation: leg, counts: leg.reduce((a, r) => { a[r.status] = (a[r.status] || 0) + 1; return a; }, {}) };
}
