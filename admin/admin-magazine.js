/* GKH Project Champ: 📰 the magazine edition of the Sustainability Statement and the ESG report.
   The same document the PDF and Word are made from, laid out as a designed report: full-page photos, part openers, coloured chapter
   headers, figures in panels, pull quotes. Six styles: "National" (after the Canva report GKH designed for National Airlines) and
   Horizon, Canopy, Atlas, Aurora and Signal. The AI decides how many photos the report needs and what each shows (esgPhotoPlan, none
   to 20), and they come from free libraries (esgStockPhoto: Pexels, or CC0 and public-domain photos from Openverse); the user's own
   photos come first. It opens in a new tab laid out for A4 and prints to PDF there. M.mag.preview draws a style's first pages for
   the style picker, with sample text, so nobody chooses blind. */
(function () {
  'use strict';
  var M = window.MBS; if (!M) return;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

  // the styles: [name, what it looks like, the CSS variables, the fonts]
  var STYLES = {
    national: ['National', 'After your Canva report: big photos, rounded colour tabs, gradient panels', { ink: '#13261b', a1: '#1f4d2b', a2: '#2346d4', a3: '#7a1424', a4: '#5a2bd6', paper: '#ffffff', tint: '#e7f1dc', grad: 'linear-gradient(135deg,#e6faef,#d3e9fb)', head: "'Poppins',sans-serif", body: "'Poppins',sans-serif" }],
    horizon: ['Horizon', 'Full-page photos, slanted panels, navy to teal', { ink: '#0d2340', a1: '#0b2a5b', a2: '#0f9e8f', a3: '#1565c0', a4: '#9fe3d8', paper: '#ffffff', tint: '#e8f3fb', grad: 'linear-gradient(90deg,#0b2a5b,#1565c0 60%,#0f9e8f)', head: "'Poppins',sans-serif", body: "'Poppins',sans-serif" }],
    canopy: ['Canopy', 'Editorial: paper white, deep forest green, arched photos', { ink: '#1f2a24', a1: '#1d4a3a', a2: '#6f8f4e', a3: '#a67c3a', a4: '#c9d8b0', paper: '#f7f4ee', tint: '#efe8da', grad: 'linear-gradient(180deg,#1d4a3a,#2c5d49)', head: "Georgia,'Times New Roman',serif", body: "'Poppins',sans-serif" }],
    atlas: ['Atlas', 'Bold and dark: midnight, cyan and lime, big numbers', { ink: '#e9eef7', a1: '#0a1020', a2: '#22d3ee', a3: '#a3e635', a4: '#7c3aed', paper: '#0a1020', tint: '#121b33', grad: 'linear-gradient(90deg,#0a1020,#121b33)', head: "'Poppins',sans-serif", body: "'Poppins',sans-serif", dark: true }],
    aurora: ['Aurora', 'Northern lights: full-colour photos, night sky and vivid aurora ribbons', { ink: '#12163a', a1: '#0b1446', a2: '#7c4dff', a3: '#14d99a', a4: '#19c3da', paper: '#ffffff', tint: '#f2f0ff', grad: 'linear-gradient(120deg,#2cf5a0,#19d3da 35%,#8b5cf6 70%,#ff4fd8)', head: "'Poppins',sans-serif", body: "'Poppins',sans-serif" }],
    signal: ['Signal', 'Swiss poster: a full-page photo cover, huge type, one yellow', { ink: '#000000', a1: '#000000', a2: '#ffd400', a3: '#000000', a4: '#ffe980', paper: '#ffffff', tint: '#f4f4f4', grad: 'linear-gradient(90deg,#000,#000)', head: "'Poppins',sans-serif", body: "'Poppins',sans-serif" }]
  };

  // 🎨 the client's own style, studied from their template (admin-magstyle.js): their colours, fonts and complete logo on a layout made of variables
  var BRAND = null;
  function setBrand(b) {
    if (!b || !b.vars) { BRAND = null; delete STYLES.brand; return; }
    var v = b.vars, fam = function (n, fb) { n = String(n || '').replace(/[^A-Za-z0-9 _.-]/g, '').trim().slice(0, 60); return n ? "'" + n + "'," + fb : fb; }, serif = function (n) { return /serif|times|georgia|garamond|minion|caslon|baskerville|playfair|merriweather|lora|cambria|didot|bodoni|libre/i.test(n || '') && !/sans/i.test(n || ''); };
    BRAND = b; STYLES.brand = [b.name || 'Your style', 'Studied from ' + (b.from || 'your template') + ': your colours, fonts and logo', { ink: v.ink, a1: v.a1, a2: v.a2, a3: v.a3 || v.a2, a4: v.a4 || v.tint, paper: v.paper, tint: v.tint, grad: 'linear-gradient(120deg,' + v.a1 + ',' + (v.a3 || v.a2) + ')', head: fam(b.head, serif(b.head) ? "Georgia,serif" : "'Poppins',sans-serif"), body: fam(b.body, serif(b.body) ? "Georgia,serif" : "'Poppins',sans-serif"), dark: false }];
  }
  function brandCss() {
    var b = BRAND || {}, fonts = '', gf = [];
    [['head', b.fontH], ['body', b.fontB]].forEach(function (x) { var n = String(b[x[0]] || '').replace(/[^A-Za-z0-9 _.-]/g, '').trim(); if (!n) return; if (x[1] && /^data:font\/[a-z0-9]+;base64,[A-Za-z0-9+/=]+$/.test(x[1])) fonts += '@font-face{font-family:\'' + n + '\';src:url(' + x[1] + ')}'; else if (gf.indexOf(n) < 0) gf.push(n); });
    var imp = gf.length ? '@import url(https://fonts.googleapis.com/css2?' + gf.map(function (n) { return 'family=' + encodeURIComponent(n).replace(/%20/g, '+') + ':wght@300;400;600;800'; }).join('&') + '&display=swap);' : '';
    var R = b.shape === 'square' ? '0' : '4mm', up = b.caps ? 'text-transform:uppercase;letter-spacing:-.01em;' : '', L = b.layout || 'photo';
    return { imp: imp, css: fonts + ':root{--rad:' + R + '}.st,.card,.call,.sg,.inph,.fig img{border-radius:var(--rad)}.card{border-top-color:var(--a2)}.call{border-left-color:var(--a2)}.body h3{color:var(--a1)}th{background:var(--a1)}' +
      '.lg{position:absolute;left:14mm;top:13mm;z-index:4;display:inline-block;padding:3mm 4mm;background:#fff;border-radius:calc(var(--rad) / 1.5)}.lg img{display:block;max-height:20mm;max-width:72mm}.lg.bare{background:none;padding:0}' +
      '.cv h1,.op h2,.ch .tab h2,.tc h2{' + up + '}' +
      (L === 'paper' ? '.cv{background:var(--paper)}.cv .ph{top:46mm;bottom:96mm;left:14mm;right:14mm;border-radius:var(--rad)}.cv h1{position:absolute;left:14mm;right:14mm;bottom:52mm;color:var(--a1);font-size:40pt;font-weight:800;line-height:1}.cv .yr{color:var(--a2)}.cv .sub{position:absolute;left:14mm;right:14mm;bottom:36mm;color:var(--ink);font-size:11pt;border-top:1.2mm solid var(--a2);padding-top:3mm}.cv .org{position:absolute;right:14mm;top:18mm;font-weight:700;color:var(--a1);font-size:9pt}'
       : L === 'block' ? '.cv{background:var(--a1);color:#fff}.cv .ph{top:auto;height:120mm;left:14mm;right:14mm;bottom:14mm;border-radius:var(--rad)}.cv h1{position:absolute;left:14mm;right:14mm;top:60mm;color:#fff;font-size:42pt;font-weight:800;line-height:1}.cv .yr{color:var(--a2)}.cv .sub{position:absolute;left:14mm;right:14mm;top:108mm;color:#fff;opacity:.88;font-size:11pt}.cv .org{position:absolute;right:14mm;top:18mm;font-weight:700;color:#fff;font-size:9pt}'
       : '.cv .sh{position:absolute;inset:0;background:linear-gradient(0deg,var(--a1) 0 30%,rgba(0,0,0,0) 72%)}.cv h1{position:absolute;left:14mm;right:14mm;bottom:50mm;color:#fff;font-size:44pt;font-weight:800;line-height:1;text-shadow:0 1mm 4mm rgba(0,0,0,.25)}.cv .yr{color:var(--a2)}.cv .sub{position:absolute;left:14mm;right:14mm;bottom:30mm;color:#fff;font-size:11pt;border-left:1.2mm solid var(--a2);padding-left:4mm}.cv .org{position:absolute;right:14mm;top:18mm;font-weight:700;color:#fff;font-size:9pt;text-shadow:0 .4mm 1.5mm rgba(0,0,0,.5)}') +
      '.tc .panel{padding:22mm 14mm}.tc h2{font-size:28pt;font-weight:800;color:var(--a1);margin-bottom:6mm}.tc li b{color:var(--a2)}' +
      '.op .sh{position:absolute;inset:0;background:linear-gradient(90deg,var(--a1) 0 38%,rgba(0,0,0,0) 85%)}.op .hl{position:absolute;left:14mm;top:110mm;background:var(--a2);color:#fff;font-weight:700;font-size:8pt;padding:1mm 3mm;border-radius:calc(var(--rad) / 2)}.op h2{position:absolute;left:14mm;top:122mm;width:120mm;color:#fff;font-size:36pt;font-weight:800;line-height:1.02}.op .bl{position:absolute;left:14mm;width:110mm;top:200mm;color:#fff;font-size:10pt}' +
      '.ch .tab{position:relative;background:var(--a1);color:#fff;padding:15mm 14mm 8mm;border-radius:0 0 var(--rad) 0;margin-right:16mm}.ch .tab h2{font-size:22pt;font-weight:800;line-height:1.1;padding-right:30mm}.ch .tab small{display:inline-block;color:var(--a1);background:var(--a4);font-weight:700;font-size:7pt;padding:.5mm 2mm;border-radius:calc(var(--rad) / 2);margin-bottom:2mm}.ch .tab .tl{position:absolute;right:6mm;top:6mm;background:#fff;padding:1.5mm 2mm;border-radius:calc(var(--rad) / 2)}.ch .tab .tl img{display:block;max-height:8mm;max-width:28mm}' +
      '.ft img{height:4mm;vertical-align:middle;margin-right:2mm}' };
  }
  function css(st) {
    var v = STYLES[st][2], dark = !!v.dark, F = window.CHAMP_FONTS || {}, BC = st === 'brand' ? brandCss() : null;
    var fonts = ['Regular:400', 'SemiBold:600', 'ExtraBold:800', 'Light:300'].map(function (x) { var k = x.split(':'); return F['Poppins-' + k[0]] ? '@font-face{font-family:Poppins;font-weight:' + k[1] + ';src:url(data:font/ttf;base64,' + F['Poppins-' + k[0]] + ') format("truetype")}' : ''; }).join('');
    var c = (BC ? BC.imp : '') + fonts + ':root{--ink:' + v.ink + ';--a1:' + v.a1 + ';--a2:' + v.a2 + ';--a3:' + v.a3 + ';--a4:' + v.a4 + ';--paper:' + v.paper + ';--tint:' + v.tint + ';--grad:' + v.grad + ';--hf:' + v.head + ';--bf:' + v.body + '}' +
      '@page{size:A4;margin:0}*{box-sizing:border-box}html,body{margin:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}body{font-family:var(--bf);color:var(--ink);background:var(--paper);font-size:9.2pt;line-height:1.6}' +
      '.pg{width:210mm;min-height:297mm;position:relative;overflow:hidden;page-break-after:always;break-after:page;background:var(--paper)}.pg:last-child{page-break-after:auto}.pg.flow{min-height:0;page-break-after:auto;break-after:auto;padding-bottom:4mm}.pg.flow .ft{display:none}.op,.cv,.tc{break-before:page}' +
      '.toc.long{columns:2;column-gap:8mm}.toc.long li{font-size:8.2pt;padding:1.3mm 0;break-inside:avoid}.tc.long .panel{left:12mm;width:auto}' +
      '.ph{position:absolute;inset:0;background-size:cover;background-position:center}.ft{position:absolute;bottom:7mm;right:12mm;font-size:7pt;opacity:.75}.hd{display:flex;justify-content:space-between;font-size:7pt;letter-spacing:.04em;padding:8mm 14mm 0;opacity:.8}' +
      'h1,h2,h3,h4{font-family:var(--hf);margin:0}p{margin:0 0 2.6mm;text-align:justify;hyphens:auto}.body{padding:8mm 14mm 16mm}.body h3{font-size:12pt;margin:6mm 0 2.5mm;color:var(--a1)}.body h4{font-size:10pt;margin:3mm 0 1.5mm}ul{padding-left:5mm;margin:0 0 3mm}li{margin-bottom:1mm}' +
      '.lead{font-size:11pt;font-weight:300;line-height:1.5;margin-bottom:4mm}.cols{columns:2;column-gap:7mm}.cols>*{break-inside:avoid-column}' +
      '.ahead{position:relative;margin:9mm 3mm 8mm 0;break-inside:avoid;page-break-inside:avoid}.ahd-back{position:absolute;inset:0;transform:translate(3mm,3mm) rotate(.6deg);border-radius:6mm;background:linear-gradient(135deg,var(--a4),var(--a2));opacity:.55}' +
      '.ahd-card{position:relative;border-radius:6mm;overflow:hidden;color:#fff;background:linear-gradient(140deg,var(--a1) 0%,var(--a1) 25%,var(--a2) 100%);box-shadow:0 1.2mm 0 rgba(0,0,0,.12),0 7mm 16mm rgba(0,0,0,.28)}' +
      '.ahd-top{position:relative;height:42mm;background:center/cover no-repeat;display:flex;align-items:flex-end;padding:0 8mm 5mm}.ahd-top:after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.05) 0%,rgba(0,0,0,.55) 100%)}.ahd-top.nop{height:24mm;background:linear-gradient(120deg,var(--a1),var(--a2))}.ahd-top.nop:after{background:none}' +
      '.ahd-glow{position:absolute;right:-12mm;top:-16mm;width:58mm;height:58mm;border-radius:50%;background:radial-gradient(circle,var(--a4) 0%,transparent 68%);opacity:.55;z-index:1}' +
      '.ahd-t{position:relative;z-index:2;font-family:var(--hf);font-size:24pt;line-height:1.05;letter-spacing:-.01em;color:#fff;text-shadow:0 .6mm 2mm rgba(0,0,0,.35)}' +
      '.ahd-body p::first-letter{float:none!important;font:inherit!important;color:inherit!important;margin:0!important;padding:0!important;line-height:inherit!important}.ahd-body{padding:6mm 8mm 7mm;font-size:10pt;line-height:1.55}.ahd-body p{margin:0 0 3mm}.ahd-body p:last-child{margin-bottom:0}.ahd-body ul,.ahd-body ol{list-style:none;counter-reset:ahd;margin:4mm 0;padding:0;display:grid;gap:2.6mm}' +
      '.ahd-body li{counter-increment:ahd;position:relative;margin:0;padding:3mm 4mm 3mm 13mm;background:rgba(255,255,255,.12);border:.3mm solid rgba(255,255,255,.22);border-radius:3mm;break-inside:avoid}' +
      '.ahd-body li:before{content:counter(ahd);position:absolute;left:3.2mm;top:2.6mm;width:7mm;height:7mm;border-radius:50%;background:#fff;color:var(--a1);font:700 9.5pt/7mm var(--hf);text-align:center;box-shadow:0 .6mm 1.6mm rgba(0,0,0,.25)}' +
      '.team{display:grid;gap:4mm;margin:5mm 0 6mm;break-inside:avoid;grid-template-columns:1fr 1fr}.team.n3{grid-template-columns:1.4fr 1fr;grid-template-rows:auto auto}.team.n3 .tm:first-child{grid-row:span 2}.team.n3 .tm:first-child .tm-ph{aspect-ratio:auto;height:calc(100% - 7mm);min-height:60mm}.tm{margin:0}.tm-ph{position:relative;aspect-ratio:3/2;border-radius:4mm;background:var(--tint) center/cover no-repeat;box-shadow:0 1.5mm 5mm rgba(0,0,0,.18)}.tm-add{display:none}' +
      '.tm.empty .tm-ph{border:.5mm dashed var(--a2);box-shadow:none;display:flex;align-items:center;justify-content:center}.tm.empty .tm-add{display:block;color:var(--a2);font-size:9pt;font-weight:600}.tm figcaption{margin-top:1.8mm;font-size:8.5pt;line-height:1.35;opacity:.8;font-style:italic}@media print{.tm.empty{display:none}}' +
      '.dcap::first-letter{font-size:calc(1em + 6pt);font-weight:700;line-height:1}.stats{display:grid;gap:3mm;margin:4mm 0;break-inside:avoid}.st{padding:4mm;border-radius:3mm;background:var(--tint)}.st b{display:block;font-family:var(--hf);font-size:18pt;font-weight:800;line-height:1.1;color:var(--a1)}.st small{font-size:7.2pt;opacity:.85}' +
      '.cards{display:grid;gap:3.5mm;margin:3mm 0}.card{background:var(--tint);border-radius:3mm;padding:4mm;break-inside:avoid;border-top:1.2mm solid var(--a2)}.card b{display:block;margin-bottom:1mm}.tag{float:right;font-size:6.5pt;background:var(--a2);color:#fff;border-radius:9mm;padding:.5mm 2mm}' +
      '.call{background:var(--tint);border-left:1.6mm solid var(--a2);border-radius:2.5mm;padding:4mm 5mm;margin:3mm 0;break-inside:avoid}.call b.t{display:block;color:var(--a1);margin-bottom:1mm}.call.dark{background:var(--a1);color:#fff}.call.dark b.t{color:var(--a4)}.call.big{padding:6mm 7mm}.call.big b.t{font-size:15pt;margin-bottom:2.5mm}' +
      'table{width:100%;border-collapse:collapse;margin:2mm 0 4mm;font-size:7.6pt;break-inside:auto}th{background:var(--a1);color:#fff;text-align:left;padding:1.8mm 2.2mm;font-weight:600}td{padding:1.6mm 2.2mm;border-bottom:.2mm solid rgba(0,0,0,.12)}tr{break-inside:avoid}tr:nth-child(even) td{background:var(--tint)}' +
      'td.G{background:#15803D!important;color:#fff;text-align:center}td.A{background:#D97706!important;color:#fff;text-align:center}td.R{background:#B91C1C!important;color:#fff;text-align:center}td.tot{font-weight:700}' +
      '.tnote{font-size:7pt;font-style:italic;opacity:.75;margin:-2mm 0 4mm}.cvnote{position:absolute;left:14mm;right:14mm;bottom:8mm;font-size:7pt;color:#fff;text-shadow:0 .4mm 1.5mm rgba(0,0,0,.6);z-index:5}.cvhead{position:absolute;right:14mm;top:22mm;text-align:right;font-size:7pt;color:#fff;text-shadow:0 .4mm 1.5mm rgba(0,0,0,.6);z-index:5}.fig{margin:3mm 0 5mm;text-align:center;break-inside:avoid}.fig img{max-width:100%;max-height:120mm;border-radius:2mm}.fig.bare img{border-radius:0;max-height:150mm}.cap{font-size:7pt;text-transform:uppercase;letter-spacing:.05em;font-weight:600;opacity:.75;margin-bottom:1.5mm}' +
      '.sign{display:grid;grid-template-columns:1fr 1fr;gap:4mm}.sg{background:var(--tint);border-radius:3mm;padding:4mm 5mm;break-inside:avoid}.sg .ln{margin-top:10mm;border-top:.3mm solid currentColor;padding-top:1mm;font-size:6.5pt}' +
      '.strip{height:42mm;background-size:cover;background-position:center;margin:4mm -14mm -16mm;break-inside:avoid}.inph{height:60mm;background-size:cover;background-position:center;border-radius:3mm;margin:3mm 0 5mm;break-inside:avoid}' +
      '.toc li{list-style:none;display:flex;align-items:baseline;gap:3mm;padding:2.2mm 0;border-bottom:.25mm solid rgba(0,0,0,.12);font-size:10pt}.toc li i{flex:1}.toc li b{font-weight:600}.toc .pt{margin-top:4mm;font-size:7.5pt;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--a2);border:0}' +
      '@media screen{body{background:#5b5b5b}.pg{margin:6mm auto;box-shadow:0 2mm 9mm rgba(0,0,0,.45)}}';
    // ---- each style's own covers, openers and chapter headers
    if (st === 'national') c += '.cv .band{position:absolute;left:0;right:0;bottom:0;height:120mm;background:linear-gradient(120deg,#151a52,#2346d4 55%,#5a2bd6);clip-path:polygon(0 30%,100% 0,100% 100%,0 100%)}' +
      '.cv h1{position:absolute;left:30mm;bottom:58mm;background:#2b5a2f;color:#fff;border-radius:6mm;padding:5mm 9mm;font-size:34pt;font-weight:800;line-height:1.08;max-width:150mm}.cv .sub{position:absolute;left:30mm;bottom:40mm;color:#dfe6ff;font-size:11pt}.cv .org{position:absolute;right:12mm;top:12mm;background:#fff;color:#2346d4;font-weight:800;font-style:italic;padding:3mm 5mm;border-radius:1mm;font-size:10pt}' +
      '.tc .panel{position:absolute;right:12mm;top:14mm;bottom:14mm;width:132mm;background:var(--grad);border-radius:0 12mm 0 12mm;padding:12mm 12mm}.tc h2{font-size:28pt;font-weight:400;margin-bottom:6mm}.tc li{border:0}.tc li b{text-decoration:underline}' +
      '.op h2{position:absolute;right:14mm;left:14mm;top:118mm;text-align:right;color:#fff;font-size:44pt;font-weight:800;line-height:1;text-shadow:0 1mm 4mm rgba(0,0,0,.35)}.op .hl{position:absolute;right:14mm;top:150mm;max-width:120mm;background:#2346d4;color:#fff;font-weight:700;font-size:15pt;line-height:1.15;padding:2mm 3mm;text-align:right}.op .bl{position:absolute;left:14mm;right:14mm;bottom:22mm;color:#fff;font-size:10pt;text-shadow:0 .5mm 2mm rgba(0,0,0,.6)}' +
      '.ch .tab{margin:0 22mm 0 0;padding:16mm 14mm 9mm;border-radius:0 0 14mm 0;color:#fff}.ch .tab h2{font-size:22pt;font-weight:400;line-height:1.15}.ch .tab small{display:block;opacity:.8;margin-bottom:1mm;font-size:7.5pt;letter-spacing:.06em;text-transform:uppercase}.ch.alt{background:var(--tint)}';
    if (st === 'horizon') c += '.cv .diag{position:absolute;inset:0;background:linear-gradient(115deg,rgba(11,42,91,.93) 0 42%,rgba(15,158,143,.55) 42% 55%,transparent 55%)}.cv h1{position:absolute;left:14mm;bottom:52mm;color:#fff;font-size:44pt;font-weight:800;line-height:.98;max-width:120mm}.cv .sub{position:absolute;left:14mm;bottom:38mm;color:#bfe9e3;font-size:11pt;font-style:italic}.cv .org{position:absolute;left:14mm;top:14mm;color:#fff;font-weight:800;letter-spacing:.12em;text-transform:uppercase}' +
      '.tc .panel{padding:22mm 14mm}.tc h2{font-size:26pt;color:var(--a1);margin-bottom:6mm}.op .diag{position:absolute;inset:0;background:linear-gradient(115deg,rgba(11,42,91,.92) 0 48%,transparent 48%)}.op h2{position:absolute;left:14mm;top:120mm;width:100mm;color:#fff;font-size:34pt;font-weight:800;line-height:1.02}.op .hl{position:absolute;left:14mm;top:104mm;color:#9fe3d8;font-weight:600;letter-spacing:.16em;text-transform:uppercase;font-size:8pt}.op .bl{position:absolute;left:14mm;width:95mm;top:170mm;color:#dfe9f5}' +
      '.ch .tab{height:58mm;position:relative;background-size:cover;background-position:center;color:#fff;padding:18mm 14mm 0}.ch .tab:before{content:"";position:absolute;inset:0;background:linear-gradient(100deg,rgba(11,42,91,.94) 0 55%,rgba(11,42,91,.3))}.ch .tab>*{position:relative}.ch .tab h2{font-size:22pt;font-weight:800}.ch .tab small{color:#9fe3d8;text-transform:uppercase;letter-spacing:.14em;font-size:7.5pt;font-weight:600}.ch .tab.nophoto{background:var(--grad)}';
    if (st === 'canopy') c += '.cv{background:var(--a1)!important;color:#f7f4ee}.cv .arch{position:absolute;right:14mm;top:20mm;width:110mm;height:190mm;background-size:cover;background-position:center;border-radius:55mm 55mm 0 0}.cv h1{position:absolute;left:14mm;bottom:60mm;font-size:42pt;font-weight:400;line-height:1;width:100mm}.cv .sub{position:absolute;left:14mm;bottom:40mm;width:90mm;font:italic 13pt Georgia,serif;color:#dfe7d2;border-left:2px solid #c9d8b0;padding-left:4mm}.cv .org{position:absolute;left:14mm;top:16mm;letter-spacing:.3em;text-transform:uppercase;font-size:7.5pt;color:#c9d8b0}' +
      '.tc .panel{padding:22mm 18mm}.tc h2{font-size:30pt;font-weight:400;color:var(--a1);margin-bottom:6mm}.tc li{font-family:Georgia,serif;font-size:11.5pt}.op{background:var(--a1)!important}.op .arch{position:absolute;left:14mm;right:14mm;top:16mm;height:150mm;background-size:cover;background-position:center;border-radius:0 40mm 0 0}.op h2{position:absolute;left:14mm;top:182mm;color:#f7f4ee;font-size:34pt;font-weight:400;line-height:1.05;width:160mm}.op .hl{position:absolute;left:14mm;top:172mm;color:#c9d8b0;letter-spacing:.2em;text-transform:uppercase;font-size:7.5pt}.op .bl{position:absolute;left:14mm;top:232mm;width:150mm;color:#dfe7d2;font:italic 11pt Georgia,serif}' +
      '.ch .tab{padding:18mm 14mm 4mm;border-bottom:.4mm solid #cfc7b6;margin:0 14mm;padding-left:0;padding-right:0}.ch .tab h2{font-size:26pt;font-weight:400;color:var(--a1)}.ch .tab small{color:var(--a2);text-transform:uppercase;letter-spacing:.14em;font-size:7.5pt;font-weight:600}.body p:first-of-type:first-letter{float:left;font:400 30pt/0.8 Georgia,serif;color:var(--a1);margin:1mm 2mm 0 0}.inph{border-radius:0 24mm 0 0}';
    if (st === 'atlas') c += '.call b.t{color:var(--a2)}body{color:#e9eef7}.st{background:#121b33;border-left:1mm solid var(--a2)}.st b{color:#fff}.card,.call,.sg{background:#121b33;color:#dbe4f3}.card{border-top-color:var(--a3)}th{background:#22d3ee;color:#0a1020}tr:nth-child(even) td{background:#121b33}td{border-color:#1f2a47}.body h3{color:var(--a2)}' +
      '.cv .sh{position:absolute;inset:0;background:linear-gradient(0deg,rgba(10,16,32,.97) 0 30%,rgba(10,16,32,.15) 70%)}.cv h1{position:absolute;left:14mm;bottom:42mm;font-size:56pt;font-weight:900;line-height:.9;color:#fff}.cv h1 em{font-style:normal;color:var(--a2)}.cv .sub{position:absolute;left:14mm;bottom:24mm;border-left:1mm solid var(--a3);padding-left:4mm;color:#dbe4f3}.cv .org{position:absolute;left:14mm;top:14mm;font-weight:800;letter-spacing:.14em;text-transform:uppercase}' +
      '.tc .panel{padding:22mm 14mm}.tc h2{font-size:28pt;font-weight:800;color:#fff;margin-bottom:6mm}.tc li{border-color:#1f2a47}.tc li b{color:var(--a2)}.op .sh{position:absolute;inset:0;background:linear-gradient(90deg,rgba(10,16,32,.95) 0 50%,rgba(10,16,32,.25))}.op h2{position:absolute;left:14mm;top:126mm;width:120mm;font-size:36pt;font-weight:900;color:#fff;line-height:.98}.op .hl{position:absolute;left:14mm;top:112mm;background:var(--a2);color:#0a1020;font-weight:700;font-size:7.5pt;padding:1mm 2.5mm;border-radius:1mm;text-transform:uppercase;letter-spacing:.08em}.op .bl{position:absolute;left:14mm;top:178mm;width:110mm;color:#c9d3e6}' +
      '.ch .tab{height:54mm;position:relative;background-size:cover;background-position:center;padding:18mm 14mm 0}.ch .tab:before{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(10,16,32,.96),rgba(10,16,32,.35))}.ch .tab>*{position:relative}.ch .tab h2{font-size:24pt;font-weight:900;color:#fff}.ch .tab small{display:inline-block;background:var(--a2);color:#0a1020;font-weight:700;font-size:7pt;padding:.6mm 2mm;border-radius:1mm;text-transform:uppercase;margin-bottom:2mm}.ch .tab.nophoto{background:var(--grad)}';
    if (st === 'aurora') c += '.pg{background:#fff}.aur{position:absolute;inset:0;z-index:1;pointer-events:none;mix-blend-mode:screen;background:radial-gradient(70mm 46mm at 18% 26%,rgba(44,245,160,.85),rgba(44,245,160,0) 70%),radial-gradient(84mm 50mm at 60% 14%,rgba(139,92,246,.8),rgba(139,92,246,0) 70%),radial-gradient(64mm 44mm at 90% 36%,rgba(255,79,216,.65),rgba(255,79,216,0) 70%),radial-gradient(96mm 40mm at 40% 42%,rgba(25,211,218,.6),rgba(25,211,218,0) 70%)}' +
      '' +
      '.night{background:radial-gradient(.45mm .45mm at 8% 12%,#fff,rgba(255,255,255,0)),radial-gradient(.45mm .45mm at 23% 7%,#fff,rgba(255,255,255,0)),radial-gradient(.45mm .45mm at 37% 19%,#fff,rgba(255,255,255,0)),radial-gradient(.45mm .45mm at 52% 9%,#fff,rgba(255,255,255,0)),radial-gradient(.45mm .45mm at 66% 15%,#fff,rgba(255,255,255,0)),radial-gradient(.45mm .45mm at 81% 6%,#fff,rgba(255,255,255,0)),radial-gradient(.45mm .45mm at 93% 18%,#fff,rgba(255,255,255,0)),radial-gradient(.45mm .45mm at 14% 31%,#fff,rgba(255,255,255,0)),radial-gradient(.45mm .45mm at 44% 27%,#fff,rgba(255,255,255,0)),radial-gradient(.45mm .45mm at 72% 29%,#fff,rgba(255,255,255,0)),radial-gradient(.45mm .45mm at 88% 40%,#fff,rgba(255,255,255,0)),radial-gradient(.45mm .45mm at 30% 44%,#fff,rgba(255,255,255,0)),radial-gradient(.45mm .45mm at 60% 38%,#fff,rgba(255,255,255,0)),radial-gradient(.45mm .45mm at 5% 52%,#fff,rgba(255,255,255,0)),radial-gradient(.45mm .45mm at 96% 58%,#fff,rgba(255,255,255,0)),linear-gradient(180deg,#050817 0,#0a1240 55%,#162565 100%)}' +
      '.cv{background:#050817!important;color:#fff}.cv .ph{position:absolute;inset:0;background-size:cover;background-position:center}.cv:after{content:"";position:absolute;inset:0;z-index:2;background:linear-gradient(180deg,rgba(5,8,23,.55) 0,rgba(5,8,23,0) 28%,rgba(5,8,23,.12) 52%,rgba(5,8,23,.92) 100%)}' +
      '.cv>.org,.cv>h1,.cv>.sub,.cv>.cvhead,.cv>.cvnote{z-index:3}.cv .org{position:absolute;left:14mm;right:14mm;top:16mm;color:#fff;letter-spacing:.28em;text-transform:uppercase;font-size:8pt;font-weight:700;text-align:left}' +
      '.cv h1{position:absolute;left:14mm;right:14mm;top:auto;bottom:50mm;margin:0;padding:0;display:block;color:#fff;text-align:left}.cv h1 span{display:block;font-size:52pt;font-weight:800;line-height:.95;letter-spacing:-.03em;text-shadow:0 1mm 6mm rgba(0,0,0,.35)}' +
      '.cv h1 b{display:block;font-size:76pt;font-weight:900;line-height:1;letter-spacing:-.04em;color:#2cf5a0;text-shadow:0 0 5mm rgba(124,77,255,.75),0 0 12mm rgba(25,195,218,.5);border:0;padding:0}' +
      '.cv .sub{position:absolute;left:14mm;right:44mm;bottom:22mm;text-align:left;color:#e7e9ff;font-size:11pt;font-weight:500;line-height:1.4;padding-top:4mm;border-top:1.4mm solid transparent;border-image:linear-gradient(90deg,#14d99a,#7c4dff,#ff4fd8) 1}' +
      '.op{background:#050817!important;color:#fff}.op .ph{position:absolute;inset:0;background-size:cover;background-position:center}.op:after{content:"";position:absolute;inset:0;z-index:2;background:linear-gradient(180deg,rgba(5,8,23,.3) 0,rgba(5,8,23,.05) 36%,rgba(5,8,23,.93) 80%)}' +
      '.op>.hl,.op>h2,.op>.bl{z-index:3}.op .hl{position:absolute;left:14mm;right:14mm;top:auto;bottom:96mm;text-align:left;font-size:9pt;font-weight:700;letter-spacing:.24em;text-transform:uppercase;color:#2cf5a0}' +
      '.op h2{position:absolute;left:14mm;right:14mm;top:auto;bottom:58mm;margin:0;text-align:left;font-size:46pt;font-weight:800;line-height:1;letter-spacing:-.02em;color:#fff}.op .bl{position:absolute;left:14mm;right:30mm;top:auto;bottom:24mm;text-align:left;color:#cfd3ff;font-size:10pt;line-height:1.5}' +
      '.tc{background:#050817!important;color:#fff}.tc:before{content:"";position:absolute;inset:0;background:radial-gradient(.45mm .45mm at 8% 12%,#fff,rgba(255,255,255,0)),radial-gradient(.45mm .45mm at 23% 7%,#fff,rgba(255,255,255,0)),radial-gradient(.45mm .45mm at 37% 19%,#fff,rgba(255,255,255,0)),radial-gradient(.45mm .45mm at 52% 9%,#fff,rgba(255,255,255,0)),radial-gradient(.45mm .45mm at 66% 15%,#fff,rgba(255,255,255,0)),radial-gradient(.45mm .45mm at 81% 6%,#fff,rgba(255,255,255,0)),radial-gradient(.45mm .45mm at 93% 18%,#fff,rgba(255,255,255,0)),radial-gradient(.45mm .45mm at 14% 31%,#fff,rgba(255,255,255,0)),radial-gradient(.45mm .45mm at 44% 27%,#fff,rgba(255,255,255,0)),radial-gradient(.45mm .45mm at 72% 29%,#fff,rgba(255,255,255,0)),radial-gradient(.45mm .45mm at 88% 40%,#fff,rgba(255,255,255,0)),radial-gradient(.45mm .45mm at 30% 44%,#fff,rgba(255,255,255,0)),radial-gradient(.45mm .45mm at 60% 38%,#fff,rgba(255,255,255,0)),radial-gradient(.45mm .45mm at 5% 52%,#fff,rgba(255,255,255,0)),radial-gradient(.45mm .45mm at 96% 58%,#fff,rgba(255,255,255,0)),linear-gradient(180deg,#050817 0,#0a1240 55%,#162565 100%)}.tc:after{content:"";position:absolute;left:-10mm;right:-10mm;top:-6mm;height:130mm;mix-blend-mode:screen;background:radial-gradient(70mm 46mm at 18% 26%,rgba(44,245,160,.85),rgba(44,245,160,0) 70%),radial-gradient(84mm 50mm at 60% 14%,rgba(139,92,246,.8),rgba(139,92,246,0) 70%),radial-gradient(64mm 44mm at 90% 36%,rgba(255,79,216,.65),rgba(255,79,216,0) 70%),radial-gradient(96mm 40mm at 40% 42%,rgba(25,211,218,.6),rgba(25,211,218,0) 70%);opacity:.85}' +
      '.tc .panel{position:relative;z-index:2;background:none!important;padding:18mm 16mm 14mm;color:#fff}.tc h2{font-size:34pt;font-weight:800;color:#fff;margin-bottom:5mm}.tc li{border:0;background:rgba(255,255,255,.07);border-radius:2.5mm;padding:1.5mm 3.5mm;margin-bottom:1mm;color:#fff}.tc.long li{padding:1mm 2.6mm;margin-bottom:.6mm}.tc.long h2{font-size:28pt;margin-bottom:3mm}' +
      '.tc li b{color:#2cf5a0;font-weight:800;text-decoration:none;border:0}.tc li.pt{background:none;color:#ff9be9;padding-left:0}.tc li i{border-color:rgba(255,255,255,.25)}.toc li>a:hover{background:rgba(255,255,255,.12)}' +
      '.ch .tab{margin:0;padding:15mm 14mm 9mm;border-radius:0;background:#060a26;color:#fff;position:relative;overflow:hidden;border:0}.ch .tab:before{content:"";position:absolute;inset:-12mm;mix-blend-mode:screen;background:radial-gradient(70mm 46mm at 18% 26%,rgba(44,245,160,.85),rgba(44,245,160,0) 70%),radial-gradient(84mm 50mm at 60% 14%,rgba(139,92,246,.8),rgba(139,92,246,0) 70%),radial-gradient(64mm 44mm at 90% 36%,rgba(255,79,216,.65),rgba(255,79,216,0) 70%),radial-gradient(96mm 40mm at 40% 42%,rgba(25,211,218,.6),rgba(25,211,218,0) 70%);opacity:.95}' +
      '.ch .tab>*{position:relative;z-index:1}.ch .tab h2{font-size:24pt;font-weight:800;color:#fff;letter-spacing:-.01em}.ch .tab small{color:#2cf5a0;font-weight:700;font-size:7.5pt;letter-spacing:.2em;text-transform:uppercase}' +
      '.st,.card,.call,.sg{background:linear-gradient(#fff,#fff) padding-box,linear-gradient(120deg,#14d99a,#19c3da 35%,#7c4dff 70%,#ff4fd8) border-box;border:.6mm solid transparent;border-radius:5mm;box-shadow:0 1.5mm 5mm rgba(40,30,120,.12)}.card{border-top:.6mm solid transparent}' +
      '.st b{color:#6d3dff;font-weight:800;font-size:24pt}.st:nth-child(3n+2) b{color:#0fb98a}.st:nth-child(3n) b{color:#e0359f}th{background:linear-gradient(90deg,#0b1446,#3b2a9f)!important;color:#fff}.inph{border-radius:6mm;box-shadow:0 2mm 7mm rgba(40,30,120,.25)}h3,h4{color:#3b2a9f}' +
      '.mgbar{display:block!important;position:absolute;left:-6mm;right:-6mm;height:6mm;z-index:4;pointer-events:none;background:linear-gradient(90deg,#14d99a,#19c3da 30%,#7c4dff 62%,#ff4fd8);opacity:.95}' +
      '.mgpn{background:#0b1446;color:#fff;box-shadow:0 0 3mm rgba(44,245,160,.65)}';
    if (st === 'signal') c += '.st{background:#fff;border-top:1.2mm solid #000;border-radius:0;padding:3mm 0}.st b{font-size:24pt;font-weight:900;letter-spacing:-.02em;color:#000}.card,.call,.sg{background:#fff;border-radius:0;border:0;border-top:1mm solid #000}.call{border-left:0}.tag{background:#ffd400;color:#000}th{background:#000}tr:nth-child(even) td{background:#f4f4f4}.body h3{color:#000;text-transform:uppercase;font-weight:900;letter-spacing:-.01em}' +
      '.mono{filter:saturate(1.08) contrast(1.03)}.cv .pic{position:absolute;inset:0;width:auto;height:auto;background-size:cover;background-position:center}.cv .pic.art{background:radial-gradient(60% 9% at 30% 46%,rgba(255,255,255,.75),rgba(255,255,255,0) 70%),radial-gradient(48% 7% at 72% 38%,rgba(255,255,255,.6),rgba(255,255,255,0) 70%),radial-gradient(70% 10% at 55% 58%,rgba(255,255,255,.55),rgba(255,255,255,0) 70%),radial-gradient(40% 6% at 20% 28%,rgba(255,255,255,.45),rgba(255,255,255,0) 70%),linear-gradient(180deg,#06337f 0,#0f5bc4 30%,#3f8ee0 55%,#8fbbe6 78%,#c9dcee 100%)}.cv:after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.42) 0,rgba(0,0,0,0) 26%,rgba(0,0,0,0) 42%,rgba(0,0,0,.55) 64%,rgba(0,0,0,.86) 100%);z-index:1}.cv>*:not(.pic){z-index:2}.cv h1{position:absolute;left:12mm;right:12mm;bottom:74mm;font-size:78pt;font-weight:900;line-height:.86;text-transform:uppercase;letter-spacing:-.05em;color:#fff;margin:0;text-shadow:0 .6mm 3mm rgba(0,0,0,.35)}.cv .yr{position:absolute;left:12mm;top:12mm;background:#ffd400;color:#000;font-size:34pt;font-weight:900;line-height:.85;padding:3mm 4.5mm 1.6mm;letter-spacing:-.04em}.cv .yr:empty{display:none}.cv .sub{position:absolute;left:12mm;bottom:22mm;width:130mm;border-top:1.6mm solid #ffd400;padding-top:3.5mm;font-weight:600;font-size:11.5pt;color:#fff;line-height:1.35}.cv .org{position:absolute;left:12mm;right:12mm;bottom:50mm;font-weight:800;font-size:17pt;color:#fff;letter-spacing:-.01em;line-height:1.15}' +
      '.tc .panel{padding:14mm 10mm}.tc h2{font-size:52pt;font-weight:900;text-transform:uppercase;letter-spacing:-.04em;margin-bottom:6mm}.tc li{border-top:.4mm solid #000;border-bottom:0}.tc li b{font-weight:900}.op .pic{position:absolute;left:0;right:0;top:0;height:170mm;background-size:cover;background-position:center}.op h2{position:absolute;left:10mm;top:180mm;font-size:44pt;font-weight:900;text-transform:uppercase;letter-spacing:-.04em;line-height:.9;width:185mm}.op .hl{position:absolute;left:10mm;top:166mm;background:#ffd400;font-weight:800;padding:1mm 3mm;font-size:9pt}.op .bl{position:absolute;left:10mm;top:250mm;width:150mm;font-weight:600}' +
      '.ch .tab{padding:14mm 10mm 4mm;border-bottom:1.4mm solid #000;margin:0 10mm;padding-left:0}.ch .tab h2{font-size:30pt;font-weight:900;text-transform:uppercase;letter-spacing:-.03em;line-height:.95}.ch .tab small{display:inline-block;background:#ffd400;font-weight:800;font-size:7.5pt;padding:.5mm 2mm;margin-bottom:2mm}.body{padding-left:10mm;padding-right:10mm}';
    if (BC) c += BC.css;
    if (dark) c += '.pg{background:#0a1020}';
    // the contents link to their pages; the report's name in the footer sits left, the page number (paginate) right, bigger and bold
    c += '.toc li>a{display:flex;align-items:baseline;gap:3mm;flex:1;min-width:0;color:inherit;text-decoration:none}.toc li.pt>a{display:block}.ft{right:auto;left:14mm}' +
      '.ch .body{-webkit-box-decoration-break:clone;box-decoration-break:clone}.mgpn{position:absolute;right:10mm;z-index:5;font:800 11pt/1 var(--hf);color:#111;background:rgba(255,255,255,.92);border-radius:2mm;padding:1.2mm 2.6mm;box-shadow:0 .3mm 1.2mm rgba(0,0,0,.18)}' +
      '.mgbar{display:none}@media screen{.mgpn,.mgbar{display:none!important}}.mg-measure .pg{margin:0!important;box-shadow:none!important}' +
      '.mgsc{position:absolute;left:0;right:0;height:0;z-index:6;pointer-events:none}.mgsc b{position:absolute;right:.8mm;top:-3.6mm;font:800 10.5pt/1 var(--hf);color:#111;background:#fff;border-radius:2mm;padding:1mm 1.8mm;box-shadow:0 .3mm 1.2mm rgba(0,0,0,.25)}' +
      '.mgsc.br{border-top:.5mm dashed rgba(120,120,120,.55)}.mg-measure .mgsc{display:none}@media print{.mgsc{display:none!important}}' +
      'html{scroll-behavior:smooth}.toc li>a{cursor:pointer;border-radius:1.5mm;transition:background .15s}.toc li>a:hover,.toc li>a:focus-visible{background:rgba(255,255,255,.35);text-decoration:underline;outline:none}@media print{.toc li>a:hover{background:none;text-decoration:none}}';
    // 🏢 the cover: the organisation's name large enough to read, its logo small and neat in the top right corner
    c += '.cv>.org{font-size:12pt!important;letter-spacing:.18em!important;right:70mm!important;line-height:1.35}.cv .cvlogo{position:absolute;right:9mm;top:6mm;height:6.5mm;max-width:30mm;z-index:6;display:flex;justify-content:flex-end}.cv .cvlogo img{height:100%;width:auto;max-width:30mm;object-fit:contain;filter:drop-shadow(0 .3mm 1mm rgba(0,0,0,.45))}';
    // the canopy cover: the title sits below the arched photo, never over it
    if (st === 'canopy') c += '.cv h1{top:216mm!important;bottom:auto!important;width:182mm!important;font-size:38pt!important}.cv .sub{top:236mm!important;bottom:auto!important;font-style:normal!important;font-weight:700!important;font-size:15pt!important;font-family:var(--bf)!important;letter-spacing:.01em;color:#f7f4ee!important}';
    return c;
  }

  // ---- the blocks of a chapter (as the studio holds them), in this style
  function blocks(D, ch, md, WD) {
    var stats = function (items) { return '<div class="stats" style="grid-template-columns:repeat(' + Math.min(4, items.length) + ',1fr)">' + items.map(function (x) { return '<div class="st"><b>' + esc(x.v) + '</b><small>' + esc(x.l) + '</small></div>'; }).join('') + '</div>'; };
    var cell = function (c0) { var c = c0 && typeof c0 === 'object' ? c0 : { t: c0 }; return '<td class="' + (c.rag || '') + (c.total ? ' tot' : '') + '"' + (c.right ? ' align="right"' : '') + '>' + (c.b ? '<b>' + esc(c.t) + '</b>' : esc(c.t == null ? '' : c.t)) + '</td>'; };
    var tbl = function (b) { if (!b.rows || !b.rows.length) return b.empty ? '<div class="call">' + esc(b.empty) + '</div>' : ''; return '<table><thead><tr>' + (b.head || []).map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + b.rows.map(function (r) { return '<tr>' + r.map(cell).join('') + '</tr>'; }).join('') + '</tbody></table>' + (b.note ? '<p class="tnote">' + esc(b.note) + '</p>' : ''); };
    return (ch.blocks || []).map(function (b) {
      if (b.t === 'p') return md(b.text); if (b.t === 'h') return '<h3>' + esc(b.text) + '</h3>'; if (b.t === 'stats') return stats(b.items || []);
      if (b.t === 'cards') return '<div class="cards" style="grid-template-columns:repeat(' + Math.max(1, Math.min(b.cols || 2, (b.items || []).length)) + ',1fr)">' + (b.items || []).map(function (c) { return '<div class="card">' + (c.tag ? '<span class="tag">' + esc(c.tag) + '</span>' : '') + '<b>' + esc(c.title) + '</b>' + md(c.text || '') + '</div>'; }).join('') + '</div>';
      // 🚀 a big callout (Looking Ahead) is a floating gradient panel: a photo header with the title, numbered steps on a raised card
      if (b.t === 'callout' && b.big) { var aph = D._aheadPh || '';
        return '<div class="ahead"><div class="ahd-back"></div><div class="ahd-card"><div class="ahd-top' + (aph ? '' : ' nop') + '"' + (aph ? ' style="background-image:url(' + aph + ')"' : '') + '><span class="ahd-glow"></span>' + (b.title ? '<b class="ahd-t">' + esc(b.title) + '</b>' : '') + '</div><div class="ahd-body">' + md(b.text || '') + '</div></div></div>'; }
      if (b.t === 'callout') return '<div class="call' + (b.dark ? ' dark' : '') + (b.big ? ' big' : '') + '">' + (b.title ? '<b class="t">' + esc(b.title) + '</b>' : '') + md(b.text || '') + '</div>';
      if (b.t === 'table') return (b.title ? '<h3>' + esc(b.title) + '</h3>' : '') + tbl(b);
      if (b.t === 'kv') return (b.title ? '<h3>' + esc(b.title) + '</h3>' : '') + tbl({ head: b.head || ['', ''], rows: (b.rows || []).map(function (r) { return [{ t: r[0], b: true }, r[1]]; }) });
      if (b.t === 'signoff') return '<div class="sgn" style="margin:14px 0 6px;break-inside:avoid">' + (b.img && b.img.url ? '<span role="img" aria-label="' + esc(b.name) + '" style="display:block;height:8.5mm;margin-left:-1mm;aspect-ratio:' + b.img.w + '/' + b.img.h + ';background:currentColor;-webkit-mask:url(' + b.img.url + ') left center/contain no-repeat;mask:url(' + b.img.url + ') left center/contain no-repeat;-webkit-print-color-adjust:exact;print-color-adjust:exact"></span>' : '<b>' + esc(b.name) + '</b>') + (b.role ? '<div style="font-weight:600;font-size:.9em">' + esc(b.role) + '</div>' : '') + (b.org ? '<div style="font-size:.9em;opacity:.75">' + esc(b.org) + '</div>' : '') + (b.issuer ? '<div style="font-size:.8em;font-style:italic;opacity:.7">Issued by the ' + esc(b.issuer) + '</div>' : '') + '</div>';
      if ((b.t === 'chart' || b.t === 'image') && b._img) return '<div class="fig' + (b._img.bare ? ' bare' : '') + '">' + (b.title ? '<div class="cap">' + esc(b.title) + '</div>' : '') + '<img src="' + b._img.url + '" alt="' + esc(b.title || '') + '"></div>';
      if (b.t === 'sign') return (b.title ? '<h3>' + esc(b.title) + '</h3>' : '') + (b.intro ? '<p>' + esc(b.intro) + '</p>' : '') + '<div class="sign">' + (b.rows || []).map(function (r) { return '<div class="sg"><small>' + esc(r.role) + '</small><br><b>' + esc(r.name || ' ') + '</b><div class="ln">' + esc(WD('signature')) + ' · ' + esc(WD('date')) + '</div></div>'; }).join('') + '</div>';
      return '';
    }).join('');
  }

  // ---- the whole document. P: { cover: url, ch: { chapter index: url } } (the photos); art: the drawn artwork when there is no photo
  function build(D, st, P, md, WD) {
    P = P || { ch: {} }; D._aheadPh = P.ahead || ''; D._team = P.team || []; var o = [], fill = function (u) { return u ? 'background-image:url(' + u + ')' : 'background:var(--grad)'; }, ART = D._art || {};
    var cover = P.cover || (ART.cover && ART.cover.url) || '', yr = D.year || (String(D.subtitle || '').match(/(FY)?\d{4}/) || [''])[0], name = D.title || '';
    var LG = st === 'brand' && BRAND && BRAND.logoUrl ? BRAND.logoUrl : '';   // the client's complete logo
    var foot = function () { return D.footer ? '<div class="ft">' + (LG ? '<img src="' + LG + '" alt="">' : '') + esc(D.footer) + '</div>' : ''; };   // the page number is on every page (paginate)
    if (st === 'national') o.push('<section class="pg cv"><div class="ph" style="' + fill(cover) + '"></div><div class="band"></div><div class="org">' + esc(name) + '</div><h1>' + esc(D.kicker || 'Sustainability Report') + (yr ? '<br>' + esc(yr) : '') + '</h1><div class="sub">' + esc(D.subtitle || '') + '</div></section>');
    else if (st === 'horizon') o.push('<section class="pg cv"><div class="ph" style="' + fill(cover) + '"></div><div class="diag"></div><div class="org">' + esc(name) + '</div><h1>' + esc(D.kicker || 'ESG Report') + (yr ? '<br>' + esc(yr) : '') + '</h1><div class="sub">' + esc(D.subtitle || '') + '</div></section>');
    else if (st === 'canopy') o.push('<section class="pg cv"><div class="arch" style="' + fill(cover) + '"></div><div class="org">' + esc(name) + '</div><h1>' + esc(D.kicker || 'ESG Report') + (yr ? ' ' + esc(yr) : '') + '</h1><div class="sub">' + esc(D.subtitle || '') + '</div></section>');
    else if (st === 'atlas') o.push('<section class="pg cv"><div class="ph" style="' + fill(cover) + '"></div><div class="sh"></div><div class="org">' + esc(name) + '</div><h1>' + esc(D.kicker || 'ESG Report') + (yr ? '<br><em>' + esc(yr) + '</em>' : '') + '</h1><div class="sub">' + esc(D.subtitle || '') + '</div></section>');
    else if (st === 'aurora') o.push('<section class="pg cv">' + (cover ? '<div class="ph" style="' + fill(cover) + '"></div>' : '<div class="ph night"></div>') + '<div class="aur"></div><div class="org">' + esc(name) + '</div><h1><span>' + esc(D.kicker || 'ESG Report') + '</span><b>' + esc(yr) + '</b></h1><div class="sub">' + esc(D.subtitle || '') + '</div></section>');
    else if (st === 'brand') o.push('<section class="pg cv"><div class="ph" style="' + fill(cover) + '"></div>' + ((BRAND || {}).layout === 'photo' || !(BRAND || {}).layout ? '<div class="sh"></div>' : '') + (LG ? '<div class="lg' + ((BRAND || {}).layout === 'paper' ? ' bare' : '') + '"><img src="' + LG + '" alt="' + esc(name) + '"></div>' : '') + '<div class="org">' + esc(LG ? '' : name) + '</div><h1>' + esc(D.kicker || 'ESG Report') + (yr ? ' <span class="yr">' + esc(yr) + '</span>' : '') + '</h1><div class="sub">' + esc(D.subtitle || '') + '</div></section>');
    else o.push('<section class="pg cv"><div class="pic mono' + (cover ? '' : ' art') + '"' + (cover ? ' style="' + fill(cover) + '"' : '') + '></div><h1>' + esc(D.kicker || 'ESG Report') + '</h1><div class="yr">' + esc(yr || '') + '</div><div class="org">' + esc(name) + '</div><div class="sub">' + esc(D.subtitle || '') + '</div></section>');
    var cvExtra = (D.coverLogo && st !== 'brand' ? '<div class="cvlogo"><img src="' + D.coverLogo + '" alt="' + esc(name) + '"></div>' : '') + (D.coverNote ? '<div class="cvnote">' + esc(D.coverNote) + '</div>' : '') + ((D.headRight || []).filter(Boolean).length ? '<div class="cvhead">' + (D.headRight || []).filter(Boolean).map(esc).join('<br>') + '</div>' : '');
    o[0] = o[0].replace(/<\/section>$/, cvExtra + '</section>');   // the cover keeps its notes (draft, narrative version)
    var chs = D.chapters || [];
    if (D.toc !== false) {
      var tocL = chs.map(function (ch, i) { return ch.divider ? '<li class="pt"><a href="#mgc-' + i + '">' + esc((ch.part ? ch.part + ': ' : '') + ch.title) + '</a></li>' : '<li><a href="#mgc-' + i + '"><span>' + esc(ch.title) + '</span><i></i><b data-pg="' + i + '">' + esc(String(ch.no || '').padStart(2, '0')) + '</b></a></li>'; }).join('');
      var tp = P.toc || P.cover || '';
      var longToc = chs.length > 18;
      o.push('<section class="pg tc' + (longToc ? ' long' : '') + '">' + (st === 'national' ? '<div class="ph" style="' + fill(tp) + '"></div>' : '') + '<div class="panel"><h2>' + esc(M.studio._.WD('contents')) + '</h2><ul class="toc' + (longToc ? ' long' : '') + '" style="padding:0">' + tocL + '</ul></div></section>');
    }
    var pi = 0, tabColour = ['var(--a1)', 'var(--a2)', 'var(--a3)', 'var(--a4)'];
    chs.forEach(function (ch, i) {
      var ph = P.ch[i] || '';
      if (ch.divider) { pi++;
        var lst = (ch.list || []).length ? '<div class="bl">' + (ch.list || []).map(function (x) { return esc(Array.isArray(x) ? x.filter(Boolean).join(' ') : x); }).join(' · ') + '</div>' : ch.blurb ? '<div class="bl">' + esc(ch.blurb) + '</div>' : '';
        var bg = st === 'canopy' ? '<div class="arch" style="' + fill(ph) + '"></div>' : st === 'aurora' ? (ph ? '<div class="ph" style="' + fill(ph) + '"></div>' : '<div class="ph night"></div>') + '<div class="aur"></div>' : st === 'signal' ? '<div class="pic mono" style="' + fill(ph) + '"></div>' : '<div class="ph" style="' + fill(ph) + '"></div>' + (st === 'horizon' ? '<div class="diag"></div>' : st === 'atlas' || st === 'brand' ? '<div class="sh"></div>' : '');
        o.push('<section class="pg op" id="mgc-' + i + '">' + bg + '<div class="hl">' + esc(ch.part || '') + '</div><h2>' + esc(ch.title) + '</h2>' + lst + '</section>'); return; }
      var isLead = P.lead === i, lph = isLead ? ph : ''; if (isLead) ph = '';   // 👤 the leader's portrait is never cropped into a band: it sits whole beside the message, any shape
      var tabStyle = st === 'national' ? 'background:' + tabColour[pi % 4] : (st === 'horizon' || st === 'atlas') && ph ? 'background-image:url(' + ph + ')' : '';
      var tab = '<div class="tab' + ((st === 'horizon' || st === 'atlas') && !ph ? ' nophoto' : '') + '" style="' + tabStyle + '">' + (LG ? '<span class="tl"><img src="' + LG + '" alt=""></span>' : '') + '<small>' + esc(ch.kicker || D.short || '') + '</small><h2>' + esc(ch.title) + '</h2></div>';
      var fig = lph ? '<figure class="lport" style="float:left;margin:4px 22px 10px 0;max-width:42%"><img src="' + lph + '" alt="" style="display:block;max-width:100%;max-height:105mm;width:auto;height:auto;border-radius:10px;box-shadow:0 2px 10px rgba(0,0,0,.12)"></figure>' : '';
      var inner = (ch.lead ? '<p class="lead">' + esc(ch.lead) + '</p>' : '') + blocks(D, ch, md, WD);
      // 👥 Our people: the consultants' photos in 2, 3 or 4 frames, with name and role; an empty frame waits for a photo (not printed)
      if (ch.ppl && (D._team || []).length) { var caps = ((D.team || {}).items || []), tg = '<div class="team n' + D._team.length + '">' + D._team.map(function (u, i) { var c = String((caps[i] || {}).c || '').trim();
          return '<figure class="tm' + (u ? '' : ' empty') + '"><div class="tm-ph" data-ph="team:' + i + '"' + (u ? ' style="background-image:url(' + u + ')"' : '') + '><span class="tm-add">Photo of consultants at work</span></div>' + (c ? '<figcaption>' + esc(c) + '</figcaption>' : '') + '</figure>'; }).join('') + '</div>';
        var kp = inner.search(/<p[ >]/); inner = kp >= 0 ? inner.slice(0, kp) + tg + inner.slice(kp) : tg + inner; }
      // ✍ the leader's message opens with a larger, bold first letter (6 pt above the text)
      if (isLead || ch.ldr) inner = inner.replace(/<p(?![^>]*class="lead")( class="([^"]*)")?([ >])/, function (m0, c1, cls, end) { return '<p class="dcap' + (cls ? ' ' + cls : '') + '"' + end; });
      if (fig) { var k = inner.search(/<p[ >]/); inner = k >= 0 ? inner.slice(0, k) + fig + inner.slice(k) : fig + inner; }
      var photoIn = ph && (st === 'national') ? '<div class="strip" style="background-image:url(' + ph + ')"></div>' : ph && (st === 'canopy' || st === 'aurora' || st === 'signal' || st === 'brand') ? '<div class="inph' + (st === 'signal' ? ' mono' : '') + '" style="background-image:url(' + ph + ')"></div>' : '';
      // a short chapter (little text, no table or figure) lets the next one follow on the same page: no near-empty pages
      var next = chs[i + 1], short = !(photoIn && st !== 'national') && inner.replace(/data:[^"')]+/g, '').length < 1600 && !/<table|class="fig[" ]|class="cards"/.test(inner) && next && !next.divider;
      o.push('<section class="pg ch' + (short ? ' flow' : '') + (st === 'national' && i % 3 === 1 ? ' alt' : '') + '" id="mgc-' + i + '">' + tab + '<div class="body">' + (st === 'canopy' || st === 'aurora' || st === 'signal' || st === 'brand' ? photoIn : '') + inner + (st === 'national' ? photoIn : '') + '</div>' + foot() + '</section>');
    });
    var RTL = !!(window.ChampI18n && window.ChampI18n.rtl && window.ChampI18n.rtl(D.lang || 'en'));
    return '<!DOCTYPE html><html lang="' + esc(D.lang || 'en') + '"' + (RTL ? ' dir="rtl"' : '') + '><head><meta charset="utf-8"><title>' + esc(fileTitle(D)) + '</title><style>' + css(st) + (RTL ? '.body,.toc,.cards,.call,.stats{direction:rtl;text-align:right}th,td{text-align:right}ul{padding-left:0;padding-right:5mm}' : '') + '</style></head><body>' + o.join('') + (M.studio && M.studio._ && M.studio._.closingHtml ? M.studio._.closingHtml(D) : '') + '</body></html>';
  }

  // ---- 🖼 the photos: the user's first, then what the AI's plan asks for (each fetched once, made smaller in the browser)
  var shrink = function (src) { return new Promise(function (ok) { var im = new Image(); im.onload = function () { var k = Math.min(1, 1600 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); ok(c.toDataURL('image/jpeg', 0.82)); }; im.onerror = function () { ok(null); }; im.src = src; }); };
  // which group of photos a chapter belongs to: E, S, G, or '' (general)
  function pillarOf(c) {
    var kind = function (t) { t = String(t || '').toLowerCase();
      if (/environment|climate|emission|carbon|energy|water|waste|biodiversity|nature|pollution|circular/.test(t)) return 'E';
      if (/social|people|workforce|health|safety|human rights|communit|diversity|inclusion|labour|supplier|customer/.test(t)) return 'S';
      if (/governance|ethic|board|integrity|cyber|privacy|tax|compliance/.test(t)) return 'G';
      return ''; };
    return kind(c.part) || kind(c.title); }
  // 👥 the consultant photos for "Our people": up to four places (2, 3 or 4 shown), a photo you chose in the magazine first
  function teamOf(D, pins) { var T = D.team || {}, n = [2, 3, 4].indexOf(+T.n) >= 0 ? +T.n : 4, out = [];
    if (!(D.chapters || []).some(function (c) { return c.ppl; })) return [];
    for (var i = 0; i < n; i++) out.push((pins || {})['team:' + i] || (((T.items || [])[i] || {}).u) || ''); return out; }
  function photos(D, say) {
    var chs = (D.chapters || []).map(function (c) { return { title: c.title, part: c.part || '', divider: !!c.divider }; }), own = (D.photos || []).slice();
    var P = { ch: {}, credits: [], plan: null }, pins0 = D.pins || {};
    // 📐 a saved layout covers every place (the cover and every chapter): the same photos, no AI search
    if (pins0.cover && (D.chapters || []).every(function (c, i) { return pins0['ch:' + i]; })) { P.cover = pins0.cover; (D.chapters || []).forEach(function (c, i) { P.ch[i] = pins0['ch:' + i]; if (c.ldr || /^Message from/i.test(c.title || '')) P.lead = i; }); P.ahead = pins0.ahead || ''; P.team = teamOf(D, pins0); P.plan = { source: 'layout' }; return Promise.resolve(P); }
    return M.api('esgPhotoPlan', { org: D.title, industry: D.industry || '', country: D.country || '', title: D.kicker + ' ' + (D.subtitle || ''), chapters: chs }).catch(function () { return { cover: (D.industry || '') + ' sustainability', chapters: [] }; }).then(function (plan) {
      P.plan = plan; var jobs = [{ k: 'cover', q: plan.cover }].concat((plan.chapters || []).map(function (c) { return { k: c.i, q: c.q }; })), n = jobs.length, done = 0;
      var sets = D.photoSets || { gen: own, E: [], S: [], G: [] }, gen = (sets.gen || []).slice(), pil = { E: (sets.E || []).slice(), S: (sets.S || []).slice(), G: (sets.G || []).slice() };
      var take = function (i, u) { P.ch[i] = u; jobs = jobs.filter(function (j) { return j.k !== i; }); };
      // 📌 the photos you chose in the magazine (Swap photos) come first, in the same places
      var pins = D.pins || {}; if (pins.cover) { P.cover = pins.cover; jobs = jobs.filter(function (j) { return j.k !== 'cover'; }); }
      (D.chapters || []).forEach(function (c, i) { if (pins['ch:' + i]) { take(i, pins['ch:' + i]); if (c.ldr || /^Message from/i.test(c.title || '')) P.lead = i; } });
      if (sets.leader) (D.chapters || []).forEach(function (c, i) { if ((c.ldr || /^Message from/i.test(c.title || '')) && !P.ch[i]) { take(i, sets.leader); P.lead = i; } });   // the CEO's (or CSO's) portrait opens their message
      if (gen.length && !P.cover) { P.cover = gen.shift(); jobs = jobs.filter(function (j) { return j.k !== 'cover'; }); }   // your photos: the cover first
      var hasParts = (D.chapters || []).some(function (c) { return c.divider; });
      // 1. each chapter takes a photo from its own group (Environment, Social, Governance) while there are some
      (D.chapters || []).forEach(function (c, i) { var p = c.pil != null ? c.pil : pillarOf(c); if (p && pil[p].length) take(i, pil[p].shift()); });
      // 2. general photos: the part openers (or, in a statement, the first chapters), then any chapter still without one
      (D.chapters || []).forEach(function (c, i) { if (!P.ch[i] && (c.divider || !hasParts) && gen.length) take(i, gen.shift()); });
      (D.chapters || []).forEach(function (c, i) { if (!P.ch[i] && gen.length) take(i, gen.shift()); });
      P.ahead = pins.ahead || gen.shift() || pil.E.shift() || pil.G.shift() || pil.S.shift() || '';   // 🚀 the Looking Ahead panel's photo
      P.team = teamOf(D, pins);
      var next = 0, run = function () { var j = jobs[next++]; if (!j) return Promise.resolve();
        return M.api('esgStockPhoto', { q: j.q, i: j.k === 'cover' ? 0 : 1, skip: 0 }).then(function (r) { return shrink(r.url).then(function (u) { if (u) { if (j.k === 'cover') P.cover = u; else P.ch[j.k] = u; P.credits.push(r.credit || ''); } }); }, function () {}).then(function () { done++; if (say) say('Finding photos… ' + done + ' of ' + n); return run(); }); };
      return Promise.all([run(), run(), run(), run()]).then(function () { return P; });   // four at a time
    });
  }

  // 🎨 the magazine tab's toolbar (not printed): 🖼 Swap photos, ⛶ Full screen, 🖨 Save as PDF and 🎨 Edit in Canva. Its code runs
  // INSIDE the magazine tab (a script written into it), so the buttons keep working whatever happens to the Champ tab (reloaded, in the
  // background, closed). The magazine talks back to Champ by message only: to keep a swapped photo for next time, and to search free photos.
  function magTools(cfg) {
    var d = document, w = window, $ = function (id) { return d.getElementById(id); }, slots = cfg.slots || {}, names = cfg.names || {}, lib = cfg.lib || [], orig = {};
    var esc = function (t) { return String(t || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    var tell = function (m) { try { if (w.opener && !w.opener.closed) { w.opener.postMessage(Object.assign({ champMag: cfg.id }, m), '*'); return true; } } catch (e) { /* Champ is gone */ } return false; };
    d.head.insertAdjacentHTML('beforeend', '<style>.cbar{position:fixed;top:10px;right:10px;z-index:2147483000;isolation:isolate;display:flex;gap:6px;font:600 13px/1.2 Poppins,Arial,sans-serif}.cbar>button{position:relative;border:0;border-radius:9px;padding:9px 13px;cursor:pointer;font:inherit;box-shadow:0 2px 10px rgba(0,0,0,.18)}.cbar .mgt-pdf,.cbar .mgt-fs{background:#fff;color:#111}.cbar .mgt-sw{background:#E8C04A;color:#111}.cbar .mgt-cv{background:linear-gradient(135deg,#00C4CC,#7D2AE8);color:#fff}' +
      '.cpop{position:fixed;top:56px;right:10px;z-index:2147483000;width:360px;max-width:calc(100vw - 20px);max-height:calc(100vh - 70px);overflow-y:auto;box-sizing:border-box;background:#fff;color:#1f2937;border-radius:12px;padding:14px 16px;box-shadow:0 8px 30px rgba(0,0,0,.25);font:13px/1.5 Poppins,Arial,sans-serif}.cpop h3{margin:0 0 8px;font-size:15px;font-family:Poppins,Arial,sans-serif}.cpop ol{margin:0 0 10px;padding-left:18px}.cpop li{margin-bottom:6px}.cpop .row{display:flex;gap:6px;justify-content:flex-end}.cpop button{border:1px solid #ddd;background:#fff;border-radius:8px;padding:7px 11px;cursor:pointer;font:inherit}.cpop button.go{background:#7D2AE8;border-color:#7D2AE8;color:#fff}' +
      'body.swapping [data-ph]{outline:3px dashed #E8C04A;outline-offset:-3px;cursor:pointer}body.swapping [data-ph]:hover{outline-style:solid;filter:brightness(1.06)}.cbar>button::before,.cbar>button::after{content:none!important;display:none!important}' +
      '.spick{position:fixed;top:0;right:0;bottom:0;z-index:2147483001;width:380px;max-width:92vw;background:#fff;color:#1f2937;box-shadow:-8px 0 30px rgba(0,0,0,.25);font:13px/1.5 Poppins,Arial,sans-serif;display:flex;flex-direction:column}.spick header{padding:14px 16px;border-bottom:1px solid #eee}.spick h3{margin:0;font-size:15px;font-family:Poppins,Arial,sans-serif}.spick .body{overflow-y:auto;padding:12px 16px;flex:1}.spick .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:6px 0 14px}.spick .grid button{border:2px solid transparent;border-radius:8px;padding:0;aspect-ratio:4/3;background:#eee center/cover no-repeat;cursor:pointer}.spick .grid button:hover,.spick .grid button:focus{border-color:#E8C04A}.spick label{font-weight:600;display:block;margin:8px 0 4px}.spick .row{display:flex;gap:6px}.spick input[type=text]{flex:1;border:1px solid #ddd;border-radius:8px;padding:7px 9px;font:inherit}.spick button.b{border:1px solid #ddd;background:#fff;border-radius:8px;padding:7px 11px;cursor:pointer;font:inherit}.spick button.go{background:#1d4a3a;border-color:#1d4a3a;color:#fff}.spick .note{color:#6b7280;font-size:12px}.spick footer{padding:12px 16px;border-top:1px solid #eee;display:flex;gap:6px;justify-content:space-between}' +
      '.stip{position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:2147483000;background:#1f2937;color:#fff;border-radius:9px;padding:8px 14px;font:13px Poppins,Arial,sans-serif;box-shadow:0 2px 10px rgba(0,0,0,.2)}@media print{.cbar,.cpop{display:none!important}.spick,.stip{display:none!important}body.swapping [data-ph]{outline:0!important}}</style>');
    // every photo in its place (the cover, or a chapter), so a swap changes all the copies of that photo
    var urlOf = function (el) { if (el.tagName === 'IMG') return el.getAttribute('src'); var m = String(el.style.backgroundImage || '').match(/url\(["']?(.*?)["']?\)/); return m ? m[1] : ''; };
    Array.prototype.forEach.call(d.querySelectorAll('[style*="background-image"], img'), function (el) { var u = urlOf(el), k = u && slots[u]; if (!k || (el.closest && el.closest('.cvlogo,.lg,.tl,.ft'))) return; el.setAttribute('data-ph', k); if (!orig[k]) orig[k] = u; });
    Array.prototype.forEach.call(d.querySelectorAll('[data-ph]'), function (el) { var k = el.getAttribute('data-ph'); if (!(k in orig)) orig[k] = urlOf(el); });   // places marked in the page itself (e.g. empty consultant frames)
    var canSwap = Object.keys(orig).length > 0;
    d.body.insertAdjacentHTML('beforeend', '<div class="cbar" role="toolbar" aria-label="Magazine">' + (canSwap ? '<button class="mgt-sw" type="button" id="cbSwap" aria-pressed="false">🖼 Swap photos</button>' : '') + '<button class="mgt-fs" type="button" id="cbFull">⛶ Full screen</button><button class="mgt-pdf" type="button" id="cbPdf">🖨 Save as PDF</button><button class="mgt-cv" type="button" id="cbCanva">🎨 Edit in Canva</button></div>');
    var tipF = function (t) { var o = $('swTip'); if (o) o.remove(); d.body.insertAdjacentHTML('beforeend', '<div class="stip" id="swTip" role="status">' + t + '</div>'); setTimeout(function () { var x = $('swTip'); if (x && x.textContent === t) x.remove(); }, 4000); };
    if (cfg.file) d.title = cfg.file;   /* the PDF is saved under this name */
    var shut = function () { ['cbPop', 'swPick'].forEach(function (id) { var o = $(id); if (o) o.remove(); }); };
    var print = function () { shut(); setTimeout(function () { w.focus(); w.print(); }, 60); };
    $('cbPdf').onclick = print;
    $('cbFull').onclick = function () { var e = d.documentElement; try { if (d.fullscreenElement) d.exitFullscreen(); else { var r = (e.requestFullscreen || e.webkitRequestFullscreen).call(e); if (r && r.catch) r.catch(function () { tipF('Press F11 for full screen'); }); } } catch (x) { tipF('Press F11 for full screen'); } };
    $('cbCanva').onclick = function () { var old = $('cbPop'); if (old) { old.remove(); return; } var p = $('swPick'); if (p) p.remove();
      d.body.insertAdjacentHTML('beforeend', '<div class="cpop" id="cbPop" role="dialog" aria-label="Edit in Canva"><h3>🎨 Open this magazine in Canva</h3><ol>' +
        '<li><b>Save it as a PDF</b>: press Save as PDF, choose <i>Save as PDF</i> as the printer, paper A4, margins None, and tick <i>Background graphics</i>.</li>' +
        '<li><b>Import it into Canva</b>: on Canva\'s home page press <i>Upload</i> (or drag the PDF onto the page), or <i>Create a design › Import file</i>.</li>' +
        '<li><b>Edit it</b>: every page becomes a Canva page. Swap a photo by dragging one from <i>Uploads</i> or <i>Photos</i> onto it, and click any text to change it.</li></ol>' +
        '<p style="margin:0 0 10px;color:#6b7280;font-size:12px">Canva may set some text in a similar font; your brand fonts can be picked in Canva.</p>' +
        '<div class="row"><button type="button" id="cbClose">Close</button><button type="button" id="cbPdf2">1. Save as PDF</button><button type="button" class="go" id="cbOpen">2. Open Canva</button></div></div>');
      $('cbClose').onclick = function () { $('cbPop').remove(); }; $('cbPdf2').onclick = print; $('cbOpen').onclick = function () { w.open('https://www.canva.com/', '_blank', 'noopener'); }; };
    if (!canSwap) return;
    var tip = function (t) { var o = $('swTip'); if (o) o.remove(); if (t) d.body.insertAdjacentHTML('beforeend', '<div class="stip" id="swTip" role="status">' + t + '</div>'); };
    var on = false, wait = {}, seq = 0;
    var toggle = function (v) { on = v; d.body.classList.toggle('swapping', on); $('cbSwap').setAttribute('aria-pressed', String(on)); $('cbSwap').textContent = on ? '✓ Done swapping' : '🖼 Swap photos'; tip(on ? 'Click any photo with a dashed outline to change it' : ''); if (!on) shut(); };
    $('cbSwap').onclick = function () { toggle(!on); };
    var put = function (k, u) { Array.prototype.forEach.call(d.querySelectorAll('[data-ph="' + k + '"]'), function (el) { if (el.tagName === 'IMG') el.src = u; else el.style.backgroundImage = u ? 'url("' + u + '")' : ''; var f = el.closest && el.closest('.tm'); if (f) f.classList.toggle('empty', !u); }); };
    var keep = function (k, m) { if (!tell(Object.assign({ kind: 'pin', slot: k }, m))) tip('Changed here. Open Champ again to keep it for the next magazine.'); };
    var shrink = function (src, ok) { var im = new Image(); im.onload = function () { var k = Math.min(1, 1600 / Math.max(im.width, im.height)), c = d.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); ok(c.toDataURL('image/jpeg', 0.82)); }; im.onerror = function () { ok(null); }; im.src = src; };
    w.addEventListener('message', function (e) { var m = e.data || {}; if (m.champMag !== cfg.id || m.kind !== 'stockRes' || !wait[m.ask]) return; wait[m.ask](m.items || []); delete wait[m.ask]; });
    var pick = function (k) { shut(); var stock = 0;
      d.body.insertAdjacentHTML('beforeend', '<aside class="spick" id="swPick" role="dialog" aria-label="Change photo"><header><h3>Change the photo for ' + esc(names[k] || 'this place') + '</h3></header><div class="body">' +
        (lib.length ? '<label>Your photos</label><div class="grid" id="swLib"></div>' : '<p class="note">Add your own photos under Photos for the report in Champ, and they show here.</p>') +
        '<label for="swFile">From your computer</label><input type="file" id="swFile" accept="image/*">' +
        '<label for="swQ">Find a free photo</label><div class="row"><input type="text" id="swQ" placeholder="e.g. rainforest, solar farm, team meeting"><button class="b go" type="button" id="swGo">Search</button></div><div class="grid" id="swStock"></div><p class="note" id="swCred"></p>' +
        '</div><footer><button class="b" type="button" id="swReset">Use the original</button><button class="b go" type="button" id="swClose">Done</button></footer></aside>');
      var g = $('swLib'); if (g) lib.forEach(function (u, i) { var b = d.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', 'Your photo ' + (i + 1)); b.style.backgroundImage = 'url("' + u + '")'; b.onclick = function () { put(k, u); keep(k, { i: i }); }; g.appendChild(b); });
      $('swClose').onclick = shut; $('swReset').onclick = function () { put(k, orig[k]); keep(k, { reset: true }); };
      $('swFile').onchange = function () { var f = this.files && this.files[0]; if (!f) return; var r = new FileReader(); r.onload = function () { shrink(r.result, function (u) { if (u) { put(k, u); keep(k, { u: u }); } }); }; r.readAsDataURL(f); };
      var search = function () { var q = $('swQ').value.trim(); if (!q) return; var box = $('swStock'), ask = ++seq; box.innerHTML = '<p class="note">Searching…</p>';
        wait[ask] = function (items) { stock += 6; box.innerHTML = items.length ? '' : '<p class="note">Nothing found: try other words.</p>';
          items.forEach(function (p) { var b = d.createElement('button'); b.type = 'button'; b.title = p.c || ''; b.setAttribute('aria-label', 'Free photo' + (p.c ? ': ' + p.c : '')); b.style.backgroundImage = 'url("' + p.u + '")'; b.onclick = function () { put(k, p.u); keep(k, { u: p.u }); $('swCred').textContent = p.c ? 'Photo: ' + p.c : ''; }; box.appendChild(b); }); };
        if (!tell({ kind: 'stock', q: q, skip: stock, ask: ask })) { delete wait[ask]; box.innerHTML = '<p class="note">Free photo search works while the Champ tab is open. Open Champ again, or pick from your photos or your computer.</p>'; } };
      $('swGo').onclick = search; $('swQ').onkeydown = function (e) { if (e.key === 'Enter') search(); };
    };
    // the photo under the pointer, even when a shading layer, a title or a band sits on top of it (the click lands on that, not the photo)
    var under = function (e) { var t = e.target, el = t.closest && t.closest('[data-ph]'); if (el) return el;
      var L = d.elementsFromPoint ? d.elementsFromPoint(e.clientX, e.clientY) : []; for (var i = 0; i < L.length; i++) { if (L[i].closest && L[i].closest('#swPick,.cbar,.cpop')) return null; var p = L[i].closest && L[i].closest('[data-ph]'); if (p) return p; } return null; };
    d.addEventListener('click', function (e) { if (!on) return; var t = e.target; if (t.closest && (t.closest('#swPick') || t.closest('.cbar') || t.closest('.cpop'))) return; var el = under(e); if (!el) return; e.preventDefault(); e.stopPropagation(); pick(el.getAttribute('data-ph')); }, true);
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape') shut(); });
  }
  // the magazine tab's toolbar, written into it with what it needs; Champ answers its messages while it is open
  var MAGS = {};
  function canvaBar(win, D, P2, lib) {
    var d = win.document, id = 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), slots = {}, names = {}; P2 = P2 || { ch: {} };
    if (P2.cover) { slots[P2.cover] = 'cover'; names.cover = 'the cover'; }
    Object.keys(P2.ch || {}).forEach(function (k) { var u = P2.ch[k]; if (u && !slots[u]) { slots[u] = 'ch:' + k; names['ch:' + k] = '“' + (((D.chapters || [])[+k] || {}).title || 'this chapter') + '”'; } });
    if (P2.ahead && !slots[P2.ahead]) { slots[P2.ahead] = 'ahead'; names.ahead = 'the Looking Ahead panel'; }
    (P2.team || []).forEach(function (u, i) { names['team:' + i] = 'consultant photo ' + (i + 1); if (u && !slots[u]) slots[u] = 'team:' + i; });
    MAGS[id] = { D: D, lib: (D.photoLib || []).slice() };
    var cfg = { id: id, file: String(fileTitle(D)).replace(/[\\/:*?"<>|]+/g, '-').slice(0, 120), slots: slots, names: names, lib: lib || [] };
    var sc = d.createElement('script'); sc.textContent = '(' + magTools.toString() + ')(' + JSON.stringify(cfg).replace(/</g, '\\u003c') + ');'; d.body.appendChild(sc);
  }
  if (!M._magMsg) { M._magMsg = true;
    window.addEventListener('message', function (e) { var m = e.data || {}, R = m && MAGS[m.champMag]; if (!R) return;
      if (m.kind === 'pin' && R.D.onPin) { var u = m.reset ? null : m.i != null ? R.lib[m.i] : m.u; if (m.reset || (typeof u === 'string' && /^data:image\//.test(u))) try { R.D.onPin(String(m.slot).slice(0, 20), u); } catch (x) { /* kept in that tab only */ } }
      if (m.kind === 'stock') { var q = String(m.q || '').slice(0, 80), skip = +m.skip || 0, got = [];
        Promise.all([0, 1, 2, 3, 4, 5].map(function (i) { return M.api('esgStockPhoto', { q: q, i: i, skip: skip + i }).then(function (r) { return shrink(r.url).then(function (u) { if (u) got.push({ u: u, c: r.credit || '' }); }); }, function () {}); }))
          .then(function () { try { e.source.postMessage({ champMag: m.champMag, kind: 'stockRes', ask: m.ask, items: got }, '*'); } catch (x) { /* the magazine tab closed */ } }); } }); }
  // 📄 paginate: work out where Chrome's print breaks the pages (A4, margins none), then put the real page numbers in the contents
  //  and a page number at the bottom right of every page but the cover and the back cover. Pages break before a cover, contents
  //  or part opener and after every page that is not a short "flow" chapter; a figure, card or table row is never split, so it
  //  moves to the next page when it would cross a page's foot. Returns the number of pages.
  function paginate(win) {
    var d = win.document, root = d.documentElement, body = d.body; if (!body) return 0;
    root.classList.add('mg-measure');   // as printed: the pages one under the other, no gaps
    [].forEach.call(d.querySelectorAll('.mgpn,.mgbar'), function (x) { x.remove(); });
    var pr = d.createElement('div'); pr.style.cssText = 'position:absolute;left:0;top:0;width:1px;height:297mm;visibility:hidden'; body.appendChild(pr);
    var H = pr.getBoundingClientRect().height, MM = H / 297; pr.remove();
    var secs = [].slice.call(d.querySelectorAll('body > section.pg')), pos = 0, prevAfter = 'page', at = {}, spans = [];
    secs.forEach(function (s) {
      var cs = win.getComputedStyle(s);
      var forced = prevAfter === 'page' || prevAfter === 'always' || cs.breakBefore === 'page' || cs.pageBreakBefore === 'always';
      if (forced && pos % H > 0.5) pos = Math.ceil(pos / H) * H;
      // a chapter that starts part-way down a page (after a short one): its background fills to that page's foot, not a whole page more (no empty page)
      if (pos % H > 0.5 && (parseFloat(cs.minHeight) || 0) > 0) s.style.minHeight = Math.max(0, Math.ceil(pos / H) * H - pos).toFixed(1) + 'px';
      var start = pos, top = s.getBoundingClientRect().top, add = 0;
      // the chapter text keeps its top and bottom space on every page it runs over (box-decoration-break: clone), so the page number has room
      var bd = s.querySelector(':scope > .body'), bcs = bd && win.getComputedStyle(bd), clone = bcs && /clone/.test(bcs.boxDecorationBreak || bcs.webkitBoxDecorationBreak || '');
      var pt = clone ? parseFloat(bcs.paddingTop) || 0 : 0, lim = H - (clone ? parseFloat(bcs.paddingBottom) || 0 : 0);
      var evs = [], newPage = function (absTop, rel) { add += H - (absTop % H) + pt; evs.push({ y: rel, page: Math.floor((start + rel + add) / H) + 1, add: add }); };   // evs: where, on screen, the next page begins
      // what cannot be split: figures, cards, call-outs (break-inside: avoid) and table rows; a table that runs on repeats its header row
      var pinned = function (e) { while (e && e !== s) { var ps = win.getComputedStyle(e).position; if (ps === 'absolute' || ps === 'fixed') return true; e = e.parentElement; } return false; };   // the footer, the photo panels: pinned to the page, they never move
      var keep = [].slice.call(s.querySelectorAll('*')).filter(function (e) { var b = win.getComputedStyle(e).breakInside; return (b === 'avoid' || b === 'avoid-page') && !pinned(e); });
      [].forEach.call(s.querySelectorAll('tbody > tr'), function (tr) { keep.push(tr); });
      keep = keep.filter(function (e) { return !keep.some(function (o) { return o !== e && o.contains(e); }); });
      var groups = keep.map(function (e) { var r = e.getBoundingClientRect(); return { box: e, t: r.top - top, h: r.height }; });
      // what can be split: the lines of each paragraph, list item and heading (Chrome keeps at least 2 lines either side of a break)
      var lines = new Map(), tw = d.createTreeWalker(s, 4), node, rg = d.createRange();
      while ((node = tw.nextNode())) {
        if (!/\S/.test(node.nodeValue) || keep.some(function (k) { return k.contains(node); }) || pinned(node.parentElement)) continue;
        var blk = node.parentElement; while (blk && blk !== s && /^inline/.test(win.getComputedStyle(blk).display)) blk = blk.parentElement;
        rg.selectNodeContents(node); var L = lines.get(blk) || []; lines.set(blk, L);
        [].forEach.call(rg.getClientRects(), function (r) { if (r.height < 1) return; var t = r.top - top, b = r.bottom - top, m = L.filter(function (x) { return Math.abs(x.t - t) < 2; })[0]; if (m) m.b = Math.max(m.b, b); else L.push({ t: t, b: b }); });
      }
      lines.forEach(function (L) { if (!L.length) return; L.sort(function (x, y) { return x.t - y.t; }); groups.push({ lines: L, t: L[0].t }); });
      groups.sort(function (x, y) { return x.t - y.t; });
      groups.forEach(function (g) {
        if (g.box) { if (g.h > lim - pt || g.h < 1) return; var at0 = start + g.t + add, pg0 = Math.floor(at0 / H) * H;
          if (at0 + g.h > pg0 + lim + 0.5) { if (g.box.classList.contains('strip')) { g.box.style.display = 'none'; return; }   // a chapter's closing photo band that would sit alone on a page of its own is left out
            newPage(at0, g.t); var th = g.box.tagName === 'TR' && g.box.closest('table') && g.box.closest('table').querySelector('thead'); if (th) add += th.getBoundingClientRect().height; }
          return; }
        var L = g.lines, n = L.length, pf = 0, guard = 0;
        while (pf < n && guard++ < 400) {
          var k = -1;
          for (var j = pf; j < n; j++) { var lt = start + L[j].t + add, pgT = Math.floor((start + L[pf].t + add) / H) * H; if (lt + (L[j].b - L[j].t) > pgT + lim + 0.5) { k = j; break; } }
          if (k < 0) break;
          if (k - pf < 2) k = pf;                                   // orphans: fewer than 2 lines would be left behind: they move too
          else if (n - k < 2 && k - pf >= 3) k = n - 2;             // widows: fewer than 2 lines would go over: take one more
          if (k === pf && pf > 0 && j === pf) { pf++; continue; }    // a line taller than the page: let it be
          newPage(start + L[k].t + add, L[k].t); pf = k;
        }
      });
      var minH = parseFloat(cs.minHeight) || 0, h = s.getBoundingClientRect().height, eff = add ? Math.max(minH, h + add) : h;
      // Chrome drops the space left after the last thing on a page (bottom margins and padding): it never starts a page of its own.
      //  So a chapter whose content ends on a page, with only that space spilling over, ends on that page too.
      var addAt = function (y) { var a = 0; evs.forEach(function (e) { if (e.y <= y + 0.5) a = e.add; }); return a; }, end = 0;
      [].forEach.call(s.querySelectorAll('*'), function (e) { if (e === bd || pinned(e) || e.classList.contains('mgpn') || e.classList.contains('mgsc')) return;
        var r = e.getBoundingClientRect(); if (r.height < 0.5) return; var t = r.top - top, b0 = r.bottom - top;
        end = Math.max(end, b0 + addAt(t)); });
      if (end > 0) { var endPage = Math.floor((start + end - 0.5) / H), boxPage = Math.floor((start + eff - 0.5) / H);
        if (boxPage > endPage) eff = Math.max(minH > 0 && minH <= (endPage + 1) * H - start ? minH : 0, Math.min(eff, (endPage + 1) * H - start)); }
      at[s.id || ''] = Math.floor(start / H) + 1;
      spans.push({ s: s, a: start, b: start + eff, evs: evs, sh: h });
      pos = start + eff; prevAfter = cs.breakAfter === 'auto' && cs.pageBreakAfter === 'always' ? 'page' : cs.breakAfter;
    });
    root.classList.remove('mg-measure');
    var pages = Math.max(1, Math.ceil((pos - 0.5) / H));
    [].forEach.call(d.querySelectorAll('[data-pg]'), function (b) { var n = at['mgc-' + b.getAttribute('data-pg')]; if (n) b.textContent = String(n).padStart(2, '0'); });
    var back = d.querySelector('section.cl-back'), backPage = back ? at[back.id || ''] || null : null;
    if (back && !back.id) { var sp = spans.filter(function (x) { return x.s === back; })[0]; if (sp) backPage = Math.floor(sp.a / H) + 1; }
    // each number goes inside the page's own section, near the foot of that page (a page whose foot is blank: its last section reaches down to it)
    for (var k = 2; k <= pages; k++) {
      if (k === backPage) continue;
      var foot = k * H, spot = foot - 12 * MM, sp = spans.filter(function (x) { return x.a <= spot && x.b >= spot + 6 * MM; })[0];
      if (!sp) { sp = spans.filter(function (x) { return x.a < foot; }).pop(); if (!sp) continue; sp.s.style.minHeight = Math.ceil(foot - sp.a) + 'px'; }
      var lab = d.createElement('div'); lab.className = 'mgpn'; lab.textContent = k; lab.style.top = (spot - sp.a).toFixed(2) + 'px'; sp.s.appendChild(lab);
      var bar = d.createElement('div'); bar.className = 'mgbar'; bar.style.top = (foot - 3.5 * MM - sp.a).toFixed(2) + 'px'; sp.s.appendChild(bar);   // a band along the page's foot (the Aurora glow)
    }
    // 🖥 the same numbers on the screen, where the pages run on without breaks: a line where each printed page ends, with its number
    [].forEach.call(d.querySelectorAll('.mgsc'), function (x) { x.remove(); });
    var marked = {};   // each page end once
    spans.forEach(function (sp, i) {
      var p0 = Math.floor(sp.a / H) + 1, p1 = Math.max(p0, Math.ceil((sp.b - 0.5) / H)), nx = spans[i + 1];
      var mark = function (page, y, line) { if (page < 2 || page === backPage || page > pages || marked[page]) return; marked[page] = 1;
        var m = d.createElement('div'); m.className = 'mgsc' + (line ? ' br' : ''); m.style.top = y.toFixed(1) + 'px'; m.innerHTML = '<b>' + page + '</b>'; sp.s.appendChild(m); };
      sp.evs.forEach(function (e) { mark(e.page - 1, e.y, true); });   // inside a long chapter: the page that ends here
      for (var q = p0; q < p1; q++) if (!sp.evs.some(function (e) { return e.page === q + 1; })) {   // a page end with nothing pushed over it (the page's own height carries on)
        var before = sp.evs.filter(function (e) { return e.page <= q; }), ad = before.length ? before[before.length - 1].add : 0;
        mark(q, q * H - sp.a - ad, true); }
      if (!(nx && Math.floor(nx.a / H) + 1 === p1)) mark(p1, sp.sh - 12 * MM, false);   // the chapter's last page (unless the next chapter carries on on it)
    });
    return pages;
  }
  // wait for the fonts and pictures, so the pages are measured as they print
  function whenLaidOut(win) {
    var d = win.document, imgs = [].slice.call(d.images || []).filter(function (im) { return !im.complete; });
    var pics = Promise.all(imgs.map(function (im) { return new Promise(function (ok) { im.onload = im.onerror = ok; }); }));
    var fonts = d.fonts && d.fonts.ready ? d.fonts.ready : Promise.resolve();
    return Promise.race([Promise.all([fonts, pics]), new Promise(function (ok) { setTimeout(ok, 4000); })]).then(function () { return new Promise(function (ok) { setTimeout(ok, 120); }); });
  }

  // 🪶 a light page to print: each picture is held once (a blob address) instead of copied into every page that shows it, and photos are
  //  cut to print size (2,200 pixels on the long side). A phone photo used on several pages had made the page hundreds of MB, and Chrome's
  //  print preview never finished loading.
  function lighten(h, win) {
    var seen = {}, list = []; String(h).replace(/data:image\/(?:jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+\/=]+/g, function (u) { if (!seen[u]) { seen[u] = 1; list.push(u); } return u; });
    if (!list.length || !win.URL || !win.URL.createObjectURL) return Promise.resolve(h);
    return Promise.resolve(lightList(list, win)).then(function (urls) {
      var map = {}; list.forEach(function (u, i) { map[u] = urls[i]; });
      return String(h).replace(/data:image\/(?:jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+\/=]+/g, function (u) { return map[u] || u; }); }).catch(function () { return h; });
  }
  // each picture once as a small blob (kept between magazines, so a second print is quick), given an address in the magazine's tab
  var LIGHT = new Map();
  function lightList(list, win) {
    var toBlob = function (u) { var b = atob(u.slice(u.indexOf(',') + 1)), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return new Blob([a], { type: u.slice(5, u.indexOf(';')) }); };
    var shrink = function (u) { if (u.length < 600000 || /^data:image\/(png|gif)/.test(u)) return Promise.resolve(toBlob(u));   // charts and small images as they are
      return new Promise(function (ok) { var im = new Image(); im.onload = function () { var k = Math.min(1, 2200 / Math.max(im.naturalWidth, im.naturalHeight)); if (k >= 1 && u.length < 1500000) return ok(toBlob(u));
          var c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
          c.toBlob(function (b) { ok(b || toBlob(u)); }, 'image/jpeg', 0.85); }; im.onerror = function () { ok(toBlob(u)); }; im.src = u; }); };
    return Promise.all(list.map(function (u) { if (!/^data:image\//.test(u || '')) return Promise.resolve(u);
      var b0 = LIGHT.get(u), pb = b0 ? Promise.resolve(b0) : shrink(u).then(function (b) { if (LIGHT.size > 60) LIGHT.clear(); LIGHT.set(u, b); return b; });
      return pb.then(function (b) { return win.URL.createObjectURL(b); }, function () { return u; }); }));
  }
  // the file name Chrome offers when saving: "Coral Sky Airways ESG Report 2026 (English)"
  function fileTitle(D) {
    if (D.fileBase) return D.fileBase;   // the document's own name, the same as its PDF and Word files
    var kind = String(D.kicker || 'Report').replace(/\b[a-z]/g, function (c) { return c.toUpperCase(); }).replace(/^Esg\b/, 'ESG'), yr = (String(D.year || '').match(/(19|20)\d{2}/) || String(D.subtitle || '').match(/(19|20)\d{2}/) || [''])[0];
    var L = (window.ChampI18n && window.ChampI18n.langs) || [], code = D.lang || 'en', nm = (L.filter(function (x) { return x[0] === code; })[0] || [code, code === 'en' ? 'English' : code])[1];
    return [D.title, kind, yr].filter(Boolean).join(' ') + ' (' + nm + ')';
  }
  // 📰 make it: the same document, prepared as for the PDF (charts drawn), photos found, then printed from a new tab
  function make(D, win, st, say) {
    (D.chapters || []).forEach(function (c) { if (c.pil == null) c.pil = pillarOf(c); if (c.ldr == null) c.ldr = /^Message from/i.test(c.title || ''); if (c.ppl == null) c.ppl = /^Our people\b/i.test(c.title || ''); });
    if (!(D.chapters || []).some(function (c) { return c.ppl; })) (D.chapters || []).some(function (c) { if (/^Social$/i.test(c.title || '')) { c.ppl = true; return true; } return false; });   // the Statement has no "Our people": its Social chapter takes the consultants' photos   // decided in English, before the text is translated (so every language gets the same pictures)
    st = STYLES[st] ? st : 'national'; var S = M.studio._;   // 'brand' is there only once the client's style is set (setBrand)
    return S.fonts().then(function () { return M.studio.translate(D); }).then(function () { return S.prep(D); }).then(function () { return D.noPhotos ? { ch: {} } : photos(D, say); }).then(function (P) {
      win.document.open();
      var keys = Object.keys(P.ch || {}), src = [P.cover].concat(keys.map(function (k) { return P.ch[k]; }), [P.ahead], P.team || []);
      return lightList(src, win).then(function (L) { var P2 = Object.assign({}, P, { cover: L[0], ch: {}, ahead: L[keys.length + 1] || '', team: (P.team || []).map(function (u, i) { return u ? L[keys.length + 2 + i] || '' : ''; }) }); keys.forEach(function (k, i) { P2.ch[k] = L[i + 1]; }); return { P: P, P2: P2 }; }, function () { return { P: P, P2: P }; });
    }).then(function (Q) { var P = Q.P, h = build(D, st, Q.P2, S.md, S.WD);
      return lighten(h, win).then(function (h2) { win.document.write(h2); win.document.close(); return { h: h, P: P, P2: Q.P2 }; });
    }).then(function (R) { var h = R.h, P = R.P;
      // the toolbar, with your photos to choose from as pictures in the magazine tab itself
      return lightList((D.photoLib || []).slice(0, 60), win).catch(function () { return D.photoLib || []; }).then(function (lib) {
        try { canvaBar(win, D, R.P2, lib); } catch (e) { /* the toolbar is a help, never in the way of the magazine */ }
        return R; });
    }).then(function (R) { var h = R.h, P = R.P;
      return whenLaidOut(win).then(function () {
        var pages = 0; try { pages = paginate(win); } catch (e) { /* the numbers are a help: the magazine prints without them */ }
        try { win.focus(); } catch (e) { /* the tab is there */ }   // no print dialog on opening: look it over, swap photos, then Save as PDF
        var slots = {}; if (P.cover) slots.cover = P.cover; Object.keys(P.ch || {}).forEach(function (k) { if (P.ch[k]) slots['ch:' + k] = P.ch[k]; }); if (P.ahead) slots.ahead = P.ahead; (P.team || []).forEach(function (u, i) { if (u && /^data:/.test(u) && !((D.team || {}).items || [])[i]) slots['team:' + i] = u; });   // the photo in each place, to keep as the layout (consultant photos from the photo panel stay there)
        return { printed: true, pages: pages, photos: Object.keys(P.ch).length + (P.cover ? 1 : 0), plan: P.plan && P.plan.source, html: h, slots: slots };
      });
    });
  }
  // 👁 a style's first pages with sample text and drawn artwork (no photos, no AI): for the style picker
  function preview(st, pages, brand) {
    if (brand) setBrand(brand);
    var S = M.studio._, D = { title: 'Example Holdings', kicker: 'ESG Report', subtitle: 'FY2026 · Environmental, social and governance report', short: 'ESG report', footer: 'ESG report FY2026 · Example Holdings', toc: false,
      chapters: [{ no: 1, title: 'Message from the CEO', kicker: 'Leadership', blocks: [{ t: 'stats', items: [{ v: '71', l: 'ESG score out of 100' }, { v: '12,400', l: 'tCO2e footprint' }, { v: '−8%', l: 'against last year' }] }, { t: 'p', text: 'This year we cut our emissions for the first time while the business grew. Our people made it happen: new equipment, better habits and a plan everyone could follow.' }, { t: 'callout', title: 'What we did', text: 'Solar on three sites, an electric fleet pilot and our first supplier ESG survey.' }] }] };
    var h = build(D, STYLES[st] ? st : 'national', { ch: {} }, S.md, S.WD); if (pages === 1) h = h.replace(/<section class="pg ch[\s\S]*<\/section>/, '');
    return h;
  }
  M.mag = { setBrand: setBrand, brand: function () { return BRAND; }, _lighten: lighten, _lightList: lightList, _fileTitle: fileTitle, paginate: paginate, styles: function () { return Object.keys(STYLES).map(function (k) { return { id: k, name: STYLES[k][0], about: STYLES[k][1] }; }); }, make: make, preview: preview, build: build, canvaBar: canvaBar };
})();
