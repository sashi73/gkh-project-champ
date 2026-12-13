// GKH Project Champ: 📜 the organisation's governance policies, written for it.
// A governance code (MCCG, ASX Principles, the UK Code...) expects policies that many companies do not yet have on paper:
// a whistleblowing policy, an anti-bribery and corruption policy, a code of conduct and so on. Champ drafts each one for the
// organisation, from its own data (name, country, sector, size, board, what it already does), in formal policy style:
// numbered clauses, defined terms, plain English ("must", not "shall"), with a document control block. Laws are cited only
// from the list below (never invented); anything Champ does not know is left as a [bracketed placeholder] to complete.
// Every draft is marked for legal review before approval. Drafts are kept per report ('esgpol:' + id), versioned.

import * as kv from './kv.mjs';
import { llmJson, usage, checkLimit, llmSetup } from './ai.mjs';

// the policy library: what each policy covers, the governance-code themes it evidences, the Champ field that says whether the
// organisation already has one, and the kinds of law it answers to
export const POLICIES = [
  { id: 'code', title: 'Code of Conduct', themes: ['ethics'], field: ['ethics', 'code'], laws: ['gov', 'abc', 'harass', 'privacy'], covers: 'The values and the standards of behaviour expected of directors, employees and representatives: integrity, respect, conflicts, gifts, confidential information, fair dealing, speaking up and consequences.' },
  { id: 'whistle', title: 'Whistleblowing Policy', themes: ['ethics', 'risk'], field: ['ethics', 'gWhistle'], laws: ['wb'], covers: 'Who can report, what can be reported, the reporting channels (including anonymous and independent channels), how reports are received, assessed and investigated, confidentiality, protection from detriment, and board oversight.' },
  { id: 'abc', title: 'Anti-Bribery and Corruption Policy', themes: ['ethics', 'risk'], field: ['ethics', 'antiCorrupt'], laws: ['abc'], covers: 'Zero tolerance of bribery; facilitation payments; gifts, hospitality and donations; third parties and due diligence; books and records; risk assessment; training; reporting; top-level commitment and the adequate procedures expected by law.' },
  { id: 'gifts', title: 'Gifts, Entertainment and Hospitality Policy', themes: ['ethics'], laws: ['abc'], covers: 'What may be given or received, value limits, prohibited items, approval and the register, public officials, and timing around tenders and decisions.' },
  { id: 'coi', title: 'Conflicts of Interest Policy', themes: ['ethics', 'composition'], laws: ['gov'], covers: 'What a conflict is, declaring interests, the register, managing and recusing, related parties, outside roles and investments.' },
  { id: 'rpt', title: 'Related Party Transactions Policy', themes: ['roles', 'shareholders'], laws: ['gov', 'listing'], covers: 'Identifying related parties, review and approval by independent directors or the audit committee, arm\'s length terms, thresholds, disclosure and records.' },
  { id: 'securities', title: 'Securities Trading Policy', themes: ['shareholders'], laws: ['insider', 'listing'], listedOnly: true, covers: 'Inside information, who is covered, closed periods, clearance before dealing, prohibited dealings, notifications and consequences.' },
  { id: 'board', title: 'Board Charter', themes: ['roles', 'composition', 'evaluation'], laws: ['gov'], covers: 'The board\'s role and the matters reserved to it, delegation to management, the chair and CEO, committees, composition and independence, meetings, evaluation, induction and access to advice.' },
  { id: 'fitproper', title: 'Directors\' Fit and Proper Policy', themes: ['evaluation', 'composition'], laws: ['gov', 'listing'], covers: 'The criteria for appointing and re-electing directors (character, integrity, competence, time), the assessment process, declarations and annual review.' },
  { id: 'risk', title: 'Risk Management Policy', themes: ['risk'], field: ['ethics', 'erm'], laws: ['gov'], covers: 'The risk framework and appetite, roles (board, committee, management, the three lines), identifying, assessing, treating and monitoring risks, including ESG and climate risks, and reporting.' },
  { id: 'sustainability', title: 'Sustainability (ESG) Policy', themes: ['strategy', 'stakeholders'], laws: ['gov'], covers: 'The commitment to sustainability, the material topics, governance of sustainability (board oversight and management roles), targets, stakeholder engagement, reporting and review.' },
  { id: 'climate', title: 'Climate Change Policy', themes: ['strategy', 'risk'], laws: ['env'], covers: 'The climate commitment and targets, measuring Scope 1, 2 and 3 emissions, the transition plan, climate risks and adaptation, carbon credits, and reporting.' },
  { id: 'environment', title: 'Environmental Policy', themes: ['stakeholders'], laws: ['env'], covers: 'Compliance, preventing pollution, energy, water, waste and biodiversity, environmental management systems, targets, and the responsibilities of everyone.' },
  { id: 'hs', title: 'Occupational Health and Safety Policy', themes: ['stakeholders', 'risk'], field: ['workforce', 'hsPolicy'], laws: ['hs'], covers: 'The safety commitment, duties of the organisation, managers and workers, hazard identification and risk control, consultation, incident reporting and investigation, contractors, training and wellbeing.' },
  { id: 'rights', title: 'Human Rights and Modern Slavery Policy', themes: ['stakeholders'], field: ['rights', 'hrPolicy'], laws: ['ms', 'emp'], covers: 'Respect for internationally recognised human rights (UN Guiding Principles, ILO core conventions), forced and child labour, due diligence in operations and supply chains, grievance and remedy, and reporting.' },
  { id: 'supplier', title: 'Supplier Code of Conduct', themes: ['stakeholders'], field: ['community', 'susProc'], laws: ['ms', 'abc', 'env'], covers: 'What the organisation expects of its suppliers: ethics and anti-corruption, labour and human rights, health and safety, environment, data, sub-suppliers, audits and remedies.' },
  { id: 'harass', title: 'Anti-Discrimination and Harassment Policy', themes: ['ethics', 'stakeholders'], field: ['rights', 'antiDisc'], laws: ['harass', 'emp'], covers: 'Prohibited conduct (discrimination, bullying, sexual harassment, victimisation), the duty to prevent it, how to raise a complaint, investigation, support and consequences.' },
  { id: 'dei', title: 'Diversity, Equity and Inclusion Policy', themes: ['composition'], laws: ['harass', 'gov'], covers: 'The commitment to diversity at every level including the board, measurable objectives, fair recruitment, pay equity, flexible work, inclusion, and reporting progress.' },
  { id: 'privacy', title: 'Privacy and Personal Data Protection Policy', themes: ['technology'], field: ['ethics', 'privacy'], laws: ['privacy'], covers: 'The personal data held and why, lawful processing, notice and consent, security, retention, transfers, the rights of individuals, breach notification and the data protection officer.' },
  { id: 'infosec', title: 'Information Security Policy (ISO/IEC 27001)', themes: ['technology', 'risk'], field: ['certs', 'iso27001'], laws: ['privacy', 'infosec'], covers: 'An information security management system on ISO/IEC 27001:2022: scope, leadership commitment and the information security objectives; risk assessment and treatment, and the Statement of Applicability for the Annex A controls (organisational, people, physical and technological); classification, access control, acceptable use, cryptography, secure development, supplier security, logging and monitoring; incident management and notification; business continuity; awareness and training; internal audit, management review and continual improvement; and the board\'s oversight of cyber risk.' },
  { id: 'ai', title: 'Artificial Intelligence (AI) Governance Policy (ISO/IEC 42001)', themes: ['technology', 'risk', 'ethics'], laws: ['ai', 'privacy'], covers: 'An AI management system on ISO/IEC 42001:2023: the AI principles (human oversight, fairness, transparency, accountability, safety, privacy); roles and the AI owner for each system; the AI inventory and risk classification; AI impact and risk assessments before use; GUARDRAILS: prohibited uses, approved tools, no confidential or personal data in public AI tools, human review of AI outputs before they are relied on or published, disclosure when content is AI-generated, testing for bias, accuracy and security before release, monitoring and drift, logging, and incident reporting and shut-down; third-party and supplier AI; data quality and intellectual property; training; and review.' },
  { id: 'transition', title: 'Climate Transition Plan Policy', themes: ['strategy', 'risk'], field: ['climate', 'transition'], laws: ['env', 'climrep', 'transition'], covers: 'How the organisation sets, approves and runs its climate transition plan: the ambition and targets (near-term and net zero, and whether science-based), the base year and boundary, the decarbonisation levers by scope (energy efficiency, renewable electricity, fleet and fuels, suppliers), capital allocation and the internal carbon price, the role of carbon credits (only for residual emissions), dependencies and assumptions, just transition for workers and communities, governance (board approval, management accountability, links to pay), metrics and annual progress reporting, and when the plan is reviewed.' },
  { id: 'bcp', title: 'Business Continuity and Crisis Management Policy (ISO 22301)', themes: ['risk'], laws: ['bcp'], covers: 'Business impact analysis and recovery objectives, continuity strategies and plans, the crisis management team and escalation, communication with staff, customers and authorities, climate and physical hazards, cyber incidents, testing and exercising, and review after an event.' },
  { id: 'fraud', title: 'Fraud Prevention Policy', themes: ['ethics', 'risk'], laws: ['abc', 'fraud'], covers: 'What fraud is (false accounting, false representation, misuse of assets, payment and invoice fraud), the fraud risk assessment, prevention controls (segregation of duties, approvals, supplier verification), detection, reporting and investigation, recovery, and the reasonable procedures expected by law.' },
  { id: 'aml', title: 'Anti-Money Laundering and Sanctions Policy', themes: ['ethics', 'risk'], laws: ['aml'], covers: 'Customer and counterparty due diligence, beneficial ownership, sanctions screening, red flags, record keeping, suspicious transaction reporting, the compliance officer, training and independent review.' },
  { id: 'tax', title: 'Tax Governance Policy (Tax Strategy)', themes: ['ethics', 'shareholders'], field: ['ethics', 'tax'], laws: ['tax'], covers: 'The approach to tax: compliance in every country, attitude to tax planning and risk, transfer pricing on arm\'s length terms, no use of artificial structures or secrecy jurisdictions, relationships with tax authorities, governance and board oversight, and public reporting (country by country where required).' },
  { id: 'doa', title: 'Delegation of Authority Policy', themes: ['roles'], laws: ['gov'], covers: 'The matters reserved to the board, the financial and operational limits delegated to the CEO and managers, approval of spending, contracts, hiring and capital projects, sub-delegation, the authority matrix and its review.' },
  { id: 'records', title: 'Records Management and Data Retention Policy', themes: ['technology'], laws: ['privacy', 'records'], covers: 'Which records are kept, for how long and where (the retention schedule), legal holds, secure disposal, records of personal data, electronic records and e-mail, and responsibilities.' },
  { id: 'psych', title: 'Psychosocial Safety and Wellbeing Policy', themes: ['stakeholders', 'risk'], field: ['rights', 'psycho'], laws: ['hs', 'psych'], covers: 'Identifying and controlling psychosocial hazards (workload, fatigue, bullying, remote and isolated work, violence and aggression, poor support), consultation, flexible work, mental health support and employee assistance, reporting and return to work.' },
  { id: 'stakeholder', title: 'Stakeholder Engagement and Grievance Mechanism Policy', themes: ['stakeholders'], field: ['community', 'grievance'], laws: ['ms', 'stake'], covers: 'Who the stakeholders are and how they are engaged, the grievance mechanism for workers, communities and others (accessible, confidential, no retaliation), how grievances are recorded, investigated and resolved, remedy, and reporting back.' },
  { id: 'nature', title: 'Biodiversity and Nature Policy', themes: ['strategy', 'stakeholders'], laws: ['env', 'nature'], covers: 'Commitments on nature (no net loss or net gain where relevant, no deforestation), the mitigation hierarchy (avoid, minimise, restore, offset), sites near protected or high-biodiversity areas, water and land use, supply chains of high-risk commodities, nature-related risks and the TNFD approach, targets and reporting.' },
  { id: 'donations', title: 'Donations, Sponsorships and Political Contributions Policy', themes: ['ethics', 'stakeholders'], field: ['ethics', 'political'], laws: ['abc'], covers: 'What may be given and to whom, due diligence on recipients, approval and the register, no donations to secure an advantage, the position on political contributions and lobbying, trade association memberships, and disclosure.' },
  { id: 'safeguard', title: 'Child Safeguarding Policy', themes: ['stakeholders', 'ethics'], laws: ['safeguard'], covers: 'The commitment to keep children safe; who it covers (staff, volunteers, contractors, partners); safe recruitment and screening; codes of behaviour with children; online safety and images; recognising and reporting concerns; the designated safeguarding lead; working with authorities; training; and review.' },
  { id: 'indigpol', title: 'Indigenous Peoples and Reconciliation Policy', themes: ['stakeholders'], field: ['rights', 'indigPolicy'], laws: ['indigenous'], covers: 'Respect for the rights of Indigenous peoples, free, prior and informed consent, cultural heritage and land, engagement and agreements with traditional owners and communities, employment and procurement, cultural awareness training, a reconciliation action plan where relevant, grievances and reporting.' },
  { id: 'energy', title: 'Energy Management Policy (ISO 50001)', themes: ['strategy'], laws: ['energy'], covers: 'An energy management system on ISO 50001:2018: the energy policy and objectives, the energy review and significant energy uses, energy performance indicators and baselines, efficiency in operations, design and purchasing, renewable energy, metering and monitoring, roles, and management review.' },
  { id: 'quality', title: 'Quality Policy (ISO 9001)', themes: ['stakeholders'], field: ['certs', 'iso9001'], laws: ['quality'], covers: 'A quality management system on ISO 9001:2015: customer focus and satisfaction, quality objectives, process approach, risk-based thinking, control of suppliers and outsourced work, nonconformity and corrective action, internal audit, management review and continual improvement.' },
  { id: 'sourcing', title: 'Responsible Sourcing and Conflict Minerals Policy', themes: ['stakeholders', 'risk'], laws: ['sourcing', 'ms'], covers: 'Responsible sourcing of high-risk materials (tin, tantalum, tungsten, gold, cobalt, mica and others): the five-step OECD due diligence, smelter and refiner identification, supplier declarations and audits, red flags and conflict-affected and high-risk areas, remediation and disengagement, and annual reporting.' },
  { id: 'product', title: 'Product Safety and Responsible Marketing Policy', themes: ['stakeholders'], laws: ['consumer'], covers: 'Safe products and services by design, compliance with product standards, labelling and instructions, recalls and incident reporting, honest advertising with substantiated claims (including environmental and green claims), marketing to children and vulnerable people, customer complaints and remedies.' },
  { id: 'flex', title: 'Flexible Work and Parental Leave Policy', themes: ['composition', 'stakeholders'], field: ['community', 'parental'], laws: ['flex'], covers: 'Who can request flexible work and how requests are considered and answered, remote and hybrid work, part-time and job-share, paid parental leave for all parents, keeping in touch and return to work, breastfeeding and carers, and protection from discrimination.' },
  { id: 'social', title: 'Social Media and Public Communications Policy', themes: ['ethics', 'technology'], laws: ['privacy'], covers: 'Who may speak for the organisation, use of official accounts, personal use of social media by staff, confidential information, respectful conduct and harassment online, disclosure of affiliations and endorsements, and responding to misinformation and crises.' },
  { id: 'export', title: 'Export Controls and Trade Compliance Policy', themes: ['ethics', 'risk'], laws: ['export', 'aml'], covers: 'Classifying goods, software and technology, licences for controlled and dual-use items, end-use and end-user checks, sanctions and embargoes, technology transfer, record keeping, voluntary disclosure, training and audits.' },
  { id: 'disclosure', title: 'Continuous Disclosure and Communications Policy', themes: ['shareholders'], laws: ['listing'], listedOnly: true, covers: 'Identifying and assessing price-sensitive information, the disclosure committee, timely announcements to the exchange, authorised spokespersons, analyst and media briefings, social media, rumours and trading halts.' },
  { id: 'competition', title: 'Fair Competition Policy', themes: ['ethics'], field: ['ethics', 'antiComp'], laws: ['comp'], covers: 'What competition law prohibits (price fixing, market sharing, bid rigging, abuse of dominance), dealings with competitors and trade associations, and reporting concerns.' },
  { id: 'remuneration', title: 'Remuneration Policy', themes: ['remuneration'], laws: ['gov', 'listing'], covers: 'The principles for the pay of directors and senior executives, fixed and variable pay, links to performance and sustainability measures, the remuneration committee, and disclosure.' }
];

