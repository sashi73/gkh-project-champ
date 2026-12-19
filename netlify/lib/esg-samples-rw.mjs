// GKH Project Champ: 🇷🇼 a finished Rwandan example for demonstrations (a fictional company; every figure made up but internally consistent)
//   rw1  Kivu Hills Tea Company Ltd: a tea estate and factory in the Western Province, listed on the Rwanda Stock Exchange, FY2026, reporting early
//        against IFRS S1 and S2 ahead of Rwanda's adoption roadmap (ICPAR, May 2025), with three quantified climate scenarios.
// Money is in RWF million (purchases and capital goods in thousands of RWF, as the Scope 3 fields ask); carbon prices in RWF a tonne.
const KH = 'Kivu Hills Tea Company Ltd';

export function kivu2026() {
  return {
    org: { name: KH, industry: 'Agriculture & Farming', country: 'Rwanda', year: 'FY2026', from: '2026-01-01', to: '2026-12-31', currency: 'RWF', revenue: 28500, employees: 2400, listing: 'Other', boundary: 'Operational control',
      entities: 'Kivu Hills Tea Company Ltd: 1,150 hectares of estate tea in Karongi and Nyamasheke districts, a tea factory processing green leaf from the estate and from 3,800 smallholder out-growers, a packing and blending unit in Kigali, and the head office in Kigali.',
      assurance: 'None yet', assureStatus: 'Planned (provider to be appointed)', contact: 'Sustainability team', contactRole: 'Head of Sustainability', contactEmail: 'sustainability@kivuhillstea.example', website: 'kivuhillstea.example',
      address: 'Karongi District, Western Province, Rwanda', tagline: 'Highland tea, grown with our farmers', about: 'A Rwandan grower and processor of black CTC and orthodox tea, listed on the Rwanda Stock Exchange, sold at the Mombasa auction and direct to buyers in Europe, the Middle East and Asia, working with 3,800 smallholder out-growers.' },
    // the grid factor is indicative (Rwanda's grid mixes hydro, Lake Kivu methane, peat and thermal): replace it with the latest from REG or REMA
    carbon: { fset: 'IPCC', fElec: 0.40, diesel: 310000, petrol: 45000, lpg: 12000, gas: 0, refrig: 95, refGwp: 2088, elec: 6800, green: 1200, baseYear: 'FY2022', baseT: 4600, baseBasis: 'Location-based' },
    scope3: { purch: 9500000, fPurch: 0.0003, freight: 26000000, landfill: 180, recycled: 420, air: 1400000, car: 380000, hotel: 900, commute: 5200000, capex: 1800000, cat3: 'Estimate it', water: 410000,
      excluded: 'Cat 10 to 12 (processing, use and end of life of sold tea) were screened as small: tea is brewed by consumers and the packaging is light.' },
    resources: { renewPct: 62, waterWd: 410000, waterStress: 'No', wasteT: 2600, hazT: 6, divertPct: 84, recyclePct: 16, reusePct: 0, iso14001: 'Working towards it', envFines: 0, biodiv: 'Yes' },
    climate: { tgtPct: 42, tgtYear: '2030', tgtS3Pct: 25, tgtS3Year: '2030', netZero: '2050', sbti: 'Committed', scenario: 'Yes',
      scenLowName: 'NGFS Net Zero 2050', scenLow: 1.5, scenHighName: 'NGFS Current Policies', scenHigh: 3.0,
      finEffects: 'Partly', transition: 'Partly', carbonPrice: 25000, boardClimate: 'Yes', climatePay: 'No', offsets: 0,
      risks: 'Rising temperatures and erratic rainfall cutting green-leaf yields and quality on the estate and out-grower farms · physical · high\nHeavy rain causing landslides and erosion on steep estate slopes and feeder roads · physical · high\nDrought lowering hydropower and raising grid and diesel generator costs · physical · medium\nEuropean buyers requiring product footprints, deforestation-free sourcing and supplier targets · transition · medium\nFirewood for withering and drying becoming scarcer and more costly · transition · medium',
      opps: 'Rainforest Alliance and low-carbon tea earning a price premium with European buyers\nShifting the dryers from firewood to sustainable eucalyptus woodlots and briquettes\nSolar on the factory roof cutting grid and generator use\nClimate-resilient clones and shade trees raising yields for out-growers' },
    workforce: { fte: 1850, under18: 0, a18: 1110, a41: 560, a55: 180, women: 1020, mgmt: 64, womenMgmt: 21, hires: 410, leavers: 330, injuries: 22, deaths: 0, ltifr: 4.6, hours: 3900000, hsPolicy: 'Yes', safetyTrain: 92, trainHrs: 14, payGap: 8.5, bargain: 71 },
    rights: { hrPolicy: 'Yes', antiDisc: 'Yes', sWhistle: 'Yes', psycho: 'Partly', childLabour: 'Yes', modernSlavery: 'Yes', livingWage: 'Partly' },
    community: { dei: 'Yes', parental: 'Yes', wellbeing: 'Yes', invest: 310, volHrs: 2600, supCode: 'Yes', susProc: 'Yes', supAudit: 55, localPct: 88, divHires: 58, grievance: 'Formal and published', privacyComplaints: 0 },
    board: { boardSize: 7, boardWomen: 3, indepPct: 57, chairSep: 'Yes', susCommittee: 'Yes', indepSus: 'Yes', boardTrain: 'Yes', execEsg: 'Partly' },
    ethics: { code: 'Yes', gWhistle: 'Yes', antiCorrupt: 'Yes', antiComp: 'Yes', corruptCases: 0, convictions: 0, corruptFines: 0, abcTrain: 88, erm: 'Partly integrated', audit: 'Yes', cyber: 'Yes', privacy: 'Formal', breaches: 0, tax: 'Yes', political: 'Yes', stakeGriev: 'Yes' },
    certs: { iso45001: 'Working towards it', iso9001: 'Yes', foodSafety: 'Certified', susReport: 'Yes', otherCerts: 'Rainforest Alliance certified estate and out-grower groups; Fairtrade for the orthodox line; ISO 22000 at the factory' },
    std: ['IFRS_S2', 'IFRS_S1', 'GRI', 'GHGP', 'TNFD', 'SDG', 'RW_CG'],
    // 🌡️ three scenarios set by the sustainability team for a highland tea estate and factory
    scen: { base: { assets: 41000, elecTariff: 126000, gasTariff: 0, fuelPrice: 1650, margin: 22 }, list: [
      { name: 'NGFS Net Zero 2050', family: 'Orderly (early, smooth action)', temp: 1.5, source: 'NGFS climate scenarios (Network for Greening the Financial System), Phase V, with buyer carbon requirements and a carbon price on exports assumed from 2030', coverage: 40,
        years: [{ y: 2030, carbon: 55000, elec: 8, fuel: 30, phys: 0.6, asset: 0.05, demand: 2 }, { y: 2040, carbon: 130000, elec: 4, fuel: 50, phys: 0.8, asset: 0.07, demand: 4 }, { y: 2050, carbon: 190000, elec: 0, fuel: 65, phys: 1.0, asset: 0.08, demand: 5 }] },
      { name: 'NGFS Delayed Transition', family: 'Disorderly (late, abrupt action)', temp: 1.8, source: 'NGFS climate scenarios (Network for Greening the Financial System), Phase V', coverage: 40,
        years: [{ y: 2030, carbon: 15000, elec: 3, fuel: 8, phys: 0.7, asset: 0.06, demand: 0 }, { y: 2040, carbon: 170000, elec: 20, fuel: 75, phys: 1.2, asset: 0.1, demand: -1 }, { y: 2050, carbon: 230000, elec: 10, fuel: 85, phys: 1.5, asset: 0.12, demand: 1 }] },
      { name: 'NGFS Current Policies', family: 'Hot house world (current policies)', temp: 3.0, source: 'NGFS climate scenarios (Network for Greening the Financial System), Phase V, with physical hazards from IPCC AR6 projections for East Africa and Rwanda Meteorology Agency rainfall data for the highlands', coverage: 40,
        years: [{ y: 2030, carbon: 10000, elec: 4, fuel: 5, phys: 1.5, asset: 0.1, demand: 0 }, { y: 2040, carbon: 15000, elec: 8, fuel: 10, phys: 3.8, asset: 0.25, demand: -2 }, { y: 2050, carbon: 20000, elec: 12, fuel: 15, phys: 7.0, asset: 0.4, demand: -4 }] }] },
    achieve: [
      { pillar: 'C', area: 'Renewable energy', what: 'Installed 1.2 MW of solar on the factory roof', result: 'Grid and generator electricity down 15%', status: 'Done', when: 'March 2026' },
      { pillar: 'E', area: 'Biodiversity', what: 'Planted 85 hectares of indigenous trees and shade trees on estate buffer zones', result: 'Erosion on the steepest slopes reduced', status: 'Under way', when: '2026' },
      { pillar: 'S', area: 'Communities', what: 'Out-grower training on climate-resilient clones and soil care for 3,800 smallholders', result: 'Average out-grower yield up 9%', status: 'Done', when: '2026' },
      { pillar: 'G', area: 'Disclosure and assurance', what: 'First climate statements prepared against IFRS S2, ahead of Rwanda\'s adoption roadmap', result: 'Board approved; assurance planned for FY2027', status: 'Done', when: 'February 2027' }] };
}
