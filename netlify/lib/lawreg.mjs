/* GKH Project Champ: the legal register of an ESG report.
   For each disclosure topic, the laws that apply in each country the organisation operates in (the main country of operation,
   and the countries named in its entities and sites), beside the international instruments (ILO, UN, OECD) that set the standard.
   The national laws come from Champ's library (checked December 2026) for the countries GKH works in most; for other countries,
   and for the line on how each topic applies to this organisation, the AI drafts them. AI entries are marked for legal review
   until someone ticks that legal counsel has checked them. A summary to prompt a check, not legal advice. */
import { COUNTRIES, countryOf, INDIGENOUS } from './countries.mjs';
import { EU_ISO } from './eutax.mjs';

// [id, topic, the report chapter where it is reported, international instruments]
export const TOPICS = [
  ['forced', 'Forced labour, modern slavery and human trafficking', 'Human rights and Indigenous peoples', ['ILO Forced Labour Convention, 1930 (No. 29) and its 2014 Protocol', 'ILO Abolition of Forced Labour Convention, 1957 (No. 105)', 'UN Protocol to Prevent, Suppress and Punish Trafficking in Persons (Palermo Protocol, 2000)']],
  ['child', 'Child labour', 'Human rights and Indigenous peoples', ['ILO Minimum Age Convention, 1973 (No. 138)', 'ILO Worst Forms of Child Labour Convention, 1999 (No. 182)', 'UN Convention on the Rights of the Child (1989)']],
  ['hr', 'Human rights due diligence', 'Human rights and Indigenous peoples', ['UN Guiding Principles on Business and Human Rights (2011)', 'OECD Guidelines for Multinational Enterprises on Responsible Business Conduct (2023)', 'ILO Declaration on Fundamental Principles and Rights at Work (1998, amended 2022)']],
  ['indig', 'Indigenous peoples and land rights', 'Human rights and Indigenous peoples', ['UN Declaration on the Rights of Indigenous Peoples (UNDRIP, 2007)', 'ILO Indigenous and Tribal Peoples Convention, 1989 (No. 169), where ratified', 'IFC Performance Standard 7 (free, prior and informed consent)']],
  ['labour', 'Working conditions, freedom of association and collective bargaining', 'Our people', ['ILO Freedom of Association and Protection of the Right to Organise Convention, 1948 (No. 87)', 'ILO Right to Organise and Collective Bargaining Convention, 1949 (No. 98)']],
  ['equal', 'Equal pay, non-discrimination and harassment', 'Diversity, equity and inclusion', ['ILO Equal Remuneration Convention, 1951 (No. 100)', 'ILO Discrimination (Employment and Occupation) Convention, 1958 (No. 111)', 'ILO Violence and Harassment Convention, 2019 (No. 190)', 'UN Convention on the Elimination of All Forms of Discrimination against Women (CEDAW, 1979)']],
  ['hs', 'Occupational health and safety', 'Health and safety', ['ILO Occupational Safety and Health Convention, 1981 (No. 155)', 'ILO Promotional Framework for Occupational Safety and Health Convention, 2006 (No. 187)', 'ISO 45001 (occupational health and safety management systems)']],
  ['abc', 'Anti-bribery and corruption', 'Ethics and integrity', ['UN Convention against Corruption (UNCAC, 2003)', 'OECD Anti-Bribery Convention (1997)', 'ISO 37001 (anti-bribery management systems)']],
  ['wb', 'Whistleblower protection', 'Ethics and integrity', ['UN Convention against Corruption, Article 33 (protection of reporting persons)', 'ISO 37002 (whistleblowing management systems)']],
  ['privacy', 'Data privacy and protection', 'Cyber, privacy, tax and remuneration', ['OECD Privacy Guidelines (2013)', 'ISO/IEC 27701 (privacy information management)']],
  ['climate', 'Climate change, emissions and climate disclosure', 'Greenhouse gas emissions', ['UN Framework Convention on Climate Change (1992) and the Paris Agreement (2015)', 'GHG Protocol Corporate Standard', 'IFRS S2 Climate-related Disclosures (ISSB)']],
  ['env', 'Pollution, chemicals, water and waste', 'Water and waste', ['Basel Convention on hazardous wastes (1989)', 'Stockholm Convention on Persistent Organic Pollutants (2001)', 'Minamata Convention on Mercury (2013)', 'ISO 14001 (environmental management systems)']],
  ['biodiv', 'Biodiversity and ecosystems', 'Biodiversity and compliance', ['Convention on Biological Diversity (1992)', 'Kunming-Montreal Global Biodiversity Framework (2022)', 'Ramsar Convention on Wetlands (1971)', 'CITES (1973)']],
  ['competition', 'Fair competition', 'Ethics and integrity', ['OECD Guidelines for Multinational Enterprises, Chapter X (Competition)']],
  ['tax', 'Tax transparency', 'Cyber, privacy, tax and remuneration', ['OECD/G20 BEPS Action 13 (country-by-country reporting)', 'OECD/G20 Pillar Two global minimum tax (GloBE rules)', 'GRI 207: Tax']],
  ['gov', 'Corporate governance and sustainability reporting', 'Governance of sustainability', ['G20/OECD Principles of Corporate Governance (2023)']]
];
export const TOPIC_IDS = TOPICS.map((t) => t[0]);

