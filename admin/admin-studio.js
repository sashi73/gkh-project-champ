/* GKH Project Champ: 🎨 Document studio. Designed documents (project charter, project management plan) as PDF (jsPDF)
   and Word (docx), made in the browser from one document model, in the Project Champ theme (black, gold, cream).
   Pages: cover, contents, part dividers, chapters with title bands, stat tiles, cards, call-outs, tables and charts.
   window.MBS.studio.pdf(doc) / .docx(doc) / .art() ; the content is built in admin-plan.js. */
(function () {
  'use strict';
  var M = window.MBS; if (!M) return;
  function load(src, test) { return test() ? Promise.resolve() : new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = function () { rej(new Error('Could not load ' + src.split('?')[0] + '. Check the connection and try again.')); }; document.head.appendChild(s); }); }
  var libsPdf = function () { return load('vendor/jspdf.umd.min.js?v=252', function () { return !!window.jspdf; }).then(function () { return load('vendor/jspdf.plugin.autotable.min.js?v=384', function () { return !!(window.jspdf && window.jspdf.jsPDF.API.autoTable); }); }).then(function () { return load('vendor/poppins.js?v=1', function () { return !!window.CHAMP_FONTS; }); }); };
  var libsDocx = function () { return load('vendor/docx.iife.js?v=951', function () { return !!window.docx; }); };

  // the theme (Project Champ): ink, gold, cream, with emerald and slate for charts
  var C = { ink: [12, 11, 8], ink2: [26, 23, 15], gold: [201, 162, 39], gold2: [232, 192, 74], goldD: [138, 106, 0], cream: [251, 248, 236], cream2: [241, 238, 230], line: [227, 221, 208],
    text: [31, 29, 24], muted: [107, 102, 90], white: [255, 255, 255], em: [5, 150, 105], slate: [71, 85, 105], red: [185, 28, 28], amber: [217, 119, 6], green: [21, 128, 61], tint: [255, 248, 225] };
  var HEX = function (c) { return c.map(function (v) { return ('0' + v.toString(16)).slice(-2); }).join('').toUpperCase(); };
  var CSS = function (c, a) { return 'rgba(' + c.join(',') + ',' + (a == null ? 1 : a) + ')'; };
  var RAG = { G: C.green, A: C.amber, R: C.red };
  var PALX = [[14, 116, 144], [124, 58, 237], [190, 18, 60]];
  var PAL = []; function palette() { PAL.length = 0; [C.gold, C.em, C.slate, C.goldD].concat(PALX, [C.gold2]).forEach(function (c) { PAL.push(c); }); } palette();
  /* ---------- 🎨 themes (colour schemes): the same design, any colours; picking one costs no AI ---------- */
  var mix = function (a, b, t) { return a.map(function (v, i) { return Math.round(v + (b[i] - v) * t); }); };
  var lum = function (c) { return (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255; };
  var rgb = function (h) { h = String(h || '').replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); var n = parseInt(h, 16); return isNaN(n) ? null : [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  // [name, ink (dark base), accent, light accent, second colour (charts), paper]
  var THEMES = {
    champ: ['Champ gold', [12, 11, 8], [201, 162, 39], [232, 192, 74], [5, 150, 105], [251, 248, 236]],
    forest: ['Forest and leaf', [12, 58, 44], [76, 168, 96], [168, 220, 124], [37, 99, 235], [240, 247, 241]],
    ocean: ['Ocean', [10, 36, 68], [14, 165, 233], [125, 211, 252], [20, 184, 166], [239, 246, 251]],
    royal: ['Royal violet', [30, 27, 75], [124, 58, 237], [196, 181, 253], [236, 72, 153], [245, 243, 255]],
    sunset: ['Sunset', [67, 20, 52], [249, 115, 22], [253, 186, 116], [225, 29, 72], [255, 247, 237]],
    graphite: ['Graphite and lime', [24, 24, 27], [132, 204, 22], [190, 242, 100], [99, 102, 241], [247, 248, 244]],
    ruby: ['Ruby', [69, 10, 10], [225, 29, 72], [253, 164, 175], [217, 119, 6], [255, 241, 242]],
    clean: ['Clean blue', [30, 41, 59], [37, 99, 235], [147, 197, 253], [16, 185, 129], [248, 250, 252]],
    // 📸 report styles: the colours plus their own artwork for the cover, part pages and chapter bands, with your photos if you add them
    horizon: ['Style: Horizon (photos, slanted panels, navy and teal)', [11, 42, 91], [15, 158, 143], [159, 227, 216], [21, 101, 192], [236, 244, 251], 'horizon'],
    canopy: ['Style: Canopy (editorial, deep forest, arched photos)', [29, 74, 58], [111, 143, 78], [201, 216, 176], [166, 124, 58], [247, 244, 238], 'canopy'],
    atlas: ['Style: Atlas (midnight, cyan and lime, bold)', [10, 16, 32], [34, 211, 238], [163, 230, 53], [124, 58, 237], [242, 246, 252], 'atlas'],
    aurora: ['Style: Aurora (lavender and mint, duotone photos)', [42, 37, 80], [124, 92, 255], [196, 181, 253], [56, 217, 169], [251, 250, 255], 'aurora'],
    signal: ['Style: Signal (black, white and yellow, Swiss grid)', [0, 0, 0], [255, 212, 0], [255, 233, 128], [90, 90, 90], [255, 255, 255], 'signal']
  };
  var STYLE = '';
  var THEME = 'champ';
  function setTheme(th) {   // th: a theme id, or { ink: '#hex', accent: '#hex' } for a custom one
    var t = th && typeof th === 'object' ? th : null, def = THEMES[th] || THEMES.champ, ink, acc, light, sec, paper;
    if (t && rgb(t.ink) && rgb(t.accent)) { ink = rgb(t.ink); if (lum(ink) > 0.35) ink = mix(ink, [0, 0, 0], 0.65); acc = rgb(t.accent); light = mix(acc, [255, 255, 255], 0.45); sec = rgb(t.second) || mix(acc, [20, 120, 200], 0.6); paper = mix(acc, [255, 255, 255], 0.94); THEME = 'custom'; }
    else { ink = def[1]; acc = def[2]; light = def[3]; sec = def[4]; paper = def[5]; THEME = THEMES[th] ? th : 'champ'; }
    STYLE = t ? '' : def[6] || '';
    C.ink = ink; C.ink2 = mix(ink, [255, 255, 255], 0.07); C.gold = acc; C.gold2 = light; C.goldD = lum(acc) > 0.45 ? mix(acc, ink, 0.45) : mix(acc, ink, 0.15);
    C.cream = paper; C.cream2 = mix(paper, ink, 0.05); C.line = mix(paper, ink, 0.13); C.tint = mix(acc, [255, 255, 255], 0.88); C.em = sec;
    C.onDark = mix(ink, [255, 255, 255], 0.84); C.onDark2 = mix(ink, [255, 255, 255], 0.68); C.ghost = mix(ink, acc, 0.3); C.onAcc = lum(acc) > 0.5 ? ink : [255, 255, 255];
    C.text = mix(ink, [40, 40, 40], 0.75); C.muted = mix(ink, [140, 140, 140], 0.7);
    palette();
  }
  setTheme('champ');
  // text the fonts can draw (Poppins Latin): arrows, ticks and emoji replaced
  var clean = function (s) { return String(s == null ? '' : s).replace(/→/g, 'to').replace(/[✓✔]/g, '').replace(/☐/g, '[ ]').replace(/[←↑↓]/g, '').replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, '').replace(/[ \t]{2,}/g, ' ').replace(/^\s+|\s+$/g, ''); };
  var b64 = function (blob) { return new Promise(function (res) { var r = new FileReader(); r.onload = function () { res(String(r.result).replace(/^data:[^,]*,/, '')); }; r.readAsDataURL(blob); }); };
  var u8 = function (dataUrl) { var bin = atob(dataUrl.split(',')[1]), a = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return a; };

  // words the designer draws itself (headings, legends): translated with the document
  var WORDS = { contents: 'Contents', inside: 'Inside this plan', total: 'Total', spend: 'Spend in the month', cumulative: 'Cumulative (S-curve)', probability: 'Probability', impact: 'Impact',
    high: 'High (15 to 25)', medium: 'Medium (8 to 14)', low: 'Low (1 to 7)', circle: 'Number in a circle = open risks', today: 'Today', done: '100% done', late: 'Late', critical: 'Critical path',
    milestone: 'Milestone', more: '… and {n} more rows (see the plan)', task: 'Task', signature: 'Signature', date: 'Date', role: 'Role', name: 'Name' };
  var CURW = {}, CURL = 'en';
  var WD = function (k) { return CURW[k] || WORDS[k] || k; };
  var LOC = function () { return { en: 'en-AU', zh: 'zh-CN', tl: 'fil-PH', ms: 'ms-MY', km: 'km-KH' }[CURL] || CURL || 'en-AU'; };
  function use(D) { D.words = D.words || JSON.parse(JSON.stringify(WORDS)); CURW = D.words; CURL = D.lang || 'en'; setTheme(D.theme || 'champ'); }
  /* ---------- artwork (canvas): cover, part dividers, bands ---------- */
  function rnd(seed) { var s = seed || 7; return function () { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }
  // a photo drawn to fill a box (cropped, not stretched): plain, black and white, or in two colours (dark → light)
  function photo(x, img, dx, dy, dw, dh, mode, ax, ay) {
    if (!img || !img.width) return false;
    var k = Math.max(dw / img.width, dh / img.height), sw = dw / k, sh = dh / k, sx = (img.width - sw) * (ax == null ? 0.5 : ax), sy = (img.height - sh) * (ay == null ? 0.5 : ay);
    if (!mode) { x.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh); return true; }
    var c = document.createElement('canvas'); c.width = Math.round(dw); c.height = Math.round(dh); var g = c.getContext('2d'); g.drawImage(img, sx, sy, sw, sh, 0, 0, c.width, c.height);
    var d = g.getImageData(0, 0, c.width, c.height), p = d.data, lo = mode === 'duo' ? C.ink : [0, 0, 0], hi = mode === 'duo' ? mix(C.gold, C.em, 0.35) : [255, 255, 255], ct = mode === 'gray' ? 1.25 : 1;
    for (var i = 0; i < p.length; i += 4) { var l = (0.2126 * p[i] + 0.7152 * p[i + 1] + 0.0722 * p[i + 2]) / 255; l = Math.max(0, Math.min(1, (l - 0.5) * ct + 0.5)); p[i] = lo[0] + (hi[0] - lo[0]) * l; p[i + 1] = lo[1] + (hi[1] - lo[1]) * l; p[i + 2] = lo[2] + (hi[2] - lo[2]) * l; }
    g.putImageData(d, 0, 0); x.drawImage(c, dx, dy, dw, dh); return true;
  }
  // the five report styles: each draws its own artwork, around the photo when there is one, and keeps the left side dark enough for white text
  function styleArt(kind, w, h, img, R) {
    var c = document.createElement('canvas'); c.width = w; c.height = h; var x = c.getContext('2d'), band = kind === 'band', u = w / 1000;
    var lin = function (x0, y0, x1, y1, stops) { var g = x.createLinearGradient(x0, y0, x1, y1); stops.forEach(function (s) { g.addColorStop(s[0], s[1]); }); return g; };
    var glow = function (cx, cy, r, col, a) { var q = x.createRadialGradient(cx, cy, 0, cx, cy, r); q.addColorStop(0, CSS(col, a)); q.addColorStop(1, CSS(col, 0)); x.fillStyle = q; x.fillRect(0, 0, w, h); };
    var poly = function (pts, fs) { x.beginPath(); pts.forEach(function (p, i) { if (i) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); }); x.closePath(); x.fillStyle = fs; x.fill(); };
    if (STYLE === 'horizon') {
      if (!photo(x, img, 0, 0, w, h, '', 0.5, 0.45)) {   // drawn: a sky to the horizon, the sun low, layered hills
        x.fillStyle = lin(0, 0, 0, h, [[0, CSS(C.ink)], [0.55, CSS(C.em)], [0.78, CSS(mix(C.gold2, [255, 255, 255], 0.3))]]); x.fillRect(0, 0, w, h);
        glow(w * 0.72, h * 0.74, w * 0.5, [255, 236, 190], 0.55);
        [[0.74, 0.55, C.gold], [0.8, 0.35, mix(C.gold, C.ink, 0.4)], [0.88, 0.2, mix(C.ink, C.gold, 0.2)]].forEach(function (hl, j) { x.beginPath(); x.moveTo(0, h); x.lineTo(0, h * hl[0]);
          for (var t = 0; t <= 1.001; t += 0.05) x.lineTo(w * t, h * hl[0] - Math.sin(t * (3 + j) + j) * h * 0.03 * (band ? 0.3 : 1) - R() * h * 0.006); x.lineTo(w, h); x.closePath(); x.fillStyle = CSS(hl[2], 0.75 + j * 0.08); x.fill(); });
      }
      if (band) { x.fillStyle = lin(0, 0, w, 0, [[0, CSS(C.ink, 0.95)], [0.45, CSS(C.ink, 0.75)], [0.7, CSS(C.ink, 0.15)], [1, CSS(C.ink, 0)]]); x.fillRect(0, 0, w, h);
        poly([[w * 0.5, 0], [w * 0.56, 0], [w * 0.46, h], [w * 0.4, h]], CSS(C.gold, 0.55)); }
      else { poly([[0, 0], [w * 0.78, 0], [w * 0.42, h], [0, h]], CSS(C.ink, 0.9)); poly([[w * 0.78, 0], [w * 0.9, 0], [w * 0.54, h], [w * 0.42, h]], CSS(C.gold, 0.5)); poly([[w * 0.9, 0], [w * 0.93, 0], [w * 0.57, h], [w * 0.54, h]], CSS(C.gold2, 0.35)); }
    } else if (STYLE === 'canopy') {
      x.fillStyle = CSS(C.ink); x.fillRect(0, 0, w, h);
      var ax = band ? w * 0.6 : w * 0.5, ay = band ? h * 0.12 : h * 0.06, aw = band ? w * 0.36 : w * 0.44, ah = band ? h * 0.88 : h * 0.62, rad = band ? ah * 0.9 : aw * 0.5;
      x.save(); x.beginPath(); x.moveTo(ax, ay + ah); x.lineTo(ax, ay + rad); x.arcTo(ax, ay, ax + rad, ay, rad); x.lineTo(ax + aw, ay); x.lineTo(ax + aw, ay + ah); x.closePath(); x.clip();
      if (!photo(x, img, ax, ay, aw, ah, '', 0.5, 0.4)) {   // drawn: leaves
        x.fillStyle = lin(ax, ay, ax, ay + ah, [[0, CSS(mix(C.ink, C.gold, 0.35))], [1, CSS(mix(C.ink, [0, 0, 0], 0.3))]]); x.fillRect(ax, ay, aw, ah);
        for (var i = 0; i < 26; i++) { var lx = ax + R() * aw, ly = ay + R() * ah, ls = (40 + R() * 120) * u, ang = R() * Math.PI * 2; x.save(); x.translate(lx, ly); x.rotate(ang);
          x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(ls * 0.5, -ls * 0.35, ls, 0); x.quadraticCurveTo(ls * 0.5, ls * 0.35, 0, 0); x.fillStyle = CSS(R() < 0.5 ? C.gold : C.gold2, 0.25 + R() * 0.45); x.fill();
          x.strokeStyle = CSS(C.ink, 0.35); x.lineWidth = 2 * u; x.beginPath(); x.moveTo(0, 0); x.lineTo(ls * 0.9, 0); x.stroke(); x.restore(); }
      }
      x.fillStyle = CSS(C.ink, band ? 0.15 : 0.25); x.fillRect(ax, ay, aw, ah); x.restore();
      x.strokeStyle = CSS(C.gold2, 0.5); x.lineWidth = 2 * u; x.beginPath(); x.moveTo(w * 0.06, band ? h * 0.86 : h * 0.73); x.lineTo(ax - 30 * u, band ? h * 0.86 : h * 0.73); x.stroke();
    } else if (STYLE === 'atlas') {
      x.fillStyle = CSS(C.ink); x.fillRect(0, 0, w, h);
      if (photo(x, img, 0, 0, w, band ? h : h * 0.72, '', 0.5, 0.5)) { x.fillStyle = lin(0, 0, 0, band ? h : h * 0.72, [[0, CSS(C.ink, band ? 0.55 : 0.25)], [0.6, CSS(C.ink, band ? 0.7 : 0.35)], [1, CSS(C.ink, 1)]]); x.fillRect(0, 0, w, band ? h : h * 0.72); if (band) { x.fillStyle = lin(0, 0, w, 0, [[0, CSS(C.ink, 0.85)], [0.6, CSS(C.ink, 0.2)]]); x.fillRect(0, 0, w, h); } }
      else {   // drawn: lights running to a horizon
        glow(w * 0.5, h * (band ? 0.9 : 0.55), w * 0.7, C.gold, 0.22); glow(w * 0.85, h * 0.1, w * 0.5, C.em, 0.18);
        var vx = w * 0.62, vy = h * (band ? 0.2 : 0.42);
        for (var k = -14; k <= 14; k++) { x.strokeStyle = CSS(k % 3 ? C.gold : C.gold2, 0.12 + Math.abs(k % 3) * 0.05); x.lineWidth = (1 + (k % 2 ? 0 : 1.5)) * u; x.beginPath(); x.moveTo(vx, vy); x.lineTo(vx + k * w * 0.12, h); x.stroke(); }
        for (var n = 0; n < 60; n++) { var t = Math.pow(R(), 1.8), kk = Math.round((R() - 0.5) * 28) / 2, px = vx + kk * w * 0.12 * t, py = vy + (h - vy) * t; x.fillStyle = CSS(R() < 0.7 ? C.gold : C.gold2, 0.5 + R() * 0.5); x.beginPath(); x.arc(px, py, (1.5 + 6 * t) * u, 0, Math.PI * 2); x.fill(); }
      }
      x.fillStyle = CSS(C.gold2); x.fillRect(w * 0.06, band ? h * 0.9 : h * 0.88, 70 * u, 6 * u);
    } else if (STYLE === 'aurora') {
      x.fillStyle = CSS(C.ink); x.fillRect(0, 0, w, h);
      [[0.15, 0.2, C.gold, 0.75], [0.85, 0.3, C.em, 0.6], [0.55, 0.85, C.gold2, 0.5], [0.95, 0.95, C.em, 0.4]].forEach(function (b) { glow(w * b[0], h * b[1], w * (band ? 0.45 : 0.6), b[2], b[3]); });
      var cr = band ? h * 0.42 : w * 0.3, ccx = band ? w * 0.8 : w * 0.66, ccy = band ? h * 0.5 : h * 0.36;
      x.save(); x.beginPath(); x.arc(ccx, ccy, cr, 0, Math.PI * 2); x.clip();
      if (!photo(x, img, ccx - cr, ccy - cr, cr * 2, cr * 2, 'duo')) { x.fillStyle = lin(ccx - cr, ccy - cr, ccx + cr, ccy + cr, [[0, CSS(C.gold)], [1, CSS(C.em)]]); x.fillRect(ccx - cr, ccy - cr, cr * 2, cr * 2); }
      x.restore(); x.strokeStyle = CSS([255, 255, 255], 0.35); x.lineWidth = 2 * u; [1.12, 1.26].forEach(function (k2) { x.beginPath(); x.arc(ccx, ccy, cr * k2, 0, Math.PI * 2); x.stroke(); });
    } else {   // signal: black, a hard-edged black-and-white photo, one yellow block
      x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
      var px0 = band ? w * 0.55 : w * 0.38, py1 = band ? h : h * 0.5;
      if (!photo(x, img, px0, 0, w - px0, py1, 'gray')) { for (var gy = 0; gy < py1; gy += 14 * u) for (var gx = px0; gx < w; gx += 14 * u) { var rr = 5.5 * u * (0.25 + 0.75 * ((gx - px0) / (w - px0)) * (1 - gy / py1)); x.fillStyle = '#fff'; x.beginPath(); x.arc(gx, gy, rr, 0, Math.PI * 2); x.fill(); } }
      x.fillStyle = CSS(C.gold); if (band) x.fillRect(px0 - 18 * u, 0, 18 * u, h); else x.fillRect(w * 0.62, h * 0.86, w * 0.38, h * 0.14);
      x.fillStyle = '#fff'; for (var li = 0; li < 12; li++) x.fillRect(w * li / 12, band ? h - 3 * u : h * 0.995, 1.2 * u, band ? 3 * u : h * 0.005);
    }
    return { url: c.toDataURL('image/jpeg', 0.86), png: c.toDataURL('image/png'), w: w, h: h };
  }
  function art(kind, w, h, seed, img) {
    if (STYLE) return styleArt(kind, w, h, img, rnd(seed || 11));
    var c = document.createElement('canvas'); c.width = w; c.height = h; var x = c.getContext('2d'), R = rnd(seed || 11);
    var g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, CSS(C.ink)); g.addColorStop(0.55, CSS(mix(C.ink, C.gold, 0.07))); g.addColorStop(1, CSS(mix(C.ink, C.gold, 0.18))); x.fillStyle = g; x.fillRect(0, 0, w, h);
    var glow = function (cx, cy, r, col, a) { var q = x.createRadialGradient(cx, cy, 0, cx, cy, r); q.addColorStop(0, CSS(col, a)); q.addColorStop(1, CSS(col, 0)); x.fillStyle = q; x.fillRect(0, 0, w, h); };
    glow(w * 0.85, h * 0.12, w * 0.75, C.gold, 0.30); glow(w * 0.05, h * 0.95, w * 0.7, C.em, 0.16); glow(w * 0.5, h * 0.55, w * 0.5, C.gold2, 0.06);
    // a faint planning grid
    x.strokeStyle = CSS(C.gold, 0.07); x.lineWidth = Math.max(1, w / 900);
    var step = w / 18; for (var gx = 0; gx < w; gx += step) { x.beginPath(); x.moveTo(gx, 0); x.lineTo(gx, h); x.stroke(); }
    // abstract Gantt bars drifting across
    var rows = kind === 'band' ? 4 : kind === 'divider' ? 16 : 22, rh = h / (rows + 2);
    for (var i = 0; i < rows; i++) {
      var y = rh * (i + 1), x0 = w * (0.1 + R() * 0.55), bw = w * (0.12 + R() * 0.38), col = R() < 0.7 ? C.gold : R() < 0.5 ? C.em : C.gold2, a = 0.08 + R() * (kind === 'band' ? 0.25 : 0.22);
      x.fillStyle = CSS(col, a); var r = rh * 0.28; x.beginPath(); x.moveTo(x0 + r, y); x.arcTo(x0 + bw, y, x0 + bw, y + rh * 0.56, r); x.arcTo(x0 + bw, y + rh * 0.56, x0, y + rh * 0.56, r); x.arcTo(x0, y + rh * 0.56, x0, y, r); x.arcTo(x0, y, x0 + bw, y, r); x.fill();
      if (R() < 0.35) { x.fillStyle = CSS(C.gold2, 0.5); var mx = x0 + bw + rh * 0.6, my = y + rh * 0.28, d = rh * 0.26; x.beginPath(); x.moveTo(mx, my - d); x.lineTo(mx + d, my); x.lineTo(mx, my + d); x.lineTo(mx - d, my); x.fill(); }
    }
    // a sweeping critical-path curve
    x.strokeStyle = CSS(C.gold2, kind === 'band' ? 0.35 : 0.55); x.lineWidth = Math.max(2, w / 360); x.beginPath(); x.moveTo(-w * 0.05, h * 0.82); x.bezierCurveTo(w * 0.3, h * 0.55, w * 0.55, h * 0.95, w * 1.05, h * 0.35); x.stroke();
    x.strokeStyle = CSS(C.gold, 0.18); x.lineWidth = Math.max(1, w / 900); x.beginPath(); x.moveTo(-w * 0.05, h * 0.9); x.bezierCurveTo(w * 0.35, h * 0.62, w * 0.6, h * 1.02, w * 1.05, h * 0.45); x.stroke();
    // rings
    x.strokeStyle = CSS(C.gold, 0.22); x.lineWidth = Math.max(1, w / 700); [0.18, 0.26, 0.34].forEach(function (k) { x.beginPath(); x.arc(w * 0.86, h * 0.18, w * k, 0, Math.PI * 2); x.stroke(); });
    return { url: c.toDataURL('image/jpeg', 0.86), png: c.toDataURL('image/png'), w: w, h: h };
  }

  /* ---------- charts (canvas, shared by PDF and Word) ---------- */
  function chart(b) {
    var W = 1600, H = b.kind === 'gantt' ? 0 : b.kind === 'heat' ? 900 : 760, c, x;
    var mk = function (h) { c = document.createElement('canvas'); c.width = W; c.height = h; x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, h); x.textBaseline = 'middle'; };
    var font = function (s, wgt) { x.font = (wgt || 400) + ' ' + s + 'px Poppins, Arial, sans-serif'; };
    var money = function (v) { return '$' + (Math.abs(v) >= 1e6 ? (v / 1e6).toFixed(v >= 1e7 ? 0 : 1) + 'm' : Math.abs(v) >= 1e3 ? Math.round(v / 1e3) + 'k' : Math.round(v)); };
    var d = b.data || {};
    if (b.kind === 'bar') {   // horizontal bars: label, value
      var L = (d.items || []).slice(0, 12); H = Math.max(260, 70 + L.length * 64); mk(H);
      var max = Math.max.apply(null, L.map(function (i) { return i.v; }).concat([1])), lx = 520, bw = W - lx - 220;
      L.forEach(function (it, k) { var y = 40 + k * 64; font(26, 500); x.fillStyle = CSS(C.text); var lab = clean(it.l); while (x.measureText(lab).width > lx - 40 && lab.length > 4) lab = lab.slice(0, -2); x.fillText(lab === clean(it.l) ? lab : lab + '…', 20, y + 22);
        x.fillStyle = CSS(C.cream2); x.fillRect(lx, y + 4, bw, 36); var col = it.c || PAL[k % PAL.length]; var gr = x.createLinearGradient(lx, 0, lx + bw, 0); gr.addColorStop(0, CSS(col)); gr.addColorStop(1, CSS(col, 0.75)); x.fillStyle = gr; x.fillRect(lx, y + 4, Math.max(4, bw * it.v / max), 36);
        font(26, 600); x.fillStyle = CSS(C.text); x.fillText(it.t || money(it.v), lx + Math.max(4, bw * it.v / max) + 14, y + 22); });
    } else if (b.kind === 'donut') {
      var I = (d.items || []).filter(function (i) { return i.v > 0; }), tot = I.reduce(function (a, i) { return a + i.v; }, 0) || 1; mk(H);
      var cx = 380, cy = H / 2, r = 300, a0 = -Math.PI / 2;
      I.forEach(function (it, k) { var a1 = a0 + Math.PI * 2 * it.v / tot; x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, r, a0, a1); x.closePath(); x.fillStyle = CSS(it.c || PAL[k % PAL.length]); x.fill(); a0 = a1; });
      x.beginPath(); x.arc(cx, cy, r * 0.58, 0, Math.PI * 2); x.fillStyle = '#fff'; x.fill();
      font(30, 400); x.fillStyle = CSS(C.muted); x.textAlign = 'center'; x.fillText(d.centerLabel || WD('total'), cx, cy - 34); font(56, 800); x.fillStyle = CSS(C.ink); x.fillText(d.center || money(tot), cx, cy + 26); x.textAlign = 'left';
      I.forEach(function (it, k) { var y = cy - (I.length * 76) / 2 + k * 76 + 30; x.fillStyle = CSS(it.c || PAL[k % PAL.length]); x.beginPath(); x.arc(840, y, 18, 0, Math.PI * 2); x.fill();
        font(30, 600); x.fillStyle = CSS(C.text); x.fillText(clean(it.l), 880, y - 12); font(26, 400); x.fillStyle = CSS(C.muted); x.fillText((it.t || money(it.v)) + '  ·  ' + Math.round(it.v / tot * 100) + '%', 880, y + 22); });
    } else if (b.kind === 'scurve') {   // monthly bars + cumulative line
      var P = d.points || []; mk(H); var l = 150, r2 = W - 60, t = 60, bt = H - 110, n = Math.max(1, P.length), cum = 0, cm = [];
      P.forEach(function (p) { cum += p.v; cm.push(cum); }); var top = Math.max(cum, 1), topM = Math.max.apply(null, P.map(function (p) { return p.v; }).concat([1]));
      font(22, 400); x.fillStyle = CSS(C.muted); for (var g = 0; g <= 4; g++) { var gy = bt - (bt - t) * g / 4; x.strokeStyle = CSS(C.line); x.beginPath(); x.moveTo(l, gy); x.lineTo(r2, gy); x.stroke(); x.textAlign = 'right'; x.fillText(money(top * g / 4), l - 14, gy); x.textAlign = 'left'; }
      var bwid = (r2 - l) / n;
      P.forEach(function (p, k) { var bh = (bt - t) * 0.45 * p.v / topM; x.fillStyle = CSS(C.gold, 0.35); x.fillRect(l + k * bwid + bwid * 0.18, bt - bh, bwid * 0.64, bh);
        if (n <= 18 || k % Math.ceil(n / 18) === 0) { font(20, 500); x.fillStyle = CSS(C.muted); x.textAlign = 'center'; x.fillText(p.l, l + k * bwid + bwid / 2, bt + 30); x.textAlign = 'left'; } });
      x.strokeStyle = CSS(C.ink); x.lineWidth = 6; x.beginPath(); cm.forEach(function (v, k) { var px = l + k * bwid + bwid / 2, py = bt - (bt - t) * v / top; if (k) x.lineTo(px, py); else x.moveTo(px, py); }); x.stroke();
      cm.forEach(function (v, k) { var px = l + k * bwid + bwid / 2, py = bt - (bt - t) * v / top; x.fillStyle = CSS(C.gold); x.beginPath(); x.arc(px, py, 9, 0, Math.PI * 2); x.fill(); });
      font(22, 500); x.fillStyle = CSS(C.goldD); x.fillRect(l, H - 46, 26, 18); x.fillStyle = CSS(C.muted); var sp1 = WD('spend'); x.fillText(sp1, l + 36, H - 37); var sx2 = l + 60 + x.measureText(sp1).width; x.fillStyle = CSS(C.ink); x.fillRect(sx2, H - 40, 40, 6); x.fillStyle = CSS(C.muted); x.fillText(WD('cumulative'), sx2 + 50, H - 37);
    } else if (b.kind === 'stack') {   // 🌡️ grouped stacked columns: a group per scenario, a column per year, its parts stacked (a gain below the axis)
      var G = (d.groups || []).slice(0, 6), Pt = d.parts || [], PC = [PAL[0], PAL[1], PAL[2], PAL[4], PAL[3], PAL[5]], fm = function (v) { var a = Math.abs(v); return (v < 0 ? '-' : '') + (d.pre || '') + (a >= 10 ? Math.round(a) : a.toFixed(1)) + 'm'; };
      H = 840; mk(H); var l = 160, r3 = W - 30, t3 = 80, bt3 = H - 220, hi = 0, lo = 0;
      G.forEach(function (g) { g.bars.forEach(function (bb) { var p = 0, n = 0; bb.v.forEach(function (v) { if (v > 0) p += v; else n += v || 0; }); hi = Math.max(hi, p); lo = Math.min(lo, n); }); });
      if (hi - lo < 1e-9) hi = 1; hi *= 1.18; var span = hi - lo, Yv = function (v) { return t3 + (bt3 - t3) * (hi - v) / span; };
      font(22, 400); for (var g3 = 0; g3 <= 4; g3++) { var gv = lo + span * g3 / 4, gy3 = Yv(gv); x.strokeStyle = CSS(C.line); x.lineWidth = 1; x.beginPath(); x.moveTo(l, gy3); x.lineTo(r3, gy3); x.stroke(); x.fillStyle = CSS(C.muted); x.textAlign = 'right'; x.fillText(fm(gv), l - 14, gy3); x.textAlign = 'left'; }
      if (lo < 0) { x.strokeStyle = CSS(C.ink); x.lineWidth = 3; x.beginPath(); x.moveTo(l, Yv(0)); x.lineTo(r3, Yv(0)); x.stroke(); }
      var gap3 = 50, gw3 = (r3 - l - gap3 * Math.max(0, G.length - 1)) / Math.max(1, G.length);
      G.forEach(function (g, gi) { var gx = l + gi * (gw3 + gap3), bw3 = gw3 / Math.max(1, g.bars.length);
        g.bars.forEach(function (bb, bi) { var x0 = gx + bi * bw3 + bw3 * 0.16, w0 = bw3 * 0.68, up = 0, dn = 0;
          bb.v.forEach(function (v, pi) { if (!v) return; x.fillStyle = CSS(PC[pi % PC.length]); if (v > 0) { x.fillRect(x0, Yv(up + v), w0, Yv(up) - Yv(up + v)); up += v; } else { x.fillRect(x0, Yv(dn), w0, Yv(dn + v) - Yv(dn)); dn += v; } });
          x.textAlign = 'center'; font(22, 700); x.fillStyle = CSS(C.ink); x.fillText(clean(bb.t || ''), x0 + w0 / 2, Yv(up) - (bb.t2 ? 44 : 20)); if (bb.t2) { font(19, 500); x.fillStyle = CSS(C.muted); x.fillText(clean(bb.t2), x0 + w0 / 2, Yv(up) - 18); } font(21, 500); x.fillStyle = CSS(C.muted); x.fillText(clean(bb.l), x0 + w0 / 2, bt3 + 30); x.textAlign = 'left'; });
        font(24, 700); x.fillStyle = CSS(C.ink); x.textAlign = 'center'; var gl = clean(g.l); while (x.measureText(gl).width > gw3 + gap3 - 10 && gl.length > 4) gl = gl.slice(0, -2); x.fillText(gl === clean(g.l) ? gl : gl + '…', gx + gw3 / 2, bt3 + 74); x.textAlign = 'left'; });
      var lx3 = l; font(23, 500); Pt.forEach(function (p, k) { x.fillStyle = CSS(PC[k % PC.length]); x.fillRect(lx3, H - 64, 30, 22); x.fillStyle = CSS(C.text); x.fillText(clean(p.l), lx3 + 42, H - 52); lx3 += 42 + x.measureText(clean(p.l)).width + 44; });
    } else if (b.kind === 'lines') {   // 🌡️ a line per series over the years (dashed: without the plan)
      var X3 = d.x || [], S3 = (d.series || []).slice(0, 10), fm2 = function (v) { var a = Math.abs(v); return (v < 0 ? '-' : '') + (d.pre || '') + (a >= 10 ? Math.round(a) : a.toFixed(1)) + 'm'; };
      H = 800; mk(H); var l4 = 160, r4 = W - 60, t4 = 60, bt4 = H - 230, all4 = [].concat.apply([], S3.map(function (q) { return q.v.filter(function (v) { return v != null; }); })), hi4 = Math.max.apply(null, all4.concat([1e-9])) * 1.1, lo4 = Math.min.apply(null, all4.concat([0]));
      var Yl = function (v) { return t4 + (bt4 - t4) * (hi4 - v) / (hi4 - lo4 || 1); }, Xl = function (i) { return X3.length < 2 ? (l4 + r4) / 2 : l4 + 40 + (r4 - l4 - 80) * i / (X3.length - 1); };
      font(22, 400); for (var g4 = 0; g4 <= 4; g4++) { var v4 = lo4 + (hi4 - lo4) * g4 / 4, y4 = Yl(v4); x.strokeStyle = CSS(C.line); x.lineWidth = 1; x.beginPath(); x.moveTo(l4, y4); x.lineTo(r4, y4); x.stroke(); x.fillStyle = CSS(C.muted); x.textAlign = 'right'; x.fillText(fm2(v4), l4 - 14, y4); x.textAlign = 'left'; }
      x.textAlign = 'center'; font(22, 600); x.fillStyle = CSS(C.muted); X3.forEach(function (xv, i) { x.fillText(String(xv), Xl(i), bt4 + 34); }); x.textAlign = 'left';
      S3.forEach(function (q, k) { var col = CSS(PAL[(q.c != null ? q.c : k) % PAL.length]); x.strokeStyle = col; x.lineWidth = 6; x.setLineDash(q.dash ? [20, 14] : []); x.beginPath(); var st = false;
        q.v.forEach(function (v, i) { if (v == null) return; if (st) x.lineTo(Xl(i), Yl(v)); else { x.moveTo(Xl(i), Yl(v)); st = true; } }); x.stroke(); x.setLineDash([]);
        q.v.forEach(function (v, i) { if (v == null) return; x.fillStyle = q.dash ? '#fff' : col; x.strokeStyle = col; x.lineWidth = 4; x.beginPath(); x.arc(Xl(i), Yl(v), 9, 0, Math.PI * 2); x.fill(); x.stroke(); }); });
      font(22, 500); S3.forEach(function (q, k) { var col2 = k % 2, row = Math.floor(k / 2), lx4 = l4 + col2 * ((r4 - l4) / 2), ly4 = H - 150 + row * 34; x.strokeStyle = CSS(PAL[(q.c != null ? q.c : k) % PAL.length]); x.lineWidth = 6; x.setLineDash(q.dash ? [14, 10] : []); x.beginPath(); x.moveTo(lx4, ly4); x.lineTo(lx4 + 56, ly4); x.stroke(); x.setLineDash([]); x.fillStyle = CSS(C.text); var ql = clean(q.l); while (x.measureText(ql).width > (r4 - l4) / 2 - 90 && ql.length > 4) ql = ql.slice(0, -2); x.fillText(ql, lx4 + 70, ly4); });
    } else if (b.kind === 'heat') {   // risk heat map 5×5 with counts
      mk(H); var cell = 140, ox = 260, oy = 60, cnt = d.cells || {};
      for (var pr = 5; pr >= 1; pr--) for (var im = 1; im <= 5; im++) { var sc = pr * im, cx2 = ox + (im - 1) * cell, cy2 = oy + (5 - pr) * cell;
        x.fillStyle = sc >= 15 ? '#FCA5A5' : sc >= 8 ? '#FCD34D' : '#86EFAC'; x.fillRect(cx2 + 4, cy2 + 4, cell - 8, cell - 8);
        var k2 = pr + 'x' + im; if (cnt[k2]) { x.fillStyle = CSS(C.ink); x.beginPath(); x.arc(cx2 + cell / 2, cy2 + cell / 2, 38, 0, Math.PI * 2); x.fill(); font(36, 800); x.fillStyle = CSS(C.gold2); x.textAlign = 'center'; x.fillText(String(cnt[k2]), cx2 + cell / 2, cy2 + cell / 2 + 2); x.textAlign = 'left'; } }
      font(26, 600); x.fillStyle = CSS(C.text); x.save(); x.translate(150, oy + cell * 2.5); x.rotate(-Math.PI / 2); x.textAlign = 'center'; x.fillText(WD('probability'), 0, 0); x.restore();
      x.textAlign = 'center'; x.fillText(WD('impact'), ox + cell * 2.5, oy + cell * 5 + 50); font(22, 400); for (var q = 1; q <= 5; q++) { x.fillText(String(q), ox + (q - 1) * cell + cell / 2, oy + cell * 5 + 16); x.fillText(String(6 - q), ox - 26, oy + (q - 1) * cell + cell / 2); } x.textAlign = 'left';
      var lx2 = ox + cell * 5 + 80; [['#FCA5A5', WD('high')], ['#FCD34D', WD('medium')], ['#86EFAC', WD('low')]].forEach(function (z, k) { x.fillStyle = z[0]; x.fillRect(lx2, oy + 40 + k * 70, 44, 44); font(26, 500); x.fillStyle = CSS(C.text); x.fillText(z[1], lx2 + 64, oy + 62 + k * 70); });
      font(24, 400); x.fillStyle = CSS(C.muted); x.fillText(WD('circle'), lx2, oy + 300);
    } else if (b.kind === 'gantt' && M.report && M.report.gantt) { d.words = { today: WD('today'), done: WD('done'), late: WD('late'), critical: WD('critical'), milestone: WD('milestone'), more: WD('more') }; d.locale = LOC(); d.title = WD('task'); var g2 = M.report.gantt({ gantt: d }, b.max || 40); return g2 ? { url: g2.jpg, png: g2.url, w: g2.w, h: g2.h } : null; }
    else { mk(200); }
    return { url: c.toDataURL('image/jpeg', 0.9), png: c.toDataURL('image/png'), w: W, h: c.height };
  }

  function cellOf(c) { return c && typeof c === 'object' ? c : { t: c }; }
  /* ---------- inline **bold** text ---------- */
  function runs(s) { var out = [], parts = String(clean(s)).split(/(\*\*[^*]+\*\*)/); parts.forEach(function (p) { if (!p) return; var b = /^\*\*[^*]+\*\*$/.test(p); out.push({ t: b ? p.slice(2, -2) : p, b: b }); }); return out; }
  function paras(text) {   // markdown-lite: "## " headings, "- " bullets, "1. " numbers, blank lines
    var L = []; String(text || '').split(/\n/).forEach(function (raw) { var ln = raw.replace(/\s+$/, ''); if (!ln.trim()) return;
      if (/^#{1,4}\s+/.test(ln)) L.push({ k: 'h', t: ln.replace(/^#+\s+/, '') });
      else if (/^\s*[-•*]\s+/.test(ln)) L.push({ k: 'li', t: ln.replace(/^\s*[-•*]\s+/, '') });
      else if (/^\s*\d+[.)]\s+/.test(ln)) L.push({ k: 'ol', n: ln.match(/^\s*(\d+)/)[1], t: ln.replace(/^\s*\d+[.)]\s+/, '') });
      else L.push({ k: 'p', t: ln.trim() }); }); return L;
  }

  /* ---------- PDF ---------- */
  var PW = 210, PH = 297, ML = 17, MR = 17, CW = PW - ML - MR, TOP = 22, BOT = 278;
  function pdfDoc(D, tocPages) {
    var J = window.jspdf.jsPDF, doc = new J({ unit: 'mm', format: 'a4', compress: true }), F = window.CHAMP_FONTS;
    [['Poppins-Regular', 'Poppins', 'normal'], ['Poppins-SemiBold', 'Poppins', 'bold'], ['Poppins-ExtraBold', 'PoppinsX', 'normal'], ['Poppins-Light', 'PoppinsL', 'normal']].forEach(function (f) { doc.addFileToVFS(f[0] + '.ttf', F[f[0]]); doc.addFont(f[0] + '.ttf', f[1], f[2]); });
    var fnt = function (w, size) { if (w === 'x') doc.setFont('PoppinsX', 'normal'); else if (w === 'l') doc.setFont('PoppinsL', 'normal'); else doc.setFont('Poppins', w === 'b' ? 'bold' : 'normal'); doc.setFontSize(size); };
    var col = function (c) { doc.setTextColor(c[0], c[1], c[2]); }, fill = function (c) { doc.setFillColor(c[0], c[1], c[2]); }, stroke = function (c) { doc.setDrawColor(c[0], c[1], c[2]); };
    var y = TOP, chap = null, toc = [], kinds = {}, chapAt = {}, pageNo = function () { return doc.getNumberOfPages(); };
    var ART = D._art;
    function footer(n) {
      stroke(C.line); doc.setLineWidth(0.25); doc.line(ML, 286, PW - MR, 286);
      fnt('r', 7); col(C.muted); doc.text(clean(D.footer || D.title), ML, 291);
      fill(C.ink); doc.circle(PW - MR - 3.2, 290.2, 3.4, 'F'); fnt('b', 7); col(C.gold2); doc.text(String(n), PW - MR - 3.2, 291.3, { align: 'center' });
    }
    function contHead(chap) {   // continuation pages: a slim band
      fill(C.ink); doc.rect(0, 0, PW, 11, 'F'); fill(C.gold); doc.rect(0, 11, PW, 0.6, 'F');
      fnt('b', 7); col(C.gold2); doc.text(clean((chap && chap.no ? chap.no + '  ' : '') + (chap ? chap.title : D.title)).toUpperCase(), ML, 7);
      fnt('r', 7); col(C.onDark2); doc.text(clean(D.short || D.title), PW - MR, 7, { align: 'right' });
    }
    function newPage(cont) { doc.addPage(); y = TOP; chapAt[pageNo()] = chap; if (cont) { kinds[pageNo()] = 'cont'; contHead(chap); } }
    var need = function (h) { if (y + h > BOT) { newPage(true); y = 20; } };

    // ----- cover -----
    function cover() {
      kinds[1] = D.cover === 'band' ? 'hero' : 'cover';
      if (D.cover === 'band') {   // compact: a hero band on page 1 (for the 4-page charter)
        doc.addImage(ART.band.url, 'JPEG', 0, 0, PW, 64); fill(C.gold); doc.rect(0, 64, PW, 0.8, 'F');
        fnt('b', 7.5); col(C.gold2); doc.text(clean(D.brand || 'GKH PROJECT CHAMP').toUpperCase(), ML, 12);
        pill(clean(D.kicker || ''), ML, 18, C.gold, C.onAcc);
        fnt('x', 22); col(C.white); var tl = doc.splitTextToSize(clean(D.title), CW - 40); doc.text(tl.slice(0, 2), ML, 36);
        fnt('r', 9); col(C.onDark); doc.text(doc.splitTextToSize(clean(D.subtitle || ''), CW)[0] || '', ML, 36 + tl.slice(0, 2).length * 8 + 1);
        fnt('r', 7.5); col(C.onDark2); (D.headRight || []).forEach(function (t, i) { doc.text(clean(t), PW - MR, 12 + i * 4.2, { align: 'right' }); });
        y = 72; if (D.stats && D.stats.length) { stats(D.stats); y += 2; }
        return;
      }
      doc.addImage(ART.cover.url, 'JPEG', 0, 0, PW, PH);
      fnt('b', 8); col(C.gold2); doc.text(clean(D.brand || 'GKH PROJECT CHAMP').toUpperCase(), ML, 18, { charSpace: 1.2 });
      fnt('r', 7.5); col(C.onDark2); (D.headRight || []).forEach(function (t, i) { doc.text(clean(t), PW - MR, 18 + i * 4.2, { align: 'right' }); });
      pill(clean(D.kicker || 'PROJECT DOCUMENT'), ML, 92, C.gold, C.onAcc);
      fnt('x', 34); col(C.white); var tl = doc.splitTextToSize(clean(D.title), CW); doc.text(tl.slice(0, 3), ML, 112, { lineHeightFactor: 1.08 });
      var ty = 112 + tl.slice(0, 3).length * 13; fill(C.gold); doc.rect(ML, ty - 4, 26, 1.4, 'F');
      fnt('l', 12); col(C.onDark); doc.text(doc.splitTextToSize(clean(D.subtitle || ''), CW - 20).slice(0, 3), ML, ty + 6);
      // meta grid
      var my = 200, cw = CW / 3; (D.meta || []).slice(0, 6).forEach(function (m, i) { var mx = ML + (i % 3) * cw, yy = my + Math.floor(i / 3) * 15;
        fnt('b', 6.5); col(C.gold2); doc.text(clean(m[0]).toUpperCase(), mx, yy, { charSpace: 0.6 }); fnt('r', 9.5); col(C.white); doc.text(doc.splitTextToSize(clean(m[1]), cw - 6)[0] || '', mx, yy + 5); });
      // stat tiles
      var st = (D.stats || []).slice(0, 4), sw = (CW - (st.length - 1) * 4) / Math.max(1, st.length);
      st.forEach(function (s, i) { var sx = ML + i * (sw + 4), sy = 238; doc.setGState(new doc.GState({ opacity: 0.88 })); fill(C.ink2); doc.roundedRect(sx, sy, sw, 26, 2.5, 2.5, 'F'); doc.setGState(new doc.GState({ opacity: 1 }));
        stroke(C.gold); doc.setLineWidth(0.35); doc.roundedRect(sx, sy, sw, 26, 2.5, 2.5, 'S');
        fnt('x', 15); col(C.gold2); doc.text(clean(s.v), sx + 5, sy + 12); fnt('b', 6.5); col(C.onDark2); doc.text(doc.splitTextToSize(clean(s.l).toUpperCase(), sw - 8).slice(0, 2), sx + 5, sy + 18.5); });
      fnt('r', 7); col(C.onDark2); doc.text(clean(D.coverNote || ''), ML, 284);
    }
    function pill(t, x, yy, bg, fg) { if (!t) return; fnt('b', 7); var w = doc.getTextWidth(t.toUpperCase()) + 8 + t.length * 0.25; fill(bg); doc.roundedRect(x, yy - 4.2, w, 6.4, 3.2, 3.2, 'F'); col(fg); doc.text(t.toUpperCase(), x + 4, yy, { charSpace: 0.25 }); return w; }

    // ----- contents -----
    function contents() {
      newPage(false); kinds[pageNo()] = 'toc'; fill(C.ink); doc.rect(0, 0, PW, 46, 'F'); doc.addImage(ART.band.url, 'JPEG', 0, 0, PW, 46); fill(C.gold); doc.rect(0, 46, PW, 0.8, 'F');
      pill(clean(WD('inside')), ML, 18, C.gold, C.onAcc); fnt('x', 24); col(C.white); doc.text(clean(WD('contents')), ML, 34);
      var yy = 62, items = tocPages || [];
      (D.chapters || []).forEach(function (ch, i) {
        if (ch.part) { yy += 1.5; fnt('b', 7.5); col(C.goldD); doc.text(clean(ch.part).toUpperCase(), ML, yy, { charSpace: 0.8 }); yy += 6; }
        if (ch.divider) return;
        var pg = (items.filter(function (t) { return t.id === i; })[0] || {}).page;
        fill(C.ink); doc.circle(ML + 3.6, yy - 1.4, 3.6, 'F'); fnt('b', 7.5); col(C.gold2); doc.text(String(ch.no || ''), ML + 3.6, yy - 0.2, { align: 'center' });
        fnt('b', 10.5); col(C.text); var t = clean(ch.title); doc.text(t, ML + 11, yy); var tw = doc.getTextWidth(t);
        stroke(C.line); doc.setLineDash([0.5, 1.2], 0); doc.setLineWidth(0.3); doc.line(ML + 13 + tw, yy - 0.6, PW - MR - 9, yy - 0.6); doc.setLineDash([], 0);
        fnt('b', 10.5); col(C.goldD); doc.text(pg ? String(pg) : '', PW - MR, yy, { align: 'right' });
        if (ch.blurb) { fnt('r', 7.5); col(C.muted); doc.text(doc.splitTextToSize(clean(ch.blurb), CW - 20)[0], ML + 11, yy + 4.2); yy += 4.2; }
        yy += 8.2; if (yy > 270) { newPage(false); kinds[pageNo()] = 'toc'; yy = 24; }
      });
    }

    // ----- part divider (full page) -----
    function divider(ch) {
      newPage(false); kinds[pageNo()] = 'divider'; doc.addImage(ART.divider.url, 'JPEG', 0, 0, PW, PH);
      fnt('x', 80); col(C.ghost); doc.text(String(ch.partNo || ''), PW - MR, 110, { align: 'right' });
      pill(clean(ch.part || 'Part'), ML, 120, C.gold, C.onAcc); fnt('x', 32); col(C.white); var tl = doc.splitTextToSize(clean(ch.title), CW - 10); doc.text(tl, ML, 138, { lineHeightFactor: 1.08 });
      var yy = 140 + tl.length * 12; fill(C.gold); doc.rect(ML, yy - 4, 26, 1.4, 'F');
      if (ch.blurb) { fnt('l', 11); col(C.onDark); var bl = doc.splitTextToSize(clean(ch.blurb), CW - 30); doc.text(bl, ML, yy + 6); yy += 8 + bl.length * 5.5; }
      (ch.list || []).forEach(function (t, i) { fnt('b', 9.5); col(C.gold2); doc.text(String(t[0]), ML, yy + 10 + i * 8); fnt('r', 9.5); col(C.white); doc.text(clean(t[1]), ML + 9, yy + 10 + i * 8); });
      fnt('r', 7); col(C.onDark2); doc.text(clean(D.footer || D.title), ML, 290); fnt('b', 7); col(C.gold2); doc.text(String(pageNo()), PW - MR, 290, { align: 'right' });
    }

    // ----- chapter header band -----
    function chapterHead(ch) {
      if (D.flow) {   // compact documents (the charter): sections run on, each with a slim black title bar
        need(34); if (y > 30) y += 2; chap = ch; if (!chapAt[pageNo()]) chapAt[pageNo()] = ch; toc.push({ id: ch._i, page: pageNo() });
        fill(C.ink); doc.roundedRect(ML, y, CW, 9.5, 2.2, 2.2, 'F'); fill(C.gold); doc.roundedRect(ML, y, 13, 9.5, 2.2, 2.2, 'F'); doc.rect(ML + 9, y, 4, 9.5, 'F');
        fnt('x', 10); col(C.ink); doc.text(String(ch.no || '').padStart(2, '0'), ML + 6.5, y + 6.6, { align: 'center' });
        fnt('b', 10.5); col(C.white); doc.text(clean(ch.title), ML + 17, y + 6.5);
        if (ch.kicker) { fnt('b', 6.5); col(C.gold2); doc.text(clean(ch.kicker).toUpperCase(), PW - MR - 4, y + 6.2, { align: 'right', charSpace: 0.4 }); }
        y += 15; if (ch.lead) { fnt('l', 9.5); col(C.text); var l2 = doc.splitTextToSize(clean(ch.lead), CW); need(l2.length * 4.4); doc.text(l2, ML, y); y += l2.length * 4.4 + 2; }
        return;
      }
      need(70);
      if (y > TOP + 2 || pageNo() === 1) { newPage(false); }
      chap = ch; chapAt[pageNo()] = ch; kinds[pageNo()] = 'chapter'; toc.push({ id: ch._i, page: pageNo() });
      doc.addImage(ART.band.url, 'JPEG', 0, 0, PW, 40); fill(C.gold); doc.rect(0, 40, PW, 0.8, 'F');
      fnt('x', 46); col(C.ghost); doc.text(String(ch.no || '').padStart(2, '0'), PW - MR, 33, { align: 'right' });
      pill(clean(ch.kicker || D.short || ''), ML, 15, C.gold, C.onAcc);
      fnt('x', 20); col(C.white); var tl = doc.splitTextToSize(clean(ch.title), CW - 34); doc.text(tl.slice(0, 2), ML, tl.length > 1 ? 26 : 30, { lineHeightFactor: 1.05 });
      y = 50;
      if (ch.lead) { fnt('l', 10.5); col(C.text); var ll = doc.splitTextToSize(clean(ch.lead), CW); doc.text(ll, ML, y); y += ll.length * 4.9 + 3; }
    }

    // ----- blocks -----
    function rich(text, x0, width, size, color, lineH) {   // wraps runs with bold, returns height
      var words = []; runs(text).forEach(function (r) { r.t.split(/(\s+)/).forEach(function (w) { if (w) words.push({ t: w, b: r.b }); }); });
      var lines = [[]], lw = 0, sp;
      words.forEach(function (w) { fnt(w.b ? 'b' : 'r', size); var ww = doc.getTextWidth(w.t); if (/^\s+$/.test(w.t)) { if (lw) { lines[lines.length - 1].push(w); lw += ww; } return; }
        if (lw + ww > width && lw > 0) { var last = lines[lines.length - 1]; while (last.length && /^\s+$/.test(last[last.length - 1].t)) last.pop(); lines.push([]); lw = 0; } lines[lines.length - 1].push(w); lw += ww; });
      var lh = lineH || size * 0.43; lines.forEach(function (ln) { need(lh + 0.5); var xx = x0; ln.forEach(function (w) { fnt(w.b ? 'b' : 'r', size); col(w.b ? C.ink : color || C.text); doc.text(w.t, xx, y); xx += doc.getTextWidth(w.t); }); y += lh; });
      return lines.length * lh;
    }
    function text(b) {
      paras(b.text).forEach(function (p) {
        if (p.k === 'h') { need(12); y += 2; fnt('b', 11); col(C.ink); doc.text(clean(p.t), ML, y); y += 1.6; fill(C.gold); doc.rect(ML, y, 10, 0.7, 'F'); y += 4.6; return; }
        if (p.k === 'li' || p.k === 'ol') { need(6); if (p.k === 'li') { fill(C.gold); doc.circle(ML + 1.6, y - 1.2, 0.95, 'F'); } else { fnt('b', 8.6); col(C.goldD); doc.text(p.n + '.', ML, y); }
          rich(p.t, ML + 5.5, CW - 5.5, b.size || 9, C.text); y += 1.2; return; }
        need(8); rich(p.t, ML, CW, b.size || 9, C.text); y += 2.4;
      });
      y += 1;
    }
    function h3(t) { need(16); y += 2.5; fnt('b', 12); col(C.ink); doc.text(clean(t), ML, y); y += 2; fill(C.gold); doc.rect(ML, y, 12, 0.8, 'F'); y += 5.5; }
    function stats(items) {
      var n = items.length, gap = 4, w = (CW - gap * (n - 1)) / n, h = 24; need(h + 4);
      items.forEach(function (s, i) { var x0 = ML + i * (w + gap); fill(i === 0 ? C.ink : C.cream); doc.roundedRect(x0, y, w, h, 2.5, 2.5, 'F'); if (i) { stroke(C.line); doc.setLineWidth(0.3); doc.roundedRect(x0, y, w, h, 2.5, 2.5, 'S'); }
        fill(C.gold); doc.rect(x0 + 4, y + 4, 8, 0.9, 'F');
        fnt('x', clean(s.v).length > 13 ? 10.5 : clean(s.v).length > 9 ? 12.5 : 15); col(i === 0 ? C.gold2 : C.ink); doc.text(clean(s.v), x0 + 4, y + 12.5);
        fnt('b', 6.3); col(i === 0 ? C.onDark2 : C.muted); doc.text(doc.splitTextToSize(clean(s.l).toUpperCase(), w - 7).slice(0, 2), x0 + 4, y + 17.5, { charSpace: 0.3 }); });
      y += h + 5;
    }
    function cards(b) {
      var items = b.items || [], colsN = Math.max(1, Math.min(b.cols || 2, items.length)), gap = 4, w = (CW - gap * (colsN - 1)) / colsN;
      for (var i = 0; i < items.length; i += colsN) {
        var row = items.slice(i, i + colsN), hs = row.map(function (c) { fnt('r', 8.2); var tl = doc.splitTextToSize(clean(c.text || '').replace(/\*\*/g, ''), w - 10); fnt('b', 9.5); var hl = doc.splitTextToSize(clean(c.title || ''), w - 10 - (c.tag ? 22 : 0)); return { tl: tl, hl: hl, h: 7 + hl.length * 4.4 + tl.length * 3.7 + 4 }; }), h = Math.max.apply(null, hs.map(function (x) { return x.h; }));
        need(h + gap);
        row.forEach(function (c, k) { var x0 = ML + k * (w + gap), q = hs[k]; fill(c.dark ? C.ink : C.cream); doc.roundedRect(x0, y, w, h, 2.5, 2.5, 'F'); fill(c.color || C.gold); doc.roundedRect(x0, y, 1.6, h, 0.8, 0.8, 'F');
          if (c.tag) { fnt('b', 6); var tw = doc.getTextWidth(c.tag.toUpperCase()) + 5; fill(c.tagColor || C.gold); doc.roundedRect(x0 + w - tw - 3, y + 3, tw, 4.6, 2.3, 2.3, 'F'); col(C.ink); doc.text(clean(c.tag).toUpperCase(), x0 + w - tw - 0.5, y + 6.2); }
          fnt('b', 9.5); col(c.dark ? C.gold2 : C.ink); doc.text(q.hl, x0 + 5.5, y + 6.8); fnt('r', 8.2); col(c.dark ? C.onDark : C.text); doc.text(q.tl, x0 + 5.5, y + 7 + q.hl.length * 4.4 + 0.6, { lineHeightFactor: 1.3 }); });
        y += h + gap;
      }
      y += 1;
    }
    function callout(b) {
      fnt('r', 8.8); var tl = doc.splitTextToSize(clean(b.text || '').replace(/\*\*/g, ''), CW - 14), h = 9 + (b.title ? 5 : 0) + tl.length * 4.1; need(h + 3);
      fill(b.dark ? C.ink : C.tint); doc.roundedRect(ML, y, CW, h, 2.5, 2.5, 'F'); fill(C.gold); doc.rect(ML, y, 1.6, h, 'F');
      var yy = y + 6.5; if (b.title) { fnt('b', 9.5); col(b.dark ? C.gold2 : C.goldD); doc.text(clean(b.title), ML + 7, yy); yy += 5; }
      fnt('r', 8.8); col(b.dark ? C.onDark : C.text); doc.text(tl, ML + 7, yy, { lineHeightFactor: 1.32 }); y += h + 4;
    }
    function table(b) {
      if (!b.rows || !b.rows.length) { if (b.empty) callout({ text: b.empty }); return; }
      var ws = b.widths || b.head.map(function () { return 1; }), sum = ws.reduce(function (a, v) { return a + v; }, 0), cs = {};
      ws.forEach(function (v, i) { cs[i] = { cellWidth: CW * v / sum }; });
      var body = b.rows.map(function (r) { return r.map(function (c0) { var c = cellOf(c0); return clean(c.t == null ? '' : c.t); }); });
      need(18);
      doc.autoTable({ startY: y, margin: { left: ML, right: MR, top: 20, bottom: PH - BOT + 2 }, head: [b.head.map(clean)], body: body, theme: 'plain', columnStyles: cs, tableWidth: CW,
        styles: { font: 'Poppins', fontSize: b.size || 7.8, cellPadding: { top: 1.9, bottom: 1.9, left: 2.2, right: 2.2 }, textColor: C.text, lineColor: C.line, lineWidth: { bottom: 0.2 }, overflow: 'linebreak', valign: 'middle' },
        headStyles: { fillColor: C.ink, textColor: C.gold2, fontStyle: 'bold', fontSize: (b.size || 7.8) - 0.4, lineWidth: 0 },
        alternateRowStyles: { fillColor: C.cream },
        didParseCell: function (h) { if (h.section !== 'body') return; var c = cellOf(b.rows[h.row.index][h.column.index]);
          if (c.b) h.cell.styles.fontStyle = 'bold'; if (c.center) h.cell.styles.halign = 'center'; if (c.right) h.cell.styles.halign = 'right';
          if (c.rag) { h.cell.styles.fillColor = RAG[c.rag]; h.cell.styles.textColor = C.white; h.cell.styles.fontStyle = 'bold'; h.cell.styles.halign = 'center'; }
          if (c.fill) { h.cell.styles.fillColor = c.fill; } if (c.total) { h.cell.styles.fillColor = C.tint; h.cell.styles.fontStyle = 'bold'; }
          if (c.img) { var ih = c.imgH || 12; h.cell.styles.minCellHeight = ih + 3; h.cell.styles.cellPadding = { top: 1.5, bottom: 1.5, left: ih + 4.4, right: 2.2 }; } },
        didDrawCell: function (h) { if (h.section !== 'body') return; var r0 = b.rows[h.row.index]; if (!r0) return; var c = cellOf(r0[h.column.index]); if (!c.img) return; var ih = c.imgH || 12; try { doc.addImage(c.img, 'JPEG', h.cell.x + 2.2, h.cell.y + (h.cell.height - ih) / 2, ih, ih); } catch (x) {} },
        didDrawPage: function (h) { if (h.pageNumber > 1 || doc.getNumberOfPages() > 1) { /* header on continuation pages */ } }
      });
      // autoTable may have added pages: give them the continuation band + footer
      y = doc.lastAutoTable.finalY + 5;
      if (b.note) { fnt('r', 7); col(C.muted); var nl = doc.splitTextToSize(clean(b.note), CW); need(nl.length * 3.4); doc.text(nl, ML, y); y += nl.length * 3.4 + 2; }
    }
    function kv(b) { table({ head: b.head || ['Item', 'Detail'], rows: b.rows.map(function (r) { return [{ t: r[0], b: true }, r[1]]; }), widths: b.widths || [1, 2.4], size: 8 }); }
    function image(b) {
      var im = b._img; if (!im) return; var w = b.w || CW, h = w * im.h / im.w, maxH = b.maxH || 150; if (h > maxH) { w = w * maxH / h; h = maxH; }
      need(h + (b.title ? 9 : 4)); if (b.title) { fnt('b', 8.5); col(C.muted); doc.text(clean(b.title).toUpperCase(), ML, y, { charSpace: 0.4 }); y += 3; }
      if (!im.bare) { stroke(C.line); doc.setLineWidth(0.25); doc.roundedRect(ML, y, CW, h + 4, 2, 2, 'S'); }   // a transparent picture (the SDG wheel) has no frame
      doc.addImage(im.url, /^data:image\/png/.test(im.url) ? 'PNG' : 'JPEG', ML + (CW - w) / 2, y + 2, w, h); y += h + 8;
    }
    // the closing sign-off: the name in script (a picture just taller than the text), then the title, organisation and who issues it
    function signoff(b) { var im = b.img || {}, h = 8.5, w = im.h ? h * im.w / im.h : 0; need(h + 18); y += 2;
      if (im.url) { doc.addImage(im.url, 'PNG', ML - 1, y - 1, w, h); y += h + 1.5; } else { fnt('b', 11); col(C.ink); doc.text(clean(b.name), ML, y + 4); y += 7; }
      if (b.role) { fnt('b', 8.5); col(C.ink); doc.text(clean(b.role), ML, y); y += 3.9; } if (b.org) { fnt('r', 8.5); col(C.muted); doc.text(clean(b.org), ML, y); y += 3.9; }
      if (b.issuer) { fnt('i', 7.5); col(C.muted); doc.text('Issued by the ' + b.issuer, ML, y); y += 3.6; } y += 4; }
    function sign(b) {
      if (b.intro) { need(10); fnt('r', 8.5); col(C.muted); var il = doc.splitTextToSize(clean(b.intro), CW); doc.text(il, ML, y); y += il.length * 3.9 + 3; }
      var w = (CW - 4) / 2, h = 30; (b.rows || []).forEach(function (r, i) { if (i % 2 === 0) need(h + 4); var x0 = ML + (i % 2) * (w + 4);
        fill(C.cream); doc.roundedRect(x0, y, w, h, 2.5, 2.5, 'F'); fill(C.gold); doc.rect(x0, y, 1.6, h, 'F');
        fnt('b', 6.6); col(C.goldD); doc.text(clean(r.role).toUpperCase(), x0 + 5.5, y + 6, { charSpace: 0.4 }); fnt('b', 9.5); col(C.ink); doc.text(clean(r.name || ' '), x0 + 5.5, y + 11.5);
        stroke(C.muted); doc.setLineWidth(0.25); doc.line(x0 + 5.5, y + 22, x0 + w * 0.62, y + 22); doc.line(x0 + w * 0.68, y + 22, x0 + w - 5, y + 22);
        fnt('r', 6.5); col(C.muted); doc.text(clean(WD('signature')), x0 + 5.5, y + 25.5); doc.text(clean(WD('date')), x0 + w * 0.68, y + 25.5);
        if (i % 2 === 1 || i === b.rows.length - 1) y += h + 4; });
    }
    function block(b) {
      if (b.t === 'p') return text(b); if (b.t === 'h') return h3(b.text); if (b.t === 'stats') return stats(b.items); if (b.t === 'cards') return cards(b); if (b.t === 'callout') return callout(b);
      if (b.t === 'table') { if (b.title) h3(b.title); return table(b); } if (b.t === 'kv') { if (b.title) h3(b.title); return kv(b); } if (b.t === 'chart' || b.t === 'image') return image(b); if (b.t === 'signoff') return signoff(b); if (b.t === 'sign') { if (b.title) h3(b.title); return sign(b); }
      if (b.t === 'break') { newPage(true); y = 20; } if (b.t === 'space') y += b.h || 4;
    }

    cover();
    if (D.toc) contents();
    (D.chapters || []).forEach(function (ch, i) { ch._i = i; if (ch.divider) { divider(ch); y = BOT + 1; return; } chapterHead(ch); (ch.blocks || []).forEach(block); });
    // ⚖ the closing pages (ESG documents): the disclaimer, then the back cover as the very last page
    var CL = D.closing, rgb = function (h, d) { h = String(h || d).replace('#', ''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; };
    if (CL && CL.disclaimer) { var Dd = CL.disclaimer, light = rgb(Dd.light, '#A8DC7C'), ink = rgb(Dd.ink, '#0C3A2C'), mix = function (a, b, t) { return a.map(function (v, i) { return Math.round(v * (1 - t) + b[i] * t); }); };
      newPage(false); kinds[pageNo()] = 'closing'; fill(mix(light, [255, 255, 255], 0.35)); doc.rect(0, 0, PW, PH, 'F');
      var yy = 30; fnt('l', 30); col(ink); doc.text('Disclaimer', ML, yy); yy += 9; fnt('r', 8.6); col([30, 41, 59]);
      Dd.paras.forEach(function (t) { var L = doc.splitTextToSize(clean(t), PW - ML - MR); doc.text(L, ML, yy, { align: 'justify', maxWidth: PW - ML - MR, lineHeightFactor: 1.35 }); yy += L.length * 4.3 + 4; });
      yy += 4; fnt('l', 21); col(ink); var TL = doc.splitTextToSize(clean(Dd.thanks), PW - ML - MR - 20); doc.text(TL, ML, yy + 6, { lineHeightFactor: 1.15 }); yy += TL.length * 9 + 10;
      var top = Math.max(yy + 6, 196); fill(ink); doc.roundedRect(-8, top, PW + 16, PH - top + 10, 16, 16, 'F');
      fnt('b', 12); col([255, 255, 255]); doc.text(String(Dd.contactLabel || 'Contact').toUpperCase(), ML, top + 24); fnt('b', 8.6); doc.text(clean(Dd.contact.org), ML, top + 36); fnt('r', 8.6);
      (Dd.contact.left || []).forEach(function (t, i) { doc.text(clean(t), ML, top + 41.5 + i * 5); }); (Dd.contact.right || []).forEach(function (t, i) { doc.text(clean(t), PW / 2 + 6, top + 36 + i * 5); });
      fnt('r', 7); col(mix(light, [255, 255, 255], 0.3)); doc.text(String(Dd.credit || 'Designed and developed by Global Knowledge House'), ML, PH - 12); }
    if (CL && CL.back && CL.back.url) { newPage(false); kinds[pageNo()] = 'cover'; doc.addImage(CL.back.url, 'JPEG', 0, 0, PW, PH); }
    // last pass: pages a long table added get the slim band; every page but the cover and dividers gets the footer
    var total = doc.getNumberOfPages(), cur = null;
    for (var pgi = 1; pgi <= total; pgi++) { if (chapAt[pgi]) cur = chapAt[pgi]; var k = kinds[pgi]; doc.setPage(pgi);
      if (!k) contHead(cur); if (k !== 'cover' && k !== 'divider' && k !== 'closing') footer(pgi); }
    doc.setPage(total);
    return { doc: doc, toc: toc };
  }
  function pdf(D) {
    return libsPdf().then(function () { return prep(D); }).then(function () {
      var r1 = pdfDoc(D, []), r2 = D.toc ? pdfDoc(D, r1.toc) : r1, doc = r2.doc;
      var blob = doc.output('blob'); return { blob: blob, pages: doc.getNumberOfPages(), name: (D.fileBase || 'Document') + '.pdf' };
    });
  }
  // load the artwork and turn chart blocks into pictures
  function prep(D) {
    use(D); var pk = (D.photos || []).map(function (p) { return String(p).length + ':' + String(p).slice(-24); }).join(','), ak = JSON.stringify(D.theme || 'champ') + '|' + pk;
    if (D._artTheme !== ak) { D._art = null; D._artTheme = ak; (D.chapters || []).forEach(function (ch) { (ch.blocks || []).forEach(function (b) { if (b.t === 'chart') b._img = null; }); }); }
    // your photos (up to 3: the cover, the part pages, the chapter bands), loaded before the artwork is drawn; a photo that will not load is left out
    var pics = (D.photos || []).slice(0, 3).map(function (src) { return new Promise(function (ok) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = function () { ok(null); }; im.src = src; }); });
    var made = Promise.all(pics).then(function (P) { use(D); var p = function (i) { return P[i] || P[i - 1] || P[0] || null; };   // the theme again: another document may have been prepared while the photos loaded
      D._art = D._art || { cover: art('cover', 1240, 1754, 7, p(0)), divider: art('divider', 1240, 1754, 23, p(1)), band: art('band', 1600, 300, 41, p(2)) }; });
    var fonts = document.fonts && document.fonts.load ? Promise.all(['400 20px Poppins', '600 20px Poppins', '800 20px Poppins'].map(function (f) { return document.fonts.load(f).catch(function () {}); })) : Promise.resolve();
    return Promise.all([fonts, made]).then(function () { (D.chapters || []).forEach(function (ch) { (ch.blocks || []).forEach(function (b) { if (b.t === 'chart' && !b._img) b._img = chart(b); if (b.t === 'image' && !b._img && b.url) b._img = { url: b.url, w: b.iw, h: b.ih, png: /^data:image\/png/.test(b.url) ? b.url : undefined, bare: !!b.bare }; }); }); });
  }

  /* ---------- Word ---------- */
  function docx(D) {
    return libsDocx().then(function () { return prep(D); }).then(function () {
      var X = window.docx, FN = 'Poppins', TW = 9638, RTL = !!(window.ChampI18n && window.ChampI18n.rtl && window.ChampI18n.rtl(D.lang));   // Arabic, Persian, Urdu: right to left
      var XP = function (o) { return new X.Paragraph(RTL && typeof o === 'object' && !o.bidirectional ? Object.assign({ bidirectional: true }, o) : o); };   // A4 with 2 cm margins, in twips
      var T = function (t, o) { return new X.TextRun(Object.assign({ text: clean(t), font: FN, size: 18, color: HEX(C.text) }, RTL ? { rightToLeft: true } : {}, o || {})); };
      var P = function (r, o) { return new XP(Object.assign({ spacing: { after: 80, line: 290 }, children: Array.isArray(r) ? r : [r] }, RTL ? { bidirectional: true, alignment: X.AlignmentType.RIGHT } : {}, o || {})); };
      var NB = { style: X.BorderStyle.NONE, size: 0, color: 'FFFFFF' }, NOB = { top: NB, bottom: NB, left: NB, right: NB, insideHorizontal: NB, insideVertical: NB };
      var LB = { style: X.BorderStyle.SINGLE, size: 4, color: HEX(C.line) };
      var shade = function (c) { return { type: X.ShadingType.CLEAR, color: 'auto', fill: HEX(c) }; };
      var img = function (im, wpx, type) { var h = Math.round(wpx * im.h / im.w); return new X.ImageRun({ type: type || 'jpg', data: u8(type === 'png' ? im.png : im.url), transformation: { width: wpx, height: h } }); };
      var rich = function (t, o) { return runs(t).map(function (r) { return T(r.t, Object.assign({}, o || {}, r.b ? { bold: true, color: HEX(C.ink) } : {})); }); };
      var box = function (children, fillC, o) { o = o || {}; return new X.Table({ visuallyRightToLeft: RTL,  width: { size: TW, type: X.WidthType.DXA }, columnWidths: [TW], borders: NOB, rows: [new X.TableRow({ children: [new X.TableCell({ width: { size: TW, type: X.WidthType.DXA }, shading: shade(fillC),
        borders: { top: NB, bottom: NB, right: NB, left: o.bar ? { style: X.BorderStyle.SINGLE, size: 24, color: HEX(C.gold) } : NB }, margins: { top: o.pad || 160, bottom: o.pad || 160, left: 240, right: 240 }, children: children })] })] }); };
      var kids = [];
      var gap = function (n) { kids.push(P(T(''), { spacing: { after: n || 60 } })); };
      // cover
      if (D.cover === 'band') {
        kids.push(box([P(T(D.brand || 'GKH PROJECT CHAMP', { bold: true, color: HEX(C.gold2), size: 15 })), P(T((D.kicker || '').toUpperCase(), { bold: true, color: HEX(C.gold), size: 16 })), P(T(D.title, { bold: true, color: 'FFFFFF', size: 40 })), P(T(D.subtitle || '', { color: HEX(C.onDark), size: 18 }))].concat((D.headRight || []).map(function (t) { return P(T(t, { color: HEX(C.onDark2), size: 15 }), { spacing: { after: 0 } }); })), C.ink, { pad: 240 }));
        gap(120); if (D.stats) kids.push(statTable(D.stats)); gap(120);
      } else {
        kids.push(P(img(D._art.band, 640), { spacing: { after: 0 } }));
        kids.push(box([P(T(D.brand || 'GKH PROJECT CHAMP', { bold: true, color: HEX(C.gold2), size: 16 })), P(T((D.kicker || '').toUpperCase(), { bold: true, color: HEX(C.gold), size: 18 }), { spacing: { before: 400, after: 120 } }),
          P(T(D.title, { bold: true, color: 'FFFFFF', size: 60 }), { spacing: { after: 160, line: 260 } }), P(T(D.subtitle || '', { color: HEX(C.onDark), size: 22 }), { spacing: { after: 400 } })]
          .concat((D.meta || []).map(function (m) { return P([T(m[0].toUpperCase() + '   ', { bold: true, color: HEX(C.gold2), size: 15 }), T(m[1], { color: 'FFFFFF', size: 19 })], { spacing: { after: 60 } }); })), C.ink, { pad: 400 }));
        gap(160); if (D.stats) kids.push(statTable(D.stats));
        kids.push(new XP({ children: [new X.PageBreak()] }));
      }
      function statTable(items) { var n = items.length, w = Math.floor(TW / n), ws = items.map(function (s, i) { return i === n - 1 ? TW - w * (n - 1) : w; });
        return new X.Table({ visuallyRightToLeft: RTL,  width: { size: TW, type: X.WidthType.DXA }, columnWidths: ws, borders: NOB, rows: [new X.TableRow({ children: items.map(function (s, i) { return new X.TableCell({ width: { size: ws[i], type: X.WidthType.DXA }, shading: shade(i === 0 ? C.ink : C.cream), borders: { top: NB, bottom: NB, left: { style: X.BorderStyle.SINGLE, size: 12, color: 'FFFFFF' }, right: { style: X.BorderStyle.SINGLE, size: 12, color: 'FFFFFF' } }, margins: { top: 140, bottom: 140, left: 160, right: 120 },
          children: [P(T(s.v, { bold: true, size: 30, color: HEX(i === 0 ? C.gold2 : C.ink) }), { spacing: { after: 20 } }), P(T(String(s.l).toUpperCase(), { bold: true, size: 13, color: i === 0 ? HEX(C.onDark2) : HEX(C.muted) }), { spacing: { after: 0 } })] }); }) })] }); }
      // contents (no page numbers in Word: Word numbers pages itself)
      if (D.toc) {
        kids.push(box([P(T(WD('inside').toUpperCase(), { bold: true, color: HEX(C.gold), size: 15 })), P(T(WD('contents'), { bold: true, color: 'FFFFFF', size: 44 }))], C.ink, { pad: 260 })); gap(160);
        (D.chapters || []).forEach(function (ch) { if (ch.part) kids.push(P(T(ch.part.toUpperCase(), { bold: true, color: HEX(C.goldD), size: 15 }), { spacing: { before: 160, after: 60 } })); if (ch.divider) return;
          kids.push(P([T(String(ch.no || '') + '   ', { bold: true, color: HEX(C.gold), size: 21 }), T(ch.title, { bold: true, size: 21, color: HEX(C.ink) })].concat(ch.blurb ? [new X.TextRun({ break: 1 }), T('      ' + ch.blurb, { size: 15, color: HEX(C.muted) })] : []), { spacing: { after: 110 } })); });
        kids.push(new XP({ children: [new X.PageBreak()] }));
      }
      var first = true;
      (D.chapters || []).forEach(function (ch) {
        if (ch.divider) {
          if (!first) kids.push(new XP({ children: [new X.PageBreak()] }));
          kids.push(box([P(T((ch.part || '').toUpperCase(), { bold: true, color: HEX(C.gold), size: 18 }), { spacing: { before: 1400 } }), P(T(ch.title, { bold: true, color: 'FFFFFF', size: 64 }), { spacing: { after: 200 } }), P(T(ch.blurb || '', { color: HEX(C.onDark), size: 22 }), { spacing: { after: 300 } })]
            .concat((ch.list || []).map(function (t) { return P([T(t[0] + '   ', { bold: true, color: HEX(C.gold2), size: 20 }), T(t[1], { color: 'FFFFFF', size: 20 })]); })).concat([P(T(''), { spacing: { after: 1600 } })]), C.ink, { pad: 400 }));
          kids.push(new XP({ children: [new X.PageBreak()] })); first = true; return;
        }
        if (!first && !ch.sameP && !D.flow) kids.push(new XP({ children: [new X.PageBreak()] })); first = false;
        kids.push(box([P(T(((ch.kicker || D.short || '') + '').toUpperCase(), { bold: true, color: HEX(C.gold), size: 15 })), P([T((ch.no ? ch.no + '   ' : ''), { bold: true, color: HEX(C.gold2), size: 40 }), T(ch.title, { bold: true, color: 'FFFFFF', size: 40 })], { spacing: { after: 0 } })], C.ink, { pad: 220 }));
        gap(140);
        if (ch.lead) kids.push(P(T(ch.lead, { size: 21, color: HEX(C.text) }), { spacing: { after: 160, line: 300 } }));
        (ch.blocks || []).forEach(function (b) { wblock(b); });
      });
      function H3(t) { kids.push(new XP({ spacing: { before: 220, after: 100 }, border: { bottom: { style: X.BorderStyle.SINGLE, size: 10, color: HEX(C.gold), space: 3 } }, children: [T(t, { bold: true, size: 24, color: HEX(C.ink) })] })); }
      function wtable(b) {
        if (!b.rows || !b.rows.length) { if (b.empty) kids.push(box([P(T(b.empty, { italics: true, color: HEX(C.muted) }))], C.tint, { bar: 1, pad: 100 })); return; }
        var ws = b.widths || b.head.map(function () { return 1; }), sum = ws.reduce(function (a, v) { return a + v; }, 0); ws = ws.map(function (v) { return Math.floor(v * TW / sum); }); ws[ws.length - 1] += TW - ws.reduce(function (a, v) { return a + v; }, 0);
        var cell = function (c0, w, o) { var c = cellOf(c0); o = o || {}; var f = c.rag ? RAG[c.rag] : c.fill || (c.total ? C.tint : o.fill); return new X.TableCell({ width: { size: w, type: X.WidthType.DXA }, shading: f ? shade(f) : undefined, borders: { top: NB, left: NB, right: NB, bottom: LB }, margins: { top: 70, bottom: 70, left: 100, right: 100 }, verticalAlign: X.VerticalAlign.CENTER,
          children: (c.img ? [P(new X.ImageRun({ type: 'jpg', data: u8(c.img), transformation: { width: Math.round((c.imgH || 12) * 3.2), height: Math.round((c.imgH || 12) * 3.2) } }), { spacing: { after: 40 } })] : []).concat([P(T(c.t == null ? '' : c.t, { bold: !!(c.b || c.rag || c.total || o.head), color: o.head ? HEX(C.gold2) : c.rag ? 'FFFFFF' : HEX(C.text), size: o.head ? 15 : 16 }), { spacing: { after: 0, line: 250 }, alignment: c.rag || c.center ? X.AlignmentType.CENTER : c.right ? X.AlignmentType.RIGHT : X.AlignmentType.LEFT })]) }); };
        kids.push(new X.Table({ visuallyRightToLeft: RTL,  width: { size: TW, type: X.WidthType.DXA }, columnWidths: ws, borders: NOB, rows: [new X.TableRow({ tableHeader: true, children: b.head.map(function (h, i) { return cell(h, ws[i], { head: 1, fill: C.ink }); }) })]
          .concat(b.rows.map(function (r, ri) { return new X.TableRow({ cantSplit: true, children: r.map(function (c, i) { return cell(c, ws[i], { fill: ri % 2 ? C.cream : null }); }) }); })) }));
        if (b.note) kids.push(P(T(b.note, { size: 14, color: HEX(C.muted), italics: true }), { spacing: { before: 60 } })); gap(80);
      }
      function wblock(b) {
        if (b.t === 'p') { paras(b.text).forEach(function (p) { if (p.k === 'h') { kids.push(P(T(p.t, { bold: true, size: 22, color: HEX(C.ink) }), { spacing: { before: 160, after: 80 } })); return; }
            if (p.k === 'li') { kids.push(new XP({ numbering: { reference: 'champdots', level: 0 }, spacing: { after: 50, line: 280 }, children: rich(p.t) })); return; }
            if (p.k === 'ol') { kids.push(P([T(p.n + '.  ', { bold: true, color: HEX(C.goldD) })].concat(rich(p.t)), { indent: { left: 300, hanging: 300 } })); return; }
            kids.push(P(rich(p.t), { spacing: { after: 110, line: 290 } })); }); return; }
        if (b.t === 'h') return H3(b.text);
        if (b.t === 'stats') { kids.push(statTable(b.items)); gap(140); return; }
        if (b.t === 'cards') { var n = Math.max(1, Math.min(b.cols || 2, (b.items || []).length)), w = Math.floor(TW / n), ws = []; for (var q = 0; q < n; q++) ws.push(q === n - 1 ? TW - w * (n - 1) : w); var rows = [];
          for (var i = 0; i < b.items.length; i += n) rows.push(new X.TableRow({ cantSplit: true, children: ws.map(function (wd, k) { var c = b.items[i + k]; return new X.TableCell({ width: { size: wd, type: X.WidthType.DXA }, shading: c ? shade(c.dark ? C.ink : C.cream) : undefined,
            borders: { top: { style: X.BorderStyle.SINGLE, size: 24, color: 'FFFFFF' }, bottom: { style: X.BorderStyle.SINGLE, size: 24, color: 'FFFFFF' }, right: { style: X.BorderStyle.SINGLE, size: 24, color: 'FFFFFF' }, left: c ? { style: X.BorderStyle.SINGLE, size: 24, color: HEX(C.gold) } : NB }, margins: { top: 120, bottom: 120, left: 180, right: 140 },
            children: c ? [P([T(c.title, { bold: true, size: 20, color: HEX(c.dark ? C.gold2 : C.ink) })].concat(c.tag ? [T('   ' + c.tag.toUpperCase(), { bold: true, size: 13, color: HEX(C.goldD) })] : []), { spacing: { after: 60 } }), P(rich(c.text || '', { size: 17, color: c.dark ? HEX(C.onDark) : HEX(C.text) }), { spacing: { after: 0, line: 270 } })] : [P(T(''))] }); }) }));
          kids.push(new X.Table({ visuallyRightToLeft: RTL,  width: { size: TW, type: X.WidthType.DXA }, columnWidths: ws, borders: NOB, rows: rows })); gap(120); return; }
        if (b.t === 'callout') { kids.push(box([].concat(b.title ? [P(T(b.title, { bold: true, size: 20, color: HEX(b.dark ? C.gold2 : C.goldD) }))] : []).concat([P(rich(b.text || '', { size: 18, color: b.dark ? HEX(C.onDark) : HEX(C.text) }), { spacing: { after: 0, line: 280 } })]), b.dark ? C.ink : C.tint, { bar: 1, pad: 140 })); gap(140); return; }
        if (b.t === 'table') { if (b.title) H3(b.title); return wtable(b); }
        if (b.t === 'kv') { if (b.title) H3(b.title); return wtable({ head: b.head || ['Item', 'Detail'], rows: b.rows.map(function (r) { return [{ t: r[0], b: true }, r[1]]; }), widths: b.widths || [1, 2.4] }); }
        if (b.t === 'signoff') { var si = b.img || {}; if (si.url) kids.push(P(img({ url: si.url, w: si.w, h: si.h, png: si.url }, Math.round(32 * si.w / si.h), 'png'), { spacing: { before: 120, after: 20 } })); else kids.push(P(T(b.name, { bold: true, size: 24 })));
          if (b.role) kids.push(P(T(b.role, { bold: true, size: 18 }), { spacing: { after: 0 } })); if (b.org) kids.push(P(T(b.org, { size: 18, color: HEX(C.muted) }), { spacing: { after: 0 } })); if (b.issuer) kids.push(P(T('Issued by the ' + b.issuer, { italics: true, size: 16, color: HEX(C.muted) }))); gap(80); return; }
        if (b.t === 'chart' || b.t === 'image') { if (!b._img) return; if (b.title) kids.push(P(T(b.title.toUpperCase(), { bold: true, size: 15, color: HEX(C.muted) }), { spacing: { before: 120 } })); kids.push(P(img(b._img, Math.min(640, b.wpx || 640), b._img.png ? 'png' : 'jpg'), { alignment: X.AlignmentType.CENTER })); gap(80); return; }
        if (b.t === 'sign') { if (b.title) H3(b.title); if (b.intro) kids.push(P(T(b.intro, { color: HEX(C.muted), size: 17 })));
          var sw = [2800, 2800, 2600, 1438]; kids.push(new X.Table({ visuallyRightToLeft: RTL,  width: { size: TW, type: X.WidthType.DXA }, columnWidths: sw, borders: NOB, rows: [new X.TableRow({ tableHeader: true, children: [WD('role'), WD('name'), WD('signature'), WD('date')].map(function (h, i) { return new X.TableCell({ width: { size: sw[i], type: X.WidthType.DXA }, shading: shade(C.ink), borders: NOB, margins: { top: 80, bottom: 80, left: 100, right: 100 }, children: [P(T(h, { bold: true, color: HEX(C.gold2), size: 15 }), { spacing: { after: 0 } })] }); }) })]
            .concat((b.rows || []).map(function (r) { return new X.TableRow({ height: { value: 760, rule: X.HeightRule.ATLEAST }, cantSplit: true, children: [r.role, r.name || '', '', ''].map(function (t, i) { return new X.TableCell({ width: { size: sw[i], type: X.WidthType.DXA }, borders: { top: NB, left: NB, right: NB, bottom: LB }, shading: i === 0 ? shade(C.cream) : undefined, margins: { top: 80, bottom: 80, left: 100, right: 100 }, verticalAlign: X.VerticalAlign.CENTER, children: [P(T(t, { bold: i === 0, size: 17 }), { spacing: { after: 0 } })] }); }) }); })) })); gap(); return; }
        if (b.t === 'break') kids.push(new XP({ children: [new X.PageBreak()] }));
      }
      // ⚖ the closing pages: the disclaimer, then the back cover
      var CL = D.closing;
      if (CL && CL.disclaimer) { var dd = CL.disclaimer, ink = String(dd.ink || '#0C3A2C').replace('#', '');
        kids.push(new XP({ children: [new X.PageBreak()] }));
        kids.push(P(T(dd.title, { size: 56, color: ink }), { spacing: { after: 160 } }));
        dd.paras.forEach(function (t) { kids.push(P(T(t, { size: 17 }), { alignment: X.AlignmentType.JUSTIFIED, spacing: { after: 140 } })); });
        kids.push(P(T(dd.thanks, { size: 38, color: ink }), { spacing: { before: 240, after: 360 } }));
        kids.push(box([P(T(String(dd.contactLabel || 'Contact').toUpperCase(), { bold: true, size: 24, color: 'FFFFFF' }), { spacing: { after: 120 } }), P(T(dd.contact.org, { bold: true, size: 17, color: 'FFFFFF' }))]
          .concat((dd.contact.left || []).concat(dd.contact.right || []).map(function (t) { return P(T(t, { size: 17, color: 'FFFFFF' })); }))
          .concat([P(T(dd.credit || 'Designed and developed by Global Knowledge House', { size: 13, color: 'DDDDDD' }), { spacing: { before: 200 } })]), [parseInt(ink.slice(0, 2), 16), parseInt(ink.slice(2, 4), 16), parseInt(ink.slice(4, 6), 16)], { pad: 300 })); }
      if (CL && CL.back && CL.back.url) { kids.push(new XP({ children: [new X.PageBreak()] })); kids.push(P(img({ url: CL.back.url, w: CL.back.w, h: CL.back.h }, 640, 'jpg'), { alignment: X.AlignmentType.CENTER })); }
      var doc = new X.Document({ creator: 'GKH Project Champ', title: D.title, description: D.subtitle || '',
        styles: { default: { document: { run: { font: FN, size: 18 } } } },
        numbering: { config: [{ reference: 'champdots', levels: [{ level: 0, format: X.LevelFormat.BULLET, text: '•', alignment: X.AlignmentType.LEFT, style: { run: { color: HEX(C.gold) }, paragraph: { indent: { left: 360, hanging: 240 } } } }] }] },
        sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1134, bottom: 1134, left: 1134, right: 1134, header: 500, footer: 500 } } },
          headers: { default: new X.Header({ children: [new XP({ alignment: X.AlignmentType.RIGHT, children: [T((D.short || D.title).toUpperCase(), { bold: true, size: 13, color: HEX(C.goldD) })] })] }) },
          footers: { default: new X.Footer({ children: [new XP({ border: { top: { style: X.BorderStyle.SINGLE, size: 4, color: HEX(C.line), space: 4 } }, tabStops: [{ type: X.TabStopType.RIGHT, position: TW }], children: [T(D.footer || D.title, { size: 14, color: HEX(C.muted) }), T('\t'), new X.TextRun({ children: [X.PageNumber.CURRENT], font: FN, bold: true, size: 15, color: HEX(C.goldD) })] })] }) },
          children: kids }] });
      return X.Packer.toBlob(doc).then(function (blob) { return { blob: blob, name: (D.fileBase || 'Document') + '.docx' }; });
    });
  }

  /* ---------- language: the whole document in the chosen language ---------- */
  // Latin-script languages are drawn by the PDF fonts; others (Tamil, Chinese, Hindi, Arabic, Thai, Vietnamese ...) are printed from the browser, which shapes them properly
  var LATIN = { en: 1, ms: 1, id: 1, tl: 1, es: 1, fr: 1, de: 1, pt: 1, sw: 1, rw: 1 };
  function visit(D, fn, all) {   // fn(text, set) for every piece of text in the document (all: also the text already in the document's language)
    var f = function (o, k) { if (o && typeof o[k] === 'string' && o[k]) fn(o[k], function (v) { o[k] = v; }); };
    ['title', 'subtitle', 'kicker', 'short', 'footer', 'coverNote', 'brand'].forEach(function (k) { if (k !== 'brand') f(D, k); });
    D.words = D.words || JSON.parse(JSON.stringify(WORDS)); Object.keys(D.words).forEach(function (k) { f(D.words, k); });
    (D.headRight || []).forEach(function (t, i) { f(D.headRight, i); }); (D.meta || []).forEach(function (m) { f(m, 0); f(m, 1); }); (D.stats || []).forEach(function (x) { f(x, 'l'); f(x, 'v'); });
    var CLd = D.closing && D.closing.disclaimer;   // ⚖ the disclaimer page: its title, paragraphs, thanks and labels (names, addresses and phone numbers stay as they are)
    if (CLd) { CLd.contactLabel = CLd.contactLabel || 'Contact'; CLd.credit = CLd.credit || 'Designed and developed by Global Knowledge House'; ['title', 'thanks', 'contactLabel', 'credit'].forEach(function (k) { f(CLd, k); }); (CLd.paras || []).forEach(function (t, i) { f(CLd.paras, i); }); }
    (D.chapters || []).forEach(function (ch) {
      ['title', 'kicker', 'lead', 'blurb', 'part'].forEach(function (k) { f(ch, k); }); (ch.list || []).forEach(function (x) { f(x, 1); });
      (ch.blocks || []).forEach(function (b) {
        if (b.noTr && !all) { f(b, 'title'); if (b.head) b.head.forEach(function (h, i) { f(b.head, i); }); return; }   // already written in this language (the AI narrative)
        ['text', 'title', 'intro', 'empty', 'note'].forEach(function (k) { f(b, k); });
        (b.items || []).forEach(function (x) { ['title', 'text', 'tag', 'l', 'v'].forEach(function (k) { f(x, k); }); });
        if (b.head) b.head.forEach(function (h, i) { f(b.head, i); });
        (b.rows || []).forEach(function (r) { if (Array.isArray(r)) r.forEach(function (c, i) { if (typeof c === 'string') f(r, i); else if (c && typeof c.t === 'string') f(c, 't'); }); else { f(r, 'role'); } });
        if (b.data) { (b.data.items || []).forEach(function (x) { f(x, 'l'); }); f(b.data, 'centerLabel');
          (b.data.rows || []).forEach(function (r) { var m = String(r.label || '').match(/^(#\d+\s+)(.*)$/); if (m) fn(m[2], function (v) { r.label = m[1] + v; }); else f(r, 'label'); }); }
      });
    });
  }
  // a text in pieces the translator takes: line by line (markdown kept), long lines in sentence groups
  function pieces(t) {
    var out = [];
    String(t).split('\n').forEach(function (ln, li) {
      var m = ln.match(/^(\s*(?:#{1,4}|[-•*]|\d+[.)])\s+)?(.*)$/), body = m[2] || '', pre = m[1] || '', parts = [];
      if (body.length <= 600) parts = [body];
      else { var S = body.split(/(?<=[.!?。;:])\s+/), cur = ''; S.forEach(function (x) { if ((cur + ' ' + x).length > 580 && cur) { parts.push(cur); cur = x; } else cur = cur ? cur + ' ' + x : x; }); if (cur) parts.push(cur);
        parts = [].concat.apply([], parts.map(function (x) { var o = []; while (x.length > 600) { o.push(x.slice(0, 600)); x = x.slice(600); } o.push(x); return o; })); }
      out.push({ pre: (li ? '\n' : '') + pre, parts: parts });
    });
    return out;
  }
  // English left behind in a document in another language: fixed values the AI copied as they were (High, In place, Transition policy…)
  var EN_FIXED = /^(?:(?:transition|physical)\b.*|(?:short|medium|long)(?:[\s-]term)?|in place|in progress|planned|achieved|on track|behind|off track|not started|completed|delivered|reported|partly|partly applied|applied|explained|measured|excluded|estimated|not applicable|not rated|very high|high|medium|low|yes|no|in development|under review|draft|approved)$/i;
  function latinOnly(t) { return /\p{L}/u.test(t) && !/[^\p{Script=Latin}\p{N}\p{P}\p{S}\p{Z}\s]/u.test(t); }
  function looksEnglish(t, lang) { var I = window.ChampI18n, k = String(t || '').trim(); if (!k || k.length > 90 || (I.keepEn && I.keepEn(k))) return false;
    if (EN_FIXED.test(k) || (I.term && I.term(k, lang))) return true;
    return !LATIN[lang] && latinOnly(k) && /\b[a-z]{3,}\b/.test(k); }   // a lowercase English word in a cell of a non-Latin document
  // every lowercase English word still in the document (names and acronyms are capitalised and stay), for the final check
  function englishLeft(D) { var out = {}; if (LATIN[D.lang] || D.lang === 'en') return []; visit({ title: D.title, subtitle: D.subtitle, stats: D.stats, chapters: D.chapters, closing: D.closing, words: {} }, function (t) { (String(t).match(/(?:^|[^\p{L}])([a-z]{3,}(?:[\s-][a-z]{2,})*)/gu) || []).forEach(function (w) { w = w.replace(/^[^\p{L}]+/u, ''); if (!/^(?:http|www|com|org|pdf)/.test(w)) out[w] = 1; }); }, true); return Object.keys(out); }
  var TOCONF = /\[(to confirm|to be confirmed|tbc|to check)\s*:\s*([^\]]+)\]/gi;
  function translate(D) {
    use(D);
    var I = window.ChampI18n; if (!I || !I.strings || !D.lang || D._tr === D.lang) return Promise.resolve();
    var toEn = D.lang === 'en';
    if (toEn && !(D.srcLang && D.srcLang !== 'en')) return Promise.resolve();   // English, written in English: nothing to do
    var jobs = [], list = [], add = function (t, set) { if (!t || !/\p{L}/u.test(t)) return; var P = pieces(t); P.forEach(function (x) { x.parts.forEach(function (q) { if (/\p{L}/u.test(q)) list.push(q.trim()); }); }); jobs.push([P, set]); };
    if (toEn) visit(D, add, true);   // the narrative was written in another language: everything into English
    else if (D.srcLang && D.srcLang !== D.lang) visit(D, add, true);   // the narrative is in another language: nothing in the document is in this one yet
    else {
      visit(D, add);
      // text already in this language (the AI's narrative): only the English left in it, the fixed values in its tables and the notes still to confirm
      visitNoTr(D, function (t, set, cell) {
        if (cell && looksEnglish(t, D.lang)) return add(t, set);
        if (!cell && !LATIN[D.lang] && latinOnly(t) && /\b[a-z]{3,}\b/.test(t)) return add(t, set);   // a whole passage left in English in a document in another script
        if (TOCONF.test(t)) { TOCONF.lastIndex = 0; var segs = []; String(t).replace(TOCONF, function (m, a, b) { segs.push(b.trim()); list.push('To confirm', b.trim()); return m; });
          jobs.push([null, function (map) { set(String(t).replace(TOCONF, function (m, a, b) { return '[' + (map['To confirm'] || 'To confirm') + ': ' + (map[b.trim()] || b.trim()) + ']'; })); }]); }
        TOCONF.lastIndex = 0;
      });
    }
    var tr = function (L) { return toEn ? I.strings(L, 'en', true) : I.strings(L, D.lang); };
    return tr(list).then(function (map) {   // anything the translator skipped is asked for again, once
      var gap = list.filter(function (k) { return map[k] == null; });
      return gap.length ? tr(gap).then(function (m2) { Object.keys(m2).forEach(function (k) { map[k] = m2[k]; }); return map; }, function () { return map; }) : map;
    }).then(function (map) {
      var miss = 0;
      jobs.forEach(function (j) { if (!j[0]) return j[1](map); j[1](j[0].map(function (x) { return x.pre + x.parts.map(function (q) { var k = q.trim(); if (!/\p{L}/u.test(k)) return q; if (map[k] == null) { miss++; return q; } return map[k]; }).join(' '); }).join('')); });
      D._tr = D.lang; D._miss = miss; D._english = englishLeft(D); CURW = D.words;
      if (D._english.length && window.MBS && window.MBS.toast) window.MBS.toast('Check before sending: ' + D._english.length + ' English word' + (D._english.length === 1 ? '' : 's') + ' left in the ' + (I.name ? I.name(D.lang) : D.lang) + ' text: ' + D._english.slice(0, 8).join(', ') + (D._english.length > 8 ? '…' : ''), true);
    });
  }
  // the text of blocks already written in the document's language (cells flagged so fixed values in them can be found)
  function visitNoTr(D, fn) {
    (D.chapters || []).forEach(function (ch) { (ch.blocks || []).forEach(function (b) { if (!b || !b.noTr) return;
      ['text', 'intro', 'note'].forEach(function (k) { if (typeof b[k] === 'string' && b[k]) fn(b[k], function (v) { b[k] = v; }, false); });
      (b.items || []).forEach(function (x) { ['title', 'text', 'tag'].forEach(function (k) { if (typeof x[k] === 'string' && x[k]) fn(x[k], function (v) { x[k] = v; }, false); }); });
      (b.rows || []).forEach(function (r) { if (Array.isArray(r)) r.forEach(function (c, i) { if (typeof c === 'string' && c) fn(c, function (v) { r[i] = v; }, true); else if (c && typeof c.t === 'string' && c.t) fn(c.t, function (v) { c.t = v; }, true); }); });
    }); });
  }
  function needsPrint(D) { return D.lang && !LATIN[D.lang]; }

  /* ---------- print view (HTML): the same design, printed to PDF by the browser ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function md(t) { return paras(t).map(function (p) { var r = esc(p.t).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>'); return p.k === 'h' ? '<h4>' + r + '</h4>' : p.k === 'li' ? '<li>' + r + '</li>' : p.k === 'ol' ? '<p class="ol"><b>' + p.n + '.</b> ' + r + '</p>' : '<p>' + r + '</p>'; }).join('').replace(/(<li>.*?<\/li>)+/g, function (m) { return '<ul>' + m + '</ul>'; }); }
  function html(D) {
    var F = window.CHAMP_FONTS || {}, css = '@page{size:A4;margin:0}*{box-sizing:border-box}body{margin:0;font-family:Poppins,"Noto Sans","Nirmala UI","Latha","Tamil MN","Microsoft YaHei","PingFang SC","Noto Sans SC",sans-serif;color:#1F1D18;font-size:9.4pt;line-height:1.55;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
      ['Regular:400', 'SemiBold:600', 'ExtraBold:800', 'Light:300'].map(function (x) { var k = x.split(':'); return F['Poppins-' + k[0]] ? '@font-face{font-family:Poppins;font-weight:' + k[1] + ';src:url(data:font/ttf;base64,' + F['Poppins-' + k[0]] + ') format("truetype")}' : ''; }).join('') +
      '.pg{width:210mm;min-height:297mm;position:relative;page-break-after:always;overflow:hidden}.pg:last-child{page-break-after:auto}.full{background-size:cover;color:#fff;padding:20mm 17mm}' +
      '.pill{display:inline-block;background:#C9A227;color:#0C0B08;font-weight:600;font-size:7pt;letter-spacing:.06em;text-transform:uppercase;border-radius:99px;padding:1.2mm 3.5mm}' +
      '.ct{font-weight:800;font-size:34pt;line-height:1.05;margin:6mm 0 4mm}.rule{width:26mm;height:1.4mm;background:#C9A227;margin:4mm 0}.sub{font-weight:300;font-size:12pt;color:#ECE6D4}' +
      '.meta{display:grid;grid-template-columns:repeat(3,1fr);gap:4mm;margin-top:24mm}.meta b{display:block;color:#E8C04A;font-size:6.5pt;letter-spacing:.06em;text-transform:uppercase}.stats{display:grid;gap:3.5mm;margin:4mm 0}' +
      '.st{border-radius:2.5mm;padding:4mm;background:#FBF8EC;border:.3mm solid #E3DDD0}.st:first-child{background:#0C0B08;color:#fff}.st i{display:block;width:8mm;height:.9mm;background:#C9A227;margin-bottom:2mm}.st b{display:block;font-weight:800;font-size:15pt;color:#0C0B08}.st:first-child b{color:#E8C04A}.st small{font-weight:600;font-size:6.3pt;text-transform:uppercase;letter-spacing:.04em;color:#6B665A}.st:first-child small{color:#D7D0BE}' +
      '.band{height:40mm;background-size:cover;border-bottom:.8mm solid #C9A227;padding:9mm 17mm;color:#fff;position:relative}.band h2{font-weight:800;font-size:20pt;margin:3mm 0 0;line-height:1.1}.band .no{position:absolute;right:17mm;top:12mm;font-weight:800;font-size:44pt;color:#463A16}' +
      '.body{padding:7mm 17mm 14mm}.lead{font-weight:300;font-size:10.5pt}h3{font-size:12pt;margin:5mm 0 2mm;padding-bottom:1.5mm;border-bottom:.8mm solid #C9A227;display:inline-block}h4{margin:3mm 0 1mm}ul{padding-left:5mm}li::marker{color:#C9A227}' +
      '.cards{display:grid;gap:4mm;margin:3mm 0}.card{background:#FBF8EC;border-left:1.6mm solid #C9A227;border-radius:2.5mm;padding:3.5mm 4mm;break-inside:avoid}.card.dark{background:#0C0B08;color:#E6E0CD}.card b{display:block;margin-bottom:1mm}.card.dark b{color:#E8C04A}.tag{float:right;background:#C9A227;border-radius:99px;font-size:6pt;padding:.4mm 2mm;font-weight:600;text-transform:uppercase}' +
      '.call{background:#FFF8E1;border-left:1.6mm solid #C9A227;border-radius:2.5mm;padding:4mm 5mm;margin:3mm 0;break-inside:avoid}.call.dark{background:#0C0B08;color:#ECE6D4}.call b.t{display:block;color:#8A6A00}' +
      'table{width:100%;border-collapse:collapse;margin:2mm 0 4mm;font-size:7.8pt}th{background:#0C0B08;color:#E8C04A;text-align:left;padding:1.8mm 2.2mm;font-weight:600}td{padding:1.8mm 2.2mm;border-bottom:.2mm solid #E3DDD0;vertical-align:middle}tr:nth-child(even) td{background:#FBF8EC}tr{break-inside:avoid}' +
      'td.G{background:#15803D!important;color:#fff;font-weight:600;text-align:center}td.A{background:#D97706!important;color:#fff;font-weight:600;text-align:center}td.R{background:#B91C1C!important;color:#fff;font-weight:600;text-align:center}td.tot{background:#FFF8E1!important;font-weight:600}' +
      '.fig{border:.25mm solid #E3DDD0;border-radius:2mm;padding:2mm;margin:2mm 0 4mm;text-align:center;break-inside:avoid}.fig img{max-width:100%;max-height:150mm}.fig.bare{border:0;padding:0}.cap{font-size:7.5pt;color:#6B665A;text-transform:uppercase;letter-spacing:.04em;font-weight:600}' +
      '.sign{display:grid;grid-template-columns:1fr 1fr;gap:4mm}.sg{background:#FBF8EC;border-left:1.6mm solid #C9A227;border-radius:2.5mm;padding:4mm 5mm 3mm;break-inside:avoid}.sg small{color:#8A6A00;font-weight:600;font-size:6.5pt;text-transform:uppercase}.sg .ln{display:flex;gap:6mm;margin-top:9mm;font-size:6.5pt;color:#6B665A}.sg .ln span{flex:1;border-top:.25mm solid #6B665A;padding-top:1mm}' +
      '.toc p{display:flex;gap:3mm;align-items:baseline;margin:0 0 3mm;font-weight:600;font-size:10.5pt}.toc p i{font-style:normal;background:#0C0B08;color:#E8C04A;border-radius:50%;width:7mm;height:7mm;display:inline-flex;align-items:center;justify-content:center;font-size:7.5pt}.toc .pt{color:#8A6A00;font-size:7.5pt;letter-spacing:.08em;text-transform:uppercase;margin:4mm 0 2mm}' +
      '.flow h2.sec{display:flex;gap:3mm;align-items:center;background:#0C0B08;color:#fff;border-radius:2.2mm;font-size:10.5pt;padding:2mm 3mm;margin:4mm 0 3mm}.flow h2.sec i{font-style:normal;background:#C9A227;color:#0C0B08;border-radius:1.5mm;padding:0 2mm;font-weight:800}' +
      '@media screen{body{background:#555}.pg{background:#fff;margin:6mm auto;box-shadow:0 2mm 8mm rgba(0,0,0,.4)}}';
    var TH = { '#C9A227': C.gold, '#0C0B08': C.ink, '#E8C04A': C.gold2, '#FBF8EC': C.cream, '#E3DDD0': C.line, '#8A6A00': C.goldD, '#FFF8E1': C.tint, '#ECE6D4': C.onDark, '#E6E0CD': C.onDark, '#D7D0BE': C.onDark2, '#463A16': C.ghost, '#6B665A': C.muted, '#1F1D18': C.text };
    css = css.replace(/#[0-9A-F]{6}\b/g, function (h) { return TH[h] ? '#' + HEX(TH[h]) : h; });
    var A = D._art, o = [];
    var stats = function (items) { return '<div class="stats" style="grid-template-columns:repeat(' + items.length + ',1fr)">' + items.map(function (x) { return '<div class="st"><i></i><b>' + esc(x.v) + '</b><small>' + esc(x.l) + '</small></div>'; }).join('') + '</div>'; };
    var cell = function (c0) { var c = c0 && typeof c0 === 'object' ? c0 : { t: c0 }; return '<td class="' + (c.rag || '') + (c.total ? ' tot' : '') + '"' + (c.fill ? ' style="background:rgb(' + c.fill.join(',') + ')"' : '') + (c.right ? ' align="right"' : c.center ? ' align="center"' : '') + '>' + (c.img ? '<img src="' + c.img + '" alt="" style="width:' + (c.imgH || 12) + 'mm;height:' + (c.imgH || 12) + 'mm;vertical-align:middle;margin-right:6px;float:left">' : '') + (c.b ? '<b>' + esc(c.t) + '</b>' : esc(c.t)) + '</td>'; };
    var tbl = function (b) { if (!b.rows || !b.rows.length) return b.empty ? '<div class="call">' + esc(b.empty) + '</div>' : ''; return '<table><thead><tr>' + b.head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + b.rows.map(function (r) { return '<tr>' + r.map(cell).join('') + '</tr>'; }).join('') + '</tbody></table>' + (b.note ? '<p class="cap" style="text-transform:none">' + esc(b.note) + '</p>' : ''); };
    var blk = function (b) {
      if (b.t === 'p') return md(b.text); if (b.t === 'h') return '<h3>' + esc(b.text) + '</h3>'; if (b.t === 'stats') return stats(b.items);
      if (b.t === 'cards') return '<div class="cards" style="grid-template-columns:repeat(' + Math.max(1, Math.min(b.cols || 2, (b.items || []).length)) + ',1fr)">' + b.items.map(function (c) { return '<div class="card' + (c.dark ? ' dark' : '') + '">' + (c.tag ? '<span class="tag">' + esc(c.tag) + '</span>' : '') + '<b>' + esc(c.title) + '</b>' + md(c.text || '') + '</div>'; }).join('') + '</div>';
      if (b.t === 'callout') return '<div class="call' + (b.dark ? ' dark' : '') + '">' + (b.title ? '<b class="t">' + esc(b.title) + '</b>' : '') + md(b.text) + '</div>';
      if (b.t === 'table') return (b.title ? '<h3>' + esc(b.title) + '</h3>' : '') + tbl(b);
      if (b.t === 'kv') return (b.title ? '<h3>' + esc(b.title) + '</h3>' : '') + tbl({ head: b.head || ['', ''], rows: b.rows.map(function (r) { return [{ t: r[0], b: true }, r[1]]; }) });
      if (b.t === 'signoff') return '<div class="sgn" style="margin:14px 0 6px">' + (b.img && b.img.url ? '<span role="img" aria-label="' + esc(b.name) + '" style="display:block;height:8.5mm;margin-left:-1mm;aspect-ratio:' + b.img.w + '/' + b.img.h + ';background:currentColor;-webkit-mask:url(' + b.img.url + ') left center/contain no-repeat;mask:url(' + b.img.url + ') left center/contain no-repeat;-webkit-print-color-adjust:exact;print-color-adjust:exact"></span>' : '<b>' + esc(b.name) + '</b>') + (b.role ? '<div style="font-weight:600;font-size:.9em">' + esc(b.role) + '</div>' : '') + (b.org ? '<div style="font-size:.9em;opacity:.75">' + esc(b.org) + '</div>' : '') + (b.issuer ? '<div style="font-size:.8em;font-style:italic;opacity:.7">Issued by the ' + esc(b.issuer) + '</div>' : '') + '</div>';
      if ((b.t === 'chart' || b.t === 'image') && b._img) return '<div class="fig' + (b._img.bare ? ' bare' : '') + '">' + (b.title ? '<div class="cap">' + esc(b.title) + '</div>' : '') + '<img src="' + b._img.url + '"></div>';
      if (b.t === 'sign') return (b.title ? '<h3>' + esc(b.title) + '</h3>' : '') + (b.intro ? '<p>' + esc(b.intro) + '</p>' : '') + '<div class="sign">' + (b.rows || []).map(function (r) { return '<div class="sg"><small>' + esc(r.role) + '</small><br><b>' + esc(r.name || ' ') + '</b><div class="ln"><span>' + esc(WD('signature')) + '</span><span style="flex:.6">' + esc(WD('date')) + '</span></div></div>'; }).join('') + '</div>';
      return '';
    };
    if (D.cover === 'band') {
      o.push('<div class="pg flow"><div class="band" style="height:auto;background-image:url(' + A.band.url + ')"><small style="color:#E8C04A;font-weight:600">' + esc(D.brand || 'GKH PROJECT CHAMP') + '</small><br><span class="pill">' + esc(D.kicker || '') + '</span><h2>' + esc(D.title) + '</h2><div class="sub">' + esc(D.subtitle || '') + '</div></div><div class="body">' + (D.stats ? stats(D.stats) : ''));
      (D.chapters || []).forEach(function (ch) { o.push('<h2 class="sec"><i>' + esc(String(ch.no || '').padStart(2, '0')) + '</i>' + esc(ch.title) + '</h2>' + (ch.lead ? '<p class="lead">' + esc(ch.lead) + '</p>' : '') + (ch.blocks || []).map(blk).join('')); });
      o.push('</div></div>');
    } else {
      o.push('<div class="pg full" style="background-image:url(' + A.cover.url + ')"><div style="display:flex;justify-content:space-between;font-size:7.5pt"><b style="color:#E8C04A">' + esc(D.brand || 'GKH PROJECT CHAMP') + '</b><span>' + (D.headRight || []).map(esc).join('<br>') + '</span></div><div style="margin-top:62mm"><span class="pill">' + esc(D.kicker || '') + '</span><div class="ct">' + esc(D.title) + '</div><div class="rule"></div><div class="sub">' + esc(D.subtitle || '') + '</div></div>' +
        '<div class="meta">' + (D.meta || []).map(function (m) { return '<div><b>' + esc(m[0]) + '</b>' + esc(m[1]) + '</div>'; }).join('') + '</div>' + (D.stats ? '<div style="margin-top:8mm">' + stats(D.stats).replace(/class="st"/g, 'class="st" style="background:rgba(20,18,12,.88);border-color:#C9A227;color:#fff"') + '</div>' : '') + '</div>');
      if (D.toc) o.push('<div class="pg"><div class="band" style="background-image:url(' + A.band.url + ')"><span class="pill">' + esc(WD('inside')) + '</span><h2>' + esc(WD('contents')) + '</h2></div><div class="body toc">' + (D.chapters || []).map(function (ch) { return (ch.part ? '<div class="pt">' + esc(ch.part) + '</div>' : '') + (ch.divider ? '' : '<p><i>' + esc(ch.no) + '</i>' + esc(ch.title) + '</p>'); }).join('') + '</div></div>');
      (D.chapters || []).forEach(function (ch) {
        if (ch.divider) { o.push('<div class="pg full" style="background-image:url(' + A.divider.url + ');padding-top:110mm"><span class="pill">' + esc(ch.part || '') + '</span><div class="ct">' + esc(ch.title) + '</div><div class="rule"></div><div class="sub">' + esc(ch.blurb || '') + '</div>' + (ch.list || []).map(function (t) { return '<p style="margin:2mm 0"><b style="color:#E8C04A">' + esc(t[0]) + '</b> &nbsp;' + esc(t[1]) + '</p>'; }).join('') + '</div>'); return; }
        o.push('<div class="pg"><div class="band" style="background-image:url(' + A.band.url + ')"><span class="pill">' + esc(ch.kicker || D.short || '') + '</span><h2>' + esc(ch.title) + '</h2><span class="no">' + esc(String(ch.no || '').padStart(2, '0')) + '</span></div><div class="body">' + (ch.lead ? '<p class="lead">' + esc(ch.lead) + '</p>' : '') + (ch.blocks || []).map(blk).join('') + '</div></div>');
      });
    }
    var RTL = !!(window.ChampI18n && window.ChampI18n.rtl && window.ChampI18n.rtl(D.lang)), body = o.join('') + closingHtml(D);
    if (RTL) {   // Arabic, Persian, Urdu: the page reads right to left, tables mirrored, and English terms (CBAM, Scope 1, tCO2e) kept whole so punctuation lands in the right place
      css += 'body{direction:rtl;text-align:right}th,td{text-align:right}ul{padding-left:0;padding-right:5mm}.band .no{right:auto;left:17mm}.card{border-left:0;border-right:1.6mm solid #C9A227}.call{border-left:0;border-right:1.6mm solid #C9A227}.sg{border-left:0;border-right:1.6mm solid #C9A227}.tag{float:left}bdi{unicode-bidi:isolate}'.replace(/#C9A227/g, '#' + HEX(C.gold));
      body = body.replace(/>([^<]+)</g, function (m, t) { return '>' + t.replace(/&[a-z#0-9]+;|[A-Za-z][A-Za-z0-9]*(?:[ .\-\/:+()%][A-Za-z0-9()%]+)*/g, function (w) { return w.charAt(0) === '&' ? w : '<bdi>' + w + '</bdi>'; }) + '<'; });
    }
    return '<!DOCTYPE html><html lang="' + esc(D.lang || 'en') + '"' + (RTL ? ' dir="rtl"' : '') + '><head><meta charset="utf-8"><title>' + esc(D.title) + '</title><style>' + css + '</style></head><body>' + body + '</body></html>';
  }
  // ⚖ the disclaimer and the back cover as A4 pages (the print view and the magazine)
  function closingHtml(D) {
    var CL = D.closing; if (!CL) return ''; var o = '';
    if (CL.disclaimer) { var d = CL.disclaimer;
      o += '<section class="pg cl-dis" style="width:210mm;height:297mm;position:relative;overflow:hidden;page-break-after:always;background:color-mix(in srgb,' + esc(d.light) + ' 65%,#fff);color:#1E293B;padding:18mm 17mm 0;box-sizing:border-box;font-family:Poppins,Arial,sans-serif">' +
        '<h2 style="font-weight:300;font-size:30pt;margin:0 0 4mm;color:' + esc(d.ink) + '">' + esc(d.title) + '</h2>' + d.paras.map(function (t) { return '<p style="font-size:8.6pt;line-height:1.5;text-align:justify;margin:0 0 3.5mm">' + esc(t) + '</p>'; }).join('') +
        '<p style="font-weight:300;font-size:21pt;line-height:1.2;margin:8mm 20mm 0 0;color:' + esc(d.ink) + '">' + esc(d.thanks) + '</p>' +
        '<div style="position:absolute;left:-4mm;right:-4mm;bottom:-6mm;height:88mm;background:' + esc(d.ink) + ';border-radius:16mm 16mm 0 0;color:#fff;padding:12mm 21mm 0;box-sizing:border-box">' +
        '<b style="font-size:12pt;letter-spacing:.04em">' + esc(String(d.contactLabel || 'Contact').toUpperCase()) + '</b><div style="display:grid;grid-template-columns:1fr 1fr;gap:6mm;margin-top:6mm;font-size:8.6pt;line-height:1.55"><div><b>' + esc(d.contact.org) + '</b><br>' + (d.contact.left || []).map(esc).join('<br>') + '</div><div>' + (d.contact.right || []).map(esc).join('<br>') + '</div></div>' +
        '<small style="position:absolute;left:21mm;bottom:14mm;font-size:7pt;opacity:.75">' + esc(d.credit || 'Designed and developed by Global Knowledge House') + '</small></div></section>'; }
    if (CL.back && CL.back.url) o += '<section class="pg cl-back" style="width:210mm;height:297mm;overflow:hidden;page-break-after:auto"><img src="' + CL.back.url + '" alt="Back cover" style="display:block;width:100%;height:100%;object-fit:cover"></section>';
    return o;
  }
  function printView(D, win) {
    return Promise.resolve(window.CHAMP_FONTS ? null : load('vendor/poppins.js?v=1', function () { return !!window.CHAMP_FONTS; })).then(function () { return translate(D); }).then(function () { return prep(D); }).then(function () {
      var h = html(D); if (!win) { var b = new Blob([h], { type: 'text/html' }); return { blob: b, name: (D.fileBase || 'Document') + '.html', html: true }; }
      win.document.open(); win.document.write(h); win.document.close();
      setTimeout(function () { try { win.focus(); win.print(); } catch (e) {} }, 900);
      return { printed: true, name: (D.fileBase || 'Document') + '.pdf' };
    });
  }

  function themes() { return Object.keys(THEMES).map(function (k) { var t = THEMES[k]; return { id: k, style: t[6] || '', name: t[0], ink: '#' + HEX(t[1]), accent: '#' + HEX(t[2]), light: '#' + HEX(t[3]), second: '#' + HEX(t[4]), paper: '#' + HEX(t[5]) }; }); }
  M.studio = { pdf: function (D) { return translate(D).then(function () { return pdf(D); }); }, docx: function (D) { return translate(D).then(function () { return docx(D); }); }, print: printView, html: html, themes: themes, setWords: function (w, l) { CURW = w || {}; CURL = l || 'en'; setTheme('champ'); }, needsPrint: needsPrint, translate: translate, art: art, chart: chart, clean: clean,
    _: { prep: prep, md: md, esc: esc, WD: WD, closingHtml: closingHtml, fonts: function () { return Promise.resolve(window.CHAMP_FONTS ? null : load('vendor/poppins.js?v=1', function () { return !!window.CHAMP_FONTS; })); } } };   // for the magazine edition (admin-magazine.js)
})();