// 📏 what fits the organisation: every company needs the core conduct policies (and in Malaysia, section 17A of the MACC Act
// applies to every commercial organisation, whatever its size); board-level policies are expected of listed companies,
// recommended for large ones and optional for small and medium unlisted companies
const CORE = new Set(['code', 'whistle', 'abc', 'hs', 'harass', 'privacy']), BOARD = new Set(['board', 'fitproper', 'rpt', 'remuneration', 'securities', 'dei', 'coi', 'risk', 'disclosure']);
const LARGE = new Set(['tax', 'bcp', 'doa', 'infosec', 'transition', 'sustainability', 'climate']);   // recommended once a company is large, good practice before
const NATURE_SECTORS = /Mining|Coal|Oil & Gas|Quarry|Construction Materials|Agricultur|Livestock|Fisher|Aquacult|Palm Oil|Plantation|Forestry|Timber|Pulp|Food Processing|Beverage|Real Estate Development|Infrastructure|Construction|Water Utilit|Hydro|Tourism|Resorts/;
// tiers: core (recommended for every company) · listed (expected of a listed company) · large (recommended for a large company) · where (recommended where it applies) · good (good practice) · optional
export function tierOf(id, fit, e) {
  const lv = (fit && fit.level) || 'optional', o = (e && e.org) || {}, cl = (e && e.climate) || {}, mat = (e && e.mat) || {}, rated = (k) => mat[k] && ((mat[k].imp || 0) >= 3 || (mat[k].fin || 0) >= 3);
  if (CORE.has(id)) return { tier: 'core', label: 'Recommended for every company' };
  if (id === 'ai') return rated('ai') ? { tier: 'core', label: 'Recommended: AI is a material topic' } : { tier: 'where', label: 'Recommended where AI is used or built' };
  if (id === 'aml') return /Financ|Bank|Insur|Asset Manag|Fintech|Payments|Real Estate|Luxury|Jewel|Casino|Gaming|Legal, Accounting/.test(o.industry || '') ? { tier: 'core', label: 'Required in this sector (AML laws)' } : { tier: 'where', label: 'Where it applies (cross-border trade, high-value goods)' };
  const ind = o.industry || '', { INDIG } = { INDIG: new Set(['AU', 'NZ', 'CA', 'US', 'MY', 'PH', 'ID', 'NO', 'SE', 'FI', 'BR', 'PE', 'CL', 'MX', 'KE', 'ZA', 'JP', 'TW', 'IN']) };
  if (id === 'safeguard') return /Education|School|Universit|Training|Health|Hospital|Clinic|Aged Care|Not-for-profit|Charit|NGO|Religious|Community|Sports|Fitness|Recreation|Hospitality|Tourism|Toys/.test(ind) ? { tier: 'core', label: 'Recommended in this sector (contact with children)' } : { tier: 'where', label: 'Where it applies (work with children or communities)' };
  if (id === 'indigpol') { const c = String(o.country || '').toLowerCase(), iso = { australia: 'AU', 'new zealand': 'NZ', canada: 'CA', 'united states': 'US', malaysia: 'MY', philippines: 'PH', indonesia: 'ID' }[c]; return (iso && INDIG.has(iso) && (/Mining|Coal|Oil & Gas|Quarry|Agricultur|Palm Oil|Plantation|Forestry|Timber|Infrastructure|Construction|Energy|Utilit|Hydro|Wind|Solar/.test(ind) || rated('indigenous'))) ? { tier: 'large', label: 'Recommended: land, resources and communities' } : iso ? { tier: 'good', label: 'Good practice' } : { tier: 'where', label: 'Where Indigenous peoples\' rights apply' }; }
  if (id === 'energy') return /Data Centres|Steel|Aluminium|Cement|Construction Materials|Chemical|Petrochem|Fertilis|Glass|Ceramic|Pulp|Paper|Mining|Refining|Semicond|Manufactur|Airlines|Shipping|Rail|Cold|Warehous/.test(ind) ? { tier: 'large', label: 'Recommended: energy-intensive' } : { tier: 'good', label: 'Good practice' };
  if (id === 'sourcing') return /Electronic|Semicond|Hardware|Automotive|Electric Vehicles|Batter|Jewel|Luxury|Consumer Electronics|Aviation|Defence/.test(ind) ? { tier: 'large', label: 'Recommended: high-risk minerals in the supply chain' } : { tier: 'where', label: 'Where it applies (minerals in products)' };
  if (id === 'product') return /Food|Beverage|Dairy|Meat|Pharma|Biotech|Medical Devices|Cosmetic|Beauty|Household|Personal Products|Toys|Tobacco|Alcohol|Automotive|Consumer|Retail|Supermarket|E-commerce/.test(ind) ? { tier: 'large', label: 'Recommended: consumer products' } : { tier: 'good', label: 'Good practice' };
  if (id === 'export') return /Defence|Semicond|Aviation & Aerospace|Shipbuilding|Electrical & Electronic|Chemicals|Industrial Machinery|Cyber Security/.test(ind) ? { tier: 'core', label: 'Required in this sector (controlled goods)' } : { tier: 'where', label: 'Where it applies (controlled or dual-use goods)' };
  if (id === 'nature') return NATURE_SECTORS.test(o.industry || '') || rated('biodiv') ? { tier: 'large', label: 'Recommended: land, water or resource-intensive' } : { tier: 'good', label: 'Good practice' };
  if (id === 'transition') { const tgt = cl.tgtPct != null && cl.tgtPct !== '' || cl.netZero; if (lv === 'expected') return { tier: 'listed', label: 'Expected of a listed company (IFRS S2, ESRS E1)' }; if (tgt) return { tier: 'large', label: 'Recommended: you have an emissions target' }; }
  if (BOARD.has(id)) return lv === 'expected' ? { tier: 'listed', label: 'Expected of a listed company' } : lv === 'recommended' ? { tier: 'large', label: 'Recommended for a large company' } : { tier: 'optional', label: 'Optional at this size' };
  if (LARGE.has(id)) return lv === 'expected' || lv === 'recommended' ? { tier: 'large', label: 'Recommended for a large company' } : { tier: 'good', label: 'Good practice' };
  return { tier: 'good', label: 'Good practice' };
}
// 📊 where the organisation stands on each policy: its area, how much it fits (tier), and its state from Champ's drafts and the data.
// state: approved (approved in Champ) · inplace (the data says it has one) · partly · developing (a draft under review) · gap (the data says none) · unknown
// expected: the policies this organisation should have, by its type and size (every company, required in its sector, listed, large); the rest are good practice
export const AREA = { G: 'Governance and ethics', S: 'People and human rights', E: 'Climate and environment', T: 'Technology, data and resilience' };
const AREA_OF = { safeguard: 'S', indigpol: 'S', flex: 'S', product: 'S', sourcing: 'S', energy: 'E', quality: 'G', social: 'T', export: 'G', hs: 'S', rights: 'S', supplier: 'S', harass: 'S', dei: 'S', psych: 'S', stakeholder: 'S', sustainability: 'E', climate: 'E', environment: 'E', transition: 'E', nature: 'E', privacy: 'T', infosec: 'T', ai: 'T', records: 'T', bcp: 'T' };
export function status(e, saved, fit, listed) {
  const rec = onRecord(e), by = {};
  (saved || []).filter((p) => p.status !== 'Superseded').forEach((p) => { const o = by[p.type]; if (!o || (p.status === 'Approved') > (o.status === 'Approved') || ((p.status === 'Approved') === (o.status === 'Approved') && (p.at || 0) > (o.at || 0))) by[p.type] = p; });
  const rows = POLICIES.filter((p) => !p.listedOnly || listed).map((p) => {
    const t = tierOf(p.id, fit, e), d = by[p.id], r = rec[p.id] || '', std = (p.title.match(/\((ISO[^)]*)\)/) || [])[1] || '';
    const state = d && d.status === 'Approved' ? 'approved' : r === 'yes' ? 'inplace' : r === 'partly' ? 'partly' : d ? 'developing' : r === 'no' ? 'gap' : 'unknown';
    return { id: p.id, title: p.title.replace(/\s*\((ISO[^)]*|Tax Strategy)\)$/, ''), area: AREA_OF[p.id] || 'G', tier: t.tier, label: t.label, expected: ['core', 'listed', 'large'].includes(t.tier), state, std,
      version: d ? d.version : '', draftStatus: d ? d.status : '', approvedOn: d && d.status === 'Approved' ? d.approvedOn || '' : '', approvedBy: d && d.status === 'Approved' ? d.approvedBy || '' : '', reviewOn: d ? d.reviewOn || '' : '', owner: d ? d.owner || '' : '' };
  });
  const inPlace = rows.filter((x) => x.state === 'approved' || x.state === 'inplace');
  return { rows, inPlace: inPlace.length, approved: rows.filter((x) => x.state === 'approved').length, developing: rows.filter((x) => x.state === 'developing' || x.state === 'partly').length,
    expected: rows.filter((x) => x.expected).length, expectedMet: rows.filter((x) => x.expected && (x.state === 'approved' || x.state === 'inplace')).length, areas: Object.keys(AREA).filter((a) => inPlace.some((x) => x.area === a)).length, iso: inPlace.filter((x) => x.std).length };
}

