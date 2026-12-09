// GKH Project Champ: 🌱 the size of a company and its reporting pathway.
// A company of 2 or 3 directors and a turnover under a million is not scored against a listed company's scorecard.
// Its size band (Micro, Small, Medium, Large) comes from clear signs in the data: employees, revenue and the board
// (Malaysia's official SME definition for Malaysian companies, the EU's SME bands elsewhere; a listed company is Large).
// The band chooses the pathway (VSME Basic, VSME Comprehensive, SEDG/ASEDG for Malaysia and ASEAN) and which practices
// of the scorecard apply; the others are "not applicable" and their weight moves to what the company can do.
// The stage on the journey (🌱 Starter → 🌿 Committed → 🌳 Established → 🏆 Leader) comes from the score on that pathway.
// The honesty rules (the Integrity of figures and the Gates) are the same for every size.

export const BANDS = { micro: 'Micro', small: 'Small', medium: 'Medium', large: 'Large' };
const ORDER = ['micro', 'small', 'medium', 'large'];
const ASEAN = /^(malaysia|singapore|indonesia|thailand|philippines|vietnam|viet nam|brunei|cambodia|laos|lao|myanmar)$/i;

// about how many euros one unit is worth (only to place a company in a band; rough on purpose)
const EUR = { EUR: 1, USD: 0.92, GBP: 1.17, AUD: 0.6, NZD: 0.55, CAD: 0.67, SGD: 0.69, MYR: 0.2, IDR: 0.000057, THB: 0.026, PHP: 0.016, VND: 0.000036, INR: 0.011, PKR: 0.0033, BDT: 0.0077, LKR: 0.0031,
  NPR: 0.0069, CNY: 0.13, HKD: 0.12, JPY: 0.0061, KRW: 0.00066, TWD: 0.028, AED: 0.25, SAR: 0.245, QAR: 0.25, KWD: 3, BHD: 2.44, OMR: 2.39, JOD: 1.3, EGP: 0.019, ZAR: 0.05, NGN: 0.0006, KES: 0.0071,
  RWF: 0.00067, UGX: 0.00025, TZS: 0.00035, GHS: 0.06, CHF: 1.05, SEK: 0.088, NOK: 0.086, DKK: 0.134, PLN: 0.23, TRY: 0.027, BRL: 0.17, MXN: 0.05, BND: 0.69, KHR: 0.00023, MMK: 0.00044, LAK: 0.000043, PGK: 0.24, FJD: 0.41 };

const num = (v) => { const n = Number(String(v == null ? '' : v).replace(/,/g, '')); return v === '' || v == null || !isFinite(n) ? null : n; };
const smaller = (a, b) => (a == null ? b : b == null ? a : ORDER[Math.min(ORDER.indexOf(a), ORDER.indexOf(b))]);
const larger = (a, b) => (a == null ? b : b == null ? a : ORDER[Math.max(ORDER.indexOf(a), ORDER.indexOf(b))]);

