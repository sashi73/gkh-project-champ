/* GKH Project Champ: 🎨 a magazine style from the client's own template.
   The client uploads a past report or a brand template (PDF, PowerPoint, Word, or page pictures). Champ studies it in the browser:
   it draws the pages and measures their colours (the paper, the text, the main and accent colours, by how much of the page each
   covers), reads the fonts the document uses (the biggest text is the heading font), whether headings are in capitals and how the
   cover is built (a full photo, a block of colour, or white paper). From PowerPoint and Word it also reads the theme (its colour
   scheme and fonts) and offers the pictures inside as the logo. The client picks their complete logo (from the file, by drawing a
   box round it on a page, or by uploading it), can change anything, sees their magazine next to their template, and saves it as
   their style. Nothing is sent to an AI: the study is measurement. M.magStyle.open({ ... }). */
(function () {
  'use strict';
  var M = window.MBS; if (!M) return;
  var esc = M.esc, toast = M.toast;

  // ---------- reading the file
  function loadScript(src, ok) { return new Promise(function (res, rej) { if (ok()) return res(); var s = document.createElement('script'); s.src = src; s.onload = function () { res(); }; s.onerror = function () { rej(new Error('Could not load the PDF reader.')); }; document.head.appendChild(s); }); }
  // a small ZIP reader (PowerPoint and Word files are ZIP files): the central directory, then each entry, inflated by the browser
  function unzip(buf) {
    var d = new DataView(buf), u8 = new Uint8Array(buf), e = -1;
    for (var i = u8.length - 22; i >= Math.max(0, u8.length - 66000); i--) if (d.getUint32(i, true) === 0x06054b50) { e = i; break; }
    if (e < 0) throw new Error('That file could not be opened.');
    var n = d.getUint16(e + 10, true), p = d.getUint32(e + 16, true), out = {}, td = new TextDecoder();
    for (var k = 0; k < n; k++) {
      var meth = d.getUint16(p + 10, true), csz = d.getUint32(p + 20, true), fl = d.getUint16(p + 28, true), xl = d.getUint16(p + 30, true), cl = d.getUint16(p + 32, true), lo = d.getUint32(p + 42, true);
      var name = td.decode(u8.subarray(p + 46, p + 46 + fl)); p += 46 + fl + xl + cl;
      (function (name, meth, lo, csz) { var lfl = d.getUint16(lo + 26, true), lxl = d.getUint16(lo + 28, true), raw = u8.subarray(lo + 30 + lfl + lxl, lo + 30 + lfl + lxl + csz);
        out[name] = function () { if (meth === 0) return Promise.resolve(raw); return new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer().then(function (b) { return new Uint8Array(b); }); }; })(name, meth, lo, csz);
    }
    return out;
  }
  var txt = function (u) { return new TextDecoder().decode(u); };
  var toUrl = function (u, type) { return new Promise(function (ok) { var r = new FileReader(); r.onload = function () { ok(r.result); }; r.readAsDataURL(new Blob([u], { type: type })); }); };
  var img = function (src) { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { no(new Error('That picture could not be read.')); }; i.src = src; }); };
  function toCanvas(im, w) { var k = Math.min(1, (w || 700) / im.width), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return c; }

  // the font's family from the name inside a PDF (ABCDEF+Montserrat-SemiBoldItalic → Montserrat)
  function family(n) {
    n = String(n || '').replace(/^[A-Z]{6}\+/, '').replace(/[-_,](Bold|Semi|Demi|Extra|Ultra|Light|Thin|Black|Heavy|Medium|Regular|Italic|Oblique|Book|Roman|Condensed|Narrow|MT|PS|Std|Pro|W\d).*$/i, '').replace(/(PS|MT|Std|Pro)$/, '');
    n = n.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/\s+/g, ' ').trim();
    return /^(g_d\d|f\d|Font|T\d|TT\d|C\d)/i.test(n) || n.length < 3 ? '' : n;
  }
  function readPdf(file) {
    return loadScript('vendor/pdf.min.js?v=3111', function () { return !!window.pdfjsLib; }).then(function () {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js?v=3111';
      return file.arrayBuffer().then(function (b) { return window.pdfjsLib.getDocument({ data: new Uint8Array(b), isEvalSupported: false }).promise; });
    }).then(function (pdf) {
      var N = pdf.numPages, pick = [1, 2, 3, Math.ceil(N / 2), N - 1, N].filter(function (x, i, a) { return x >= 1 && x <= N && a.indexOf(x) === i; }).slice(0, 6), pages = [], fonts = {}, caps = [0, 0];
      return pick.reduce(function (pr, no) { return pr.then(function () { return pdf.getPage(no).then(function (pg) {
        var vp0 = pg.getViewport({ scale: 1 }), vp = pg.getViewport({ scale: 760 / vp0.width }), c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
        return pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise.then(function () { return pg.getTextContent(); }).then(function (tc) {
          var sizes = tc.items.map(function (t) { return Math.abs(t.transform[3]) || 0; }).filter(Boolean).sort(function (a, b) { return a - b; }), med = sizes[Math.floor(sizes.length / 2)] || 10;
          tc.items.forEach(function (t) { var s = Math.abs(t.transform[3]) || 0, L = (t.str || '').replace(/\s/g, '').length; if (!L) return; var nm = '';
            try { var fo = pg.commonObjs.get(t.fontName); nm = family(fo && fo.name); } catch (e) { nm = ''; } if (!nm) nm = family((tc.styles[t.fontName] || {}).fontFamily);
            if (nm) { var f = fonts[nm] = fonts[nm] || { body: 0, head: 0 }; if (s >= med * 1.6) f.head += L * s; else f.body += L; }
            if (s >= med * 1.6 && /[A-Za-z]{3}/.test(t.str)) { caps[1]++; if (t.str === t.str.toUpperCase()) caps[0]++; } });
          c._hi = function (r) {   // the logo cut from the page drawn again four times sharper
            var k = 4, v2 = pg.getViewport({ scale: vp.scale * k }), C = document.createElement('canvas'); C.width = Math.max(1, Math.round(r[2] * k)); C.height = Math.max(1, Math.round(r[3] * k));
            var g = C.getContext('2d'); g.translate(-r[0] * k, -r[1] * k); return pg.render({ canvasContext: g, viewport: v2 }).promise.then(function () { return C.toDataURL('image/png'); }); };
          pages.push(c);
        }); }); }); }, Promise.resolve()).then(function () {
        var by = function (k) { return Object.keys(fonts).sort(function (a, b) { return fonts[b][k] - fonts[a][k]; })[0] || ''; };
        return { kind: 'PDF', pageCount: N, pages: pages, head: by('head') || by('body'), body: by('body'), caps: caps[1] >= 3 && caps[0] / caps[1] > 0.6, logos: [] };
      });
    });
  }
  function readOffice(file) {
    return file.arrayBuffer().then(function (b) {
      var Z = unzip(b), names = Object.keys(Z), theme = names.filter(function (n) { return /(ppt|word|xl)\/theme\/theme\d*\.xml$/.test(n); }).sort()[0];
      var media = names.filter(function (n) { return /\/media\/[^/]+\.(png|jpe?g|svg|gif)$/i.test(n); }), thumb = names.filter(function (n) { return /docProps\/thumbnail\.(jpe?g|png)$/i.test(n); })[0];
      var res = { kind: /\.pptx$/i.test(file.name) ? 'PowerPoint' : 'Word', pages: [], logos: [], caps: false };
      return (theme ? Z[theme]().then(txt) : Promise.resolve('')).then(function (x) {
        var col = function (tag) { var m = x.match(new RegExp('<a:' + tag + '>[\\s\\S]*?(?:srgbClr val|lastClr)="([0-9A-Fa-f]{6})"')); return m ? '#' + m[1].toLowerCase() : ''; };
        var face = function (tag) { var m = x.match(new RegExp('<a:' + tag + '>[\\s\\S]*?<a:latin typeface="([^"]*)"')); return m ? m[1] : ''; };
        res.theme = { dk1: col('dk1'), lt1: col('lt1'), dk2: col('dk2'), lt2: col('lt2'), accent: [1, 2, 3, 4, 5, 6].map(function (i) { return col('accent' + i); }).filter(Boolean) };
        res.head = face('majorFont').replace(/^\+mj.*/, ''); res.body = face('minorFont').replace(/^\+mn.*/, '');
        return thumb ? Z[thumb]().then(function (u) { return toUrl(u, 'image/jpeg'); }).then(img).then(function (im) { res.pages.push(toCanvas(im)); }, function () {}) : null;
      }).then(function () {   // the pictures inside: the small ones (often with a see-through background) are the likely logos
        return media.slice(0, 40).reduce(function (pr, n) { return pr.then(function () { return Z[n]().then(function (u) { if (u.length > 600000) return; var t = /\.svg$/i.test(n) ? 'image/svg+xml' : /\.png$/i.test(n) ? 'image/png' : /\.gif$/i.test(n) ? 'image/gif' : 'image/jpeg';
          return toUrl(u, t).then(function (url) { return img(url).then(function (im) { res.logos.push({ url: url, w: im.width, h: im.height, png: t !== 'image/jpeg', size: u.length }); if (res.pages.length < 3 && im.width > 600 && im.height > 400) res.pages.push(toCanvas(im)); }, function () {}); }); }); }); }, Promise.resolve());
      }).then(function () {
        res.logos.sort(function (a, b) { return (b.png - a.png) || (a.size - b.size); }); res.logos = res.logos.filter(function (l) { return l.w >= 40 && l.h >= 16 && l.w / l.h < 12; }).slice(0, 8);
        return res;
      });
    });
  }
  function readImages(files) { return Promise.all(files.map(function (f) { return toUrl(f, f.type).then(img).then(function (im) { return toCanvas(im); }); })).then(function (pages) { return { kind: 'Pictures', pages: pages, logos: [], head: '', body: '', caps: false }; }); }
  function study(files) {
    var f = files[0], n = (f && f.name) || '';
    var p = /\.pdf$/i.test(n) ? readPdf(f) : /\.(pptx|docx|potx|dotx)$/i.test(n) ? readOffice(f) : files.every(function (x) { return /^image\//.test(x.type); }) ? readImages(files) : Promise.reject(new Error('Upload a PDF, PowerPoint (.pptx), Word (.docx) or pictures of the pages. For InDesign, export a PDF first.'));
    return p.then(function (r) { r.from = n; r.style = measure(r); return r; });
  }

  // ---------- the colours, measured
  var hex = function (c) { return '#' + c.map(function (x) { return ('0' + Math.max(0, Math.min(255, Math.round(x))).toString(16)).slice(-2); }).join(''); };
  var rgb = function (h) { h = String(h || '#000000').replace('#', ''); return [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16) || 0; }); };
  var lum = function (c) { var a = c.map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2]; };
  var sat = function (c) { var mx = Math.max.apply(0, c), mn = Math.min.apply(0, c); return mx ? (mx - mn) / mx : 0; };
  var dist = function (a, b) { return Math.sqrt(Math.pow(a[0] - b[0], 2) + Math.pow(a[1] - b[1], 2) + Math.pow(a[2] - b[2], 2)); };
  var mix = function (a, b, t) { return [0, 1, 2].map(function (i) { return a[i] * (1 - t) + b[i] * t; }); };
  var contrast = function (a, b) { var x = lum(a) + 0.05, y = lum(b) + 0.05; return x > y ? x / y : y / x; };
  function palette(canvases) {
    var B = {}, total = 0;
    canvases.forEach(function (c) { var d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (var i = 0; i < d.length; i += 12) { if (d[i + 3] < 128) continue; var k = (d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4), b = B[k] || (B[k] = [0, 0, 0, 0]); b[0] += d[i]; b[1] += d[i + 1]; b[2] += d[i + 2]; b[3]++; total++; } });
    var L = Object.keys(B).map(function (k) { var b = B[k]; return { c: [b[0] / b[3], b[1] / b[3], b[2] / b[3]], n: b[3] }; }).sort(function (a, b) { return b.n - a.n; }), out = [];
    L.slice(0, 400).forEach(function (x) { var m = out.filter(function (o) { return dist(o.c, x.c) < 44; })[0]; if (m) { m.c = mix(m.c, x.c, x.n / (m.n + x.n)); m.n += x.n; } else out.push({ c: x.c, n: x.n }); });
    out.forEach(function (o) { o.share = o.n / Math.max(1, total); }); return out.sort(function (a, b) { return b.n - a.n; });
  }
  function measure(r) {
    var P = palette(r.pages), th = r.theme || {}, white = [255, 255, 255];
    var paper = th.lt1 ? rgb(th.lt1) : ((P.filter(function (x) { return lum(x.c) > 0.8; })[0] || {}).c || white);
    var ink = th.dk1 ? rgb(th.dk1) : ((P.filter(function (x) { return lum(x.c) < 0.12 && sat(x.c) < 0.3 && x.share > 0.0005; })[0] || {}).c || [26, 26, 26]);   // the text: dark and grey, not the main colour
    var strong = th.accent && th.accent.length ? th.accent.map(rgb) : P.filter(function (x) { return sat(x.c) > 0.28 && x.share > 0.004 && dist(x.c, paper) > 60; }).map(function (x) { return x.c; });
    var distinct = []; strong.forEach(function (c) { if (distinct.every(function (d) { return dist(d, c) > 70; })) distinct.push(c); });
    var dark = distinct.filter(function (c) { return contrast(c, white) >= 3; }), light = distinct.filter(function (c) { return contrast(c, white) < 3; });
    var a1 = dark[0] || (th.dk2 ? rgb(th.dk2) : null) || (distinct[0] ? mix(distinct[0], [0, 0, 0], 0.35) : [31, 77, 43]);
    while (contrast(a1, white) < 4.5 && lum(a1) > 0.02) a1 = mix(a1, [0, 0, 0], 0.12);   // white text must read on the main colour
    var rest = distinct.filter(function (c) { return dist(c, a1) > 60; });
    var a2 = rest[0] || mix(a1, white, 0.35), a3 = rest[1] || mix(a2, a1, 0.5), a4 = light.filter(function (c) { return dist(c, a2) > 40; })[0] || mix(a2, white, 0.7);
    // the cover: a block of the main colour, mostly white paper, or a photo
    var cov = r.pages[0] ? palette([r.pages[0]]) : [], near = function (c) { return cov.filter(function (x) { return dist(x.c, c) < 60; }).reduce(function (s, x) { return s + x.share; }, 0); };
    var layout = !cov.length ? 'photo' : near(a1) > 0.35 ? 'block' : near(paper) > 0.5 ? 'paper' : 'photo';
    return { vars: { ink: hex(ink), a1: hex(a1), a2: hex(a2), a3: hex(a3), a4: hex(a4), paper: hex(lum(paper) > 0.75 ? paper : white), tint: hex(mix(a1, lum(paper) > 0.75 ? paper : white, 0.9)) },
      layout: layout, shape: 'round', caps: !!r.caps, head: r.head || '', body: r.body || r.head || '', swatches: P.slice(0, 10).map(function (x) { return { c: hex(x.c), share: Math.round(x.share * 1000) / 10 }; }) };
  }

  // ---------- fonts: on Google Fonts, the client's own file, or the closest
  var GF = {};
  function onGoogle(n) { if (!n) return Promise.resolve(false); if (GF[n] != null) return Promise.resolve(GF[n]);
    return fetch('https://fonts.googleapis.com/css2?family=' + encodeURIComponent(n).replace(/%20/g, '+')).then(function (r) { return (GF[n] = r.ok); }, function () { return (GF[n] = null); }); }
  var CLOSE = [[/helvetica|arial|univers|frutiger|segoe|calibri|myriad|tahoma|verdana|gill/i, 'Inter'], [/futura|avenir|century gothic|gotham|proxima/i, 'Montserrat'], [/din|bahnschrift|eurostile/i, 'Barlow'], [/garamond|minion|caslon|palatino|book antiqua/i, 'EB Garamond'], [/times|georgia|cambria|baskerville/i, 'Libre Baskerville'], [/didot|bodoni/i, 'Playfair Display'], [/franklin|trade gothic|akzidenz/i, 'Libre Franklin'], [/.*/, 'Poppins']];
  var closest = function (n) { for (var i = 0; i < CLOSE.length; i++) if (CLOSE[i][0].test(n || '')) return CLOSE[i][1]; return 'Poppins'; };

  // the logo kept as a PNG (SVG and GIF logos drawn into one), up to 1200 pixels across, its see-through background kept
  function asPng(u) { if (/^data:image\/(png|jpeg|webp)/.test(u) && u.length < 1500000) return Promise.resolve(u);
    return img(u).then(function (im) { var w = im.naturalWidth || im.width || 600, h = im.naturalHeight || im.height || 200, k = Math.min(1200 / w, 1200 / h, /svg/.test(u) ? 4 : 1), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return c.toDataURL('image/png'); }); }
  // ---------- the studio
  function open(o) {
    var st = null, R = null, logo = o.logoUrl || '', logoNew = false, fonts = { H: o.current && o.current.fontH ? { id: o.current.fontH, url: o.fontHUrl } : null, B: o.current && o.current.fontB ? { id: o.current.fontB, url: o.fontBUrl } : null };
    if (o.current) st = JSON.parse(JSON.stringify(o.current));
    var html = '<div class="mst"><p class="muted" style="margin:0 0 10px;font-size:13px">Upload a past report or a brand template: a <b>PDF</b>, <b>PowerPoint</b>, <b>Word</b> file, or pictures of its pages (for InDesign, export a PDF). Champ measures its colours, fonts and cover, and you pick the complete logo. You can change anything before saving.</p>' +
      '<div class="row" style="gap:8px;flex-wrap:wrap;align-items:center"><label class="btn btn-gold" for="mstFile">📄 Upload the template</label><input type="file" id="mstFile" hidden accept=".pdf,.pptx,.docx,.potx,.dotx,image/*" multiple><span class="muted" id="mstSay" style="font-size:12.5px"></span></div>' +
      '<div id="mstBody"></div></div>';
    M.modal('<h3 style="margin:0 0 6px">🎨 Your own magazine style</h3>' + html);
    var $ = function (s) { return document.querySelector(s); }, say = function (t) { var e = $('#mstSay'); if (e) e.textContent = t || ''; };
    $('#mstFile').onchange = function () { var F = [].slice.call(this.files || []); if (!F.length) return; say('Studying ' + F[0].name + '…');
      study(F).then(function (r) { R = r; var s0 = r.style; st = Object.assign({ name: (o.name ? o.name + ' style' : 'Our style'), from: r.from }, { vars: s0.vars, layout: s0.layout, shape: s0.shape, caps: s0.caps, head: s0.head, body: s0.body, fontH: '', fontB: '' }); fonts = { H: null, B: null };
        if (r.logos.length && !logo) { logo = r.logos[0].url; logoNew = true; }
        say(r.kind + ' read: ' + (r.pageCount ? r.pageCount + ' pages, ' : '') + r.pages.length + ' studied'); draw(); }, function (e) { say(''); toast(e.message || 'That file could not be read', true); }); };
    if (st) draw();
    function sw(k, label) { return '<label class="mst-sw"><input type="color" data-v="' + k + '" value="' + esc(st.vars[k] || '#000000') + '"><span>' + label + '</span></label>'; }
    function draw() {
      var b = $('#mstBody'); if (!b) return;
      var pages = R ? R.pages.map(function (c, i) { return '<canvas class="mst-pg" data-pg="' + i + '" title="Draw a box round the logo on this page" width="' + c.width + '" height="' + c.height + '"></canvas>'; }).join('') : '';
      b.innerHTML = '<div class="mst-grid"><div>' + (R ? '<h4 style="margin:12px 0 6px">Your template</h4><div class="mst-pages">' + pages + '</div><p class="muted" style="font-size:12px;margin:4px 0 0">To take the logo from a page, draw a box round it.</p>' +
          (R.swatches || (R.style && R.style.swatches) ? '<p style="font-size:12px;margin:8px 0 2px"><b>Colours found</b> (share of the pages):</p><div class="row" style="gap:4px;flex-wrap:wrap">' + R.style.swatches.map(function (x) { return '<span class="mst-chip" title="' + x.c + ', ' + x.share + '%" style="background:' + x.c + '"></span>'; }).join('') + '</div>' : '') : '') +
        '<h4 style="margin:12px 0 6px">The style</h4><div class="mst-form">' +
        '<label>Name <input id="mstName" value="' + esc(st.name || '') + '" maxlength="60"></label>' +
        '<div class="row" style="gap:6px;flex-wrap:wrap">' + sw('a1', 'Main') + sw('a2', 'Accent') + sw('a3', 'Second accent') + sw('a4', 'Light accent') + sw('ink', 'Text') + sw('paper', 'Paper') + '</div>' +
        '<label>Heading font <input id="mstHead" value="' + esc(st.head || '') + '" placeholder="e.g. Montserrat"></label><div class="muted mst-fnote" id="mstHeadNote"></div><label class="btn btn-sm" style="width:max-content">⬆ Upload the heading font file<input type="file" data-font="H" hidden accept=".ttf,.otf,.woff,.woff2"></label>' +
        '<label>Body font <input id="mstBodyF" value="' + esc(st.body || '') + '" placeholder="e.g. Open Sans"></label><div class="muted mst-fnote" id="mstBodyNote"></div><label class="btn btn-sm" style="width:max-content">⬆ Upload the body font file<input type="file" data-font="B" hidden accept=".ttf,.otf,.woff,.woff2"></label>' +
        '<label>Cover <select id="mstLay"><option value="photo">A full photo, the title over it</option><option value="block">A block of the main colour</option><option value="paper">White paper, the photo framed</option></select></label>' +
        '<label>Corners <select id="mstShape"><option value="round">Rounded</option><option value="square">Square</option></select></label>' +
        '<label class="row" style="gap:6px;align-items:center"><input type="checkbox" id="mstCaps"' + (st.caps ? ' checked' : '') + '> Headings in capitals</label>' +
        '<div><b style="font-size:13px">Logo</b> <small class="muted">(the complete logo: cover, chapter headers, footers and back cover)</small><div class="row" style="gap:8px;align-items:center;flex-wrap:wrap;margin-top:4px"><span class="mst-logo">' + (logo ? '<img src="' + esc(logo) + '" alt="Logo">' : '<i class="muted">None yet</i>') + '</span>' +
          (R && R.logos.length ? R.logos.map(function (l, i) { return '<button type="button" class="mst-lc" data-lc="' + i + '" title="Use this picture as the logo"><img src="' + esc(l.url) + '" alt=""></button>'; }).join('') : '') +
          '<label class="btn btn-sm">⬆ Upload the logo<input type="file" id="mstLogo" hidden accept="image/png,image/jpeg,image/webp,image/svg+xml"></label></div></div>' +
        '</div></div><div><h4 style="margin:12px 0 6px">Your magazine</h4><iframe id="mstPrev" class="mst-prev" title="Your magazine in this style"></iframe></div></div>' +
        '<div class="row" style="justify-content:flex-end;gap:8px;margin-top:12px">' + (o.current ? '<button class="btn" type="button" id="mstDel">Remove this style</button>' : '') + '<button class="btn" type="button" id="mstCancel">Cancel</button><button class="btn btn-gold" type="button" id="mstSave">Save and use this style</button></div>';
      if (R) R.pages.forEach(function (c, i) { var cv = b.querySelector('[data-pg="' + i + '"]'); cv.getContext('2d').drawImage(c, 0, 0); cropper(cv, c); });
      $('#mstLay').value = st.layout; $('#mstShape').value = st.shape;
      b.querySelectorAll('[data-v]').forEach(function (x) { x.oninput = function () { st.vars[x.getAttribute('data-v')] = x.value; st.vars.tint = hex(mix(rgb(st.vars.a1), rgb(st.vars.paper), 0.9)); prev(); }; });
      $('#mstName').oninput = function () { st.name = this.value; };
      var fn = function (v) { return String(v || '').replace(/[^A-Za-z0-9 _.-]/g, '').trim().slice(0, 60); };   // 🔒 a font name is plain letters: never markup
      $('#mstHead').onchange = function () { st.head = this.value = fn(this.value); fonts.H = null; note(); prev(); }; $('#mstBodyF').onchange = function () { st.body = this.value = fn(this.value); fonts.B = null; note(); prev(); };
      $('#mstLay').onchange = function () { st.layout = this.value; prev(); }; $('#mstShape').onchange = function () { st.shape = this.value; prev(); }; $('#mstCaps').onchange = function () { st.caps = this.checked; prev(); };
      b.querySelectorAll('[data-lc]').forEach(function (x) { x.onclick = function () { logo = R.logos[+x.getAttribute('data-lc')].url; logoNew = true; draw(); }; });
      $('#mstLogo').onchange = function () { var f = this.files && this.files[0]; if (!f) return; toUrl(f, f.type).then(function (u) { logo = u; logoNew = true; draw(); }); };
      b.querySelectorAll('[data-font]').forEach(function (x) { x.onchange = function () { var f = x.files && x.files[0], k = x.getAttribute('data-font'); if (!f) return;
        if (f.size > 1100000) return toast('That font file is too large (up to about 1 MB).', true);
        toUrl(f, /\.woff2$/i.test(f.name) ? 'font/woff2' : /\.woff$/i.test(f.name) ? 'font/woff' : /\.otf$/i.test(f.name) ? 'font/otf' : 'font/ttf').then(function (u) { fonts[k] = { url: u, file: f.name }; var nm = f.name.replace(/\.[^.]+$/, '').replace(/[-_](Regular|Bold|Light|Medium|Book|Roman|SemiBold).*$/i, '').replace(/([a-z])([A-Z])/g, '$1 $2');
          if (k === 'H') { st.head = st.head || nm; $('#mstHead').value = st.head; } else { st.body = st.body || nm; $('#mstBodyF').value = st.body; } note(); prev(); }); }; });
      $('#mstCancel').onclick = function () { M.closeModal(); if (o.onCancel) o.onCancel(); };
      if ($('#mstDel')) $('#mstDel').onclick = function () { M.closeModal(); o.onRemove && o.onRemove(); };
      $('#mstSave').onclick = function () { this.disabled = true; if (!logo) toast('Saved without a logo: the cover shows the name. Add the logo any time.');
        var S0 = Object.assign({}, st, { at: Date.now() }); delete S0._head; delete S0._body; if (st._head && !fonts.H) S0.head = st._head; if (st._body && !fonts.B) S0.body = st._body;
        (logoNew && logo ? asPng(logo) : Promise.resolve(null)).then(function (lg) { return o.onSave({ style: S0, logo: lg, fonts: fonts }); }).then(function () { M.closeModal(); }, function (e) { $('#mstSave').disabled = false; toast(e.message || 'The style could not be saved', true); }); };
      note(); prev();
    }
    function note() {
      [['H', 'head', '#mstHeadNote'], ['B', 'body', '#mstBodyNote']].forEach(function (x) { var n = st[x[1]], el = $(x[2]); if (!el) return;
        if (fonts[x[0]]) { el.textContent = '✓ Your font file is used' + (fonts[x[0]].file ? ' (' + fonts[x[0]].file + ')' : '') + '.'; return; }
        if (!n) { el.textContent = 'No font found: Poppins is used.'; return; }
        el.textContent = 'Checking ' + n + '…'; onGoogle(n).then(function (ok) { if (st[x[1]] !== n) return;
          el.textContent = ok ? '✓ ' + n + ' is a free font: used as it is.' : ok === false ? n + ' is not a free font: ' + closest(n) + ' is the closest and is used, unless you upload the font file (one you are licensed to use).' : 'Could not check ' + n + ' (offline): it is used if your computer has it.';
          if (ok === false && !fonts[x[0]]) { st['_' + x[1]] = closest(n); prev(); } else delete st['_' + x[1]]; }); });
    }
    function cfg() { return { name: st.name, from: st.from, layout: st.layout, shape: st.shape, caps: st.caps, vars: st.vars, head: fonts.H ? st.head : (st._head || st.head), body: fonts.B ? st.body : (st._body || st.body), fontH: fonts.H && fonts.H.url, fontB: fonts.B && fonts.B.url, logoUrl: logo }; }
    var pt = 0;
    function prev() { clearTimeout(pt); pt = setTimeout(function () { var f = $('#mstPrev'); if (!f || !M.mag) return; var keep = M.mag.brand();
      try { f.srcdoc = M.mag.preview('brand', 2, cfg()).replace('</style>', '.pg{margin:0 6px 0 0!important;display:inline-block;vertical-align:top;box-shadow:none!important;white-space:normal;zoom:.42}body{background:transparent!important;white-space:nowrap}</style>'); } catch (e) { /* no preview */ }
      M.mag.setBrand(keep); }, 120); }
    // draw a box round the logo on a page: it is cut from the full page picture
    function cropper(cv, src) {
      var s = null, r = null, ctx = cv.getContext('2d'), pos = function (ev) { var b = cv.getBoundingClientRect(); return [(ev.clientX - b.left) * cv.width / b.width, (ev.clientY - b.top) * cv.height / b.height]; };
      cv.onpointerdown = function (ev) { s = pos(ev); cv.setPointerCapture(ev.pointerId); };
      cv.onpointermove = function (ev) { if (!s) return; var p = pos(ev); r = [Math.min(s[0], p[0]), Math.min(s[1], p[1]), Math.abs(p[0] - s[0]), Math.abs(p[1] - s[1])]; ctx.drawImage(src, 0, 0); ctx.strokeStyle = '#e11d48'; ctx.lineWidth = 3; ctx.strokeRect(r[0], r[1], r[2], r[3]); };
      cv.onpointerup = function () { s = null; if (!r || r[2] < 12 || r[3] < 8) return; var rr = r; r = null;
        var low = function () { var c = document.createElement('canvas'), k = 3; c.width = Math.round(rr[2] * k); c.height = Math.round(rr[3] * k); var g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(src, rr[0], rr[1], rr[2], rr[3], 0, 0, c.width, c.height); return c.toDataURL('image/png'); };
        (src._hi ? src._hi(rr).catch(low) : Promise.resolve(low())).then(function (u) { logo = u; logoNew = true; toast(src._hi ? 'Logo taken from the page.' : 'Logo taken from the page. For the sharpest logo, upload the logo file.'); draw(); }); };
    }
  }
  M.magStyle = { open: open, _study: study, _measure: measure, _family: family, _unzip: unzip };
})();
