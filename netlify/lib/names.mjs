// 🏷 Champ's name in each language. In Malay Champ is "Juara" (and Project Champ is "Projek Juara");
//  every other language keeps "Champ". Used by the translator (netlify/functions/chat.mjs, mode i18n), Champ's own answers,
//  and mirrored in the browser (assets/champ-i18n.js), so a translation never says "Champi" or leaves "Champ" in Malay.
export const NAMES = { ms: { champ: 'Juara', project: 'Projek Juara' } };
// a line for the AI: what Champ is called in this language ('' when it keeps "Champ")
export function nameRule(code) {
  const n = NAMES[code]; if (!n) return '';
  return `In this language the product and assistant are called "${n.champ}", not "Champ": write "${n.project}" for "Project Champ" and "${n.champ}" for "Champ" (keep "GKH" as it is). Never write "Champ" or "Champi".`;
}
// put the local name in a finished translation or answer
export function fixNames(code, s) {
  const n = NAMES[code]; if (!n || typeof s !== 'string') return s;
  return s.replace(/\b(?:Project|Projek|Proyek)\s+Champ(?:i)?\b/g, n.project).replace(/\bChamp(?:i)?(nya|lah)?\b/g, (m, suf) => n.champ + (suf || ''));
}