export function bandOf(e) {
  const o = (e && e.org) || {}, emp = num(o.employees) ?? num(((e || {}).workforce || {}).fte), revM = num(o.revenue), cur = String(o.currency || '').toUpperCase().slice(0, 3), board = num(((e || {}).board || {}).boardSize);
  const country = String(o.country || '').trim(), my = /^malaysia$/i.test(country), listed = o.listing && !/^not listed$/i.test(o.listing);
  const signs = [];
  if (emp != null) signs.push(emp + ' employee' + (emp === 1 ? '' : 's'));
  if (revM != null) signs.push((cur || '') + ' ' + (revM < 1 ? Math.round(revM * 1000) + 'k' : revM + 'M') + ' revenue');
  if (board != null) signs.push(board + ' director' + (board === 1 ? '' : 's'));
  let band = null, basis = '';
  const over = String(o.sizeBand || '');
  if (/^(Micro|Small|Medium|Large)$/.test(over)) { band = over.toLowerCase(); basis = 'set by hand'; }
  else if (listed) { band = 'large'; basis = 'a listed company: its exchange\'s reporting rules apply'; }
  else if (my && (emp != null || (revM != null && (!cur || cur === 'MYR')))) {
    // Malaysia's SME definition (SME Corp. Malaysia): sales turnover or full-time employees, whichever is lower
    const mf = /manufactur|cement|steel|factory|plant|food processing|chemical|textile|rubber|palm oil mill/i.test(o.industry || '');
    const L = mf ? { s: [5, 75, 200], r: [0.3, 15, 50] } : { s: [5, 30, 75], r: [0.3, 3, 20] };
    const byE = emp == null ? null : emp < L.s[0] ? 'micro' : emp < L.s[1] ? 'small' : emp <= L.s[2] ? 'medium' : 'large';
    const byR = revM == null ? null : revM < L.r[0] ? 'micro' : revM < L.r[1] ? 'small' : revM <= L.r[2] ? 'medium' : 'large';
    band = smaller(byE, byR); basis = 'Malaysia\'s SME definition (SME Corp. Malaysia, ' + (mf ? 'manufacturing' : 'services and other sectors') + ')';
  } else if (emp != null || revM != null) {
    // the EU's SME bands: headcount, and turnover (in euros), the larger band of the two
    const eur = revM != null && EUR[cur] ? revM * EUR[cur] : null;
    const byE = emp == null ? null : emp < 10 ? 'micro' : emp < 50 ? 'small' : emp < 250 ? 'medium' : 'large';
    const byR = eur == null ? null : eur <= 2 ? 'micro' : eur <= 10 ? 'small' : eur <= 50 ? 'medium' : 'large';
    band = larger(byE, byR); basis = 'the EU\'s SME bands (employees and turnover)';
  } else if (board != null && board <= 3) { band = 'small'; basis = 'a board of ' + board + ' (add employees and revenue to be sure)'; }
  if (!band) { band = 'large'; basis = 'no size data yet: add employees and revenue'; }
  const asean = ASEAN.test(country);
  const pathway = band === 'micro' ? 'VSME Basic' + (my ? ' · SEDG' : asean ? ' · ASEDG' : '')
    : band === 'small' ? 'VSME Basic and Comprehensive' + (my ? ' · SEDG' : asean ? ' · ASEDG' : '')
    : band === 'medium' ? 'VSME Comprehensive' + (my ? ' · SEDG' : asean ? ' · ASEDG' : '') + ' · first steps to IFRS S1/S2'
    : 'Full scorecard (IFRS S1/S2, GRI and the national codes)';
  return { band, label: BANDS[band], sme: band !== 'large', basis, signs, pathway, auto: !/^(Micro|Small|Medium|Large)$/.test(over) };
}

// the practices of the scorecard that do not apply at each size (their weight moves to the rest)
export const NA = {
  micro: ['g1', 'g2', 'g3', 'g4', 'b1', 'a2', 'b5', 'b6', 'c3', 'c5', 't2', 't5', 'cl1', 'm1', 'm3', 'so2', 'st1'],
  small: ['g1', 'g2', 'g3', 'g4', 'b1', 'a2', 'b6', 'c5', 't5', 'cl1', 'm1'],
  medium: ['b6'],
  large: []
};
export function naFor(e) { const b = bandOf(e), L = NA[b.band].slice(); if (b.band === 'medium' && !((e.org || {}).listing && !/^not listed$/i.test(e.org.listing))) L.push('g4'); return L; }

// the journey: the stage from the score on the company's pathway
export const STAGES = [['starter', '🌱', 'Starter', 0], ['committed', '🌿', 'Committed', 40], ['established', '🌳', 'Established', 60], ['leader', '🏆', 'Leader', 85]];
export function stageOf(score) { let s = STAGES[0]; STAGES.forEach((x) => { if ((score || 0) >= x[3]) s = x; }); const i = STAGES.indexOf(s), nx = STAGES[i + 1];
  return { id: s[0], icon: s[1], name: s[2], step: i + 1, of: STAGES.length, next: nx ? { name: nx[2], icon: nx[1], at: nx[3], togo: Math.max(0, nx[3] - (score || 0)) } : null }; }
