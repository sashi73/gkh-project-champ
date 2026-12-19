// GKH Project Champ: 🇦🇺 two finished Australian examples for demonstrations (fictional companies; every figure made up but internally consistent)
//   au1  Kestrel Bay Foods Limited: ASX-listed food manufacturer, Group 1, NGER reporter, FY2026 (its first mandatory AASB S2 year), with a voluntary FY2025 report for the year-on-year story
//   au3  Ironbark Digital Pty Ltd: a large proprietary IT services company, Group 3 from FY2028, relying on the s296B statement of no material climate risks
const KB = 'Kestrel Bay Foods Limited', IB = 'Ironbark Digital Pty Ltd';
const NOMAT = 'Yes: no material climate-related financial risks or opportunities (s296B)';
// ⚡ electricity by site: each state and country at its own grid factor (Champ looks it up from the place); Rwanda has no published factor in the library, so it carries its own
const ELEC26 = 'Victoria (Shepparton and Gippsland plants) · 38,000 · 14,500\nQueensland (Toowoomba plant) · 14,000 · 0\nSouth Australia (Murray Bridge plant) · 9,000 · 0\nHobart, Tasmania (dairy plant) · 9,800 · 0\nKuala Lumpur, Malaysia · 2,400 · 0\nHanoi, Vietnam · 7,600 · 0\nDusseldorf, Germany · 900 · 900\nKigali, Rwanda · 350 · 0 · 0.40';
const ELEC25 = 'Victoria (Shepparton and Gippsland plants) · 39,200 · 7,200\nQueensland (Toowoomba plant) · 14,300 · 0\nSouth Australia (Murray Bridge plant) · 9,400 · 0\nHobart, Tasmania (dairy plant) · 10,100 · 0\nKuala Lumpur, Malaysia · 2,300 · 0\nHanoi, Vietnam · 7,100 · 0\nDusseldorf, Germany · 850 · 0\nKigali, Rwanda · 330 · 0 · 0.40';

const kbOrg = (year, from, to, revenue, employees) => ({ name: KB, industry: 'Food Processing & Manufacturing', country: 'Australia', year, from, to, currency: 'AUD', revenue, employees, listing: 'ASX', boundary: 'Operational control',
  entities: 'Kestrel Bay Foods Limited, head office in Sydney, NSW, with manufacturing plants in New South Wales, Victoria, Queensland and South Australia, and a dairy plant in Hobart, Tasmania\nKestrel Bay Foods Malaysia Sdn Bhd: Asia regional office and ready-meal kitchen, Kuala Lumpur, Malaysia\nKestrel Bay Foods Vietnam Co., Ltd: bakery plant serving Southeast Asia, Hanoi, Vietnam\nKestrel Bay Foods Europe GmbH: sales and distribution for Europe, Dusseldorf, Germany\nKestrel Bay Sourcing Rwanda Ltd: coffee and tea sourcing and quality office, Kigali, Rwanda',
  auEntity: 'Public company (listed or a disclosing entity)', auNger: 'NGER reporter, at or above the publication threshold (50 kt CO2-e of Scope 1 and 2)', auGroup: 'Auto (from the data)',
  contact: 'Sustainability team', contactRole: 'Head of Sustainability', contactEmail: 'sustainability@kestrelbayfoods.example', website: 'kestrelbayfoods.example', address: 'Sydney, New South Wales',
  tagline: 'Good food, grown and made in Australia', about: 'An ASX-listed maker of dairy, bakery and ready-meal products, headquartered in Sydney, sold through Australian supermarkets, food service and export markets in Asia and Europe, with plants in Australia, Malaysia and Vietnam and sourcing from more than 1,400 Australian farms and coffee and tea growers in Rwanda.' });