// laws by country, by kind: only well-established statutes and codes, named here so the AI cites from this list and never invents one
const LAWS = {
  MY: { energy: ['Energy Efficiency and Conservation Act 2024'], consumer: ['Consumer Protection Act 1999'], flex: ['Employment Act 1955 (flexible working arrangements, maternity and paternity leave)'], export: ['Strategic Trade Act 2010'], indigenous: ['Aboriginal Peoples Act 1954'], ai: ['National Guidelines on Artificial Intelligence Governance and Ethics (AIGE, 2024)'], climrep: ['Bursa Malaysia Listing Requirements (climate-related disclosures)', 'National Sustainability Reporting Framework (NSRF)'], aml: ['Anti-Money Laundering, Anti-Terrorism Financing and Proceeds of Unlawful Activities Act 2001'], infosec: ['Cyber Security Act 2024'], tax: ['Income Tax Act 1967'], abc: ['Malaysian Anti-Corruption Commission Act 2009, including section 17A (corporate liability) and the Guidelines on Adequate Procedures (T.R.U.S.T. principles)'], wb: ['Whistleblower Protection Act 2010'], privacy: ['Personal Data Protection Act 2010 (as amended in 2024)'], hs: ['Occupational Safety and Health Act 1994 (as amended in 2022)'], emp: ['Employment Act 1955'], harass: ['Anti-Sexual Harassment Act 2022', 'Employment Act 1955 (Part XVA, sexual harassment)'], ms: ['Anti-Trafficking in Persons and Anti-Smuggling of Migrants Act 2007'], insider: ['Capital Markets and Services Act 2007 (insider trading)'], gov: ['Companies Act 2016', 'Malaysian Code on Corporate Governance 2021'], listing: ['Bursa Malaysia Listing Requirements'], env: ['Environmental Quality Act 1974'], comp: ['Competition Act 2010'] },
  AU: { consumer: ['Australian Consumer Law (Competition and Consumer Act 2010 (Cth), Schedule 2)'], flex: ['Fair Work Act 2009 (Cth) (flexible working arrangements)', 'Paid Parental Leave Act 2010 (Cth)'], export: ['Defence Trade Controls Act 2012 (Cth)', 'Customs Act 1901 (Cth)'], indigenous: ['Native Title Act 1993 (Cth)', 'Aboriginal and Torres Strait Islander Heritage Protection Act 1984 (Cth)'], ai: ['Voluntary AI Safety Standard (2024)', 'Australia\'s AI Ethics Principles'], climrep: ['Corporations Act 2001 (Cth), mandatory climate-related financial disclosures (AASB S2)', 'National Greenhouse and Energy Reporting Act 2007 (Cth)'], aml: ['Anti-Money Laundering and Counter-Terrorism Financing Act 2006 (Cth)'], infosec: ['Cyber Security Act 2024 (Cth)', 'Security of Critical Infrastructure Act 2018 (Cth)'], psych: ['Work Health and Safety Regulations (psychosocial hazards) and the Code of Practice: Managing psychosocial hazards at work'], tax: ['Tax Transparency Code (Board of Taxation)'], abc: ['Criminal Code Act 1995 (Cth), Division 70 (bribery of foreign public officials, including the failure to prevent foreign bribery offence)'], wb: ['Corporations Act 2001 (Cth), Part 9.4AAA (whistleblower protections)', 'ASIC Regulatory Guide 270'], privacy: ['Privacy Act 1988 (Cth) and the Australian Privacy Principles'], hs: ['Work Health and Safety Act 2011 (or the equivalent law in each state and territory)'], emp: ['Fair Work Act 2009 (Cth)'], harass: ['Sex Discrimination Act 1984 (Cth), including the positive duty to prevent sexual harassment', 'Fair Work Act 2009 (Cth)'], ms: ['Modern Slavery Act 2018 (Cth)'], insider: ['Corporations Act 2001 (Cth), Part 7.10 (insider trading)'], gov: ['Corporations Act 2001 (Cth)', 'ASX Corporate Governance Council Principles and Recommendations'], listing: ['ASX Listing Rules'], env: ['the environmental protection laws of each state and territory', 'Environment Protection and Biodiversity Conservation Act 1999 (Cth)'], comp: ['Competition and Consumer Act 2010 (Cth)'] },
  SG: { energy: ['Energy Conservation Act 2012'], consumer: ['Consumer Protection (Fair Trading) Act 2003'], flex: ['Tripartite Guidelines on Flexible Work Arrangement Requests (2024)'], export: ['Strategic Goods (Control) Act 2002'], ai: ['Model AI Governance Framework (2nd edition, 2020)', 'Model AI Governance Framework for Generative AI (2024)'], climrep: ['SGX Listing Rules 711A and 711B (climate-related disclosures)', 'Carbon Pricing Act 2018'], aml: ['Corruption, Drug Trafficking and Other Serious Crimes (Confiscation of Benefits) Act 1992'], infosec: ['Cybersecurity Act 2018'], abc: ['Prevention of Corruption Act 1960'], privacy: ['Personal Data Protection Act 2012'], hs: ['Workplace Safety and Health Act 2006'], emp: ['Employment Act 1968'], insider: ['Securities and Futures Act 2001 (insider trading)'], gov: ['Companies Act 1967', 'Code of Corporate Governance 2018'], listing: ['SGX Listing Rules'], comp: ['Competition Act 2004'] },
  GB: { consumer: ['Digital Markets, Competition and Consumers Act 2024', 'General Product Safety Regulations 2005'], flex: ['Employment Relations (Flexible Working) Act 2023'], export: ['Export Control Act 2002 and the Export Control Order 2008'], climrep: ['Companies (Strategic Report) (Climate-related Financial Disclosure) Regulations 2022'], aml: ['Proceeds of Crime Act 2002', 'Money Laundering, Terrorist Financing and Transfer of Funds Regulations 2017', 'Sanctions and Anti-Money Laundering Act 2018'], fraud: ['Economic Crime and Corporate Transparency Act 2023 (failure to prevent fraud)', 'Fraud Act 2006'], tax: ['Finance Act 2016, Schedule 19 (published tax strategy)'], abc: ['Bribery Act 2010, including section 7 (failure to prevent bribery)'], wb: ['Public Interest Disclosure Act 1998'], privacy: ['UK General Data Protection Regulation and the Data Protection Act 2018'], hs: ['Health and Safety at Work etc. Act 1974'], emp: ['Employment Rights Act 1996'], harass: ['Equality Act 2010'], ms: ['Modern Slavery Act 2015'], insider: ['UK Market Abuse Regulation'], gov: ['Companies Act 2006', 'UK Corporate Governance Code'], listing: ['the FCA\'s UK Listing Rules'], comp: ['Competition Act 1998'], fraud: ['Economic Crime and Corporate Transparency Act 2023 (failure to prevent fraud)'] },
  US: { export: ['Export Administration Regulations (EAR)', 'International Traffic in Arms Regulations (ITAR)'], sourcing: ['Dodd-Frank Act, section 1502 (conflict minerals)'], aml: ['Bank Secrecy Act', 'OFAC sanctions regulations'], abc: ['Foreign Corrupt Practices Act of 1977'], wb: ['Sarbanes-Oxley Act of 2002 (section 806)', 'Dodd-Frank Wall Street Reform and Consumer Protection Act (SEC whistleblower program)'], insider: ['Securities Exchange Act of 1934 and SEC Rule 10b-5'], hs: ['Occupational Safety and Health Act of 1970'], harass: ['Title VII of the Civil Rights Act of 1964'], comp: ['Sherman Act'] },
  ID: { abc: ['Law No. 31 of 1999 on the Eradication of Corruption, as amended by Law No. 20 of 2001'], privacy: ['Law No. 27 of 2022 on Personal Data Protection'], gov: ['Law No. 40 of 2007 on Limited Liability Companies'] },
  KE: { abc: ['Anti-Bribery Act 2016'], privacy: ['Data Protection Act 2019'], wb: ['[to confirm: whistleblower protection that applies]'] },
  AE: { privacy: ['Federal Decree-Law No. 45 of 2021 on the Protection of Personal Data'] },
  SA: { privacy: ['Personal Data Protection Law (Royal Decree M/19 of 2021)'] }
};
const EU_LAWS = { sourcing: ['Conflict Minerals Regulation (EU) 2017/821'], consumer: ['General Product Safety Regulation (EU) 2023/988', 'Unfair Commercial Practices Directive 2005/29/EC'], flex: ['Work-Life Balance Directive (EU) 2019/1158'], export: ['Dual-Use Regulation (EU) 2021/821'], energy: ['Energy Efficiency Directive (EU) 2023/1791'], ai: ['Artificial Intelligence Act (Regulation (EU) 2024/1689)'], climrep: ['Corporate Sustainability Reporting Directive (EU) 2022/2464 and ESRS E1'], aml: ['Anti-Money Laundering Regulation (EU) 2024/1624'], infosec: ['NIS 2 Directive (EU) 2022/2555'], nature: ['Deforestation Regulation (EU) 2023/1115'], wb: ['Directive (EU) 2019/1937 on the protection of persons who report breaches of Union law (and the national law that transposes it)'], privacy: ['General Data Protection Regulation (EU) 2016/679'], insider: ['Market Abuse Regulation (EU) No 596/2014'] };
const EU = new Set(['AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE']);
// the international frameworks every policy may refer to
const INTL = { safeguard: ['UN Convention on the Rights of the Child', 'Keeping Children Safe international child safeguarding standards'], indigenous: ['UN Declaration on the Rights of Indigenous Peoples', 'ILO Indigenous and Tribal Peoples Convention, 1989 (No. 169)', 'IFC Performance Standard 7'], energy: ['ISO 50001:2018 (energy management systems)'], quality: ['ISO 9001:2015 (quality management systems)'], sourcing: ['OECD Due Diligence Guidance for Responsible Supply Chains of Minerals from Conflict-Affected and High-Risk Areas'], consumer: ['ICC Advertising and Marketing Communications Code', 'UN Guidelines for Consumer Protection'], flex: ['ILO Maternity Protection Convention, 2000 (No. 183)', 'ILO Workers with Family Responsibilities Convention, 1981 (No. 156)'], export: ['Wassenaar Arrangement', 'UN Security Council sanctions'], ai: ['ISO/IEC 42001:2023 (AI management systems)', 'ISO/IEC 23894:2023 (AI risk management)', 'NIST AI Risk Management Framework 1.0', 'OECD AI Principles'], infosec: ['ISO/IEC 27001:2022 and ISO/IEC 27002:2022', 'NIST Cybersecurity Framework 2.0'], transition: ['IFRS S2 (transition plans)', 'Transition Plan Taskforce Disclosure Framework', 'GHG Protocol Corporate Standard', 'SBTi Corporate Net-Zero Standard'], bcp: ['ISO 22301:2019 (business continuity management)'], aml: ['FATF Recommendations'], tax: ['GRI 207: Tax', 'OECD Guidelines for Multinational Enterprises, Chapter XI (Taxation)'], records: ['ISO 15489-1:2016 (records management)'], psych: ['ISO 45003:2021 (psychological health and safety at work)'], stake: ['UN Guiding Principles, Principle 31 (effective grievance mechanisms)', 'AA1000 Stakeholder Engagement Standard'], nature: ['TNFD Recommendations', 'Kunming-Montreal Global Biodiversity Framework'], fraud: ['ISO 37301 (compliance management systems)'], abc: ['UN Convention against Corruption', 'ISO 37001 (anti-bribery management systems)'], ms: ['UN Guiding Principles on Business and Human Rights', 'ILO Declaration on Fundamental Principles and Rights at Work'], wb: ['ISO 37002 (whistleblowing management systems)'], hs: ['ISO 45001'], env: ['ISO 14001'], privacy: ['ISO/IEC 27701'], gov: ['OECD Guidelines for Multinational Enterprises on Responsible Business Conduct'] };

