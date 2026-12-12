// ESG Radar: builds one daily edition from a content file.
//   node tools/esg-radar/build.mjs <content.json> <out-dir>
// Writes <out-dir>/card.html, card.png (1200 x 1200, the infographic), email.html (cid:att0 = card.png) and email.txt.
// The content file is written by the agent after its research; see BRIEF.md for what goes in it and why.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const [, , src, outDir = '.'] = process.argv;
if (!src) { console.error('usage: node build.mjs content.json out-dir'); process.exit(2); }
const C = JSON.parse(fs.readFileSync(src, 'utf8'));
fs.mkdirSync(outDir, { recursive: true });
const e = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const need = ['edition', 'date_long', 'date_short', 'kicker', 'headline', 'dek', 'big_number', 'big_bold', 'big_rest', 'countdown', 'cta_bold', 'cta_rest', 'sources_short', 'intro', 'lead', 'also', 'questions'];
const miss = need.filter((k) => C[k] == null || C[k] === ''); if (miss.length) { console.error('missing in content: ' + miss.join(', ')); process.exit(3); }
if (C.countdown.length !== 3) { console.error('countdown needs exactly 3 items'); process.exit(3); }
if (/[–—]/.test(JSON.stringify(C))) { console.error('no en or em dashes, please'); process.exit(3); }

// the Poppins fonts Champ's reports use, from the console's own vendor file
const pop = fs.readFileSync(path.join(HERE, '../../admin/vendor/poppins.js'), 'utf8');
const font = (n) => { const m = pop.match(new RegExp(n + "['\"]?\\s*:\\s*['\"]([A-Za-z0-9+/=]+)")); return m ? 'data:font/ttf;base64,' + m[1] : ''; };

// 🎨 a different look every day: five palettes and three layouts, stepped by the edition number so the next edition always differs in
// both (15 days before a combination repeats). The content file can pin one with "palette" and "layout".
const PALETTES = {
  forest: { bg: '#F7F4EE', ink: '#1D4A3A', acc: '#A67C3A', soft: '#C9D8B0', warm: '#E8C989', text: '#1D2B24', sub: '#33443B', mute: '#5B6B62', tint: '#E9EFE0', page: '#EDE9E0' },
  ocean: { bg: '#F2F6F9', ink: '#0F3557', acc: '#1F9E8F', soft: '#9FD6E8', warm: '#F2C14E', text: '#10202E', sub: '#2E4457', mute: '#5A6E7F', tint: '#E1EEF5', page: '#E4ECF1' },
  ember: { bg: '#FBF4EE', ink: '#5A1F2B', acc: '#D2643A', soft: '#F4B89A', warm: '#F6D28B', text: '#2B1418', sub: '#4E3034', mute: '#7A5E60', tint: '#F6E4DA', page: '#F1E6DE' },
  slate: { bg: '#F3F4F1', ink: '#1E2A3A', acc: '#4E9F5D', soft: '#A9D7A0', warm: '#E6CF7A', text: '#161E29', sub: '#344052', mute: '#5F6B7A', tint: '#E3EAE0', page: '#E6E8E3' },
  dusk: { bg: '#F6F2F8', ink: '#3B2153', acc: '#C48A2C', soft: '#CDB6E3', warm: '#F0CF86', text: '#231531', sub: '#46365A', mute: '#6E6279', tint: '#ECE2F3', page: '#ECE6F0' } };
const LAYOUTS = ['stack', 'banner', 'rail'], PN = Object.keys(PALETTES), ed = parseInt(C.edition, 10) || 1;
const pal = PALETTES[C.palette] || PALETTES[PN[(ed - 1) % PN.length]], lay = LAYOUTS.includes(C.layout) ? C.layout : LAYOUTS[(ed - 1) % LAYOUTS.length];
const P = pal, hs = C.headline.length > 42 ? 64 : 78, ns = String(C.big_number).length > 4 ? 110 : 150;
const LAYCSS = {
  stack: '',
  // the headline set in the coloured band, outlined countdown tiles
  banner: `.band{background:${P.ink};padding:40px 64px 42px}.band .kick{margin:0;color:${P.warm}}.band h1{margin:14px 0 0;color:#fff}.band .dek{margin:20px 0 0;color:${P.soft}}
    .big{margin-top:32px}.t{background:${P.bg};border:3px solid ${P.ink};color:${P.text};height:auto;min-height:196px}.t .d,.t .d small{color:${P.ink}}.t .w{color:${P.acc}}.t p{color:${P.sub}}.lab{margin-top:40px}`,
  // a coloured rail on the left with the big number; the story on the right; the countdown as rows
  rail: `.wrap{display:grid;grid-template-columns:380px 1fr}.rail{background:${P.ink};padding:56px 40px;color:${P.bg}}
    .rail .kick{margin:0;color:${P.warm}}.rail .num{margin-top:34px;font-size:${Math.min(ns, 120)}px;color:${P.warm};white-space:normal;line-height:.9}.rail .numl{margin-top:22px;color:${P.soft};font-size:22px}.rail .numl b{color:#fff}
    .story{padding:56px 56px 0}.story h1{margin:0;font-size:${hs - 8}px}.story .dek{margin:24px 0 0;font-size:24px}
    .cd{display:block;margin:0 64px}.t{display:grid;grid-template-columns:150px 300px 1fr;align-items:center;gap:18px;height:auto;padding:16px 22px;margin-bottom:12px;border-radius:10px}.t .d{font-size:44px}.t .w{margin:0}.t p{margin:0}
    .lab{margin-top:40px}.cta{margin-top:22px;padding-top:16px;font-size:22px}` };