export function kestrel2025() {
  return { org: { ...kbOrg('FY2025', '2024-07-01', '2025-06-30', 1395, 2790), auAssets: 1880, auGroup: 'Not in scope (reporting voluntarily)', assurance: 'None yet', assureStatus: 'Not started' },
    carbon: { fset: 'NGA_AU', fElec: 0.66, diesel: 2560000, petrol: 195000, lpg: 430000, gas: 1210000, refrig: 2100, refGwp: 2088, elec: 117600, green: 7200, baseYear: 'FY2023', baseT: 160500, baseBasis: 'Location-based', elecOther: ELEC25 },
    scope3: { purch: 790000, freight: 151000000, landfill: 8100, recycled: 19800, air: 4500000, car: 2300000, hotel: 4100, commute: 21400000, capex: 58000, cat3: 'Estimate it', water: 3280000 },
    resources: { renewPct: 7, waterWd: 3280000, waterStress: 'Yes', wasteT: 27900, hazT: 150, divertPct: 71, recyclePct: 60, reusePct: 3, iso14001: 'Certified', envFines: 0, biodiv: 'Yes' },
    climate: { tgtPct: 46, tgtYear: '2030', netZero: '2045', sbti: 'Committed', scenario: 'Partly', finEffects: 'No', transition: 'Partly', carbonPrice: 60, boardClimate: 'Yes', climatePay: 'No', offsets: 0,
      risks: 'Drought and heat reducing milk and wheat supply · physical · high\nCarbon and gas prices raising plant energy costs · transition · high', opps: 'Heat pumps replacing gas boilers\nLower-emission products for supermarket Scope 3 targets' },
    workforce: { fte: 2790, under18: 0, a18: 1400, a41: 990, a55: 400, women: 1080, mgmt: 302, womenMgmt: 104, hires: 560, leavers: 470, injuries: 36, deaths: 0, ltifr: 3.9, hours: 5480000, hsPolicy: 'Yes', safetyTrain: 97, trainHrs: 19, payGap: 12.6, bargain: 67 },
    rights: { hrPolicy: 'Yes', antiDisc: 'Yes', sWhistle: 'Yes', psycho: 'Partly', childLabour: 'Yes', modernSlavery: 'Yes', livingWage: 'Yes', indigPolicy: 'Yes', indigPct: 2.1 },
    community: { dei: 'Yes', parental: 'Yes', wellbeing: 'Yes', invest: 1600000, volHrs: 5400, supCode: 'Yes', susProc: 'Yes', supAudit: 48, localPct: 80, divHires: 61, grievance: 'Formal and published', privacyComplaints: 1 },
    board: { boardSize: 9, boardWomen: 3, indepPct: 78, chairSep: 'Yes', susCommittee: 'Yes', indepSus: 'Yes', boardTrain: 'Yes', execEsg: 'No' },
    ethics: { code: 'Yes', gWhistle: 'Yes', antiCorrupt: 'Yes', antiComp: 'Yes', corruptCases: 0, convictions: 0, corruptFines: 0, abcTrain: 91, erm: 'Integrated', audit: 'Yes', cyber: 'Yes', privacy: 'Formal', breaches: 0, tax: 'Yes', political: 'Yes', stakeGriev: 'Yes' },
    certs: { iso45001: 'Yes', iso27001: 'Yes', iso9001: 'Yes', grc: 'Deployed', susReport: 'Yes', ethicsAuditPct: 55, iso14064: 'Working towards it', foodSafety: 'Certified', palm: 'Certified', forest: 'Certified', ecovadis: 'Bronze', ungc: 'Yes', cdp: 'C', esgPlatform: 'Manual', ehsSystem: 'Deployed', erpEsg: 'No' },
    std: ['GRI', 'GHGP', 'NGER', 'TCFD', 'AU_MSA', 'SDG'] };
}