export function lawsFor(iso, kinds) {
  const L = LAWS[iso] || {}, out = { national: [], international: [] }, K = new Set(kinds || []);
  K.forEach((k) => { (L[k] || []).forEach((t) => out.national.push(t)); if (EU.has(iso)) (EU_LAWS[k] || []).forEach((t) => out.national.push(t)); (INTL[k] || []).forEach((t) => out.international.push(t)); });
  out.national = [...new Set(out.national)]; out.international = [...new Set(out.international)]; return out;
}

const str = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, n);
const arr = (v, n) => (Array.isArray(v) ? v.slice(0, n) : []);
const STATUS = ['Draft', 'Under legal review', 'Approved', 'Superseded'];

// what the organisation's data says about each policy: 'yes' (it has one), 'no' (it does not), '' (the data does not say)
export function onRecord(e) {
  const out = {};
  POLICIES.forEach((p) => { if (!p.field) { out[p.id] = ''; return; } const v = String(((e || {})[p.field[0]] || {})[p.field[1]] || '').trim();
    out[p.id] = /^(yes|formal|integrated|formal and published)$/i.test(v) ? 'yes' : /^(no|none)$/i.test(v) ? 'no' : /^(partly|basic)$/i.test(v) ? 'partly' : ''; });
  return out;
}

