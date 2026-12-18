// GKH Project Champ: ⚖️ what this company actually has to do, by country and size. Two questions:
//   assurance  – does an auditor have to check the report? (decides how strongly Champ urges the data lock and the evidence pack)
//   scenario   – is climate scenario analysis required, and must it be quantified or is a qualitative analysis acceptable?
// Levels: assurance 'required' | 'recommended' | 'optional'; scenario 'quantified' | 'qualitative' | 'optional' | 'not-needed'.
// Sources (checked Dec 2026): Australia: Corporations Act Ch 2M (Groups 1 to 3; assurance phased in, limited then reasonable).
// Malaysia: NSRF; assurance voluntary, mandatory reasonable assurance of Scope 1 and 2 for Group 1 from periods beginning 1 Jan 2028 (SC, 17 Sep 2026);
// Group 3 large non-listed companies deferred. Singapore: SGX listed report ISSB-based CRD on a tiered timeline; limited assurance of Scope 1 and 2
// from FY2029 for listed companies, large non-listed companies later. NZ: climate reporting entities must have GHG emissions assured. EU: CSRD limited assurance.
const S2_STDS = ['AASB_S2', 'IFRS_S2', 'NSRF', 'SGX', 'NZCS', 'SSBJ', 'CN_CSDS', 'HKEX', 'ESRS', 'TCFD'];
const L = (level, why) => ({ level, why });

export function needs(e, asrs) {
  const o = e.org || {}, std = e.std || [], country = String(o.country || ''), listing = String(o.listing || '');
  // 🇦🇺 Australia: from the group and its start date
  if (asrs) {
    const g = asrs.group, from = asrs.groupFrom || '';
    if (!g) return { assurance: L('optional', 'Not in scope of Australia\'s mandatory climate reporting: assurance is your choice.'), scenario: L('optional', 'Not in scope of Australia\'s mandatory climate reporting: scenario analysis is optional.') };
    if (asrs.noMaterial && asrs.noMaterial.statement) return { assurance: L('required', 'Australian Group 3: the sustainability report, including the statement of no material climate risks, must be assured.'), scenario: L('not-needed', 'Not needed: the report relies on the Group 3 statement of no material climate risks (s296B).') };
    if (asrs.inForce) return { assurance: L('required', 'Australian Group ' + g + ': the sustainability report must be assured (limited assurance at first, moving towards reasonable assurance).'), scenario: L('quantified', 'Required for Australian Group ' + g + ': at least two scenarios, one at 1.5°C and one at 2.5°C or more (s296D).') };
    return { assurance: L('recommended', 'Australian Group ' + g + ' from ' + from + ': assurance becomes required then; locking and the evidence pack are good practice now.'), scenario: L('quantified', 'Required from ' + from + ' (Australian Group ' + g + '): two scenarios, at 1.5°C and 2.5°C or more. Preparing now is recommended.') };
  }
  // 🇲🇾 Malaysia: the NSRF group, else the listing
  if (/malaysia/i.test(country) || /^Bursa/.test(listing)) {
    const ng = String(o.nsrfGroup || ''), grp = /^Group 1/.test(ng) ? 1 : /^Group 2/.test(ng) ? 2 : /^Group 3/.test(ng) ? 3 : /^Not in scope/.test(ng) ? 0 : /Main Market/.test(listing) ? 2 : /ACE Market/.test(listing) ? 3 : 0;
    const listed = /^Bursa/.test(listing);
    if (!grp || (grp === 3 && !listed)) return { assurance: L('optional', grp === 3 ? 'Malaysian large non-listed company: ISSB reporting has been deferred, and assurance is voluntary.' : 'Not in scope of the NSRF: assurance is your choice.'),
      scenario: L('optional', grp === 3 ? 'Deferred for large non-listed companies under the NSRF: optional for now.' : 'Not in scope of the NSRF: scenario analysis is optional.') };
    return { assurance: grp === 1 ? L('recommended', 'NSRF Group 1: assurance is voluntary now; reasonable assurance of Scope 1 and 2 becomes mandatory for periods beginning on or after 1 January 2028.') : L('optional', 'NSRF Group ' + grp + ': external assurance is voluntary for now.'),
      scenario: L('qualitative', 'Required under the NSRF (IFRS S2) for Bursa-listed companies; a qualitative scenario analysis is acceptable while the transition reliefs apply.') };
  }
  // 🇸🇬 Singapore: listed companies on SGX
  if (/singapore/i.test(country) || listing === 'SGX') {
    if (listing === 'SGX') return { assurance: L('recommended', 'SGX-listed: limited assurance of Scope 1 and 2 becomes required from FY2029.'), scenario: L('qualitative', 'Required for SGX-listed companies under the ISSB-based climate reporting rules (on a tiered timeline); a qualitative analysis is acceptable at first.') };
    return { assurance: L('optional', 'Singapore non-listed company: large non-listed companies report later (from FY2030); assurance is your choice for now.'), scenario: L('optional', 'Singapore non-listed company: optional for now.') };
  }
  // 🇳🇿 New Zealand climate reporting entities; 🇪🇺 CSRD
  if (std.includes('NZCS')) return { assurance: L('required', 'New Zealand climate reporting entities must have their GHG emissions disclosures assured.'), scenario: L('qualitative', 'Required by the NZ Climate Standards (at least a 1.5°C, a 3°C or more and a third scenario); a qualitative analysis is acceptable.') };
  if (std.includes('ESRS')) return { assurance: L('required', 'Under the CSRD, the sustainability statement needs limited assurance.'), scenario: L('qualitative', 'ESRS E1 asks for a climate resilience analysis using scenarios.') };
  // any other ISSB-based report: the standard asks for it, scaled to the company
  if (std.some((s) => S2_STDS.includes(s))) return { assurance: L('optional', 'Depends on your regulator: no assurance rule is set for this country in Champ.'), scenario: L('qualitative', 'The climate standard you chose (IFRS S2 or similar) asks for scenario analysis; its depth can match the company\'s size and resources, so a qualitative analysis is acceptable.') };
  return { assurance: L('optional', 'Voluntary reporting: assurance is your choice.'), scenario: L('optional', 'Not required by the standards you chose: scenario analysis is optional.') };
}