// Champ's library: the principal laws by country (ISO code); 'EU' applies to every EU member state as well as its own country entry
export const LIBRARY = {
  AU: {
    forced: ['Modern Slavery Act 2018 (Cth)', 'Criminal Code Act 1995 (Cth), Divisions 270 and 271 (slavery, servitude, forced labour and trafficking)'],
    child: ['Fair Work Act 2009 (Cth) and state and territory child employment laws'],
    hr: ['Modern Slavery Act 2018 (Cth) (reporting on risks in operations and supply chains)', 'Australian Human Rights Commission Act 1986 (Cth)'],
    indig: ['Native Title Act 1993 (Cth)', 'Aboriginal and Torres Strait Islander Heritage Protection Act 1984 (Cth)', 'State and territory Aboriginal cultural heritage laws'],
    labour: ['Fair Work Act 2009 (Cth) and the National Employment Standards'],
    equal: ['Sex Discrimination Act 1984 (Cth), including the positive duty to prevent sexual harassment', 'Racial Discrimination Act 1975 (Cth)', 'Disability Discrimination Act 1992 (Cth)', 'Age Discrimination Act 2004 (Cth)', 'Workplace Gender Equality Act 2012 (Cth)'],
    hs: ['Work Health and Safety Act 2011 (Cth) and the harmonised state and territory WHS laws (Victoria: Occupational Health and Safety Act 2004)'],
    abc: ['Criminal Code Act 1995 (Cth), Division 70 (bribery of foreign public officials, including failure to prevent foreign bribery)', 'National Anti-Corruption Commission Act 2022 (Cth)'],
    wb: ['Corporations Act 2001 (Cth), Part 9.4AAA', 'Taxation Administration Act 1953 (Cth), Part IVD'],
    privacy: ['Privacy Act 1988 (Cth) and the Australian Privacy Principles'],
    climate: ['National Greenhouse and Energy Reporting Act 2007 (Cth) and the Safeguard Mechanism', 'Corporations Act 2001 (Cth), mandatory climate-related financial disclosures (AASB S2), phased in from 2025', 'Climate Change Act 2022 (Cth)'],
    env: ['Environment Protection and Biodiversity Conservation Act 1999 (Cth)', 'Recycling and Waste Reduction Act 2020 (Cth)', 'State and territory environment protection Acts'],
    biodiv: ['Environment Protection and Biodiversity Conservation Act 1999 (Cth)'],
    competition: ['Competition and Consumer Act 2010 (Cth)'],
    tax: ['Taxation Administration Act 1953 (Cth) (country-by-country reporting)', 'Tax Transparency Code (voluntary, Board of Taxation)'],
    gov: ['Corporations Act 2001 (Cth)', 'ASX Corporate Governance Principles and Recommendations (listed entities)']
  },
  MY: {
    forced: ['Anti-Trafficking in Persons and Anti-Smuggling of Migrants Act 2007 (ATIPSOM)', 'Employment Act 1955, section 90B (forced labour)'],
    child: ['Children and Young Persons (Employment) Act 1966'],
    hr: ['Human Rights Commission of Malaysia Act 1999 (SUHAKAM)', 'National Action Plan on Business and Human Rights'],
    indig: ['Aboriginal Peoples Act 1954 (Orang Asli)', 'Sarawak Land Code and Sabah Land Ordinance (native customary rights)'],
    labour: ['Employment Act 1955', 'Industrial Relations Act 1967', 'Trade Unions Act 1959', 'Sabah Labour Ordinance and Sarawak Labour Ordinance'],
    equal: ['Federal Constitution, Article 8 (equality)', 'Employment Act 1955, section 69F (discrimination in employment)', 'Anti-Sexual Harassment Act 2022'],
    hs: ['Occupational Safety and Health Act 1994, as amended in 2022', 'Factories and Machinery Act 1967'],
    abc: ['Malaysian Anti-Corruption Commission Act 2009, including section 17A (corporate liability) and the Guidelines on Adequate Procedures'],
    wb: ['Whistleblower Protection Act 2010'],
    privacy: ['Personal Data Protection Act 2010, as amended in 2024'],
    climate: ['Bursa Malaysia Listing Requirements (sustainability statement and climate-related disclosures)', 'National Sustainability Reporting Framework (NSRF)', 'Energy Efficiency and Conservation Act 2024'],
    env: ['Environmental Quality Act 1974 and the Environmental Quality (Scheduled Wastes) Regulations 2005', 'Solid Waste and Public Cleansing Management Act 2007'],
    biodiv: ['Wildlife Conservation Act 2010', 'National Forestry Act 1984', 'Access to Biological Resources and Benefit Sharing Act 2017'],
    competition: ['Competition Act 2010'],
    tax: ['Income Tax Act 1967 (including country-by-country reporting)'],
    gov: ['Companies Act 2016', 'Malaysian Code on Corporate Governance 2021 (listed companies)']
  },
  SG: {
    forced: ['Prevention of Human Trafficking Act 2014', 'Employment of Foreign Manpower Act 1990'],
    child: ['Employment Act 1968 and the Employment (Children and Young Persons) Regulations'],
    labour: ['Employment Act 1968', 'Industrial Relations Act 1960', 'Trade Unions Act 1940'],
    equal: ['Workplace Fairness Act 2025', 'Tripartite Guidelines on Fair Employment Practices'],
    hs: ['Workplace Safety and Health Act 2006'],
    abc: ['Prevention of Corruption Act 1960'],
    wb: ['SGX Listing Rules: whistle-blowing policy (listed issuers)'],
    privacy: ['Personal Data Protection Act 2012'],
    climate: ['Carbon Pricing Act 2018', 'SGX Listing Rules 711A and 711B (sustainability reporting and climate-related disclosures)'],
    env: ['Environmental Protection and Management Act 1999', 'Resource Sustainability Act 2019', 'Environmental Public Health Act 1987'],
    biodiv: ['Parks and Trees Act 2005', 'Wildlife Act 1965'],
    competition: ['Competition Act 2004'],
    tax: ['Income Tax Act 1947'],
    gov: ['Companies Act 1967', 'Code of Corporate Governance 2018 (listed companies)']
  },
  GB: {
    forced: ['Modern Slavery Act 2015'], child: ['Children and Young Persons Act 1933'], hr: ['Modern Slavery Act 2015, section 54 (transparency in supply chains)', 'Human Rights Act 1998'],
    labour: ['Employment Rights Act 1996', 'Trade Union and Labour Relations (Consolidation) Act 1992'], equal: ['Equality Act 2010 and the gender pay gap reporting regulations'],
    hs: ['Health and Safety at Work etc. Act 1974'], abc: ['Bribery Act 2010, including section 7 (failure to prevent bribery)', 'Economic Crime and Corporate Transparency Act 2023 (failure to prevent fraud)'],
    wb: ['Public Interest Disclosure Act 1998'], privacy: ['UK General Data Protection Regulation and the Data Protection Act 2018'],
    climate: ['Climate Change Act 2008', 'Streamlined Energy and Carbon Reporting (SECR) regulations', 'Companies (Strategic Report) (Climate-related Financial Disclosure) Regulations 2022', 'UK Emissions Trading Scheme'],
    env: ['Environmental Protection Act 1990', 'Environment Act 2021'], biodiv: ['Environment Act 2021 (biodiversity net gain)', 'Wildlife and Countryside Act 1981'],
    competition: ['Competition Act 1998'], tax: ['Finance Act 2016, Schedule 19 (published tax strategy)'], gov: ['Companies Act 2006', 'UK Corporate Governance Code 2024 (premium-listed companies)']
  },
  NZ: {
    forced: ['Crimes Act 1961 (slavery and trafficking offences)'], labour: ['Employment Relations Act 2000'], equal: ['Human Rights Act 1993', 'Equal Pay Act 1972'],
    hs: ['Health and Safety at Work Act 2015'], indig: ['Treaty of Waitangi Act 1975', 'Resource Management Act 1991 (Treaty principles)'],
    abc: ['Crimes Act 1961 (bribery and corruption offences)', 'Secret Commissions Act 1910'], wb: ['Protected Disclosures (Protection of Whistleblowers) Act 2022'], privacy: ['Privacy Act 2020'],
    climate: ['Climate Change Response Act 2002 (New Zealand ETS and the zero carbon targets)', 'Financial Markets Conduct Act 2013, Part 7A (climate-related disclosures)'],
    env: ['Resource Management Act 1991', 'Waste Minimisation Act 2008'], competition: ['Commerce Act 1986'], gov: ['Companies Act 1993', 'NZX Corporate Governance Code (listed issuers)']
  },
  ID: {
    forced: ['Law No. 21 of 2007 on the Eradication of the Criminal Act of Trafficking in Persons'], labour: ['Law No. 13 of 2003 on Manpower, as amended', 'Law No. 21 of 2000 on Trade Unions'],
    child: ['Law No. 13 of 2003 on Manpower (employment of children)'], hs: ['Law No. 1 of 1970 on Work Safety'],
    abc: ['Law No. 31 of 1999 on the Eradication of Corruption, as amended by Law No. 20 of 2001'], privacy: ['Law No. 27 of 2022 on Personal Data Protection'],
    climate: ['Presidential Regulation No. 98 of 2021 on carbon pricing', 'OJK Regulation No. 51/POJK.03/2017 on sustainable finance (sustainability reports)'],
    env: ['Law No. 32 of 2009 on Environmental Protection and Management'], biodiv: ['Law No. 5 of 1990 on the Conservation of Living Natural Resources and their Ecosystems, as amended'],
    competition: ['Law No. 5 of 1999 on the Prohibition of Monopolistic Practices and Unfair Business Competition'], gov: ['Law No. 40 of 2007 on Limited Liability Companies']
  },
  US: {
    forced: ['Trafficking Victims Protection Act of 2000', 'Tariff Act of 1930, section 307', 'Uyghur Forced Labor Prevention Act (2021)'], child: ['Fair Labor Standards Act of 1938'],
    labour: ['National Labor Relations Act (1935)', 'Fair Labor Standards Act of 1938'], equal: ['Civil Rights Act of 1964, Title VII', 'Equal Pay Act of 1963'],
    hs: ['Occupational Safety and Health Act of 1970'], abc: ['Foreign Corrupt Practices Act of 1977'], wb: ['Sarbanes-Oxley Act of 2002, section 806', 'Dodd-Frank Act (SEC whistleblower program)'],
    privacy: ['State privacy laws, e.g. the California Consumer Privacy Act as amended by the CPRA'], climate: ['Clean Air Act and the EPA Greenhouse Gas Reporting Program', 'California climate disclosure laws (SB 253 and SB 261)'],
    env: ['Resource Conservation and Recovery Act', 'Clean Water Act', 'CERCLA (Superfund)'], biodiv: ['Endangered Species Act of 1973'], competition: ['Sherman Act (1890) and Clayton Act (1914)'],
    gov: ['Securities Exchange Act of 1934', 'Sarbanes-Oxley Act of 2002']
  },
  AE: {
    forced: ['Federal Law No. 51 of 2006 on Combating Human Trafficking Crimes'], labour: ['Federal Decree-Law No. 33 of 2021 on the Regulation of Labour Relations'],
    abc: ['Federal Decree-Law No. 31 of 2021 (Crimes and Penalties Law), bribery provisions'], privacy: ['Federal Decree-Law No. 45 of 2021 on the Protection of Personal Data'],
    climate: ['Federal Decree-Law No. 11 of 2024 on the Reduction of Climate Change Effects'], env: ['Federal Law No. 24 of 1999 on the Protection and Development of the Environment'],
    competition: ['Federal Decree-Law No. 36 of 2023 on the Regulation of Competition'], gov: ['Federal Decree-Law No. 32 of 2021 on Commercial Companies']
  },
  SA: {
    forced: ['Anti-Trafficking in Persons Law (Royal Decree M/40 of 2009)'], labour: ['Labour Law (Royal Decree M/51 of 2005)'], abc: ['Anti-Bribery Law (Royal Decree M/36 of 1992)'],
    privacy: ['Personal Data Protection Law (Royal Decree M/19 of 2021)'], env: ['Environmental Law (Royal Decree M/165 of 2020)'], competition: ['Competition Law (Royal Decree M/75 of 2019)'],
    gov: ['Companies Law (Royal Decree M/132 of 2022)']
  },
  KE: {
    forced: ['Counter-Trafficking in Persons Act, 2010'], child: ['Children Act, 2022'], labour: ['Employment Act, 2007', 'Labour Relations Act, 2007'], equal: ['Employment Act, 2007, section 5 (discrimination)'],
    hs: ['Occupational Safety and Health Act, 2007'], indig: ['Community Land Act, 2016'], abc: ['Anti-Bribery Act, 2016'], privacy: ['Data Protection Act, 2019'],
    climate: ['Climate Change Act, 2016, as amended in 2023'], env: ['Environmental Management and Co-ordination Act, 1999'], competition: ['Competition Act, 2012'], gov: ['Companies Act, 2015']
  },
  EU: {
    forced: ['Regulation (EU) 2024/3015 prohibiting products made with forced labour (applies from December 2027)'], hr: ['Corporate Sustainability Due Diligence Directive (EU) 2024/1760, as amended'],
    equal: ['Pay Transparency Directive (EU) 2023/970'], hs: ['Framework Directive 89/391/EEC on safety and health at work'], wb: ['Whistleblower Protection Directive (EU) 2019/1937 and the national law that transposes it'],
    privacy: ['General Data Protection Regulation (EU) 2016/679'], climate: ['European Climate Law (Regulation (EU) 2021/1119)', 'EU Emissions Trading System (Directive 2003/87/EC)', 'Carbon Border Adjustment Mechanism (Regulation (EU) 2023/956)', 'Taxonomy Regulation (EU) 2020/852'],
    env: ['Industrial Emissions Directive 2010/75/EU', 'Waste Framework Directive 2008/98/EC', 'REACH Regulation (EC) No 1907/2006'], biodiv: ['Habitats Directive 92/43/EEC', 'Deforestation Regulation (EU) 2023/1115', 'Nature Restoration Regulation (EU) 2024/1991'],
    competition: ['Treaty on the Functioning of the European Union, Articles 101 and 102'], tax: ['Pillar Two Directive (EU) 2022/2523', 'Public country-by-country reporting Directive (EU) 2021/2101'],
    gov: ['Corporate Sustainability Reporting Directive (EU) 2022/2464 and the ESRS']
  },
  DE: { hr: ['Supply Chain Due Diligence Act (Lieferkettensorgfaltspflichtengesetz, LkSG)'] },
  FR: { hr: ['Duty of Vigilance Law (Loi n° 2017-399)'], abc: ['Sapin II Law (Loi n° 2016-1691)'] }
};
export const LIB_CHECKED = 'December 2026';
const EU = new Set(EU_ISO);
export const covered = (iso) => Object.keys(LIBRARY[iso] || {}).length >= 8;   // a country with its own national laws in the library (an EU member with only the EU laws, or Germany and France with one or two, is completed by the AI)