async function store(id) { return (await kv.get('esgpol:' + id).catch(() => null)) || { list: [] }; }
const brief = (p) => ({ id: p.id, type: p.type, title: p.title, version: p.version, status: p.status, lang: p.lang, at: p.at, by: p.by, approvedBy: p.approvedBy, approvedOn: p.approvedOn, reviewOn: p.reviewOn, owner: p.owner, words: p.words,
  source: p.source || 'champ', file: p.file || '', score: p.review ? p.review.score : null, reviewedAt: p.review ? p.review.at : 0 });
export async function list(eid) { const s = await store(eid); return s.list.map(brief); }
export async function getOne(eid, pid) { const s = await store(eid); return s.list.find((p) => p.id === pid) || null; }

// the metadata (status, approval, owner) and edited text of one policy
export async function save(eid, pid, patch, by) {
  let saved = null;
  await kv.update('esgpol:' + eid, (cur) => { const s = cur || { list: [] }, p = s.list.find((x) => x.id === pid); if (!p) return s;
    if (patch.status && STATUS.includes(patch.status)) p.status = patch.status;
    ['owner', 'approvedBy'].forEach((k) => { if (patch[k] != null) p[k] = str(patch[k], 120); });
    ['approvedOn', 'reviewOn'].forEach((k) => { if (patch[k] != null) p[k] = /^\d{4}-\d{2}-\d{2}$/.test(String(patch[k])) ? String(patch[k]) : ''; });
    if (patch.version != null) p.version = str(patch.version, 12) || p.version;
    if (Array.isArray(patch.sections)) p.sections = cleanSections(patch.sections);
    if (Array.isArray(patch.defs)) p.defs = cleanDefs(patch.defs);
    if (patch.purpose != null) p.purpose = str(patch.purpose, 1500);
    p.words = wordsOf(p); p.edited = Date.now(); p.editedBy = str(by, 60); saved = brief(p); return s; });
  return saved;
}
export async function remove(eid, pid) { await kv.update('esgpol:' + eid, (cur) => { const s = cur || { list: [] }; s.list = s.list.filter((x) => x.id !== pid); return s; }); return { ok: true }; }