const story = (cls) => `<div class="kick">${e(C.kicker).toUpperCase()}</div><h1>${e(C.headline)}</h1><div class="dek">${e(C.dek)}</div>`;
const bigNum = `<div class="num">${e(C.big_number)}</div><div class="numl"><b>${e(C.big_bold)}</b> ${e(C.big_rest).replace(/\n/g, '<br>')}</div>`;
const body = lay === 'rail'
  ? `<div class="wrap"><div class="rail"><div class="kick">${e(C.kicker).toUpperCase()}</div>${bigNum}</div><div class="story"><h1>${e(C.headline)}</h1><div class="dek">${e(C.dek)}</div></div></div>`
  : lay === 'banner' ? `<div class="band">${story()}</div><div class="big">${bigNum}</div>` : `${story()}<div class="big">${bigNum}</div>`;
const card = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
@font-face{font-family:P;src:url(${font('Poppins-Regular')});font-weight:400}
@font-face{font-family:P;src:url(${font('Poppins-SemiBold')});font-weight:600}
@font-face{font-family:P;src:url(${font('Poppins-ExtraBold')});font-weight:800}
*{margin:0;box-sizing:border-box}
body{width:1200px;height:1200px;background:${P.bg};font-family:P,Inter,sans-serif;color:${P.text};position:relative;overflow:hidden}
.top{background:${P.ink};color:${P.bg};height:96px;display:flex;align-items:center;justify-content:space-between;padding:0 64px}
.mast{font-weight:800;font-size:34px;letter-spacing:6px}.mast b{color:${P.soft};font-weight:800}.ed{font-size:19px;color:${P.soft}}
.kick{margin:64px 64px 0;font-weight:600;font-size:22px;color:${P.acc};letter-spacing:1px}
h1{margin:14px 64px 0;font-family:'Bitstream Charter',Georgia,serif;font-weight:700;font-size:${hs}px;line-height:1.04;color:${P.ink}}
.dek{margin:22px 64px 0;font-size:25px;line-height:1.45;max-width:1000px;color:${P.sub}}
.big{margin:34px 64px 0;display:flex;align-items:flex-end;gap:28px}
.num{font-weight:800;font-size:${ns}px;line-height:.82;color:${P.acc};white-space:nowrap}
.numl{font-size:24px;line-height:1.35;padding-bottom:6px;color:${P.sub}}.numl b{color:${P.ink}}
.lab{margin:58px 64px 14px;font-weight:600;font-size:20px;letter-spacing:2px;color:${P.acc}}
.cd{margin:0 64px;display:grid;grid-template-columns:repeat(3,1fr);gap:18px}
.t{background:${P.ink};border-radius:14px;padding:22px 24px;color:${P.bg};height:238px}
.t .d{font-weight:800;font-size:58px;line-height:1;color:${P.soft}}.t .d small{font-size:22px;font-weight:600;color:${P.soft};margin-left:6px}
.t .w{font-weight:600;font-size:19px;margin-top:10px;color:${P.warm}}.t p{font-size:18px;line-height:1.38;margin-top:8px;color:${P.bg}}
.cta{margin:30px 64px 0;border-top:2px solid ${P.acc};padding-top:22px;font-size:24px;color:${P.ink}}.cta b{font-weight:800}
.foot{position:absolute;left:64px;right:64px;bottom:40px;display:flex;justify-content:space-between;font-size:17px;color:${P.mute}}.foot b{color:${P.ink}}
${LAYCSS[lay]}
</style></head><body>
<div class="top"><div class="mast">ESG <b>RADAR</b></div><div class="ed">Daily brief · Edition ${e(C.edition)} · ${e(C.date_long)}</div></div>
${body}
<div class="lab">THE CLOCK IS RUNNING</div>
<div class="cd">${C.countdown.map((t) => `<div class="t"><div class="d">${e(t.days)}<small>${Number(t.days) === 1 ? 'day' : 'days'}</small></div><div class="w">${e(t.when)}</div><p>${e(t.text)}</p></div>`).join('')}</div>
<div class="cta"><b>${e(C.cta_bold)}</b> ${e(C.cta_rest)}</div>
<div class="foot"><span>Tracked daily by <b>Project Champ</b> · GKH</span><span>Sources: ${e(C.sources_short)}</span></div>
</body></html>`;

const L = C.lead, ACC = P.acc, INK = P.ink;   // the email in the same colours as the day's card
const email = `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head>
<body style="margin:0;padding:0;background:${P.page}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${P.page}"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:600px;max-width:100%;background:${P.bg};font-family:Poppins,Arial,Helvetica,sans-serif;color:#1D2B24">
<tr><td style="background:${INK};padding:18px 28px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
<td style="font-size:22px;font-weight:800;letter-spacing:4px;color:${P.bg}">ESG <span style="color:${P.soft}">RADAR</span></td>
<td align="right" style="font-size:12px;color:${P.soft}">Edition ${e(C.edition)} &middot; ${e(C.date_short)}</td></tr></table></td></tr>
<tr><td style="padding:22px 28px 6px;font-size:14px;line-height:1.55;color:#33443B">${e(C.intro)}</td></tr>
<tr><td style="padding:12px 28px 4px"><img src="cid:att0" width="544" alt="${e('ESG Radar ' + C.edition + ': ' + C.headline)}" style="display:block;width:100%;max-width:544px;height:auto;border:0;border-radius:6px"></td></tr>
<tr><td style="padding:22px 28px 0">
<div style="font-size:12px;font-weight:700;letter-spacing:1.5px;color:${ACC}">LEAD STORY &middot; ${e(L.region).toUpperCase()}</div>
<div style="font-family:Georgia,'Times New Roman',serif;font-size:26px;line-height:1.2;font-weight:700;color:${INK};margin:6px 0 8px">${e(L.headline)}</div>
<div style="font-size:14px;line-height:1.6">${e(L.body)}</div>
<div style="font-size:14px;line-height:1.6;margin-top:8px;background:${P.tint};border-left:4px solid ${INK};padding:10px 12px"><b>Who it hits:</b> ${e(L.who)}</div>
<div style="font-size:12px;margin-top:6px"><a href="${e(L.url)}" style="color:${ACC}">Source: ${e(L.source)}</a></div></td></tr>
<tr><td style="padding:22px 28px 0"><div style="font-size:12px;font-weight:700;letter-spacing:1.5px;color:${ACC}">ALSO MOVING</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:8px;font-size:14px;line-height:1.55">
${C.also.slice(0, 3).map((a, i, A) => `<tr><td style="padding:10px 0;border-top:1px solid #D9D3C4${i === A.length - 1 ? ';border-bottom:1px solid #D9D3C4' : ''}"><b style="color:${INK}">${e(a.region)} &middot; ${e(a.title)}</b> ${e(a.body)} <a href="${e(a.url)}" style="color:${ACC}">${e(a.source)}</a></td></tr>`).join('\n')}
</table></td></tr>
<tr><td style="padding:22px 28px 0"><div style="font-size:14px;line-height:1.6;border-top:2px solid ${ACC};padding-top:14px"><b style="color:${INK}">Three questions for your board this month.</b> ${e(C.questions.join(' '))}</div></td></tr>
<tr><td style="padding:22px 28px 26px;font-size:12px;line-height:1.6;color:#5B6B62">Tracked daily by <b style="color:${INK}">Project Champ</b>, the ESG and project console architected by Sashi Sivam at GKH Global Knowledge House. Every item comes from an official or named source; check the source before acting.<br>You receive ESG Radar from Sashi Sivam. Reply "stop" and you will be taken off the list.</td></tr>
</table></td></tr></table></body></html>`;

const text = [`ESG RADAR · Edition ${C.edition} · ${C.date_short}`, '', `LEAD STORY (${L.region}): ${L.headline}`, L.body, 'Who it hits: ' + L.who, 'Source: ' + L.url, '', 'ALSO MOVING',
  ...C.also.slice(0, 3).map((a) => `- ${a.region}: ${a.title} ${a.body} (${a.url})`), '', 'THE CLOCK: ' + C.countdown.map((t) => `${t.days} days to ${t.when}: ${t.text}`).join(' '), '',
  'Three questions for your board: ' + C.questions.join(' '), '', 'Tracked daily by Project Champ, architected by Sashi Sivam at GKH Global Knowledge House. Reply "stop" to be taken off the list.'].join('\n');

fs.writeFileSync(path.join(outDir, 'card.html'), card);
fs.writeFileSync(path.join(outDir, 'email.html'), email);
fs.writeFileSync(path.join(outDir, 'email.txt'), text);
if (C.linkedin) fs.writeFileSync(path.join(outDir, 'linkedin.txt'), C.linkedin);

// the card as a PNG (Playwright and Chromium; installed on first use if missing)
let PW = await import('playwright').catch(() => null);
if (!PW) PW = await import('/home/claude/.npm-global/lib/node_modules/playwright/index.mjs').catch(() => null);
if (!PW) { console.error('Playwright is not installed: npm i -g playwright && npx playwright install chromium'); process.exit(4); }
const b = await PW.chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 1200 } });
await p.setContent(card, { waitUntil: 'load' }); await p.waitForTimeout(400);
const over = await p.evaluate(() => [...document.querySelectorAll('h1,.dek,.cd,.cta')].some((x) => x.getBoundingClientRect().bottom > 1128));
await p.screenshot({ path: path.join(outDir, 'card.png') }); await b.close();
console.log(JSON.stringify({ ok: true, out: path.resolve(outDir), overflow: over, palette: PN.find((k) => PALETTES[k] === pal), layout: lay }));
if (over) console.error('WARNING: the card text runs into the footer: shorten the headline, dek or countdown text and build again');