// the countries the organisation operates in: the main country first, then those named in the entities and sites (a country, a short name or an EU city)
const NAME = Object.fromEntries(COUNTRIES.map((c) => [c[1], c[0]]));
const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const CITY_ISO = { hamburg: 'DE', berlin: 'DE', munich: 'DE', frankfurt: 'DE', paris: 'FR', lyon: 'FR', amsterdam: 'NL', rotterdam: 'NL', dublin: 'IE', madrid: 'ES', barcelona: 'ES', milan: 'IT', rome: 'IT', warsaw: 'PL', vienna: 'AT', brussels: 'BE', stockholm: 'SE', copenhagen: 'DK', helsinki: 'FI', lisbon: 'PT', prague: 'CZ', budapest: 'HU', athens: 'GR',
  johor: 'MY', 'kuala lumpur': 'MY', penang: 'MY', sabah: 'MY', sarawak: 'MY', sydney: 'AU', melbourne: 'AU', brisbane: 'AU', perth: 'AU', jakarta: 'ID', dubai: 'AE', 'abu dhabi': 'AE', riyadh: 'SA', jeddah: 'SA', nairobi: 'KE', auckland: 'NZ', wellington: 'NZ', london: 'GB' };
const WORDS = [...COUNTRIES.map((c) => [c[0].toLowerCase(), c[1]]), ['uk', 'GB'], ['united kingdom', 'GB'], ['england', 'GB'], ['usa', 'US'], ['uae', 'AE'], ['ksa', 'SA'], ['czechia', 'CZ'], ...Object.entries(CITY_ISO)].filter((w) => w[0].length > 2 || /^(uk|usa|uae|ksa)$/.test(w[0]));
const RX = new RegExp('(?:^|[^\\p{L}])(' + WORDS.map((w) => esc(w[0])).sort((a, b) => b.length - a.length).join('|') + ')(?![\\p{L}])', 'giu');
const ISO_OF = Object.fromEntries(WORDS);
// 🏢 the entities listed in the organisation (one a line: "Coral Sky Airways Sdn Bhd · Malaysia"), each with its country when the line names one
export function entitiesOf(e) {
  const o = (e && e.org) || {}, out = [], seen = new Set(), add = (name, country) => { name = String(name || '').trim().slice(0, 120); const k = name.toLowerCase(); if (name.length > 1 && !seen.has(k)) { seen.add(k); out.push({ name, country }); } };
  const cn = (iso) => (iso && NAME[iso]) || '';
  if (o.name) add(o.name, (countryOf(o.country) || [])[0] || String(o.country || ''));
  String(o.entities || '').split(/\r?\n|;/).forEach((line) => { const L = line.replace(/^[\s•▪●\-–*\d.)]+/, '').trim(); if (!L) return;
    const m = [...L.matchAll(RX)].map((x) => ISO_OF[x[1].toLowerCase()]).filter(Boolean)[0], name = L.split(/\s[·|\-–—]\s|\s\(|,\s|:\s/)[0];
    add(name, cn(m)); });
  return out.slice(0, 40);
}
export function countriesOf(e) {
  const o = (e && e.org) || {}, c = countryOf(o.country), out = c ? [c[1]] : [];
  for (const m of String(o.entities || '').matchAll(RX)) { const iso = ISO_OF[m[1].toLowerCase()]; if (iso && !out.includes(iso)) out.push(iso); }
  return out.slice(0, 6);
}