const cleanSections = (S) => arr(S, 60).map((x) => ({ h: str(x && x.h, 160), clauses: arr(x && x.clauses, 80).map((c) => str(c, 2400)).filter(Boolean) })).filter((x) => x.h && x.clauses.length);
const cleanDefs = (D) => arr(D, 40).map((d) => ({ term: str(d && d.term, 80), meaning: str(d && d.meaning, 600) })).filter((d) => d.term && d.meaning);
const wordsOf = (p) => [p.purpose].concat((p.defs || []).map((d) => d.term + ' ' + d.meaning), (p.sections || []).flatMap((s) => [s.h].concat(s.clauses))).join(' ').split(/\s+/).filter(Boolean).length;

const LANGS = { en: 'English', ms: 'Bahasa Malaysia', id: 'Bahasa Indonesia', zh: 'Simplified Chinese', ta: 'Tamil', ar: 'Arabic', fr: 'French', de: 'German', es: 'Spanish', pt: 'Portuguese', ja: 'Japanese', ko: 'Korean', th: 'Thai', vi: 'Vietnamese', hi: 'Hindi', fa: 'Persian', ur: 'Urdu', sw: 'Swahili', rw: 'Kinyarwanda' };

// ✨ write one policy for the organisation (the background job calls this)
export async function write(e, facts, { type, lang, iso, by }) {
  const P = POLICIES.find((p) => p.id === type); if (!P) return { error: 'Unknown policy' };
  if (!llmSetup()) return { error: 'AI is not set up yet: add LLM_API_KEY (DeepSeek) in Netlify.' };
  try { await checkLimit(); } catch (err) { return { error: err.message }; }
  const o = e.org || {}, laws = lawsFor(iso, P.laws), L = LANGS[lang] ? lang : 'en';
  const sys = 'You are a senior corporate governance and compliance lawyer who drafts company policies. Draft the ' + P.title + ' of the organisation described, ready for its board to review and approve. ' +
    'STYLE: a formal policy in modern plain-English legal drafting, as listed companies publish them: numbered sections and clauses, short sentences, defined terms with initial capitals used consistently, "must" for obligations and "may" for permissions (never "shall"), the organisation as "the Company" (or "the Group" if it has subsidiaries), no marketing language, no emojis. ' +
    'TAILOR it to the organisation: its name, country, sector, size, structure and what the data shows it already has (committees, channels, training, certifications). Write in proportion to its size: a small company gets a shorter, practical policy without board committees it does not have. ' +
    'NEVER INVENT FACTS: no names of people, committees, hotlines, e-mail addresses, amounts or dates that are not in the data. Where the policy needs one, write a placeholder in square brackets saying what to fill in, e.g. [Name and contact details of the Whistleblowing Officer] or [amount, e.g. MYR 500]. ' +
    'LAWS: cite only laws and frameworks from the list given (never another statute, section number or case). If the list is empty, refer to "the laws that apply to the Company" and add one clause saying the Company will confirm the specific legal requirements with its legal adviser. Never quote a law. ' +
    'Cover at least: purpose; scope (who and what it applies to); definitions; the policy statement; the substance listed under "covers"; roles and responsibilities; how to raise concerns or report breaches; consequences of breach; training and communication; records; monitoring and review (at least every two years, or sooner when the law changes). ' +
    'Write the whole policy in ' + LANGS[L] + ' (keep the names of laws, standards and organisations as they are officially written). Return JSON only.';
  const user = { task: 'Return {"title":"","purpose":"one paragraph","defs":[{"term":"","meaning":""}],"sections":[{"h":"section heading","clauses":["one clause per item, without its number"]}]}. 8 to 14 sections; 1,500 to 3,000 words in all (less for a micro or small company). Put Purpose, Scope and Definitions first and Review last; do not number anything yourself.',
    policy: { title: P.title, covers: P.covers }, organisation: facts, laws_you_may_cite: laws, already_on_record: onRecord(e)[P.id] || 'unknown' };
  const r = await llmJson([{ role: 'system', content: sys }, { role: 'user', content: JSON.stringify(user) }], { maxTokens: 7000, timeoutMs: 300000, temperature: 0.2 }).catch((err) => ({ error: err.message }));
  if (r.error) return { error: r.error };
  await usage(1, r.used || 0);
  const d = r.data || {}, sections = cleanSections(d.sections), defs = cleanDefs(d.defs);
  if (sections.length < 4) return { error: 'The AI did not write a full policy. Try again.' };
  const s0 = await store(e.id), prev = s0.list.filter((x) => x.type === P.id), ver = prev.length ? (Math.max(...prev.map((x) => parseFloat(x.version) || 1)) + 0.1).toFixed(1) : '1.0';
  const pol = { id: P.id + '-' + Date.now().toString(36), type: P.id, title: cleanTitle(d.title, o.name) || P.title, purpose: str(d.purpose, 1500), defs, sections, lang: L, version: ver, status: 'Draft', owner: '', approvedBy: '', approvedOn: '', reviewOn: '',
    org: str(o.name, 160), laws, at: Date.now(), by: str(by, 60), tokens: r.used || 0 };
  pol.words = wordsOf(pol);
  await kv.update('esgpol:' + e.id, (cur) => { const s = cur || { list: [] }; s.list.push(pol); if (s.list.length > 120) s.list = s.list.slice(-120); return s; });
  return { policy: pol, tokens: r.used || 0 };
}