export function kestrel2026() {
  const p = { org: { ...kbOrg('FY2026', '2025-07-01', '2026-06-30', 1480, 2850), auAssets: 1950, assurance: 'Limited assurance', assureStatus: 'Under way', assurer: 'The external auditor (limited assurance under ASSA 5000)',
      auDirectors: 'Helen Marsh, Chair\nDaniel Okafor, Managing Director and CEO\nPriya Raman, Chair of the Audit and Risk Committee\nGeoff Lindqvist, Chair of the Sustainability Committee',
      auDeclResolution: 'resolution of the board of 20 August 2026', auDeclDate: '2026-08-20', auDeclStatus: 'Signed by the directors' },
    carbon: { fset: 'NGA_AU', fElec: 0.64, diesel: 2450000, petrol: 180000, lpg: 410000, gas: 1150000, refrig: 1850, refGwp: 2088, elec: 116000, green: 15400, baseYear: 'FY2023', baseT: 160500, baseBasis: 'Location-based', elecOther: ELEC26 },   // the main factor is New South Wales (head office and NSW plants); every other state and country on its own line
    scope3: { purch: 820000, freight: 145000000, landfill: 6800, recycled: 21500, air: 4200000, car: 2100000, hotel: 3800, commute: 21000000, capex: 64000, cat3: 'Estimate it', water: 3100000,
      excluded: 'Categories 11 and 12 (use and end of life of sold products) were screened: cooking at home and packaging end of life are estimated from FY2027.' },
    resources: { renewPct: 15, waterWd: 3100000, waterStress: 'Yes', wasteT: 28300, hazT: 140, divertPct: 76, recyclePct: 64, reusePct: 4, iso14001: 'Certified', envFines: 0, biodiv: 'Yes' },
    climate: { tgtPct: 46, tgtYear: '2030', tgtS3Pct: 90, tgtS3Year: '2050', netZero: '2050', sbti: 'Validated',   // Scope 3: the SBTi Corporate Net-Zero Standard's long-term cut of at least 90% by 2050 (the near-term 28% by 2030 is in the actions)
      scenario: 'Yes',
      scenLowName: 'NGFS Net Zero 2050', scenLow: 1.5, scenHighName: 'NGFS Current Policies', scenHigh: 3.0,
      finEffects: 'Partly', transition: 'Yes', carbonPrice: 75, boardClimate: 'Yes', climatePay: 'Yes', offsets: 0,
      risks: 'Drought and heat reducing milk and wheat supply from contracted farms · physical · high\nGas and carbon prices raising boiler and plant energy costs · transition · high\nFlooding of the Queensland plant and distribution routes · physical · medium\nSupermarkets requiring supplier emissions targets and product footprints · transition · medium\nWater restrictions at the South Australian and Victorian plants · physical · medium',
      opps: 'Heat pumps and electric boilers replacing gas steam at three plants\nLong-term renewable power purchase agreement covering the Victorian plants\nLower-emission dairy and bakery lines for supermarket Scope 3 targets\nBiogas from whey and food waste at the Gippsland plant' },
    workforce: { fte: 2850, under18: 0, a18: 1420, a41: 1010, a55: 420, women: 1140, mgmt: 310, womenMgmt: 118, hires: 520, leavers: 430, injuries: 31, deaths: 0, ltifr: 3.2, hours: 5600000, hsPolicy: 'Yes', safetyTrain: 99, trainHrs: 22, payGap: 11.2, bargain: 68 },
    rights: { hrPolicy: 'Yes', antiDisc: 'Yes', sWhistle: 'Yes', psycho: 'Yes', childLabour: 'Yes', modernSlavery: 'Yes', livingWage: 'Yes', indigPolicy: 'Yes', indigPct: 2.6 },
    community: { dei: 'Yes', parental: 'Yes', wellbeing: 'Yes', invest: 1850000, volHrs: 6200, supCode: 'Yes', susProc: 'Yes', supAudit: 62, localPct: 81, divHires: 74, grievance: 'Formal and published', privacyComplaints: 0 },
    board: { boardSize: 9, boardWomen: 4, indepPct: 78, chairSep: 'Yes', susCommittee: 'Yes', indepSus: 'Yes', boardTrain: 'Yes', execEsg: 'Yes' },
    ethics: { code: 'Yes', gWhistle: 'Yes', antiCorrupt: 'Yes', antiComp: 'Yes', corruptCases: 0, convictions: 0, corruptFines: 0, abcTrain: 96, erm: 'Integrated', audit: 'Yes', cyber: 'Yes', privacy: 'Formal', breaches: 0, tax: 'Yes', political: 'Yes', stakeGriev: 'Yes' },
    certs: { iso45001: 'Yes', iso27001: 'Yes', iso9001: 'Yes', grc: 'Deployed', susReport: 'Yes', ethicsAuditPct: 70, iso50001: 'Working towards it', iso14064: 'Verified', foodSafety: 'Certified', palm: 'Certified', forest: 'Certified', greenBuilding: 'Not applicable',
      ecovadis: 'Silver', ungc: 'Yes', cdp: 'B', esgPlatform: 'Deployed', ehsSystem: 'Deployed', erpEsg: 'Partly', otherCerts: 'Dairy Sustainability Framework member; Australian Packaging Covenant signatory' },
    std: ['AASB_S2', 'AASB_S1', 'GRI', 'GHGP', 'NGER', 'ISO14064', 'SBTI', 'TNFD', 'AU_MSA', 'SDG', 'ASX_CG'],
    // 🌡️ four scenarios (the fourth a harsh 4.4°C stress test), with assumptions set by the sustainability team for a food manufacturer sourcing from Australian farms
    scen: { base: { elecTariff: 240, gasTariff: 15, fuelPrice: 1.95, margin: 25 }, list: [
      { name: 'NGFS Net Zero 2050', family: 'Orderly (early, smooth action)', temp: 1.5, source: 'NGFS climate scenarios (Network for Greening the Financial System), with Australian carbon prices from the Safeguard Mechanism and ACCU market', coverage: 60,
        years: [{ y: 2030, carbon: 120, elec: 6, fuel: 35, phys: 0.3, asset: 0.05, demand: 1.5 }, { y: 2040, carbon: 220, elec: 0, fuel: 55, phys: 0.4, asset: 0.08, demand: 3 }, { y: 2050, carbon: 320, elec: -10, fuel: 70, phys: 0.5, asset: 0.1, demand: 4 }] },
      { name: 'NGFS Delayed Transition', family: 'Disorderly (late, abrupt action)', temp: 1.8, source: 'NGFS climate scenarios (Network for Greening the Financial System)', coverage: 60,
        years: [{ y: 2030, carbon: 35, elec: 5, fuel: 10, phys: 0.3, asset: 0.06, demand: 0 }, { y: 2040, carbon: 280, elec: 30, fuel: 80, phys: 0.5, asset: 0.1, demand: -1 }, { y: 2050, carbon: 380, elec: 10, fuel: 90, phys: 0.7, asset: 0.14, demand: 1 }] },
      { name: 'NGFS Current Policies', family: 'Hot house world (current policies)', temp: 3.0, source: 'NGFS climate scenarios (Network for Greening the Financial System), with physical hazards from CSIRO and Bureau of Meteorology projections for the Australian sourcing regions and IPCC AR6 regional projections for the Malaysian, Vietnamese and Rwandan sites', coverage: 60,
        years: [{ y: 2030, carbon: 35, elec: 5, fuel: 5, phys: 0.6, asset: 0.1, demand: 0 }, { y: 2040, carbon: 45, elec: 10, fuel: 10, phys: 1.4, asset: 0.25, demand: -1 }, { y: 2050, carbon: 55, elec: 15, fuel: 15, phys: 2.4, asset: 0.4, demand: -2 }] },
      // the harsh stress test: fossil-fuelled growth, little carbon pricing, the worst physical hazards for farms and plants
      { name: 'IPCC SSP5-8.5', family: 'Hot house world (current policies)', temp: 4.4, source: 'IPCC Sixth Assessment Report (AR6), SSP5-8.5 very high emissions pathway, with physical hazards from CSIRO and Bureau of Meteorology projections for the sourcing regions', coverage: 60,
        note: 'A stress test, not a forecast: the upper end of warming used to test resilience.',
        years: [{ y: 2030, carbon: 25, elec: 8, fuel: 5, phys: 0.9, asset: 0.15, demand: 0 }, { y: 2040, carbon: 30, elec: 18, fuel: 12, phys: 2.2, asset: 0.4, demand: -2 }, { y: 2050, carbon: 35, elec: 28, fuel: 20, phys: 4.0, asset: 0.7, demand: -4 }] }] },
    mat: {
      ghg: { imp: 4, fin: 4, kind: ['Negative, actual', 'Financial risk'], horizon: 'Medium (1 to 5 years)', who: 'Investors, supermarket customers, regulators', action: 'SBTi-validated 46% cut by 2030; heat pumps at three plants; renewable PPA', note: 'Gas for steam is 60% of Scope 1.' },
      adapt: { imp: 3, fin: 4, kind: ['Financial risk'], horizon: 'Long (over 5 years)', who: 'Farmers, investors, insurers', action: 'Farm water-security programme; flood plan for the Queensland plant' },
      water: { imp: 4, fin: 3, kind: ['Negative, actual', 'Financial risk'], horizon: 'Medium (1 to 5 years)', who: 'Communities, water authorities', action: 'Water recycling at the two plants in stressed catchments' },
      materials: { imp: 3, fin: 3, kind: ['Negative, actual'], horizon: 'Short (under 1 year)', who: 'Consumers, supermarkets, APCO', action: '100% recyclable packaging by 2027' },
      waste: { imp: 3, fin: 2, kind: ['Negative, actual', 'Financial opportunity'], horizon: 'Short (under 1 year)', who: 'Food rescue partners, councils', action: 'Food rescue donations; biogas from whey' },
      safety: { imp: 4, fin: 3, kind: ['Negative, actual'], horizon: 'Short (under 1 year)', who: 'Employees, unions, regulators', action: 'Critical risk controls for machinery and forklifts' },
      people: { imp: 3, fin: 3, kind: ['Positive, actual'], horizon: 'Short (under 1 year)', who: 'Employees', action: 'Enterprise agreements; apprenticeships' },
      dei: { imp: 3, fin: 2, kind: ['Positive, potential'], horizon: 'Medium (1 to 5 years)', who: 'Employees, WGEA', action: '40% women in management by 2028' },
      supply: { imp: 4, fin: 3, kind: ['Negative, potential', 'Financial risk'], horizon: 'Medium (1 to 5 years)', who: 'Farmers, suppliers', action: 'Supplier code, modern slavery audits, on-farm emissions support' },
      rights: { imp: 3, fin: 2, kind: ['Negative, potential'], horizon: 'Medium (1 to 5 years)', who: 'Workers in the supply chain', action: 'Modern Slavery Statement; labour-hire audits' },
      biodiv: { imp: 3, fin: 2, kind: ['Negative, potential'], horizon: 'Long (over 5 years)', who: 'Farmers, communities', action: 'TNFD pilot on dairy and wheat sourcing regions' },
      customers: { imp: 3, fin: 4, kind: ['Financial risk'], horizon: 'Short (under 1 year)', who: 'Consumers, regulators', action: 'Food safety certification at every plant' },
      community: { imp: 2, fin: 1, kind: ['Positive, actual'], horizon: 'Short (under 1 year)', who: 'Regional communities', action: 'Food relief partnerships; local hiring' },
      ethics: { imp: 2, fin: 3, kind: ['Negative, potential'], horizon: 'Short (under 1 year)', who: 'Investors, regulators', action: 'Code of conduct; whistleblower service' },
      cyber: { imp: 2, fin: 4, kind: ['Financial risk'], horizon: 'Short (under 1 year)', who: 'Customers, investors', action: 'ISO 27001; plant control systems segmented' },
      governance: { imp: 2, fin: 3, kind: ['Financial risk'], horizon: 'Short (under 1 year)', who: 'Investors', action: 'Board sustainability committee; ASX Principles' } },
    achieve: [
      { pillar: 'C', area: 'Energy efficiency', what: 'Heat pumps replaced gas steam at the Shepparton plant', result: 'Gas use at the plant fell by 38%', metric: 'Group gas use', unit: 'GJ', prev: 1210000, now: 1150000, better: 'lower', status: 'Done', when: 'March 2026' },
      { pillar: 'C', area: 'Renewable energy', what: 'Signed a 10-year renewable power purchase agreement for the Victorian plants', result: 'Renewable electricity rose from 7% to 15%', metric: 'Renewable electricity', unit: '%', prev: 7, now: 15, better: 'higher', status: 'Done', when: 'October 2025' },
      { pillar: 'C', area: 'Targets and transition plan', what: 'Science Based Targets initiative validated our 2030 targets', result: '46% cut in Scope 1 and 2 and 28% in Scope 3 by 2030 against FY2023; long term, a 90% cut in Scope 1, 2 and 3 by 2050 and net zero', status: 'Done', when: 'November 2025' },
      { pillar: 'E', area: 'Water', what: 'Water recycling plant commissioned at the Murray Bridge plant', result: 'Group water withdrawal down 5.5%', metric: 'Water withdrawn', unit: 'm3', prev: 3280000, now: 3100000, better: 'lower', status: 'Done', when: 'February 2026' },
      { pillar: 'E', area: 'Waste and circularity', what: 'Food rescue and whey-to-biogas programme', result: 'Waste diverted from landfill rose from 71% to 76%', metric: 'Waste diverted', unit: '%', prev: 71, now: 76, better: 'higher', status: 'Done', when: 'FY2026' },
      { pillar: 'S', area: 'Safety performance', what: 'Critical risk controls rolled out for machinery guarding and forklifts', result: 'LTIFR fell from 3.9 to 3.2', metric: 'LTIFR', unit: 'per million hours', prev: 3.9, now: 3.2, better: 'lower', status: 'Done', when: 'FY2026' },
      { pillar: 'S', area: 'Diversity and inclusion', what: 'Women in leadership programme for plant supervisors', result: 'Women in management rose from 34% to 38%', metric: 'Women in management', unit: '%', prev: 34.4, now: 38.1, better: 'higher', status: 'Done', when: 'FY2026' },
      { pillar: 'S', area: 'Supply chain', what: 'Modern slavery audits extended to labour-hire providers', result: 'Suppliers audited rose from 48% to 62% of spend', metric: 'Suppliers audited', unit: '%', prev: 48, now: 62, better: 'higher', status: 'Done', when: 'FY2026' },
      { pillar: 'G', area: 'Disclosure and assurance', what: 'First climate statements under AASB S2, with limited assurance of Scope 1 and 2 under way', result: 'NGER data verified under ISO 14064-3', status: 'Under way', when: 'FY2026' } ],
    avoid: [
      { name: 'Heat pumps replacing gas steam at Shepparton', cat: 'Process and fuel switching', where: 'Our own operations (a reduction in our Scope 1 and 2)', baseline: 'Gas boiler steam', unit: 'GJ', qty: 60000, base: 51.53, sol: 0, attr: 100, status: 'Delivered', verify: 'Internal review', sdg: 'SDG 7' },
      { name: 'Renewable PPA for the Victorian plants', cat: 'Renewable energy', where: 'Our own operations (a reduction in our Scope 1 and 2)', baseline: 'Grid electricity (NGA factor)', unit: 'MWh', qty: 7300, base: 660, sol: 0, attr: 100, status: 'Delivered', verify: 'Third-party verified', sdg: 'SDG 7' },
      { name: 'Surplus food donated to food relief charities', cat: 'Circularity and recycling', where: 'Solutions used by others (avoided emissions)', baseline: 'Food waste to landfill', unit: 't', qty: 1400, base: 1900, sol: 100, attr: 100, status: 'Delivered', verify: 'Estimate', sdg: 'SDG 2' },
      { name: 'Biogas from whey sold to a neighbouring greenhouse', cat: 'Process and fuel switching', where: 'Solutions used by others (avoided emissions)', baseline: 'Natural gas at the greenhouse', unit: 'GJ', qty: 18000, base: 51.53, sol: 2, attr: 50, status: 'Under way', verify: 'Estimate', sdg: 'SDG 12', note: 'Half the saving is attributed to us, half to the greenhouse.' } ],
    credits: [{ project: 'Soil carbon on contracted dairy farms, Gippsland', type: 'Removal credit (nature-based)', std: 'ACCU (Australia)', registry: 'ACCU Scheme register', vintage: '2025', t: 2500, cost: 92500, purpose: 'Supporting supplier farms; not used against our targets', ccp: 'Unknown', ca: 'Not needed', use: 'Ongoing emissions responsibility (contribution)' }],
    pricing: { schemes: ['AU_SGM', 'ACCU', 'ICVCM', 'VCMI', 'SBTI'], cbam: [], exp: [] },
    govreg: {
      ethics: { st: 'Applied', how: 'The board approves the code of conduct and the statement of values each year and reviews culture through the annual engagement survey and whistleblower reports.', ev: 'Code of conduct; board minutes' },
      strategy: { st: 'Applied', how: 'The board approves the strategy and the climate transition plan together; capital requests above $5m show their emissions effect.', ev: 'Strategy and transition plan' },
      composition: { st: 'Applied', how: 'Nine directors, seven independent, four women; a skills matrix covering food manufacturing, finance, risk, sustainability and technology is published.', ev: 'Board skills matrix' },
      roles: { st: 'Applied', how: 'An independent chair, separate from the CEO; Audit and Risk, People and Remuneration, Nomination, and Sustainability committees, each with a charter.', ev: 'Committee charters' },
      evaluation: { st: 'Applied', how: 'External board evaluation every three years, internal in other years; a succession plan for the CEO and executives.', ev: 'Board evaluation report' },
      risk: { st: 'Applied', how: 'An enterprise risk framework reviewed by the Audit and Risk Committee each year, with climate risk built in.', ev: 'Risk management framework' },
      assurance: { st: 'Applied', how: 'An internal audit function reporting to the Audit and Risk Committee; the CEO and CFO give the section 295A declaration.', ev: 'Internal audit plan' },
      technology: { st: 'Partly applied', how: 'Cyber security and privacy are overseen by the Audit and Risk Committee; an AI use policy is being written for board approval in FY2027.', ev: 'ISO 27001 certificate' },
      remuneration: { st: 'Applied', how: 'Executive incentives include safety and emissions measures (10% of the short-term incentive); the remuneration report goes to a shareholder vote.', ev: 'Remuneration report' },
      shareholders: { st: 'Applied', how: 'Hybrid annual general meetings, electronic voting and an investor centre on the website.', ev: 'AGM notice' },
      stakeholders: { st: 'Applied', how: 'Farmer, customer and community forums each year; a published grievance mechanism.', ev: 'Stakeholder engagement plan' },
      reporting: { st: 'Applied', how: 'A continuous disclosure policy; the sustainability report is reviewed by the Audit and Risk Committee before the board.', ev: 'Continuous disclosure policy' } } };
  return p;
}