// the register: one row per topic, the international instruments, and per country the laws (from the library, else the AI's, marked)
// ai: e.lawai = { at, by, reviewed, countries: { ISO: { topic: [law] } }, notes: { topic: text } }
export function register(e) {
  const isos = countriesOf(e), ai = (e && e.lawai) || {}, AC = ai.countries || {}, notes = ai.notes || {}, reviewed = !!ai.reviewed;
  const rows = TOPICS.filter(([id]) => id !== 'indig' || isos.some((i) => INDIGENOUS.has(i))).map(([id, topic, ch, intl]) => {
    const national = isos.map((iso) => {
      const own = (LIBRARY[iso] || {})[id] || [], fromAi = own.length ? [] : ((AC[iso] || {})[id] || []), eu = EU.has(iso) ? (LIBRARY.EU[id] || []) : [];
      const laws = [...own.map((t) => ({ t })), ...fromAi.map((t) => ({ t, ai: true })), ...eu.map((t) => ({ t, eu: true }))];
      return { iso, country: NAME[iso] || iso, laws, source: own.length || eu.length ? (fromAi.length ? 'mixed' : 'library') : fromAi.length ? 'ai' : '', na: id === 'indig' && !INDIGENOUS.has(iso) };
    });
    return { id, topic, ch, international: intl, national, note: notes[id] || '' };
  });
  const gaps = isos.filter((iso) => !covered(iso) && !AC[iso]).map((iso) => NAME[iso] || iso);
  return { countries: isos.map((iso) => ({ iso, name: NAME[iso] || iso, library: covered(iso), ai: !!AC[iso] })), rows, gaps, ai: ai.at ? { at: ai.at, by: ai.by || '', reviewed, reviewedBy: ai.reviewedBy || '', reviewedOn: ai.reviewedOn || '' } : null, checked: LIB_CHECKED };
}