// ✅ an approved policy answers its question in the report: the Code of Conduct approved → "Code of conduct published: Yes" (Ethics and risk).
// Certification fields (ISO 27001, ISO 9001) are left alone: a policy is not a certificate.
const YES_RE = /^(yes|formal and published|formal|integrated)$/i;
// the policy's own name only: the AI often appends the company and its registration number ("Code of Conduct — X Sdn Bhd (Registration No. ...)"),
// which the cover already shows in small type
export function cleanTitle(t, org) {
  let x = str(t, 160).replace(/\s*\((?:company\s+)?(?:registration|reg\.?|company)\s*(?:no\.?|number)?[^)]*\)/ig, '').trim();
  const o = String(org || '').trim().toLowerCase(), first = o.split(/\s+/)[0] || '';
  const m = x.match(/^(.*?)\s+[—–-]\s+(.+)$/) || x.match(/^(.*?)\s*[:|]\s+(.+)$/);
  if (m && first && m[2].toLowerCase().includes(first)) x = m[1];
  return x.replace(/\s+(?:of|for)\s+$/i, '').trim();
}
export function approvedPatch(e, type, sections) {
  const P = POLICIES.find((p) => p.id === type); if (!P || !P.field || P.field[0] === 'certs') return null;
  const [sec, key] = P.field, S = (sections || []).find((x) => x.id === sec), f = S && S.fields.find((x) => x[0] === key); if (!f) return null;
  const yes = Array.isArray(f[3]) ? f[3].find((o) => YES_RE.test(o)) : 'Yes'; if (!yes) return null;
  const cur = String(((e || {})[sec] || {})[key] || '').trim(); if (cur === yes) return null;
  return { sec, key, value: yes, label: f[1], patch: { [sec]: { ...((e || {})[sec] || {}), [key]: yes } } };
}