export function ironbark2028() {
  return { org: { name: IB, industry: 'IT & Software Services', country: 'Australia', year: 'FY2028', from: '2027-07-01', to: '2028-06-30', currency: 'AUD', revenue: 118, employees: 410, listing: 'Not listed', boundary: 'Operational control',
      entities: 'Ironbark Digital Pty Ltd and its subsidiary Ironbark Cloud Services Pty Ltd: leased offices in Sydney, Melbourne and Brisbane; the data centre services it sells run in third-party colocation facilities.',
      auEntity: 'Proprietary company', auAssets: 62, auNger: 'Not an NGER reporter', auGroup: 'Auto (from the data)', auNoMaterial: NOMAT,
      auNoMaterialWhy: 'The board\'s Audit and Risk Committee assessed climate-related risks and opportunities in May 2028 using AASB S2 materiality and the company\'s enterprise risk framework. It considered physical risks to the three leased offices and the colocation data centres (floods, heat and power outages), transition risks (carbon and electricity prices, customer and tender requirements, staff expectations) and opportunities (low-emission cloud services). Offices are leased on short terms, staff can work remotely, the colocation contracts carry their providers\' resilience obligations, and energy is under 1% of costs. None of these could reasonably be expected to affect the company\'s cash flows, access to finance or cost of capital over the short, medium or long term. The assessment, the scenarios considered and the committee\'s minutes are kept as records, and it will be reviewed each year or sooner if the business changes.',
      auDirectors: 'Sarah Whitcombe, Chair\nTom Nguyen, Managing Director\nAnita Desai, Non-executive Director', auDeclStatus: 'Draft ready for the board',
      assurance: 'Limited assurance', assureStatus: 'Planned (provider to be appointed)', contact: 'Finance team', contactRole: 'Chief Financial Officer', contactEmail: 'esg@ironbarkdigital.example', website: 'ironbarkdigital.example', address: 'Sydney, New South Wales',
      tagline: 'Technology that keeps Australian organisations running', about: 'A privately owned IT services company providing managed services, cloud migration, cyber security and software development to government, health and financial services clients across Australia.' },
    carbon: { fset: 'NGA_AU', petrol: 38000, gas: 1200, refrig: 45, refGwp: 2088, elec: 1150, green: 400, baseYear: 'FY2028', baseBasis: 'Market-based' },
    scope3: { purch: 21000, air: 3600000, car: 310000, hotel: 2400, commute: 2900000, landfill: 38, recycled: 52, water: 6500, capex: 2800, cat3: 'Estimate it',
      excluded: 'Customers\' use of the cloud services runs in the colocation providers\' facilities and is counted in purchased goods and services.' },
    resources: { renewPct: 35, waterWd: 6500, waterStress: 'No', wasteT: 90, hazT: 3, divertPct: 58, recyclePct: 55, reusePct: 12, iso14001: 'No', envFines: 0, biodiv: 'No' },
    climate: { sbti: 'No', scenario: 'No', transition: 'No', boardClimate: 'Partly', climatePay: 'No', offsets: 0,
      risks: 'Flooding or power outages at an office or colocation facility · physical · low\nElectricity and carbon price rises · transition · low\nClients asking for emissions data in tenders · transition · low',
      opps: 'Helping clients move to lower-emission cloud hosting' },
    workforce: { fte: 410, under18: 0, a18: 180, a41: 175, a55: 55, women: 152, mgmt: 48, womenMgmt: 17, hires: 96, leavers: 71, injuries: 2, deaths: 0, ltifr: 0.6, hours: 780000, hsPolicy: 'Yes', safetyTrain: 100, trainHrs: 34, payGap: 14.8, bargain: 0 },
    rights: { hrPolicy: 'Yes', antiDisc: 'Yes', sWhistle: 'Yes', psycho: 'Yes', childLabour: 'Yes', modernSlavery: 'Yes', livingWage: 'Yes', indigPolicy: 'Yes', indigPct: 1.2 },
    community: { dei: 'Yes', parental: 'Yes', wellbeing: 'Yes', invest: 85000, volHrs: 1400, supCode: 'Yes', susProc: 'No', supAudit: 15, localPct: 88, divHires: 22, grievance: 'Basic', privacyComplaints: 2 },
    board: { boardSize: 5, boardWomen: 2, indepPct: 40, chairSep: 'Yes', susCommittee: 'No', indepSus: 'No', boardTrain: 'Yes', execEsg: 'No' },
    ethics: { code: 'Yes', gWhistle: 'Yes', antiCorrupt: 'Yes', antiComp: 'Yes', corruptCases: 0, convictions: 0, corruptFines: 0, abcTrain: 94, erm: 'Partly', audit: 'Yes', cyber: 'Yes', privacy: 'Formal', breaches: 0, tax: 'No', political: 'Yes', stakeGriev: 'Yes' },
    certs: { iso45001: 'No', iso27001: 'Yes', iso9001: 'Yes', grc: 'Manual', susReport: 'No', ethicsAuditPct: 20, soc2: 'Certified', iso42001: 'Working towards it', iso27701: 'Working towards it', iso22301: 'Certified', ecovadis: 'Bronze', ungc: 'No', cdp: 'Not disclosed', esgPlatform: 'Manual', ehsSystem: 'Manual', erpEsg: 'No' },
    std: ['AASB_S2', 'GRI', 'GHGP', 'AU_MSA', 'SDG'],
    mat: {
      cyber: { imp: 4, fin: 4, kind: ['Negative, potential', 'Financial risk'], horizon: 'Short (under 1 year)', who: 'Clients, regulators', action: 'ISO 27001, SOC 2 and a 24/7 security operations centre' },
      ai: { imp: 3, fin: 3, kind: ['Negative, potential', 'Financial opportunity'], horizon: 'Medium (1 to 5 years)', who: 'Clients, employees', action: 'Working towards ISO 42001; AI use policy' },
      people: { imp: 4, fin: 4, kind: ['Positive, actual', 'Financial risk'], horizon: 'Short (under 1 year)', who: 'Employees', action: 'Graduate programme; 34 training hours each' },
      dei: { imp: 3, fin: 2, kind: ['Positive, potential'], horizon: 'Medium (1 to 5 years)', who: 'Employees, clients', action: 'Women in technology programme; gender pay gap plan' },
      wellbeing: { imp: 3, fin: 2, kind: ['Negative, potential'], horizon: 'Short (under 1 year)', who: 'Employees', action: 'Psychosocial risk assessment; employee assistance' },
      customers: { imp: 3, fin: 4, kind: ['Financial risk'], horizon: 'Short (under 1 year)', who: 'Clients', action: 'Service levels and client satisfaction reviews' },
      ethics: { imp: 2, fin: 3, kind: ['Negative, potential'], horizon: 'Short (under 1 year)', who: 'Government clients', action: 'Code of conduct; procurement integrity training' },
      supply: { imp: 2, fin: 2, kind: ['Negative, potential'], horizon: 'Medium (1 to 5 years)', who: 'Hardware suppliers', action: 'Modern Slavery Statement; supplier questionnaire' },
      ghg: { imp: 2, fin: 1, kind: ['Negative, actual'], horizon: 'Long (over 5 years)', who: 'Clients, employees', action: 'Measure Scope 1, 2 and 3 each year; GreenPower in Sydney' },
      waste: { imp: 2, fin: 1, kind: ['Negative, actual'], horizon: 'Short (under 1 year)', who: 'Councils', action: 'E-waste recycling and laptop refurbishment' } },
    achieve: [
      { pillar: 'S', area: 'Training and development', what: 'Graduate and apprentice programme for 24 early-career engineers', result: 'Training hours per person rose from 28 to 34', metric: 'Training per person', unit: 'hours', prev: 28, now: 34, better: 'higher', status: 'Done', when: 'FY2028' },
      { pillar: 'S', area: 'Diversity and inclusion', what: 'Women in technology programme', result: 'Women in management rose from 29% to 35%', metric: 'Women in management', unit: '%', prev: 29, now: 35.4, better: 'higher', status: 'Done', when: 'FY2028' },
      { pillar: 'G', area: 'Certifications achieved', what: 'ISO 22301 business continuity certification', result: 'Certified across all three offices and the managed service platform', status: 'Done', when: 'November 2027' },
      { pillar: 'G', area: 'Technology, data and digital', what: 'AI governance policy adopted and ISO 42001 gap assessment completed', result: 'Certification audit booked for FY2029', status: 'Under way', when: 'FY2028' },
      { pillar: 'E', area: 'Waste and circularity', what: 'Laptop refurbishment and e-waste recycling', result: '312 devices refurbished and donated to schools', status: 'Done', when: 'FY2028' },
      { pillar: 'C', area: 'Renewable energy', what: 'GreenPower for the Sydney office', result: 'Renewable electricity at 35% of use', metric: 'Renewable electricity', unit: '%', prev: 0, now: 35, better: 'higher', status: 'Done', when: 'July 2027' } ],
    avoid: [{ name: 'Laptop refurbishment instead of new devices for schools', cat: 'Circularity and recycling', where: 'Solutions used by others (avoided emissions)', baseline: 'A new laptop (embodied emissions)', unit: 'devices', qty: 312, base: 250, sol: 30, attr: 100, status: 'Delivered', verify: 'Estimate', sdg: 'SDG 4' }],
    credits: [], pricing: { schemes: ['AU_SGM', 'ACCU'], cbam: [], exp: [] } };
}