/* ---------- the AI: laws for the countries outside the library, and how each topic applies to this organisation ---------- */
const str = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001F]/g, ' ').trim().slice(0, n);
export async function aiMap(e, facts, by, deps) {
  const { llmJson, usage, checkLimit, llmSetup, kv } = deps;
  if (!llmSetup()) return { error: 'AI is not set up yet: add LLM_API_KEY (DeepSeek) in Netlify.' };
  try { await checkLimit(); } catch (err) { return { error: err.message }; }
  const reg = register(e), need = reg.countries.filter((c) => !c.library).map((c) => c.iso);
  const sys = 'You are a senior regulatory and compliance lawyer with a multi-jurisdiction practice in ESG, labour, human rights, anti-corruption and environmental law. ' +
    'TASK 1: for each country in "countries_to_map", list the principal NATIONAL laws in force (not EU regulations or directives, which are listed already) that a company operating there must comply with, for each topic. Use the official title and year as officially cited (e.g. "Labour Code 2019 (Law No. 45/2019/QH14)"). ' +
    'Name only laws you are certain exist and are in force; if you are not certain, leave the topic empty. Never invent a law, a number, a section or a year. At most 3 laws per topic, the most important first. ' +
    'TASK 2: for each topic, write "how it applies to us": one or two plain sentences on how the topic and its laws apply to THIS organisation, from its sector, countries, sites and workforce in the data. Never invent facts, numbers or names not in the data. ' +
    'Return JSON only.';
  const user = { task: 'Return {"countries":{"ISO":{"topic id":["law"]}},"notes":{"topic id":"how it applies to us"}}', topics: TOPICS.map(([id, t]) => ({ id, topic: t })), countries_to_map: need.map((iso) => ({ iso, name: NAME[iso] || iso })),
    countries_operating_in: reg.countries.map((c) => c.name), laws_already_listed: Object.fromEntries(reg.rows.map((r) => [r.id, r.national.filter((n) => n.laws.some((l) => !l.ai)).map((n) => n.country + ': ' + n.laws.filter((l) => !l.ai).map((l) => l.t).join('; '))])), organisation: facts };
  const r = await llmJson([{ role: 'system', content: sys }, { role: 'user', content: JSON.stringify(user) }], { maxTokens: 6000, timeoutMs: 240000, temperature: 0 }).catch((err) => ({ error: err.message }));
  if (r.error) return { error: r.error };
  await usage(1, r.used || 0);
  const d = r.data || {}, countries = {}, notes = {};
  need.forEach((iso) => { const own = LIBRARY[iso] || {}, src = (d.countries || {})[iso] || {}, m = {}; TOPIC_IDS.filter((t) => !(own[t] || []).length).forEach((t) => { const L = (Array.isArray(src[t]) ? src[t] : []).map((x) => str(typeof x === 'string' ? x : x && x.law, 220)).filter((x) => x && !/\[|to confirm|unknown|not sure/i.test(x)).slice(0, 3); if (L.length) m[t] = L; }); countries[iso] = m; });
  TOPIC_IDS.forEach((t) => { const n = str((d.notes || {})[t], 400); if (n) notes[t] = n; });
  if (!Object.keys(notes).length && !Object.values(countries).some((m) => Object.keys(m).length)) return { error: 'The AI did not map the laws. Try again.' };
  const lawai = { at: Date.now(), by: str(by, 60), reviewed: false, countries, notes, tokens: r.used || 0 };
  await kv.update('esg:' + e.id, (x) => { if (!x) return x; x.lawai = lawai; x.log = [{ at: Date.now(), by: str(by, 60), what: 'Legal register: laws mapped by AI for ' + (need.map((i) => NAME[i] || i).join(', ') || 'the topics') + ' (to be checked by legal counsel)' }].concat(x.log || []).slice(0, 200); return x; }, () => null);
  return { lawai, tokens: r.used || 0 };
}