// ⬆ an existing policy uploaded: kept in the organisation's own words, split into its sections and clauses (headings found from the
// numbering and short title lines), versioned with Champ's drafts, then reviewed against good practice
export function splitText(text) {
  const lines = String(text || '').replace(/\r/g, '').replace(/\[page \d+\]\n?/g, '').split('\n').map((l) => l.replace(/\s+/g, ' ').trim());
  const isHead = (l) => l.length > 2 && l.length < 90 && !/[.;:,]$/.test(l) && (/^(\d{1,2}(\.\d{1,2})?\.?|[IVX]{1,4}\.|section \d+|part \d+)\s+\S/i.test(l) || (/^[A-Z][A-Z0-9 ,&'()\/-]{3,}$/.test(l)) || (l.split(' ').length <= 7 && /^[A-Z]/.test(l) && !/\b(is|are|must|will|may|should|the company)\b/i.test(l)));
  const secs = []; let cur = null, para = [];
  const flush = () => { if (para.length) { const t = para.join(' ').trim(); if (t) { if (!cur) { cur = { h: 'Policy', clauses: [] }; secs.push(cur); } cur.clauses.push(t.replace(/^(\d{1,2}(\.\d{1,3}){1,2}|\([a-z]\)|[•▪●\-–])\s+/, '').slice(0, 2400)); } para = []; } };
  lines.forEach((l) => { if (!l) { flush(); return; } if (isHead(l)) { flush(); cur = { h: l.replace(/^(\d{1,2}(\.\d{1,2})?\.?|[IVX]{1,4}\.)\s+/, '').slice(0, 160), clauses: [] }; secs.push(cur); return; }
    if (/^(\d{1,2}(\.\d{1,3}){1,2}|\([a-z]\)|[•▪●\-–])\s+/.test(l)) flush(); para.push(l); });
  flush();
  const out = secs.filter((x) => x.clauses.length).slice(0, 60); return out.length ? out : [{ h: 'Policy', clauses: [String(text || '').slice(0, 2400)] }];
}
export async function upload(e, { type, text, file, version, status, approvedOn, approvedBy, by }) {
  const P = POLICIES.find((p) => p.id === type); if (!P) return { error: 'Unknown policy' };
  text = String(text || '').slice(0, 120000); if (text.replace(/\s/g, '').length < 200) return { error: 'The file has too little text to read. If it is a scanned PDF, save it as a Word file or a PDF with text, then upload it again.' };
  const sections = splitText(text).map((x) => ({ h: str(x.h, 160), clauses: x.clauses.slice(0, 80).map((c) => str(c, 2400)).filter(Boolean) })).filter((x) => x.h && x.clauses.length), o = e.org || {};   // every section kept (Champ's own drafts are capped at 30)
  const s0 = await store(e.id), prev = s0.list.filter((x) => x.type === P.id), ver = str(version, 12) || (prev.length ? (Math.max(...prev.map((x) => parseFloat(x.version) || 1)) + 0.1).toFixed(1) : '1.0');
  const pol = { id: P.id + '-' + Date.now().toString(36), type: P.id, title: P.title, purpose: '', defs: [], sections, lang: 'en', version: ver, status: STATUS.includes(status) ? status : 'Draft', owner: '', approvedBy: str(approvedBy, 120), approvedOn: /^\d{4}-\d{2}-\d{2}$/.test(String(approvedOn || '')) ? approvedOn : '', reviewOn: '',
    org: str(o.name, 160), laws: { national: [], international: [] }, at: Date.now(), by: str(by, 60), source: 'uploaded', file: str(file, 160), tokens: 0 };
  pol.words = wordsOf(pol);
  await kv.update('esgpol:' + e.id, (cur) => { const s = cur || { list: [] }; s.list.push(pol); if (s.list.length > 120) s.list = s.list.slice(-120); return s; });
  return { policy: pol };
}
// 🔎 a policy (uploaded or Champ's) reviewed against good practice: what it covers well, what is missing or weak (with a clause to
// add), laws it should mention from Champ's checked list, and a score out of 100. Nothing in the policy text is changed.
export async function review(e, facts, { pid, iso, by }) {
  const s0 = await store(e.id), p = s0.list.find((x) => x.id === pid); if (!p) return { error: 'That policy was not found' };
  const P = POLICIES.find((x) => x.id === p.type); if (!P) return { error: 'Unknown policy' };
  if (!llmSetup()) return { error: 'AI is not set up yet: add LLM_API_KEY (DeepSeek) in Netlify.' };
  try { await checkLimit(); } catch (err) { return { error: err.message }; }
  const laws = lawsFor(iso, P.laws), body = [p.purpose, ...(p.defs || []).map((d) => d.term + ': ' + d.meaning), ...(p.sections || []).map((s, i) => (i + 1) + '. ' + s.h + '\n' + s.clauses.join('\n'))].filter(Boolean).join('\n\n').slice(0, 45000);
  const sys = 'You are a senior governance and compliance lawyer reviewing a company\'s existing ' + P.title + ' against good practice for an organisation of its country, sector and size. Be fair and specific: credit what it does well, and name what is missing, weak or out of date. ' +
    'Judge against: the substance under "covers"; the usual elements of a good policy (purpose, scope, definitions, the policy statement, roles and responsibilities, how to report or raise concerns, protection where relevant, consequences, training and communication, records, monitoring and review dates, approval and ownership); and the laws listed. ' +
    'Cite laws only from the list given; never invent a law, section, case, name, amount or date. A suggested clause is written in formal plain-English policy style for the company to adapt, with [bracketed] placeholders for any detail it must supply. Return JSON only.';
  const user = { task: 'Return {"score":0-100,"verdict":"two sentences","strengths":["what it does well, under 160 characters each"],"gaps":[{"item":"what is missing or weak","why":"why it matters, under 200 characters","severity":"High|Medium|Low","suggest":"a clause to add, under 450 characters"}],"laws":["laws from the list that the policy should mention but does not"],"reviewBy":"when it should next be reviewed, e.g. within 12 months"}. 3 to 6 strengths, up to 10 gaps, most important first.',
    policy: { title: P.title, covers: P.covers, version: p.version, status: p.status, approvedOn: p.approvedOn || '' }, text: body, organisation: facts, laws_to_check: laws };
  const r = await llmJson([{ role: 'system', content: sys }, { role: 'user', content: JSON.stringify(user) }], { maxTokens: 4000, timeoutMs: 240000, temperature: 0.1 }).catch((err) => ({ error: err.message }));
  if (r.error) return { error: r.error };
  await usage(1, r.used || 0);
  const d = r.data || {}, SEV = ['High', 'Medium', 'Low'], allLaws = [...laws.national, ...laws.international];
  const rev = { score: Math.max(0, Math.min(100, Math.round(Number(d.score) || 0))), verdict: str(d.verdict, 500), strengths: (Array.isArray(d.strengths) ? d.strengths : []).slice(0, 8).map((x) => str(x, 220)).filter(Boolean),
    gaps: (Array.isArray(d.gaps) ? d.gaps : []).slice(0, 12).map((g) => ({ item: str(g && g.item, 200), why: str(g && g.why, 260), severity: SEV.includes(g && g.severity) ? g.severity : 'Medium', suggest: str(g && g.suggest, 600) })).filter((g) => g.item),
    laws: (Array.isArray(d.laws) ? d.laws : []).map((x) => str(x, 200)).filter((x) => allLaws.some((l) => l.toLowerCase().includes(x.toLowerCase().slice(0, 25)) || x.toLowerCase().includes(l.toLowerCase().slice(0, 25)))).slice(0, 8),
    reviewBy: str(d.reviewBy, 80), at: Date.now(), by: str(by, 60), tokens: r.used || 0 };
  if (!rev.verdict && !rev.gaps.length && !rev.strengths.length) return { error: 'The AI did not write a review. Try again.' };
  await kv.update('esgpol:' + e.id, (cur) => { const s = cur || { list: [] }, x = s.list.find((y) => y.id === pid); if (x) x.review = rev; return s; });
  return { review: rev, policy: brief({ ...p, review: rev }) };
}

// ✨ the policy amended from its review: the gaps the user ticked become specific edits (add a clause after a clause, or replace one),
// applied here so every other word of the policy stays exactly as it was; saved as a new draft version that lists what changed
const bump = (v) => { const n = parseFloat(v); return isFinite(n) ? (Math.round((n + 0.1) * 10) / 10).toFixed(1) : '1.1'; };
export function applyEdits(sections, edits) {   // clause numbers in the edits are the policy's original numbers, however many clauses are added before them
  const S = (sections || []).map((s) => ({ h: s.h, items: s.clauses.map((t, o) => ({ t, o })), ...(s.defs ? { defs: s.defs } : {}) })), log = [];
  (Array.isArray(edits) ? edits : []).slice(0, 30).forEach((x) => { if (!x || typeof x !== 'object') return;
    const t = str(x.text, 2400), gap = str(x.gap, 200); if (!t) return;
    let si = Number.isInteger(x.section) && x.section > 0 && x.section <= sections.length ? x.section - 1 : -1;
    if (si < 0) { const h = str(x.newSection || x.heading, 160) || 'Additional provisions'; si = S.findIndex((q) => q.h.toLowerCase() === h.toLowerCase()); if (si < 0) { S.push({ h, items: [], fresh: true }); si = S.length - 1; } }
    const sec = S[si], ci = Number.isInteger(x.clause) ? x.clause - 1 : -1, pos = sec.items.findIndex((it) => it.o === ci);
    if (x.op === 'replace' && pos >= 0) { const it = sec.items[pos]; if (it.t === t || it.was != null) return; it.was = it.t; it.t = t; it.gap = gap; return; }
    if (sec.items.some((it) => it.t === t)) return;
    let at = ci < 0 ? 0 : pos >= 0 ? pos + 1 : sec.items.length; while (at < sec.items.length && sec.items[at].add) at++;   // after earlier additions at the same place
    sec.items.splice(at, 0, { t, add: true, gap }); });
  const changes = [], out = S.map((q, i) => { if (q.fresh) changes.push({ kind: 'section', where: (i + 1) + '. ' + q.h, text: q.h, gap: '' });
    q.items.forEach((it, j) => { if (it.add) changes.push({ kind: 'added', where: (i + 1) + '.' + (j + 1), text: it.t, gap: it.gap }); else if (it.was != null) changes.push({ kind: 'amended', where: (i + 1) + '.' + (j + 1), text: it.t, was: it.was, gap: it.gap }); });
    return { h: q.h, clauses: q.items.map((it) => it.t), ...(q.defs ? { defs: q.defs } : {}) }; }).filter((q) => q.clauses.length || q.defs);
  return { sections: out, changes };
}
export async function amend(e, facts, { pid, gaps, by }) {
  const s0 = await store(e.id), p = s0.list.find((x) => x.id === pid); if (!p) return { error: 'That policy was not found' };
  const R = p.review; if (!R || !(R.gaps || []).length) return { error: 'Review the policy first: there are no gaps to amend it with.' };
  const pick = (Array.isArray(gaps) ? gaps : []).map(Number).filter((i) => Number.isInteger(i) && R.gaps[i]).slice(0, 12); if (!pick.length) return { error: 'Tick at least one gap to amend the policy with.' };
  if (!llmSetup()) return { error: 'AI is not set up yet: add LLM_API_KEY (DeepSeek) in Netlify.' };
  try { await checkLimit(); } catch (err) { return { error: err.message }; }
  const P = POLICIES.find((x) => x.id === p.type) || { title: p.title };
  const sys = 'You are a senior governance and compliance lawyer amending a company\'s existing ' + P.title + ' to close the gaps a good-practice review found. Do NOT rewrite the policy. Return only the specific edits that close each gap: add a new clause after an existing clause, add a clause in a new section, or replace one existing clause only where that clause itself is wrong or incomplete. ' +
    'Write each clause in the same voice, tense and defined terms as the policy (keep its capitalised terms, e.g. "the Company"), formal plain English, with [bracketed] placeholders for any detail the company must supply. Never invent laws, names, amounts or dates. Sections and clauses are numbered from 1. Return JSON only.';
  const user = { task: 'Return {"edits":[{"op":"add|replace","section":<section number, or 0 for a new section>,"clause":<for add: the clause number to add after (0 = at the start); for replace: the clause to replace>,"newSection":"heading, only when section is 0","text":"the clause","gap":"the gap it closes, short"}]}. One to three edits per gap; put each clause where it belongs in the policy\'s own structure.',
    policy: (p.sections || []).map((s, i) => ({ section: i + 1, heading: s.h, clauses: s.clauses.map((c, j) => ({ clause: j + 1, text: String(c).slice(0, 900) })) })),
    gaps: pick.map((i) => ({ item: R.gaps[i].item, why: R.gaps[i].why, severity: R.gaps[i].severity, suggested_clause: R.gaps[i].suggest })), organisation: facts };
  const r = await llmJson([{ role: 'system', content: sys }, { role: 'user', content: JSON.stringify(user) }], { maxTokens: 4000, timeoutMs: 240000, temperature: 0.1 }).catch((err) => ({ error: err.message }));
  if (r.error) return { error: r.error };
  await usage(1, r.used || 0);
  const ed = (r.data || {}).edits, A = applyEdits(p.sections, ed);
  if (!A.changes.length) return { error: 'The AI did not return any edits. Try again.' };
  const pol = { ...p, id: p.type + '-' + Date.now().toString(36), sections: A.sections, version: bump(p.version), status: 'Draft', approvedBy: '', approvedOn: '', at: Date.now(), by: str(by, 60), review: null, amendedFrom: { id: p.id, version: p.version }, changes: A.changes.slice(0, 40), tokens: r.used || 0 };
  pol.words = wordsOf(pol);
  await kv.update('esgpol:' + e.id, (cur) => { const s = cur || { list: [] }; s.list.push(pol); if (s.list.length > 120) s.list = s.list.slice(-120); return s; });
  return { policy: pol, changes: A.changes };
}
