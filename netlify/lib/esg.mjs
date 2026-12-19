import * as SIZE from './sizeband.mjs';
import * as NESY from './nesy.mjs';
import { COUNTRIES, CURRENCIES, COUNTRY_STD, GLOBAL_STD, OWN_ISSB_CODES, countryOf, stdFor, rightsScope } from './countries.mjs';
// 🇲🇾 Malaysia's NSRF: who reports from when
export const NSRF_GROUPS = ['Group 1: Main Market, market cap RM2 billion or more (from 2025)', 'Group 2: other Main Market issuers (from 2026)', 'Group 3: ACE Market, or non-listed with revenue of RM2 billion or more (from 2027)', 'Not in scope (reporting voluntarily)'];
// GKH Project Champ: 🌿 ESG & Sustainability reporting (one menu item: Environment · Social · Governance · Reporting).
// A reporting entity is one organisation for one reporting year. Its data is entered in the E, S and G tabs, scored here,
// mapped to the reporting standards it chooses (AASB S1/S2, IFRS S1/S2, ESRS/CSRD, GRI, TCFD, SASB, CDP, Bursa Malaysia and more),
// and written up by the AI (DeepSeek, the console's own AI) as a Sustainability Statement (up to 15 pages) or a full ESG Report (about 60 pages).
// The browser lays the documents out in the same designed format as the project charter and plan (admin-studio.js).
//   esg-index           { ents: { id: summary } }
//   esg:<id>            the entity: { id, rev, org, std, mat, env, soc, gov, insights, docs, log }
//   esgdoc:<id>:<kind>  the last narrative written: { at, by, kind, ver, lang, tokens, cap, sections }   kind: statement | report
// The design, the scoring rules, the standards list and the iteration log are kept in docs/ESG-REGISTRY.md.
import * as kv from './kv.mjs';
import * as EUT from './eutax.mjs';
import * as LR from './lawreg.mjs';
import * as LEARN from './learn.mjs';
import * as BENCH from './bench.mjs';
import { GOV_STANDARDS, GOV_DISC, GOV_THEMES, GOV_STATUS, GOV_CODES, GOV_BY_ISO, cleanGovReg, govPart, govCode } from './govcodes.mjs';
export { GOV_THEMES, GOV_STATUS, GOV_CODES } from './govcodes.mjs';
import { EF_LIBRARY } from './esg-factors.mjs';
import { llmJson, usage, checkLimit, llmSetup } from './ai.mjs';
import * as SREF from './std-refs.mjs';
import * as ASRS from './asrs.mjs';
import * as SCN from './scenarios.mjs';
import * as REQ from './requirements.mjs';

export const METHOD = 'GKH ESG method v1 (2026-11)';   // bump when the scoring or the factor defaults change (see docs/ESG-REGISTRY.md)
const str = (s, max = 400) => String(s ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max);
const num = (v) => { if (v === '' || v == null) return null; const n = Number(String(v).replace(/[, ]/g, '')); return Number.isFinite(n) ? n : null; };
const arr = (a, n) => (Array.isArray(a) ? a : []).slice(0, n);
const r2 = (v, d = 2) => (v == null ? null : Math.round(v * 10 ** d) / 10 ** d);
const uid = () => 'E' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 5).toUpperCase();

/* ---------------- 📚 reporting standards ---------------- */
// status and dates as checked in November 2026; kept up to date in docs/ESG-REGISTRY.md
export const STD_GROUPS = ['Global baseline (ISSB)', 'Jurisdictions', 'Governance codes', 'Climate targets and carbon accounting', 'Impact reporting', 'Nature and biodiversity', 'Human rights and supply chain', 'Management systems (ISO)', 'Projects, buildings and infrastructure', 'Investors, finance and ratings', 'Assurance'];
export const STANDARDS = [
  { id: 'AASB_S2', group: 'Jurisdictions', short: 'AASB S2', name: 'AASB S2 Climate-related Disclosures', region: 'Australia', kind: 'Mandatory', note: 'Corporations Act climate reporting, phased in: Group 1 from years beginning 1 January 2025, Group 2 from 1 July 2026, Group 3 from 1 July 2027. Amended December 2025 to match the IFRS S2 GHG amendments.' },
  { id: 'AASB_S1', group: 'Jurisdictions', short: 'AASB S1', name: 'AASB S1 General Requirements for Disclosure of Sustainability-related Financial Information', region: 'Australia', kind: 'Voluntary', note: 'The Australian version of IFRS S1. Voluntary; AASB S2 carries the parts of S1 it needs.' },
  { id: 'IFRS_S1', group: 'Global baseline (ISSB)', short: 'IFRS S1', name: 'IFRS S1 General Requirements for Disclosure of Sustainability-related Financial Information', region: 'Global (ISSB)', kind: 'Baseline', note: 'The ISSB global baseline. ISSB has issued S1 and S2; nature-related disclosures are at exposure draft (a proposed IFRS Practice Statement), not yet a standard.' },
  { id: 'IFRS_S2', group: 'Global baseline (ISSB)', short: 'IFRS S2', name: 'IFRS S2 Climate-related Disclosures', region: 'Global (ISSB)', kind: 'Baseline', note: 'Climate: governance, strategy, risk management, metrics and targets (built on TCFD). GHG amendments issued December 2025.' },
  { id: 'ESRS', group: 'Jurisdictions', short: 'ESRS', name: 'ESRS under the EU CSRD', region: 'European Union', kind: 'Mandatory (in scope)', note: 'Double materiality. Revised and simplified ESRS adopted July 2026 for 2027 statements (early use allowed from 2026); Omnibus I moved wave 2 to financial year 2027.' },
  { id: 'GRI', group: 'Impact reporting', short: 'GRI', name: 'GRI Standards (Universal 2021 and Topic Standards)', region: 'Global', kind: 'Voluntary', note: 'Impact materiality. GRI 2 general disclosures, GRI 3 material topics, and topic standards such as 302 Energy, 303 Water, 305 Emissions, 306 Waste, 403 Safety, 405 Diversity, 408 Child labour.' },
  { id: 'TCFD', group: 'Global baseline (ISSB)', short: 'TCFD', name: 'TCFD Recommendations', region: 'Global', kind: 'Framework', note: 'Governance, strategy, risk management, metrics and targets. Now carried by IFRS S2, which fully supersedes it.' },
  { id: 'SASB', group: 'Global baseline (ISSB)', short: 'SASB', name: 'SASB Standards (industry-based)', region: 'Global (ISSB)', kind: 'Industry metrics', note: 'Industry-specific metrics, maintained by the ISSB and referenced by IFRS S1.' },
  { id: 'CDP', group: 'Investors, finance and ratings', short: 'CDP', name: 'CDP Climate Change, Water Security and Forests', region: 'Global', kind: 'Disclosure system', note: 'Investor and supply-chain questionnaire, aligned with IFRS S2.' },
  { id: 'NSRF', group: 'Jurisdictions', short: 'NSRF', name: 'National Sustainability Reporting Framework (NSRF), Malaysia', region: 'Malaysia', kind: 'Mandatory (phased)', note: 'Issued on 24 September 2024 by the Advisory Committee on Sustainability Reporting, chaired by the Securities Commission: the ISSB standards (IFRS S1 and S2) as Malaysia\'s baseline. Group 1 (Main Market, market capitalisation RM2 billion or more) from 2025, Group 2 (other Main Market) from 2026, Group 3 (ACE Market and large non-listed companies with revenue of RM2 billion or more) from 2027. Transition reliefs: climate first (two years for Groups 1 and 2, three for Group 3) and Scope 3 later. Reasonable assurance of Scope 1 and 2 is planned, starting with Group 1; the assurance framework is still under consultation.' },
  { id: 'BURSA', group: 'Jurisdictions', short: 'Bursa', name: 'Bursa Malaysia Sustainability Reporting', region: 'Malaysia', kind: 'Mandatory (listed)', note: 'The Main Market and ACE Market Listing Requirements: a sustainability statement in the annual report with Bursa\'s common sustainability indicators (anti-corruption, community, diversity, energy, health and safety, labour, supply chain, data privacy, water, waste, emissions). Climate reporting to the ISSB standards follows the NSRF.' },
  { id: 'GHGP', group: 'Climate targets and carbon accounting', short: 'GHG Protocol', name: 'GHG Protocol Corporate Standard and Scope 3 Standard', region: 'Global', kind: 'Method', note: 'How Scope 1, 2 and 3 emissions are counted; the method under IFRS S2, AASB S2, ESRS E1, GRI 305 and CDP.' },
  { id: 'ISO14064', group: 'Climate targets and carbon accounting', short: 'ISO 14064-1', name: 'ISO 14064-1 Greenhouse gases', region: 'Global', kind: 'Method', note: 'Organisation-level GHG inventory and verification.' },
  { id: 'NGER', group: 'Jurisdictions', short: 'NGER', name: 'NGER Scheme (National Greenhouse and Energy Reporting)', region: 'Australia', kind: 'Mandatory (thresholds)', note: 'Facility and corporate emissions and energy reporting above the thresholds; the NGA Factors are its emission factors.' },
  { id: 'SGX', group: 'Jurisdictions', short: 'SGX', name: 'SGX Sustainability Reporting', region: 'Singapore', kind: 'Mandatory (listed)', note: 'Listed issuers report climate in line with ISSB standards on a phased timetable.' },
  { id: 'NZCS', group: 'Jurisdictions', short: 'NZ CS', name: 'Aotearoa New Zealand Climate Standards (XRB)', region: 'New Zealand', kind: 'Mandatory (climate reporting entities)', note: 'NZ CS 1-3 for climate reporting entities.' },
  { id: 'TNFD', group: 'Nature and biodiversity', short: 'TNFD', name: 'TNFD Recommendations (nature)', region: 'Global', kind: 'Framework', note: 'Nature-related dependencies, impacts, risks and opportunities (LEAP approach).' },
  { id: 'SDG', group: 'Impact reporting', short: 'SDGs', name: 'UN Sustainable Development Goals', region: 'Global', kind: 'Reference', note: 'The goals the organisation contributes to.' },
  { id: 'SBTI', group: 'Climate targets and carbon accounting', short: 'SBTi', name: 'Science Based Targets initiative (SBTi) Corporate Net-Zero Standard', region: 'Global', kind: 'Target validation (voluntary)', note: 'Validated near-term and net-zero targets. Version 2.0 was published on 11 June 2026, with validation against it from 2027; companies renewing targets in 2026 or 2027 can keep using V1.3.' },
  { id: 'ISO14064_2', group: 'Climate targets and carbon accounting', short: 'ISO 14064-2', name: 'ISO 14064-2 GHG projects', region: 'Global', kind: 'Method', note: 'Quantifying and reporting emission reductions and removals from a project against its baseline.' },
  { id: 'ISO14064_3', group: 'Climate targets and carbon accounting', short: 'ISO 14064-3', name: 'ISO 14064-3 Validation and verification of GHG statements', region: 'Global', kind: 'Assurance', note: 'How an independent body validates or verifies a GHG inventory or project claim.' },
  { id: 'ISO14068', group: 'Climate targets and carbon accounting', short: 'ISO 14068-1', name: 'ISO 14068-1 Carbon neutrality', region: 'Global', kind: 'Claims', note: 'Requirements for carbon neutrality claims (reduce first, then offset residual emissions); the successor to PAS 2060.' },
  { id: 'PCAF', group: 'Investors, finance and ratings', short: 'PCAF', name: 'PCAF Global GHG Accounting and Reporting Standard', region: 'Global', kind: 'Method (financial sector)', note: 'Financed, facilitated and insured emissions (Scope 3 Category 15) for banks, investors and insurers.' },
  { id: 'TPT', group: 'Climate targets and carbon accounting', short: 'TPT', name: 'Transition Plan Taskforce disclosure framework', region: 'Global (ISSB)', kind: 'Framework', note: 'How to disclose a credible climate transition plan; its materials are now held by the IFRS Foundation to support IFRS S2.' },
  { id: 'UK_SRS', group: 'Jurisdictions', short: 'UK SRS', name: 'UK Sustainability Reporting Standards (UK SRS S1 and S2)', region: 'United Kingdom', kind: 'Voluntary (mandatory use proposed)', note: 'The UK versions of IFRS S1 and S2, issued 25 February 2026 for voluntary use; the FCA has proposed making UK SRS S2 mandatory for listed companies.' },
  { id: 'CSDS', group: 'Jurisdictions', short: 'CSDS', name: 'Canadian Sustainability Disclosure Standards (CSDS 1 and 2)', region: 'Canada', kind: 'Voluntary', note: 'Based on IFRS S1 and S2 with longer transition relief; voluntary unless required by securities regulators.' },
  { id: 'SSBJ', group: 'Jurisdictions', short: 'SSBJ', name: 'SSBJ Sustainability Disclosure Standards', region: 'Japan', kind: 'Mandatory (listed, phased)', note: 'Japan\'s ISSB-based standards; the FSA has mandated them for listed companies, phased in by market capitalisation.' },
  { id: 'CN_CSDS', group: 'Jurisdictions', short: 'China CSDS', name: 'China Corporate Sustainability Disclosure Standards and stock exchange guidelines', region: 'China', kind: 'Mandatory (large listed) and developing', note: 'The Ministry of Finance basic standard (2024) and the Shanghai, Shenzhen and Beijing exchange guidelines for large listed companies.' },
  { id: 'HKEX', group: 'Jurisdictions', short: 'HKEX', name: 'HKEX ESG Code and climate requirements', region: 'Hong Kong', kind: 'Mandatory (listed)', note: 'ESG reporting for listed issuers, with ISSB-aligned climate disclosures phased in from 2025.' },
  { id: 'BRSR', group: 'Jurisdictions', short: 'BRSR', name: 'SEBI Business Responsibility and Sustainability Report (BRSR, BRSR Core)', region: 'India', kind: 'Mandatory (top listed)', note: 'For the largest listed companies, with assurance of BRSR Core indicators phased in along the value chain.' },
  { id: 'OJK', group: 'Jurisdictions', short: 'OJK', name: 'OJK Sustainability Report (POJK 51/2017)', region: 'Indonesia', kind: 'Mandatory (listed and financial)', note: 'Sustainability reports for financial services institutions, issuers and public companies.' },
  { id: 'TH_SEC', group: 'Jurisdictions', short: 'Thai SEC', name: 'Thai SEC One Report (Form 56-1) sustainability section', region: 'Thailand', kind: 'Mandatory (listed)', note: 'ESG and GHG disclosures in the annual One Report of listed companies.' },
  { id: 'CA_SB253', group: 'Jurisdictions', short: 'California', name: 'California SB 253 and SB 261', region: 'United States (California)', kind: 'Mandatory (revenue thresholds)', note: 'SB 253: Scope 1 and 2 from 2026 and Scope 3 from 2027 for companies over US$1 billion revenue doing business in California. SB 261 (climate risk, over US$500 million) is paused by the Ninth Circuit and voluntary for now.' },
  { id: 'EU_TAX', group: 'Jurisdictions', short: 'EU Taxonomy', name: 'EU Taxonomy Regulation (Article 8 KPIs)', region: 'European Union', kind: 'Mandatory (CSRD scope)', note: 'Share of turnover, CapEx and OpEx aligned with the taxonomy\'s technical screening criteria; simplified under the Omnibus.' },
  { id: 'VSME', group: 'Impact reporting', short: 'VSME', name: 'EFRAG Voluntary Sustainability Reporting Standard for SMEs (VSME)', region: 'European Union', kind: 'Voluntary (SMEs)', note: 'A short standard for small and medium-sized companies, often used to answer customers\' and banks\' ESG questions.' },
  { id: 'IR', group: 'Impact reporting', short: '<IR>', name: 'Integrated Reporting Framework', region: 'Global (IFRS Foundation)', kind: 'Framework', note: 'How the organisation creates value over time across six capitals; now part of the IFRS Foundation.' },
  { id: 'UNGC', group: 'Human rights and supply chain', short: 'UN Global Compact', name: 'UN Global Compact Ten Principles', region: 'Global', kind: 'Commitment', note: 'Human rights, labour, environment and anti-corruption, with an annual Communication on Progress.' },
  { id: 'UNGP', group: 'Human rights and supply chain', short: 'UNGPs / OECD', name: 'UN Guiding Principles on Business and Human Rights and OECD Guidelines for Multinational Enterprises', region: 'Global', kind: 'Due diligence', note: 'Human rights and responsible business due diligence across operations and the value chain.' },
  { id: 'AU_MSA', group: 'Human rights and supply chain', short: 'Modern Slavery Act', name: 'Australian Modern Slavery Act 2018 statements', region: 'Australia', kind: 'Mandatory (revenue over A$100 million)', note: 'Annual statement on modern slavery risks in operations and supply chains, and the actions taken.' },
  { id: 'ISO20400', group: 'Human rights and supply chain', short: 'ISO 20400', name: 'ISO 20400 Sustainable procurement', region: 'Global', kind: 'Guidance', note: 'Building sustainability into purchasing policy, process and supplier engagement.' },
  { id: 'ISO26000', group: 'Human rights and supply chain', short: 'ISO 26000', name: 'ISO 26000 Social responsibility', region: 'Global', kind: 'Guidance', note: 'Guidance on the seven core subjects of social responsibility.' },
  { id: 'ISO14001', group: 'Management systems (ISO)', short: 'ISO 14001', name: 'ISO 14001 Environmental management systems', region: 'Global', kind: 'Certification', note: 'A certified system for managing environmental aspects, compliance and improvement.' },
  { id: 'ISO50001', group: 'Management systems (ISO)', short: 'ISO 50001', name: 'ISO 50001 Energy management systems', region: 'Global', kind: 'Certification', note: 'A certified system for measuring and improving energy performance.' },
  { id: 'ISO45001', group: 'Management systems (ISO)', short: 'ISO 45001', name: 'ISO 45001 Occupational health and safety', region: 'Global', kind: 'Certification', note: 'A certified system for managing work health and safety.' },
  { id: 'TNFD_GRI101', group: 'Nature and biodiversity', short: 'GRI 101', name: 'GRI 101 Biodiversity 2024', region: 'Global', kind: 'Voluntary', note: 'The GRI topic standard for biodiversity impacts across the supply chain, in effect from 2026.' },
  { id: 'SBTN', group: 'Nature and biodiversity', short: 'SBTN', name: 'Science Based Targets Network (SBTN) targets for nature', region: 'Global', kind: 'Target validation (voluntary)', note: 'Science-based targets for freshwater and land, alongside SBTi climate targets.' },
  { id: 'P5', group: 'Projects, buildings and infrastructure', short: 'PMI GPM P5', name: 'PMI GPM P5 Standard for Sustainability in Project Management', region: 'Global (PMI and GPM)', kind: 'Project standard', note: 'Sustainability across people, planet and prosperity, and the project\'s process and product; version 4.0 (April 2026) aligns with the PMBOK Guide, Eighth Edition, and uses a 1 to 5 impact scoring model.' },
  { id: 'PAS2080', group: 'Projects, buildings and infrastructure', short: 'PAS 2080', name: 'PAS 2080 Carbon management in buildings and infrastructure', region: 'Global (BSI)', kind: 'Specification', note: 'Whole-life carbon management across the value chain of buildings and infrastructure projects.' },
  { id: 'ISC_IS', group: 'Projects, buildings and infrastructure', short: 'IS Rating', name: 'ISC Infrastructure Sustainability (IS) Rating', region: 'Australia and New Zealand', kind: 'Rating', note: 'Sustainability rating for infrastructure planning, design, construction and operation.' },
  { id: 'GREENSTAR', group: 'Projects, buildings and infrastructure', short: 'Green Star', name: 'Green Star (Green Building Council of Australia)', region: 'Australia', kind: 'Rating', note: 'Environmental rating for buildings, fit-outs and communities.' },
  { id: 'NABERS', group: 'Projects, buildings and infrastructure', short: 'NABERS', name: 'NABERS energy, water, waste and embodied carbon ratings', region: 'Australia and New Zealand', kind: 'Rating', note: 'Measured operational performance of buildings.' },
  { id: 'LEED', group: 'Projects, buildings and infrastructure', short: 'LEED / BREEAM', name: 'LEED and BREEAM green building certification', region: 'Global', kind: 'Rating', note: 'The US Green Building Council and BRE building certification schemes.' },
  { id: 'ENVISION', group: 'Projects, buildings and infrastructure', short: 'Envision', name: 'Envision (Institute for Sustainable Infrastructure)', region: 'Global (US-based)', kind: 'Rating', note: 'Sustainability framework and verification for infrastructure projects.' },
  { id: 'IFC_PS', group: 'Projects, buildings and infrastructure', short: 'IFC PS', name: 'IFC Performance Standards on Environmental and Social Sustainability', region: 'Global', kind: 'Lender requirement', note: 'Eight standards for managing environmental and social risk in projects financed by IFC and others.' },
  { id: 'EQUATOR', group: 'Investors, finance and ratings', short: 'Equator Principles', name: 'Equator Principles (EP4)', region: 'Global', kind: 'Lender framework', note: 'Environmental and social risk management for project finance, applying the IFC Performance Standards.' },
  { id: 'GRESB', group: 'Investors, finance and ratings', short: 'GRESB', name: 'GRESB Real Estate and Infrastructure Assessments', region: 'Global', kind: 'Investor benchmark', note: 'Annual ESG benchmark of real asset portfolios and developments for investors.' },
  { id: 'ECOVADIS', group: 'Investors, finance and ratings', short: 'EcoVadis', name: 'EcoVadis sustainability rating', region: 'Global', kind: 'Rating', note: 'A third-party rating of how well the company manages sustainability (a rating, not an assurance of its figures), mostly asked for by customers of their suppliers. Four themes (environment, labour and human rights, ethics, sustainable procurement) and 21 criteria, each scored on 7 management indicators: policies, endorsements, measures, certifications, coverage, reporting and 360° watch. Built on ISO 26000, the UN Global Compact, GRI and the ILO conventions, and mapped to ESRS, ISSB and the EFRAG VSME. Medals by percentile (Platinum top 1%); a scorecard is valid for 12 months; from January 2027 medal thresholds differ by company size.' },
  { id: 'BCORP', group: 'Investors, finance and ratings', short: 'B Corp', name: 'B Corp Certification (B Lab)', region: 'Global', kind: 'Certification', note: 'Whole-company certification of social and environmental performance, accountability and transparency.' },
  { id: 'WEF_SCM', group: 'Investors, finance and ratings', short: 'WEF metrics', name: 'WEF Stakeholder Capitalism Metrics', region: 'Global', kind: 'Metrics set', note: 'Common metrics across principles of governance, planet, people and prosperity.' },
  { id: 'ISSA5000', group: 'Assurance', short: 'ISSA 5000', name: 'ISSA 5000 General Requirements for Sustainability Assurance Engagements (IAASB)', region: 'Global', kind: 'Assurance standard', note: 'The international standard for limited and reasonable assurance of sustainability information.' },
  ...GOV_STANDARDS   // ⚖️ national corporate governance codes (govcodes.mjs)
];
const STD_IDS = new Set(STANDARDS.map((s) => s.id));

/* ---------------- 🧾 the data the user enters (one schema for the forms, the checks and the AI) ---------------- */
export const INDUSTRY_GROUPS = [
  ['Extractives & Minerals', ['Mining & Metals', 'Coal Operations', 'Oil & Gas: Exploration & Production', 'Oil & Gas: Midstream & Pipelines', 'Oil & Gas: Refining & Marketing', 'Oil & Gas: Services', 'Construction Materials & Cement', 'Quarrying & Aggregates']],
  ['Materials & Chemicals', ['Steel Manufacturing', 'Aluminium & Non-ferrous Metals', 'Petrochemicals', 'Chemicals', 'Fertilisers & Agricultural Chemicals', 'Plastics & Rubber Products', 'Glass & Ceramics', 'Containers & Packaging', 'Pulp & Paper Products', 'Forestry & Timber']],
  ['Energy & Utilities', ['Energy & Utilities', 'Electric Utilities & Power Generation', 'Gas Utilities & Distribution', 'Water Utilities & Services', 'Waste Management & Recycling', 'Solar Energy', 'Wind Energy', 'Hydro & Geothermal', 'Biofuels & Bioenergy', 'Hydrogen & Fuel Cells', 'Oil & Gas Downstream Retail (fuel stations)']],
  ['Manufacturing & Industrials', ['Manufacturing', 'Industrial Machinery & Equipment', 'Electrical & Electronic Equipment', 'Automotive & Auto Parts', 'Electric Vehicles & Batteries', 'Shipbuilding & Marine Equipment', 'Aviation & Aerospace', 'Defence & Security Equipment', 'Semiconductors', 'Textiles & Apparel Manufacturing', 'Furniture & Building Products', 'Printing & Publishing']],
  ['Food, Beverage & Agriculture', ['Agriculture & Farming', 'Livestock & Meat Processing', 'Dairy', 'Fisheries & Aquaculture', 'Palm Oil & Plantations', 'Food Processing & Manufacturing', 'Beverages (non-alcoholic)', 'Alcoholic Beverages', 'Tobacco', 'Food Retail & Distribution', 'Restaurants & Food Service']],
  ['Transport & Logistics', ['Logistics & Warehousing', 'Transportation Services', 'Road Freight & Trucking', 'Rail Transport', 'Shipping & Marine Transport', 'Ports & Terminals', 'Airlines', 'Airports', 'Courier & Last-mile Delivery', 'Public Transport & Passenger Services', 'Car Rental & Leasing']],
  ['Infrastructure & Real Estate', ['Construction & Engineering', 'Infrastructure Development', 'Engineering & Design Services', 'Real Estate & Facilities', 'Real Estate Development', 'Property Management & REITs', 'Facilities Management & Maintenance', 'Data Centres', 'Telecommunications Towers & Networks']],
  ['Technology & Communications', ['IT & Software Services', 'Software & Cloud (SaaS)', 'Hardware & Devices', 'Telecommunications', 'Internet & Digital Media', 'Media & Entertainment', 'E-commerce & Online Marketplaces', 'Fintech & Digital Payments', 'Cyber Security Services']],
  ['Consumer Goods & Retail', ['Retail & Wholesale', 'Supermarkets & Grocery', 'Department & Specialty Stores', 'Apparel, Footwear & Accessories', 'Household & Personal Products', 'Toys & Sporting Goods', 'Consumer Electronics Retail', 'Luxury Goods & Jewellery', 'Cosmetics & Beauty']],
  ['Services', ['Sustainability Consulting', 'Management Consulting', 'Professional Services (Legal, Accounting)', 'Engineering & Technical Consulting', 'Marketing & Advertising', 'Staffing & Recruitment', 'Security Services', 'Cleaning & Facility Services', 'Hospitality & Tourism', 'Hotels & Resorts', 'Travel & Tour Operators', 'Casinos & Gaming', 'Events & Exhibitions', 'Sports, Fitness & Recreation']],
  ['Health & Life Sciences', ['Healthcare Services', 'Hospitals & Clinics', 'Pharmaceuticals', 'Biotechnology', 'Medical Devices & Equipment', 'Aged Care & Disability Services', 'Health Insurance', 'Laboratories & Diagnostics']],
  ['Financial Services', ['Financial Services', 'Commercial Banking', 'Investment Banking & Brokerage', 'Asset Management & Custody', 'Insurance', 'Islamic Finance', 'Superannuation & Pension Funds', 'Real Estate Finance & Mortgages']],
  ['Public Sector & Not-for-profit', ['Government & Public Sector', 'Local Government & Councils', 'Defence', 'Education & Training', 'Universities & Research', 'Schools', 'Not-for-profit & Charities', 'International Development & NGOs', 'Religious & Community Organisations']],
  ['Other', ['Conglomerate / Diversified Holdings', 'Other']]];
export const INDUSTRIES = INDUSTRY_GROUPS.flatMap((g) => g[1]);
const YN = ['Yes', 'No'], PARTIAL = ['Yes', 'Partly', 'No'], CERT = ['Certified', 'Working towards it', 'No', 'Not applicable'];
// [key, label, type, unit/options, hint] — type: n number, p percent, t text, l long text, s select, y yes/no, d date
export const SECTIONS = [
  { id: 'org', g: 'rep', title: 'Organisation and report', fields: [
    ['name', 'Organisation name', 't'], ['reg', 'Registration number', 't'], ['industry', 'Industry sector', 's', INDUSTRIES], ['country', 'Main country of operation', 't'],
    ['year', 'Reporting year', 't', null, 'e.g. FY2026'], ['from', 'Period start', 'd'], ['to', 'Period end', 'd'], ['currency', 'Currency', 's', CURRENCIES],
    ['revenue', 'Revenue (millions)', 'n', 'M', 'For emissions intensity'], ['employees', 'Employees (headcount)', 'n'], ['sizeBand', 'Size band', 's', ['Auto (from the data)', 'Micro', 'Small', 'Medium', 'Large'], 'Sets the reporting pathway: small companies are scored on what fits their size (VSME, SEDG)'], ['listing', 'Listing', 's', ['Not listed', 'ASX', 'Bursa Malaysia Main Market', 'Bursa Malaysia ACE Market', 'SGX', 'NZX', 'EU regulated market', 'Other']], ['nsrfGroup', 'NSRF group (Malaysia)', 's', NSRF_GROUPS, 'Decides when the ISSB standards apply under the National Sustainability Reporting Framework, and which transition reliefs are open'], ['nsrfRelief', 'NSRF transition reliefs used', 'l', '', 'For example: climate only for the first two years; Scope 3 from the third year; data from the last reporting period'],
    ['auEntity', 'Entity type (Australia)', 's', ASRS.ENTITY_TYPES, 'Who lodges a financial report under Chapter 2M decides who must prepare a sustainability report'], ['auAssets', 'Consolidated gross assets (AUD millions, year end)', 'n', 'M', 'For the two-of-three size test'], ['auNger', 'NGER reporter?', 's', ASRS.NGER, 'NGER reporters are in Group 1 (at or above the publication threshold) or Group 2'], ['auAum', 'Assets of the scheme or fund (AUD millions)', 'n', 'M', 'Registered schemes, super funds and retail CCIVs with $5 billion or more are in Group 2'],
    ['auGroup', 'ASRS group (Australia)', 's', ASRS.GROUP_CHOICES, 'Auto works it out from the data; choose a group only to override it'], ['auNoMaterial', 'Group 3: material climate risks or opportunities?', 's', ['No: it has material climate risks or opportunities', 'Yes: no material climate-related financial risks or opportunities (s296B)'], 'A Group 3 entity with none may state that, and how it decided, instead of the full climate statements'], ['auNoMaterialWhy', 'How it decided it has none (s296B)', 'l', '', 'The assessment: risks and opportunities considered, how materiality was judged (AASB S2), who reviewed it, and the records kept'],
    ['auDirectors', 'Directors signing the declaration', 'l', '', 'One a line'], ['auDeclResolution', 'Board resolution (reference)', 't'], ['auDeclDate', 'Declaration date', 'd'], ['auDeclStatus', 'Directors\' declaration', 's', ['Not started', 'Draft ready for the board', 'Signed by the directors']],
    ['boundary', 'Consolidation approach', 's', ['Operational control', 'Financial control', 'Equity share']], ['entities', 'Entities and sites included', 'l'], ['assurance', 'External assurance', 's', ['None yet', 'Limited assurance', 'Reasonable assurance']],
    ['assureStatus', 'Assurance status', 's', ['Not started', 'Planned (provider to be appointed)', 'Under way', 'Completed (statement issued)']], ['assurer', 'Assurance provider', 't'], ['euTaxTurnElig', 'EU Taxonomy: eligible turnover', 'p', null, 'Share of turnover from activities the EU Taxonomy covers'], ['euTaxTurnAlign', 'EU Taxonomy: aligned turnover', 'p', null, 'Share that also meets the technical screening criteria, does no significant harm and meets the minimum safeguards'],
    ['euTaxCapex', 'Total CapEx (millions)', 'n', 'M', 'Additions to tangible and intangible assets in the year'], ['euTaxCapexElig', 'EU Taxonomy: eligible CapEx', 'p'], ['euTaxCapexAlign', 'EU Taxonomy: aligned CapEx', 'p'],
    ['euTaxOpex', 'Taxonomy OpEx (millions)', 'n', 'M', 'Research and development, building renovation, short-term leases, maintenance and repair'], ['euTaxOpexMat', 'Is OpEx material to the business model?', 's', ['Material', 'Not material (exempt from the assessment)']], ['euTaxOpexElig', 'EU Taxonomy: eligible OpEx', 'p'], ['euTaxOpexAlign', 'EU Taxonomy: aligned OpEx', 'p'],
    ['euTaxThreshold', 'EU Taxonomy materiality threshold', 's', ['Applied (activities under 10% not assessed)', 'Not applied'], 'Delegated Regulation (EU) 2026/73'], ['euTaxActs', 'EU Taxonomy activities (one per line: activity · objective · eligible or aligned)', 'l', '', 'e.g. 7.7 Acquisition and ownership of buildings · climate change mitigation · eligible'], ['euTaxNote', 'EU Taxonomy notes (basis, exclusions, discontinued operations)', 'l'],
    ['contact', 'Contact person', 't', null, 'Added to the stakeholder list as the Sponsor'], ['contactRole', 'Contact job title', 't'], ['contactEmail', 'Contact email', 't'], ['contactPhone', 'Contact phone', 't'], ['phone', 'Main phone', 't'], ['website', 'Website', 't'], ['address', 'Address', 'l', null, 'For the contact panel on the disclaimer page'], ['tagline', 'Tagline', 't', null, 'A short line for the back cover'], ['about', 'What the organisation does', 'l', null, 'Two or three sentences: products, services, markets']] },
  { id: 'carbon', g: 'env', title: 'Scope 1 and 2 emissions', fields: [
    ['fromVault', 'Scope 1 and 2 inputs from', 's', ['Data by month', 'Typed on this card'], 'Data by month: the fuels and electricity follow the vault\'s months (bills, imports, sites) whenever it has months for this period'], ['fset', 'Emission factor set', 's', null, 'Fills the factors below; check them against the current official set'],
    ['diesel', 'Diesel', 'n', 'L'], ['petrol', 'Petrol', 'n', 'L'], ['jet', 'Jet fuel', 'n', 'L'], ['lpg', 'LPG', 'n', 'L'], ['gas', 'Natural gas', 'n', 'GJ'], ['refrig', 'Refrigerant top-up', 'n', 'kg'], ['refGwp', 'Refrigerant GWP', 'n', 'kgCO2e/kg', 'R-410A is 1,924 (AR5) or 2,256 (AR6)'],
    ['elec', 'Electricity bought', 'n', 'MWh'], ['green', 'Of which renewable (contracts, certificates)', 'n', 'MWh', 'For market-based Scope 2'], ['solarExport', 'Solar exported to the grid', 'n', 'MWh', 'Your own solar sent to the grid, for the record: it is not renewable bought and does not reduce Scope 2'], ['elecOther', 'Electricity bought at other sites, states or countries (one per line: place · MWh · of which renewable MWh, and optionally · your grid factor in kgCO2e/kWh)', 'l', '', 'Included in Electricity bought; each line uses its own state\'s or country\'s grid factor (Hobart, Tasmania: 0.20), or the factor you add as a fourth value'],
    ['fDiesel', 'Factor: diesel', 'n', 'kgCO2e/L'], ['fPetrol', 'Factor: petrol', 'n', 'kgCO2e/L'], ['fJet', 'Factor: jet fuel', 'n', 'kgCO2e/L'], ['fLpg', 'Factor: LPG', 'n', 'kgCO2e/L'], ['fGas', 'Factor: natural gas', 'n', 'kgCO2e/GJ'], ['fElec', 'Factor: grid electricity', 'n', 'kgCO2e/kWh'],
    ['baseYear', 'Base year', 't'], ['baseT', 'Base-year emissions, Scope 1 and 2 (location-based)', 'n', 'tCO2e'], ['baseTMkt', 'Base-year emissions, Scope 1 and 2 (market-based)', 'n', 'tCO2e', 'The base year on the market-based method, counting the renewable electricity bought in that year. Without it, no market-based change can be given'], ['baseBasis', 'Base year and target basis', 's', ['Location-based', 'Market-based']]] },
  { id: 'scope3', g: 'env', title: 'Scope 3 value chain', fields: [
    ['purch', 'Cat 1 Purchased goods and services (spend)', 'n', 'k$'], ['supplierT', 'Cat 1 Purchased goods: suppliers\' own figures (your share)', 'n', 'tCO2e'], ['freight', 'Cat 4 Freight', 'n', 'tonne-km'], ['landfill', 'Cat 5 Waste to landfill', 'n', 't'], ['recycled', 'Cat 5 Waste recycled', 'n', 't'],
    ['air', 'Cat 6 Business travel: flights', 'n', 'passenger-km'], ['car', 'Cat 6 Business travel: car', 'n', 'km'], ['hotel', 'Cat 6 Business travel: hotel nights', 'n', 'nights'], ['commute', 'Cat 7 Employee commuting', 'n', 'km'], ['capex', 'Cat 2 Capital goods (spend)', 'n', 'k$', 'Money spent on equipment, buildings and other capital goods in the year; estimated with the purchases factor'], ['cat3', 'Cat 3 Fuel- and energy-related activities', 's', ['Estimate it', 'Not included'], 'Estimated from your fuels and electricity: the upstream (well-to-tank) emissions of fuels and the electricity lost in transmission'], ['tdLoss', 'Grid transmission and distribution losses', 'p', null, 'Used for Cat 3; 6% if left blank'], ['water', 'Water supplied and treated', 'n', 'm3'], ['excluded', 'Scope 3 categories not reported, and why (one per line: Cat 2 · reason)', 'l', '', 'Every category of the 15 not measured needs a reason (not relevant, not material, no data yet)'],
    ['fPurch', 'Factor: purchases', 'n', 'tCO2e/k$'], ['fFreight', 'Factor: freight', 'n', 'kgCO2e/t-km'], ['fLandfill', 'Factor: landfill', 'n', 'tCO2e/t'], ['fRecycled', 'Factor: recycling', 'n', 'tCO2e/t'], ['fAir', 'Factor: flights', 'n', 'kgCO2e/p-km'], ['fCar', 'Factor: car', 'n', 'kgCO2e/km'], ['fHotel', 'Factor: hotel night', 'n', 'kgCO2e/night'], ['fCommute', 'Factor: commuting', 'n', 'kgCO2e/km'], ['fWater', 'Factor: water', 'n', 'kgCO2e/m3']] },
  { id: 'resources', g: 'env', title: 'Energy, water and waste', fields: [
    ['energyMWh', 'Total energy used (all sources)', 'n', 'MWh', 'Leave blank to work it out from fuels and electricity'], ['renewPct', 'Renewable share of energy', 'p'], ['waterWd', 'Water withdrawn', 'n', 'm3'], ['waterStress', 'Sites in water-stressed areas', 'y', YN],
    ['wasteT', 'Total waste generated', 'n', 't'], ['hazT', 'Of which hazardous', 'n', 't'], ['divertPct', 'Waste diverted from landfill', 'p'], ['recyclePct', 'Waste sent for recycling', 'p', null, 'Share of all waste by mass (VS B7)'], ['reusePct', 'Waste prepared for reuse', 'p', null, 'Share of all waste by mass (VS B7)'], ['iso14001', 'ISO 14001 environmental management', 's', ['Certified', 'Working towards it', 'No']],
    ['envFines', 'Environmental fines and breaches (count)', 'n'], ['biodiv', 'Sites in or near protected or high-biodiversity areas', 'y', YN]] },
  { id: 'climate', g: 'env', title: 'Climate risk and targets', fields: [
    ['tgtPct', 'Emissions reduction target', 'p', null, 'Scope 1 and 2, from the base year'], ['tgtYear', 'Target year', 't'], ['tgtS3Pct', 'Scope 3 reduction target', 'p', null, 'From the base year; needed for a science-based or net-zero target when Scope 3 is over 40% of the total'], ['tgtS3Year', 'Scope 3 target year', 't'], ['netZero', 'Net zero year', 't'], ['sbti', 'Science-based target', 's', ['Validated', 'Committed', 'No']],
    ['scenario', 'Climate scenario analysis', 's', PARTIAL], ['scenLowName', 'Lower-warming scenario (name)', 't', null, 'e.g. NGFS Net Zero 2050, IEA NZE'], ['scenLow', 'Lower-warming scenario: warming by 2100 (°C)', 'n', null, 'Australia requires one at 1.5°C'], ['scenHighName', 'Higher-warming scenario (name)', 't', null, 'e.g. NGFS Current Policies, IPCC SSP2-4.5'], ['scenHigh', 'Higher-warming scenario: warming by 2100 (°C)', 'n', null, 'Australia requires one well above 2°C: 2.5°C or more'], ['finEffects', 'Financial effects of climate risks and opportunities quantified', 's', PARTIAL, 'IFRS S2 asks for the current and anticipated effects on financial position, performance and cash flows'], ['transition', 'Transition plan', 's', PARTIAL], ['carbonPrice', 'Internal carbon price', 'n', '$/tCO2e'], ['boardClimate', 'Board oversees climate risk', 's', PARTIAL],
    ['climatePay', 'Climate targets in executive pay', 'y', YN], ['risks', 'Climate risks (one per line: risk · physical or transition · high/medium/low)', 'l'], ['opps', 'Climate opportunities (one per line)', 'l'], ['offsets', 'Carbon credits retired', 'n', 'tCO2e']] },
  { id: 'workforce', g: 'soc', title: 'Workforce, health and safety', fields: [
    ['fte', 'Total workforce', 'n', 'FTE'], ['under18', 'Under 18 years', 'n'], ['a18', '18 to 40 years', 'n'], ['a41', '41 to 55 years', 'n'], ['a55', 'Over 55 years', 'n'],
    ['women', 'Women in the workforce', 'n'], ['mgmt', 'People in management', 'n'], ['womenMgmt', 'Women in management', 'n'], ['hires', 'New hires in the year', 'n'], ['leavers', 'Leavers in the year', 'n'],
    ['injuries', 'Recordable injuries', 'n'], ['deaths', 'Fatalities', 'n'], ['ltifr', 'Lost time injury frequency rate (LTIFR)', 'n', 'per million hours'], ['hours', 'Hours worked', 'n', 'hours'],
    ['hsPolicy', 'Health and safety policy', 'y', YN], ['safetyTrain', 'Safety training completion', 'p'], ['trainHrs', 'Average training hours per employee', 'n', 'hours'], ['payGap', 'Gender pay gap', 'p'], ['bargain', 'Covered by collective agreements', 'p'],
    ['incidents', 'Fatalities and serious incidents: investigation and actions', 'l', null, 'For each one: what happened, the root cause the investigation found, the actions taken, who checks them and by when']] },
  { id: 'rights', g: 'soc', title: 'Human rights and labour', fields: [
    ['hrPolicy', 'Human rights policy (ILO aligned)', 'y', YN], ['antiDisc', 'Anti-discrimination and harassment policy', 'y', YN], ['sWhistle', 'Whistleblower channel for workers', 'y', YN], ['psycho', 'Fatigue and psychosocial risk management', 's', PARTIAL],
    ['childLabour', 'Child labour checks (ILO C138 and C182)', 'y', YN], ['modernSlavery', 'Modern slavery statement or due diligence', 'y', YN], ['livingWage', 'Living wage paid', 's', PARTIAL],
    ['indigPolicy', 'Indigenous peoples policy or plan (e.g. RAP)', 's', ['Yes', 'No', 'Not applicable']], ['indigPct', 'Indigenous participation in the workforce', 'p']] },
  { id: 'community', g: 'soc', title: 'Community, suppliers and customers', fields: [
    ['dei', 'Diversity, equity and inclusion program', 'y', YN], ['parental', 'Paid parental leave', 'y', YN], ['wellbeing', 'Wellbeing and mental health support', 'y', YN], ['invest', 'Community investment', 'n', '$'],
    ['volHrs', 'Volunteering hours', 'n', 'hours'], ['supCode', 'Supplier code of conduct (signed by key suppliers)', 'y', YN], ['susProc', 'Sustainable procurement policy', 'y', YN, 'How environmental and social criteria are used in choosing and managing suppliers'], ['supAudit', 'Key suppliers with social or ESG audits', 'p'], ['localPct', 'Spend with local suppliers', 'p'], ['divHires', 'Under-represented or veteran hires', 'n'],
    ['grievance', 'Grievance mechanism', 's', ['Formal and published', 'Basic', 'None']], ['privacyComplaints', 'Customer privacy complaints', 'n']] },
  { id: 'board', g: 'gov', title: 'Board and oversight', fields: [
    ['boardSize', 'Board size', 'n'], ['boardWomen', 'Women on the board', 'n'], ['indepPct', 'Independent directors', 'p'], ['chairSep', 'Chair and CEO are different people', 'y', YN],
    ['susCommittee', 'Board sustainability committee', 'y', YN], ['indepSus', 'Independent director on the sustainability committee', 'y', YN], ['boardTrain', 'Board ESG training in the year', 'y', YN], ['execEsg', 'ESG targets in executive pay', 'y', YN]] },
  { id: 'ethics', g: 'gov', title: 'Ethics, risk and compliance', fields: [
    ['code', 'Code of conduct published', 'y', YN], ['gWhistle', 'Whistleblower policy (board level)', 'y', YN], ['antiCorrupt', 'Anti-bribery and corruption policy', 'y', YN], ['antiComp', 'Fair competition (anti-trust) policy', 'y', YN], ['corruptCases', 'Confirmed corruption incidents', 'n'], ['convictions', 'Convictions for corruption or bribery', 'n', null, 'Court convictions in the year (VS B11); 0 if none'], ['corruptFines', 'Fines for corruption or bribery', 'n', 'currency', 'Total fines in the year, in the reporting currency (VS B11); 0 if none'], ['abcTrain', 'Staff trained on anti-corruption', 'p'],
    ['erm', 'Enterprise risk management covers ESG', 's', ['Integrated', 'Partly', 'No']], ['audit', 'Internal audit function', 'y', YN], ['cyber', 'Board oversight of cyber security', 'y', YN], ['privacy', 'Data privacy program', 's', ['Formal', 'Basic', 'None']], ['breaches', 'Data breaches reported', 'n'],
    ['tax', 'Tax transparency disclosure', 'y', YN], ['political', 'Political contributions disclosed', 'y', YN], ['stakeGriev', 'Stakeholder grievance mechanism', 'y', YN]] },
  { id: 'certs', g: 'gov', title: 'Certifications and systems', fields: [
    ['iso45001', 'ISO 45001 safety management', 'y', YN], ['iso27001', 'ISO 27001 information security', 'y', YN], ['iso9001', 'ISO 9001 quality management', 'y', YN], ['grc', 'GRC platform', 's', ['Deployed', 'Manual', 'None']],
    ['susReport', 'Sustainability report published last year', 'y', YN], ['ethicsAuditPct', 'Third-party ethics audits of suppliers', 'p'],
    ['iso50001', 'ISO 50001 energy management', 's', CERT], ['iso14064', 'Greenhouse gas inventory verified (ISO 14064-3)', 's', ['Verified', 'Working towards it', 'No']],
    ['iso37001', 'ISO 37001 anti-bribery management', 's', CERT], ['iso37301', 'ISO 37301 compliance management', 's', CERT],
    ['iso22301', 'ISO 22301 business continuity', 's', CERT], ['iso27701', 'ISO 27701 privacy information management', 's', CERT],
    ['iso42001', 'ISO 42001 AI management system', 's', CERT], ['soc2', 'SOC 2 or PCI DSS attestation', 's', CERT],
    ['sa8000', 'SA8000 social accountability', 's', CERT], ['bcorp', 'B Corp certification', 's', CERT],
    ['foodSafety', 'Food safety (ISO 22000, FSSC 22000 or HACCP)', 's', CERT], ['palm', 'Sustainable palm oil (RSPO, MSPO or ISPO)', 's', CERT],
    ['forest', 'Timber and paper chain of custody (FSC, PEFC or MTCS)', 's', CERT], ['greenBuilding', 'Green building rating (Green Star, GBI, Green Mark, LEED, Estidama, Mostadam)', 's', CERT],
    ['ecovadis', 'EcoVadis rating', 's', ['Platinum', 'Gold', 'Silver', 'Bronze', 'Committed', 'Not rated', 'Not applicable']], ['ecovadisScore', 'EcoVadis overall score', 'n', '/100', 'From the latest scorecard; theme scores below 30 make a company ineligible for a medal'],
    ['ecovadisDate', 'EcoVadis scorecard date', 'd', null, 'A scorecard, medal or badge is valid for 12 months from this date'], ['ungc', 'UN Global Compact participant', 'y', YN, 'An endorsement EcoVadis counts under its management indicators'], ['cdp', 'CDP climate score', 's', ['A', 'A-', 'B', 'B-', 'C', 'C-', 'D', 'D-', 'Not disclosed']],
    ['esgPlatform', 'ESG data and carbon accounting system', 's', ['Deployed', 'Manual', 'None']], ['ehsSystem', 'Health, safety and environment (EHS) software', 's', ['Deployed', 'Manual', 'None']],
    ['erpEsg', 'ERP or finance system captures ESG data', 's', PARTIAL], ['otherCerts', 'Other certifications and systems', 'l', null, 'One per line, with the certifying body and expiry date, e.g. ISO 13485 medical devices, BSI, expires 03/2028']] }
];
const FIELDS = {}; SECTIONS.forEach((s) => s.fields.forEach((f) => { FIELDS[s.id + '.' + f[0]] = { sec: s.id, k: f[0], label: f[1], t: f[2], opts: Array.isArray(f[3]) ? f[3] : null, unit: typeof f[3] === 'string' ? f[3] : '' }; }));
const PILLAR_OF = { org: 'org', carbon: 'env', scope3: 'env', resources: 'env', climate: 'env', workforce: 'soc', rights: 'soc', community: 'soc', board: 'gov', ethics: 'gov', certs: 'gov' };

// 🧭 materiality: the usual topics; each is rated for its impact on people and planet and its financial effect on the organisation (double materiality)
// 🎯 material topics: [key, label, pillar, what it covers, GRI, ESRS, other references]
export const TOPICS_FULL = [
  ['ghg', 'Climate change and GHG emissions', 'E', 'Scope 1, 2 and 3 emissions, reduction targets and the transition plan.', 'GRI 305', 'ESRS E1', 'IFRS S2 · AASB S2 · TCFD · CDP climate'],
  ['adapt', 'Physical climate risk and adaptation', 'E', 'Heat, flood, fire and storm exposure of sites, supply chains and people, and the plans to adapt.', 'GRI 201-2', 'ESRS E1', 'IFRS S2 · TCFD'],
  ['energy', 'Energy', 'E', 'Energy use, efficiency and the shift to renewable energy.', 'GRI 302', 'ESRS E1', 'SASB energy metrics'],
  ['water', 'Water and marine resources', 'E', 'Water withdrawal, discharge and quality, water stress, oceans.', 'GRI 303', 'ESRS E3', 'CDP water'],
  ['waste', 'Waste and circularity', 'E', 'Waste generated and diverted, product design for reuse and recycling.', 'GRI 306', 'ESRS E5', ''],
  ['materials', 'Materials, packaging and resource use', 'E', 'Raw materials, recycled content, packaging and resource efficiency.', 'GRI 301', 'ESRS E5', ''],
  ['biodiv', 'Biodiversity, land and ecosystems', 'E', 'Impacts on nature, land use, deforestation and sensitive areas.', 'GRI 101 / 304', 'ESRS E4', 'TNFD · CDP forests'],
  ['pollution', 'Pollution of air, water and soil', 'E', 'Emissions to air (NOx, SOx, particulates), spills, contamination.', 'GRI 305-7', 'ESRS E2', ''],
  ['chemicals', 'Hazardous substances and chemicals', 'E', 'Use, storage and disposal of hazardous materials and substances of concern.', 'GRI 306', 'ESRS E2', ''],
  ['safety', 'Occupational health and safety', 'S', 'Injuries, fatalities, critical risks, contractor safety and safety culture.', 'GRI 403', 'ESRS S1', 'ISO 45001'],
  ['wellbeing', 'Wellbeing and psychosocial safety', 'S', 'Mental health, fatigue, workload, bullying and harassment.', 'GRI 403-6', 'ESRS S1', 'ISO 45003'],
  ['people', 'Attracting, developing and keeping people', 'S', 'Hiring, turnover, training, careers and engagement.', 'GRI 401 / 404', 'ESRS S1', ''],
  ['labour', 'Fair work, pay and labour practices', 'S', 'Living wage, working hours, collective bargaining, secure work.', 'GRI 402 / 407', 'ESRS S1', ''],
  ['dei', 'Diversity, equity and inclusion', 'S', 'Gender and diversity at every level, equal pay, inclusion.', 'GRI 405 / 406', 'ESRS S1', 'WGEA (Australia)'],
  ['rights', 'Human rights and modern slavery', 'S', 'Forced and child labour, due diligence and remedy across operations and suppliers.', 'GRI 408 / 409 / 414', 'ESRS S1 / S2', 'Modern Slavery Acts · UNGPs'],
  ['supply', 'Responsible supply chain', 'S', 'Supplier ESG screening, audits, local and diverse suppliers.', 'GRI 204 / 308 / 414', 'ESRS S2 / G1', ''],
  ['community', 'Communities and social licence', 'S', 'Local impacts, community investment, engagement and grievances.', 'GRI 413', 'ESRS S3', ''],
  ['indigenous', 'Indigenous peoples and cultural heritage', 'S', 'Indigenous rights, participation, procurement and cultural heritage.', 'GRI 411', 'ESRS S3', 'RAP (Australia)'],
  ['customers', 'Customers, product quality and safety', 'S', 'Product and service safety, quality, responsible marketing and complaints.', 'GRI 416 / 417', 'ESRS S4', ''],
  ['access', 'Access, affordability and inclusion of customers', 'S', 'Fair access to products and services, vulnerable customers, financial inclusion.', '', 'ESRS S4', 'SASB access metrics'],
  ['ethics', 'Business ethics and anti-corruption', 'G', 'Bribery, fraud, conflicts of interest, whistleblowing and culture.', 'GRI 205', 'ESRS G1', 'UN Global Compact'],
  ['competition', 'Fair competition and lawful conduct', 'G', 'Anti-competitive behaviour, regulatory compliance and legal proceedings.', 'GRI 206 / 2-27', 'ESRS G1', ''],
  ['governance', 'Board governance and oversight', 'G', 'Board make-up and independence, oversight of sustainability, executive pay.', 'GRI 2-9 to 2-21', 'ESRS 2 / G1', 'ASX Corporate Governance Principles · MCCG'],
  ['risk', 'Risk management and resilience', 'G', 'Enterprise risk, business continuity and crisis response.', 'GRI 2-12 / 2-25', 'ESRS 2', 'ISO 31000'],
  ['cyber', 'Cyber security and data privacy', 'G', 'Information security, privacy, data breaches and resilience.', 'GRI 418', 'ESRS S4', 'ISO 27001 · SASB'],
  ['ai', 'Responsible technology and AI', 'G', 'Safe, fair and transparent use of AI and automation.', '', 'ESRS S4 (entity-specific)', 'ISO 42001'],
  ['tax', 'Tax transparency', 'G', 'Tax strategy, country-by-country reporting and contributions.', 'GRI 207', '', 'Voluntary Tax Transparency Code'],
  ['policy', 'Public policy and political engagement', 'G', 'Lobbying, political contributions and industry association alignment.', 'GRI 415', 'ESRS G1', ''],
  ['economic', 'Economic performance and value distributed', 'G', 'Revenue, wages, taxes, local economic contribution.', 'GRI 201 / 203', '', '']];
export const TOPICS = TOPICS_FULL.map((t) => t.slice(0, 3));
export const IRO_KINDS = ['Negative, actual', 'Negative, potential', 'Positive, actual', 'Positive, potential', 'Financial risk', 'Financial opportunity'];
export const HORIZONS = ['Short (under 1 year)', 'Medium (1 to 5 years)', 'Long (over 5 years)'];
// topics usually material by sector (a starting point to check, not a rating)
const SECT = { heavy: ['ghg', 'energy', 'water', 'pollution', 'chemicals', 'biodiv', 'safety', 'wellbeing', 'community', 'indigenous', 'adapt', 'ethics'], transport: ['ghg', 'energy', 'pollution', 'safety', 'wellbeing', 'labour', 'people', 'supply', 'adapt', 'customers'],
  build: ['ghg', 'safety', 'wellbeing', 'materials', 'waste', 'biodiv', 'community', 'indigenous', 'rights', 'supply', 'labour'], make: ['ghg', 'energy', 'materials', 'waste', 'pollution', 'chemicals', 'water', 'safety', 'rights', 'supply', 'customers'],
  services: ['people', 'dei', 'wellbeing', 'ethics', 'cyber', 'ai', 'ghg', 'governance', 'community'], tech: ['energy', 'ghg', 'cyber', 'ai', 'customers', 'people', 'dei', 'supply', 'waste', 'access'] };
const SP = { energyU: ['ghg', 'energy', 'adapt', 'water', 'biodiv', 'safety', 'access', 'community', 'cyber', 'policy'], agri: ['ghg', 'water', 'biodiv', 'pollution', 'chemicals', 'rights', 'labour', 'supply', 'customers', 'adapt'], avia: ['ghg', 'energy', 'pollution', 'safety', 'customers', 'people', 'adapt', 'policy', 'supply'], realestate: ['ghg', 'energy', 'adapt', 'water', 'materials', 'community', 'customers', 'safety', 'governance'], hosp: ['ghg', 'energy', 'water', 'waste', 'labour', 'wellbeing', 'community', 'customers', 'supply', 'rights'], retail: ['supply', 'rights', 'materials', 'waste', 'ghg', 'customers', 'people', 'labour', 'access'], health: ['customers', 'access', 'safety', 'wellbeing', 'cyber', 'waste', 'chemicals', 'ethics', 'people'], edu: ['people', 'wellbeing', 'dei', 'access', 'cyber', 'community', 'ghg', 'governance'], finance: ['ghg', 'access', 'customers', 'cyber', 'ethics', 'governance', 'risk', 'dei', 'ai', 'policy'], gov: ['ghg', 'adapt', 'access', 'community', 'indigenous', 'ethics', 'cyber', 'ai', 'people', 'economic'], water: ['water', 'energy', 'ghg', 'adapt', 'biodiv', 'pollution', 'access', 'community', 'safety', 'customers'], waste: ['waste', 'ghg', 'pollution', 'chemicals', 'safety', 'community', 'materials', 'labour', 'policy'], renew: ['ghg', 'biodiv', 'community', 'indigenous', 'materials', 'supply', 'rights', 'safety', 'adapt', 'policy'], food: ['ghg', 'water', 'supply', 'rights', 'customers', 'waste', 'materials', 'biodiv', 'safety', 'labour'] };
// every industry has a starting set (extra topics are added once, see uniqSect)
export const SECTOR_TOPICS = Object.fromEntries(Object.entries({
  // Extractives & Minerals
  'Mining & Metals': SECT.heavy, 'Coal Operations': [...SECT.heavy, 'policy'], 'Oil & Gas: Exploration & Production': [...SECT.heavy, 'policy'], 'Oil & Gas: Midstream & Pipelines': [...SECT.heavy, 'policy'], 'Oil & Gas: Refining & Marketing': [...SECT.heavy, 'policy'], 'Oil & Gas: Services': SECT.heavy, 'Construction Materials & Cement': [...SECT.heavy, 'materials'], 'Quarrying & Aggregates': SECT.heavy,
  // Materials & Chemicals
  'Steel Manufacturing': [...SECT.heavy, 'materials'], 'Aluminium & Non-ferrous Metals': [...SECT.heavy, 'materials'], 'Petrochemicals': [...SECT.heavy, 'policy'], 'Chemicals': [...SECT.heavy, 'customers'], 'Fertilisers & Agricultural Chemicals': [...SECT.heavy, 'supply'], 'Plastics & Rubber Products': SECT.make, 'Glass & Ceramics': SECT.make, 'Containers & Packaging': SECT.make, 'Pulp & Paper Products': [...SECT.heavy, 'materials'], 'Forestry & Timber': SP.agri,
  // Energy & Utilities
  'Energy & Utilities': SP.energyU, 'Electric Utilities & Power Generation': SP.energyU, 'Gas Utilities & Distribution': SP.energyU, 'Water Utilities & Services': SP.water, 'Waste Management & Recycling': SP.waste, 'Solar Energy': SP.renew, 'Wind Energy': SP.renew, 'Hydro & Geothermal': SP.renew, 'Biofuels & Bioenergy': [...SP.renew, ...SP.agri], 'Hydrogen & Fuel Cells': SP.renew, 'Oil & Gas Downstream Retail (fuel stations)': [...SECT.transport, 'customers'],
  // Manufacturing & Industrials
  'Manufacturing': SECT.make, 'Industrial Machinery & Equipment': SECT.make, 'Electrical & Electronic Equipment': [...SECT.make, ...SECT.tech], 'Automotive & Auto Parts': [...SECT.make, 'customers'], 'Electric Vehicles & Batteries': [...SECT.make, 'supply'], 'Shipbuilding & Marine Equipment': SECT.make, 'Aviation & Aerospace': SP.avia, 'Defence & Security Equipment': [...SECT.make, 'ethics'], 'Semiconductors': [...SECT.make, ...SECT.tech], 'Textiles & Apparel Manufacturing': [...SECT.make, 'labour'], 'Furniture & Building Products': SECT.make, 'Printing & Publishing': SECT.make,
  // Food, Beverage & Agriculture
  'Agriculture & Farming': SP.agri, 'Livestock & Meat Processing': SP.agri, 'Dairy': SP.agri, 'Fisheries & Aquaculture': SP.agri, 'Palm Oil & Plantations': [...SP.agri, 'indigenous'], 'Food Processing & Manufacturing': SP.food, 'Beverages (non-alcoholic)': SP.food, 'Alcoholic Beverages': SP.food, 'Tobacco': [...SP.food, 'policy'], 'Food Retail & Distribution': SP.retail, 'Restaurants & Food Service': SP.hosp,
  // Transport & Logistics
  'Logistics & Warehousing': SECT.transport, 'Transportation Services': SECT.transport, 'Road Freight & Trucking': SECT.transport, 'Rail Transport': SECT.transport, 'Shipping & Marine Transport': SECT.transport, 'Ports & Terminals': [...SECT.transport, 'community'], 'Airlines': SP.avia, 'Airports': [...SECT.transport, 'community'], 'Courier & Last-mile Delivery': SECT.transport, 'Public Transport & Passenger Services': SECT.transport, 'Car Rental & Leasing': [...SECT.transport, 'customers'],
  // Infrastructure & Real Estate
  'Construction & Engineering': SECT.build, 'Infrastructure Development': SECT.build, 'Engineering & Design Services': [...SECT.services, 'safety'], 'Real Estate & Facilities': SP.realestate, 'Real Estate Development': [...SECT.build, 'customers'], 'Property Management & REITs': SP.realestate, 'Facilities Management & Maintenance': [...SP.realestate, 'safety'], 'Data Centres': [...SECT.tech, 'water'], 'Telecommunications Towers & Networks': [...SECT.tech, 'community'],
  // Technology & Communications
  'IT & Software Services': SECT.tech, 'Software & Cloud (SaaS)': SECT.tech, 'Hardware & Devices': [...SECT.tech, ...SECT.make], 'Telecommunications': [...SECT.tech, 'access'], 'Internet & Digital Media': SECT.tech, 'Media & Entertainment': [...SECT.tech, 'community'], 'E-commerce & Online Marketplaces': [...SP.retail, 'cyber'], 'Fintech & Digital Payments': SP.finance, 'Cyber Security Services': SECT.tech,
  // Consumer Goods & Retail
  'Retail & Wholesale': SP.retail, 'Supermarkets & Grocery': SP.retail, 'Department & Specialty Stores': SP.retail, 'Apparel, Footwear & Accessories': [...SP.retail, 'labour'], 'Household & Personal Products': [...SECT.make, 'customers'], 'Toys & Sporting Goods': [...SECT.make, 'customers'], 'Consumer Electronics Retail': [...SP.retail, 'waste'], 'Luxury Goods & Jewellery': [...SP.retail, 'rights'], 'Cosmetics & Beauty': [...SECT.make, 'customers'],
  // Services
  'Sustainability Consulting': SECT.services, 'Management Consulting': SECT.services, 'Professional Services (Legal, Accounting)': SECT.services, 'Engineering & Technical Consulting': [...SECT.services, 'safety'], 'Marketing & Advertising': [...SECT.services, 'customers'], 'Staffing & Recruitment': [...SECT.services, 'labour'], 'Security Services': [...SECT.services, 'safety'], 'Cleaning & Facility Services': [...SECT.services, 'safety'], 'Hospitality & Tourism': SP.hosp, 'Hotels & Resorts': SP.hosp, 'Travel & Tour Operators': [...SP.hosp, ...SECT.transport], 'Casinos & Gaming': [...SP.hosp, 'ethics'], 'Events & Exhibitions': SP.hosp, 'Sports, Fitness & Recreation': [...SP.hosp, 'wellbeing'],
  // Health & Life Sciences
  'Healthcare Services': SP.health, 'Hospitals & Clinics': SP.health, 'Pharmaceuticals': [...SP.health, 'chemicals'], 'Biotechnology': SP.health, 'Medical Devices & Equipment': [...SP.health, ...SECT.make], 'Aged Care & Disability Services': [...SP.health, 'wellbeing'], 'Health Insurance': [...SP.finance, ...SP.health], 'Laboratories & Diagnostics': SP.health,
  // Financial Services
  'Financial Services': SP.finance, 'Commercial Banking': SP.finance, 'Investment Banking & Brokerage': SP.finance, 'Asset Management & Custody': SP.finance, 'Insurance': [...SP.finance, 'adapt'], 'Islamic Finance': SP.finance, 'Superannuation & Pension Funds': SP.finance, 'Real Estate Finance & Mortgages': SP.finance,
  // Public Sector & Not-for-profit
  'Government & Public Sector': SP.gov, 'Local Government & Councils': [...SP.gov, 'waste'], 'Defence': [...SP.gov, 'safety'], 'Education & Training': SP.edu, 'Universities & Research': [...SP.edu, 'ai'], 'Schools': SP.edu, 'Not-for-profit & Charities': SP.gov, 'International Development & NGOs': [...SP.gov, 'rights'], 'Religious & Community Organisations': SP.gov,
  // Other
  'Conglomerate / Diversified Holdings': [...SECT.services, 'ghg'], 'Other': SECT.services,
}).map(([k, v]) => [k, [...new Set(v)]]));

/* ---------------- 🧮 emission factor sets (indicative defaults: check them against the current official set before you report) ---------------- */
export const FACTOR_SETS = {
  NGA_AU: { label: 'Australia: NGA Factors (DCCEEW)', diesel: 2.71, petrol: 2.33, jet: 2.56, lpg: 1.56, gas: 51.53, elec: 0.66 },
  MY_EC: { label: 'Malaysia: Energy Commission grid (Peninsular 2024), IPCC fuels', diesel: 2.68, petrol: 2.31, jet: 2.55, lpg: 1.61, gas: 56.1, elec: 0.740 },
  SG_EMA: { label: 'Singapore: EMA grid, IPCC fuels', diesel: 2.68, petrol: 2.31, jet: 2.55, lpg: 1.61, gas: 56.1, elec: 0.412 },
  TH_TGO: { label: 'Thailand: TGO', diesel: 2.71, petrol: 2.24, jet: 2.53, lpg: 1.68, gas: 56.1, elec: 0.4999 },
  UK_DESNZ: { label: 'UK: DESNZ / DEFRA conversion factors', diesel: 2.51, petrol: 2.08, jet: 2.54, lpg: 1.56, gas: 50.8, elec: 0.207 },
  US_EPA: { label: 'United States: EPA hub, eGRID', diesel: 2.70, petrol: 2.32, jet: 2.58, lpg: 1.51, gas: 50.3, elec: 0.373 },
  NZ_MFE: { label: 'New Zealand: Ministry for the Environment', diesel: 2.68, petrol: 2.33, jet: 2.53, lpg: 1.60, gas: 54.0, elec: 0.073 },
  EU: { label: 'European Union: average grid, IPCC fuels', diesel: 2.68, petrol: 2.31, jet: 2.55, lpg: 1.61, gas: 56.1, elec: 0.25 },
  IPCC: { label: 'IPCC 2006 defaults (fuels); enter your grid factor', diesel: 2.68, petrol: 2.31, jet: 2.55, lpg: 1.61, gas: 56.1, elec: 0.5 }
};
// 📚 one more set for every grid factor in the library (each country, state and edition), with that country's own fuel factors where the
// library has them and the IPCC defaults otherwise: so the list covers every country in the library, not only the presets above
Object.values(FACTOR_SETS).forEach((x) => { x.group = 'Presets'; });
{ const fuelBy = {}; EF_LIBRARY.filter((x) => x.cat === 'Fuel').forEach((x) => { const f = (fuelBy[x.country] = fuelBy[x.country] || { std: x.std, year: x.year }); f[x.field.split('.')[1]] = x.value; });
  const ip = fuelBy.Global;
  EF_LIBRARY.filter((x) => x.field === 'carbon.fElec').forEach((x) => { const fu = fuelBy[x.country] || ip;
    FACTOR_SETS['LIB_' + x.id] = { label: x.country + (x.region ? ', ' + x.region : '') + ': grid ' + x.std + ' ' + x.year + '; fuels ' + fu.std + (fu === ip ? ' defaults' : ''), group: x.country, diesel: fu.fDiesel, petrol: fu.fPetrol, jet: fu.fJet, lpg: fu.fLpg, gas: fu.fGas, elec: x.value, lib: x.id }; }); }
export const S3_DEFAULTS = { fPurch: 0.35, fFreight: 0.11, fLandfill: 0.46, fRecycled: 0.021, fAir: 0.15, fCar: 0.17, fHotel: 15, fCommute: 0.12, fWater: 0.34 };
// indicative sector intensity (tCO2e of Scope 1 and 2 per million of revenue), for a rough position only
// indicative Scope 1+2 intensity by industry, tCO2e per million of revenue (a rough benchmark to compare against, not a target)
const INTENSITY = { 'Mining & Metals': 600, 'Coal Operations': 1200, 'Oil & Gas: Exploration & Production': 700, 'Oil & Gas: Midstream & Pipelines': 500, 'Oil & Gas: Refining & Marketing': 800, 'Oil & Gas: Services': 300, 'Construction Materials & Cement': 2500, 'Quarrying & Aggregates': 400, 'Steel Manufacturing': 1500, 'Aluminium & Non-ferrous Metals': 1300, 'Petrochemicals': 900, 'Chemicals': 600, 'Fertilisers & Agricultural Chemicals': 1000, 'Plastics & Rubber Products': 350, 'Glass & Ceramics': 600, 'Containers & Packaging': 300, 'Pulp & Paper Products': 700, 'Forestry & Timber': 300, 'Energy & Utilities': 2000, 'Electric Utilities & Power Generation': 2500, 'Gas Utilities & Distribution': 900, 'Water Utilities & Services': 400, 'Waste Management & Recycling': 600, 'Solar Energy': 60, 'Wind Energy': 40, 'Hydro & Geothermal': 60, 'Biofuels & Bioenergy': 300, 'Hydrogen & Fuel Cells': 150, 'Oil & Gas Downstream Retail (fuel stations)': 200, 'Manufacturing': 150, 'Industrial Machinery & Equipment': 120, 'Electrical & Electronic Equipment': 100, 'Automotive & Auto Parts': 150, 'Electric Vehicles & Batteries': 150, 'Shipbuilding & Marine Equipment': 200, 'Aviation & Aerospace': 800, 'Defence & Security Equipment': 100, 'Semiconductors': 250, 'Textiles & Apparel Manufacturing': 200, 'Furniture & Building Products': 150, 'Printing & Publishing': 100, 'Agriculture & Farming': 400, 'Livestock & Meat Processing': 900, 'Dairy': 700, 'Fisheries & Aquaculture': 300, 'Palm Oil & Plantations': 800, 'Food Processing & Manufacturing': 200, 'Beverages (non-alcoholic)': 120, 'Alcoholic Beverages': 120, 'Tobacco': 100, 'Food Retail & Distribution': 60, 'Restaurants & Food Service': 80, 'Logistics & Warehousing': 250, 'Transportation Services': 300, 'Road Freight & Trucking': 600, 'Rail Transport': 300, 'Shipping & Marine Transport': 900, 'Ports & Terminals': 250, 'Airlines': 1200, 'Airports': 150, 'Courier & Last-mile Delivery': 300, 'Public Transport & Passenger Services': 250, 'Car Rental & Leasing': 150, 'Construction & Engineering': 60, 'Infrastructure Development': 90, 'Engineering & Design Services': 15, 'Real Estate & Facilities': 70, 'Real Estate Development': 80, 'Property Management & REITs': 60, 'Facilities Management & Maintenance': 40, 'Data Centres': 600, 'Telecommunications Towers & Networks': 150, 'IT & Software Services': 8, 'Software & Cloud (SaaS)': 8, 'Hardware & Devices': 60, 'Telecommunications': 60, 'Internet & Digital Media': 10, 'Media & Entertainment': 20, 'E-commerce & Online Marketplaces': 30, 'Fintech & Digital Payments': 5, 'Cyber Security Services': 6, 'Retail & Wholesale': 40, 'Supermarkets & Grocery': 60, 'Department & Specialty Stores': 30, 'Apparel, Footwear & Accessories': 60, 'Household & Personal Products': 100, 'Toys & Sporting Goods': 80, 'Consumer Electronics Retail': 30, 'Luxury Goods & Jewellery': 30, 'Cosmetics & Beauty': 80, 'Sustainability Consulting': 5, 'Management Consulting': 6, 'Professional Services (Legal, Accounting)': 5, 'Engineering & Technical Consulting': 10, 'Marketing & Advertising': 8, 'Staffing & Recruitment': 5, 'Security Services': 15, 'Cleaning & Facility Services': 30, 'Hospitality & Tourism': 60, 'Hotels & Resorts': 80, 'Travel & Tour Operators': 60, 'Casinos & Gaming': 40, 'Events & Exhibitions': 40, 'Sports, Fitness & Recreation': 40, 'Healthcare Services': 50, 'Hospitals & Clinics': 60, 'Pharmaceuticals': 80, 'Biotechnology': 40, 'Medical Devices & Equipment': 40, 'Aged Care & Disability Services': 30, 'Health Insurance': 3, 'Laboratories & Diagnostics': 40, 'Financial Services': 3, 'Commercial Banking': 3, 'Investment Banking & Brokerage': 3, 'Asset Management & Custody': 2, 'Insurance': 3, 'Islamic Finance': 3, 'Superannuation & Pension Funds': 2, 'Real Estate Finance & Mortgages': 2, 'Government & Public Sector': 30, 'Local Government & Councils': 40, 'Defence': 80, 'Education & Training': 40, 'Universities & Research': 50, 'Schools': 30, 'Not-for-profit & Charities': 15, 'International Development & NGOs': 15, 'Religious & Community Organisations': 15, 'Conglomerate / Diversified Holdings': 150 };

/* ---------------- 📋 the disclosure index: which data answers which disclosure (for coverage, the content index and the AI) ---------------- */
// [standard, reference, title, fields (any one present = reported, all present = full)]
const DISC = [
  ['IFRS_S2', 'S2 §5-7', 'Climate governance: board and management oversight', ['climate.boardClimate', 'board.susCommittee']], ['IFRS_S2', 'S2 §10-12', 'Climate risks and opportunities', ['climate.risks', 'climate.opps']], ['IFRS_S2', 'S2 §15-21', 'Current and anticipated financial effects', ['climate.finEffects']], ['IFRS_S2', 'S2 §22', 'Climate resilience and scenario analysis', ['climate.scenario', 'climate.finEffects']],
  ['IFRS_S2', 'S2 §14', 'Transition plan', ['climate.transition']], ['IFRS_S2', 'S2 §29(a)', 'Scope 1, 2 and 3 GHG emissions', ['carbon.diesel', 'carbon.elec', 'scope3.purch']], ['IFRS_S2', 'S2 §29(f)', 'Internal carbon price', ['climate.carbonPrice']], ['IFRS_S2', 'S2 §33-36', 'Climate targets', ['climate.tgtPct', 'climate.tgtYear']], ['IFRS_S2', 'S2 §29(g)', 'Remuneration linked to climate', ['climate.climatePay']],
  ['IFRS_S1', 'S1 §26-27', 'Governance of sustainability risks and opportunities', ['board.susCommittee', 'ethics.erm']], ['IFRS_S1', 'S1 §28-42', 'Strategy and material sustainability risks', ['mat']], ['IFRS_S1', 'S1 §43-44', 'Risk management', ['ethics.erm']], ['IFRS_S1', 'S1 §45-53', 'Metrics and targets', ['climate.tgtPct', 'workforce.ltifr']],
  ['GRI', 'GRI 2-9', 'Governance structure and composition', ['board.boardSize', 'board.indepPct']], ['GRI', 'GRI 2-11', 'Chair of the highest governance body', ['board.chairSep']], ['GRI', 'GRI 2-12', 'Oversight of the management of impacts', ['board.susCommittee']], ['GRI', 'GRI 2-23', 'Policy commitments', ['ethics.code', 'rights.hrPolicy']],
  ['GRI', 'GRI 2-26', 'Seeking advice and raising concerns', ['ethics.gWhistle']], ['GRI', 'GRI 2-30', 'Collective bargaining agreements', ['workforce.bargain']], ['GRI', 'GRI 3-1/3-2', 'Material topics', ['mat']], ['GRI', 'GRI 205-3', 'Confirmed incidents of corruption', ['ethics.corruptCases']],
  ['GRI', 'GRI 302-1', 'Energy consumption', ['resources.energyMWh', 'carbon.elec']], ['GRI', 'GRI 303-3', 'Water withdrawal', ['resources.waterWd']], ['GRI', 'GRI 304-1', 'Sites in or near protected areas', ['resources.biodiv']], ['GRI', 'GRI 305-1', 'Direct (Scope 1) emissions', ['carbon.diesel', 'carbon.gas']],
  ['GRI', 'GRI 305-2', 'Energy indirect (Scope 2) emissions', ['carbon.elec']], ['GRI', 'GRI 305-3', 'Other indirect (Scope 3) emissions', ['scope3.purch', 'scope3.air']], ['GRI', 'GRI 305-4', 'GHG intensity', ['org.revenue']], ['GRI', 'GRI 306-3', 'Waste generated', ['resources.wasteT']],
  ['GRI', 'GRI 401-1', 'New hires and turnover', ['workforce.hires', 'workforce.leavers']], ['GRI', 'GRI 403-9', 'Work-related injuries', ['workforce.injuries', 'workforce.ltifr']], ['GRI', 'GRI 404-1', 'Training hours', ['workforce.trainHrs']], ['GRI', 'GRI 405-1', 'Diversity of governance bodies and employees', ['workforce.women', 'board.boardWomen']],
  ['GRI', 'GRI 408-1', 'Operations at risk of child labour', ['rights.childLabour']], ['GRI', 'GRI 411-1', 'Rights of Indigenous peoples', ['rights.indigPolicy']], ['GRI', 'GRI 413-1', 'Community engagement and investment', ['community.invest']], ['GRI', 'GRI 414-1', 'Suppliers screened on social criteria', ['community.supAudit']], ['GRI', 'GRI 418-1', 'Customer privacy complaints', ['community.privacyComplaints']],
  ['ESRS', 'ESRS 2 IRO-1', 'Double materiality assessment', ['mat']], ['ESRS', 'ESRS 2 GOV-1', 'Role of the board in sustainability', ['board.susCommittee', 'board.boardWomen']], ['ESRS', 'ESRS E1-6', 'Gross Scope 1, 2, 3 and total GHG emissions', ['carbon.diesel', 'carbon.elec', 'scope3.purch']], ['ESRS', 'ESRS E1-1', 'Transition plan for climate change mitigation', ['climate.transition']],
  ['ESRS', 'ESRS E1-5', 'Energy consumption and mix', ['resources.energyMWh', 'resources.renewPct']], ['ESRS', 'ESRS E3', 'Water', ['resources.waterWd']], ['ESRS', 'ESRS E5-5', 'Resource outflows and waste', ['resources.wasteT']], ['ESRS', 'ESRS S1-6/9', 'Own workforce characteristics and diversity', ['workforce.fte', 'workforce.women']],
  ['ESRS', 'ESRS S1-14', 'Health and safety metrics', ['workforce.injuries', 'workforce.deaths', 'workforce.incidents']], ['ESRS', 'ESRS S1-16', 'Remuneration and gender pay gap', ['workforce.payGap']], ['ESRS', 'ESRS G1', 'Business conduct and anti-corruption', ['ethics.antiCorrupt', 'ethics.corruptCases']],
  ['TCFD', 'Governance', 'Board oversight and management role', ['climate.boardClimate']], ['TCFD', 'Strategy', 'Risks, opportunities, scenarios', ['climate.risks', 'climate.scenario']], ['TCFD', 'Risk management', 'Identifying and managing climate risk', ['ethics.erm']], ['TCFD', 'Metrics and targets', 'Scope 1, 2, 3 and targets', ['carbon.elec', 'climate.tgtPct']],
  ['NSRF', 'Scope', 'Applicable group, first reporting year and the transition reliefs used', ['org.nsrfGroup', 'org.nsrfRelief']],
  ['AASB_S2', 'Corporations Act s292A', 'Who must report, and from when: Group 1, 2 or 3', ['org.auEntity', 'org.auAssets']],
  ['AASB_S2', 'Corporations Act s296A', 'Directors\' declaration on the sustainability report', ['org.auDirectors', 'org.auDeclStatus']],
  ['NSRF', 'Climate first', 'Climate-related disclosures to IFRS S2: governance, strategy, risk management, metrics and targets', ['climate.boardClimate', 'climate.scenario', 'climate.tgtPct', 'carbon.elec']],
  ['NSRF', 'Scope 3', 'Scope 3 emissions (after the relief years)', ['scope3.purch', 'scope3.excluded']],
  ['NSRF', 'Assurance', 'Assurance of Scope 1 and 2 emissions (planned under the NSRF; voluntary until it applies)', ['org.assurance', 'org.assureStatus']],
  ['BURSA', 'C1', 'Anti-corruption (training, operations assessed, incidents)', ['ethics.abcTrain', 'ethics.corruptCases']], ['BURSA', 'C2', 'Community and society investment', ['community.invest']], ['BURSA', 'C3', 'Diversity (gender, age) of employees and directors', ['workforce.women', 'workforce.a18', 'board.boardWomen']],
  ['BURSA', 'C4', 'Energy management', ['resources.energyMWh', 'carbon.elec']], ['BURSA', 'C5', 'Health and safety (fatalities, LTIR, training)', ['workforce.deaths', 'workforce.ltifr', 'workforce.safetyTrain']], ['BURSA', 'C6', 'Labour practices and standards (training, turnover, complaints)', ['workforce.trainHrs', 'workforce.leavers']],
  ['BURSA', 'C7', 'Supply chain management (local suppliers)', ['community.localPct']], ['BURSA', 'C8', 'Data privacy and security', ['community.privacyComplaints', 'ethics.breaches']], ['BURSA', 'C9', 'Water', ['resources.waterWd']], ['BURSA', 'C10', 'Waste management', ['resources.wasteT', 'resources.divertPct']], ['BURSA', 'C11', 'Emissions management (Scope 1, 2, 3)', ['carbon.diesel', 'carbon.elec', 'scope3.air']],
  ['CDP', 'Modules 4, 5, 7', 'Governance, targets and performance', ['climate.boardClimate', 'climate.tgtPct']], ['CDP', 'Module 7', 'Emissions data and breakdowns', ['carbon.diesel', 'carbon.elec', 'scope3.purch']], ['CDP', 'Module 9', 'Water accounting', ['resources.waterWd']],
  ['SASB', 'Industry', 'GHG emissions and energy (most industries)', ['carbon.diesel', 'resources.energyMWh']], ['SASB', 'Industry', 'Workforce health and safety', ['workforce.ltifr']], ['SASB', 'Industry', 'Business ethics', ['ethics.corruptCases']],
  ['AASB_S2', 'AASB S2 §5-7', 'Climate governance', ['climate.boardClimate']], ['AASB_S2', 'AASB S2 §8-22', 'Strategy, scenario analysis and resilience', ['climate.risks', 'climate.scenario']], ['AASB_S2', 'AASB S2 §24-26', 'Risk management', ['ethics.erm']], ['AASB_S2', 'AASB S2 §29', 'Scope 1, 2 and 3 emissions (NGER method allowed)', ['carbon.diesel', 'carbon.elec', 'scope3.purch']], ['AASB_S2', 'AASB S2 §33-36', 'Climate targets', ['climate.tgtPct']],
  ['AASB_S1', 'AASB S1 §26-53', 'Governance, strategy, risk, metrics for other sustainability topics', ['board.susCommittee', 'mat']], ['GHGP', 'Ch 3-7', 'Boundary, Scope 1-2 inventory, base year', ['org.boundary', 'carbon.baseYear']], ['ISO14064', '5-9', 'GHG inventory and quantification', ['carbon.diesel', 'carbon.elec']],
  ['NGER', 'NGER', 'Scope 1, Scope 2 and energy', ['carbon.diesel', 'carbon.elec', 'resources.energyMWh']], ['SGX', 'Climate', 'Climate-related disclosures (ISSB)', ['climate.risks', 'carbon.elec']], ['NZCS', 'NZ CS 1', 'Governance, strategy, risk, metrics and targets', ['climate.boardClimate', 'climate.scenario', 'climate.tgtPct']],
  ['IFRS_S2', 'S2 §36(e)', 'Planned use of carbon credits to meet targets', ['credits']], ['AASB_S2', 'AASB S2 §36(e)', 'Planned use of carbon credits', ['credits']], ['ESRS', 'ESRS E1-7', 'GHG removals and carbon credits', ['credits']], ['ESRS', 'ESRS E1-8', 'Internal carbon pricing', ['climate.carbonPrice']],
  ['CDP', 'Questions 3.5, 5.10', 'Carbon pricing (schemes, internal price, credits)', ['pricing', 'climate.carbonPrice', 'credits']], ['GHGP', 'Ch 9', 'Offsets reported separately from the inventory', ['credits']],
  ['TNFD', 'LEAP', 'Nature-related dependencies and impacts', ['resources.biodiv', 'resources.waterStress']], ['SDG', 'SDGs', 'Contribution to the Sustainable Development Goals', ['mat']],
  // 🧭 more standards: each one's disclosures, mapped to the data already collected
  ['SBTI', 'C1-C4', 'Near-term target: Scope 1 and 2 reduction, target year', ['climate.tgtPct', 'climate.tgtYear']], ['SBTI', 'C5', 'Base year and its emissions', ['carbon.baseYear', 'carbon.baseT']], ['SBTI', 'C6-C9', 'Scope 3 screening and target', ['scope3.purch', 'scope3.excluded', 'climate.tgtS3Pct']], ['SBTI', 'NZ', 'Net-zero target and status of validation', ['climate.netZero', 'climate.sbti', 'climate.tgtS3Pct']], ['SBTI', 'Implementation', 'Transition plan and progress', ['climate.transition']],
  ['ISO14064_2', '§5-6', 'Project baseline, reductions and monitoring', ['avoid']], ['ISO14064_3', '§6', 'Verification or validation of the GHG statement', ['org.assurance', 'org.assurer']], ['ISO14068', '§8-9', 'Reduction plan and residual emissions offset', ['climate.transition', 'credits']],
  ['PCAF', 'Part A', 'Financed emissions (Category 15): needs the financed-emissions inventory, which this report does not collect yet', ['scope3.financed']], ['TPT', 'Framework', 'Transition plan: ambition, actions, accountability', ['climate.transition', 'climate.tgtPct', 'board.execEsg']],
  ['UK_SRS', 'UK SRS S2', 'Climate governance, strategy, risks, metrics and targets', ['climate.boardClimate', 'climate.risks', 'carbon.elec', 'climate.tgtPct']], ['UK_SRS', 'UK SRS S1', 'Other sustainability risks and opportunities', ['mat']],
  ['CSDS', 'CSDS 2', 'Climate-related disclosures', ['climate.boardClimate', 'climate.risks', 'carbon.elec', 'climate.tgtPct']], ['CSDS', 'CSDS 1', 'General sustainability disclosures', ['mat', 'board.susCommittee']],
  ['SSBJ', 'Climate', 'Climate-related disclosures', ['climate.boardClimate', 'climate.risks', 'carbon.elec', 'climate.tgtPct']], ['SSBJ', 'General', 'General disclosures', ['mat']],
  ['CN_CSDS', 'Climate', 'Climate and emissions', ['carbon.elec', 'climate.risks']], ['CN_CSDS', 'Governance', 'Sustainability governance and material topics', ['board.susCommittee', 'mat']],
  ['HKEX', 'Part D', 'Climate-related disclosures', ['climate.risks', 'carbon.elec', 'climate.tgtPct']], ['HKEX', 'Part C', 'Environmental and social KPIs', ['resources.wasteT', 'resources.waterWd', 'workforce.ltifr']],
  ['BRSR', 'Principle 6', 'Environment: energy, emissions, water, waste', ['resources.energyMWh', 'carbon.elec', 'resources.waterWd', 'resources.wasteT']], ['BRSR', 'Principles 3 and 5', 'Employees and human rights', ['workforce.women', 'workforce.ltifr', 'rights.hrPolicy']], ['BRSR', 'Principle 1', 'Ethics and anti-corruption', ['ethics.antiCorrupt', 'ethics.corruptCases']],
  ['OJK', 'POJK 51', 'Sustainability strategy, performance and governance', ['mat', 'carbon.elec', 'board.susCommittee']], ['TH_SEC', '56-1', 'ESG and GHG disclosures', ['carbon.elec', 'workforce.ltifr', 'ethics.antiCorrupt']],
  ['CA_SB253', 'SB 253', 'Scope 1, 2 and 3 emissions', ['carbon.diesel', 'carbon.elec', 'scope3.purch']], ['CA_SB253', 'SB 261', 'Climate-related financial risk report', ['climate.risks', 'climate.scenario']],
  ['EU_TAX', 'Art. 8', 'Taxonomy-aligned turnover, CapEx and OpEx', ['org.euTaxTurnAlign', 'org.euTaxCapexAlign', 'org.revenue']], ['VSME', 'Basic', 'Energy, emissions, workforce and conduct basics', ['resources.energyMWh', 'carbon.elec', 'workforce.fte', 'ethics.corruptCases']], ['IR', 'Content', 'Business model, strategy and value creation', ['org.about', 'mat']],
  ['UNGC', 'CoP', 'Human rights, labour, environment and anti-corruption', ['rights.hrPolicy', 'rights.childLabour', 'resources.iso14001', 'ethics.antiCorrupt']], ['UNGP', 'HRDD', 'Human rights due diligence and grievance', ['rights.hrPolicy', 'rights.modernSlavery', 'community.grievance']],
  ['AU_MSA', 's16', 'Modern slavery risks, actions and effectiveness', ['rights.modernSlavery', 'community.supAudit']], ['ISO20400', 'Procurement', 'Sustainable procurement and supplier assessment', ['community.supAudit', 'community.localPct']], ['ISO26000', 'Core subjects', 'Social responsibility across the core subjects', ['rights.hrPolicy', 'community.invest', 'ethics.code']],
  ['ISO14001', 'Certificate', 'Environmental management system', ['resources.iso14001']], ['ISO50001', 'Energy', 'Energy performance', ['certs.iso50001', 'resources.energyMWh', 'resources.renewPct']], ['ISO45001', 'Certificate', 'Health and safety management system', ['certs.iso45001', 'workforce.ltifr']],
  ['TNFD_GRI101', '101-1 to 101-8', 'Biodiversity impacts, sites and supply chain', ['resources.biodiv', 'resources.waterStress']], ['SBTN', 'Steps 1-3', 'Nature targets for freshwater and land', ['resources.waterStress', 'resources.biodiv']],
  ['P5', 'Planet', 'Energy, emissions, water, waste and materials', ['carbon.elec', 'resources.waterWd', 'resources.wasteT']], ['P5', 'People', 'Labour, safety, human rights, community', ['workforce.ltifr', 'rights.hrPolicy', 'community.invest']], ['P5', 'Prosperity', 'Economic value and business agility', ['org.revenue', 'ethics.erm']],
  ['PAS2080', 'Whole life', 'Whole-life carbon management and reduction', ['carbon.baseT', 'climate.tgtPct', 'scope3.purch']], ['ISC_IS', 'Rating', 'Energy and carbon, resources, people and governance', ['carbon.elec', 'resources.wasteT', 'workforce.ltifr']],
  ['GREENSTAR', 'Rating', 'Energy, water and materials in buildings', ['certs.greenBuilding', 'resources.energyMWh', 'resources.waterWd', 'resources.renewPct']], ['NABERS', 'Rating', 'Measured energy and water use', ['resources.energyMWh', 'resources.waterWd']], ['LEED', 'Rating', 'Energy, water, materials and indoor quality', ['certs.greenBuilding', 'resources.energyMWh', 'resources.waterWd']],
  ['ENVISION', 'Rating', 'Quality of life, leadership, resources, natural world, climate', ['community.invest', 'resources.biodiv', 'climate.risks']], ['IFC_PS', 'PS1-PS8', 'Environmental and social risk management for the project', ['climate.risks', 'workforce.ltifr', 'resources.biodiv', 'rights.indigPolicy']], ['EQUATOR', 'EP4', 'Environmental and social assessment, climate risk and human rights', ['climate.risks', 'rights.hrPolicy']],
  ['GRESB', 'Assessment', 'Management, performance and development of real assets', ['resources.energyMWh', 'carbon.elec', 'resources.waterWd']], ['ECOVADIS', 'ENV', 'Environment: energy and GHG, water, waste, pollution and environmental compliance', ['resources.iso14001', 'carbon.elec', 'climate.tgtPct', 'resources.waterWd', 'resources.wasteT', 'resources.envFines']],
  ['ECOVADIS', 'LAB', 'Labour and human rights: health and safety, working conditions, social dialogue, careers and training, child and forced labour, discrimination', ['workforce.injuries', 'workforce.hours', 'workforce.trainHrs', 'workforce.bargain', 'rights.hrPolicy', 'rights.childLabour', 'rights.antiDisc']],
  ['ECOVADIS', 'ETH', 'Ethics: corruption, anti-competitive practices, information security and data privacy', ['ethics.antiCorrupt', 'ethics.abcTrain', 'ethics.antiComp', 'ethics.privacy', 'ethics.gWhistle']],
  ['ECOVADIS', 'SUP', 'Sustainable procurement: suppliers\' environmental and social practices', ['community.supCode', 'community.susProc', 'community.supAudit']],
  ['ECOVADIS', 'MGT', 'Management indicators: policies, endorsements, certifications, coverage and reporting', ['certs.susReport', 'certs.ungc', 'certs.iso45001', 'ethics.code']],
  ['ECOVADIS', 'Rating', 'Current scorecard: medal or badge, score and date (valid 12 months)', ['certs.ecovadis', 'certs.ecovadisScore', 'certs.ecovadisDate']],
  ['BCORP', 'Impact', 'Governance, workers, community, environment, customers', ['certs.bcorp', 'board.execEsg', 'workforce.payGap', 'community.invest', 'carbon.elec']], ['WEF_SCM', 'Core', 'Governance, planet, people, prosperity metrics', ['board.indepPct', 'carbon.elec', 'workforce.ltifr', 'org.revenue']], ['ISSA5000', 'Assurance', 'Assurance of the sustainability information', ['org.assurance', 'org.assurer']]
];
export const DISCLOSURES = [...DISC, ...GOV_DISC].map((d, i) => ({ id: 'D' + (i + 1), std: d[0], ref: d[1], title: d[2], fields: d[3] }));

/* ---------------- 🌱 carbon avoidance: emissions avoided by the organisation's projects and solutions (WBCSD Guidance on Avoided Emissions, 2023) ---------------- */
// Reported beside the Scope 1-3 inventory, never netted against it. Avoided = quantity × (baseline factor − solution factor) × attribution share.
// Carbon credits retired are a separate register (avoidance and removal credits are not the same as avoided emissions).
export const AVOID_CATS = ['Renewable energy', 'Energy efficiency', 'Fleet electrification and low-emission transport', 'Circularity and recycling', 'Product or service that cuts customer emissions', 'Process and fuel switching', 'Nature-based solutions', 'Other'];
// where the saving happens: at our own sites it is already a reduction inside Scope 1 and 2 (not an avoided emission);
//  avoided emissions are for solutions others use (WBCSD Guidance on Avoided Emissions)
export const AVOID_WHERE = ['Our own operations (a reduction in our Scope 1 and 2)', 'Solutions used by others (avoided emissions)'];
export const ownSaving = (x) => (x.where ? x.where === AVOID_WHERE[0] : !/customer|client|product|sold|solution|service for|users?\b|tenant/i.test((x.name || '') + ' ' + (x.baseline || '') + ' ' + (x.note || '')) && ['Energy efficiency', 'Renewable energy', 'Process and fuel switching', 'Fleet electrification and low-emission transport'].includes(x.cat));
export const AVOID_STATUS = ['Planned', 'Under way', 'Delivered'], AVOID_VERIFY = ['Estimate', 'Internal review', 'Third-party verified'];
export const CREDIT_TYPES = ['Avoidance credit', 'Removal credit (nature-based)', 'Removal credit (technological)'];
// typical starting points (indicative; set the baseline from your grid or the product you replace)
export const AVOID_TEMPLATES = [
  { name: 'Rooftop solar', cat: 'Renewable energy', unit: 'MWh', base: 660, sol: 0, baseline: 'Grid electricity' },
  { name: 'LED lighting and building efficiency', cat: 'Energy efficiency', unit: 'MWh saved', base: 660, sol: 0, baseline: 'Previous electricity use' },
  { name: 'Electric delivery vehicles', cat: 'Fleet electrification and low-emission transport', unit: 'km', base: 0.85, sol: 0.21, baseline: 'Diesel truck per km (charged on the grid)' },
  { name: 'Recycling instead of landfill', cat: 'Circularity and recycling', unit: 't', base: 460, sol: 21, baseline: 'Waste to landfill' },
  { name: 'Low-carbon freight service for customers', cat: 'Product or service that cuts customer emissions', unit: 'tonne-km', base: 0.11, sol: 0.06, baseline: 'Customer\'s conventional freight' }
];
// 🏁 achievements: what the organisation did this year, by pillar, with a measured result where there is one ("we did", not "we plan")
export const ACH_PILLARS = [['C', 'Climate and emissions'], ['E', 'Environment'], ['S', 'Social'], ['G', 'Governance']];
export const ACH_AREAS = {
  C: ['Emissions and fuel efficiency', 'Sustainable fuels (such as SAF)', 'Fleet and equipment renewal', 'Route, network and operational optimisation', 'Energy efficiency', 'Renewable energy', 'Targets and transition plan'],
  E: ['Water', 'Waste and circularity', 'Materials and packaging', 'Biodiversity and land', 'Pollution and noise', 'Environmental compliance'],
  S: ['Safety performance', 'Workforce', 'Diversity and inclusion', 'Training and development', 'Wellbeing', 'Community', 'Customers', 'Supply chain', 'Human rights'],
  G: ['Governance and oversight', 'Ethics and compliance', 'Certifications achieved', 'Partnerships', 'Technology, data and digital', 'Disclosure and assurance', 'Risk management'] };
export const ACH_STATUS = ['Done', 'Under way'];
// measures a sector usually reports, offered as quick starts in the achievements register: [label, unit, better, pillar]
export const SECTOR_KPIS = [
  [/aviation|airline|airport|aerospace/i, [['Fuel efficiency', 'L per 100 RTK', 'lower', 'C'], ['CO2 per revenue tonne-km', 'g CO2 per RTK', 'lower', 'C'], ['Sustainable aviation fuel (SAF) share', '% of fuel', 'higher', 'C'], ['Fuel saved by route and operational optimisation', 't fuel', 'higher', 'C'], ['Average fleet age', 'years', 'lower', 'C'], ['New-generation aircraft in the fleet', '%', 'higher', 'C'], ['Single-use plastic removed from cabins', 't', 'higher', 'E'], ['Serious safety incidents', 'count', 'lower', 'S'], ['Training hours per employee', 'hours', 'higher', 'S'], ['Women pilots and engineers', '%', 'higher', 'S']]],
  [/logistic|freight|shipping|transport|courier|rail|trucking/i, [['Fuel per tonne-km', 'L per 1,000 tkm', 'lower', 'C'], ['Zero-emission vehicles in the fleet', '%', 'higher', 'C'], ['Empty running', '% of km', 'lower', 'C'], ['Biofuel or renewable diesel share', '% of fuel', 'higher', 'C'], ['Lost-time injuries', 'count', 'lower', 'S'], ['Driver training hours', 'hours', 'higher', 'S']]],
  [/construct|infrastructure|engineering|real estate|building|facilit/i, [['Embodied carbon per project', 'kg CO2e per m2', 'lower', 'C'], ['Construction waste diverted from landfill', '%', 'higher', 'E'], ['Low-carbon concrete share', '%', 'higher', 'C'], ['Green Star or IS ratings achieved', 'count', 'higher', 'G'], ['LTIFR', 'per million hours', 'lower', 'S'], ['Local workforce', '%', 'higher', 'S']]],
  [/steel|metal|mining|cement|chemical|petro|oil|gas|energy|utilit|power/i, [['Emissions intensity of product', 't CO2e per t product', 'lower', 'C'], ['Energy intensity of product', 'GJ per t product', 'lower', 'C'], ['Renewable electricity share', '%', 'higher', 'C'], ['Water recycled', '%', 'higher', 'E'], ['Process safety events', 'count', 'lower', 'S'], ['Reportable environmental incidents', 'count', 'lower', 'E']]],
  [/./, [['Scope 1 and 2 emissions reduction', '%', 'higher', 'C'], ['Renewable electricity share', '%', 'higher', 'C'], ['Waste diverted from landfill', '%', 'higher', 'E'], ['Training hours per employee', 'hours', 'higher', 'S'], ['Employee engagement score', '%', 'higher', 'S'], ['Suppliers screened on ESG criteria', '%', 'higher', 'G']]]];
export function sectorKpis(industry) { return (SECTOR_KPIS.find(([re]) => re.test(industry || '')) || SECTOR_KPIS[SECTOR_KPIS.length - 1])[1]; }
function cleanAchieve(L) {
  return arr(L, 80).filter((x) => x && typeof x === 'object' && (x.id || String(x.what || '').trim())).map((x) => { const pil = ACH_PILLARS.some((p) => p[0] === x.pillar) ? x.pillar : 'C';
    return { id: str(x.id, 20).replace(/[^A-Za-z0-9]/g, '') || uid(), pillar: pil, area: (ACH_AREAS[pil] || []).includes(x.area) ? x.area : str(x.area, 80), what: str(x.what, 160), result: str(x.result, 400),
      metric: str(x.metric, 100), unit: str(x.unit, 40), prev: num(x.prev), now: num(x.now), better: x.better === 'higher' ? 'higher' : 'lower', status: ACH_STATUS.includes(x.status) ? x.status : 'Done', when: str(x.when, 30),
      story: str(x.story, 1500), photos: arr(x.photos, 3).map((p) => ({ id: str(p && p.id, 24).replace(/[^A-Za-z0-9]/g, ''), cap: str(p && p.cap, 120) })).filter((p) => p.id) }; });   // story: the longer account for the report; photos: up to three, kept as esgimg:<report>:<id>   // a record being edited stays, even with its title cleared for a moment
}
function cleanAvoid(L) {
  return arr(L, 60).map((x) => { x = x && typeof x === 'object' ? x : {}; const q = num(x.qty), b = num(x.base), s0 = num(x.sol), at = num(x.attr);
    return { id: str(x.id, 20).replace(/[^A-Za-z0-9]/g, '') || uid(), name: str(x.name, 120), cat: AVOID_CATS.includes(x.cat) ? x.cat : 'Other', baseline: str(x.baseline, 240), unit: str(x.unit, 30), qty: q, base: b, sol: s0, attr: at == null ? 100 : Math.max(0, Math.min(100, at)),
      status: AVOID_STATUS.includes(x.status) ? x.status : 'Delivered', verify: AVOID_VERIFY.includes(x.verify) ? x.verify : 'Estimate', sdg: str(x.sdg, 60), sdgAuto: x.sdgAuto && str(x.sdg, 60) ? 1 : undefined, note: str(x.note, 400), where: AVOID_WHERE.includes(x.where) ? x.where : '', auto: x.auto === 'vault' ? 'vault' : undefined }; }).filter((x) => x.name);
}
function cleanCredits(L) {
  return arr(L, 40).map((x) => { x = x && typeof x === 'object' ? x : {};
    return { id: str(x.id, 20).replace(/[^A-Za-z0-9]/g, '') || uid(), project: str(x.project, 140), type: CREDIT_TYPES.includes(x.type) ? x.type : 'Avoidance credit', registry: str(x.registry, 60), vintage: str(x.vintage, 10), t: num(x.t), cost: num(x.cost), purpose: str(x.purpose, 200),
      std: CREDIT_STANDARDS.includes(x.std) ? x.std : '', ccp: ['Yes', 'No', 'Unknown'].includes(x.ccp) ? x.ccp : 'Unknown', ca: ['Yes', 'No', 'Not needed', 'Unknown'].includes(x.ca) ? x.ca : 'Unknown', use: CREDIT_USES.includes(x.use) ? x.use : 'Not decided', scheme: str(x.scheme, 20) }; }).filter((x) => x.project);
}
// ☀ the solar lines worked out from Data by month, one pair per country: solar exported displaces grid electricity others use (an avoided
// emission, WBCSD 2023); solar used on site is a reduction already inside Scope 2 (listed, never added to the avoided total). Each at that
// country's grid factor. Lines Champ made before are redone; a solar line typed without a quantity (the Rooftop solar template) is taken over.
export function solarAvoid(e, solar) {
  const keep = (e.avoid || []).filter((x) => x.auto !== 'vault'), out = [], blank = keep.findIndex((x) => /solar/i.test(x.name || '') && x.qty == null);
  const taken = blank >= 0 ? keep.splice(blank, 1)[0] : null;
  (solar || []).forEach((c) => { const k = fsetFor(placeCountry(c.country)), F = FACTOR_SETS[k] || FACTOR_SETS.IPCC, base = r2(F.elec * 1000, 1), m = c.months + ' month' + (c.months === 1 ? '' : 's');
    if (c.exported > 0) out.push({ id: (out.length === 0 && taken ? taken.id : uid()), name: 'Solar exported to the grid' + (solar.length > 1 ? ' (' + c.country + ')' : ''), cat: 'Renewable energy', baseline: 'Grid electricity in ' + c.country + ' (' + F.label + ')', unit: 'MWh', qty: r2(c.exported, 4), base, sol: 0, attr: 100, status: 'Delivered', verify: 'Estimate', sdg: 'SDG 7, SDG 13', note: 'From Data by month (' + m + '): the solar your panels sent to the grid displaces grid electricity that others use.', where: AVOID_WHERE[1], auto: 'vault' });
    if (c.used > 0) out.push({ id: uid(), name: 'Own solar used on site' + (solar.length > 1 ? ' (' + c.country + ')' : ''), cat: 'Renewable energy', baseline: 'Grid electricity in ' + c.country + ' (' + F.label + ')', unit: 'MWh', qty: r2(c.used, 4), base, sol: 0, attr: 100, status: 'Delivered', verify: 'Estimate', sdg: 'SDG 7, SDG 13', note: 'Simulated from the daily grid use (' + m + '). Already lowers Scope 2: a reduction at your own sites, not an avoided emission.', where: AVOID_WHERE[0], auto: 'vault' }); });
  return keep.concat(out);
}
export function avoided(e) {
  const all0 = (e.avoid || []).map((x) => { const v = x.qty != null && x.base != null ? (x.qty * (x.base - (x.sol || 0)) / 1000) * (x.attr == null ? 1 : x.attr / 100) : null; return { ...x, t: v == null ? null : r2(v, 2), own: ownSaving(x) }; });
  const items = all0.filter((x) => !x.own), own = all0.filter((x) => x.own);
  const by = (f) => { const o = {}; items.forEach((x) => { if (x.t != null) o[x[f]] = r2((o[x[f]] || 0) + x.t, 2); }); return o; };
  const delivered = items.filter((x) => x.status === 'Delivered' && x.t != null).reduce((a, x) => a + x.t, 0), all = items.reduce((a, x) => a + (x.t || 0), 0);
  const cr = e.credits || [], creditsT = cr.reduce((a, x) => a + (x.t || 0), 0), removalT = cr.filter((x) => /^Removal/.test(x.type)).reduce((a, x) => a + (x.t || 0), 0);
  return { items, total: r2(all, 2), delivered: r2(delivered, 2), planned: r2(all - delivered, 2), byCat: by('cat'), byStatus: by('status'), verified: r2(items.filter((x) => x.verify === 'Third-party verified').reduce((a, x) => a + (x.t || 0), 0), 2), credits: r2(creditsT, 2), removals: r2(removalT, 2), n: items.length,
    own, ownT: r2(own.reduce((a, x) => a + (x.t || 0), 0), 2) };   // own: savings at our own sites, already inside Scope 1 and 2
}

/* ---------------- normalise what is saved ---------------- */
function cleanSection(sec, v) {
  const s = SECTIONS.find((x) => x.id === sec), o = {}; if (!s) return o; v = v && typeof v === 'object' ? v : {};
  s.fields.forEach(([k, , t, opts]) => {
    const x = v[k];
    if (t === 'n' || t === 'p') { const n = num(x); if (n != null) o[k] = k === 'payGap' ? Math.max(-100, Math.min(100, n)) : t === 'p' ? Math.max(0, Math.min(100, n)) : Math.max(-1e12, Math.min(1e12, n)); }
    else if (t === 's' || t === 'y') { if (k === 'fset') { if (FACTOR_SETS[x]) o[k] = x; } else if ((opts || []).includes(x)) o[k] = x; }
    else if (t === 'd') { if (/^\d{4}-\d{2}-\d{2}$/.test(String(x || ''))) o[k] = x; }
    else { const t2 = str(x, t === 'l' ? 3000 : 200); if (t2) o[k] = t2; }
  });
  return o;
}
const RATE = ['', 'Low', 'Medium', 'High', 'Very high'];
// 📚 more material topics to pick from when adding one (none repeats a built-in topic): [name, pillar, what it covers, references]
export const TOPIC_LIBRARY = [
  ['Deforestation and land conversion', 'E', 'No-deforestation and no-conversion commitments, traceability to plot and EU Deforestation Regulation readiness', 'ESRS E4 · EUDR · NDPE'],
  ['Haze and open burning', 'E', 'Fires on owned and supplier land, peat, fire prevention and the transboundary haze that follows', 'GRI 305-7 · ASEAN Haze Agreement'],
  ['Plastic pollution', 'E', 'Plastic put on the market, single-use plastics, leakage to nature and extended producer responsibility', 'GRI 306 · ESRS E5'],
  ['Food loss and waste', 'E', 'Food lost in production and wasted in operations and with customers, and how it is cut and redistributed', 'GRI 306 · SDG 12.3'],
  ['Methane emissions', 'E', 'Methane from operations, waste, livestock or oil and gas, how it is measured and cut', 'GRI 305 · OGMP 2.0'],
  ['Refrigerants and ozone-depleting substances', 'E', 'Leaks of refrigerants with a high warming potential, phase-down and servicing practices', 'GRI 305-6 · Kigali Amendment'],
  ['Fleet and transport emissions', 'E', 'Emissions and air quality from owned fleets, freight and business travel, and the switch to cleaner vehicles', 'GRI 305 · GLEC Framework'],
  ['Carbon removals and capture', 'E', 'Removals in the value chain, carbon capture and storage, and how removals are counted against targets', 'GRI 305 · SBTi Net-Zero Standard'],
  ['Nature-related dependencies and risks', 'E', 'How the business depends on and affects nature, with locations, risks and opportunities', 'TNFD · ESRS E4'],
  ['Sustainable agriculture and soil health', 'E', 'Farming practices, soil carbon, fertiliser and pesticide use, and smallholder support', 'GRI 13 · ESRS E4'],
  ['Animal welfare', 'E', 'Welfare standards for animals in operations and the supply chain, and testing on animals', 'GRI 13.11 · SASB'],
  ['Noise, vibration and light', 'E', 'Noise, vibration and light from sites and transport, and complaints from neighbours', 'ESRS E2'],
  ['Mine closure, tailings and rehabilitation', 'E', 'Tailings dam safety, closure plans, financial provisions and land rehabilitation', 'GRI 14 · GISTM'],
  ['Product end-of-life and take-back', 'E', 'Design for repair and recycling, take-back schemes and what happens to products at end of life', 'ESRS E5 · GRI 301-3'],
  ['Green buildings and sustainable design', 'E', 'Energy, water and materials in buildings designed, built or occupied, and green building ratings', 'GRI 302 · GBI · Green Star · LEED'],
  ['Migrant and foreign workers', 'S', 'Recruitment fees, passports, housing and fair treatment of migrant workers, directly and through agents', 'GRI 409 · ILO · Dhaka Principles'],
  ['Process safety and major accidents', 'S', 'Prevention of fires, explosions and releases, emergency response and process safety indicators', 'GRI 403 · ESRS S1 · API RP 754'],
  ['Road and transport safety', 'S', 'Road safety of drivers, contractors and the public, and fatigue and journey management', 'GRI 403 · ISO 39001'],
  ['Community health, safety and security', 'S', 'Risks to neighbours from operations, traffic, dams or hazardous materials, and emergency plans', 'GRI 413 · IFC PS4'],
  ['Land rights and resettlement', 'S', 'Land acquisition, customary land, free prior and informed consent, and resettlement', 'GRI 411 / 413 · IFC PS5'],
  ['Harassment and violence at work', 'S', 'Sexual harassment, bullying and violence at work, reporting channels and how cases are handled', 'GRI 406 · ILO C190'],
  ['Security forces and human rights', 'S', 'Use of private and public security around sites, training and incidents', 'Voluntary Principles on Security and Human Rights'],
  ['Conflict minerals', 'S', 'Tin, tantalum, tungsten, gold and cobalt sourcing, smelter checks and due diligence', 'OECD Due Diligence Guidance · EU 3TG Regulation'],
  ['Nutrition and health of products', 'S', 'Healthier products, sugar, salt and fat, labelling and marketing to children', 'SASB FB · Access to Nutrition Index'],
  ['Patient safety and access to medicines', 'S', 'Product safety, clinical trial ethics and affordable access to medicines and care', 'SASB HC · Access to Medicine Index'],
  ['Affordable housing', 'S', 'Housing within reach of lower and middle incomes, tenant wellbeing and fair rents', 'SASB IF-HB · SDG 11.1'],
  ['Remuneration linked to sustainability', 'G', 'How executive and staff pay is tied to climate, safety and other sustainability targets', 'GRI 2-19 / 2-20 · MCCG'],
  ['Anti-money laundering and financial crime', 'G', 'Know-your-customer checks, sanctions, fraud and money laundering controls', 'FATF Recommendations · GRI 205'],
  ['Sustainable finance and green bonds', 'G', 'Green, social and sustainability-linked financing, use of proceeds and impact reporting', 'ICMA Green Bond Principles · LMA'],
  ['Shariah compliance and Islamic finance', 'G', 'Shariah governance, compliant products and financing, and their sustainability links', 'AAOIFI · BNM Shariah Governance'],
  ['Shareholder rights and engagement', 'G', 'Minority shareholder protection, voting, AGMs and engagement with investors on ESG', 'GRI 2-29 · MCCG · G20/OECD Principles'],
  ['Related-party transactions and family ownership', 'G', 'Transactions with controlling families and related parties, and their approval and disclosure', 'MCCG · Bursa Listing Requirements'],
  ['Quality and assurance of ESG data', 'G', 'Data controls, internal audit and external assurance of the figures in the sustainability report', 'GRI 2-5 · ISSA 5000 · ISAE 3000'],
  ['Intellectual property and innovation', 'G', 'Research and development, patents, open innovation and the fair use of intellectual property', 'SASB · GRI 203'],
  ['Systemic risk (financial institutions)', 'G', 'Capital, liquidity and stress tests, and the institution\'s part in financial stability', 'SASB FN · Basel'],
  ['Financed emissions and portfolio alignment', 'E', 'Emissions of loans and investments, and how the portfolio aligns with climate targets', 'PCAF · NZBA · IFRS S2']
];
// ➕ topics the organisation adds to the sector's list: [{ id, name, pillar, desc, refs }] (rated like any other topic)
function cleanMatx(L) { const seen = new Set(); return arr(L, 30).map((x) => { x = x && typeof x === 'object' ? x : {}; const id = 'x' + str(x.id, 16).replace(/^x/, '').replace(/[^A-Za-z0-9]/g, '');
  return { id: id.length > 2 ? id : 'x' + uid(), name: str(x.name, 100), pillar: ['E', 'S', 'G'].includes(x.pillar) ? x.pillar : 'E', desc: str(x.desc, 300), refs: str(x.refs, 120) }; }).filter((x) => { const n = x.name.toLowerCase(); if (!x.name || seen.has(x.id) || seen.has('n:' + n) || TOPICS_FULL.some((t) => t[1].toLowerCase() === n)) return false; seen.add(x.id); seen.add('n:' + n); return true; }); }   // never a copy of a topic already there
// a topic of their own that turned out to repeat a built-in one (or another of theirs): its rating moves to the one kept, when that has none
function keepRatings(e) {
  const m = { ...((e && e.mat) || {}) }, kept = new Map(cleanMatx(e && e.matx).map((x) => [x.name.toLowerCase(), x.id]));
  arr(e && e.matx, 30).forEach((x) => { if (!x || !x.id || !m[x.id]) return; const n = String(x.name || '').trim().toLowerCase(), tgt = (TOPICS_FULL.find((t) => t[1].toLowerCase() === n) || [])[0] || kept.get(n);
    if (tgt && tgt !== x.id && !m[tgt]) m[tgt] = m[x.id]; });
  return m;
}
export const topicOf = (e, k) => { const t = TOPICS_FULL.find((x) => x[0] === k); if (t) return t; const c = ((e && e.matx) || []).find((x) => x.id === k); return c ? [c.id, c.name, c.pillar, c.desc, c.refs, '', ''] : null; };
function cleanMat(m, extra) { const o = {}; TOPICS.concat((extra || []).map((x) => [x.id])).forEach(([k]) => { const x = (m || {})[k]; if (!x) return; const imp = Math.max(0, Math.min(4, Math.round(Number(x.imp) || 0))), fin = Math.max(0, Math.min(4, Math.round(Number(x.fin) || 0)));
  const d = { imp, fin, note: str(x.note, 300), kind: arr(x.kind, 6).map(String).filter((v) => IRO_KINDS.includes(v)), horizon: HORIZONS.includes(x.horizon) ? x.horizon : '', who: str(x.who, 200), action: str(x.action, 300) };
  if (imp || fin || d.note || d.kind.length || d.horizon || d.who || d.action) o[k] = d; }); return o; }   // a topic with details is kept when its ratings are cleared
/* ---------------- 💱 carbon pricing, border adjustments and the carbon credit framework (status checked November 2026; see docs/ESG-REGISTRY.md §7a) ---------------- */
// kind: Carbon price (a tax or an ETS on your own emissions) · Border adjustment (a charge on embedded emissions of imports) · Crediting (who issues credits) · Integrity (how to judge and claim credits)
export const CARBON_SCHEMES = [
  { id: 'EU_CBAM', kind: 'Border adjustment', region: 'European Union', name: 'EU Carbon Border Adjustment Mechanism (CBAM)', status: 'Definitive regime since 1 January 2026',
    note: 'Iron and steel, aluminium, cement, fertilisers, hydrogen and electricity imported into the EU. Importers above 50 tonnes a year must be authorised declarants. Certificates are priced on EU ETS auctions (quarterly average in 2026, weekly from 2027); sales open 1 February 2027 and the first declaration and surrender for 2026 imports is due 30 September 2027. A carbon price paid in the country of origin can be deducted.', credits: 'No offsets; only a carbon price effectively paid at origin reduces the charge.' },
  { id: 'UK_CBAM', kind: 'Border adjustment', region: 'United Kingdom', name: 'UK Carbon Border Adjustment Mechanism', status: 'Starts 1 January 2027 (no transitional period)',
    note: 'A tax on the embodied direct emissions of aluminium, cement, fertiliser, hydrogen, and iron and steel goods imported into the UK; electricity and indirect emissions are out of scope at the start. First accounting period is calendar 2027, with the return and payment due 31 May 2028, then quarterly.', credits: 'No offsets; relief for carbon prices paid overseas.' },
  { id: 'EU_ETS', kind: 'Carbon price', region: 'European Union', name: 'EU Emissions Trading System', status: 'In force', note: 'Cap-and-trade for power, industry, aviation and maritime in the EU; sets the price used for CBAM certificates.', credits: 'No international credits.' },
  { id: 'UK_ETS', kind: 'Carbon price', region: 'United Kingdom', name: 'UK Emissions Trading Scheme', status: 'In force', note: 'Cap-and-trade for power, industry and aviation; the reference for the UK CBAM rate.', credits: 'No international credits.' },
  { id: 'AU_SGM', kind: 'Carbon price', region: 'Australia', name: 'Safeguard Mechanism (baselines, ACCUs and SMCs)', status: 'In force; 2026-27 review under way',
    note: 'Facilities over 100,000 tCO2e of Scope 1 have production-adjusted baselines that decline 4.9% a year to 2030. Emissions above the baseline are covered by surrendering ACCUs or Safeguard Mechanism Credits (SMCs); facilities below earn SMCs. Data comes from NGER.', credits: 'ACCUs and SMCs (domestic).' },
  { id: 'SG_TAX', kind: 'Carbon price', region: 'Singapore', name: 'Singapore carbon tax and International Carbon Credit framework', status: 'S$45/tCO2e for 2026 and 2027',
    note: 'Facilities emitting 25,000 tCO2e or more. The rate rose from S$25 to S$45 per tonne in 2026, heading for S$50-80 by 2030.', credits: 'Eligible international carbon credits (from countries with an implementation agreement, with corresponding adjustments) for up to 5% of taxable emissions; unused 2025 quota carried into 2026.' },
  { id: 'MY_TAX', kind: 'Carbon price', region: 'Malaysia', name: 'Malaysia carbon tax and National Carbon Market Policy', status: 'Carbon tax deferred (October 2026); Climate Change Bill pending',
    note: 'Announced for iron and steel and energy from 2026, now deferred until the policy and enforcement framework (Climate Change Act) is in place. The National Carbon Market Policy was launched in April 2026; Bursa Carbon Exchange (BCX) trades voluntary credits, with nature-based supply from the Malaysia Forest Fund.', credits: 'Domestic credit verification under the National Carbon Market Policy; BCX contracts.' },
  { id: 'JP_GXETS', kind: 'Carbon price', region: 'Japan', name: 'Japan GX-ETS', status: 'Mandatory from April 2026 (Phase 2, FY2026-2032)', note: 'Companies over 100,000 tCO2e of Scope 1; first allocations in 2027, with a price floor and ceiling.', credits: 'J-Credits and JCM credits for up to 10% of emissions.' },
  { id: 'CN_ETS', kind: 'Carbon price', region: 'China', name: 'China national ETS', status: 'In force; expanding beyond power', note: 'Intensity-based ETS for power, being extended to steel, cement and aluminium.', credits: 'CCER (domestic) within limits.' },
  { id: 'CORSIA', kind: 'Carbon price', region: 'International aviation', name: 'ICAO CORSIA', status: 'First phase 2024-2026', note: 'Airlines offset growth in international aviation emissions above the baseline.', credits: 'CORSIA-eligible emissions units (with host-country letters of authorisation).' },
  { id: 'ART62', kind: 'Crediting', region: 'Paris Agreement', name: 'Article 6.2 cooperative approaches (ITMOs)', status: 'Operating bilaterally', note: 'Countries trade authorised mitigation outcomes with corresponding adjustments, for example Singapore and Japan (JCM) with host countries.', credits: 'ITMOs with corresponding adjustments.' },
  { id: 'ART64', kind: 'Crediting', region: 'Paris Agreement', name: 'Article 6.4 Paris Agreement Crediting Mechanism (PACM)', status: 'First credits approved February 2026', note: 'The UN-supervised mechanism replacing the CDM; issues A6.4ERs, authorised or as mitigation contributions.', credits: 'A6.4ERs.' },
  { id: 'ACCU', kind: 'Crediting', region: 'Australia', name: 'ACCU Scheme (Clean Energy Regulator)', status: 'In force', note: 'Australian Carbon Credit Units from registered projects under approved methods.', credits: 'ACCUs.' },
  { id: 'VCS', kind: 'Crediting', region: 'Global', name: 'Verra VCS, Gold Standard and other independent standards', status: 'In force', note: 'The main voluntary crediting programmes; check the ICVCM CCP label on the methodology.', credits: 'VCUs, GS VERs and others.' },
  { id: 'ICVCM', kind: 'Integrity', region: 'Global', name: 'ICVCM Core Carbon Principles (CCP label)', status: 'Assessing programmes and methodologies', note: 'A quality threshold for credits: additionality, permanence, robust quantification, no double counting, safeguards.', credits: 'Prefer CCP-labelled credits.' },
  { id: 'VCMI', kind: 'Integrity', region: 'Global', name: 'VCMI Claims Code of Practice', status: 'In force', note: 'How a company may claim credit use (Silver, Gold, Platinum) once it is on track with science-based targets; Scope 3 Action claim.', credits: 'High-quality credits beyond the value chain.' },
  { id: 'SBTI', kind: 'Integrity', region: 'Global', name: 'SBTi Corporate Net-Zero Standard V2.0', status: 'Published June 2026; targets under V2 from 2027', note: 'Credits complement, never replace, reductions: an ongoing emissions responsibility for unabated emissions, and removals to neutralise residual emissions at net zero.', credits: 'Removals for residual emissions; credits for ongoing emissions responsibility.' },
  { id: 'ISO14068', kind: 'Integrity', region: 'Global', name: 'ISO 14068-1 Carbon neutrality', status: 'In force', note: 'Rules for carbon-neutral claims: reductions first, then offsetting with credits that meet quality criteria.', credits: 'Credits meeting the standard’s quality criteria.' }
];
// the EU CBAM factor: the share of embedded emissions that needs certificates as EU ETS free allocation is phased out (Directive 2003/87/EC Art 10a(1a))
export const CBAM_FACTOR = { 2026: 2.5, 2027: 5, 2028: 10, 2029: 22.5, 2030: 48.5, 2031: 61, 2032: 73.5, 2033: 86, 2034: 100 };
export const CBAM_GOODS = ['Iron and steel', 'Aluminium', 'Cement', 'Fertilisers', 'Hydrogen', 'Electricity'];
export const CREDIT_STANDARDS = ['Verra VCS', 'Gold Standard', 'ACCU (Australia)', 'Article 6.4 PACM (A6.4ER)', 'Article 6.2 ITMO', 'J-Credit', 'JCM', 'Global Carbon Council', 'Puro.earth', 'Isometric', 'Bursa Carbon Exchange listing', 'Other'];
export const CREDIT_USES = ['Compliance (carbon tax or ETS)', 'Ongoing emissions responsibility (contribution)', 'Neutralise residual emissions (net zero)', 'Carbon-neutral claim (ISO 14068-1)', 'Not decided'];
const YNU = ['Yes', 'No', 'Unknown'], CA = ['Yes', 'No', 'Not needed', 'Unknown'], SV = ['Actual (verified)', 'Default values'];
const SCHEME_IDS = new Set(CARBON_SCHEMES.map((x) => x.id));
function cleanPricing(p) {
  p = p && typeof p === 'object' ? p : {};
  return { schemes: arr(p.schemes, 20).map(String).filter((x) => SCHEME_IDS.has(x)), euaPrice: num(p.euaPrice), ukRate: num(p.ukRate),
    cbam: arr(p.cbam, 40).map((x) => { x = x && typeof x === 'object' ? x : {}; return { id: str(x.id, 20).replace(/[^A-Za-z0-9]/g, '') || uid(), market: x.market === 'UK' ? 'UK' : 'EU', good: CBAM_GOODS.includes(x.good) ? x.good : 'Iron and steel', cn: str(x.cn, 20), dest: str(x.dest, 80),
      tonnes: num(x.tonnes), see: num(x.see), bench: num(x.bench), paid: num(x.paid), sv: SV.includes(x.sv) ? x.sv : 'Default values', note: str(x.note, 300) }; }).filter((x) => x.tonnes != null || x.cn || x.dest),
    exp: arr(p.exp, 20).map((x) => { x = x && typeof x === 'object' ? x : {}; return { id: str(x.id, 20).replace(/[^A-Za-z0-9]/g, '') || uid(), scheme: SCHEME_IDS.has(x.scheme) ? x.scheme : '', site: str(x.site, 120), covered: num(x.covered), baseline: num(x.baseline), price: num(x.price), cur: str(x.cur, 6) || 'AUD', offsetPct: num(x.offsetPct), note: str(x.note, 300) }; }).filter((x) => x.site || x.covered != null) };
}
// 🏛 does a carbon price apply? Thresholds and sectors from each scheme's rules (country packs); direct (Scope 1) emissions are compared per facility,
//  so a company-wide Scope 1 below the threshold means no facility can be taxable. The cost through electricity tariffs is indirect.
export const SCHEME_RULES = {
  SG_TAX: { country: 'Singapore', offsetCap: 5, threshold: 25000, test: 'direct (Scope 1) emissions of 25,000 tCO2e or more a year per facility', indirect: 'passed through in electricity tariffs by taxable power generators' },
  AU_SGM: { country: 'Australia', threshold: 100000, test: 'Scope 1 emissions over 100,000 tCO2e a year per facility', indirect: 'none directly' },
  JP_GXETS: { country: 'Japan', threshold: 100000, test: 'Scope 1 emissions over 100,000 tCO2e a year per company', indirect: 'through electricity prices' },
  MY_TAX: { country: 'Malaysia', sectors: /iron|steel|energy|electric|power|utilit|oil|gas/i, deferred: true, test: 'announced for iron and steel and energy, and deferred until the Climate Change Act is in place', indirect: 'possible later through electricity tariffs' },
  CN_ETS: { country: 'China', sectors: /power|electric|steel|cement|alumin/i, test: 'power generation, then steel, cement and aluminium', indirect: 'through electricity prices' },
  EU_ETS: { sectors: /power|electric|steel|cement|alumin|chemical|petro|refin|airline|aviation|shipping|marine|glass|paper|fertil/i, test: 'power, heavy industry, aviation and maritime in the EU', indirect: 'through electricity prices' },
  UK_ETS: { sectors: /power|electric|steel|cement|alumin|chemical|petro|refin|airline|aviation|glass|paper/i, test: 'power, heavy industry and aviation in the UK', indirect: 'through electricity prices' } };
export function schemeScreen(e, em) {
  const ids = ((e.pricing || {}).schemes || []).filter((id) => SCHEME_RULES[id]), s1 = em ? em.s1t : null, ind = (e.org || {}).industry || '';
  return ids.map((id) => { const R = SCHEME_RULES[id], name = (CARBON_SCHEMES.find((x) => x.id === id) || {}).name || id;
    if (R.deferred) return { id, name, applies: false, why: 'Not in force: ' + R.test + '.', indirect: R.indirect };
    if (R.threshold && s1 != null && s1 < R.threshold) return { id, name, applies: false, why: 'Below the threshold: total Scope 1 is ' + Math.round(s1).toLocaleString('en-AU') + ' tCO2e, and the scheme covers ' + R.test + '.', indirect: R.indirect };
    if (R.sectors && !R.sectors.test(ind)) return { id, name, applies: false, why: 'Sector not covered: it applies to ' + R.test + '.', indirect: R.indirect };
    return { id, name, applies: true, why: 'Covers ' + R.test + '.', indirect: R.indirect }; });
}
// what the carbon prices cost, what CBAM exposes, and how strong the credits are
export function pricing(e, em) {
  const p = e.pricing || {}, eua = p.euaPrice, uk = p.ukRate;
  const yr0 = Number(String((e.org || {}).year || '').match(/\d{4}/) || 0) || new Date().getFullYear(), fac = yr0 >= 2034 ? 100 : CBAM_FACTOR[yr0] || (yr0 < 2026 ? 0 : 100);
  // EU: certificates = embedded − the free allocation adjustment (benchmark × the free allocation still given); UK: tax on embedded direct emissions;
  // both less the carbon price paid at origin, deducted on the emissions it was paid on, separately from the free allocation (Reg 2023/956 Art 9)
  const cb = (p.cbam || []).map((x) => { const emb = x.tonnes != null && x.see != null ? x.tonnes * x.see : null, rate = x.market === 'UK' ? uk : eua;
    const adj = x.market === 'EU' && emb != null && x.bench != null ? Math.min(emb, x.tonnes * x.bench * (1 - fac / 100)) : 0, liable = emb == null ? null : emb - adj;
    const cost = liable != null && rate != null ? Math.max(0, liable * rate - emb * (x.paid || 0)) : null; return { ...x, emb: r2(emb, 1), adj: r2(adj, 1), liable: r2(liable, 1), rate, cost: r2(cost, 0), cur: x.market === 'UK' ? 'GBP' : 'EUR' }; });
  const sum = (L, k, f) => r2(L.filter(f || (() => true)).reduce((a, x) => a + (x[k] || 0), 0), 0);
  // one line per scheme and facility (the last entered wins), and credits only up to what the scheme allows (Singapore: 5% of taxable emissions)
  const seen = new Map(); (p.exp || []).forEach((x) => seen.set((x.scheme || '') + '|' + String(x.site || '').trim().toLowerCase(), x));
  const ex = [...seen.values()].map((x) => { const cap = (SCHEME_RULES[x.scheme] || {}).offsetCap ?? 100, off = Math.min(cap, x.offsetPct || 0), liable = x.baseline != null && x.covered != null ? Math.max(0, x.covered - x.baseline) : x.covered; const net = liable != null && x.price != null ? liable * x.price * (1 - off / 100) : null;
    return { ...x, offsetPct: off, offsetCapped: (x.offsetPct || 0) > cap ? cap : undefined, liable: r2(liable, 0), cost: r2(net, 0) }; });
  const icp = (e.climate || {}).carbonPrice, shadow = icp != null && em ? r2(((em.s1t || 0) + (em.s2loc || 0)) * icp, 0) : null;
  const yr = Number(String((e.org || {}).year || '').match(/\d{4}/) || 0) || new Date().getFullYear();
  const cr = (e.credits || []).map((x) => { const flags = [];
    if (x.ccp !== 'Yes') flags.push('No ICVCM CCP label confirmed');
    if (/Compliance|Neutralise/.test(x.use || '') && x.ca !== 'Yes' && x.ca !== 'Not needed') flags.push('No corresponding adjustment confirmed');
    if (/Neutralise/.test(x.use || '') && !/^Removal/.test(x.type)) flags.push('Only removal credits can neutralise residual emissions');
    if (Number(x.vintage) && yr - Number(x.vintage) > 5) flags.push('Vintage more than five years old');
    if (!x.registry) flags.push('Registry not recorded');
    return { ...x, flags, quality: Math.max(0, 100 - flags.length * 25) }; });
  const credT = cr.reduce((a, x) => a + (x.t || 0), 0), hiQ = cr.filter((x) => !x.flags.length).reduce((a, x) => a + (x.t || 0), 0);
  return { screen: schemeScreen(e, em), schemes: p.schemes || [], eua, uk, cbamYear: yr0, cbamFactor: fac, cbam: cb, cbamEU: sum(cb, 'cost', (x) => x.cur === 'EUR'), cbamUK: sum(cb, 'cost', (x) => x.cur === 'GBP'), cbamEmb: sum(cb, 'emb'), exp: ex, shadow, icp,
    credits: cr, creditT: r2(credT, 0), highQualityPct: credT ? Math.round(hiQ / credT * 100) : null, byUse: cr.reduce((a, x) => { a[x.use || 'Not decided'] = r2((a[x.use || 'Not decided'] || 0) + (x.t || 0), 0); return a; }, {}) };
}
/* ---------------- 🧾 electricity bills: the evidence behind Scope 2 (read by the AI from the bill, checked by the user) ---------------- */
function cleanBills(L) {
  const seen = new Set();
  return arr(L, 400).map((x) => { x = x && typeof x === 'object' ? x : {}; let id = str(x.id, 20).replace(/[^A-Za-z0-9]/g, ''); if (!id || seen.has(id)) id = uid(); seen.add(id);
    return { id, file: str(x.file, 120), supplier: str(x.supplier, 80), site: str(x.site, 120), meter: str(x.meter, 40), from: /^\d{4}-\d{2}-\d{2}$/.test(String(x.from || '')) ? x.from : '', to: /^\d{4}-\d{2}-\d{2}$/.test(String(x.to || '')) ? x.to : '',
      kwh: num(x.kwh), green: num(x.green), cost: num(x.cost), cur: str(x.cur, 6), note: str(x.note, 200) }; }).filter((x) => x.kwh != null || x.supplier || x.file);
}
export function billsSum(e) {
  const L = e.bills || [], kwh = L.reduce((a, x) => a + (x.kwh || 0), 0), green = L.reduce((a, x) => a + (x.green || 0), 0), cost = L.reduce((a, x) => { if (x.cost != null) { const k = x.cur || 'unknown currency'; a[k] = r2((a[k] || 0) + x.cost, 2); } return a; }, {});   // costs are added per currency, never across
  const days = L.reduce((a, x) => a + (x.from && x.to ? Math.max(0, (Date.parse(x.to) - Date.parse(x.from)) / 864e5 + 1) : 0), 0);
  return { n: L.length, mwh: r2(kwh / 1000, 3), greenMwh: r2(green / 1000, 3), cost, days: Math.round(days), sites: [...new Set(L.map((x) => x.site).filter(Boolean))].length };
}
// where each emission factor came from: { 'carbon.fElec': { id: 'EF12', label: 'NGA 2025-26 · New South Wales', value: 0.64 } } (only for the factor fields)
const EF_FIELDS = new Set(['carbon.fDiesel', 'carbon.fPetrol', 'carbon.fJet', 'carbon.fLpg', 'carbon.fGas', 'carbon.fElec', 'carbon.refGwp', 'scope3.fPurch', 'scope3.fFreight', 'scope3.fLandfill', 'scope3.fRecycled', 'scope3.fAir', 'scope3.fCar', 'scope3.fHotel', 'scope3.fCommute', 'scope3.fWater']);
function cleanEfSrc(o) { const out = {}; if (o && typeof o === 'object') Object.keys(o).slice(0, 30).forEach((k) => { const x = o[k]; if (EF_FIELDS.has(k) && x && typeof x === 'object') out[k] = { id: str(x.id, 12), label: str(x.label, 200), value: num(x.value) }; }); return out; }
// ids must be unique in a list (lists are edited by id): a repeated id gets a new one
const uniqIds = (L) => { const seen = new Set(L.map((x) => x.id).filter(Boolean)), done = new Set(); L.forEach((x) => { if (!x.id || done.has(x.id)) { let n; do n = uid(); while (seen.has(n)); x.id = n; seen.add(n); } done.add(x.id); }); return L; };
export function clean(e) {
  e = e && typeof e === 'object' ? e : {};
  const br = (e && e.brand) || {};
  const out = { brand: { logo: str(br.logo, 24).replace(/[^A-Za-z0-9]/g, ''), mag: cleanMagStyle(br.mag) }, std: arr(e.std, 80).map(String).filter((s) => STD_IDS.has(s)), matx: cleanMatx(e.matx), mat: cleanMat(keepRatings(e), cleanMatx(e.matx)), avoid: uniqIds(cleanAvoid(e.avoid)), achieve: uniqIds(cleanAchieve(e.achieve)), credits: uniqIds(cleanCredits(e.credits)), pricing: (() => { const P = cleanPricing(e.pricing); uniqIds(P.cbam); uniqIds(P.exp); return P; })(), bills: cleanBills(e.bills), efsrc: cleanEfSrc(e.efsrc), scen: SCN.cleanScen(e.scen) };
  SECTIONS.forEach((s) => { out[s.id] = cleanSection(s.id, e[s.id]); });
  out.govreg = cleanGovReg(e.govreg);   // ⚖️ how the organisation applies its governance code, theme by theme
  // a source record only stands while the field still holds its value (an import or a typed value replaces it)
  Object.keys(out.efsrc).forEach((fk) => { const [sec, key] = fk.split('.'), cur = (out[sec] || {})[key], src = out.efsrc[fk]; if (!(cur == null ? src.value == null : Number(cur) === Number(src.value))) delete out.efsrc[fk]; });
  return out;
}

/* ---------------- 🧮 the numbers ---------------- */
const has = (v) => v != null && v !== '';
// a state or city written instead of the country (a site "in Johor" is on the Malaysian grid)
const PLACES = [[/johor|penang|pulau pinang|selangor|kuala lumpur|\bkl\b|putrajaya|sabah|sarawak|melaka|malacca|perak|kedah|pahang|terengganu|kelantan|negeri sembilan|perlis|labuan|cyberjaya|shah alam|ipoh|kuching|kota kinabalu/i, 'Malaysia'],
  [/batam|jakarta|surabaya|bintan|bali/i, 'Indonesia'], [/sydney|melbourne|brisbane|perth|adelaide|nsw|victoria|queensland/i, 'Australia'], [/bangkok/i, 'Thailand'], [/ho chi minh|hanoi/i, 'Vietnam'], [/manila|cebu/i, 'Philippines'], [/dubai|abu dhabi/i, 'United Arab Emirates'], [/riyadh|jeddah/i, 'Saudi Arabia']];
export const placeCountry = (x) => { const t = String(x || ''); const h = PLACES.find((p) => p[0].test(t)); return h ? h[1] : t; };
// 🌏 the grid factor for a place: Australian states and Malaysia's three grids from the library, otherwise the country's own factor set
const AU_STATE = [[/new south wales|\bnsw\b|sydney|newcastle|wollongong|parramatta/i, 'New South Wales'], [/victoria|\bvic\b|melbourne|geelong|ballarat|bendigo|shepparton/i, 'Victoria'], [/queensland|\bqld\b|brisbane|gold coast|townsville|cairns/i, 'Queensland'],
  [/south australia|\bsa\b(?! ?\d)|adelaide|murray bridge/i, 'South Australia'], [/western australia|\bwa\b|perth/i, 'Western Australia (SWIS)'], [/tasmania|\btas\b|hobart|launceston/i, 'Tasmania'], [/northern territory|\bnt\b|darwin/i, 'Northern Territory'], [/australian capital territory|\bact\b|canberra/i, 'Australian Capital Territory']];
const MY_REGION = [[/sabah|kota kinabalu|sandakan|tawau|labuan/i, 'Sabah'], [/sarawak|kuching|miri|bintulu|sibu/i, 'Sarawak']];
const countryIn = (t) => { const c = placeCountry(t); if (COUNTRIES.some((x) => x[0] === c)) return c; const hit = COUNTRIES.find((x) => x[0].length > 3 && new RegExp('\\b' + x[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i').test(t)); return hit ? hit[0] : (AU_STATE.some((r) => r[0].test(t)) ? 'Australia' : ''); };
export function gridFor(place) {
  const t = String(place || ''), country = countryIn(t) || placeCountry(t);
  const region = country === 'Australia' ? ((AU_STATE.find((r) => r[0].test(t)) || [])[1] || '') : country === 'Malaysia' ? ((MY_REGION.find((r) => r[0].test(t)) || [])[1] || 'Peninsular Malaysia') : '';
  const lib = region && EF_LIBRARY.find((x) => x.field === 'carbon.fElec' && x.country === country && x.region === region);   // the first listed is the latest edition
  if (lib) return { country, region, factor: lib.value, label: lib.std + ' ' + lib.year + ' · ' + region };
  const k = fsetFor(country), F = FACTOR_SETS[k] || FACTOR_SETS.IPCC; if (k !== 'IPCC') return { country, region: '', factor: F.elec, label: F.label };
  const nat = EF_LIBRARY.find((x) => x.field === 'carbon.fElec' && x.country === country && (!x.region || /national/i.test(x.region)));   // Germany, Vietnam …: the national average in the library
  return nat ? { country, region: '', factor: nat.value, label: nat.std + ' ' + nat.year + ' · ' + country } : { country, region: '', factor: F.elec, label: F.label };
}
// entities and sites listed in another country: each needs its own electricity line, or its use is counted at the main country's factor
export function entityGrid(e, lines) {
  const o = e.org || {}, main = String(o.country || ''), text = String(o.entities || ''); if (!text.trim()) return [];
  const found = new Map(); text.split(/\n|;|\.\s/).forEach((seg) => { const c = countryIn(seg); if (c && c.toLowerCase() !== main.toLowerCase() && !found.has(c)) found.set(c, seg.trim().slice(0, 80)); });
  return [...found.entries()].map(([country, seg]) => { const g = gridFor(seg), have = (lines || []).filter((x) => countryIn(x.country) === country);
    return { country, place: seg, factor: g.factor, label: g.label, has: have.length > 0, mwh: have.reduce((a, x) => a + x.mwh, 0) }; });
}
function emissions(e) {
  const c = e.carbon || {}, s3 = e.scope3 || {}, set = FACTOR_SETS[c.fset] || FACTOR_SETS.IPCC;
  const f = (k, d) => (has(c[k]) ? c[k] : d), g = (k) => (has(s3[k]) ? s3[k] : S3_DEFAULTS[k]);
  const kgT = (q, fac) => (has(q) ? (q * fac) / 1000 : null);
  const s1 = { diesel: kgT(c.diesel, f('fDiesel', set.diesel)), petrol: kgT(c.petrol, f('fPetrol', set.petrol)), jet: kgT(c.jet, f('fJet', set.jet)), lpg: kgT(c.lpg, f('fLpg', set.lpg)), gas: kgT(c.gas, f('fGas', set.gas)), refrig: kgT(c.refrig, has(c.refGwp) ? c.refGwp : 1924) };
  const elecF = f('fElec', set.elec);
  // electricity bought in other countries uses that country's grid factor (a Johor site on the Malaysian grid, not Singapore's): one line each, country · MWh · renewable MWh
  // "Malaysia · 4,200 · 0", "Australia - 6000 MWh", "Johor; 1200 MWh; 300": the first number is the MWh, the second the renewable MWh
  const nOf = (x) => { const m = String(x || '').replace(/,(?=\d{3}\b)/g, '').match(/\d+(?:\.\d+)?/); return m ? Number(m[0]) : 0; };
  const other = String(c.elecOther || '').split(/\n+/).map((l) => l.split(/[·|;\t]|\s[-–]\s/.test(l) ? /\s*(?:[·|;\t]|\s[-–]\s)\s*/ : /\s*,(?!\d{3}\b)\s*/).map((x) => x.trim())).filter((p) => p[0] && nOf(p[1]) > 0)   // "Sydney, NSW · 12 · 0": a comma splits only when there is no other separator
    .slice(0, 20).map((p) => { const mwh = nOf(p[1]), g = Math.max(0, Math.min(mwh, nOf(p[2]))), gr = gridFor(p[0]), own = p[3] != null && nOf(p[3]) > 0 && nOf(p[3]) < 3 ? nOf(p[3]) : null, fx = own != null ? own : gr.factor;   // a state or region gets its own factor (Sydney: NSW); a 4th value is a factor you typed (kgCO2e/kWh)
      return { country: p[0], mwh, green: g, factor: fx, set: own != null ? 'Factor typed for this line' : gr.label, loc: mwh * fx, mkt: Math.max(0, mwh - g) * fx }; });
  const oMwh = other.reduce((a, x) => a + x.mwh, 0), oGreen = other.reduce((a, x) => a + x.green, 0), mainMwh = has(c.elec) ? Math.max(0, c.elec - oMwh) : null, mainGreen = Math.max(0, (c.green || 0) - oGreen);
  const s2loc = has(c.elec) ? mainMwh * elecF + other.reduce((a, x) => a + x.loc, 0) : null, s2mkt = has(c.elec) ? Math.max(0, mainMwh - mainGreen) * elecF + other.reduce((a, x) => a + x.mkt, 0) : null;
  const hq = gridFor((e.org || {}).address || ''), hqOwn = has(c.fElec) && hq.region && hq.country === (e.org || {}).country && Math.abs(c.fElec - hq.factor) < 1e-9;   // the main factor is the head office's state: say so
  const elecSites = has(c.elec) ? [{ country: hqOwn ? (e.org || {}).address : (e.org || {}).country || 'Main country', mwh: mainMwh, green: Math.min(mainGreen, mainMwh), factor: elecF, set: hqOwn ? hq.label : set.label, loc: r2(mainMwh * elecF, 3), mkt: r2(Math.max(0, mainMwh - mainGreen) * elecF, 3) }]
    .concat(other.map((x) => ({ ...x, loc: r2(x.loc, 3), mkt: r2(x.mkt, 3) }))) : [];
  const greenOver = has(c.green) && has(c.elec) && (mainGreen > mainMwh + 0.5 || (c.green || 0) > c.elec + 0.5);
  const otherOver = has(c.elec) && oMwh > c.elec + 0.5;   // other countries' electricity is part of the total bought, so it cannot be larger   // renewable claimed beyond the electricity it can cover
  const s3c = { purch: has(s3.purch) ? s3.purch * g('fPurch') : null, supplier: has(s3.supplierT) ? s3.supplierT : null, freight: kgT(s3.freight, g('fFreight')), landfill: has(s3.landfill) ? s3.landfill * g('fLandfill') : null, recycled: has(s3.recycled) ? s3.recycled * g('fRecycled') : null,
    air: kgT(s3.air, g('fAir')), car: kgT(s3.car, g('fCar')), hotel: kgT(s3.hotel, g('fHotel')), commute: kgT(s3.commute, g('fCommute')), water: kgT(s3.water, g('fWater')),
    capex: has(s3.capex) ? s3.capex * g('fPurch') : null, fuelEnergy: null };
  // Cat 3, estimated unless switched off: well-to-tank of fuels (UK DESNZ 2025: diesel 0.611, petrol 0.581 kgCO2e/L, natural gas 8.39 kgCO2e/GJ) and grid losses (6% unless given)
  if (s3.cat3 !== 'Not included' && (has(c.diesel) || has(c.petrol) || has(c.gas) || s2loc)) { const loss = has(s3.tdLoss) ? s3.tdLoss : 6;
    s3c.fuelEnergy = ((c.diesel || 0) * 0.611 + (c.petrol || 0) * 0.581 + (c.gas || 0) * 8.39) / 1000 + (s2loc || 0) * loss / 100; }
  const sum = (o) => Object.values(o).reduce((a, v) => a + (v || 0), 0), anyOf = (o) => Object.values(o).some((v) => v != null);
  const S1 = anyOf(s1) ? sum(s1) : null, S3 = anyOf(s3c) ? sum(s3c) : null, total = S1 == null && s2loc == null && S3 == null ? null : (S1 || 0) + (s2loc || 0) + (S3 || 0);   // nothing measured is not zero
  const rev = (e.org || {}).revenue, fte = (e.workforce || {}).fte || (e.org || {}).employees;
  // energy: what was entered, or fuels and electricity converted to MWh (GJ = L × energy content)
  const ec = { diesel: 0.0386, petrol: 0.0342, jet: 0.0367, lpg: 0.0257 }, gj = ['diesel', 'petrol', 'jet', 'lpg'].reduce((a, k) => a + (c[k] || 0) * ec[k], 0) + (c.gas || 0);
  const energy = has((e.resources || {}).energyMWh) ? e.resources.energyMWh : (gj || c.elec ? r2(gj / 3.6 + (c.elec || 0), 1) : null);
  const s12 = S1 == null && s2loc == null ? null : (S1 || 0) + (s2loc || 0), s12m = S1 == null && s2mkt == null ? null : (S1 || 0) + (s2mkt || 0);
  // 🧮 when the base year is this reporting year and no base-year figures are typed, this year's Scope 1 and 2 are the base year (on each basis)
  const baseAuto = !has(c.baseT) && !has(c.baseTMkt) && s12 != null && baseIsThisYear(e);
  let base0 = baseAuto ? r2(s12, 3) : c.baseT, baseM0 = baseAuto ? r2(s12m, 3) : c.baseTMkt; const bench = INTENSITY[(e.org || {}).industry];
  const totalM = S1 == null && s2mkt == null && S3 == null ? null : (S1 || 0) + (s2mkt || 0) + (S3 || 0), basis = c.baseBasis === 'Market-based' ? 'Market-based' : 'Location-based';
  // a single base-year figure entered before the two bases were separated belongs to the target's basis
  const base = c.baseBasis === 'Market-based' && !(baseM0 > 0) ? null : base0, baseM = c.baseBasis === 'Market-based' && !(baseM0 > 0) ? base0 : baseM0;
  const chg = (v, b = base) => (b > 0 && v != null ? r2((v / b - 1) * 100, 1) : null);   // each basis against the base year on the same basis
  return { baseAuto, s1: Object.fromEntries(Object.entries(s1).map(([k, v]) => [k, r2(v, 3)])), s1t: r2(S1, 3), s2loc: r2(s2loc, 3), s2mkt: r2(s2mkt, 3), s3: Object.fromEntries(Object.entries(s3c).map(([k, v]) => [k, r2(v, 3)])), s3t: r2(S3, 3), total: r2(total, 3), totalMkt: r2(totalM, 3), s12: r2(s12, 3), s12mkt: r2(s12m, 3),
    // both intensities are on Scope 1 and 2, location-based (said wherever they are shown)
    intensity: rev && s12 != null ? r2(s12 / rev, 2) : null, perFte: fte && s12 != null ? r2(s12 / fte, 2) : null, intensityBasis: 'Scope 1 and 2 (location-based)', bench: bench || null, vsBench: rev && bench && s12 != null ? r2((s12 / rev / bench - 1) * 100, 1) : null, energy, elecFactor: elecF, set: c.fset || 'IPCC', setLabel: set.label,
    elecSites, entityGrid: entityGrid(e, other), greenOver, otherOver, baseBasis: basis, baseLoc: base > 0 ? base : null, baseMkt: baseM > 0 ? baseM : null, vsBaseLoc: chg(s12), vsBaseMkt: chg(s12m, baseM), vsBase: basis === 'Market-based' ? chg(s12m, baseM) : chg(s12), vsBaseTotal: null, cars: total == null ? null : r2(total / 4.6, 1) };
}
const yes = (v) => v === 'Yes' || v === 'Certified' || v === 'Validated' || v === 'Integrated' || v === 'Formal' || v === 'Deployed' || v === 'Formal and published';
const part = (v) => v === 'Partly' || v === 'Committed' || v === 'Working towards it' || v === 'Basic' || v === 'Manual';
const pts = (v, full, half) => (yes(v) ? full : part(v) ? (half == null ? full / 2 : half) : 0);
// Environment maturity (out of 100): measured, managed, performing, planning for climate
function envScore(e, em) {
  const c = e.carbon || {}, s3 = e.scope3 || {}, r = e.resources || {}, k = e.climate || {}; let p = 0; const why = [];
  const s3n = ['purch', 'freight', 'landfill', 'air', 'car', 'hotel', 'commute', 'water'].filter((x) => has(s3[x])).length;
  p += em.s1t != null ? 12 : 0; p += em.s2loc != null ? 8 : 0; p += Math.min(10, s3n * 2); p += c.fset ? 3 : 0; p += has(c.baseYear) && (has(c.baseT) || em.baseAuto) ? 4 : 0;   // measured (37)
  p += has(r.waterWd) ? 4 : 0; p += has(r.wasteT) ? 4 : 0; p += pts(r.iso14001, 5, 2); p += has(r.envFines) && !r.envFines ? 3 : 0;   // managed (16)
  if (em.vsBench != null) p += em.vsBench <= -50 ? 15 : em.vsBench <= -30 ? 12 : em.vsBench <= 0 ? 9 : em.vsBench <= 30 ? 5 : 2;   // performing (15 + 7)
  p += Math.min(7, (r.renewPct || 0) / 100 * 7);
  p += has(k.tgtPct) && has(k.tgtYear) ? 6 : 0; p += has(k.netZero) ? 3 : 0; p += pts(k.sbti, 4, 2); p += pts(k.scenario, 4); p += pts(k.transition, 4); p += pts(k.boardClimate, 4);   // climate (25)
  if (em.vsBench == null) why.push('Add revenue and the industry to compare emissions intensity with the sector.');
  if (!s3n) why.push('No Scope 3 categories yet: start with purchases, travel and waste.');
  if (!has(k.tgtPct)) why.push('No emissions reduction target yet.');
  return { score: Math.round(Math.min(100, p)), why };
}
// Social (out of 100): from the GKH Social Intelligence tool, with women in management measured against management (not the whole workforce)
function socScore(e) {
  const w = e.workforce || {}, h = e.rights || {}, m = e.community || {}; let core = 0, opt = 0; const why = [];
  const wp = w.fte ? (w.women || 0) / w.fte * 100 : null, mp = w.mgmt ? (w.womenMgmt || 0) / w.mgmt * 100 : null;
  core += wp == null ? 0 : wp >= 40 ? 8 : wp >= 25 ? 6 : wp >= 12 ? 3 : 1; core += mp == null ? 0 : mp >= 40 ? 7 : mp >= 25 ? 5 : mp >= 12 ? 2 : 1;
  core += has(w.safetyTrain) ? (w.safetyTrain >= 95 ? 7 : w.safetyTrain >= 80 ? 5 : w.safetyTrain >= 60 ? 2 : 0) : 0;
  core += has(w.ltifr) ? (w.ltifr <= 0.5 ? 7 : w.ltifr <= 1.2 ? 5 : w.ltifr <= 2 ? 3 : 1) : 0;
  core -= (w.deaths || 0) > 0 ? 6 : 0; core -= Math.min(3, Math.floor((w.injuries || 0) / 5));
  core += pts(h.hrPolicy, 4) + pts(h.antiDisc, 3) + pts(h.sWhistle, 4) + pts(h.psycho, 3) + pts(h.childLabour, 4) + pts(h.modernSlavery, 3) + pts(h.livingWage, 2);
  core += has(w.under18) && !w.under18 ? 4 : 0;
  const rs = rightsScope((e.org || {}).country, e.org || {});   // ⚖ the Indigenous items count only where the main country of operation recognises Indigenous peoples
  if (rs.indigenous) { core += h.indigPolicy === 'Yes' ? 3 : h.indigPolicy === 'Not applicable' ? 2 : 0; core += (h.indigPct || 0) >= 3 ? 2 : (h.indigPct || 0) >= 1 ? 1 : 0; }
  core += has(w.trainHrs) ? Math.min(4, w.trainHrs / 6) : 0; core += has(w.payGap) ? (Math.abs(w.payGap) <= 5 ? 4 : Math.abs(w.payGap) <= 12 ? 2 : 0) : 0;
  core = Math.max(0, Math.min(75, core * 75 / (rs.indigenous ? 69 : 64)));   // the core items add up to 69 at best (64 without the Indigenous items): scaled onto the documented 75 points
  opt += pts(m.dei, 4) + pts(m.parental, 3) + pts(m.wellbeing, 3); opt += Math.min(4, (m.invest || 0) / 50000); opt += Math.min(4, (m.supAudit || 0) / 20); opt += Math.min(3, (m.localPct || 0) / 25);
  opt += Math.min(2, (m.divHires || 0) / 20); opt += m.grievance === 'Formal and published' ? 2 : m.grievance === 'Basic' ? 1 : 0; opt = Math.min(25, opt);
  if ((w.deaths || 0) > 0 && !String(w.incidents || '').trim()) why.push('A fatality in the year: report it openly. Write the investigation and actions under "Fatalities and serious incidents" at the end of Workforce & safety.');
  if (!has(w.ltifr)) why.push('Add the LTIFR (lost time injuries per million hours).');
  if (h.childLabour !== 'Yes') why.push('Confirm child labour checks across operations and suppliers.');
  if (rs.msLaw && h.modernSlavery !== 'Yes') why.push('Modern slavery statement: ' + rs.msNote);
  if (!rs.resolved) why.push('The country "' + rs.country + '" is not recognised: choose it from the list so the rules of that jurisdiction apply.');
  return { score: Math.round(core + opt), core: Math.round(core), opt: Math.round(opt), womenPct: r2(wp, 1), womenMgmtPct: r2(mp, 1), rightsScope: rs, why };
}
// the certifications beyond the core three ISO standards (each adds to the certifications spoke of the radar)
const OTHER_CERTS = ['iso50001', 'iso14064', 'iso37001', 'iso37301', 'iso22301', 'iso27701', 'iso42001', 'soc2', 'sa8000', 'bcorp', 'foodSafety', 'palm', 'forest', 'greenBuilding'];
// ratings and systems that also count on the certifications spoke: EcoVadis Gold or Platinum, a CDP A score, a deployed ESG or EHS system
const strongRatings = (c) => (['Platinum', 'Gold'].includes(c.ecovadis) ? 1 : 0) + (/^A/.test(c.cdp || '') ? 1 : 0) + (yes(c.esgPlatform) ? 1 : 0) + (yes(c.ehsSystem) ? 1 : 0);
// Governance (out of 100) and the GRI 2 alignment index: from the GKH Governance Intelligence tool
function govScore(e) {
  const b = e.board || {}, t = e.ethics || {}, c = e.certs || {}; let core = 0, opt = 0, gri = 0; const why = [];
  const bw = b.boardSize ? (b.boardWomen || 0) / b.boardSize * 100 : null, ip = b.indepPct;
  core += bw == null ? 0 : bw >= 30 ? 8 : bw >= 20 ? 6 : bw >= 10 ? 3 : 0; core += ip == null ? 0 : ip >= 50 ? 10 : ip >= 33 ? 7 : ip >= 20 ? 3 : 0;
  core += pts(b.chairSep, 4) + pts(t.code, 6) + pts(t.gWhistle, 7) + pts(t.antiCorrupt, 6) + pts(t.erm, 6, 3) + pts(t.audit, 5) + pts(t.cyber, 5) + pts(b.susCommittee, 6) + pts(b.indepSus, 4) + pts(t.tax, 3);
  core += has(t.corruptCases) && !t.corruptCases ? 3 : 0; core += Math.min(2, (t.abcTrain || 0) / 50); core = Math.min(75, core);
  opt += pts(c.iso45001, 4) + pts(c.iso27001, 4) + pts(c.iso9001, 3) + pts(c.grc, 3, 1) + pts(t.privacy, 3, 1) + pts(t.political, 2) + pts(b.execEsg, 2) + pts(b.boardTrain, 2) + pts(c.susReport, 2);
  opt += pts(c.iso37001, 3) + pts(c.iso37301, 2) + pts(c.iso22301, 2) + pts(c.iso27701, 2) + pts(c.iso42001, 1) + pts(c.soc2, 1) + pts(c.sa8000, 2) + pts(c.bcorp, 2) + pts(c.iso14064 === 'Verified' ? 'Yes' : c.iso14064, 2) + pts(c.esgPlatform, 2, 1) + pts(c.ehsSystem, 1) + pts(c.erpEsg, 1)
    + ['iso50001', 'foodSafety', 'palm', 'forest', 'greenBuilding'].reduce((n, k) => n + pts(c[k], 1), 0)
    + (['Platinum', 'Gold'].includes(c.ecovadis) ? 2 : ['Silver', 'Bronze'].includes(c.ecovadis) ? 1 : 0) + (/^A/.test(c.cdp || '') ? 2 : /^B/.test(c.cdp || '') ? 1 : 0); opt = Math.min(25, opt);
  gri += ip == null ? 0 : ip >= 33 ? 20 : ip >= 20 ? 12 : 5; gri += pts(t.code, 15) + pts(t.gWhistle, 15) + pts(b.susCommittee, 15) + pts(b.indepSus, 12) + pts(t.antiCorrupt, 10) + pts(t.audit, 8) + pts(t.tax, 5); gri = Math.min(100, gri);
  const radar = [['Board independence', Math.min(100, ip || 0)], ['Ethics and whistleblowing', (yes(t.code) ? 50 : 0) + (yes(t.gWhistle) ? 50 : 0)], ['Sustainability oversight', (yes(b.susCommittee) ? 60 : 0) + (yes(b.indepSus) ? 40 : 0)],
    ['Certifications', Math.min(100, (yes(c.iso45001) ? 35 : 0) + (yes(c.iso27001) ? 35 : 0) + (yes(c.iso9001) ? 30 : 0) + 10 * OTHER_CERTS.filter((k) => yes(c[k]) || c[k] === 'Verified').length + 10 * strongRatings(c))], ['Risk and audit', (yes(t.erm) ? 50 : part(t.erm) ? 25 : 0) + (yes(t.audit) ? 50 : 0)], ['Anti-corruption', yes(t.antiCorrupt) ? (t.corruptCases ? 60 : 100) : 0]];
  if (ip != null && ip < 50) why.push('Fewer than half the directors are independent.');
  if (!yes(b.susCommittee)) why.push('No board sustainability committee yet.');
  return { score: Math.round(core + opt), core: Math.round(core), opt: Math.round(opt), gri: Math.round(gri), boardWomenPct: r2(bw, 1), radar, why };
}
// a Yes, a figure or text counts in full; No, Partly or Working towards it count as partly disclosed
const WEAK = /^(No|Partly|Working towards it|Not started|Not rated|None yet|Planned.*|Committed|Under way|In progress)$/;
function fieldPart(e, f) { if (f.startsWith('govreg.')) return govPart(e.govreg, f.slice(7)); const v = fieldHas(e, f); if (!v) return 0; const [s, k] = f.split('.'); return k && WEAK.test(String(((e[s] || {})[k]) ?? '')) ? 0.5 : 1; }
function fieldHas(e, f) { if (f.startsWith('govreg.')) return govPart(e.govreg, f.slice(7)) > 0; if (f === 'mat') return Object.values(e.mat || {}).filter((v) => v.imp || v.fin).length >= 3; if (f === 'credits' || f === 'avoid') return (e[f] || []).length > 0; if (f === 'pricing') return !!((e.pricing || {}).cbam || []).length || !!((e.pricing || {}).exp || []).length; const [s, k] = f.split('.'); return has((e[s] || {})[k]); }
// a disclosure that does not apply to this organisation is marked so in the index, with the reason, and is not counted as a gap
function notApplicable(e, d) { const ind = (e.org || {}).industry || '';
  if (d.std === 'PCAF' && !/bank|financ|insur|invest|asset manag|fund|lend/i.test(ind)) return 'Financed emissions apply to banks, insurers and investors';
  if (d.std === 'ISO14064_2' && !(e.avoid || []).length) return 'No GHG reduction or removal projects in the year';
  return ''; }
export function coverage(e) {
  const by = {};
  DISCLOSURES.forEach((d) => { const n = d.fields.reduce((a, f) => a + fieldPart(e, f), 0), na = notApplicable(e, d), st = na ? 'Not applicable' : n === d.fields.length ? 'Reported' : n ? 'Partly' : 'Not yet'; (by[d.std] = by[d.std] || []).push({ ...d, status: st, why: na || undefined }); });
  const pct = {}; Object.keys(by).forEach((s) => { const L = by[s].filter((d) => d.status !== 'Not applicable'); pct[s] = L.length ? Math.round(L.reduce((a, d) => a + (d.status === 'Reported' ? 1 : d.status === 'Partly' ? 0.5 : 0), 0) / L.length * 100) : 100; });
  return { by, pct };
}
export function compute(e) {
  const em = emissions(e), E = envScore(e, em), S = socScore(e), G = govScore(e), cv = coverage(e), chosen = (e.std || []).length ? e.std : ['IFRS_S2', 'GRI'];
  const readiness = Math.round(chosen.reduce((a, s) => a + (cv.pct[s] || 0), 0) / chosen.length);
  const filled = SECTIONS.filter((s) => s.id !== 'org').map((s) => ({ id: s.id, pillar: PILLAR_OF[s.id], n: s.fields.filter((f) => has((e[s.id] || {})[f[0]])).length, of: s.fields.length }));
  return { size: SIZE.bandOf(e), govFit: govApplies(e), method: METHOD, em, env: E, soc: S, gov: G, esg: Math.round((E.score + S.score + G.score) / 3), coverage: cv.pct, readiness, filled, avoid: avoided(e), price: pricing(e, em), bills: billsSum(e), kf: keyFigures(em, e), laws: LR.register(e), eu: EUT.forReport(e, em, (INDUSTRY_GROUPS.find((g) => g[1].includes((e.org || {}).industry)) || [''])[0]), assurance: assuranceOf(e.org || {}), s3screen: scope3Screen(e, em), asrs: ASRS.forEntity(e), scen: SCN.analyse(e, em), needs: REQ.needs(e, ASRS.forEntity(e)) };
}

/* ---------------- 📂 storage ---------------- */
const summary = (e, c) => ({ id: e.id, rev: e.rev || 0, name: (e.org || {}).name || 'Untitled', year: (e.org || {}).year || '', industry: (e.org || {}).industry || '', updated: e.updated || 0, esg: c ? c.esg : null, total: c ? c.em.total : null, std: e.std || [] });
// 🧮 the base year: "2026", "FY2026" or "2025-26" read as a year; it is this report's year when it matches the reporting year or the period end
export function baseIsThisYear(e) { const o = e.org || {}, b = yearOf((e.carbon || {}).baseYear); if (!b) return false; return b === yearOf(o.year) || (!yearOf(o.year) && /^\d{4}-/.test(String(o.to || '')) && b === Number(String(o.to).slice(0, 4))); }
// the base-year Scope 1 and 2 (location- and market-based): this report's when the base year is this year, else the same organisation's report for that year in Champ
export async function baseFrom(id) {
  const e = await get(id); if (!e) return { error: 'This reporting entity was not found', code: 404 };
  const by = (e.carbon || {}).baseYear, b = yearOf(by), name = String((e.org || {}).name || '').trim();
  if (!b) return { error: 'Enter the base year first (for example 2024 or FY2024).', code: 400 };
  const pick = (x, from, rid) => { const em = compute(x).em || {}; const loc = em.s1t == null && em.s2loc == null ? null : r2((em.s1t || 0) + (em.s2loc || 0), 3), mkt = em.s1t == null && em.s2mkt == null ? null : r2((em.s1t || 0) + (em.s2mkt || 0), 3);
    return loc == null ? null : { loc, mkt, from, id: rid }; };
  if (baseIsThisYear(e)) { const r = pick(e, 'this report (the base year is the reporting year)', e.id); return r || { error: 'Enter this year\'s fuels and electricity first: the base year is this reporting year, so its emissions are this year\'s Scope 1 and 2.', code: 400 }; }
  const nm = (v) => String(v || '').toLowerCase().replace(/\b(sdn bhd|bhd|berhad|pty ltd|ltd|limited|inc|plc|llc)\b/g, '').replace(/[^a-z0-9]/g, '');
  const mine = (await list()).filter((x) => x.id !== e.id && nm(x.name) && nm(x.name) === nm(name) && yearOf(x.year) === b);
  for (const x of mine) { const o = await get(x.id); const r = o && pick(o, (o.org || {}).name + ' ' + ((o.org || {}).year || b) + ' report in Champ', o.id); if (r) return r; }
  return { error: 'Champ has no ' + (name || 'report') + ' report for ' + by + ' with its emissions. Type the base-year figures from that year\'s greenhouse gas inventory, or set up that year\'s report in Champ (＋ New report, same organisation name) and press 🧮 again.', code: 404 };
}
export async function list() { const i = (await kv.get('esg-index')) || { ents: {} }; return Object.values(i.ents || {}).sort((a, b) => (b.updated || 0) - (a.updated || 0)); }
export async function get(id) { id = String(id || '').replace(/[^A-Z0-9]/gi, '').slice(0, 24); if (!id) return null; const e = await kv.get('esg:' + id);
  if (e && ((isMY(e) && !e.nsrfAuto) || codeDue(e))) { let out = e; await kv.update('esg:' + id, (cur) => { if (!cur) return cur; if (nsrfOnce(cur)) logIt(cur, 'Champ', 'Standards: NSRF added, as the main country of operation is Malaysia'); const gc = codeOnce(cur); if (gc) logIt(cur, 'Champ', 'Standards: ' + gc.short + ' added, the governance code of the main country of operation'); out = cur; return cur; }); return out; }
  return e; }
// 🇲🇾 a report whose main country is Malaysia has the NSRF ticked, once: after that, unticking it is the person's choice
const isMY = (e) => { const c = countryOf((e.org || {}).country); return !!(c && c[1] === 'MY'); };
// ⚖️ the governance code of the main country of operation, ticked once per country (unticking it afterwards is kept)
const codeOf = (e) => { const c = countryOf((e.org || {}).country); return c ? GOV_BY_ISO[c[1]] || null : null; };
// ⚖️ who the code is for: a listed company is expected to apply it (apply or explain); a large unlisted company is encouraged to;
// for a small or medium unlisted company (most SMEs) it is voluntary, so Champ never ticks it for them (they can choose to use it)
const listedOf = (e) => { const l = String((e.org || {}).listing || '').trim(); return !!l && !/^(not listed|no|unlisted|private)$/i.test(l); };
export function govApplies(e) {
  const o = e.org || {}, b = SIZE.bandOf(e), g = codeOf(e);
  if (listedOf(e)) return { level: 'expected', listed: true, band: b.band, why: 'Listed (' + o.listing + '): the exchange expects its governance code to be applied, or departures explained, in the annual report.' };
  if (b.band === 'large') return { level: 'recommended', listed: false, band: b.band, why: 'Not listed, but a large company (' + b.signs.join(', ') + '): the code is not required, and applying it is good practice that banks, customers and investors look for.' };
  return { level: 'optional', listed: false, band: b.band, why: 'Not listed and a ' + String(b.label || 'smaller').toLowerCase() + ' company: ' + (g ? g.short : 'the governance code') + ' is written for listed companies and is voluntary here. Use it only if you want to; Champ scores this company on what fits its size.' };
}
const codeDue = (e) => { const g = codeOf(e); return !!g && e.govAuto !== g.id && listedOf(e); };
// ticked only for a listed company
function codeOnce(e) { const g = codeOf(e); if (!g || e.govAuto === g.id || !listedOf(e)) return null; e.govAuto = g.id; if ((e.std || []).includes(g.id)) return null; e.std = (e.std || []).concat(g.id); return g; }
export const govCodeFor = (e) => { const s = new Set(e.std || []), own = codeOf(e); return (own && s.has(own.id) ? own : GOV_CODES.find((g) => s.has(g.id))) || null; };
function nsrfOnce(e) { if (!isMY(e) || e.nsrfAuto) return false; e.nsrfAuto = 1; if ((e.std || []).includes('NSRF')) return false; e.std = (e.std || []).concat('NSRF'); return true; }
async function put(e) { await kv.set('esg:' + e.id, e); const c = compute(e); await kv.update('esg-index', (x) => { x.ents = x.ents || {}; x.ents[e.id] = summary(e, c); return x; }, () => ({ ents: {} })); return c; }
const logIt = (e, by, what) => { e.log = [{ at: Date.now(), by: str(by, 60), what: str(what, 600) }].concat(e.log || []).slice(0, 200); };
// the factor set for a country: its preset, else the first library set for it, else the IPCC defaults
export function fsetFor(country) { const pre = { Australia: 'NGA_AU', Malaysia: 'MY_EC', Singapore: 'SG_EMA', Thailand: 'TH_TGO', 'United Kingdom': 'UK_DESNZ', 'New Zealand': 'NZ_MFE', 'United States': 'US_EPA' }[country];
  if (pre && FACTOR_SETS[pre]) return pre; const lib = Object.keys(FACTOR_SETS).find((k) => FACTOR_SETS[k].group === country); return lib || 'IPCC'; }
// starting double-materiality ratings for an industry: its usual topics, the first three rated higher (a start for the assessment, not the result)
export function matFor(industry) { const L = SECTOR_TOPICS[industry] || []; return Object.fromEntries(L.map((k, i) => [k, i < 3 ? { imp: 4, fin: 3 } : i < 6 ? { imp: 3, fin: 3 } : { imp: 3, fin: 2 }])); }
export async function create(body, by) {
  const org = cleanSection('org', { name: body.name, year: body.year, industry: body.industry, country: body.country, currency: body.currency || 'AUD' });
  if (!org.name) return { error: 'Give the organisation a name' };
  // the country brings its currency, its usual standards and its emission factors; the industry brings its usual material topics
  const cty = countryOf(org.country); if (cty) { org.country = cty[0]; if (!body.currency) org.currency = cty[2]; }   // the country's own spelling, so its factors are found
  const e = { id: uid(), rev: 1, created: Date.now(), updated: Date.now(), by: str(by, 60), std: stdFor(org.country).filter((x) => !GOV_CODES.some((g) => g.id === x)), nsrfAuto: countryOf(org.country) && countryOf(org.country)[1] === 'MY' ? 1 : undefined,   // ⚖️ the governance code waits until the company is marked listed (it is voluntary for an unlisted one)
    mat: matFor(org.industry), avoid: [], credits: [], insights: {}, docs: [], log: [] };
  SECTIONS.forEach((s) => { e[s.id] = s.id === 'org' ? org : {}; });
  e.carbon.fset = fsetFor(org.country);
  logIt(e, by, 'Reporting entity created: ' + org.name + (org.year ? ' ' + org.year : ''));
  const c = await put(e); return { entity: e, calc: c };
}
export async function save(id, body, by) {
  id = String(id || '').replace(/[^A-Z0-9]/gi, '').slice(0, 24); if (!id) return { error: 'This reporting entity was not found', code: 404 };
  let res = null;
  // compare-and-set: the revision check and the write happen together, so two people saving at once cannot overwrite each other
  const e = await kv.update('esg:' + id, (cur) => {
    if (!cur) { res = { error: 'This reporting entity was not found', code: 404 }; return cur; }
    if (body.rev != null && Number(body.rev) !== cur.rev) { res = { error: 'Someone else changed this report since you opened it. Reload to see their changes.', code: 409, entity: cur }; return cur; }
    const x = structuredClone(cur), nx = clean({ ...x, ...(body.patch || {}) }), changed = [];
    if (cur.lock) { const moved = lockedChanges(cur, nx); if (moved.length) { res = { error: 'This report\'s data is locked: it was signed off on ' + new Date(cur.lock.at).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Australia/Sydney' }) + ' by ' + cur.lock.by + '. Unlock it with a reason to change ' + moved.slice(0, 3).join(', ') + (moved.length > 3 ? ' and more' : '') + '.', code: 423, locked: true }; return cur; } }
    SECTIONS.forEach((sec) => { const a = x[sec.id] || {}, b = nx[sec.id]; sec.fields.forEach(([k, label]) => { if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) changed.push(sec.title + ': ' + label); }); x[sec.id] = b; });
    if (JSON.stringify(x.std || []) !== JSON.stringify(nx.std)) changed.push('Standards: ' + nx.std.join(', ')); x.std = nx.std;
    if (nsrfOnce(x)) changed.push('Standards: NSRF added, as the main country of operation is Malaysia');
    { const gc = codeOnce(x); if (gc) changed.push('Standards: ' + gc.short + ' added, the governance code of the main country of operation'); }
    if (JSON.stringify(x.govreg || {}) !== JSON.stringify(nx.govreg)) changed.push('Governance code register: ' + GOV_THEMES.filter(([k]) => JSON.stringify((x.govreg || {})[k]) !== JSON.stringify(nx.govreg[k])).map((t) => t[1]).join(', ')); x.govreg = nx.govreg;
    if ((x.brand || {}).logo !== nx.brand.logo) changed.push('Logo'); if (JSON.stringify((x.brand || {}).mag || null) !== JSON.stringify(nx.brand.mag || null)) changed.push('Magazine style'); x.brand = nx.brand;
    if (JSON.stringify(x.matx || []) !== JSON.stringify(nx.matx)) changed.push('Own material topics: ' + nx.matx.map((t) => t.name).join(', ')); x.matx = nx.matx;
    if (JSON.stringify(x.mat || {}) !== JSON.stringify(nx.mat)) changed.push('Materiality ratings'); x.mat = nx.mat;
    if (JSON.stringify(x.avoid || []) !== JSON.stringify(nx.avoid)) changed.push('Carbon avoidance: ' + nx.avoid.length + ' item' + (nx.avoid.length === 1 ? '' : 's')); x.avoid = nx.avoid;
    if (JSON.stringify(x.credits || []) !== JSON.stringify(nx.credits)) changed.push('Carbon credits register'); x.credits = nx.credits;
    if (JSON.stringify(x.achieve || []) !== JSON.stringify(nx.achieve)) changed.push('Achievements: ' + nx.achieve.length + ' item' + (nx.achieve.length === 1 ? '' : 's')); x.achieve = nx.achieve;
    if (body.patch && body.patch.scen !== undefined) { if (JSON.stringify(x.scen || {}) !== JSON.stringify(nx.scen)) changed.push('Scenario analysis: ' + nx.scen.list.length + ' scenario' + (nx.scen.list.length === 1 ? '' : 's')); x.scen = nx.scen; }
    if (JSON.stringify(x.pricing || {}) !== JSON.stringify(nx.pricing)) changed.push('Carbon pricing and CBAM'); x.pricing = nx.pricing;
    if (JSON.stringify(x.bills || []) !== JSON.stringify(nx.bills)) changed.push('Electricity bills: ' + nx.bills.length); x.bills = nx.bills;
    if (JSON.stringify(x.efsrc || {}) !== JSON.stringify(nx.efsrc)) changed.push('Emission factor sources: ' + Object.keys(nx.efsrc).filter((k) => JSON.stringify((x.efsrc || {})[k]) !== JSON.stringify(nx.efsrc[k])).map((k) => (nx.efsrc[k] || {}).label || k + ' cleared').join('; ')); x.efsrc = nx.efsrc;
    if (body.source) changed.push('(imported from ' + str(body.source, 320) + ')');
    if (!changed.length) { res = { same: true }; return cur; }
    x.rev = (x.rev || 0) + 1; x.updated = Date.now();
    const srcL = body.source ? changed.pop() : '', main = changed.length > 4 ? changed.slice(0, 4).join('; ') + ' and ' + (changed.length - 4) + ' more' : changed.join('; ');   // where it came from (and who signed) is always kept
    logIt(x, by, main + (srcL ? ' ' + srcL : ''));
    res = null; return x;
  }, () => null);
  if (res && res.error) return res;
  const c = compute(e);
  // the list entry: written on every save (so a retry repairs a half-finished one), never replaced by an older revision
  await kv.update('esg-index', (x) => { x.ents = x.ents || {}; const old = x.ents[e.id]; if (!old || !(old.rev > (e.rev || 0))) x.ents[e.id] = summary(e, c); return x; }, () => ({ ents: {} }));
  return { entity: e, calc: c, cover: coverage(e).by };
}
// 🔒 the data that sign-off locks: every field, the standards, materiality, registers and factor sources (the declaration's own fields and the look stay open)
const LOCK_OPEN = new Set(['org.auDeclStatus', 'org.auDeclDate', 'org.auDirectors', 'org.auDeclResolution', 'org.assureStatus', 'org.assurer']);
const LOCK_KEYS = ['std', 'mat', 'matx', 'avoid', 'credits', 'achieve', 'pricing', 'bills', 'efsrc', 'govreg', 'scen'];
export function lockedData(e) { const d = {}; SECTIONS.forEach((sec) => { d[sec.id] = {}; sec.fields.forEach(([k]) => { if (!LOCK_OPEN.has(sec.id + '.' + k) && has((e[sec.id] || {})[k])) d[sec.id][k] = e[sec.id][k]; }); }); LOCK_KEYS.forEach((k) => { if (e[k] != null) d[k] = e[k]; }); return d; }
function lockedChanges(a, b) { const out = []; SECTIONS.forEach((sec) => sec.fields.forEach(([k, label]) => { if (LOCK_OPEN.has(sec.id + '.' + k)) return; if (JSON.stringify((a[sec.id] || {})[k] ?? null) !== JSON.stringify((b[sec.id] || {})[k] ?? null)) out.push(label); }));
  const ca = clean(structuredClone(a));   // compared as cleaned, so a register the report never had is not a change
  LOCK_KEYS.forEach((k) => { if (JSON.stringify(ca[k] ?? null) !== JSON.stringify(b[k] ?? null)) out.push({ std: 'the standards', mat: 'materiality', matx: 'material topics', avoid: 'avoided emissions', credits: 'carbon credits', achieve: 'achievements', pricing: 'carbon pricing', bills: 'bills', efsrc: 'factor sources', govreg: 'the governance register', scen: 'the scenario analysis' }[k]); }); return out; }
export async function dataHash(e) { const { createHash } = await import('node:crypto'); const stable = (v) => (Array.isArray(v) ? v.map(stable) : v && typeof v === 'object' ? Object.keys(v).sort().reduce((o, k) => { o[k] = stable(v[k]); return o; }, {}) : v); return createHash('sha256').update(JSON.stringify(stable(lockedData(e)))).digest('hex'); }
export async function lock(id, by, note) {
  const e0 = await get(id); if (!e0) return { error: 'Not found', code: 404 }; if (e0.lock) return { error: 'Already locked', code: 409 };
  const h = await dataHash(e0), at = Date.now(); await kv.set('esgsnap:' + e0.id + ':' + at, { at, by: str(by, 60), hash: h, rev: e0.rev, data: lockedData(e0) });
  let out = null; await kv.update('esg:' + e0.id, (cur) => { if (!cur || cur.lock) return cur; cur.lock = { at, by: str(by, 60), rev: cur.rev, hash: h, note: str(note, 300) }; cur.rev = (cur.rev || 0) + 1; logIt(cur, by, '🔒 Data locked after sign-off (fingerprint ' + h.slice(0, 12) + ')' + (note ? ': ' + str(note, 200) : '')); out = cur; return cur; }, () => null);
  return out ? { entity: out, calc: compute(out) } : { error: 'Could not lock', code: 409 };
}
export async function unlock(id, by, reason) {
  reason = str(reason, 400); if (reason.length < 10) return { error: 'Say why the signed-off data must change (a sentence): the auditor will see it.', code: 400 };
  let out = null; await kv.update('esg:' + id, (cur) => { if (!cur || !cur.lock) return cur; cur.lockHistory = (cur.lockHistory || []).concat([{ ...cur.lock, unlockedAt: Date.now(), unlockedBy: str(by, 60), reason }]).slice(-50); cur.lock = null; cur.rev = (cur.rev || 0) + 1; logIt(cur, by, '🔓 Data unlocked: ' + reason); out = cur; return cur; }, () => null);
  return out ? { entity: out, calc: compute(out) } : { error: 'It is not locked', code: 409 };
}
// the notes and Control registers go first: if one fails the report is still there, so deleting it again finishes the job
export async function remove(id, by) { const e = await get(id); if (!e) return { error: 'Not found', code: 404 }; await kv.del('esgnotes:' + e.id); await kv.del('esgctl:' + e.id); if ((e.brand || {}).logo) await kv.del('esgimg:' + e.id + ':' + e.brand.logo).catch(() => {}); for (const f of [((e.brand || {}).mag || {}).fontH, ((e.brand || {}).mag || {}).fontB].filter(Boolean)) await kv.del('esgfont:' + e.id + ':' + f).catch(() => {}); await (await import('./esg-ask.mjs')).remove(e.id).catch(() => {}); for (const a of e.achieve || []) for (const p of a.photos || []) await kv.del('esgimg:' + e.id + ':' + p.id).catch(() => {}); await kv.del('esg-lessons-report:' + e.id).catch(() => {}); await kv.del('esg:' + e.id); await kv.del('esgdoc:' + e.id + ':statement').catch(() => {}); await kv.del('esgdoc:' + e.id + ':report').catch(() => {}); await kv.update('esg-index', (x) => { delete (x.ents || {})[e.id]; return x; }, () => ({ ents: {} })); return { ok: true, name: (e.org || {}).name }; }
export async function lastDoc(id, kind) { return kv.get('esgdoc:' + String(id).replace(/[^A-Z0-9]/gi, '') + ':' + (kind === 'report' ? 'report' : 'statement')); }

// 🧪 a worked example: the three GKH tools' sample data brought together and brought up to date
export const SAMPLE_KINDS = [['', 'Logistics group (Australia and Malaysia)'], ['au1', '🇦🇺 Group 1: ASX-listed food manufacturer (FY2026)'], ['au3', '🇦🇺 Group 3: IT services company, no material climate risks (FY2028)'], ['rw1', '🇷🇼 Tea estate and factory, Rwanda (FY2026), three climate scenarios']];
// 🗄️ the sample's Sustainability vault, made afresh each time the sample is loaded (sites, fleet, months and supplier replies; no evidence files)
async function kestrelVault(K, name, by) {
  const SV = await import('./esg-vault.mjs'), SP = await import('./suppliers.mjs'), key = SV.keyOf(name);
  await SV.open(key, name, by); await kv.set('supreq:' + key, { list: [] });
  await kv.update('svault:' + key, (x) => (x ? { ...x, records: [], sites: [], vehicles: [], billSigs: [], docs: [] } : x), () => null);
  let r = await SV.saveSetup(key, { detail: { energy: true, fuels: true, water: true }, sites: K.sites.map(({ key: k, ...s }) => s) }, by); if (r.error) throw new Error(r.error);
  const sid = Object.fromEntries(K.sites.map((s) => [s.key, ((r.vault.sites || []).find((x) => x.name === s.name) || {}).id]));
  r = await SV.saveSetup(key, { vehicles: K.vehicles.map(({ key: k, site, ...v }) => ({ ...v, site: sid[site] })) }, by); if (r.error) throw new Error(r.error);
  const vid = Object.fromEntries(K.vehicles.map((v) => [v.key, ((r.vault.vehicles || []).find((x) => x.name === v.name) || {}).id]));
  const recs = K.records.map((x) => ({ ...x, site: x.site ? (sid[x.site] || vid[x.site] || '') : '' }));
  for (let i = 0; i < recs.length; i += 500) { const w = await SV.saveData(key, { set: recs.slice(i, i + 500) }, by); if (w.error) throw new Error(w.error); }
  for (const sp of K.suppliers) { const c = await SP.create(key, { supplier: sp.supplier, country: sp.country, currency: sp.currency, level: sp.level, from: K.from, to: K.to, email: (sp.contact || {}).email || '' }, by); if (c.error || sp.status === 'send') continue;
    await SP.formSave(c.token, { answers: sp.answers, contact: sp.contact, submit: true, confirm: true }); if (sp.status === 'accept') await SP.accept(key, c.request.id, by); }
}
export async function sample(by, kind) {
  if (kind === 'rw1') {   // 🇷🇼 a Rwandan tea estate and factory (esg-samples-rw.mjs), ahead of Rwanda's IFRS S1 and S2 roadmap
    const S = await import('./esg-samples-rw.mjs'), p = S.kivu2026(), r0 = await create({ name: p.org.name, year: p.org.year, industry: p.org.industry, country: 'Rwanda', currency: 'RWF' }, by); if (r0.error) return r0; return save(r0.entity.id, { patch: p }, by);
  }
  if (kind === 'au1' || kind === 'au3') {   // 🇦🇺 the two Australian examples (esg-samples-au.mjs); Group 1 comes with its voluntary FY2025 report, so the year-on-year comparison works
    const S = await import('./esg-samples-au.mjs'), make = async (p) => { const r0 = await create({ name: p.org.name, year: p.org.year, industry: p.org.industry, country: 'Australia', currency: 'AUD' }, by); if (r0.error) return r0; return save(r0.entity.id, { patch: p }, by); };
    if (kind === 'au3') return make(S.ironbark2028());
    const prev = await make(S.kestrel2025()); if (prev.error) return prev; const cur = await make(S.kestrel2026()); if (cur.error) return cur;
    await kestrelVault(S.kestrelVault(), 'Kestrel Bay Foods Limited', by).catch((x) => console.log('Kestrel vault: ' + x.message));   // 🗄️ the months, sites, fleet and suppliers behind the FY2026 figures
    return (await get(cur.entity.id)) ? { ...cur, entity: await get(cur.entity.id) } : cur;
  }
  const r = await create({ name: 'GKH EcoVista Holdings', year: 'FY2026', industry: 'Logistics & Warehousing', country: 'Australia', currency: 'AUD' }, by); if (r.error) return r;
  const patch = {
    org: { name: 'GKH EcoVista Holdings', reg: 'GKH-8872-X', industry: 'Logistics & Warehousing', country: 'Australia', year: 'FY2026', from: '2025-07-01', to: '2026-06-30', currency: 'AUD', revenue: 185, employees: 717, listing: 'Not listed', boundary: 'Operational control',
      entities: 'GKH EcoVista Holdings and its Australian and Malaysian logistics subsidiaries: 4 warehouses, 2 offices and the road and air freight fleet.', assurance: 'Limited assurance', assurer: 'To be appointed', contact: 'sustainability@gkh-ecovista.example', about: 'An integrated logistics group offering warehousing, road freight and air freight forwarding across Australia and Malaysia for retail, healthcare and industrial customers.' },
    carbon: { fset: 'NGA_AU', diesel: 520500, petrol: 80002, jet: 12500, lpg: 18000, gas: 1507.5, refrig: 22, refGwp: 1924, elec: 4850, green: 900, fDiesel: 2.71, fPetrol: 2.33, fJet: 2.56, fLpg: 1.56, fGas: 51.53, fElec: 0.66, baseYear: 'FY2023', baseT: 4100 },
    scope3: { purch: 32000, freight: 2400000, landfill: 410, recycled: 820, air: 1250000, car: 185000, hotel: 1400, commute: 2100000, water: 52000, ...S3_DEFAULTS },
    resources: { renewPct: 14, waterWd: 52000, waterStress: 'No', wasteT: 1230, hazT: 18, divertPct: 67, iso14001: 'Working towards it', envFines: 0, biodiv: 'No' },
    climate: { tgtPct: 42, tgtYear: '2030', netZero: '2045', sbti: 'Committed', scenario: 'Partly', scenLowName: 'NGFS Net Zero 2050', scenLow: 1.5, scenHighName: 'NGFS Current Policies', scenHigh: 2.9, transition: 'Partly', carbonPrice: 35, boardClimate: 'Yes', climatePay: 'No',
      risks: 'Extreme heat and flooding disrupting warehouse and road operations · physical · high\nCarbon pricing and fuel costs rising on the diesel fleet · transition · high\nCustomers requiring low-emission freight in tenders · transition · medium\nCyclone and storm damage to Queensland and Malaysian sites · physical · medium',
      opps: 'Electric and hydrogen trucks for urban delivery\nRooftop solar and batteries on the warehouses\nLow-carbon freight services for customers with Scope 3 targets', offsets: 0 },
    workforce: { fte: 717, under18: 0, a18: 420, a41: 210, a55: 87, women: 156, mgmt: 96, womenMgmt: 29, hires: 132, leavers: 98, injuries: 9, deaths: 0, ltifr: 1.6, hours: 1380000, safetyTrain: 98, trainHrs: 18.5, payGap: 9.4, bargain: 61 },
    rights: { hrPolicy: 'Yes', antiDisc: 'Yes', sWhistle: 'Yes', psycho: 'Partly', childLabour: 'Yes', modernSlavery: 'Yes', livingWage: 'Yes', indigPolicy: 'Yes', indigPct: 3.1 },
    community: { dei: 'Yes', parental: 'Yes', wellbeing: 'Yes', invest: 125000, volHrs: 1900, supAudit: 35, localPct: 72, divHires: 28, grievance: 'Formal and published', privacyComplaints: 1 },
    board: { boardSize: 7, boardWomen: 2, indepPct: 43, chairSep: 'Yes', susCommittee: 'Yes', indepSus: 'Yes', boardTrain: 'Yes', execEsg: 'No' },
    ethics: { code: 'Yes', gWhistle: 'Yes', antiCorrupt: 'Yes', corruptCases: 0, abcTrain: 88, erm: 'Partly', audit: 'Yes', cyber: 'Yes', privacy: 'Formal', breaches: 0, tax: 'No', political: 'Yes', stakeGriev: 'Yes' },
    certs: { iso45001: 'Yes', iso27001: 'No', iso9001: 'Yes', grc: 'Manual', susReport: 'No', ethicsAuditPct: 45 },
    std: ['AASB_S2', 'IFRS_S1', 'GRI', 'TCFD', 'GHGP', 'NGER', 'SDG'],
    avoid: [{ name: 'Rooftop solar on four warehouses', cat: 'Renewable energy', baseline: 'Grid electricity (NGA national factor)', unit: 'MWh', qty: 900, base: 660, sol: 0, attr: 100, status: 'Delivered', verify: 'Internal review', sdg: 'SDG 7' },
      { name: 'Electric vans for Sydney and Melbourne deliveries', cat: 'Fleet electrification and low-emission transport', baseline: 'Diesel van per km', unit: 'km', qty: 640000, base: 0.32, sol: 0.12, attr: 100, status: 'Delivered', verify: 'Estimate', sdg: 'SDG 11' },
      { name: 'Pallet and packaging recycling', cat: 'Circularity and recycling', baseline: 'Waste to landfill', unit: 't', qty: 820, base: 460, sol: 21, attr: 100, status: 'Delivered', verify: 'Estimate', sdg: 'SDG 12' },
      { name: 'Consolidated low-carbon freight for retail customers', cat: 'Product or service that cuts customer emissions', baseline: 'Customers shipping part loads', unit: 'tonne-km', qty: 3500000, base: 0.11, sol: 0.07, attr: 50, status: 'Under way', verify: 'Estimate', sdg: 'SDG 9', note: 'Half the saving is attributed to GKH, half to the customers who changed how they ship.' }],
    credits: [{ project: 'Human-induced regeneration, western NSW', type: 'Removal credit (nature-based)', std: 'ACCU (Australia)', registry: 'ACCU Scheme register', vintage: '2025', t: 300, cost: 10500, purpose: 'Part of the ongoing emissions responsibility for FY2026', ccp: 'Unknown', ca: 'Not needed', use: 'Ongoing emissions responsibility (contribution)' },
      { project: 'Efficient cookstoves, Ghana', type: 'Avoidance credit', std: 'Gold Standard', registry: 'Gold Standard Impact Registry', vintage: '2019', t: 200, cost: 1600, purpose: 'Bought in 2022 for a carbon-neutral event', ccp: 'No', ca: 'Unknown', use: 'Carbon-neutral claim (ISO 14068-1)' }],
    pricing: { schemes: ['EU_CBAM', 'AU_SGM', 'ACCU', 'ICVCM', 'VCMI', 'SBTI'], euaPrice: 75,
      cbam: [{ market: 'EU', good: 'Iron and steel', cn: '7308', dest: 'Steel racking shipped to Rotterdam for a client (we act as indirect customs representative)', tonnes: 1200, see: 2.1, paid: 0, sv: 'Default values' },
        { market: 'EU', good: 'Aluminium', cn: '7610', dest: 'Aluminium frames to Hamburg', tonnes: 140, see: 8.4, paid: 0, sv: 'Default values' }],
      exp: [] },
    mat: { ghg: { imp: 4, fin: 4 }, energy: { imp: 3, fin: 3 }, safety: { imp: 4, fin: 3 }, people: { imp: 3, fin: 3 }, dei: { imp: 3, fin: 2 }, rights: { imp: 3, fin: 2 }, supply: { imp: 3, fin: 3 }, ethics: { imp: 2, fin: 3 }, cyber: { imp: 2, fin: 4 }, waste: { imp: 2, fin: 1 }, water: { imp: 1, fin: 1 }, community: { imp: 2, fin: 1 }, customers: { imp: 2, fin: 3 }, governance: { imp: 2, fin: 3 }, risk: { imp: 2, fin: 3 } }
  };
  return save(r.entity.id, { patch }, by);
}

/* ---------------- ✨ the AI: insights, the Sustainability Statement and the ESG Report ---------------- */
const LANG = { ms: 'Bahasa Melayu (Malay)', id: 'Bahasa Indonesia', ta: 'Tamil', zh: 'Simplified Chinese', hi: 'Hindi', ar: 'Arabic', vi: 'Vietnamese', th: 'Thai', tl: 'Filipino', ja: 'Japanese', ko: 'Korean', es: 'Spanish', fr: 'French', de: 'German', pt: 'Portuguese' };
const GROUND = 'Every factual claim must come from organisation_data. Do NOT state any of these unless the data says so: that the report is prepared "in accordance with" a standard (say "with reference to"); restatements or that prior-year figures are unchanged; ' +
  'what is inside or outside the boundary beyond the listed entities (joint ventures, associates); that plans are funded, budgeted or approved; links to pay beyond the fields that say so; contact names, teams, addresses or emails; the names of plans, policies, programmes or committees not given in the data; dates, people or numbers not in the data. ' +
  'Where a reader would expect such a statement and the data does not give it, write "[to confirm: what is needed]" instead of guessing. ' +
  // ⚖️ accuracy rules (each one a mistake found in a reviewed report)
  'ACCURACY RULES. (1) Emissions: use results.key_figures with their exact labels; "Scope 1 and 2" never includes Scope 3; name the basis (location-based or market-based) of every Scope 2 figure and every change against the base year, and compare the base year only on its own basis (key_figures.base_year). ' +
  '(2) Targets: the status of an emissions target comes from key_figures.target_progress, never from your own judgement. A net-zero or science-based claim needs key_figures.scope3_target; where it says none, say the target does not yet cover Scope 3. ' +
  '(3) Assurance: follow results.assurance.how_to_say_it exactly; never say assurance was obtained, provided or completed unless it says so. ' +
  '(4) Carbon prices: only results.carbon_pricing.schemes_that_apply apply; for schemes_that_do_not_apply give the reason and, if relevant, the indirect cost through electricity tariffs. ' +
  '(5) Avoided emissions are only for solutions used by others; savings at our own sites are reductions inside Scope 1 and 2 (results.reductions_at_own_sites_tCO2e). Each avoided figure belongs to one named project. ' +
  '(6) Scope 3: use results.scope3_screening; give every category that is not measured with its reason; do not discuss categories marked not relevant as gaps. ' +
  '(7) Place: name only facilities, utilities and programmes of the countries in the data (for example NEWater is Singapore only; a Malaysian site uses the Malaysian grid); keep water stress, risk and site statements consistent with the data fields. ' +
  '(8) One figure, one value: each measure (women in management, LTIFR and its target, supplier code of conduct status, policies) has one value and one target across the whole document, taken from the data. ' +
  '(9) Standards: use only the standards in standards_chosen; AASB S1 and S2 apply only to Australian reporting entities; TCFD is the legacy framework now built into IFRS S2. ' +
  '(12) Governance codes: describe the national corporate governance code only from governance_code and follow its rules; never claim a principle is applied beyond its register. ' +
  '(10) Refer to other chapters by their title, never by a part letter. Ratings use the scale given in the data (Very high, High, Medium, Low). Write for the public: no "draft", "sample", "version" or internal notes. Say each point once, in the chapter where it belongs; never repeat a sentence or a sentence pattern. (11) Never publish internal self-assessment scores (an ESG score, pillar scores, report readiness or a standard alignment percentage) or call a framework alignment "achieved". ';
const BASE = GROUND + 'Lead with what was done, not what is planned. Readers want to see quickly what improved, what changed, what was reduced, which initiatives were delivered, and progress against the previous year. ' +
  'In every pillar (climate and emissions, environment, social, governance) open with the year\'s results and achievements, using results.progress_vs_previous_year (quote the previous and current figures and the change) and results.achievements_this_year (what was done and its measured result); then explain; then give plans, each with a date or horizon. ' +
  'Write achievements in the past tense ("we reduced", "we delivered", "we achieved"). Say plainly where a measure got worse and why. Never invent an achievement, initiative, partnership, certification or figure that is not in the data; where a pillar has none, say what was measured and what comes next. ' +
  'You are a senior ESG and sustainability reporting adviser (ISSB IFRS S1 and S2, ESRS/CSRD, AASB S1 and S2 for Australian entities, GRI, TCFD, SASB, CDP, Bursa Malaysia, GHG Protocol) writing for GKH Project Champ. ' +
  'Write for the board, investors, regulators and other stakeholders: specific to THIS organisation and its real data, balanced (say what is not yet in place as plainly as what is), and in the style of a published sustainability report. Australian spelling. ' +
  'Never invent numbers, people, awards, certifications or events that are not in the data; where data is missing say what the organisation will do to measure or report it. Refer to the standards the organisation chose by name and paragraph where useful. ' +
  'Use **bold** for key points and "- " for bullets inside text values. No emoji. Numbers with thousands separators; emissions in tCO2e. Reply JSON only, with exactly the keys asked for.';
export { facts as factsOf };   // 📜 the policy writer tailors each policy to the same facts
function australiaFacts(e) {   // 🇦🇺 what the writer must know for an Australian report
  const A = ASRS.forEntity(e); if (!A) return undefined;
  return { group: A.group ? 'Group ' + A.group : 'Not in scope (reporting voluntarily)', why: A.classified.why.join(' '), reliefs_used: A.reliefs.filter((r) => r.applies).map((r) => r.name + ': ' + r.text),
    scenarios: A.scenarios.ok ? 'Scenario analysis uses at least two scenarios: one at ' + A.scenarios.low.t + '°C and one at ' + A.scenarios.high.t + '°C, as the Corporations Act requires; name both and say which is which.' : undefined,
    no_material_climate_risks: A.noMaterial && A.noMaterial.statement ? { statement: A.noMaterial.statement, how_determined: A.noMaterial.how, rules: 'This is a Group 3 entity relying on s296B(1): write every climate section as this statement and how it was determined, in plain words; do not write scenario analysis, climate targets or climate metrics as climate statements.' } : undefined,
    directors_declaration: 'Do not write a directors\' declaration: Champ adds it from the board\'s record.' };
}
function facts(e) {
  const c = compute(e), o = e.org || {}, std = (e.std || []).map((s) => (STANDARDS.find((x) => x.id === s) || {}).name).filter(Boolean);
  const mat = Object.entries(e.mat || {}).filter(([, v]) => v.imp || v.fin).map(([k, v]) => { const t = topicOf(e, k) || []; return { topic: t[1], pillar: t[2], impact: RATE[v.imp], financial: RATE[v.fin], kinds: v.kind, horizon: v.horizon, stakeholders: v.who, actions: v.action, gri: t[4], esrs: t[5], note: v.note || undefined }; }).sort((a, b) => RATE.indexOf(b.impact) + RATE.indexOf(b.financial) - RATE.indexOf(a.impact) - RATE.indexOf(a.financial));
  const data = {}; SECTIONS.forEach((s) => { const v = e[s.id] || {}; if (Object.keys(v).length) data[s.title] = Object.fromEntries(s.fields.filter((f) => has(v[f[0]])).map((f) => [f[1] + (typeof f[3] === 'string' && f[3] ? ' (' + f[3] + ')' : ''), v[f[0]]])); });
  const rs = rightsScope(o.country, o);
  const gc = govCodeFor(e), reg = e.govreg || {};
  const governance_code = gc ? { name: gc.name, issuer: gc.issuer, how_it_works: gc.regime, who_must_apply: gc.who, effective: gc.effective, structure: gc.structure, what_it_asks: gc.asks,
    listed: (o.listing || '') || '[to confirm: whether the organisation is listed]',
    register: GOV_THEMES.map(([k, title]) => { const x = reg[k] || {}; return { theme: title, status: x.st || 'Not yet recorded', how_applied: x.how || undefined, evidence: x.ev || undefined }; }),
    rules: 'Describe the code only as given here, in your own words; never quote the code. Say the organisation applies a principle only where the register says so; for a theme "Not yet recorded" write "[to confirm: how we apply ' + gc.short + ' on this]". Name departures and the alternative plainly (' + gc.regime + '). Where the organisation is not listed, say it follows the code voluntarily.' } : undefined;
  const sz = SIZE.bandOf(e), reporting_pathway = { size_band: sz.label, pathway: sz.pathway, from: sz.signs.join(', '), how_to_write: sz.sme ? 'A ' + sz.label.toLowerCase() + ' company: write in proportion to its size, plainly and briefly (about 10 to 15 pages for a report). Cover what the ' + sz.pathway + ' pathway asks: energy and emissions (Scope 1 and 2), water, waste, people, health and safety, conduct and anti-corruption, and who is responsible for sustainability. Do not write about board committees, board independence, executive pay links, scenario analysis or external assurance as gaps: they do not apply at this size. Present what the company does now and its next steps on the journey, never as failings.' : undefined };
  const AUnm = ASRS.forEntity(e), scenario_analysis = AUnm && AUnm.noMaterial && AUnm.noMaterial.statement ? undefined : SCN.forWriter(SCN.analyse(e, emissions(e)));   // 🌡️ the quantified scenarios: the prose must use these figures
  return { organisation: o, australia: australiaFacts(e), scenario_analysis, reporting_pathway, standards_chosen: std, governance_code, data, jurisdiction: { main_country_of_operation: rs.country || o.country || '', indigenous_peoples_items: rs.indigenous ? 'apply' : 'not applicable in this jurisdiction: do not report them as a gap or a weakness', modern_slavery_statement: rs.msNote || 'good practice' }, results: { emissions_tCO2e: { scope1: c.em.s1t, scope1_by_source: c.em.s1, scope2_location: c.em.s2loc, scope2_market: c.em.s2mkt, scope3: c.em.s3t, scope3_by_category: c.em.s3, total: c.em.total,
    intensity_per_million_revenue: c.em.intensity, sector_intensity_indicative: c.em.bench, vs_sector_pct: c.em.vsBench, per_employee: c.em.perFte, intensity_basis: c.em.intensityBasis, energy_MWh: c.em.energy, factor_set: c.em.setLabel,
    electricity_by_country: c.em.elecSites.map((x) => ({ country: x.country, MWh: x.mwh, renewable_MWh: x.green, grid_factor_tCO2e_per_MWh: x.factor, scope2_location: x.loc, scope2_market: x.mkt })) },
    // ⚖️ the only totals the narrative may use, each with its exact label: never call a total that includes Scope 3 "Scope 1 and 2"
    key_figures: keyFigures(c.em, e),
    assurance: assuranceOf(o),
    scope3_screening: scope3Screen(e, c.em),
    reductions_at_own_sites_tCO2e: c.avoid.own.length ? { note: 'Savings at our own sites already lower Scope 1 and 2: report them as emission reductions inside the inventory, never as avoided emissions, and never add them to the avoided total', items: c.avoid.own.map((x) => ({ name: x.name, tCO2e: x.t, status: x.status })) } : undefined,
    women_pct: c.soc.womenPct, women_in_management_pct: c.soc.womenMgmtPct, women_on_board_pct: c.gov.boardWomenPct,
    gaps: [...c.env.why, ...c.soc.why, ...c.gov.why],
    emission_factor_sources: Object.keys(e.efsrc || {}).length ? Object.fromEntries(Object.entries(e.efsrc).map(([k, v]) => [k, v.label])) : undefined,
    electricity_bills: (() => { const B = c.bills; const el = (e.carbon || {}).elec, o = e.org || {}, L = e.bills || [], close = B.mwh > 0 && el > 0 && Math.abs(B.mwh - el) / el <= 0.05;
      // the bills support the year only if every bill sits inside the reporting period (a month's grace each side for billing cycles)
      const lo = o.from ? Date.parse(o.from) - 31 * 864e5 : null, hi = o.to ? Date.parse(o.to) + 31 * 864e5 : null, inYear = !!(lo && hi) && L.length > 0 && L.every((x) => x.from && x.to && Date.parse(x.from) >= lo && Date.parse(x.to) <= hi);
      return B.n ? { bills: B.n, sites: B.sites, total_MWh: B.mwh, renewable_MWh: B.greenMwh, days_covered: B.days, reported_electricity_MWh: el, reporting_period: [o.from, o.to], periods: L.slice(0, 60).map((x) => [x.site, x.from, x.to, x.kwh]),
        note: close && inYear ? 'The reported electricity reconciles with the bills for the reporting period (within 5%)' : close ? 'The quantities are close, but the bill periods do not show the reporting year: do not claim the bills support Scope 2' : 'The bills do not reconcile with the reported electricity: say so, do not claim the bills support Scope 2' } : undefined; })(),
    carbon_pricing: (() => { const P = c.price; return { schemes_that_apply: P.screen.filter((x) => x.applies).map((x) => x.name).concat(P.schemes.filter((id) => !SCHEME_RULES[id]).map((id) => (CARBON_SCHEMES.find((x) => x.id === id) || {}).name)),
      schemes_that_do_not_apply: P.screen.filter((x) => !x.applies).map((x) => ({ scheme: x.name, why: x.why, indirect_cost: x.indirect })), internal_carbon_price: P.icp, shadow_cost_scope1_2: P.shadow,
      cbam_lines: P.cbam.map((x) => ({ market: x.market, good: x.good, cn_code: x.cn, what: x.dest, tonnes: x.tonnes, embedded_tCO2e: x.emb, values: x.sv, est_cost: x.cost, currency: x.cur })), cbam_cost_eur: P.cbamEU, cbam_cost_gbp: P.cbamUK,
      carbon_price_exposures: P.exp.filter((x) => !P.screen.some((y) => y.id === x.scheme && !y.applies)).map((x) => ({ scheme: x.scheme, site: x.site, liable_tCO2e: x.liable, price: x.price, currency: x.cur, est_cost: x.cost })),
      credits: P.credits.map((x) => ({ project: x.project, type: x.type, standard: x.std, vintage: x.vintage, tCO2e: x.t, use: x.use, ccp_label: x.ccp, corresponding_adjustment: x.ca, integrity_flags: x.flags })), high_quality_share_pct: P.highQualityPct }; })(),
    achievements_this_year: (e.achieve || []).some((x) => x.what) ? Object.fromEntries(ACH_PILLARS.map(([k, label]) => [label, (e.achieve || []).filter((x) => x.pillar === k && x.what).map((x) => ({ area: x.area, what: x.what, result: x.result, status: x.status, when: x.when || undefined, measure: x.metric ? { name: x.metric, previous_year: x.prev, this_year: x.now, unit: x.unit } : undefined }))]).filter((x) => x[1].length)) : 'None recorded: do not invent achievements, initiatives or partnerships',
    avoided_emissions_tCO2e: { rule: 'Each tonne belongs to one project only: never attribute the same figure to two projects, never add own-site savings', total: c.avoid.total, delivered: c.avoid.delivered, planned_or_under_way: c.avoid.planned, by_category: c.avoid.byCat, third_party_verified: c.avoid.verified, items: c.avoid.items.map((x) => ({ name: x.name, category: x.cat, baseline: x.baseline, tCO2e: x.t, attribution_pct: x.attr, status: x.status, verification: x.verify })), carbon_credits_retired: c.avoid.credits, of_which_removals: c.avoid.removals } }, material_topics: mat, insights: e.insights || {}, today: new Date().toISOString().slice(0, 10) };
}
// ⚖️ the headline figures with their exact labels and bases, worked out once so every chapter says the same thing
function keyFigures(em, e) { const c = e.carbon || {}, k = e.climate || {}, f = (v) => (v == null ? null : Math.round(v)), yr = Number(String((e.org || {}).year || '').replace(/\D/g, '').slice(0, 4)) || null;
  const by = Number(String(c.baseYear || '').replace(/\D/g, '').slice(0, 4)) || null, ty = Number(String(k.tgtYear || '').replace(/\D/g, '').slice(0, 4)) || null;
  // the target trajectory: a straight line from the base year to the target, compared with this year on the target's basis
  let target; if (k.tgtPct != null && by && ty && yr && ty > by && (em.baseBasis === 'Market-based' ? em.baseMkt : em.baseLoc) > 0) { const need = k.tgtPct * Math.min(1, Math.max(0, (yr - by) / (ty - by))), done = em.vsBase == null ? null : -em.vsBase;
    target = { basis: em.baseBasis, target: k.tgtPct + '% below ' + by + ' by ' + ty + ' (Scope 1 and 2, ' + em.baseBasis.toLowerCase() + ')', reduction_expected_by_now_pct: Math.round(need * 10) / 10, reduction_achieved_pct: done, status: done == null ? 'Not measured' : done >= need ? 'On track' : done >= need - 5 ? 'Watch' : 'Behind' }; }
  return { rules: 'Quote these figures with these exact labels. "Scope 1 and 2" never includes Scope 3. Say which basis (location-based or market-based) every Scope 2 figure and every change is on. Market-based Scope 2 applies the grid factor only to electricity not covered by renewable contracts or certificates (there is no residual-mix factor in the data). Intensity and per-employee figures are on Scope 1 and 2 (location-based).',
    'Scope 1': f(em.s1t), 'Scope 2 (location-based)': f(em.s2loc), 'Scope 2 (market-based)': f(em.s2mkt), 'Scope 1 and 2 (location-based)': f(em.s12), 'Scope 1 and 2 (market-based)': f(em.s12mkt), 'Scope 3': f(em.s3t),
    'Total Scope 1, 2 and 3 (location-based)': f(em.total), 'Total Scope 1, 2 and 3 (market-based)': f(em.totalMkt),
    base_year: c.baseYear ? { year: c.baseYear, 'Scope 1 and 2 (location-based)': em.baseLoc, 'Scope 1 and 2 (market-based)': em.baseMkt, target_basis: em.baseBasis, change_location_based_pct: em.vsBaseLoc, change_market_based_pct: em.vsBaseMkt, note: 'A negative change is a reduction. Each basis is compared only with the base year on the same basis; where a basis has no base-year figure, give no change on that basis and say the market-based (or location-based) base year is still to be calculated. Never compare the base year with a total that includes Scope 3.' } : 'No base year recorded',
    intensity: { 'tCO2e per $M revenue (Scope 1 and 2, location-based)': em.intensity, 'tCO2e per employee (Scope 1 and 2, location-based)': em.perFte },
    target_progress: target || (k.tgtPct != null ? 'Target recorded, but a base year, base-year emissions or target year is missing: do not say the target is on track' : undefined),
    scope3_target: k.tgtS3Pct != null ? k.tgtS3Pct + '% by ' + (k.tgtS3Year || '[to confirm: year]') : 'None: a science-based or net-zero target that covers only Scope 1 and 2 is not complete when Scope 3 is significant; say so',
    warnings: [em.greenOver ? 'The renewable electricity recorded is more than the electricity bought: check the data' : '', em.otherOver ? 'The electricity bought in other countries is more than the total electricity bought (it should be included in it): check the data' : ''].filter(Boolean) };
}
// 🧾 assurance as recorded: never "obtained" until a provider has issued a statement
function assuranceOf(o0) { const o = { ...o0, assurer: /^\s*(to be appointed|tbc|tba|tbd|pending|not yet( appointed)?|none|n\/a|-+)\s*\.?$/i.test(o0.assurer || '') ? '' : o0.assurer }, lvl = o.assurance || 'None yet', st = o.assureStatus || (o.assurer ? '' : lvl !== 'None yet' ? 'Planned (provider to be appointed)' : 'Not started');
  const done = st === 'Completed (statement issued)' || (!st && !!o.assurer && lvl !== 'None yet');
  return { level: lvl, provider: o.assurer || 'none appointed', status: st || (done ? 'Completed (statement issued)' : 'Not started'),
    how_to_say_it: lvl === 'None yet' ? 'No external assurance this year: say so plainly.' : done ? lvl + ' was provided by ' + o.assurer + '.' : 'Say: "This report has not yet been externally assured; ' + lvl.toLowerCase() + ' is planned' + (o.assurer ? ' with ' + o.assurer : '') + '." Never say assurance was obtained, provided or completed.' }; }
export const assuranceText = (o) => assuranceOf(o || {});
// 🔍 the 15 Scope 3 categories: measured, or excluded with the organisation's reason (a missing reason is a gap to confirm, not a silent omission)
const S3CATS = ['Purchased goods and services', 'Capital goods', 'Fuel- and energy-related activities', 'Upstream transportation and distribution', 'Waste generated in operations', 'Business travel', 'Employee commuting', 'Upstream leased assets',
  'Downstream transportation and distribution', 'Processing of sold products', 'Use of sold products', 'End-of-life treatment of sold products', 'Downstream leased assets', 'Franchises', 'Investments'];
function scope3Screen(e, em) { const s = em.s3 || {}, got = { 1: [s.purch, s.supplier], 2: [s.capex], 3: [s.fuelEnergy], 4: [s.freight], 5: [s.landfill, s.recycled], 6: [s.air, s.car, s.hotel], 7: [s.commute] }, why = {};
  String((e.scope3 || {}).excluded || '').split(/\n+/).forEach((l) => { const m = l.match(/(?:cat(?:egory)?\.?\s*)?(\d{1,2})\s*[·:|\-–]\s*(.+)/i); if (m && +m[1] >= 1 && +m[1] <= 15) why[+m[1]] = m[2].trim().slice(0, 160); });
  const fin = /bank|financ|insur|invest|fund|lend/i.test((e.org || {}).industry || '');
  return S3CATS.map((n, i) => { const k = i + 1, v = (got[k] || []).filter((x) => x != null), t = v.length ? Math.round(v.reduce((a, x) => a + x, 0)) : null;
    return { category: 'Cat ' + k + ' ' + n, status: t != null ? (k === 3 || k === 2 ? 'Estimated' : 'Measured') : why[k] ? 'Excluded' : 'Not measured', tCO2e: t, method: t != null && k === 3 ? 'Well-to-tank of fuels (UK DESNZ 2025 factors) and grid transmission losses' : t != null && k === 2 ? 'Capital spend times the purchases factor' : undefined, reason: t != null ? undefined : why[k] || (k === 15 && !fin ? 'Not relevant: no investment portfolio (financed emissions apply to financial institutions)' : k === 3 && em.s2loc ? '[to confirm: relevant to any organisation that buys fuel and electricity; not yet estimated]' : '[to confirm: relevance and reason]') }; }); }
// 📊 progress against the previous year: this report's figures beside the organisation's previous full year (its report, or 12 months in the Sustainability vault)
const PROG_SHORT = {'s12': 'Scope 1+2 emissions', 'ghg': 'Emissions intensity', 's3': 'Scope 3 emissions', 'renew': 'Renewable electricity', 'energy': 'Energy intensity', 'water': 'Water intensity', 'divert': 'Waste diverted', 'ltifr': 'LTIFR', 'womenMgmt': 'Women in management', 'training': 'Training hours', 'gov': 'Governance score', 'esg': 'ESG score'};
const PROG = [['s12', 'Scope 1 and 2 emissions', 'tCO2e', 'lower', 'C', 0], ['ghg', 'Emissions intensity (Scope 1 and 2)', 'tCO2e per $M revenue', 'lower', 'C', 2], ['s3', 'Scope 3 emissions', 'tCO2e', 'lower', 'C', 0],
  ['renew', 'Renewable electricity', '%', 'higher', 'C', 1], ['energy', 'Energy intensity', 'MWh per $M revenue', 'lower', 'E', 1], ['water', 'Water intensity', 'per $M revenue', 'lower', 'E', 2], ['divert', 'Waste diverted from landfill', '%', 'higher', 'E', 1],
  ['ltifr', 'Lost-time injury frequency (LTIFR)', 'per million hours', 'lower', 'S', 2], ['womenMgmt', 'Women in management', '%', 'higher', 'S', 1], ['training', 'Training hours per employee', 'hours', 'higher', 'S', 1],
  ['gov', 'Governance score', 'out of 100', 'higher', 'G', 0], ['esg', 'Overall ESG score', 'out of 100', 'higher', 'G', 0]];
export async function progress(e) {
  const o = (e && e.org) || {}; if (!o.name) return null;
  const VA = await import('./esg-vault.mjs'), A = await VA.analyse(VA.keyOf(o.name)).catch(() => null); if (!A || A.error || !A.rows) return null;
  const now = A.rows.find((r) => r.reportId === e.id); if (!now) return null;
  const prev = [...A.rows].reverse().find((r) => r.fy < now.fy && !r.partial);
  // better or worse from the two values themselves, so a rise from zero still counts; zero to zero is no change
  const judge = (a, b, ch, dir) => (a === b || (ch != null && Math.abs(ch) < 0.05) ? 'same' : (dir === 'lower' ? b < a : b > a) ? 'better' : 'worse');
  const items = (prev ? PROG : []).map(([k, label, unit, dir, pillar, d]) => { let a = prev.m[k], b = now.m[k]; if (a == null || b == null) return null;
    if (['ghg', 'energy', 'water'].includes(k) && (prev.m.perRev !== now.m.perRev || (prev.m.cur || '') !== (now.m.cur || ''))) return null;   // per-revenue figures compare only in the same currency
    const pts = unit === '%' || unit === 'out of 100', ch = pts ? b - a : a === 0 ? (b === 0 ? 0 : null) : (b / a - 1) * 100, better = judge(a, b, ch, dir);
    const rd = (v) => Math.round(v * 10 ** d) / 10 ** d; return { k, label, short: PROG_SHORT[k], unit, pillar, dir, prev: rd(a), now: rd(b), change: ch == null ? null : Math.round(ch * 10) / 10, kind: pts ? 'points' : 'pct', better }; }).filter(Boolean);
  // what the achievements register measured, beside these
  (e.achieve || []).filter((x) => x.metric && x.prev != null && x.now != null).forEach((x) => { const ch = x.unit && /%/.test(x.unit) ? x.now - x.prev : x.prev === 0 ? null : (x.now / x.prev - 1) * 100;
    items.push({ k: 'a:' + x.id, label: x.metric, unit: x.unit, pillar: x.pillar, dir: x.better, prev: x.prev, now: x.now, change: ch == null ? null : Math.round(ch * 10) / 10, kind: x.unit && /%/.test(x.unit) ? 'points' : 'pct', better: judge(x.prev, x.now, ch, x.better), own: true }); });
  const idx = (A.index || []).find((x) => x.fy === now.fy) || {}, tr = ((A.target || {}).track || []).find((x) => x.fy === now.fy) || {};
  const improved = items.filter((x) => x.better === 'better').length, worse = items.filter((x) => x.better === 'worse').length;
  if (!prev) return { now: now.label, prev: null, items, improved, worse, note: 'No earlier full year for this organisation yet: the history-based measures show from next year (or add last year\'s months in the Sustainability vault). Measures with last year\'s figure in the Achievements register are compared already.' };
  return { now: now.label, prev: prev.label, items, improved, worse, index: idx.value ?? null, indexYoy: idx.yoy ?? null, target: tr.status || '', targetGap: tr.gap ?? null };
}
// 🇺🇳 the 17 UN Sustainable Development Goals: covered by default in every statement and report
export const SDGS = ['No poverty', 'Zero hunger', 'Good health and well-being', 'Quality education', 'Gender equality', 'Clean water and sanitation', 'Affordable and clean energy', 'Decent work and economic growth',
  'Industry, innovation and infrastructure', 'Reduced inequalities', 'Sustainable cities and communities', 'Responsible consumption and production', 'Climate action', 'Life below water', 'Life on land', 'Peace, justice and strong institutions', 'Partnerships for the goals'];
// ⚖️ asked only of a report that has a governance code ticked
const GOVCODE_ASK = ', "governance_code" (300-380 words: the national corporate governance code, who must apply it and how (its apply-or-explain basis), and how the organisation applies it theme by theme from the register, naming any departure and its alternative)';
const STATEMENT = [
  { ask: 'Write the first half of a concise Sustainability Statement (the whole statement must stay within 15 pages). Keys: "leadership_message" (220-280 words, from the board chair or CEO, opening with the main results of the year), "year_in_review" (120-170 words: what improved, what was reduced, what was delivered and how the year compares with the previous one, with the figures), "basis_of_preparation" (160-220 words: reporting period, entities and boundary, consolidation approach, the standards applied and how, assurance, restatements), ' +
    '"governance" (180-240 words: how the board and management oversee sustainability and climate; where governance_code is given, one or two sentences on how the organisation applies that code), "materiality" (140-200 words: how material topics were chosen, double materiality where ESRS is chosen), "material_topics" (6-10 items {"topic":"","pillar":"E|S|G","why":"one sentence"}), "strategy" (160-220 words), "sdgs" (the 3 to 6 UN Sustainable Development Goals the organisation contributes to most, from its data and activities: {"sdg":"SDG 13 Climate action","contribution":"one sentence with a number where there is one"}).' },
  { ask: 'Write the second half of a concise Sustainability Statement (the whole statement must stay within 15 pages). Keys: "environment" (220-280 words: emissions, energy, water, waste, with the numbers), "climate" (240-300 words: climate summary under the climate standard chosen (IFRS S2, or AASB S2 for an Australian entity) covering governance, strategy and resilience, risk management, metrics and targets), ' +
    '"social" (220-280 words: people, safety, diversity, human rights, community, with the numbers), "governance_performance" (160-220 words: board, ethics, risk, certifications), "avoided" (110-160 words: emissions avoided by its solutions, reported separately from Scope 1-3 and not netted, per the WBCSD guidance; say if none yet), "targets" (5-8 items {"target":"","baseline":"","status":"On track|Watch|Behind|Not started|Achieved"}: an emissions target takes its status from key_figures.target_progress), "outlook" (120-170 words: priorities for next year), "conclusion" (260-340 words: what the year showed across environment, social and governance, with the main figures, honest about what still needs work), "looking_ahead" (160-220 words, in the organisation\'s voice: a short opening paragraph on the direction from here, then a list of 4 to 6 priorities for the year ahead as lines starting "- ", then a closing sentence on reporting progress).' }
];
const REPORT = [
  { ask: 'Write PART A (introduction and strategy) of a full ESG Report of about 60 pages. Keys: "ceo_message" (420-520 words, opening with the results of the year against the previous year), "year_in_review" (260-340 words: what improved, what changed, what was reduced, the initiatives delivered in each pillar, and the progress against the previous year, with the figures; say what got worse too), "about_report" (320-420 words: period, boundary, consolidation, standards applied with how each is used, content index, restatements, assurance, contact), "organisation_profile" (320-400 words), ' +
    '"strategy" (450-550 words: sustainability strategy, its pillars and how it links to the business), "stakeholder_engagement" (300-380 words), "stakeholders" (6-8 items {"group":"","concerns":"","how_engaged":"","frequency":""}), "materiality" (380-460 words: the assessment method, double materiality for ESRS, impact and financial ratings, validation), ' +
    '"material_topics" (8-16 items, the rated material topics first, with their ratings copied from material_topics {"topic":"","pillar":"E|S|G","impact":"Very high|High|Medium|Low","financial":"Very high|High|Medium|Low","why":"one or two sentences: the impact, risk or opportunity, and the response"}), "sdg_overview" (150-220 words: how the organisation contributes to the UN Sustainable Development Goals, the goals it affects most, positively and negatively, and how it tracks them), "sdgs" (ALL 17 UN Sustainable Development Goals, in order, one item each: {"sdg":"SDG 1 No poverty","relevance":"High|Medium|Low|Not material","contribution":"one or two sentences grounded in the facts given; for a goal that is not material say why in a few words","metric":"the reported figure that tracks it, or empty"}).' },
  { ask: 'Write PART B (governance of sustainability) of a full ESG Report of about 60 pages. Keys: "governance_structure" (420-500 words), "board_oversight" (320-400 words), "sustainability_committee" (260-340 words), "roles" (5-8 items {"role":"","responsibilities":""}), "policies" (6-10 items {"policy":"","covers":"","status":"In place|In progress|Planned"}), ' +
    '"ethics_conduct" (320-400 words), "anti_corruption" (260-340 words), "whistleblowing" (220-300 words), "risk_management" (420-500 words: ERM and how sustainability and climate risks are integrated), "cyber_privacy" (260-340 words), "tax_transparency" (160-240 words), "remuneration" (220-300 words)' + GOVCODE_ASK + '.' },
  { ask: 'Write PART C (climate, under the climate standard in standards_chosen: IFRS S2, or AASB S2 for an Australian entity, both of which build in the TCFD recommendations) of a full ESG Report of about 60 pages. Keys: "climate_governance" (320-400 words), "climate_strategy" (460-550 words), "climate_risks" (6-10 items {"risk":"","type":"Physical acute|Physical chronic|Transition policy|Transition market|Transition technology|Transition reputation","horizon":"Short|Medium|Long","likelihood":"High|Medium|Low","impact":"High|Medium|Low","financial_effect":"","response":""}), ' +
    '"opportunities" (3-6 items {"opportunity":"","horizon":"Short|Medium|Long","financial_effect":"","action":""}), "scenario_analysis" (460-550 words: when facts.scenario_analysis is given, describe exactly those scenarios, their assumptions and financial effects by year, and the conclusion, adding no other scenarios or figures; otherwise at least a 1.5°C orderly, a 2.5-3°C and a 4°C hot-house scenario, with assumptions and what changes for the business), "resilience" (260-340 words), "climate_risk_management" (320-400 words), ' +
    '"metrics_targets" (360-440 words: with the emission numbers, intensity and targets), "transition_plan" (360-440 words), "transition_actions" (5-8 items {"action":"","timing":"","emissions_effect":"","status":"Done|Under way|Planned"}).' },
  { ask: 'Write PART D (environmental performance) of a full ESG Report of about 60 pages. Keys: "ghg_methodology" (420-500 words: GHG Protocol, boundary, factor set and GWP values, the grid factor of each country in results.emissions_tCO2e.electricity_by_country, Scope 2 location and market based as described in key_figures.rules, Scope 3 categories measured and excluded with reasons from scope3_screening, estimation and uncertainty), "emissions_performance" (460-550 words: analysis of key_figures: Scope 1 and 2 on both bases, the change against the base year on each basis, the total with Scope 3 kept separate, intensity on its stated basis, the sector comparison), ' +
    '"scope3" (320-400 words), "energy" (320-400 words: energy from fuels and electricity only; refrigerants are emissions, not energy; give data-centre PUE or WUE only if they are in the data, and describe a PUE change as the change in overhead energy (PUE minus 1), not in PUE itself), "water" (300-380 words), "waste" (300-380 words), "biodiversity" (240-320 words), "environmental_compliance" (200-280 words), "carbon_pricing" (320-420 words: the carbon prices, carbon taxes and border adjustments (EU and UK CBAM) that apply, the exposure in the data, the internal carbon price, and the carbon credits held: type, standard, integrity (ICVCM CCP label, corresponding adjustments) and how they are used and claimed under SBTi, VCMI or ISO 14068-1, never netted against gross emissions; say what is not yet in place), "avoided_emissions" (380-460 words: the projects and solutions that avoid emissions, the baselines and attribution, verification, why they are reported separately from and never netted against Scope 1-3 under the WBCSD Guidance on Avoided Emissions and the GHG Protocol, and the carbon credits retired, distinguishing avoidance and removal credits; if there are none, say what is planned), "env_initiatives" (5-8 items {"initiative":"","outcome":"","next":""}).' },
  { ask: 'Write PART E (social performance) of a full ESG Report of about 60 pages. Keys: "people_strategy" (320-400 words), "workforce_profile" (320-400 words: analysis of the numbers), "health_safety" (460-550 words: with injuries, fatalities, LTIFR, training and the safety system), "dei" (360-440 words), "training_development" (300-380 words), ' +
    '"human_rights" (360-440 words: ILO, child labour, modern slavery, living wage), "indigenous" (240-320 words), "community" (300-380 words), "supply_chain" (300-380 words), "customers_data" (220-300 words), "social_initiatives" (5-8 items {"initiative":"","outcome":"","next":""}).' },
  { ask: 'Write PART F (governance performance, targets and roadmap) of a full ESG Report of about 60 pages. Keys: "governance_performance" (360-440 words: board, ethics, risk and controls described with the figures in the data; no scores), "certifications" (260-340 words), "scorecard_commentary" (320-400 words: where the organisation stands on its material topics and the disclosure gaps it is closing next, from results.gaps; no scores, readiness or alignment percentages), ' +
    '"targets" (8-12 items {"pillar":"E|S|G","target":"","baseline":"","target_year":"","status":"On track|Watch|Behind|Not started|Achieved"}: an emissions target takes its status from key_figures.target_progress; one target per measure), "roadmap" (6-10 items {"year":"e.g. FY2027","focus":"","actions":""}), "data_quality" (320-400 words: data sources, controls, estimates, assurance readiness), "forward_looking" (150-220 words), "conclusion" (420-520 words, a full page: what this report shows across environment, social and governance, with the main figures and progress against last year, and honest about what still needs work), "looking_ahead" (220-300 words, in the organisation\'s voice: a short opening paragraph on the direction from here, then a list of 4 to 6 priorities for the year ahead as lines starting "- ", then a closing sentence on reporting progress), "glossary" (14-22 items {"term":"","meaning":""}).' },
  { ask: 'Write PART G (reporting standards) of a full ESG Report of about 60 pages, for the standards the organisation chose (standards_chosen). Keys: "standards_overview" (300-380 words: why these standards, how they fit together, e.g. IFRS S2 for climate (AASB S2 only for an Australian entity), GRI for impacts, ESRS for double materiality, Bursa common indicators), ' +
    '"alignment" (one item per chosen standard {"standard":"","how_applied":"140-200 words","gaps":"","next_steps":""}), "sasb_metrics" (4-8 items {"metric":"","value":"from the data or Not yet measured","unit":"","note":""} for the organisation\'s industry), "assurance_readiness" (240-320 words: from results.assurance).' }
];
// 🧪 for the evals (netlify/lib/evals.mjs): one part of a statement or report written exactly as writeDoc writes it (same prompt,
// same learned rules, same verified references, same review-desk decisions), for a sample organisation, and nothing saved
export async function evalWrite(e, { kind = 'statement', part = 1, decisions = null } = {}) {
  if (!llmSetup()) return { error: 'AI is not set up yet: add LLM_API_KEY (DeepSeek) in Netlify.' };
  const PARTS = (kind === 'report' ? REPORT : STATEMENT).map((p) => (govCodeFor(e) ? p : { ...p, ask: p.ask.replace(GOVCODE_ASK, '') })), F = facts(e), p = PARTS[part];
  if (!p) return { error: 'No such part' };
  if (decisions) F.review_decisions = { note: 'The person reviewed earlier versions of this document. Treat the facts in "confirmed" as confirmed data and reuse that wording where the topic comes up (no [to confirm] for those facts); never write the statements in "removed".', confirmed: decisions.confirmed || [], removed: decisions.removed || [] };
  F.verified_references = { note: 'When you cite a paragraph, section or disclosure number of a standard, use only these references (checked against the official texts). If what you need is not here, name the standard without a paragraph number.', list: SREF.forAI(e.std) };
  const pol = await LEARN.policy(kind).catch(() => ({ text: '' })), sys = BASE + (pol.text || ''), t0 = Date.now();
  const r = await llmJson([{ role: 'system', content: sys }, { role: 'user', content: JSON.stringify({ task: p.ask, organisation_data: F }) }], { maxTokens: kind === 'report' ? 16000 : 12000, timeoutMs: 420000, temperature: 0.35 });
  const sections = {}; Object.entries((r && r.data) || {}).forEach(([k, v]) => { if (k !== '_cutOff' && v != null) sections[k] = v; });
  return { sections, facts: F, used: (r && r.used) || 0, ms: Date.now() - t0, variant: pol.v || '' };
}

export async function writeDoc(id, kind, lang, by) {
  kind = kind === 'report' ? 'report' : 'statement';
  const e = await get(id); if (!e) return { error: 'This reporting entity was not found' };
  const AU = ASRS.forEntity(e);   // 🇦🇺 an Australian climate report must have its two scenarios, unless it is a Group 3 statement of no material risks
  if (AU && AU.noMaterial && AU.noMaterial.error) return { error: AU.noMaterial.error };
  if (AU && AU.blocking && (e.std || []).includes('AASB_S2')) return { error: AU.blocking };
  if (!llmSetup()) return { error: 'AI is not set up yet: add LLM_API_KEY (DeepSeek) in Netlify.' };
  try { await checkLimit(); } catch (err) { return { error: err.message }; }
  const PARTS = (kind === 'report' ? REPORT : STATEMENT).map((p) => (govCodeFor(e) ? p : { ...p, ask: p.ask.replace(GOVCODE_ASK, '') })), F = facts(e), PG = await progress(e).catch(() => null);
  F.results.progress_vs_previous_year = PG && (PG.prev || PG.items.length) ? { previous_year: PG.prev || 'from the Achievements register only', this_year: PG.now, improved: PG.improved, worse: PG.worse, esg_progress_index: PG.index, index_change_pct: PG.indexYoy, target_path: PG.target || undefined, measures: PG.items.map((x) => ({ measure: x.label, pillar: x.pillar, unit: x.unit, previous: x.prev, now: x.now, change: x.change == null ? null : x.change + (x.kind === 'points' ? ' points' : '%'), result: x.better })) } : 'No previous year to compare with yet';
  // 🧮 the budget is worked out, not capped: every part gets the AI's full writing room (16,000 tokens asked; the call steps down to what the
  // model allows) on top of the organisation's data it reads, so a long report is never refused for being long
  const inTok = Math.ceil(JSON.stringify(F).length / 3.6) + 900, perOut = kind === 'report' ? 16000 : 12000, budget = PARTS.length * (inTok + perOut);
  const pol = await LEARN.policy(kind).catch(() => ({ v: 'v0', vName: 'Baseline', rules: [], text: '' }));   // 🧠 the variant and the learned rules for this writing
  // ✅ what the person already decided on the review desk of earlier versions (kept, filled in, edited, removed): given to the AI and
  // applied again after writing, so the same statements never come back for review
  const old0 = await kv.get('esgdoc:' + e.id + ':' + kind).catch(() => null), DEC = decisionsOf(old0);
  if (DEC.length) F.review_decisions = { note: 'The person reviewed earlier versions of this document. Treat the facts in "confirmed" as confirmed data and reuse that wording where the topic comes up (no [to confirm] for those facts); never write the statements in "removed".',
    confirmed: DEC.filter((d) => d.type !== 'remove').map((d) => d.to || d.from).filter(Boolean).slice(-80), removed: DEC.filter((d) => d.type === 'remove').map((d) => d.from).slice(-40) };
  // 📚 cite standards only from the verified reference library (the Standards checker agent keeps it right)
  F.verified_references = { note: 'When you cite a paragraph, section or disclosure number of a standard, use only these references (checked against the official texts). If what you need is not here, name the standard without a paragraph number.', list: SREF.forAI(e.std) };
  const L = LANG[lang] ? lang : 'en', sys = BASE + pol.text + (L !== 'en' ? ` Write every value in ${LANG[L]} (natural, professional ${LANG[L]}; JSON keys stay in English; keep standard names such as IFRS S2, GRI 305, ESRS E1 and units as they are). That includes the short values in tables (ratings such as High or Medium, horizons such as Short or Long, risk types such as Transition policy, statuses such as In place or Planned): write them in ${LANG[L]} too. Acronyms (CBAM, GHG, SAF), Scope 1/2/3, ISO and GRI numbers and tCO2e stay in English.` : '');
  // every part is asked for; a part that fails or comes back empty is asked again (up to twice, while there is time), so the whole document gets written
  const t0 = Date.now(), keysOf = (p) => [...new Set([...p.ask.matchAll(/"([a-z][a-z0-9_]{2,})"\s*\(/g)].map((m) => m[1]))], textKeys = (p) => [...new Set([...p.ask.matchAll(/"([a-z][a-z0-9_]{2,})"\s*\(\d+-\d+ words/g)].map((m) => m[1]))];
  const asText = (v) => (typeof v === 'string' ? v : v && typeof v === 'object' && !Array.isArray(v) && typeof (v.text || v.content || v.body) === 'string' ? (v.text || v.content || v.body) : v);   // {"text":"…"} is read as text
  const usable = (v) => (typeof v === 'string' ? v.trim().length > 20 : Array.isArray(v) ? v.some((x) => (x && typeof x === 'object' ? Object.values(x).join('').trim() : String(x || '').trim())) : false);
  // a part's answer: what it gave (usable values only) and which narrative sections it left out
  const one = (p, tries, ms) => llmJson([{ role: 'system', content: sys }, { role: 'user', content: JSON.stringify({ task: p.ask + (tries ? ' Keep each text at the lower end of its word range, include every key asked for, and return complete, valid JSON.' : ''), organisation_data: F }) }], { maxTokens: perOut, timeoutMs: ms, temperature: 0.35 })
    .then((r) => { const d0 = r.data && typeof r.data === 'object' ? r.data : {}, d = {}; Object.keys(d0).forEach((k) => { if (k === '_cutOff') return; const v = textKeys(p).includes(k) ? asText(d0[k]) : d0[k]; if (usable(v)) d[k] = v; });
      const miss = textKeys(p).filter((k) => typeof d[k] !== 'string');
      if (!Object.keys(d).length) throw new Error('the AI returned no usable text');
      return { data: d, miss, used: r.used || 0, cut: !!(r.cutOff || d0._cutOff) }; })
    .catch((err) => ({ data: {}, miss: textKeys(p), used: 0, error: err.message }));
  const res = await Promise.all(PARTS.map((p) => one(p, 0, 420000)));
  // a part that failed, or left out any narrative section, is asked again (up to twice, while there is time); the better answers are merged
  for (let round = 1; round <= 2; round++) {
    const left = 840000 - (Date.now() - t0), todo = res.map((r, i) => (r.error || r.miss.length ? i : -1)).filter((i) => i >= 0);
    if (!todo.length || left < 150000) break;
    const again = await Promise.all(todo.map((i) => one(PARTS[i], round, Math.min(360000, left - 45000))));
    todo.forEach((i, j) => { const a = again[j], b = res[i], used = (b.used || 0) + (a.used || 0); if (a.error) { res[i] = { ...b, used, error: b.error && a.error }; return; }
      const data = { ...b.data, ...a.data }; res[i] = { data, used, cut: a.cut || (b.cut && Object.keys(b.data).some((k) => !(k in a.data))), retried: round, miss: textKeys(PARTS[i]).filter((k) => typeof data[k] !== 'string') }; });
  }
  const failed = res.filter((r) => r.error); if (failed.length === res.length) return { error: 'The AI could not write the ' + (kind === 'report' ? 'ESG report' : 'sustainability statement') + ': ' + failed[0].error };
  const raw = Object.assign({}, ...res.map((r) => r.data)); let tokens = res.reduce((a, r) => a + (r.used || 0), 0);
  const sections = {};   // text stays text (long), lists stay lists of small objects
  Object.entries(raw).forEach(([k, v]) => { const kk = str(k, 40).replace(/[^a-z0-9_]/gi, ''); if (!kk) return;
    if (typeof v === 'string') sections[kk] = str(v, 9000);
    else if (Array.isArray(v)) sections[kk] = v.slice(0, 24).map((x) => (x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).slice(0, 8).map(([a, b]) => [str(a, 30), str(b, 1500)])) : str(x, 600))).filter((x) => (typeof x === 'string' ? x : Object.values(x).join('')));
  });
  // a part the AI still could not write keeps its text from the latest earlier version, so no chapter is left empty
  const prev0 = await kv.get('esgdoc:' + e.id + ':' + kind).catch(() => null), prevDoc = prev0 && prev0.lang === L ? prev0 : null, kept = [], lost = [];   // only text in the same language is reused
  let keptRev = null;
  res.forEach((r, i) => { const miss = keysOf(PARTS[i]).filter((k) => sections[k] == null); if (!r.error && !miss.length) return; const name = (PARTS[i].ask.match(/PART ([A-Z]) \(([^)]+)\)/) || [])[0] || ('part ' + (i + 1)), ks = keysOf(PARTS[i]).filter((k) => prevDoc && prevDoc.sections && prevDoc.sections[k] != null && sections[k] == null);
    if (ks.length) { ks.forEach((k) => { sections[k] = prevDoc.sections[k]; }); keptRev = keptRev == null ? prevDoc.rev : Math.min(keptRev, prevDoc.rev); kept.push((r.error ? name : ks.length + ' section' + (ks.length === 1 ? '' : 's') + ' of ' + name) + ' kept from v' + prevDoc.ver); }
    const still = keysOf(PARTS[i]).filter((k) => sections[k] == null);   // narratives and tables alike   // checked again after any text was restored, so every missing section is named
    if (still.length) lost.push(name + ' (' + (r.error && !ks.length ? str(r.error, 90) + '; ' : '') + 'left out: ' + still.join(', ') + ')'); });
  const cut = res.filter((r) => r.cut).length;
  // 🔎 the sources check: statements the data does not back, found before anyone publishes (a rule pass, then the AI reading each part against the data)
  let rec0fix = []; const fixed = tidy(sections, F, e);   // ⚖️ the mistakes a rule can put right (labels, part letters, internal notes), then the ones it can only flag
  // 🧮 neurosymbolic repair: sentences whose figures the data does not back are rewritten by the AI from the facts (or marked to confirm)
  let nesyFix = 0; if (840000 - (Date.now() - t0) > 300000) { const fb = NESY.factBase(F, PG), chk = NESY.integrity(sections, fb); if (chk.flagged.length) { const rp = await NESY.repair(sections, chk.flagged, F, PG, L).catch(() => ({ fixed: 0, used: 0 })); nesyFix = rp.fixed; tokens += rp.used || 0; } }
  const checks = await sourceCheck(sections, F, L, t0).catch(() => ({ items: [], used: 0 }));
  tokens += checks.used || 0; checks.items = consistency(sections, F, e).concat(checks.items || []).slice(0, 80); rec0fix = fixed;
  const carry = carryDecisions(sections, checks.items, DEC); checks.items = carry.checks;
  // 🔁 what the exact matching missed (the AI words things differently each time) is settled from the same decisions by meaning
  if (DEC.length && 840000 - (Date.now() - t0) > 90000) { const rs = await settleByMeaning(sections, checks.items, DEC, L).catch(() => null); if (rs) { checks.items = rs.checks; carry.n += rs.n; tokens += rs.used || 0; } }
  const cite = SREF.citeCheck(sections);   // ✏️ known citation mistakes put right; citations outside the verified library listed for the agent
  // a flag on a [to confirm] sentence that has since been settled goes with it
  if (DEC.length) { const flat = JSON.stringify(sections); checks.items = checks.items.filter((c) => !/\[to confirm/i.test(c.quote || '') || flat.includes(JSON.stringify(String(c.quote).slice(0, 50)).slice(1, -1))); }
  const rec = { at: Date.now(), by: str(by, 60), kind, ver: 0, lang: L, tokens, cap: budget, parts: PARTS.length, checks: checks.items, fixed: rec0fix, decided: DEC, carried: carry.n, cites: { fixed: cite.fixed.length, why: [...new Set(cite.fixed)].slice(0, 6), unknown: cite.unknown, checked: SREF.CHECKED }, toConfirm: Object.values(sections).reduce((a, v) => a + (JSON.stringify(v || '').match(/\[to confirm/gi) || []).length, 0), checkedBy: checks.by, partial: [lost.length ? lost.length + ' of ' + PARTS.length + ' parts could not be written in full: ' + lost.join('; ') : '', kept.length ? 'the AI could not rewrite ' + kept.join(', ') : '', cut ? cut + ' part' + (cut === 1 ? ' was' : 's were') + ' cut short by the token limit' : ''].filter(Boolean).join('; '), method: METHOD, std: e.std || [], rev: keptRev != null && keptRev < e.rev ? keptRev : e.rev, sections };   // text kept from an older version keeps the older data version, so the out-of-date warning shows
  // 🧠 an episode on Champ's learning trajectory: its automatic reward now, the person's 👍 / 👎 later
  // 📚 the report on the benchmark scorecard, against its peers among the best published reports; it is part of the reward
  const bm = await benchOf(e, rec, PG).catch(() => null);
  if (bm) rec.bench = { score: bm.score, median: bm.median, top: bm.top, group: bm.group, peers: bm.peers, gaps: bm.gaps.slice(0, 10) };
  rec.sections = rec.sections || sections; rec.nesy = NESY.evaluate({ e, calc: compute(e), F, prog: PG, doc: rec, C: bm ? bm.score : 0 }); rec.nesy.repaired = nesyFix; rec.nesy.flagged = rec.nesy.flagged.slice(0, 20);
  const ep = await LEARN.episode({ slot: kind, v: pol.v, rules: pol.rules, esg: e.id, kind, rev: e.rev, auto: bm ? 0.6 * LEARN.docReward(rec) + 0.4 * bm.score / 100 : LEARN.docReward(rec), checks: (rec.checks || []).length, toConfirm: rec.toConfirm, by }).catch(() => null);
  if (ep) rec.learn = { ep: ep.id, v: pol.vName, rules: pol.rules.length, reward: Math.round(100 * ep.r) };
  // the version is given out atomically, so two people writing at once get v2 and v3, not two v2s
  const saved = await kv.update('esgdoc:' + e.id + ':' + kind, (prev) => ({ ...rec, ver: ((prev && prev.ver) || 0) + 1 }), () => null), ver = saved.ver; rec.ver = ver;
  await kv.update('esg:' + e.id, (x) => { if (!x) return x; x.docs = [{ kind, ver, at: rec.at, by: rec.by, lang: L, tokens, std: rec.std, partial: rec.partial, rev: rec.rev }].concat(x.docs || []).sort((a, b) => (b.kind === a.kind ? b.ver - a.ver : b.at - a.at)).slice(0, 40); logIt(x, by, (kind === 'report' ? 'ESG report' : 'Sustainability statement') + ' narrative v' + ver + ' written by AI (' + tokens.toLocaleString('en-AU') + ' tokens)'); return x; }, () => null).catch(() => {});
  await usage(1, tokens);
  // 📝 the learning step: reasons given with 👍 / 👎 and findings the checks keep raising become rules for next time
  await learnStep((rec.checks || []).map((c) => c.why || c.what || '').filter(Boolean).concat(((rec.bench || {}).gaps || []).filter((g) => g.writing && (g.leaders == null || g.leaders >= 50)).map((g) => 'Leading published reports show this and this report fell short: ' + g.practice))).catch(() => {});
  return rec;
}
// 🧮 the formula for a report as it stands (Coverage from the scorecard, Integrity of its claims, the Gates)
export async function nesyOf(e, doc) {
  const PG = await progress(e).catch(() => null), b = await benchOf(e, doc, PG).catch(() => null);
  return NESY.evaluate({ e, calc: compute(e), F: facts(e), prog: PG, doc, C: b ? b.score : 0 });
}
export async function benchOf(e, doc, prog) {
  const c = compute(e), size = SIZE.bandOf(e), own = BENCH.scoreOwn({ e, calc: c, cover: c.coverage, doc, prog: prog === undefined ? await progress(e).catch(() => null) : prog, na: SIZE.naFor(e) });
  return BENCH.compare(own, (e.org || {}).industry, (e.org || {}).country, size);
}
// 📈 every report's score on the 100-point scorecard, and its history (one point per report per day), for the road-to-85 chart
export async function benchAll() {
  const ents = await list(), day = new Date().toISOString().slice(0, 10), rows = [];
  for (const x of ents.slice(0, 40)) { const e = await get(x.id); if (!e) continue;
    const doc = (await lastDoc(e.id, 'report').catch(() => null)) || (await lastDoc(e.id, 'statement').catch(() => null));
    const b = await benchOf(e, doc).catch(() => null); if (!b) continue;
    const n = (doc && doc.nesy && doc.nesy.C === b.score && doc.nesy.size) ? doc.nesy : NESY.evaluate({ e, calc: compute(e), F: facts(e), prog: await progress(e).catch(() => null), doc, C: b.score });
    const sz = SIZE.bandOf(e), stg = SIZE.stageOf(n.Q);
    rows.push({ id: e.id, name: (e.org || {}).name || x.name || e.id, year: (e.org || {}).year || '', score: b.score, cats: b.cats, reach: b.reach, road: (b.road || []).length, size: { band: sz.band, label: sz.label, sme: sz.sme, pathway: sz.pathway }, stage: stg, nesy: { C: n.C, I: n.I, G: n.G, Q: n.Q, working: n.working, claims: n.claims, verified: n.verified, broken: (n.gates || []).filter((g) => !g.ok).length } }); }
  const H = await kv.update('bench:hist', (h) => { h = h || {}; rows.forEach((r) => { const L = (h[r.id] = h[r.id] || []); const last = L[L.length - 1]; if (last && last.d === day) last.s = r.score; else L.push({ d: day, s: r.score }); h[r.id] = L.slice(-120); }); return h; }, () => ({})).catch(() => ({}));
  rows.forEach((r) => { r.hist = (H || {})[r.id] || [{ d: day, s: r.score }]; });
  return rows.sort((a, b) => b.score - a.score);
}
export async function benchRead(id, text, file, by, more) {
  const no = await aiReady(); if (no) return { error: no };
  return BENCH.scoreReport(id, text, file, async (q) => { const r = await llmJson([{ role: 'system', content: q.system }, { role: 'user', content: JSON.stringify(q.user) }], { maxTokens: 4500, timeoutMs: 300000, temperature: 0.1 }).catch((err) => ({ error: err.message })); if (r.error) return { error: r.error }; await usage(1, r.used || 0); return { ...(r.data || {}), _used: r.used || 0 }; }, by, more);
}
export async function learnStep(findings) {
  return LEARN.distill(async (q) => { const r = await llmJson([{ role: 'system', content: q.system }, { role: 'user', content: JSON.stringify(q.user) }], { maxTokens: 900, timeoutMs: 90000, temperature: 0.2 }); await usage(1, r.used || 0); return r.data; }, findings);
}
// ⚖️ tidy: rule fixes on the AI's text. Each returns what it changed, so the person sees it in the checks.
const PARTNAME = { A: 'Introduction and strategy', B: 'Governance', C: 'Climate', D: 'Environment', E: 'Social', F: 'Performance and roadmap', G: 'Reporting standards', H: 'Appendices' };
const fmtN = (v) => (v == null ? null : Math.round(v).toLocaleString('en-AU'));
function walk(sections, fn) { Object.keys(sections).forEach((k) => { const v = sections[k];
  if (typeof v === 'string') sections[k] = fn(v, k);
  else if (Array.isArray(v)) v.forEach((x) => { if (x && typeof x === 'object') Object.keys(x).forEach((f) => { if (typeof x[f] === 'string') x[f] = fn(x[f], k); }); }); }); }
export function tidy(sections, F, e) {
  const out = [], kf = ((F || {}).results || {}).key_figures || {}, tot = fmtN(kf['Total Scope 1, 2 and 3 (location-based)']), totM = fmtN(kf['Total Scope 1, 2 and 3 (market-based)']), fix = (k, what) => { if (out.length < 40) out.push({ key: k, what }); };
  walk(sections, (t, k) => { let x = t;
    // a total that includes Scope 3 called "Scope 1 and 2"
    [[tot, 'location-based'], [totM, 'market-based']].forEach(([n, b]) => { if (!n) return; const re = new RegExp('(?:combined |total |gross )?Scope 1 (?:and|&|\\+) ?2(?: \\((?:location|market)[- ]based\\))?((?:[^.;]{0,50}?))\\b' + n.replace(/,/g, ',') + '\\b', 'gi');
      x = x.replace(re, (m, mid) => { fix(k, 'Relabelled ' + n + ' tCO2e as the total of Scope 1, 2 and 3 (' + b + ')'); return 'total Scope 1, 2 and 3 (' + b + ')' + mid + n; }); });
    // "Part C" and the like: the chapters are named, not lettered
    x = x.replace(/\b(?:in |see |under )?Part ([A-H])\b(?: \(([^)]*)\))?/g, (m, L) => { fix(k, 'Replaced "Part ' + L + '" with the part\'s name'); return (/^(in|see|under) /i.test(m) ? m.split(' ')[0] + ' ' : '') + 'the ' + PARTNAME[L] + ' section'; });
    // internal labels never reach the reader
    x = x.replace(/\s*\((?:sample|draft|narrative v\d+)\)/gi, () => { fix(k, 'Removed an internal label'); return ''; });
    return x; });
  // 🔁 repeated text: a sentence said before (anywhere) is dropped, and in one part no more than two sentences may start with the same eight words
  //  (an AI loop such as "We will also report on the number of safety…" over and over)
  const said = new Set(); let dropped = 0; const per = {};
  const norm = (t) => t.toLowerCase().replace(/\[to confirm[^\]]*\]/g, '').replace(/[^a-z ]+/g, ' ').replace(/\s+/g, ' ').trim();
  walk(sections, (t, k) => { const st = per[k] = per[k] || {};
    const keep = String(t).split(/\n/).map((para) => para.split(/(?<=[.!?])\s+(?=[A-Z\["“(])/).filter((sn) => { const n = norm(sn); if (n.split(' ').length < 6) return true;
      const pre = n.split(' ').slice(0, 8).join(' '); if (said.has(n) || (st[pre] || 0) >= 2) { dropped++; return false; } said.add(n); st[pre] = (st[pre] || 0) + 1; return true; }).join(' ')).join('\n');
    return keep; });
  if (dropped) fix('all', 'Removed ' + dropped + ' repeated sentence' + (dropped === 1 ? '' : 's'));
  return out;
}
// 🧭 consistency: what a rule can only flag for a person to settle
export function consistency(sections, F, e) {
  const items = [], add = (key, quote, why) => { if (items.length < 40) items.push({ key, quote: str(quote, 240), why, by: 'rule' }); }, R = (F || {}).results || {}, o = e.org || {};
  const as = R.assurance || {}, done = /Completed/.test(as.status || ''), cp = R.carbon_pricing || {}, notApply = (cp.schemes_that_do_not_apply || []).map((x) => x.scheme), ctry = o.country || '';
  const sents = []; walk(JSON.parse(JSON.stringify(sections)), (t, k) => { String(t).split(/(?<=[.!?])\s+/).forEach((sn) => sents.push([k, sn])); return t; });
  sents.forEach(([k, sn]) => {
    if (!done && /(limited|reasonable) assurance/i.test(sn) && /\b(obtained|provided|received|completed|has been assured|were assured|was assured|issued)\b/i.test(sn) && !/\b(will|plan|planned|intend|seek|to be)\b/i.test(sn)) add(k, sn, 'Assurance is ' + (as.status || 'not started') + ' with ' + (as.provider || 'no provider') + ': it cannot be described as obtained.');
    notApply.forEach((nm) => { const w = nm.split(/[ (]/)[0] + ' ' + (nm.split(' ')[1] || ''); if (sn.includes(nm) || (w.trim().length > 6 && sn.includes(w.trim()))) { if (/\b(liab|subject to|pay|payable|cost of|exposure|taxed)\b/i.test(sn) && !/not (apply|liable|subject)|below the threshold|does not/i.test(sn)) add(k, sn, nm + ' does not apply to this organisation (' + ((cp.schemes_that_do_not_apply || []).find((x) => x.scheme === nm) || {}).why + ')'); } });
    if (/NEWater/i.test(sn) && (/Johor|Malaysia|Indonesia|Batam/i.test(sn) || ctry !== 'Singapore')) add(k, sn, 'NEWater is a Singapore supply: it cannot serve a site outside Singapore.');
    if (/\bAASB S[12]\b/.test(sn) && ctry !== 'Australia' && !(e.std || []).some((x) => /^AASB/.test(x))) add(k, sn, 'AASB S1 and S2 apply to Australian entities only, and are not among the chosen standards.');
    if (/\bPart [A-H]\b/.test(sn)) add(k, sn, 'Refers to a part by letter: the report names its parts.');
    if (/\bavoided\b/i.test(sn) && (R.reductions_at_own_sites_tCO2e || { items: [] }).items.some((x) => x.t != null && sn.includes(fmtN(x.tCO2e)))) add(k, sn, 'A saving at our own sites is a reduction in Scope 1 and 2, not an avoided emission.');
    if (/\bwater[- ]stress/i.test(sn) && (e.resources || {}).waterStress === 'No' && /\b(in|located in|operate in|exposed to) (a |an )?(high[- ])?water[- ]stress/i.test(sn) && !/\bno\b|\bnot\b|\bnone\b/i.test(sn)) add(k, sn, 'The data records no sites in water-stressed areas.');
  });
  // 📇 contact details: dots typed as commas, an address in another country, and more than one main phone number
  const web = [o.website, o.contactEmail].filter(Boolean);
  web.forEach((w) => { if (/[a-z0-9],(com|net|org|co|sg|my|au|uk|io)\b/i.test(w) || (/@/.test(w) && !/@[^@\s]+\.[a-z]{2,}$/i.test(w))) add('contact', w, 'This email or web address looks wrong (commas where dots belong?): correct it in Organisation.'); });
  if (o.address && o.country) { const pc = placeCountry(o.address); if (pc !== o.address && pc !== o.country) add('contact', o.address, 'The address is in ' + pc + ', but the main country of operation is ' + o.country + ': give the registered or head office address.'); }
  if ((String(o.address || '').match(/\b\d{5,6}\b/g) || []).length > 1) add('contact', o.address, 'The address has more than one postcode.');
  // the same avoided figure given to more than one project
  const av = (R.avoided_emissions_tCO2e || {}).items || []; sents.forEach(([k, sn]) => av.forEach((x) => { const n = fmtN(x.tCO2e); if (n && n !== '0' && sn.includes(n)) av.filter((y) => y !== x && y.name && sn.includes(y.name) && !sn.includes(x.name)).forEach((y) => add(k, sn, n + ' tCO2e belongs to ' + x.name + ', not ' + y.name + '.')); }));
  return items;
}
const PILLAR = { env: 'Environment (emissions, energy, water, waste, climate risk and targets)', soc: 'Social (workforce, safety, diversity, human rights, Indigenous peoples, community, suppliers)', gov: 'Governance (board, ethics, anti-corruption, risk, cyber, certifications)' };
// 🔎 statements with no data behind them: claims of compliance, restatements, boundaries, funding, pay, contacts and named plans the data does not give,
// plus each [to confirm] gap. The rules find the usual suspects; the AI then reads every narrative section against the data (in parallel, while there is time).
const RISKY = [[/in accordance with/i, 'A compliance claim ("in accordance with") needs the standard\'s full requirements to be met; the data only records that the standard was chosen.'],
  [/restat/i, 'Restatements are not recorded in the data.'], [/joint ventures?|\bassociates\b/i, 'Joint ventures and associates are not recorded in the data.'], [/\bfunded\b|fully budgeted|budget (?:is )?approved/i, 'Funding is not recorded in the data.'],
  [/\bcontact\b|@|\bemail\b/i, 'Contact details are not recorded in the data.'], [/reconciliation action plan|\bRAP\b/i, 'The data records an Indigenous peoples policy or plan, not a named Reconciliation Action Plan.']];
async function sourceCheck(sections, F, L, t0) {
  const items = [], seen = new Set(), add = (key, quote, why, by) => { const q = str(quote, 240), k = key + '|' + q.slice(0, 80); if (!q || seen.has(k)) return; seen.add(k); items.push({ key, quote: q, why: str(why, 240), by }); };
  const sentences = (t) => String(t || '').split(/(?<=[.!?])\s+/).filter((x) => x.length > 12);
  const texts = Object.entries(sections).filter(([, v]) => typeof v === 'string' && v.length > 40);
  texts.forEach(([k, v]) => sentences(v).forEach((sn) => { if (/\[to confirm/i.test(sn)) add(k, sn, 'Marked by the AI: the data did not give this, so it needs confirming or removing.', 'gap');
    RISKY.forEach(([re, why]) => { if (re.test(sn) && !(re.source.includes('accordance') && /with reference to/i.test(sn))) add(k, sn, why, 'rule'); }); }));
  const left = 840000 - (Date.now() - t0); if (left < 120000 || !texts.length) return { items: items.slice(0, 60), used: 0, by: 'rules' };
  // the AI check: the narrative in groups of about 8,000 characters, each against the same data
  const groups = []; let cur = {}, n = 0; texts.forEach(([k, v]) => { if (n + v.length > 8000 && n) { groups.push(cur); cur = {}; n = 0; } cur[k] = v; n += v.length; }); if (n) groups.push(cur);
  const sys = 'You check an ESG report against its source data. List each sentence that states a fact, figure, date, name, plan, policy, certification, partnership, compliance claim or commitment that is NOT supported by organisation_data. ' +
    'Calculated figures that follow from the data (sums, percentages, differences) are supported. General method statements ("we use the GHG Protocol") are supported when the standard is in the chosen standards. Do not list opinions or plans already in the data. ' +
    'Return JSON only: {"unsupported":[{"key":"<section key>","quote":"<the exact sentence>","why":"<what the data lacks, in under 20 words>"}]}. Return an empty list when everything is supported.' + (L !== 'en' ? ' The text may be in another language; write "why" in English.' : '');
  let used = 0;
  const rs = await Promise.all(groups.slice(0, 10).map((g) => llmJson([{ role: 'system', content: sys }, { role: 'user', content: JSON.stringify({ organisation_data: F, sections: g }) }], { maxTokens: 1800, timeoutMs: Math.min(150000, left - 30000), temperature: 0 })
    .then((r) => { used += r.used || 0; return arr((r.data || {}).unsupported, 40); }).catch(() => [])));
  rs.flat().forEach((x) => { if (x && sections[x.key] != null && String(sections[x.key]).includes(String(x.quote || '').slice(0, 40))) add(String(x.key), x.quote, x.why || 'Not found in the data.', 'ai'); });
  return { items: items.slice(0, 60), used, by: 'rules and AI' };
}
/* ---------------- 📥 reading data in: electricity bills, and spreadsheets from other systems ---------------- */
const BILL_SYS = 'You read electricity bills (utility invoices) for greenhouse gas reporting. Return JSON only. Never invent a number: leave a value null when the bill does not show it. Quantities are energy actually used in the billing period (not demand kW, not estimates of future use).';
export async function readBill(text, file, by) {
  if (!llmSetup()) return { error: 'AI is not set up yet: add LLM_API_KEY (DeepSeek) in Netlify.' };
  try { await checkLimit(); } catch (err) { return { error: err.message }; }
  text = String(text || '').slice(0, 24000); if (text.replace(/\s/g, '').length < 40) return { error: '“' + str(file, 120) + '” has no readable text. A scanned bill needs a text PDF (most suppliers can send one), or type the figures in.' };
  const r = await llmJson([{ role: 'system', content: BILL_SYS }, { role: 'user', content: JSON.stringify({ task: 'Find every electricity account or meter on this bill. Keys: "bills": [{"supplier":"","site":"supply address or site name","meter":"NMI, MPAN, meter or account number","from":"YYYY-MM-DD","to":"YYYY-MM-DD","kwh": total electricity used in the period in kWh (add peak, off-peak, shoulder and controlled load; convert MWh to kWh),"green": kWh of GreenPower or renewable electricity bought on this bill (0 if none shown),"cost": total amount of the bill including tax,"cur":"AUD, MYR, SGD..."}], "warnings": ["anything unclear"]', file: str(file, 120), bill: text }) }],
    { maxTokens: 1800, timeoutMs: 120000, temperature: 0 }).catch((err) => ({ error: err.message }));
  if (r.error) return { error: r.error };
  const bills = cleanBills(arr((r.data || {}).bills, 20).map((x) => ({ ...x, file }))), warnings = arr((r.data || {}).warnings, 6).map((x) => str(x, 200)).filter(Boolean);
  await usage(1, r.used || 0);
  return { bills, warnings, tokens: r.used || 0 };
}
/* ---------------- 📄 an annual or sustainability report read in ----------------
   Company facts and the year's achievements can be taken freely; every other indicator is year-specific and comes in only after the person has
   seen which year the document covers and agreed (signed) to use it. The AI quotes the line each figure comes from, and never guesses. */
const COMPANY_FIELDS = ['name', 'reg', 'industry', 'country', 'currency', 'listing', 'boundary', 'entities', 'about', 'tagline', 'website', 'phone', 'address', 'contact', 'contactRole', 'contactEmail'];
const ANNUAL_SYS = 'You read a company\'s annual report, sustainability report or integrated report for ESG reporting. Return JSON only. Never invent anything: take only what the document states, and quote the line it comes from. ' +
  'Work out which financial year the document reports on (for example FY2024, or the year ending 30 June 2024), from its title, the period and the financial statements, not from the date it was published.';
export async function readAnnual(text, file, by) {
  if (!llmSetup()) return { error: 'AI is not set up yet: add LLM_API_KEY (DeepSeek) in Netlify.' };
  try { await checkLimit(); } catch (err) { return { error: err.message }; }
  text = String(text || ''); const pages = text.length;
  if (text.replace(/\s/g, '').length < 200) return { error: '“' + str(file, 120) + '” has no readable text. A scanned report needs a text PDF or a Word file.' };
  // a long report: the start (profile, chair's letter), the sustainability and people sections, and anything with figures, up to about 60,000 characters
  if (text.length > 90000) { const paras = text.split(/\n{2,}|(?<=\.)\s{2,}/), keep = [], want = /sustainab|emission|scope [123]|tco2|energy|electric|water|waste|employee|workforce|women|safety|injur|ltifr|board|director|independent|anti-?corruption|whistle|achiev|highlight|milestone|award|certif|revenue|turnover|headcount/i;
    let n = 0; keep.push(text.slice(0, 15000)); n = 15000; for (const p0 of paras) { if (n > 90000) break; if (want.test(p0) && /\d/.test(p0)) { keep.push(p0.slice(0, 1500)); n += Math.min(1500, p0.length); } } text = keep.join('\n\n'); }
  const fields = fieldList().filter((f) => f.id.split('.')[0] !== 'org' || !COMPANY_FIELDS.includes(f.id.split('.')[1])).filter((f) => !/^(carbon|scope3)\.f[A-Z]/.test(f.id))
    .map((f) => f.id + ' | ' + f.label + (f.unit ? ' (' + f.unit + ')' : '') + (f.options ? ' [' + f.options.join(' / ') + ']' : ''));
  const task = 'Keys: "report_year": the financial year the document reports on, as "FY2024" (or "" if unclear), "period_end": "YYYY-MM-DD" or "", "year_evidence": the words that show the year (under 25 words), "kind": "Annual report|Sustainability report|Integrated report|Other", ' +
    '"company": {' + COMPANY_FIELDS.map((k) => '"' + k + '":""').join(',') + '} (industry one of: ' + INDUSTRIES.join(' | ') + '; country in English; currency as a 3-letter code; about: two or three sentences on what it does; entities: the subsidiaries and sites, one per line; leave anything not stated empty), ' +
    '"achievements": up to 20 things the company did or achieved in that year, with a measured result where the document gives one: [{"pillar":"C|E|S|G" (C climate and emissions, E environment, S social, G governance),"what":"short, past tense","result":"the measured outcome as stated","metric":"","unit":"","prev":number or null,"now":number or null,"quote":"the line it comes from"}], ' +
    '"indicators": the ESG figures the document states for that year, mapped onto these fields only (id | label (unit)): [{"field":"carbon.elec","value": number in the field\'s unit (convert, e.g. kWh to MWh, GJ, tonnes) or one of the listed options,"as_stated":"the figure and unit as printed","quote":"the line it comes from"}]; leave a field out when the document does not state it for that year. ' +
    '"warnings": ["anything unclear, such as figures for several years or for only part of the group"]';
  const r = await llmJson([{ role: 'system', content: ANNUAL_SYS }, { role: 'user', content: JSON.stringify({ task, fields, file: str(file, 120), document: text }) }], { maxTokens: 6000, timeoutMs: 600000, temperature: 0 }).catch((err) => ({ error: err.message }));
  if (r.error) return { error: r.error };
  const d = r.data || {}, byId = Object.fromEntries(fieldList().map((f) => [f.id, f])), co = {};
  COMPANY_FIELDS.forEach((k) => { const v = str((d.company || {})[k], k === 'about' || k === 'entities' || k === 'address' ? 1500 : 200).trim(); if (v) co[k] = v; });
  if (co.industry && !INDUSTRIES.includes(co.industry)) delete co.industry;
  const ach = arr(d.achievements, 20).filter((x) => x && x.what).map((x) => ({ pillar: ['C', 'E', 'S', 'G'].includes(x.pillar) ? x.pillar : 'C', what: str(x.what, 160), result: str(x.result, 400), metric: str(x.metric, 100), unit: str(x.unit, 40), prev: num(x.prev), now: num(x.now), quote: str(x.quote, 300) }));
  const ind = arr(d.indicators, 120).filter((x) => x && byId[x.field] && !(x.field.startsWith('org.') && COMPANY_FIELDS.includes(x.field.slice(4)))).map((x) => { const f = byId[x.field], v = f.options ? (f.options.includes(x.value) ? x.value : null) : num(x.value);
    return v == null ? null : { field: x.field, label: f.label, section: f.section, unit: f.unit, value: v, as_stated: str(x.as_stated, 120), quote: str(x.quote, 300) }; }).filter(Boolean);
  await usage(1, r.used || 0);
  return { file: str(file, 120), chars: pages, year: str(d.report_year, 20).replace(/\s+/g, ''), periodEnd: /^\d{4}-\d{2}-\d{2}$/.test(d.period_end || '') ? d.period_end : '', evidence: str(d.year_evidence, 200), kind: str(d.kind, 40),
    company: co, achievements: ach, indicators: ind, warnings: arr(d.warnings, 8).map((x) => str(x, 200)).filter(Boolean), tokens: r.used || 0 };
}
// the year in "FY2024", "2023/24", "year ended 30 June 2024": the four-digit year it ends in
export function yearOf(s) { s = String(s || ''); const sl = s.match(/\b((?:19|20)\d{2})\s*[\/–-]\s*(\d{2})\b(?!\d)/); if (sl) return Number(sl[1].slice(0, 2) + sl[2]); const m = s.match(/(?:19|20)\d{2}(?!.*(?:19|20)\d{2})/); return m ? Number(m[0]) : null; }
// every field a spreadsheet can fill: "section.key" with its label and unit (also the import template)
export function fieldList() { return SECTIONS.flatMap((sec) => sec.fields.map(([k, label, t, opts, hint]) => ({ id: sec.id + '.' + k, section: sec.title, label, type: t, unit: typeof opts === 'string' ? opts : t === 'p' ? '%' : '', options: Array.isArray(opts) ? opts : null }))); }
export async function mapColumns(head, rows, by) {
  if (!llmSetup()) return { error: 'AI is not set up yet: add LLM_API_KEY (DeepSeek) in Netlify.' };
  try { await checkLimit(); } catch (err) { return { error: err.message }; }
  const F = fieldList().map((f) => f.id + ' | ' + f.label + (f.unit ? ' (' + f.unit + ')' : ''));
  const r = await llmJson([{ role: 'system', content: 'You map data exported from another system (an energy portal, HR, payroll, safety, finance or ERP report) onto ESG reporting fields. Return JSON only. Map only when you are sure; convert units when needed (give the factor). Never invent values.' },
    { role: 'user', content: JSON.stringify({ task: 'The sheet is either long (one row per metric: a name column and a value column) or wide (one column per metric). Keys: "layout": "long" or "wide", "name_col": index of the metric-name column (long), "value_col": index of the value column (long), "map": [{"source": the metric name (long) or the column header (wide), "field": one of the field ids, "factor": number to multiply by to get the field unit (1 if none), "why": "short"}]. Wide sheets with several rows: say "sum" true in a map item when the rows should be added up (e.g. monthly kWh).', fields: F, header: arr(head, 60).map((x) => str(x, 80)), rows: arr(rows, 40).map((r0) => arr(r0, 60).map((x) => str(x, 80))) }) }],
    { maxTokens: 2500, timeoutMs: 120000, temperature: 0 }).catch((err) => ({ error: err.message }));
  if (r.error) return { error: r.error };
  const ids = new Set(fieldList().map((f) => f.id)), d = r.data || {};
  await usage(1, r.used || 0);
  return { layout: d.layout === 'wide' ? 'wide' : 'long', nameCol: Number(d.name_col) || 0, valueCol: Number.isFinite(Number(d.value_col)) ? Number(d.value_col) : 1,
    map: arr(d.map, 120).map((m) => ({ source: str(m && m.source, 80), field: str(m && m.field, 40), factor: Number(m && m.factor) || 1, sum: !!(m && m.sum), why: str(m && m.why, 160) })).filter((m) => m.source && ids.has(m.field)), tokens: r.used || 0 };
}
export async function insight(id, pillar, by) {
  const e = await get(id); if (!e) return { error: 'This reporting entity was not found' };
  if (!PILLAR[pillar]) return { error: 'Pick environment, social or governance' };
  if (!llmSetup()) return { error: 'AI is not set up yet: add LLM_API_KEY (DeepSeek) in Netlify.' };
  try { await checkLimit(); } catch (err) { return { error: err.message }; }
  const r = await llmJson([{ role: 'system', content: BASE }, { role: 'user', content: JSON.stringify({ task: 'Review the ' + PILLAR[pillar] + ' performance and disclosures. Keys: "headline" (one sentence), "strengths" (2-4 short strings), "recommendations" (exactly 5 items {"title":"","why":"one sentence with the data","how":"two or three practical steps","standard":"the disclosure it improves, e.g. GRI 305-3 or IFRS S2 §29"}).', organisation_data: facts(e) }) }], { maxTokens: 2500, timeoutMs: 180000, temperature: 0.3 })
    .catch((err) => ({ error: err.message }));
  if (r.error) return { error: r.error };
  const d = r.data || {}, out = { at: Date.now(), by: str(by, 60), headline: str(d.headline, 400), strengths: arr(d.strengths, 6).map((x) => str(x, 300)).filter(Boolean),
    recs: arr(d.recommendations, 6).map((x) => ({ title: str(x && x.title, 160), why: str(x && x.why, 500), how: str(x && x.how, 800), standard: str(x && x.standard, 120) })).filter((x) => x.title) };
  await kv.update('esg:' + e.id, (x) => { if (!x) return x; x.insights = { ...(x.insights || {}), [pillar]: out }; logIt(x, by, 'AI recommendations for ' + { env: 'Environment', soc: 'Social', gov: 'Governance' }[pillar]); return x; }, () => null);
  await usage(1, r.used || 0);
  return { insight: out, tokens: r.used || 0 };
}
/* ---------------- ✨ Ask AI (the ESG & Sustainability section): questions about this report or ESG in general, and suggestions for the registers ---------------- */
const ASK_SYS = 'You are Champ, a senior ESG and sustainability adviser (GHG Protocol, ISSB IFRS S1/S2, GRI, ESRS, TCFD, TNFD, SBTi, CBAM, carbon markets, human rights due diligence, Bursa Malaysia, SGX, ASX/AASB S2, Saudi and UAE rules). ' +
  'Answer the question for this organisation, using organisation_data (its figures, jurisdiction, chosen standards, registers) and your own knowledge of the standards and laws. ' +
  'When you use a figure, it must come from organisation_data; when the data does not say, say so and say what to collect. Never invent the organisation\'s figures, names, policies or certifications. ' +
  'Laws and standards change: name the rule and its year, and say "check the current version" for dates and thresholds that may have moved. Plain English, practical, no filler. Reply with one JSON object only. ';
const ctlBrief = (c) => ({ stakeholders: (c.stk || []).slice(0, 40).map((x) => ({ name: x.name, group: x.group, raci: x.raci, interest: x.interest, influence: x.influence, topics: x.topics })),
  open_raid_items: (c.raid || []).filter((x) => !['Closed', 'Holds', 'Resolved', 'Delivered'].includes(x.status)).slice(0, 40).map((x) => ({ type: { R: 'risk', A: 'assumption', I: 'issue', D: 'dependency' }[x.type], title: x.title, status: x.status, owner: x.owner })),
  lessons: (c.lessons || []).slice(0, 20).map((x) => ({ kind: x.kind, what: x.what, next: x.next })) });
async function aiReady() { if (!llmSetup()) return 'AI is not set up yet: add LLM_API_KEY (DeepSeek) in Netlify.'; try { await checkLimit(); } catch (err) { return err.message; } return ''; }

export async function ask(id, question, history, by, opt) {   // opt.tab: the Ask AI tile (reads the documents, keeps the answer for the team, may suggest RAID items and stakeholders)
  opt = opt || {};
  const e = await get(id); if (!e) return { error: 'This reporting entity was not found' };
  const q = str(question, 1500); if (!q) return { error: 'Type a question first.' };
  const no = await aiReady(); if (no) return { error: no };
  const ctl = (await kv.get('esgctl:' + e.id).catch(() => null)) || {};
  const EA = opt.tab ? await import('./esg-ask.mjs') : null, kept = EA ? ((await EA.get(e.id)).log || []) : [], docs = EA ? await EA.excerpts(e.id, q) : [];
  const hist = (EA ? kept.slice(-4) : arr(history, 6)).map((h) => ({ q: str(h && h.q, 600), a: str(h && (h.answer || h.a), 1500) })).filter((h) => h.q);
  const r = await llmJson([{ role: 'system', content: ASK_SYS }, { role: 'user', content: JSON.stringify({ task: 'Answer the question. Keys: "answer" (plain text, under 300 words; short paragraphs, or lines starting "- " for lists), ' +
    '"sources" (up to 4 short strings: the standards, laws, documents or fields of organisation_data you relied on), "followups" (3 short follow-up questions the user may ask next)' + (EA ? ', "raid" (up to 8 {"type":"R|A|I|D","title":"short","detail":"one or two sentences","area":"one of ' + JSON.stringify(['org', 'material', 'carbon', 'scope3', 'resources', 'climate', 'workforce', 'rights', 'community', 'board', 'ethics', 'certs', 'avoid', 'credits', 'pricing', 'statement', 'report', 'other']) + '","p":1-5,"i":1-5,"priority":"Critical|High|Medium|Low","action":"what to do","owner":"a role, or empty"}) and "stakeholders" (up to 8 {"name":"a person, group or body","group":"one of ' + JSON.stringify(['Investors and shareholders', 'Lenders and insurers', 'Board and executives', 'Employees and unions', 'Customers', 'Suppliers and contractors', 'Communities', 'Indigenous peoples', 'Regulators and government', 'NGOs and civil society', 'Industry bodies', 'Rating agencies and assurers', 'Media', 'Other']) + '","role":"what they do in relation to the report","raci":"R|A|C|I","interest":"High|Medium|Low","influence":"High|Medium|Low","why":"one sentence: the topics they care about"}). ' +
    'Fill raid when the question is about risks, issues, gaps, deadlines or what could go wrong; fill stakeholders when it is about stakeholders, engagement, who to involve or material topics; otherwise leave them empty. Suggest only ones NOT already in registers (when the user asks to list the existing ones, list registers.stakeholders or registers.open_raid_items in the answer and suggest only the missing ones). When documents are given, quote which document a point comes from.' : '.'), question: q, earlier_in_this_chat: hist, organisation_data: facts(e), registers: ctlBrief(ctl), documents: docs }) }], { maxTokens: 2200, timeoutMs: 120000, temperature: 0.3 })
    .catch((err) => ({ error: err.message }));
  if (r.error) return { error: r.error };
  const d = r.data || {}; await usage(1, r.used || 0);
  const answer = str(d.answer, 4000); if (!answer) return { error: 'The AI gave no answer. Try asking another way.' };
  const AREAS0 = ['org', 'material', 'carbon', 'scope3', 'resources', 'climate', 'workforce', 'rights', 'community', 'board', 'ethics', 'certs', 'avoid', 'credits', 'pricing', 'statement', 'report', 'other'];
  const out = { q, answer, sources: arr(d.sources, 4).map((x) => str(x, 160)).filter(Boolean), followups: arr(d.followups, 3).map((x) => str(x, 160)).filter(Boolean), tokens: r.used || 0, by: str(by, 60), at: Date.now(),
    raid: EA ? arr(d.raid, 8).filter((x) => x && x.title).map((x) => ({ type: ['R', 'A', 'I', 'D'].includes(x.type) ? x.type : 'R', title: str(x.title, 190), detail: str(x.detail, 600), area: AREAS0.includes(x.area) ? x.area : 'other',
      p: Math.min(5, Math.max(1, Math.round(Number(x.p)) || 3)), i: Math.min(5, Math.max(1, Math.round(Number(x.i)) || 3)), priority: ['Critical', 'High', 'Medium', 'Low'].includes(x.priority) ? x.priority : 'Medium', action: str(x.action, 400), owner: str(x.owner, 80) })) : [],
    stakeholders: EA ? arr(d.stakeholders, 8).filter((x) => x && x.name).map((x) => ({ name: str(x.name, 120), group: str(x.group, 60), role: str(x.role, 120), raci: ['R', 'A', 'C', 'I'].includes(x.raci) ? x.raci : 'I',
      interest: ['High', 'Medium', 'Low'].includes(x.interest) ? x.interest : 'Medium', influence: ['High', 'Medium', 'Low'].includes(x.influence) ? x.influence : 'Medium', why: str(x.why, 300) })) : [], docs: docs.length ? [...new Set(docs.map((x) => x.document))] : [] };
  if (EA) await EA.addLog(e.id, out);
  return out;
}

const SUG = {
  stk: 'Suggest 6 to 10 stakeholders this organisation should engage for its sustainability report (its industry, country, operations and material topics), not already in registers.stakeholders. Keys: "items": [{"name":"a group or body, e.g. Department of Environment Malaysia, Plantation workers","group":"one of ' + JSON.stringify(['Investors and shareholders', 'Lenders and insurers', 'Board and executives', 'Employees and unions', 'Customers', 'Suppliers and contractors', 'Communities', 'Indigenous peoples', 'Regulators and government', 'NGOs and civil society', 'Industry bodies', 'Rating agencies and assurers', 'Media', 'Other']) + '","role":"what they do in relation to the report","raci":"R|A|C|I","interest":"High|Medium|Low","influence":"High|Medium|Low","how":"Survey|Interview|Workshop|Meeting|AGM or investor call|Site visit|Grievance channel|Newsletter|Other","topics":"the topics they are likely to raise","why":"one sentence"}]. Use real regulator and body names for the country only when you are sure they exist; otherwise describe the group.',
  raid: 'Suggest 5 to 8 risks, assumptions, issues or dependencies for producing this sustainability report and meeting its standards, from the gaps and figures in organisation_data, not already in registers.open_raid_items. Keys: "items": [{"type":"R|A|I|D","title":"short","detail":"one or two sentences with the data","area":"one of ' + JSON.stringify(['org', 'material', 'carbon', 'scope3', 'resources', 'climate', 'workforce', 'rights', 'community', 'board', 'ethics', 'certs', 'avoid', 'credits', 'pricing', 'statement', 'report', 'other']) + '","p":1-5,"i":1-5,"impact":"High|Medium|Low","priority":"Critical|High|Medium|Low","action":"what to do","why":"one sentence"}].',
  lessons: 'Suggest 5 to 8 lessons learned from producing this sustainability report, from its gaps, figures, RAID items, notes and stakeholders (registers), not already in registers.lessons. Mix what went well and what to improve. Keys: "items": [{"kind":"To improve|Went well","cat":"one of ' + JSON.stringify(['Data collection', 'Emission factors', 'Scope 3 and suppliers', 'Materiality', 'Stakeholder engagement', 'Assurance', 'Disclosure and standards', 'Targets and transition plan', 'Governance', 'Systems and tools', 'Timeline', 'Other']) + '","area":"one of ' + JSON.stringify(['org', 'material', 'carbon', 'scope3', 'resources', 'climate', 'workforce', 'rights', 'community', 'board', 'ethics', 'certs', 'avoid', 'credits', 'pricing', 'statement', 'report', 'other']) + '","what":"what happened, with the data","cause":"the root cause","next":"what to do next time","why":"one sentence"}].',
  pricing: 'Suggest the carbon pricing and border adjustment lines this organisation is likely to face, from its industry, country, products and figures, not already in organisation_data.carbon_pricing. Keys: "cbam": [{"market":"EU|UK","good":"one of ' + JSON.stringify(CBAM_GOODS) + '","cn":"CN code if you are sure, else empty","dest":"what and where, e.g. clinker to the Netherlands","tonnes":number or null,"see":embedded tCO2e per tonne or null,"bench":null,"sv":"Default values","note":"what to confirm","why":"one sentence"}] (empty if it makes no CBAM goods), ' +
    '"exp" (only where a carbon tax or ETS covers this organisation: check each scheme\'s threshold against organisation_data Scope 1 per facility; never invent a covered figure, never list a facility twice): [{"scheme":"one id from schemes","site":"the facility or entity","covered":liable tCO2e or null,"price":number or null,"cur":"currency code","note":"what to confirm","why":"one sentence"}] (only schemes that apply in its jurisdictions). Use numbers only when organisation_data supports them; otherwise null and say in note what to collect.'
};
export async function suggest(id, what, by) {
  const e = await get(id); if (!e) return { error: 'This reporting entity was not found' };
  if (!SUG[what]) return { error: 'Pick stakeholders, the RAID log, lessons or carbon pricing.' };
  const extra0 = {};
  const no = await aiReady(); if (no) return { error: no };
  const ctl = (await kv.get('esgctl:' + e.id).catch(() => null)) || {};
  if (what === 'lessons') extra0.open_notes = (((await kv.get('esgnotes:' + e.id).catch(() => null)) || {}).notes || []).filter((n) => !n.done).slice(0, 30).map((n) => str(n.text, 300));
  const extra = what === 'pricing' ? { schemes: CARBON_SCHEMES.filter((x) => x.kind === 'Carbon price').map((x) => ({ id: x.id, name: x.name, where: x.region || x.country || '' })) } : {};
  const r = await llmJson([{ role: 'system', content: ASK_SYS + 'Return JSON only.' }, { role: 'user', content: JSON.stringify({ task: SUG[what], organisation_data: facts(e), registers: ctlBrief(ctl), ...extra0, ...extra }) }], { maxTokens: 2200, timeoutMs: 150000, temperature: 0.3 })
    .catch((err) => ({ error: err.message }));
  if (r.error) return { error: r.error };
  const d = r.data || {}; await usage(1, r.used || 0);
  const s = (o, n) => str(o, n), nn = (v) => (v == null || v === '' || !isFinite(Number(v)) ? null : Number(v));
  if (what === 'pricing') {
    const ids = new Set(CARBON_SCHEMES.filter((x) => x.kind === 'Carbon price').map((x) => x.id));
    return { what, tokens: r.used || 0, cbam: arr(d.cbam, 10).map((x) => ({ market: x && x.market === 'UK' ? 'UK' : 'EU', good: CBAM_GOODS.includes(x && x.good) ? x.good : '', cn: s(x && x.cn, 20), dest: s(x && x.dest, 80), tonnes: nn(x && x.tonnes), see: nn(x && x.see), bench: null, sv: 'Default values', note: s(x && x.note, 300), why: s(x && x.why, 300) })).filter((x) => x.good),
      exp: arr(d.exp, 10).map((x) => ({ scheme: ids.has(x && x.scheme) ? x.scheme : '', site: s(x && x.site, 120), covered: nn(x && x.covered), price: nn(x && x.price), cur: s(x && x.cur, 6) || (e.org || {}).currency || 'AUD', note: s(x && x.note, 300), why: s(x && x.why, 300) })).filter((x) => x.scheme && x.site)
        // only schemes that actually apply (thresholds and sectors), no facility twice, and never more liable emissions than the whole Scope 1
        .filter((x) => { const sc = schemeScreen({ ...e, pricing: { schemes: [x.scheme] } }, emissions(e))[0]; return !sc || sc.applies; })
        .filter((x, i, L) => L.findIndex((y) => y.scheme === x.scheme && y.site.toLowerCase() === x.site.toLowerCase()) === i)
        .map((x) => { const s1 = emissions(e).s1t; return s1 != null && x.covered != null && x.covered > s1 ? { ...x, covered: null, note: 'The suggested figure was more than the whole Scope 1: enter the facility\'s own direct emissions. ' + x.note } : x; }) };
  }
  return { what, tokens: r.used || 0, items: arr(d.items, 12).filter((x) => x && typeof x === 'object').map((x) => Object.fromEntries(Object.entries(x).filter(([k]) => /^(name|group|role|raci|interest|influence|how|topics|why|type|title|detail|area|p|i|impact|priority|action|kind|cat|what|cause|next)$/.test(k)).map(([k, v]) => [k, typeof v === 'number' ? v : s(v, 600)]))).filter((x) => x.name || x.title || x.what) };
}
/* ---------------- 🏁 achievement photos (up to three each, for the report) and ✨ the AI helping to write the result ---------------- */
const IMG_MAX = 1600000;
// 🎨 the client's own magazine style, studied from their template in the browser: colours, fonts (a name, or their own font file) and layout
const HEX6 = /^#[0-9a-f]{6}$/i;
export function cleanMagStyle(m) {
  if (!m || typeof m !== 'object' || !m.vars) return null;
  const v = {}; for (const k of ['ink', 'a1', 'a2', 'a3', 'a4', 'paper', 'tint']) { const c = String(m.vars[k] || ''); if (HEX6.test(c)) v[k] = c.toLowerCase(); }
  if (!v.a1 || !v.ink || !v.paper) return null;
  const font = (x) => String(x || '').replace(/[^A-Za-z0-9 \-]/g, '').trim().slice(0, 60), fid = (x) => String(x || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 24);
  return { name: String(m.name || 'Our style').replace(/[<>]/g, '').slice(0, 60), from: String(m.from || '').replace(/[<>]/g, '').slice(0, 120), at: Number(m.at) || Date.now(),
    layout: ['photo', 'block', 'paper'].includes(m.layout) ? m.layout : 'photo', shape: m.shape === 'square' ? 'square' : 'round', caps: !!m.caps, vars: v, head: font(m.head), body: font(m.body), fontH: fid(m.fontH), fontB: fid(m.fontB) };
}
// the client's own font files for their magazine style (a font they are licensed to use), kept like the pictures
export async function fontPut(id, data) {
  const e = await get(id); if (!e) return { error: 'This reporting entity was not found', code: 404 };
  const u = String(data || ''); if (!/^data:(font\/(ttf|otf|woff2?|sfnt)|application\/(x-font-ttf|x-font-otf|font-woff2?|font-sfnt|vnd\.ms-opentype|octet-stream));base64,[A-Za-z0-9+/=]+$/.test(u)) return { error: 'That is not a font file (TTF, OTF, WOFF or WOFF2).', code: 400 };
  if (u.length > IMG_MAX) return { error: 'That font file is too large (up to about 1 MB).', code: 413 };
  const font = 'F' + uid(); await kv.set('esgfont:' + e.id + ':' + font, { u, at: Date.now() }); return { font };
}
export async function fontGet(id, font) { const x = await kv.get('esgfont:' + String(id || '').replace(/[^A-Z0-9]/gi, '') + ':' + String(font || '').replace(/[^A-Za-z0-9]/g, '')).catch(() => null); return x ? { url: x.u } : { error: 'That font is not there any more.', code: 404 }; }
export async function imgPut(id, data) {
  const e = await get(id); if (!e) return { error: 'This reporting entity was not found', code: 404 };
  const u = String(data || ''); if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(u)) return { error: 'That is not a JPG, PNG or WebP picture.', code: 400 };
  if (u.length > IMG_MAX) return { error: 'That picture is too large (up to about 1 MB after it is made smaller).', code: 413 };
  const img = 'P' + uid(); await kv.set('esgimg:' + e.id + ':' + img, { u, at: Date.now() }); return { img };
}
export async function imgGet(id, img) { const k = 'esgimg:' + String(id || '').replace(/[^A-Z0-9]/gi, '') + ':' + String(img || '').replace(/[^A-Za-z0-9]/g, ''); const x = await kv.get(k).catch(() => null); return x ? { url: x.u } : { error: 'That picture is not there any more.', code: 404 }; }
export async function imgDel(id, img) { const e = await get(id); if (!e) return { error: 'This reporting entity was not found', code: 404 }; const im = String(img || '').replace(/[^A-Za-z0-9]/g, '');
  if ((e.brand || {}).logo === im || (e.achieve || []).some((a) => (a.photos || []).some((p) => p.id === im))) return { error: 'That picture is still on an achievement.', code: 409 };   // only after it is taken off
  await kv.del('esgimg:' + e.id + ':' + im).catch(() => {}); return { ok: true }; }
export async function achWrite(id, ach, by) {
  const e = await get(id); if (!e) return { error: 'This reporting entity was not found' };
  const a = cleanAchieve([ach || {}])[0]; if (!a || !a.what) return { error: 'Write what was done first.' };
  const no = await aiReady(); if (no) return { error: no };
  const r = await llmJson([{ role: 'system', content: ASK_SYS + 'You help write one achievement for the sustainability report. Past tense ("we cut", "we delivered"). Use only the figures given; where a figure is missing say what to measure, in brackets. Return JSON only.' },
    { role: 'user', content: JSON.stringify({ task: 'Keys: "result" (one sentence, under 300 characters, what changed because of it, with the figures given), "story" (80 to 140 words for the report: what was done, why it mattered for this organisation, the result with its figures, what comes next), "measure" ({"metric","unit","better":"lower|higher"} if a measure fits and none is given, else null).', achievement: a, organisation_data: facts(e) }) }], { maxTokens: 900, timeoutMs: 90000, temperature: 0.4 }).catch((err) => ({ error: err.message }));
  if (r.error) return { error: r.error };
  await usage(1, r.used || 0); const d = r.data || {}, m = d.measure && typeof d.measure === 'object' ? d.measure : null;
  const out = { result: str(d.result, 400), story: str(d.story, 1500), measure: m ? { metric: str(m.metric, 100), unit: str(m.unit, 40), better: m.better === 'higher' ? 'higher' : 'lower' } : null, tokens: r.used || 0, by: str(by, 60) };
  return out.result || out.story ? out : { error: 'The AI wrote nothing. Try again.' };
}
// ✨ climate risks and opportunities written from the organisation's own data, in the form the Climate page takes (nothing saved until the person takes them)
export async function climateRO(id, by) {
  const e = await get(id); if (!e) return { error: 'This reporting entity was not found' };
  const no = await aiReady(); if (no) return { error: no };
  const o = e.org || {}, c = compute(e), em = c.em, cl = e.climate || {}, top = Object.entries(e.mat || {}).filter(([, m]) => (m.imp || 0) + (m.fin || 0) >= 6).map(([k]) => (topicOf(e, k) || [k, k])[1]).slice(0, 10);
  const ctx = { organisation: { name: o.name, industry: o.industry, country: o.country, sites_and_entities: o.entities, what_it_does: o.about, revenue_million: o.revenue, employees: o.employees, currency: o.currency },
    emissions_tco2e: { scope1: Math.round(em.s1t || 0), scope1_by_source: em.s1, scope2_location: Math.round(em.s2loc || 0), scope3: Math.round(em.s3t || 0), scope3_by_category: em.s3 },
    energy: { electricity_mwh: (e.carbon || {}).elec, renewable_mwh: (e.carbon || {}).green, gas_gj: (e.carbon || {}).gas, diesel_l: (e.carbon || {}).diesel },
    water: { withdrawn_m3: (e.resources || {}).waterWd, water_stressed_areas: (e.resources || {}).waterStress }, targets: { cut_pct: cl.tgtPct, by: cl.tgtYear, net_zero: cl.netZero },
    scenarios: c.scen ? c.scen.list.map((s) => s.name + ' (' + s.temp + '°C)') : [], material_topics: top, already_written: { risks: cl.risks || '', opportunities: cl.opps || '' } };
  const r = await llmJson([{ role: 'system', content: ASK_SYS + 'You identify the climate-related risks and opportunities that could reasonably affect this organisation\'s cash flows, access to finance or cost of capital (IFRS S2 and AASB S2 paragraphs 10 to 12), specific to its industry, country, sites and figures. Name places and activities from the data; no generic filler. Physical risks are acute (floods, storms, heatwaves, bushfires) or chronic (heat, drought, sea level); transition risks are policy and legal, technology, market and reputation. Keep what is already written if it is sound. Return JSON only.' },
    { role: 'user', content: JSON.stringify({ task: 'Keys: "risks" (5 to 8 items {"risk": a short phrase under 110 characters, "type": "physical" or "transition", "rating": "high", "medium" or "low", "why": one sentence}), "opportunities" (3 to 6 items {"opportunity": a short phrase under 110 characters, "why": one sentence}). Rate a risk high only where the data shows real exposure.', data: ctx }) }],
    { maxTokens: 1800, timeoutMs: 120000, temperature: 0.3 }).catch((err) => ({ error: err.message }));
  if (r.error) return { error: r.error };
  await usage(1, r.used || 0); const d = r.data || {}, clean1 = (x) => str(x, 140).replace(/[·\n]+/g, ' ').trim();
  const risks = arr(d.risks, 10).map((x) => x && x.risk ? { line: clean1(x.risk) + ' · ' + (/phys/i.test(x.type) ? 'physical' : 'transition') + ' · ' + (/high/i.test(x.rating) ? 'high' : /low/i.test(x.rating) ? 'low' : 'medium'), why: str(x.why, 300) } : null).filter(Boolean);
  const opps = arr(d.opportunities, 8).map((x) => x && x.opportunity ? { line: clean1(x.opportunity), why: str(x.why, 300) } : null).filter(Boolean);
  return risks.length ? { risks, opps, tokens: r.used || 0, by: str(by, 60) } : { error: 'The AI wrote nothing. Try again.' };
}
// ❓ Champ explains one tab of the Sustainability vault's monthly data: what each measure means and what stands out in these figures
export async function explainTab(tab, q, by) {
  const no = await aiReady(); if (no) return { error: no };
  tab = tab && typeof tab === 'object' ? tab : {}; const rows = arr(tab.rows, 20).map((r) => ({ measure: str(r.label, 80), unit: str(r.unit, 30), year_adds_up_as: r.how === 'avg' ? 'average of the months' : 'sum of the months', meaning: str(r.help, 600), months: arr(r.months, 12).map((x) => (x == null || x === '' ? null : num(x))), year: num(r.year) }));
  const r = await llmJson([{ role: 'system', content: ASK_SYS + 'You explain a tab of monthly ESG data to the person filling it in, in plain words. Say what each measure is, why it is collected and what it feeds in the report. Then point out what stands out in the figures: the same value in every month (usually an annual figure split evenly, fine for the total but it hides the real pattern and is an estimate), blank months, sudden jumps or drops, figures that look like the wrong unit (kWh typed as MWh, a yearly figure typed in a month), and totals that do not fit together. Never invent figures. Use **bold** for measure names and "- " for bullets. Under 350 words. Return JSON only.' },
    { role: 'user', content: JSON.stringify({ task: 'Keys: "answer"', organisation: str(tab.org, 120), currency: str(tab.currency, 10), year: str(tab.year, 20), tab: str(tab.cat, 40), question: str(q, 500) || 'What do these measures mean, and is anything in my figures worth checking?', rows }) }],
    { maxTokens: 1500, timeoutMs: 120000, temperature: 0.2 }).catch((err) => ({ error: err.message }));
  if (r.error) return { error: r.error };
  await usage(1, r.used || 0); const ans = str((r.data || {}).answer, 4000);
  return ans ? { answer: ans, tokens: r.used || 0, by: str(by, 60) } : { error: 'Champ wrote nothing. Try again.' };
}
// ✨ the details of material topics: kind of impact, horizon, who raised it, why it matters and the response, from the organisation's own data
//  (only the topics asked for; the person reviews each one before anything is saved, and only empty fields are filled)
export async function matFill(id, keys, by) {
  const e = await get(id); if (!e) return { error: 'This reporting entity was not found' };
  const no = await aiReady(); if (no) return { error: no };
  keys = arr(keys, 40).map((k) => str(k, 24)).filter((k) => topicOf(e, k)); if (!keys.length) return { error: 'Rate at least one topic first.' };
  const pol = await LEARN.policy('matFill').catch(() => ({ v: 'v0', rules: [], text: '' }));
  const F = facts(e), topics = keys.map((k) => { const t = topicOf(e, k), m = (e.mat || {})[k] || {}; return { id: k, topic: t[1], pillar: t[2], description: t[3], impact: RATE[m.imp] || 'not rated', financial: RATE[m.fin] || 'not rated', already: { kind: m.kind, horizon: m.horizon, who: m.who, why: m.note, response: m.action } }; });
  const ask = (T) => llmJson([{ role: 'system', content: ASK_SYS + 'You fill in the double-materiality details of material topics for this organisation, from its industry, country, size and data. Be specific to it: use its figures where they explain why a topic matters. ' +
      'Never invent a policy, target, programme or certification: describe a response only if the data shows it; otherwise write the step it should take, starting with "Proposed:". Keep anything in "already" and do not contradict it. Return JSON only.' + pol.text },
    { role: 'user', content: JSON.stringify({ task: 'For each topic give {"id":"","kind":[one or more of: ' + IRO_KINDS.join(' | ') + '],"horizon":"' + HORIZONS.join('|') + '","who":"the stakeholder groups that raise it, comma separated, under 120 characters","why":"why it matters to this organisation, one sentence under 260 characters, with a figure from the data where there is one","response":"what it does or should do, under 260 characters"}. Keys: "topics": [...]', topics: T, organisation_data: { organisation: F.organisation, results: { emissions_tCO2e: F.results.key_figures, women_pct: F.results.women_pct, women_in_management_pct: F.results.women_in_management_pct, gaps: F.results.gaps, achievements_this_year: F.results.achievements_this_year }, data: F.data, jurisdiction: F.jurisdiction } }) }],
    { maxTokens: 3500, timeoutMs: 240000, temperature: 0.2 }).catch((err) => ({ error: err.message }));
  // a few topics per call, so the reply is never cut off part-way (40 topics in one reply ran past the token limit and came back empty)
  const CH = []; for (let k = 0; k < topics.length; k += 6) CH.push(topics.slice(k, k + 6));
  const out = {}; let used = 0, lastErr = '';
  const run = async (T, again = true) => { const r = await ask(T).catch((err) => ({ error: err.message })); if (r.error) { if (again && !/limit|quota|not set up|401|403/i.test(r.error)) { await new Promise((ok) => setTimeout(ok, 2500)); return run(T, false); } lastErr = r.error; return; } used += r.used || 0; const got = matParse(r.data, T.map((t) => t.id), T); if (!Object.keys(got).length) console.log('matFill: nothing read from ' + JSON.stringify(r.data).slice(0, 600)); Object.assign(out, got); };   // a failed call (timeout, garbled reply) is tried once more
  for (let k = 0; k < CH.length; k += 3) await Promise.all(CH.slice(k, k + 3).map(run));
  const miss = topics.filter((t) => !out[t.id]); if (miss.length && !(lastErr && !Object.keys(out).length)) for (let k = 0; k < miss.length; k += 4) await run(miss.slice(k, k + 4));   // one more go for the ones that came back empty
  if (used) await usage(Math.max(1, CH.length), used);
  if (!Object.keys(out).length) return { error: lastErr ? 'The AI did not answer (' + lastErr + '). Try again in a minute.' : 'The AI wrote nothing usable for these topics. Try again, or use ✨ on one topic.' };
  const ep = await LEARN.episode({ slot: 'matFill', v: pol.v, rules: pol.rules, esg: e.id, kind: 'matFill', rev: e.rev, by }).catch(() => null);
  return { topics: out, tokens: used, by: str(by, 60), ep: ep && ep.id, missing: topics.filter((t) => !out[t.id]).map((t) => t.id) };
}
// 🧩 the AI's answer read generously: a list or a map, ids in any case or the topic's name, the field names it tends to use,
// and the kinds and horizons in its own words ("negative actual", "Medium", "1-5 years") matched to Champ's choices
const nk = (v) => String(v || '').toLowerCase().replace(/[^a-z0-9]/g, '');
const KIND_OF = (v) => { const t = nk(v); if (!t) return ''; const neg = /neg/.test(t), pos = /pos/.test(t), act = /actual|current|existing/.test(t), pot = /potential|possible|future/.test(t);
  if (/risk/.test(t) && !neg && !pos) return 'Financial risk'; if (/opportun/.test(t) && !neg && !pos) return 'Financial opportunity';
  if (neg) return act ? 'Negative, actual' : 'Negative, potential'; if (pos) return act ? 'Positive, actual' : 'Positive, potential'; return IRO_KINDS.find((k) => nk(k) === t) || ''; };
const HOR_OF = (v) => { const t = String(v || '').toLowerCase(); if (!t) return ''; if (/short|under 1|<\s*1|0\s*-\s*1|immediate|12 months/.test(t)) return HORIZONS[0]; if (/long|over 5|>\s*5|5\s*\+|10|beyond/.test(t)) return HORIZONS[2]; if (/medium|mid|1\s*(-|to)\s*5|2\s*(-|to)\s*5|3/.test(t)) return HORIZONS[1]; return ''; };
const pickF = (x, names) => { for (const n of names) { const v = x[n]; if (v != null && v !== '') return Array.isArray(v) ? v.join(', ') : typeof v === 'object' ? Object.values(v).join(', ') : String(v); } return ''; };
const TOPIC_KEYS = /^(kind|kinds|type|iro|impact_type|horizon|time_horizon|timeHorizon|timeframe|who|raised_by|raisedBy|stakeholders?|stakeholder_groups|why|note|why_it_matters|whyItMatters|reason|rationale|response|action|our_response|ourResponse|actions|management_response)$/;
// field names in the AI's own words ("Time horizon", "raised_by_stakeholders", "Why it matters", "managementResponse") mapped to the ones read above
const loosen = (x) => { const o = { ...x }; Object.keys(x).forEach((k) => { const t = nk(k), v = x[k]; if (v == null || v === '') return;
  const to = /^(id|key|topicid|code)$/.test(t) ? 'id' : /^(topic|name|title|topicname)$/.test(t) ? 'topic' : /horizon|timeframe|timescale/.test(t) ? 'horizon' : /kind|type|iro|nature|category/.test(t) && !/stakeholder/.test(t) ? 'kind'
    : /who|stakeholder|raised|audience/.test(t) ? 'who' : /response|action|step|manage|mitigat|whatwedo|approach/.test(t) ? 'action' : /why|reason|rational|matter|signific|note|explan/.test(t) ? 'note' : '';
  if (to && (o[to] == null || o[to] === '')) o[to] = v; }); return o; };
const isTopicObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o) && Object.keys(o).some((k) => TOPIC_KEYS.test(k) || /horizon|stakeholder|whyitmatters|response/.test(nk(k)));
export function matParse(data, keys, topics) {
  if (typeof data === 'string') { try { data = JSON.parse(data); } catch (x) { data = null; } }
  // one topic asked: the AI often answers with that topic itself ({"id":..,"kind":..}), or wrapped once ({"topic": {...}}, {"result": {...}})
  let L = isTopicObj(data) ? [data] : data && (data.topics || data.material_topics || data.materialTopics || data.results || data.items || data.topic || data.result || data.data); if (!L && Array.isArray(data)) L = data;
  if (L && isTopicObj(L)) L = [L];
  if (L && !Array.isArray(L) && typeof L === 'object') L = Object.entries(L).map(([k, v]) => ({ id: k, ...(v && typeof v === 'object' ? v : {}) }));
  if ((!L || !L.length) && data && typeof data === 'object') L = Object.entries(data).filter(([, v]) => isTopicObj(v)).map(([k, v]) => ({ id: k, ...v }));
  // nested deeper or under another name ({"answer":{"material_topic_details":[...]}}): the first list of objects, searched three levels down
  if ((!L || !L.length) && data && typeof data === 'object') { const dig = (o, d) => { if (!o || typeof o !== 'object' || d > 3) return null; if (Array.isArray(o)) return o.some((y) => y && typeof y === 'object') ? o : null; for (const v of Object.values(o)) { const f = dig(v, d + 1); if (f) return f; } return null; }; L = dig(data, 0); }
  const byLow = {}; (keys || []).forEach((k) => { byLow[nk(k)] = k; }); (topics || []).forEach((t) => { byLow[nk(t.topic)] = t.id; });
  const out = {};
  (Array.isArray(L) ? L : []).slice(0, 60).forEach((x, i) => { if (!x || typeof x !== 'object') return;
    let id = byLow[nk(x.id || x.key || x.topic_id || '')] || byLow[nk(x.topic || x.name || x.title || '')]; if (!id && ((keys || []).length === (L || []).length || (keys || []).length === 1)) id = keys[i] || keys[0];
    if (!id || out[id]) return;
    x = loosen(x);
    let kinds = x.kind != null ? x.kind : x.kinds != null ? x.kinds : x.type != null ? x.type : x.iro != null ? x.iro : x.impact_type;
    kinds = (Array.isArray(kinds) ? kinds : String(kinds || '').split(/;|\||\band\b|\/(?![^(]*\))/)).map(KIND_OF).filter(Boolean);
    const o = { kind: [...new Set(kinds)].slice(0, 6), horizon: HOR_OF(pickF(x, ['horizon', 'time_horizon', 'timeHorizon', 'timeframe', 'time'])),
      who: str(pickF(x, ['who', 'raised_by', 'raisedBy', 'stakeholders', 'stakeholder_groups', 'stakeholder']), 200),
      note: str(pickF(x, ['why', 'note', 'why_it_matters', 'whyItMatters', 'reason', 'rationale', 'significance']), 300),
      action: str(pickF(x, ['response', 'action', 'our_response', 'ourResponse', 'actions', 'management_response', 'next_step']), 300) };
    if (o.kind.length || o.horizon || o.who || o.note || o.action) out[id] = o; });
  return out;
}
// ⚖️ the governance code register drafted from the report's own data (nothing saved until the user takes it): only what the data shows,
// "[to confirm: ...]" where it does not, and the status left for the user where the data cannot decide it
export async function govFill(id, keys, by) {
  const e = await get(id); if (!e) return { error: 'This reporting entity was not found' };
  const gc = govCodeFor(e); if (!gc) return { error: 'Tick a governance code under Standards first.' };
  const no = await aiReady(); if (no) return { error: no };
  keys = (keys ? arr(keys, 12).map(String) : GOV_THEMES.map((t) => t[0])).filter((k) => GOV_THEMES.some((t) => t[0] === k));
  const pol = await LEARN.policy('govFill').catch(() => ({ v: 'v0', rules: [], text: '' }));
  const F = facts(e), themes = keys.map((k) => { const t = GOV_THEMES.find((x) => x[0] === k), cur = (e.govreg || {})[k] || {}; return { id: k, theme: t[1], covers: t[2], already: { status: cur.st || undefined, how: cur.how || undefined } }; });
  const r = await llmJson([{ role: 'system', content: ASK_SYS + 'You draft the corporate governance code register of this organisation: for each governance theme, how it applies ' + gc.name + ' (' + gc.regime + '). ' +
      'Use ONLY the organisation data (board, ethics, risk and certification fields, policies, stakeholders, the report so far). Never invent a committee, policy, charter, percentage or practice: where the data does not show how a theme is applied, write the gap as "[to confirm: what is needed]" and set status to "". ' +
      'Write in the organisation\'s voice (we), plain and specific, 50 to 110 words per theme. Never quote the code. Return JSON only.' + pol.text },
    { role: 'user', content: JSON.stringify({ task: 'For each theme give {"id":"","status":"' + GOV_STATUS.join('|') + '| (empty when the data cannot tell)","how":"how we apply it, or the departure and our alternative","evidence":"where it is shown: the policy, report section or document named in the data, else empty"}. Keep anything in "already" and do not contradict it. Keys: "themes": [...]', code: { name: gc.name, how_it_works: gc.regime, structure: gc.structure, what_it_asks: gc.asks }, themes, organisation_data: { organisation: F.organisation, data: F.data, standards_chosen: F.standards_chosen, assurance: F.results.assurance } }) }],
    { maxTokens: 5000, timeoutMs: 300000, temperature: 0.2 }).catch((err) => ({ error: err.message }));
  if (r.error) return { error: r.error };
  await usage(1, r.used || 0);
  const out = {}; arr((r.data || {}).themes, 12).forEach((x) => { if (!x || !keys.includes(x.id)) return; out[x.id] = { st: GOV_STATUS.includes(x.status) ? x.status : '', how: str(x.how, 1200), ev: str(x.evidence, 300) }; });
  if (!Object.keys(out).length) return { error: 'The AI wrote nothing. Try again.' };
  const ep = await LEARN.episode({ slot: 'govFill', v: pol.v, rules: pol.rules, esg: e.id, kind: 'govFill', rev: e.rev, by }).catch(() => null);
  return { themes: out, code: gc.short, tokens: r.used || 0, by: str(by, 60), ep: ep && ep.id };
}
/* ---------------- 📘 the lessons-learned report of an ESG report: 4 illustrated pages and a 90-second video (the same shape as a project's) ---------------- */
const LL_ICONS = ['calendar', 'money', 'warning', 'people', 'up', 'down', 'check', 'idea', 'puzzle', 'handshake', 'rocket', 'flag', 'gear', 'document', 'clock', 'target'];
export async function lessonsReport(id, by) {
  const e = await get(id); if (!e) return { error: 'This reporting entity was not found' };
  const ctl = (await kv.get('esgctl:' + e.id).catch(() => null)) || {}, L = ctl.lessons || [];
  if (L.length < 2) return { error: 'Add at least two lessons first (or press ✨ Suggest lessons), then write the report.' };
  const no = await aiReady(); if (no) return { error: no };
  const c = compute(e), notes = ((await kv.get('esgnotes:' + e.id).catch(() => null)) || {}).notes || [];
  const F = { project: (e.org || {}).name || 'ESG report', year: (e.org || {}).year || '', industry: (e.org || {}).industry || '', country: (e.org || {}).country || '', env: c.env.score, soc: c.soc.score, gov: c.gov.score, esg: c.esg, readiness: c.readiness,
    total_t: c.em.total, lessons: L.length, to_improve: L.filter((x) => x.kind !== 'Went well').length, went_well: L.filter((x) => x.kind === 'Went well').length, actioned: L.filter((x) => x.status === 'Actioned').length,
    by_cat: L.reduce((o, x) => { const k = x.cat || 'Other'; o[k] = o[k] || [0, 0]; o[k][x.kind === 'Went well' ? 0 : 1]++; return o; }, {}),
    open_raid: (ctl.raid || []).filter((x) => !['Closed', 'Holds', 'Resolved', 'Delivered'].includes(x.status)).length, stakeholders: (ctl.stk || []).length };
  // the same prompt shape as the project plan's lessons-learned report (netlify/lib/lessons.mjs): the JSON spelt out, so every key comes back in the right form
  const sys = 'You are a senior ESG and sustainability consultant writing a lessons-learned report on this sustainability reporting cycle, for the executives and the team that will do next year\'s report, in GKH Project Champ: a crisp 4-page illustrated document, written like a top consultancy (clear, evidence-based, no fluff). Australian English, no markdown. ' +
    'Use the facts (scores, emissions, readiness, counts), the lessons log, the registers and organisation_data. Every claim must come from the evidence; never invent figures or names. The graphics are drawn from the facts by the app; you write the words. ' +
    'Return JSON: {"title":"short report title","subtitle":"one line","headline":"one sentence verdict on the reporting cycle",' +
    '"story":["3 short paragraphs: what the cycle set out to do, what happened, where the report stands"],' +
    '"went_well":[{"title":"under 10 words","detail":"2 sentences with the evidence","icon":"' + LL_ICONS.join('|') + '"}] (3 to 5),' +
    '"went_wrong":[{"title":"under 10 words","detail":"2 sentences with the evidence","cause":"root cause in one line","icon":"' + LL_ICONS.join('|') + '"}] (3 to 5),' +
    '"recommendations":[{"title":"imperative, under 10 words","detail":"1-2 sentences","owner":"role, e.g. Sustainability lead, CFO, Board","when":"e.g. Before data collection, At year end","applies_to":"which future reports"}] (4 to 6),' +
    '"reuse":["4-6 one-line checks for next year\'s report (a reusable checklist)"],' +
    '"quote":"one memorable sentence that sums up the lesson",' +
    '"video":{"title":"under 7 words"}}. Write "story" and "reuse" as lists of strings, not one string.';
  const user = JSON.stringify({ facts: F, lessons_log: L.slice(0, 60).map((x) => ({ kind: x.kind, category: x.cat, section: x.area, title: x.title, what: x.what, cause: x.cause, next: x.next, owner: x.owner, status: x.status })),
    registers: ctlBrief(ctl), open_notes: notes.filter((n) => !n.done).slice(0, 20).map((n) => n.text), organisation_data: facts(e) });
  const ask = (o) => llmJson([{ role: 'system', content: sys }, { role: 'user', content: user }], o).catch((err) => ({ error: err.message }));
  // the AI's answer in the shape the report needs: a wrapper object opened, a story or checklist written as one string split into paragraphs or lines
  const ic = (v) => (LL_ICONS.includes(v) ? v : 'idea'), t = (v, n) => str(v, n);
  const list = (v, n, sep) => (Array.isArray(v) ? v : typeof v === 'string' ? v.split(sep) : v && typeof v === 'object' ? Object.values(v) : []).map((x) => (typeof x === 'string' ? x.replace(/^\s*(?:[-•*]|\d+[.)])\s*/, '').trim() : x)).filter(Boolean).slice(0, n);
  const shape = (d0) => {
    let d = d0 || {}; if (!d.headline && !d.story) { const w = Object.values(d).find((v) => v && typeof v === 'object' && !Array.isArray(v) && (v.story || v.headline)); if (w) d = w; }
    const story = list(d.story || d.narrative || d.summary, 4, /\n\s*\n|\n/).map((x) => t(typeof x === 'string' ? x : x && (x.text || x.paragraph), 900)).filter(Boolean);
    return { title: t(d.title, 120) || 'Lessons learned', subtitle: t(d.subtitle, 200), headline: t(d.headline, 300) || t(story[0], 300), story,
      went_well: list(d.went_well, 5).map((x) => (typeof x === 'string' ? { title: t(x, 120), detail: '', icon: 'check' } : { title: t(x && x.title, 120), detail: t(x && x.detail, 500), icon: ic(x && x.icon) })).filter((x) => x.title),
      went_wrong: list(d.went_wrong, 5).map((x) => (typeof x === 'string' ? { title: t(x, 120), detail: '', cause: '', icon: 'warning' } : { title: t(x && x.title, 120), detail: t(x && x.detail, 500), cause: t(x && x.cause, 300), icon: ic(x && x.icon) })).filter((x) => x.title),
      recommendations: list(d.recommendations, 6).map((x) => (typeof x === 'string' ? { title: t(x, 140), detail: '', owner: '', when: '', applies_to: '' } : { title: t(x && x.title, 140), detail: t(x && x.detail, 500), owner: t(x && x.owner, 80), when: t(x && x.when, 80), applies_to: t(x && x.applies_to, 120) })).filter((x) => x.title),
      reuse: list(d.reuse, 6, /\n/).map((x) => t(typeof x === 'string' ? x : x && (x.check || x.title || x.text), 200)).filter(Boolean), quote: t(d.quote, 300), video: { title: t(d.video && d.video.title, 120) || t(d.title, 60) } };
  };
  const good = (x) => x.story.length && (x.went_well.length || x.went_wrong.length);
  let r = await ask({ maxTokens: 6000, timeoutMs: 180000, temperature: 0.35 }), data = r.error ? null : shape(r.data), used = r.used || 0;
  if (r.error && !/could not be read|cut off/.test(r.error)) return { error: r.error };
  if (!data || !good(data)) {   // broken or thin: once more, steadier
    const r2 = await ask({ maxTokens: 8000, timeoutMs: 180000, temperature: 0.2 }); used += r2.used || 0;
    if (!r2.error) { const d2 = shape(r2.data); if (good(d2) || !data) data = d2; } else if (!data) return { error: /could not be read/.test(r2.error) ? 'The AI answer came back broken twice. Press the button again in a minute.' : r2.error };
  }
  await usage(1, used);
  if (!good(data)) return { error: 'The AI did not write the report. Try again.' };
  r = { used };
  const rep = { at: Date.now(), by: str(by, 60), data, facts: F, tokens: r.used || 0 };
  await kv.update('esg-lessons-report:' + e.id, (cur) => (cur && cur.at > rep.at ? cur : rep), () => null);   // two people writing it at once: the later one is kept
  return { report: rep, tokens: r.used || 0 };
}
export async function lessonsReportGet(id) { return (await kv.get('esg-lessons-report:' + String(id || '').replace(/[^A-Z0-9]/gi, '')).catch(() => null)) || null; }
/* ---------------- 🌱 the CSO view: every reporting entity at a glance, for the Chief Sustainability Officer ---------------- */
// The reporting calendar (checked November 2026); a date is shown when one of the entity's chosen standards (or its country) applies.
export const CALENDAR = [
  { std: 'AASB_S2', when: '2026-07-01', what: 'AASB S2 Group 2 entities: first climate statements for years beginning on or after 1 July 2026' },
  { std: 'AASB_S2', when: '2027-07-01', what: 'AASB S2 Group 3 entities: first climate statements for years beginning on or after 1 July 2027' },
  { std: 'NSRF', when: '2026-01-01', what: 'NSRF Group 2 (other Main Market issuers): IFRS S2 climate reporting for years from 1 January 2026' },
  { std: 'NSRF', when: '2027-01-01', what: 'NSRF Group 1: full IFRS S1 and S2 with Scope 3 after the relief years; Group 3 (ACE Market and large non-listed) starts' },
  { std: 'ESRS', when: '2027-01-01', what: 'CSRD wave 2 (after Omnibus I): first reports for FY2027 under the revised ESRS' },
  { std: 'IFRS_S2', when: '2027-01-01', what: 'IFRS S2 amendments on GHG emissions (December 2025) take effect (earlier use allowed)' },
  { std: 'ECOVADIS', when: '2026-10-14', what: 'EcoVadis: 11 new standardised metrics linked to its key sustainability issues are asked in assessments from this date' },
  { std: 'ECOVADIS', when: '2027-01-12', what: 'EcoVadis: medal thresholds differ by company size from this date (larger companies need higher scores for Gold and Platinum)' },
  { std: 'CDP', when: '2027-06-30', what: 'CDP disclosure cycle: questionnaire usually due mid-year (check the CDP timeline)' },
  { std: 'NGER', when: '2027-10-31', what: 'NGER report for 2026-27 due 31 October' }
];
export async function cso(year) {
  const ids = Object.keys(((await kv.get('esg-index')) || { ents: {} }).ents || {}), rows = [];
  for (const id of ids.slice(0, 200)) {
    const e = await get(id); if (!e) continue; const c = compute(e), o = e.org || {};
    const chosen = e.std || [], docs = e.docs || [], last = (k) => docs.filter((d) => d.kind === k)[0] || null;
    rows.push({ id: e.id, name: o.name || 'Untitled', year: o.year || '', industry: o.industry || '', country: o.country || '', updated: e.updated || 0, esg: c.esg, env: c.env.score, soc: c.soc.score, gov: c.gov.score,
      s1: c.em.s1t, s2: c.em.s2loc, s3: c.em.s3t, total: c.em.total, intensity: c.em.intensity, bench: c.em.bench, vsBase: c.em.vsBase, renew: (e.resources || {}).renewPct,
      tgt: (e.climate || {}).tgtPct != null ? (e.climate.tgtPct + '% by ' + (e.climate.tgtYear || '?')) : '', netZero: (e.climate || {}).netZero || '', avoided: c.avoid.total, credits: c.avoid.credits, cbamEU: c.price.cbamEU, cbamUK: c.price.cbamUK, creditQ: c.price.highQualityPct,
      readiness: c.readiness, coverage: c.coverage, std: chosen, gaps: c.env.why.concat(c.soc.why, c.gov.why).slice(0, 4),
      women: c.soc.womenPct, ltifr: (e.workforce || {}).ltifr, deaths: (e.workforce || {}).deaths, indep: (e.board || {}).indepPct, assurance: o.assurance || '', evDate: (e.certs || {}).ecovadisDate || '', evMedal: (e.certs || {}).ecovadis || '',
      statement: last('statement'), report: last('report'), insights: Object.keys(e.insights || {}).length });
  }
  rows.sort((a, b) => (b.total || 0) - (a.total || 0));
  // the headline figures are for one reporting year (adding different years would double count); the table keeps every report and its year
  const years = [...new Set(rows.map((r) => r.year).filter(Boolean))].sort().reverse(), yr = years.includes(year) ? year : years[0] || '', Y = rows.filter((r) => !yr || r.year === yr);
  const sum = (k) => Y.reduce((a, r) => a + (Number(r[k]) || 0), 0), avg = (k) => { const L = Y.filter((r) => r[k] != null); return L.length ? Math.round(L.reduce((a, r) => a + r[k], 0) / L.length) : null; };
  const stdUse = {}; Y.forEach((r) => r.std.forEach((s) => { stdUse[s] = stdUse[s] || { n: 0, cov: 0 }; stdUse[s].n++; stdUse[s].cov += r.coverage[s] || 0; }));
  const byStd = Object.keys(stdUse).map((s) => ({ std: s, name: (STANDARDS.find((x) => x.id === s) || {}).name || s, n: stdUse[s].n, cov: Math.round(stdUse[s].cov / stdUse[s].n) })).sort((a, b) => b.n - a.n);
  // 🏅 each EcoVadis scorecard runs out 12 months after it was issued: reassess in time to keep the medal
  const evDue = Y.filter((r) => /^\d{4}-\d{2}-\d{2}$/.test(r.evDate || '')).map((r) => ({ std: 'ECOVADIS', when: (Number(r.evDate.slice(0, 4)) + 1) + r.evDate.slice(4), what: r.name + ': EcoVadis scorecard' + (r.evMedal && r.evMedal !== 'Not rated' ? ' (' + r.evMedal + ')' : '') + ' runs out; submit the reassessment a few months before' }));
  const used = new Set(Object.keys(stdUse)), cal = CALENDAR.filter((d) => used.has(d.std)).concat(evDue).sort((a, b) => a.when.localeCompare(b.when));
  return { method: METHOD, rows, years, year: yr, totals: { n: Y.length, s1: sum('s1'), s2: sum('s2'), s3: sum('s3'), total: sum('total'), avoided: sum('avoided'), credits: sum('credits'), cbamEU: sum('cbamEU'), cbamUK: sum('cbamUK'), esg: avg('esg'), env: avg('env'), soc: avg('soc'), gov: avg('gov'), readiness: avg('readiness'),
    docs: Y.filter((r) => r.statement || r.report).length, assured: Y.filter((r) => /limited|reasonable/i.test(r.assurance)).length, targets: Y.filter((r) => r.tgt).length }, byStd, calendar: cal };
}

// for Champ (Ask Champ): a short view of every reporting entity, and the open one in full
export async function champFacts(openId) {
  const L = (await list()).slice(0, 12), open = openId ? await get(openId) : null;
  let formula = null; if (open) { const d = (await lastDoc(open.id, 'report').catch(() => null)) || (await lastDoc(open.id, 'statement').catch(() => null)); const n = d && d.nesy ? d.nesy : await nesyOf(open, d).catch(() => null);
    if (n) formula = { size_band: n.size && n.size.label, pathway: n.size && n.size.pathway, stage: n.stage && (n.stage.icon + ' ' + n.stage.name + (n.stage.next ? ' (' + n.stage.next.togo + ' points to ' + n.stage.next.name + ')' : '')), working: n.working, C_coverage: n.C, I_integrity: n.I, G_gates: n.G, Q_quality: n.Q, target: n.target, claims: n.claims, verified: n.verified, unproven_examples: (n.flagged || []).slice(0, 5).map((c) => ({ sentence: c.s, figures_not_in_data: c.miss })), broken_rules: (n.gates || []).filter((g) => !g.ok).map((g) => g.rule + ' (−' + Math.round(g.pen * 100) + ')') }; }
  return { entities: L.map((x) => ({ name: x.name, year: x.year, industry: x.industry, esg_score: x.esg, total_tCO2e: x.total, standards: x.std })), open: open ? Object.assign(facts(open), { formula }) : null };
}

// ✅ the review desk: the person's decisions on flagged statements and [to confirm] items, applied to the saved text so the documents
// rebuild without writing again. ops: { type: 'edit' | 'remove' | 'accept', key, from, to, check: { key, quote } }. A check is cleared once
// it is decided; the text is changed only where `from` is found exactly.
const deepReplace = (v, from, to) => { let hit = false; const go = (x) => { if (hit) return x; if (typeof x === 'string') { const i = x.indexOf(from); if (i >= 0) { hit = true; return x.slice(0, i) + to + x.slice(i + from.length); } return x; } if (Array.isArray(x)) return x.map(go); if (x && typeof x === 'object') { const o = {}; Object.keys(x).forEach((k) => { o[k] = go(x[k]); }); return o; } return x; }; const r = go(v); return { v: r, hit }; };
const tidyText = (v) => { const go = (x) => typeof x === 'string' ? x.replace(/[ \t]{2,}/g, ' ').replace(/ +([.,;:])/g, '$1').replace(/\n{3,}/g, '\n\n').replace(/^\s+|\s+$/g, '') : Array.isArray(x) ? x.map(go) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, y]) => [k, go(y)])) : x; return go(v); };
// 🔁 the review desk's decisions outlive the version they were made on: each new version starts from every earlier decision
const words = (t) => new Set(String(t || '').toLowerCase().replace(/\[to confirm[^\]]*\]/g, ' tbc ').replace(/[^\p{L}\p{N}]+/gu, ' ').split(' ').filter((w) => w.length > 2));
const alike = (a, b) => { const A = words(a), B = words(b); if (!A.size || !B.size) return false; let n = 0; A.forEach((w) => { if (B.has(w)) n++; }); return n / (A.size + B.size - n) >= 0.72; };
export function decisionsOf(doc) {
  const L = ((doc && doc.decided) || []).concat((doc && doc.reviewed) || []).filter((d) => d && (d.from || d.to)), seen = new Map();
  L.forEach((d) => { const k = String(d.from || d.to).toLowerCase().replace(/\s+/g, ' ').trim(); seen.delete(k); seen.set(k, { type: d.type, from: String(d.from || '').slice(0, 300), to: String(d.to || '').slice(0, 300), at: d.at || 0 }); });   // the latest decision on a statement wins
  return [...seen.values()].slice(-300);
}
// applied to newly written text: a [to confirm] sentence the person filled in gets their sentence, a removed one goes, and a check on a
// statement they kept or wrote themselves is not raised again
export function carryDecisions(sections, checks, DEC) {
  let n = 0; if (!DEC || !DEC.length) return { checks: checks || [], n };
  const fills = DEC.filter((d) => d.from && /\[to confirm/i.test(d.from) && d.type !== 'remove'), gone = DEC.filter((d) => d.type === 'remove' && d.from), ok = DEC.filter((d) => d.type !== 'remove');
  const fixSentence = (x) => { if (gone.some((d) => alike(x, d.from))) { n++; return ''; }
    if (/\[to confirm/i.test(x)) { const f = fills.find((d) => alike(x, d.from)); if (f) { n++; return f.to || f.from.replace(/\s*\[to confirm[^\]]*\]/gi, ''); } }
    return x; };
  const exact = (v) => { DEC.forEach((d) => { if (d.from && d.from.length > 25 && v.includes(d.from) && (d.type === 'remove' || (/\[to confirm/i.test(d.from) && d.to !== d.from))) { v = v.split(d.from).join(d.type === 'remove' ? '' : d.to); n++; } }); return v; };
  const go = (v) => typeof v === 'string' ? (/\[to confirm/i.test(v) || gone.length ? exact(v).split(/(\n+)/).map((para) => /^\n+$/.test(para) ? para : para.split(/(?<=[.!?]["”’')]?)\s+(?=[A-Z0-9"“‘(\[])/).map((t) => fixSentence(t.trim())).filter(Boolean).join(' ')).join('').replace(/[ \t]{2,}/g, ' ').trim() : v)
    : Array.isArray(v) ? v.map(go) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, y]) => [k, go(y)])) : v;
  Object.keys(sections).forEach((k) => { sections[k] = go(sections[k]); });
  const left = (checks || []).filter((c) => { const q = c.quote || c.text || ''; if (q && ok.some((d) => alike(q, d.to || d.from) || alike(q, d.from))) { n++; return false; } return true; });
  return { checks: left, n };
}
// the sentences of the text that still carry a [to confirm] marker, with the section they are in
function markedSentences(sections) { const out = [];
  const go = (v, key) => { if (typeof v === 'string') { if (/\[to confirm/i.test(v)) v.split(/\n+/).forEach((para) => para.split(/(?<=[.!?]["”’')]?)\s+(?=[A-Z0-9"“‘(\[])/).forEach((t) => { t = t.trim(); if (/\[to confirm/i.test(t) && !out.some((o) => o.text === t)) out.push({ key, text: t }); })); }
    else if (Array.isArray(v)) v.forEach((x) => go(x, key)); else if (v && typeof v === 'object') Object.values(v).forEach((x) => go(x, key)); };
  Object.keys(sections).forEach((k) => go(sections[k], k)); return out; }
// 🔁 the AI reads each new [to confirm] and each new flag against the person's earlier decisions: answered by them (their own
// sentence, or a placeholder of the same kind they removed) it is settled now; anything genuinely new stays for review
export async function settleByMeaning(sections, checks, DEC, L) {
  const marks = markedSentences(sections).slice(0, 40), cks = (checks || []).slice(0, 40);
  if (!marks.length && !cks.length) return { checks: checks || [], n: 0, used: 0 };
  const confirmed = DEC.filter((d) => d.type !== 'remove').map((d) => d.to || d.from).filter(Boolean).slice(-120), removed = DEC.filter((d) => d.type === 'remove').map((d) => d.from).slice(-60);
  const sys = 'You help finish the review of a sustainability report. The person already reviewed an earlier version: CONFIRMED are statements they wrote or approved (facts they vouch for); REMOVED are statements or placeholders they deleted. ' +
    'For each item in MARKED (a sentence with a [to confirm: ...] placeholder): if CONFIRMED answers the placeholder, give the sentence with the placeholder replaced by that answer ("replace", same language and wording otherwise); if the person removed a placeholder asking for the same thing, give the sentence with that placeholder and the words that depend on it taken out so it still reads well, or an empty text if nothing is left ("drop"); otherwise "keep". ' +
    'For each item in FLAGGED (a sentence a check questioned): "clear" if a CONFIRMED statement says the same thing (the person already vouched for it), otherwise "keep". Use only what CONFIRMED and REMOVED say; never invent a fact. No em or en dashes. ' +
    'Answer JSON: {"marked":[{"i":0,"action":"replace|drop|keep","text":""}],"flagged":[{"i":0,"action":"clear|keep"}]}';
  const r = await llmJson([{ role: 'system', content: sys }, { role: 'user', content: JSON.stringify({ LANGUAGE: L, CONFIRMED: confirmed, REMOVED: removed, MARKED: marks.map((m, i) => ({ i, text: m.text })), FLAGGED: cks.map((c, i) => ({ i, text: c.quote, why: c.why })) }).slice(0, 90000) }], { maxTokens: 6000, timeoutMs: 120000, temperature: 0.1 });
  const d = (r && r.data) || {}; let n = 0;
  (Array.isArray(d.marked) ? d.marked : []).forEach((x) => { const m = marks[Number(x && x.i)]; if (!m || !x || !['replace', 'drop'].includes(x.action)) return;
    let to = str(x.text, 2000).replace(/\s*[—–]\s*/g, ', ').trim(); if (x.action === 'replace' && (!to || /\[to confirm/i.test(to))) return;
    if (/\[to confirm/i.test(to)) return; const rr = deepReplace(sections[m.key], m.text, to); if (rr.hit) { sections[m.key] = tidyText(rr.v); n++; } });
  const clear = new Set((Array.isArray(d.flagged) ? d.flagged : []).filter((x) => x && x.action === 'clear').map((x) => Number(x.i)));
  const left = cks.filter((c, i) => !clear.has(i)).concat((checks || []).slice(40)); n += cks.length - cks.filter((c, i) => !clear.has(i)).length;
  return { checks: left, n, used: r.used || 0 };
}
export async function docEdit(id, kind, ops, by) {
  const key = 'esgdoc:' + String(id).replace(/[^A-Z0-9]/gi, '') + ':' + (kind === 'report' ? 'report' : 'statement'), res = [];
  const d = await kv.update(key, (doc) => {
    if (!doc || !doc.sections) return doc; const S = doc.sections;
    (Array.isArray(ops) ? ops : []).slice(0, 200).forEach((op) => {
      const type = ['edit', 'remove', 'accept'].includes(op.type) ? op.type : 'accept', from = str(op.from, 4000), to = type === 'remove' ? '' : str(op.to, 4000);
      let hit = type === 'accept' && !from;
      if (from && type !== 'accept') { const keys = op.key && S[op.key] != null ? [op.key].concat(Object.keys(S).filter((k) => k !== op.key)) : Object.keys(S);
        for (const k of keys) { const r = deepReplace(S[k], from, to); if (r.hit) { S[k] = tidyText(r.v); hit = true; break; } } }
      if (type === 'accept' && from && to && from !== to) { for (const k of Object.keys(S)) { const r = deepReplace(S[k], from, to); if (r.hit) { S[k] = tidyText(r.v); hit = true; break; } } }
      if (type === 'accept' && from && (!to || from === to)) hit = true;
      if (hit && op.check) doc.checks = (doc.checks || []).filter((c) => !(c.key === op.check.key && c.quote === op.check.quote));
      res.push({ ok: hit, type });
      if (hit) doc.reviewed = (doc.reviewed || []).concat([{ type, key: str(op.key, 60), from: from.slice(0, 300), to: to.slice(0, 300), at: Date.now(), by: str(by, 60) }]).slice(-400);
    });
    doc.toConfirm = Object.values(S).reduce((a, v) => a + (JSON.stringify(v || '').match(/\[to confirm/gi) || []).length, 0); doc.edited = Date.now();
    return doc;
  }, () => null);
  if (!d) return { error: 'No written document to review yet', code: 404 };
  return { doc: d, results: res };
}
// ✨ one sentence put right by the AI: from the organisation's data and the reason it was flagged; never a figure the data does not give
export async function sentenceFix(id, item) {
  const e = await get(id); if (!e) return { error: 'Not found', code: 404 };
  const F = facts(e), sys = 'You correct one sentence of an ESG report so it says only what the organisation\'s data supports. Keep the meaning and the tone (formal, plain, first person plural). Use only figures and facts in DATA. Where the data does not give something, leave it out rather than guess; never write [to confirm]. No em or en dashes. Answer JSON: {"text": "the corrected sentence or sentences", "note": "what you changed, one short line"}.';
  const r = await llmJson([{ role: 'system', content: sys }, { role: 'user', content: JSON.stringify({ SENTENCE: str(item.text, 2000), WHY_FLAGGED: str(item.why, 400), SECTION: str(item.key, 60), DATA: F }).slice(0, 60000) }], { maxTokens: 700, timeoutMs: 90000, temperature: 0.2 });
  const t = r && r.data && str(r.data.text, 2000).replace(/\s*[—–]\s*/g, ', ');
  return t ? { text: t, note: str(r.data.note, 200), used: r.used || 0 } : { error: 'The AI did not suggest a version: edit it yourself' };
}
