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

const card = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
@font-face{font-family:P;src:url(${font('Poppins-Regular')});font-weight:400}
@font-face{font-family:P;src:url(${font('Poppins-SemiBold')});font-weight:600}
@font-face{font-family:P;src:url(${font('Poppins-ExtraBold')});font-weight:800}
*{margin:0;box-sizing:border-box}
body{width:1200px;height:1200px;background:#F7F4EE;font-family:P,Inter,sans-serif;color:#1D2B24;position:relative;overflow:hidden}
.top{background:#1D4A3A;color:#F7F4EE;height:96px;display:flex;align-items:center;justify-content:space-between;padding:0 64px}
.mast{font-weight:800;font-size:34px;letter-spacing:6px}.mast b{color:#C9D8B0;font-weight:800}.ed{font-size:19px;color:#C9D8B0}
.kick{margin:64px 64px 0;font-weight:600;font-size:22px;color:#A67C3A;letter-spacing:1px}
h1{margin:14px 64px 0;font-family:'Bitstream Charter',Georgia,serif;font-weight:700;font-size:${C.headline.length > 42 ? 64 : 78}px;line-height:1.04;color:#1D4A3A}
.dek{margin:22px 64px 0;font-size:25px;line-height:1.45;max-width:1000px;color:#33443B}
.big{margin:34px 64px 0;display:flex;align-items:flex-end;gap:28px}
.num{font-weight:800;font-size:${String(C.big_number).length > 4 ? 110 : 150}px;line-height:.82;color:#A67C3A;white-space:nowrap}
.numl{font-size:24px;line-height:1.35;padding-bottom:6px;color:#33443B}.numl b{color:#1D4A3A}
.lab{margin:58px 64px 14px;font-weight:600;font-size:20px;letter-spacing:2px;color:#A67C3A}
.cd{margin:0 64px;display:grid;grid-template-columns:repeat(3,1fr);gap:18px}
.t{background:#1D4A3A;border-radius:14px;padding:22px 24px;color:#F7F4EE;height:238px}
.t .d{font-weight:800;font-size:58px;line-height:1;color:#C9D8B0}.t .d small{font-size:22px;font-weight:600;color:#C9D8B0;margin-left:6px}
.t .w{font-weight:600;font-size:19px;margin-top:10px;color:#E8C989}.t p{font-size:18px;line-height:1.38;margin-top:8px;color:#EDEBE4}
.cta{margin:30px 64px 0;border-top:2px solid #A67C3A;padding-top:22px;font-size:24px;color:#1D4A3A}.cta b{font-weight:800}
.foot{position:absolute;left:64px;right:64px;bottom:40px;display:flex;justify-content:space-between;font-size:17px;color:#5B6B62}.foot b{color:#1D4A3A}
</style></head><body>
<div class="top"><div class="mast">ESG <b>RADAR</b></div><div class="ed">Daily brief · Edition ${e(C.edition)} · ${e(C.date_long)}</div></div>
<div class="kick">${e(C.kicker).toUpperCase()}</div>
<h1>${e(C.headline)}</h1>
<div class="dek">${e(C.dek)}</div>
<div class="big"><div class="num">${e(C.big_number)}</div><div class="numl"><b>${e(C.big_bold)}</b> ${e(C.big_rest).replace(/\n/g, '<br>')}</div></div>
<div class="lab">THE CLOCK IS RUNNING</div>
<div class="cd">${C.countdown.map((t) => `<div class="t"><div class="d">${e(t.days)}<small>${Number(t.days) === 1 ? 'day' : 'days'}</small></div><div class="w">${e(t.when)}</div><p>${e(t.text)}</p></div>`).join('')}</div>
<div class="cta"><b>${e(C.cta_bold)}</b> ${e(C.cta_rest)}</div>
<div class="foot"><span>Tracked daily by <b>Project Champ</b> · GKH</span><span>Sources: ${e(C.sources_short)}</span></div>
</body></html>`;

const L = C.lead, ACC = '#A67C3A', INK = '#1D4A3A';
const email = `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head>
<body style="margin:0;padding:0;background:#EDE9E0">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#EDE9E0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:600px;max-width:100%;background:#F7F4EE;font-family:Poppins,Arial,Helvetica,sans-serif;color:#1D2B24">
<tr><td style="background:${INK};padding:18px 28px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
<td style="font-size:22px;font-weight:800;letter-spacing:4px;color:#F7F4EE">ESG <span style="color:#C9D8B0">RADAR</span></td>
<td align="right" style="font-size:12px;color:#C9D8B0">Edition ${e(C.edition)} &middot; ${e(C.date_short)}</td></tr></table></td></tr>
<tr><td style="padding:22px 28px 6px;font-size:14px;line-height:1.55;color:#33443B">${e(C.intro)}</td></tr>
<tr><td style="padding:12px 28px 4px"><img src="cid:att0" width="544" alt="${e('ESG Radar ' + C.edition + ': ' + C.headline)}" style="display:block;width:100%;max-width:544px;height:auto;border:0;border-radius:6px"></td></tr>
<tr><td style="padding:22px 28px 0">
<div style="font-size:12px;font-weight:700;letter-spacing:1.5px;color:${ACC}">LEAD STORY &middot; ${e(L.region).toUpperCase()}</div>
<div style="font-family:Georgia,'Times New Roman',serif;font-size:26px;line-height:1.2;font-weight:700;color:${INK};margin:6px 0 8px">${e(L.headline)}</div>
<div style="font-size:14px;line-height:1.6">${e(L.body)}</div>
<div style="font-size:14px;line-height:1.6;margin-top:8px;background:#E9EFE0;border-left:4px solid ${INK};padding:10px 12px"><b>Who it hits:</b> ${e(L.who)}</div>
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
console.log(JSON.stringify({ ok: true, out: path.resolve(outDir), overflow: over }));
if (over) console.error('WARNING: the card text runs into the footer: shorten the headline, dek or countdown text and build again');
