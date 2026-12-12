/* GKH Project Champ: 🗄 the Sustainability vault (menu: ESG & Sustainability).
   One vault per organisation, across every year: the data as it is gathered month by month, the evidence filed by year and month,
   and the analysis: the GKH ESG Progress Index (base year = 100, like a share index) and emissions against the target path.
   Server: netlify/lib/esg-vault.mjs. Method and log: docs/ESG-REGISTRY.md §7c. */
(function () {
  'use strict';
  var M = window.MBS; if (!M) return;
  var api = M.api, esc = M.esc, toast = M.toast, fail = M.fail, $ = M.$;
  var view = function () { return document.getElementById('view'); };
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var V = { key: '', want: '', tab: 'performance', A: null, fy: null, cat: 'Energy', q: '', folder: '' };
  var nf = function (v, d) { return v == null || v === '' || isNaN(v) ? '–' : Number(v).toLocaleString('en-AU', { maximumFractionDigits: d == null ? 0 : d }); };
  var when = function (t) { return t ? new Date(t).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' }) : ''; };
  var size = function (b) { return !b ? '' : b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB'; };
  var rag = function (s) { return s === 'On track' ? 'green' : s === 'Close' ? 'amber' : s === 'Off track' ? 'red' : 'grey'; };
  function tile(k, v, s, c) { return '<div class="card kpi rag-card rag-b-' + (c || 'grey') + '"><div class="k">' + esc(k) + ' <span class="dot dot-' + (c || 'grey') + '"></span></div><div class="v" style="font-size:20px">' + esc(v) + '</div><div class="s">' + esc(s) + '</div></div>'; }
  // the months of a financial year, in order: [{ p: 'YYYY-MM', l: 'Jul 25' }]
  function fyMonths(fy, start) { var L = []; for (var i = 0; i < 12; i++) { var m0 = (start - 1 + i) % 12, y = start <= 1 ? fy : m0 >= start - 1 ? fy - 1 : fy; L.push({ p: y + '-' + ('0' + (m0 + 1)).slice(-2), l: MON[m0] + ' ' + String(y).slice(2) }); } return L; }
  var curFy = function (start) { var d = new Date(), y = d.getFullYear(), m = d.getMonth() + 1; return start <= 1 ? y : m >= start ? y + 1 : y; };
  var fyLabel = function (fy) { return ((V.A && V.A.fyStart > 1) ? 'FY' : '') + fy; };

  /* ---------- the vaults ---------- */
  function listPage() {
    V.want = '';
    view().innerHTML = '<div class="empty">Opening the vaults…</div>';
    return api('esgVaultOrgs', {}).then(function (d) {
      var L = d.orgs || [];
      view().innerHTML = '<div class="row plan-head" style="margin-bottom:12px"><h2 style="font-size:21px">🗄 Sustainability vault</h2><span class="muted">The data month by month, the evidence behind it, and the year-on-year progress towards the targets</span><span class="sp"></span><button class="btn btn-gold" id="svNew" type="button">＋ Open a vault</button></div>' +
        '<div class="card esg-intro"><div class="esg-steps">' + [['1', 'Gather', 'Record electricity, fuels, water, waste, safety and people each month, from bills, meters and systems, and file the evidence by year and month.'],
          ['2', 'Compare', 'The GKH ESG Progress Index starts at 100 in the base year and moves as the organisation improves, like a share index, so every year is comparable.'],
          ['3', 'Track the target', 'Emissions are set against the straight-line path to your reduction target and net zero, with the yearly cut still needed.']].map(function (s) { return '<div class="esg-step"><b>' + s[0] + '</b><div><h4>' + s[1] + '</h4><p class="muted">' + s[2] + '</p></div></div>'; }).join('') + '</div></div>' +
        (L.length ? '<div class="esg-cards">' + L.map(function (o) { return '<a class="card esg-ent" href="#svault/' + esc(o.key) + '/performance"><div class="row" style="gap:8px"><b class="esg-ent-n">' + esc(o.name) + '</b><span class="sp"></span>' + (o.vault ? '<span class="pill t-green">Vault open</span>' : '<span class="pill">No vault yet</span>') + '</div>' +
          '<div class="esg-ent-k" style="margin-top:10px"><span><small>ESG reports</small><b>' + o.reports.length + '</b></span><span><small>Monthly values</small><b>' + nf(o.records || 0) + '</b></span><span><small>Evidence files</small><b>' + nf(o.docs || 0) + '</b></span></div>' +
          '<div class="esg-std">' + o.reports.map(function (r) { return '<span>' + esc(r.year || 'Report') + '</span>'; }).join('') + '</div></a>'; }).join('') + '</div>' : '<div class="card empty" style="padding:36px">No organisations yet. Start an ESG report in 🌿 ESG &amp; Sustainability, or open a vault for an organisation.</div>');
      $('#svNew').onclick = function () {
        M.modal('<h2>🗄 Open a vault</h2><p class="muted" style="margin:4px 0 12px">One vault per organisation, kept across every year. Pick an organisation that has ESG reports, or name a new one.</p><div class="form"><label class="full">Organisation<input id="svName" list="svOrgs" maxlength="120" placeholder="e.g. GKH EcoVista Holdings"><datalist id="svOrgs">' + L.map(function (o) { return '<option value="' + esc(o.name) + '">'; }).join('') + '</datalist></label></div>' +
          '<div class="actions" style="justify-content:flex-end"><button class="btn" data-close type="button">Cancel</button><button class="btn btn-gold" id="svGo" type="button">Open</button></div>');
        $('#svGo').onclick = function () { var n = $('#svName').value.trim(); if (!n) return toast('Name the organisation'); var o = L.filter(function (x) { return x.name.toLowerCase() === n.toLowerCase(); })[0];
          api('esgVaultOpen', { key: o ? o.key : '', name: o ? o.name : n }).then(function (r) { var m = document.getElementById('modal'); if (M.closeModal) M.closeModal(); else if (m && m.close) m.close(); location.hash = '#svault/' + r.vault.key + '/performance'; }).catch(fail); };
      };
    });
  }

  /* ---------- one vault ---------- */
  var TABS = [['performance', '📈 Performance'], ['data', '📅 Data by month'], ['evidence', '📎 Evidence'], ['suppliers', '🤝 Suppliers'], ['target', '🎯 Target and settings']];
  function vaultPage(key, tab) {
    V.tab = TABS.some(function (t) { return t[0] === tab; }) ? tab : 'performance'; V.want = key;
    var go = function () { if (V.want === key) draw(); };   // a vault left while it was loading is not drawn
    if (V.A && V.key === key) { go(); return Promise.resolve(); }
    view().innerHTML = '<div class="empty">Opening the vault…</div>';
    return api('esgVaultOpen', { key: key }).then(function () { return load(key); }).then(go);
  }
  function load(key) { var want = V.want; return api('esgVaultGet', { key: key || V.key }).then(function (a) { if (V.want !== want) return; V.A = a; V.key = a.key; if (!V.fy) V.fy = curFy(a.fyStart); }); }   // a late answer for a vault no longer open changes nothing
  function draw() {
    var A = V.A; document.title = A.name + ' · Sustainability vault · GKH Project Champ';
    view().innerHTML = '<div class="row plan-head" style="margin-bottom:12px"><a class="btn btn-sm" href="#svault">← Vaults</a><h2 style="font-size:21px">🗄 ' + esc(A.name) + '</h2>' + A.reports.slice().sort(function (a, b) { return (b.fy || 0) - (a.fy || 0) || String(b.year || '').localeCompare(String(a.year || '')); }).slice(0, 3).map(function (r0) { return '<a class="btn btn-sm" href="#esg/' + esc(r0.id) + '/overview" title="Open this company\'s ESG & Sustainability report">🌿 ESG report ' + esc(r0.year || '') + '</a>'; }).join('') + '<span class="muted">' + A.reports.length + ' ESG report' + (A.reports.length === 1 ? '' : 's') + ' · ' + nf((A.vault && A.vault.records || []).length) + ' monthly values · ' + nf((A.vault && A.vault.docs || []).length) + ' evidence files</span><span class="sp"></span><span class="muted" id="svSaved" aria-live="polite"></span></div>' +
      '<div class="grid pkpis">' + tiles() + '</div>' +
      '<div class="esg-sub" role="tablist" aria-label="Sustainability vault">' + TABS.map(function (t) { return '<a role="tab" href="#svault/' + esc(A.key) + '/' + t[0] + '" class="' + (V.tab === t[0] ? 'on' : '') + '" aria-selected="' + (V.tab === t[0]) + '">' + esc(t[1]) + '</a>'; }).join('') + '</div><div id="svBody"></div>';
    body();
  }
  function tiles() {
    var A = V.A, I = A.index.filter(function (x) { return x.value != null && !x.partial; }), li = I[I.length - 1], T = A.target, tr = T.track.filter(function (t) { return t.actual != null && !t.partial; }), lt = tr[tr.length - 1];
    var R = (A.vault && A.vault.records) || [], fyNow = curFy(A.fyStart), mNow = fyMonths(fyNow, A.fyStart).map(function (m) { return m.p; }), got = mNow.filter(function (p) { return R.some(function (r) { return r.period === p; }); }).length;
    return tile('ESG Progress Index', li ? nf(li.value, 1) : '–', li ? (li.yoy != null ? (li.yoy >= 0 ? '▲ ' : '▼ ') + Math.abs(li.yoy) + '% on the year before · ' : '') + 'base ' + fyLabel(A.base) + ' = 100' : 'Needs two years of data', li ? (li.value >= 100 ? 'green' : li.value >= 95 ? 'amber' : 'red') : 'grey') +
      tile('Emissions (Scope ' + T.scope + ')', lt ? nf(lt.actual) + ' tCO2e' : '–', lt && T.baseT ? (lt.actual <= T.baseT ? '▼ ' : '▲ ') + nf(Math.abs((lt.actual / T.baseT - 1) * 100), 1) + '% against ' + fyLabel(T.baseYear) : 'Set the base year', lt && T.baseT ? (lt.actual <= T.baseT ? 'green' : 'red') : 'grey') +
      tile('Target', !(T.tgtPct > 0 && T.tgtYear) && !T.nzYear ? 'Not set' : lt && lt.status ? lt.status + (T.tgtPct > 0 && T.tgtYear ? '' : ' (net zero path)') : 'Set', T.tgtPct > 0 && T.tgtYear ? '−' + T.tgtPct + '% by ' + (T.tgtYear || '?') + (T.needPct != null ? ' · needs −' + T.needPct + '% a year' : '') : T.nzYear ? 'Net zero by ' + T.nzYear + '; no reduction target yet' : 'Set it in Target and settings', lt ? rag(lt.status) : 'grey') +
      tile('Data gathered ' + fyLabel(fyNow), got + ' of 12 months', nf(R.filter(function (r) { return mNow.indexOf(r.period) >= 0; }).length) + ' values · ' + nf(((A.vault && A.vault.docs) || []).filter(function (d) { return mNow.indexOf(d.period) >= 0; }).length) + ' files', got >= 9 ? 'green' : got >= 4 ? 'amber' : 'grey');
  }
  function body() { var b = $('#svBody'); if (V.tab === 'suppliers') { b.innerHTML = '<div class="empty" id="supBox">Opening the suppliers…</div>'; if (M.supTab) M.supTab($('#supBox'), V.key); return; } b.innerHTML = V.tab === 'data' ? dataTab() : V.tab === 'evidence' ? evidenceTab() : V.tab === 'target' ? targetTab() : perfTab(); wire(b); }
  function say(t) { var s = $('#svSaved'); if (s) s.textContent = t; }

  /* ---------- 📈 performance ---------- */
  function perfTab() {
    var A = V.A, I = A.index, T = A.target;
    if (!A.rows.length) return '<div class="card empty" style="padding:30px">No data yet. Add monthly data in <a href="#svault/' + esc(A.key) + '/data">Data by month</a>, or write an ESG report for this organisation.</div>';
    var last = I.filter(function (x) { return x.value != null && !x.partial; }).pop() || I[I.length - 1];
    return '<div class="esg-ov">' +
      '<div class="card"><h3>GKH ESG Progress Index</h3><p class="muted" style="font-size:12.5px;margin:-4px 0 8px">Base ' + esc(fyLabel(A.base)) + ' = 100. Above 100: better than the base year. A year still being gathered joins once its 12 months are in.</p>' + lineChart(I.filter(function (x) { return !x.partial; }).map(function (x) { return { l: x.label, v: x.value }; }), 100, 'index') + '</div>' +
      '<div class="card"><h3>Emissions against the target path</h3><p class="muted" style="font-size:12.5px;margin:-4px 0 8px">Scope ' + esc(T.scope) + ', tCO2e. Bars: actual. Line: the straight path from ' + esc(fyLabel(T.baseYear || '')) + ' to ' + (T.tgtPct > 0 && T.tgtYear ? '−' + T.tgtPct + '% by ' + T.tgtYear : 'the target (not set yet: see Target and settings)') + (T.nzYear ? ' and net zero by ' + T.nzYear : '') + '.</p>' + barPath(T.track) +
        (T.needPct != null ? '<div class="esg-avoid-note">To reach the target from ' + fyLabel(T.latest) + ', emissions must fall by <b>' + T.needPct + '% a year</b>' + (T.ratePct != null ? ' (so far: ' + (T.ratePct >= 0 ? '−' : '+') + Math.abs(T.ratePct) + '% a year)' : '') + (T.achievedPct != null ? '. ' + Math.max(0, T.achievedPct) + '% of the planned cut is done.' : '.') + '</div>' : '') + '</div>' +
      '<div class="card esg-wide"><h3>What moved the index in ' + esc(last ? last.label : '') + '</h3>' + (last ? '<div class="tbl-wrap"><table class="tbl esg-tbl"><thead><tr><th>Measure</th><th>Better when</th><th class="r">' + esc(fyLabel(A.base)) + '</th><th class="r">' + esc(last.label) + '</th><th class="r">Change</th><th class="r">Weight</th></tr></thead><tbody>' +
        last.parts.map(function (p) { var ch = p.base != null && p.now != null && p.base !== 0 ? (p.now / p.base - 1) * 100 : null, good = p.ratio != null && p.ratio > 1, bad = p.ratio != null && p.ratio < 1;
          return '<tr><td><b>' + esc(p.label) + '</b></td><td>' + (p.dir === 'lower' ? 'lower' : 'higher') + '</td><td class="r">' + nf(p.base, 2) + '</td><td class="r">' + nf(p.now, 2) + '</td><td class="r ' + (good ? 't-green' : bad ? 't-red' : '') + '">' + (ch == null ? (p.ratio == null ? 'not in both years' : '–') : (ch >= 0 ? '▲ ' : '▼ ') + nf(Math.abs(ch), 1) + '%') + '</td><td class="r">' + p.w + '%</td></tr>'; }).join('') +
        '</tbody></table></div><p class="muted" style="font-size:12px;margin:8px 0 0">' + esc(A.method) + '. Intensities are per $M of revenue when revenue is known in both years. Each part counts from 0.25× to 4× of the base year, weighted as shown, over the parts measured in both years.</p>' : '') + '</div>' +
      '<div class="card esg-wide"><h3>Year by year</h3><div class="tbl-wrap"><table class="tbl esg-tbl"><thead><tr><th>Year</th><th>From</th><th class="r">Scope 1</th><th class="r">Scope 2</th><th class="r">Scope 3</th><th class="r">Total tCO2e</th><th class="r">Renewable</th><th class="r">LTIFR</th><th class="r">ESG score</th><th class="r">Index</th><th>Target</th></tr></thead><tbody>' +
        A.rows.map(function (r, i) { var x = I[i], t = T.track[i] || {}; return '<tr><td><b>' + esc(r.label) + '</b></td><td>' + (r.from === 'report' ? '<a href="#esg/' + esc(r.reportId) + '/overview">ESG report</a>' + (r.months ? ' + ' + r.months + ' months' : '') : r.months + ' of 12 months' + (r.partial ? ' <span class="pill t-amber">so far</span>' : '')) + '</td>' +
          '<td class="r">' + nf(r.m.s1) + '</td><td class="r">' + nf(r.m.s2) + '</td><td class="r">' + nf(r.m.s3) + '</td><td class="r"><b>' + nf(r.m.total) + '</b></td><td class="r">' + (r.m.renew != null ? nf(r.m.renew, 1) + '%' : '–') + '</td><td class="r">' + nf(r.m.ltifr, 2) + '</td><td class="r">' + nf(r.m.esg) + '</td><td class="r"><b>' + nf(x && x.value, 1) + '</b></td><td>' + (t.status ? '<span class="pill t-' + rag(t.status) + '">' + esc(t.status) + (t.gap != null ? ' ' + (t.gap > 0 ? '+' : '') + t.gap + '%' : '') + (t.annualised ? ' (rate so far)' : '') + '</span>' : '–') + '</td></tr>'; }).join('') + '</tbody></table></div>' +
        '<p class="muted" style="font-size:12px;margin:8px 0 0">A year with an ESG report uses the report. A year without one is worked out from the months in this vault with the factors of the latest report; until all 12 months are in, it is marked “so far” and left out of the index base.</p></div></div>';
  }
  // a line with points (index)
  function lineChart(P, ref) {
    var pts = P.filter(function (p) { return p.v != null; }); if (!pts.length) return '<p class="muted">Two years of data are needed for an index.</p>';
    var W = 540, H = 220, l = 44, r = 34, t = 14, b = 30, vals = pts.map(function (p) { return p.v; }).concat([ref]), lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals), pad = Math.max(5, (hi - lo) * 0.15); lo = Math.floor((lo - pad) / 5) * 5; hi = Math.ceil((hi + pad) / 5) * 5;
    var x = function (i) { return l + (P.length === 1 ? (W - l - r) / 2 : i * (W - l - r) / (P.length - 1)); }, y = function (v) { return t + (hi - v) / (hi - lo) * (H - t - b); };
    var ticks = []; for (var v = lo; v <= hi; v += Math.max(5, Math.round((hi - lo) / 5 / 5) * 5)) ticks.push(v);
    var path = P.map(function (p, i) { return p.v == null ? null : [x(i), y(p.v)]; }).filter(Boolean);
    return '<svg class="sv-chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="ESG Progress Index by year">' + ticks.map(function (v) { return '<line x1="' + l + '" x2="' + (W - r) + '" y1="' + y(v) + '" y2="' + y(v) + '" class="g"/><text x="' + (l - 6) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + v + '</text>'; }).join('') +
      '<line x1="' + l + '" x2="' + (W - r) + '" y1="' + y(ref) + '" y2="' + y(ref) + '" class="ref"/>' + '<polyline points="' + path.map(function (q) { return q.join(','); }).join(' ') + '" class="ln"/>' +
      P.map(function (p, i) { return (p.v == null ? '' : '<circle cx="' + x(i) + '" cy="' + y(p.v) + '" r="5" class="' + (p.open ? 'pt open' : 'pt') + '"><title>' + esc(p.l + ': ' + p.v) + '</title></circle><text x="' + x(i) + '" y="' + (y(p.v) - 10) + '" text-anchor="middle" class="vl">' + nf(p.v, 1) + '</text>') + '<text x="' + x(i) + '" y="' + (H - 8) + '" text-anchor="middle">' + esc(p.l) + '</text>'; }).join('') + '</svg>';
  }
  function barPath(T) {
    var L = T.filter(function (t) { return t.actual != null || t.path != null; }); if (!L.length) return '<p class="muted">No emissions yet.</p>';
    var W = 540, H = 220, l = 52, r = 14, t0 = 14, b = 30, hi = Math.max.apply(null, L.map(function (t) { return Math.max(t.actual || 0, t.path || 0); }).concat([1])) * 1.1, bw = Math.min(46, (W - l - r) / L.length * 0.6);
    var x = function (i) { return l + (i + 0.5) * (W - l - r) / L.length; }, y = function (v) { return t0 + (1 - v / hi) * (H - t0 - b); };
    var pp = L.map(function (t, i) { return t.path == null ? null : [x(i), y(t.path)]; }).filter(Boolean);
    return '<svg class="sv-chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Emissions against the target path">' + [0, 0.25, 0.5, 0.75, 1].map(function (f) { var v = hi * f; return '<line x1="' + l + '" x2="' + (W - r) + '" y1="' + y(v) + '" y2="' + y(v) + '" class="g"/><text x="' + (l - 6) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + nf(v) + '</text>'; }).join('') +
      L.map(function (t, i) { return (t.actual != null ? '<rect x="' + (x(i) - bw / 2) + '" y="' + y(t.actual) + '" width="' + bw + '" height="' + (y(0) - y(t.actual)) + '" rx="4" class="bar ' + (t.partial ? 'part ' : '') + 's-' + rag(t.status) + '"><title>' + esc(t.label + ': ' + nf(t.actual) + ' tCO2e' + (t.annualised ? ' a year at the rate so far (' + nf(t.toDate) + ' in ' + t.months + ' months)' : '') + (t.path != null ? ', path ' + nf(t.path) : '')) + '</title></rect>' : '') + '<text x="' + x(i) + '" y="' + (H - 8) + '" text-anchor="middle">' + esc(t.label) + '</text>'; }).join('') +
      (pp.length > 1 ? '<polyline points="' + pp.map(function (q) { return q.join(','); }).join(' ') + '" class="path"/>' : '') + pp.map(function (q) { return '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="3.5" class="pp"/>'; }).join('') + '</svg>' +
      '<div class="esg-leg" style="justify-content:flex-start"><span class="sv-l on">On track</span><span class="sv-l cl">Close</span><span class="sv-l off">Off track</span><span class="sv-l pa">Target path</span>' + (L.some(function (t) { return t.annualised; }) ? '<span class="muted" style="font-weight:500">Pale bar: a year still being gathered, at its rate so far</span>' : '') + '</div>';
  }

  // units in words: "M" is millions of the report currency, "k$" thousands, "$" the currency itself
  var unitOf = function (u) { var c = (V.A && V.A.currency) || ''; return u === 'M' ? 'millions' + (c ? ' of ' + c : '') : u === 'k$' ? 'thousands' + (c ? ' of ' + c : '') : u === '$' ? (c || '$') : u; };
  // ✨ Champ explains the tab: what each measure means, and what stands out in the figures typed so far
  function askTab() {
    var A = V.A, R = (A.vault && A.vault.records) || [], months = fyMonths(V.fy, A.fyStart), byKey = {}; R.forEach(function (r) { byKey[r.metric + '|' + r.period] = r; });
    var rows = A.metrics.filter(function (m) { return m[4] === V.cat; }).map(function (m) { var vals = months.map(function (mo) { var r = byKey[m[0] + '|' + mo.p]; return r ? r.value : null; }), got = vals.filter(function (v) { return v != null; });
      return { label: m[1], unit: unitOf(m[2]), how: m[3], help: (A.help || {})[m[0]] || '', months: vals, year: got.length ? (m[3] === 'avg' ? got.reduce(function (a, v) { return a + v; }, 0) / got.length : got.reduce(function (a, v) { return a + v; }, 0)) : null }; });
    M.modal('<h2>✨ Ask Champ: ' + esc(V.cat) + '</h2><p class="muted" style="margin:4px 0 10px">Champ explains each measure on this tab and checks the ' + esc(fyLabel(V.fy)) + ' figures. Ask something specific, or just press Ask.</p>' +
      '<form id="svAskF" class="row" style="gap:8px"><input id="svAskQ" style="flex:1" maxlength="500" placeholder="e.g. What revenue should I put here, and why is it needed?"><button class="btn btn-gold" type="submit">Ask</button></form><div id="svAskA" style="margin-top:12px;max-height:56vh;overflow:auto"></div><div class="actions" style="justify-content:flex-end"><button class="btn" data-close type="button">Close</button></div>');
    $('#svAskF').onsubmit = function (ev) { ev.preventDefault(); if (!M.esgBg) return toast('Reload the page to ask Champ.', true); var out = $('#svAskA'), b = this.querySelector('button'); b.disabled = true; out.innerHTML = '<p class="ask-think">✨ Champ is reading the ' + esc(V.cat) + ' figures…</p>';
      M.esgBg({ mode: 'svaultExplain', q: $('#svAskQ').value.trim(), tab: { org: A.name, currency: A.currency, year: fyLabel(V.fy), cat: V.cat, rows: rows } }, function (r) { b.disabled = false; var o = $('#svAskA'); if (o) o.innerHTML = '<div class="eai-a">' + (M.esgAi && M.esgAi._ ? M.esgAi._.fmt(r.answer) : esc(r.answer)) + '</div>'; },
        function (e) { b.disabled = false; var o = $('#svAskA'); if (o) o.innerHTML = '<div class="esg-gaps">' + esc(e.message) + '</div>'; }); };
    $('#svAskQ').focus();
  }

  /* ---------- 📅 data by month ---------- */
  // 🏢 optional detail by site (and by vehicle for the liquid fuels): off keeps one figure for the month; on, the month's total is the sum of the rows
  function detailGroup() { var D = (V.A && V.A.detailGroups) || {}, id = Object.keys(D).filter(function (k) { return D[k].cat === V.cat; })[0]; return id ? Object.assign({ id: id }, D[id]) : null; }
  function detailOn(g) { return !!(((V.A && V.A.vault) || {}).detail || {})[g]; }
  function activeSites() { return (((V.A && V.A.vault) || {}).sites || []).filter(function (x) { return !x.retired; }); }
  function activeVeh() { return (((V.A && V.A.vault) || {}).vehicles || []).filter(function (x) { return !x.retired; }); }
  var fuelM = function (f) { return ((((V.A && V.A.vehFuels) || []).filter(function (x) { return x[0] === f; })[0]) || [])[1] || ''; };
  function cellIn(m, mo, r, site, ro) { return '<td><input class="sv-c' + (r ? ' has src-' + r.source.toLowerCase() : '') + (ro ? ' sv-ro' : '') + '" inputmode="decimal" data-m="' + m[0] + '" data-p="' + mo.p + '"' + (site ? ' data-site="' + esc(site) + '"' : '') + (ro ? ' readonly tabindex="-1"' : '') + ' value="' + (r ? esc(String(r.value)) : '') + '" title="' + esc(ro || (r ? r.source + ' · ' + r.by + ' · ' + when(r.at) + (r.note ? ' · ' + r.note : '') : 'No data for ' + mo.l)) + '" aria-label="' + esc(m[1] + ', ' + mo.l) + '"></td>'; }
  var EC = { 'carbon.diesel': 0.0386, 'carbon.petrol': 0.0342, 'carbon.jet': 0.0367, 'carbon.lpg': 0.0257 };   // GJ per litre, as in the report
  function energyCalc(R, p, site) { var t = 0, any = false; R.forEach(function (r) { if (r.period !== p || (site != null && (r.site || '') !== site)) return; var v = Number(r.value) || 0;
    if (r.metric === 'carbon.elec' || (r.metric === 'carbon.green' && r.source === 'Simulated')) { t += v; any = true; } else if (EC[r.metric]) { t += v * EC[r.metric] / 3.6; any = true; } else if (r.metric === 'carbon.gas') { t += v / 3.6; any = true; } }); return any ? Math.round(t * 10000) / 10000 : null; }
  // 💲 a site's electricity cost worked out from its tariff, for a month with no bill: kWh × rate + days × daily supply
  function costCalc(R, p, site, vault) { var so = ((vault || {}).sites || []).filter(function (x) { return x.id === site; })[0]; if (!so || (so.rate == null && so.supply == null)) return null;
    var mwh = 0, any = false; R.forEach(function (r) { if (r.period === p && r.metric === 'carbon.elec' && (r.site || '') === site) { mwh += Number(r.value) || 0; any = true; } }); if (!any) return null;
    var y = +p.slice(0, 4), mo = +p.slice(5, 7), days = new Date(Date.UTC(y, mo, 0)).getUTCDate(); return Math.round(((so.rate || 0) * mwh * 1000 + (so.supply || 0) * days) * 100) / 100; }
  function metricRows(m, months, byKey, R, on, vault) {
    var hp = (V.A.help || {})[m[0]], all = R.filter(function (r) { return r.metric === m[0]; }), G = detailGroup(), canDetail = G && G.metrics.indexOf(m[0]) >= 0;
    var head = function (label, sub, n, extra) { return '<th scope="row"' + (extra || '') + '><b>' + label + '</b>' + (hp && !sub ? ' <button type="button" class="sv-q" data-svhelp="' + esc(m[0]) + '" aria-expanded="false" title="What is this?">?</button>' : '') + '<small class="muted">' + (sub ? esc(sub) : esc(unitOf(m[2]))) + ' · ' + n + '/12</small></th>'; };
    var monthTot = function (mo) { var L = all.filter(function (r) { return r.period === mo.p; }); return L.length ? L.reduce(function (a, r) { return a + r.value; }, 0) : null; };
    var yr = function (vals) { var L = vals.filter(function (x) { return x != null; }); return L.length ? nf(m[3] === 'avg' ? L.reduce(function (a, b) { return a + b; }, 0) / L.length : L.reduce(function (a, b) { return a + b; }, 0), 1) : '–'; };
    var helpRow = hp ? '<tr class="sv-help" data-help-for="' + esc(m[0]) + '" hidden><td colspan="' + (months.length + 2) + '">' + esc(hp) + '</td></tr>' : '';
    if (!(on && canDetail)) {   // one figure for the month; a month that also has site figures shows its total and is changed with the detail on
      var vals = [], cells = months.map(function (mo) { var t = monthTot(mo), lump = byKey[m[0] + '|' + mo.p + '|'], split = all.some(function (r) { return r.period === mo.p && r.site; }); vals.push(t);
        if (m[0] === 'resources.energyMWh' && t == null) { var ec = energyCalc(R, mo.p, null); if (ec != null) { vals.push(ec); vals.splice(vals.length - 2, 1); return cellIn(m, mo, null, '', '').replace('<input ', '<input placeholder="' + nf(ec, 2) + '" '); } }
        return split ? cellIn(m, mo, { value: Math.round(t * 1e4) / 1e4, source: 'Manual', by: '', at: 0 }, '', 'The total of the sites for ' + mo.l + ': switch on Detail to change it') : cellIn(m, mo, lump, '', ''); }).join('');
      return '<tr>' + head(esc(m[1]), '', vals.filter(function (x) { return x != null; }).length) + cells + '<td class="r"><b>' + yr(vals) + '</b></td></tr>' + helpRow;
    }
    var hasNA = !activeSites().length || all.some(function (r) { return !r.site && months.some(function (mo) { return mo.p === r.period; }); });   // Not allocated shows only while it holds figures (or there are no sites yet)
    var subs = (hasNA ? [{ id: '', name: 'Not allocated', note: 'What you cannot split by site' }] : []).concat(activeSites().map(function (x) { return { id: x.id, name: x.name, note: [x.kind, x.state, x.country].filter(Boolean).join(' · ') }; }));
    if ((G.vehicles || []).indexOf(m[0]) >= 0) subs = subs.concat(activeVeh().filter(function (x) { return fuelM(x.fuel) === m[0]; }).map(function (x) { return { id: x.id, name: '🚗 ' + x.name + (x.rego ? ' (' + x.rego + ')' : ''), note: [x.kind, x.card4 ? 'card ••' + x.card4 : ''].filter(Boolean).join(' · ') }; }));
    // a retired site or vehicle that still has figures this year keeps its row, so the total adds up
    var seen = {}; subs.forEach(function (x) { seen[x.id] = 1; }); all.forEach(function (r) { if (r.site && !seen[r.site] && months.some(function (mo) { return mo.p === r.period; })) { seen[r.site] = 1; var o = (vault.sites || []).concat(vault.vehicles || []).filter(function (x) { return x.id === r.site; })[0]; subs.push({ id: r.site, name: (o ? o.name : 'Removed') + ' (retired)', note: '' }); } });
    if (m[0] === 'cost.elec') { var curs = {}; subs.forEach(function (x) { var so = (vault.sites || []).filter(function (q) { return q.id === x.id; })[0]; if (so) { x.note = (so.currency || 'local currency') + (so.rate != null ? ' · tariff ' + so.rate + '/kWh' : ''); if (all.some(function (r) { return r.site === x.id; })) curs[so.currency || '?'] = 1; } }); if (all.some(function (r) { return !r.site; })) curs['main'] = 1;
      if (Object.keys(curs).length > 1) { var hd = '<tr class="sv-tot"><th scope="row"><b>' + esc(m[1]) + '</b><small class="muted">mixed currencies: see each site</small></th>' + months.map(function () { return '<td class="r sv-tc sv-calc">mixed</td>'; }).join('') + '<td class="r">–</td></tr>';
        return hd + subs.map(function (x) { var vals = []; return '<tr class="sv-sub">' + head(esc(x.name), x.note || '', months.filter(function (mo) { return byKey[m[0] + '|' + mo.p + '|' + x.id]; }).length) + months.map(function (mo) { var r = byKey[m[0] + '|' + mo.p + '|' + x.id]; vals.push(r ? r.value : null); var c = cellIn(m, mo, r, x.id, ''); if (!r && x.id) { var cc = costCalc(R, mo.p, x.id, vault); if (cc != null) c = c.replace('<input ', '<input placeholder="≈' + nf(cc, 0) + '" title="Worked out from the site\'s tariff" '); } return c; }).join('') + '<td class="r">' + yr(vals) + '</td></tr>'; }).join('') + helpRow; } }
    var tv = months.map(monthTot), calcd = m[0] === 'resources.energyMWh' ? months.map(function (mo, i) { return tv[i] == null ? energyCalc(R, mo.p, null) : null; }) : [];
    if (m[0] === 'resources.energyMWh') tv = tv.map(function (t, i) { return t == null ? calcd[i] : t; });
    var out = '<tr class="sv-tot">' + head(esc(m[1]), '', tv.filter(function (x) { return x != null; }).length) + tv.map(function (t, i) { return '<td class="r sv-tc' + (calcd[i] != null ? ' sv-calc" title="Worked out from electricity and fuels, as in the report' : '') + '">' + (t == null ? '' : nf(t, 2)) + '</td>'; }).join('') + '<td class="r"><b>' + yr(tv) + '</b></td></tr>';
    var mv = function (x) { if (x.id || !all.some(function (r) { return !r.site && months.some(function (mo) { return mo.p === r.period; }); })) return ''; var dests = subs.filter(function (q) { return q.id; }); if (!dests.length) return '';
      return ' <select class="sv-mv" data-mv="' + esc(m[0]) + '" title="Move this year\'s Not allocated figures for ' + esc(m[1]) + ' onto a site"><option value="">↪ Move to…</option>' + dests.map(function (q) { return '<option value="' + esc(q.id) + '">' + esc(q.name.replace(/^🚗 /, '')) + '</option>'; }).join('') + '</select>'; };
    subs.forEach(function (x) { var vals = []; out += '<tr class="sv-sub">' + head(esc(x.name) + mv(x), x.note || unitOf(m[2]), months.filter(function (mo) { return byKey[m[0] + '|' + mo.p + '|' + x.id]; }).length) + months.map(function (mo) { var r = byKey[m[0] + '|' + mo.p + '|' + x.id]; vals.push(r ? r.value : null); var c = cellIn(m, mo, r, x.id, ''); if (!r && m[0] === 'cost.elec' && x.id) { var cc = costCalc(R, mo.p, x.id, vault); if (cc != null) c = c.replace('<input ', '<input placeholder="≈' + nf(cc, 0) + '" title="Worked out from the site\'s tariff" '); } if (!r && m[0] === 'resources.energyMWh') { var ec = energyCalc(R, mo.p, x.id); if (ec != null) c = c.replace('<input ', '<input placeholder="' + nf(ec, 2) + '" '); } return c; }).join('') + '<td class="r">' + yr(vals) + '</td></tr>'; });
    return out + helpRow;
  }
  // 🏢🚗 the register of sites and vehicles: typed once, then each gets its own row in the months
  function sitesModal(gid) {
    var A = V.A, vt = A.vault || {}, S = (vt.sites || []).filter(function (x) { return !x.retired; }).map(function (x) { return Object.assign({}, x); }), Vh = (vt.vehicles || []).filter(function (x) { return !x.retired; }).map(function (x) { return Object.assign({}, x); }), withVeh = gid === 'fuels' || Vh.length > 0;
    // 🗺 Country: type three letters to find it; State or region: a list of that country's states once the country is chosen
    var CTY = A.countries || [], isoOf = function (n) { n = String(n || '').trim().toLowerCase(); var c = CTY.filter(function (x) { return x[0].toLowerCase() === n || x[1].toLowerCase() === n; })[0]; return c ? c[1] : ''; };
    var nameOfCty = function (n) { var iso = isoOf(n); return iso ? CTY.filter(function (x) { return x[1] === iso; })[0][0] : String(n || ''); };
    var ctySel = function (at, v) { var cur = nameOfCty(v); return '<select ' + at + ' data-k="country" data-search="a country"><option value="">Country…</option>' + CTY.map(function (c) { return '<option' + (c[0] === cur ? ' selected' : '') + '>' + esc(c[0]) + '</option>'; }).join('') + (cur && !isoOf(cur) ? '<option selected>' + esc(cur) + '</option>' : '') + '</select>'; };
    var normSt = function (cty, v) { var iso = isoOf(cty), L = (A.states || {})[iso], ab = ((A.stateAbbr || {})[iso] || {})[String(v || '').trim().toUpperCase()]; if (ab) return ab; if (L && v) { var hit = L.filter(function (st) { return st.toLowerCase() === String(v).trim().toLowerCase(); })[0]; if (hit) return hit; } return v; };
    S.forEach(function (x) { if (x.country) x.country = nameOfCty(x.country); x.state = normSt(x.country, x.state); });
    var stateCtl = function (at, cty, v) { var L = (A.states || {})[isoOf(cty)]; v = normSt(cty, v);
      if (!L) return '<input ' + at + ' data-k="state" maxlength="60" value="' + esc(v || '') + '" placeholder="' + (cty ? 'type the region' : 'choose the country first') + '">';
      var known = L.indexOf(v) >= 0 || !v; return '<select ' + at + ' data-k="state"><option value="">State or region…</option>' + L.map(function (st) { return '<option' + (st === v ? ' selected' : '') + '>' + esc(st) + '</option>'; }).join('') + (known ? '' : '<option selected>' + esc(v) + '</option>') + '</select>'; };
    var CUR = { australia: 'AUD', malaysia: 'MYR', singapore: 'SGD', 'new zealand': 'NZD', indonesia: 'IDR', 'united arab emirates': 'AED', 'saudi arabia': 'SAR', qatar: 'QAR', oman: 'OMR', bahrain: 'BHD', kuwait: 'KWD', india: 'INR', 'united kingdom': 'GBP', 'united states': 'USD', canada: 'CAD', philippines: 'PHP', thailand: 'THB', vietnam: 'VND', 'sri lanka': 'LKR', kenya: 'KES', rwanda: 'RWF', 'papua new guinea': 'PGK', china: 'CNY', japan: 'JPY', germany: 'EUR', france: 'EUR', netherlands: 'EUR', ireland: 'EUR', italy: 'EUR', spain: 'EUR' };
    var curOf = function (c) { return CUR[String(nameOfCty(c) || '').toLowerCase()] || ''; };
    var ENTS = A.orgEntities || [];
    // 🏢 the organisation's countries as sites ("Malaysia operation", "Australia operation"), the ones the register does not have yet
    var orgNew = function () { var seen = {}, out = []; ENTS.forEach(function (x) { var c = nameOfCty(x.country); if (!c || seen[c.toLowerCase()]) return; seen[c.toLowerCase()] = 1;
      if (S.some(function (q) { return nameOfCty(q.country).toLowerCase() === c.toLowerCase(); })) return; out.push({ name: c + ' operation', kind: 'Office', country: c, entity: x.name }); }); return out; };   // the entities listed in the organisation (ESG report › Organisation): picking one fills its country
    var opt = function (L, v) { return L.map(function (o) { var val = Array.isArray(o) ? o[0] : o; return '<option' + (val === v ? ' selected' : '') + '>' + esc(val) + '</option>'; }).join(''); };
    function draw() {
      var F = function (lab, ctl, cls) { return '<label class="sv-rf' + (cls ? ' ' + cls : '') + '"><span>' + lab + '</span>' + ctl + '</label>'; };
      var sh = '<div class="sv-rlist">' + (S.length ? '' : '<p class="muted" style="margin:4px 0">No sites yet.</p>') + S.map(function (x, i) { var at = 'data-s="' + i + '"';
        return '<div class="sv-rcard"><div class="sv-rgrid">' + F('Site name', '<input ' + at + ' data-k="name" maxlength="80" value="' + esc(x.name || '') + '" placeholder="e.g. Sydney office">', 'w2') + F('Type', '<select ' + at + ' data-k="kind">' + opt(A.siteKinds || [], x.kind) + '</select>') + F('Country', ctySel(at, x.country)) +
          F('State or region', stateCtl(at, x.country, x.state)) + F('Floor area (m²)', '<input ' + at + ' data-k="area" inputmode="decimal" value="' + (x.area == null ? '' : x.area) + '">') + F('Electricity meter no. (optional)', '<input ' + at + ' data-k="meter" maxlength="60" value="' + esc(x.meter || '') + '" placeholder="from the bill, e.g. NMI" title="The meter or account number on the site\'s electricity bill (in Australia the 10-character NMI). Optional: it lets imports and bills match this site.">') + F('Currency', '<input ' + at + ' data-k="currency" maxlength="3" value="' + esc(x.currency || curOf(x.country)) + '" placeholder="' + esc(curOf(x.country) || 'e.g. AUD') + '" style="text-transform:uppercase">') + F('Rate per kWh (optional)', '<input ' + at + ' data-k="rate" inputmode="decimal" value="' + (x.rate == null ? '' : x.rate) + '" placeholder="e.g. 0.2721">') + F('Supply charge a day (optional)', '<input ' + at + ' data-k="supply" inputmode="decimal" value="' + (x.supply == null ? '' : x.supply) + '" placeholder="e.g. 1.45">') +
          F('Solar panels (kW, optional)', '<input ' + at + ' data-k="solarKw" inputmode="decimal" value="' + (x.solarKw == null ? '' : x.solarKw) + '" placeholder="e.g. 6.6" title="The size of the site\'s own solar system. Optional: it caps the simulated solar used on site at what the panels can make each month.">') + F('Daylight share of use (%)', '<input ' + at + ' data-k="dayShare" inputmode="decimal" value="' + (x.dayShare == null ? '' : x.dayShare) + '" placeholder="' + (x.kind === 'Residential or accommodation' ? '40' : '60') + '" title="How much of the site\'s electricity is used in daylight, when the panels run. Blank: 40% for homes, 60% for offices and other workplaces.">') + F('Solar feed-in (per kWh)', '<input ' + at + ' data-k="fit" inputmode="decimal" value="' + (x.fit == null ? '' : x.fit) + '" placeholder="e.g. 0.05" title="What the retailer pays for each kWh of solar exported. It is taken off the estimated cost.">') + F('Tariff note', '<input ' + at + ' data-k="tariffNote" maxlength="200" value="' + esc(x.tariffNote || '') + '" placeholder="from the bill, or the published tariff">') + (nameOfCty(x.country) === 'Malaysia' ? '<div class="sv-rf w2 sv-preset"><button type="button" class="btn btn-sm" data-tnb="' + i + '" title="TNB tariff from 1 July 2025 (RP4): generation 27.03 + capacity 4.55 + network 12.85 sen/kWh for up to 1,500 kWh a month (37.03 generation above), retail charge RM10 a month (waived for homes at 600 kWh and below); the AFA fuel adjustment changes each month (+3.67 sen/kWh in September 2026)">⚡ Use the TNB tariff (44.43 sen/kWh)</button></div>' : '') +
          F('Legal entity', '<input ' + at + ' data-k="entity" maxlength="120" list="svEnts" value="' + esc(x.entity || '') + '" placeholder="' + (ENTS.length ? 'pick from your organisation, or type' : 'if not the main company') + '">') +
          '</div><button type="button" class="sv-rx" data-sdel="' + i + '" title="Remove (a site with figures is kept as retired)" aria-label="Remove this site">✕</button></div>'; }).join('') + '</div><button type="button" class="btn btn-sm" id="srAddS">＋ Add a site</button>' + (orgNew().length ? ' <button type="button" class="btn btn-sm" id="srOrg" title="One site for each country in your organisation (ESG report › Organisation), named after it">🏢 Add ' + orgNew().map(function (x) { return esc(x.name); }).join(', ') + '</button>' : '');
      sh += '<datalist id="svEnts">' + ENTS.map(function (x) { return '<option value="' + esc(x.name) + '">' + esc(x.country || '') + '</option>'; }).join('') + '</datalist>';
      var vh = !withVeh ? '' : '<h3 class="sv-rh">🚗 Vehicles, plant and generators</h3><p class="muted" style="font-size:12.5px;margin:0 0 8px">Each one gets a row under its own fuel (a diesel ute under Diesel). For a fuel card, only its last four digits are kept.</p><div class="sv-rlist">' + (Vh.length ? '' : '<p class="muted" style="margin:4px 0">No vehicles yet.</p>') +
        Vh.map(function (x, i) { var at = 'data-v="' + i + '"';
          return '<div class="sv-rcard"><div class="sv-rgrid">' + F('Name', '<input ' + at + ' data-k="name" maxlength="80" value="' + esc(x.name || '') + '" placeholder="e.g. Hilux 1">', 'w2') + F('Registration', '<input ' + at + ' data-k="rego" maxlength="20" value="' + esc(x.rego || '') + '">') + F('Type', '<select ' + at + ' data-k="kind">' + opt(A.vehKinds || [], x.kind) + '</select>') +
            F('Fuel', '<select ' + at + ' data-k="fuel">' + opt(A.vehFuels || [], x.fuel) + '</select>') + F('Owned', '<select ' + at + ' data-k="own">' + opt(['Owned', 'Leased', 'Hired'], x.own) + '</select>') + F('Fuel card (last 4)', '<input ' + at + ' data-k="card4" maxlength="4" inputmode="numeric" pattern="[0-9]*" value="' + esc(x.card4 || '') + '" placeholder="1234">') + F('Card provider', '<input ' + at + ' data-k="cardCo" maxlength="40" value="' + esc(x.cardCo || '') + '" placeholder="e.g. Shell, BP">') +
            F('Base site', '<select ' + at + ' data-k="site"><option value="">–</option>' + S.filter(function (q) { return q.id; }).map(function (q) { return '<option value="' + esc(q.id) + '"' + (q.id === x.site ? ' selected' : '') + '>' + esc(q.name) + '</option>'; }).join('') + '</select>') +
            '</div><button type="button" class="sv-rx" data-vdel="' + i + '" title="Remove (a vehicle with figures is kept as retired)" aria-label="Remove this vehicle">✕</button></div>'; }).join('') + '</div><button type="button" class="btn btn-sm" id="srAddV">＋ Add a vehicle</button>';
      M.modal('<h2>🏢 ' + (withVeh ? 'Sites and vehicles' : 'Sites') + '</h2><p class="muted" style="margin:4px 0 10px">Optional. Add the sites (and vehicles) you have figures for; anything else stays in <b>Not allocated</b>. Country and state give energy by entity and facility (for example for NGER in Australia).</p><div class="sv-regw">' + sh + vh + '</div>' +
        '<div class="actions" style="justify-content:flex-end"><button class="btn" data-close type="button">Cancel</button><button class="btn btn-gold" id="srSave" type="button">Save</button></div>');
      var md = document.getElementById('modal') || document;
      md.querySelectorAll('[data-s]').forEach(function (el) { el.onchange = el.oninput = function () { var i = +el.getAttribute('data-s'), k = el.getAttribute('data-k'); S[i][k] = el.value;
        if (k === 'country') { var L2 = (A.states || {})[isoOf(el.value)]; if (L2 && L2.indexOf(S[i].state) < 0) S[i].state = ''; var sf = md.querySelector('[data-s="' + i + '"][data-k="state"]'); if (sf) { var wrap = document.createElement('div'); wrap.innerHTML = stateCtl('data-s="' + i + '"', el.value, S[i].state); var nf = wrap.firstChild; sf.parentNode.replaceChild(nf, sf); nf.onchange = nf.oninput = function () { S[i].state = nf.value; }; } }
        if (k === 'entity') { var en = ENTS.filter(function (x) { return x.name.toLowerCase() === el.value.trim().toLowerCase(); })[0], c = md.querySelector('[data-s="' + i + '"][data-k="country"]'); if (en && en.country && c && !String(c.value || '').trim()) { c.value = nameOfCty(en.country); S[i].country = c.value; c.dispatchEvent(new Event('change', { bubbles: true })); } } }; });
      md.querySelectorAll('[data-v]').forEach(function (el) { el.onchange = el.oninput = function () { Vh[+el.getAttribute('data-v')][el.getAttribute('data-k')] = el.value; }; });
      md.querySelectorAll('[data-sdel]').forEach(function (el) { el.onclick = function () { S.splice(+el.getAttribute('data-sdel'), 1); draw(); }; });
      md.querySelectorAll('[data-vdel]').forEach(function (el) { el.onclick = function () { Vh.splice(+el.getAttribute('data-vdel'), 1); draw(); }; });
      md.querySelectorAll('[data-tnb]').forEach(function (b) { b.onclick = function () { var i = +b.getAttribute('data-tnb'); S[i].rate = 0.4443; S[i].supply = 0.33; S[i].fit = 0; S[i].currency = 'MYR'; S[i].tariffNote = 'TNB tariff from 1 Jul 2025: 44.43 sen/kWh up to 1,500 kWh a month (54.43 above), RM10 a month retail charge (about 0.33 a day); AFA changes monthly (+3.67 sen/kWh in Sep 2026). Check against the bill.'; draw(); }; });
      if (M.$('#srOrg')) M.$('#srOrg').onclick = function () { orgNew().forEach(function (x) { S.push(x); }); draw(); };
      M.$('#srAddS').onclick = function () { S.push({ name: '', kind: 'Office', country: nameOfCty((ENTS[0] || {}).country || '') }); draw(); };
      if (M.$('#srAddV')) M.$('#srAddV').onclick = function () { Vh.push({ name: '', kind: 'Car', fuel: 'Diesel', own: 'Owned' }); draw(); };
      M.$('#srSave').onclick = function () { var b0 = this; b0.disabled = true; var body0 = { key: V.key, sites: S.filter(function (x) { return String(x.name || '').trim(); }) }; if (withVeh) body0.vehicles = Vh.filter(function (x) { return String(x.name || x.rego || '').trim(); });
        flush(); api('esgVaultSetup', body0).then(function (r) { V.A.vault = r.vault; M.closeModal(); toast('🏢 Saved: ' + activeSites().length + ' site' + (activeSites().length === 1 ? '' : 's') + (withVeh ? ', ' + activeVeh().length + ' vehicle' + (activeVeh().length === 1 ? '' : 's') : '')); body(); }).catch(function (e) { b0.disabled = false; fail(e); }); };
    }
    draw();
  }
  // ⬇ this tab as a CSV for Excel: every measure and month (and site, with the detail on), filled where there is data, in the layout the import reads back
  function csvTab() {
    var A = V.A, R = (A.vault && A.vault.records) || [], months = fyMonths(V.fy, A.fyStart), G = detailGroup(), on = G && detailOn(G.id), vt = A.vault || {};
    var nameOf = function (id) { var o = (vt.sites || []).concat(vt.vehicles || []).filter(function (x) { return x.id === id; })[0]; return o ? (o.rego && o.name ? o.name : o.rego || o.name) : ''; };
    var q = function (t) { t = String(t == null ? '' : t); return /[",\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };
    var lines = [['Month', 'Measure', 'Value', 'Unit', 'Site'].join(',')];
    A.metrics.filter(function (m) { return m[4] === V.cat; }).forEach(function (m) {
      var sites = [''];
      if (on && G.metrics.indexOf(m[0]) >= 0) { sites = sites.concat(activeSites().map(function (x) { return x.id; })); if ((G.vehicles || []).indexOf(m[0]) >= 0) sites = sites.concat(activeVeh().filter(function (x) { return fuelM(x.fuel) === m[0]; }).map(function (x) { return x.id; })); }
      R.forEach(function (r) { if (r.metric === m[0] && r.site && sites.indexOf(r.site) < 0) sites.push(r.site); });
      sites.forEach(function (sid) { months.forEach(function (mo) { var r = R.filter(function (x) { return x.metric === m[0] && x.period === mo.p && (x.site || '') === sid; })[0]; lines.push([mo.p, q(m[1]), r ? r.value : '', q(m[2]), q(sid ? nameOf(sid) : '')].join(',')); }); });
    });
    var blob = new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }), a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = (V.A.name || 'vault').replace(/[^\w-]+/g, '_') + '_' + V.cat.replace(/\W+/g, '_') + '_' + fyLabel(V.fy) + '.csv'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    toast('⬇ ' + V.cat + ' for ' + fyLabel(V.fy) + ': fill the Value column in Excel, then 📥 Import it back');
  }
  function dataTab() {
    var A = V.A, R = (A.vault && A.vault.records) || [], fy = V.fy, months = fyMonths(fy, A.fyStart), cats = [], byKey = {};
    A.metrics.forEach(function (m) { if (cats.indexOf(m[4]) < 0) cats.push(m[4]); });
    R.forEach(function (r) { byKey[r.metric + '|' + r.period + '|' + (r.site || '')] = r; });
    var G = detailGroup(), on = G && detailOn(G.id), vault = A.vault || {};
    var years = {}; R.forEach(function (r) { var y = Number(r.period.slice(0, 4)), mm = Number(r.period.slice(5)); years[A.fyStart <= 1 ? y : mm >= A.fyStart ? y + 1 : y] = 1; }); years[curFy(A.fyStart)] = 1; A.rows.forEach(function (r) { years[r.fy] = 1; }); years[fy] = 1;
    var rows = A.metrics.filter(function (m) { return m[4] === V.cat; });
    return '<div class="card"><div class="row" style="gap:8px;flex-wrap:wrap"><label class="sv-fy">Year <select id="svFy">' + Object.keys(years).sort().reverse().map(function (y) { return '<option value="' + y + '"' + (Number(y) === fy ? ' selected' : '') + '>' + esc(fyLabel(y)) + '</option>'; }).join('') + '</select></label>' +
      '<div class="esg-sub" style="margin:0" role="tablist">' + cats.map(function (c) { return '<button type="button" data-cat="' + esc(c) + '" class="' + (c === V.cat ? 'on' : '') + '">' + esc(c) + '</button>'; }).join('') + '</div><span class="sp"></span><div class="sv-tools">' +
      (G ? '<label class="sv-det" title="Optional: type the figures for each ' + (G.id === 'fuels' ? 'site and vehicle' : 'site') + '. Off keeps one figure for the month, as now; nothing is lost when you switch"><input type="checkbox" id="svDet"' + (on ? ' checked' : '') + '> 🏢 Detail ' + esc(G.label) + '</label>' + (on ? '<button class="btn btn-sm" type="button" id="svSites">' + (G.id === 'fuels' ? '🏢🚗 Sites and vehicles' : '🏢 Sites') + ' (' + activeSites().length + (G.id === 'fuels' ? ' · ' + activeVeh().length : '') + ')</button>' : '') : '') + '<button class="btn btn-sm" type="button" id="svCsv" title="This tab as a CSV for Excel, in the layout the import reads back (Month, Measure, Value, Unit, Site)">⬇ Excel (CSV)</button>' +
      '<button class="btn btn-sm" type="button" id="svBills" title="Spread the electricity bills from the ESG reports over the months they cover">⚡ Months from the bills</button><button class="btn btn-sm" type="button" id="svImp">📥 Import (CSV, Excel, Diligent, API)</button></div></div>' +
      '<p class="muted" style="font-size:12.5px;margin:8px 0 10px">' + (on ? 'Detail ' + esc(G.label) + ' is on: type each ' + (G.id === 'fuels' ? 'site\'s or vehicle\'s' : 'site\'s') + ' figure; anything you cannot split goes in <b>Not allocated</b>. The bold row is the month\'s total. ' : '') + 'Type a value in a month as it comes in (it saves by itself). You can paste a block copied from Excel, and Enter or the arrow keys move between cells. A blank month means no data yet: the dot shows what has been gathered. The year column adds the months up (workforce is averaged). Press <b>?</b> beside a measure for what it means.</p>' +
      '<div class="tbl-wrap"><table class="tbl sv-grid"><thead><tr><th>Measure</th>' + months.map(function (m) { return '<th class="r">' + esc(m.l) + '</th>'; }).join('') + '<th class="r">' + esc(fyLabel(fy)) + '</th></tr></thead><tbody>' +
      rows.map(function (m) { return metricRows(m, months, byKey, R, on, vault); }).join('') + '</tbody></table></div>' +
      '<div class="sv-foot"><div class="esg-leg" style="justify-content:flex-start;margin:0"><span class="sv-src manual">Typed in</span><span class="sv-src bill">From a bill</span><span class="sv-src import">Imported</span><span class="sv-src simulated" title="Solar used on site, simulated from the daily grid use when the bill shows only the solar exported">Simulated</span></div><button class="btn btn-sm btn-gold" type="button" id="svAsk" title="Champ explains what each measure on this tab means and checks the figures">✨ Ask Champ about this tab</button></div></div>';
  }
  // edits wait a moment, then save: each edit carries its own vault, so nothing typed in one organisation can be saved into another
  var pend = {}, timer = 0, seq = 0, chain = Promise.resolve();   // saves go one after another, so the newest edit is always the one stored
  function queue(m, p, v, site) { site = site || ''; var k = V.key + '|' + m + '|' + p + '|' + site; pend[k] = { key: V.key, metric: m, period: p, site: site, value: v === '' ? null : v, source: 'Manual', n: ++seq }; say('Editing…'); clearTimeout(timer); timer = setTimeout(flush, 700); }
  function flush() {
    clearTimeout(timer); var keys = Object.keys(pend); if (!keys.length) return Promise.resolve();
    var by = {}; keys.forEach(function (k) { var x = pend[k]; (by[x.key] = by[x.key] || []).push(x); }); pend = {}; say('Saving…');
    var job = chain.then(function () { return Promise.all(Object.keys(by).map(function (vk) { var set = by[vk];
      return api('esgVaultSave', { key: vk, set: set.map(function (x) { return { metric: x.metric, period: x.period, site: x.site || '', value: x.value, source: x.source }; }) }).catch(function (e) {
        set.forEach(function (x) { var k = vk + '|' + x.metric + '|' + x.period + '|' + (x.site || ''); if (!pend[k]) pend[k] = x; });   // keep a failed edit only if nothing newer was typed in that cell
        throw e; }); })); }); chain = job.catch(function () {});
    return job
      .then(function () { say('✓ Saved'); return load(); }).then(function () { var y = scrollY; if (V.tab === 'data') { var a0 = document.activeElement, f = a0 && a0.getAttribute && [a0.getAttribute('data-m'), a0.getAttribute('data-p'), a0.getAttribute('data-site') || '']; var T0 = $('.pkpis'); if (T0) T0.innerHTML = tiles(); var grid = $('#svBody'); grid.innerHTML = dataTab(); wire(grid); scrollTo(0, y); if (f && f[0]) { var el = document.querySelector('[data-m="' + f[0] + '"][data-p="' + f[1] + '"]' + (f[2] ? '[data-site="' + f[2] + '"]' : ':not([data-site])')); if (el) el.focus(); } } })
      .catch(function (e) { say('⚠ Not saved'); fail(e); });
  }
  window.addEventListener('hashchange', function () { if (Object.keys(pend).length) flush(); });

  // a number from a cell, or null for a blank, N/A, - or any text without a number (never a false zero)
  var numOf = function (v) { var t = String(v == null ? '' : v).trim().replace(/[,\s$€£%]/g, ''); return /^-?(\d+\.?\d*|\.\d+)(e-?\d+)?$/i.test(t) && isFinite(Number(t)) ? Number(t) : null; };
  // 📥 figures from another system: a CSV or Excel sheet in any common layout (long: Month · Measure · Value · Unit · Site; or wide: a Month column
  //    and one column per measure), months, quarters or years, an ESG platform's export (such as Diligent). The server matches the names, converts
  //    the units, spreads quarters and years over their months and adds up sites (vault-import.mjs); names it does not know are matched here once
  //    and remembered for this vault.
  var cellTxt = function (v) { return v instanceof Date ? v.toISOString().slice(0, 10) : v == null ? '' : typeof v === 'object' ? (v.text || v.result || '') : v; };
  function rowsOf(sheet) {
    var norm = function (t) { return String(cellTxt(t)).toLowerCase().replace(/\(.*?\)|\[.*?\]/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim(); };
    var hi = 0; while (hi < Math.min(sheet.length, 15) && (sheet[hi] || []).filter(function (c) { return String(cellTxt(c)).trim(); }).length < 2) hi++;   // the first row with two headings
    var H = (sheet[hi] || []).map(cellTxt), h = H.map(norm), find = function (re) { return h.findIndex(function (x) { return re.test(x); }); };
    var pc = find(/^(month|period|reporting period|date|year|quarter|fiscal|fy|time)/), nc = find(/^(measure|metric|indicator|kpi|data point|datapoint|item|name|field|description|parameter|category)/),
      vc = find(/^(value|amount|quantity|qty|data value|result|total|reported value|actual)/), uc = find(/^(unit|uom|units|unit of measure)/), sc = find(/^(site|facility|location|entity|business unit|plant|meter|account)/);
    if (pc < 0) throw new Error('No column for the period found (Month, Period, Date, Year or Quarter).');
    var out = [];
    sheet.slice(hi + 1).forEach(function (r, ri) { r = r || []; var p = cellTxt(r[pc]), row = hi + ri + 2; if (String(p).trim() === '') return;   // row: as numbered in the spreadsheet
      if (nc >= 0 && vc >= 0) { out.push({ row: row, period: p, name: cellTxt(r[nc]), value: cellTxt(r[vc]), unit: uc >= 0 ? cellTxt(r[uc]) : '', site: sc >= 0 ? cellTxt(r[sc]) : '' }); return; }
      H.forEach(function (head, c) { if (c === pc || c === uc || c === sc || !String(head).trim()) return; var v = cellTxt(r[c]); if (String(v).trim() === '') return;
        var um = String(head).match(/\(([^)]+)\)|\[([^\]]+)\]/); out.push({ row: row, period: p, name: head, value: v, unit: um ? (um[1] || um[2]) : '', site: sc >= 0 ? cellTxt(r[sc]) : '' }); }); });
    return { rows: out, layout: nc >= 0 && vc >= 0 ? 'long' : 'wide' };
  }
  function importSheet() {
    var tpl = 'Month,Measure,Value,Unit,Site\n2026-01,Electricity consumption,12500,kWh,Head office\n2026-01,Diesel,800,L,Fleet\n2026-Q1,Water withdrawal,1.2,ML,Head office\nFY2026,Revenue,48,M,\n';
    M.modal('<h2>📥 Import data</h2><p class="muted" style="margin:4px 0 10px">From a CSV or Excel sheet, or an export from another ESG system (Diligent, Workiva, Sphera, a spreadsheet of your own). Any of these layouts works: one row per value (<b>Month</b>, <b>Measure</b>, <b>Value</b>, and <b>Unit</b> and <b>Site</b> if you have them), or a Month column with one column per measure. Months, quarters (2026-Q1) and years (FY2026) are all fine: a quarter or year is spread over its months. Units are converted (kWh to MWh, kL to L, ML to m³, kg to t), and rows for the same month (sites, meters) are added up.</p>' +
      '<div class="esg-imp-drop"><button class="btn btn-gold" type="button" id="siPick">Choose a file</button><input type="file" id="siFile" accept=".csv,.tsv,.txt,.xlsx" hidden><span class="muted" id="siName"></span><a class="btn btn-sm" download="vault-import-template.csv" href="data:text/csv;charset=utf-8,' + encodeURIComponent(tpl) + '">⬇ Template</a><button class="btn btn-sm" type="button" id="siApi">🔑 API access</button></div><div id="siBody"></div>' +
      '<div class="actions" style="justify-content:flex-end"><button class="btn" data-close type="button">Close</button><button class="btn btn-gold" id="siGo" type="button" hidden>Import</button></div>');
    var rows = [], fname = '', map = {}, last = null, vk = V.key, seq = 0;
    $('#siApi').onclick = apiAccess;
    $('#siPick').onclick = function () { $('#siFile').click(); };
    var opts = function () { return '<option value="">Leave out</option>' + V.A.metrics.map(function (m) { return '<option value="' + esc(m[0]) + '">' + esc(m[1]) + (m[2] ? ' (' + esc(m[2]) + ')' : '') + '</option>'; }).join(''); };
    function preview() { var my = ++seq; $('#siGo').hidden = true; $('#siBody').innerHTML = '<p class="muted" style="margin:12px 0">Checking ' + rows.length + ' rows…</p>';
      api('esgVaultImport', { key: vk, rows: rows, map: map, dry: true }).then(function (r) { if (my !== seq) return; last = r;
        var months = r.set.map(function (x) { return x.period; }).filter(function (v, i, a) { return a.indexOf(v) === i; });
        $('#siBody').innerHTML = (r.unmatched.length ? '<div class="card" style="margin:12px 0;padding:10px 12px"><b>' + r.unmatched.length + ' name' + (r.unmatched.length === 1 ? '' : 's') + ' to match</b> <span class="muted" style="font-size:12.5px">Choose the vault measure each one is, or leave it out. Your choices are remembered for this vault.</span>' +
            '<table class="tbl" style="margin-top:6px"><tbody>' + r.unmatched.map(function (u) { return '<tr><td>' + esc(u.name) + (u.unit ? ' <span class="muted">(' + esc(u.unit) + ')</span>' : '') + ' <span class="muted">· ' + u.n + ' row' + (u.n === 1 ? '' : 's') + '</span></td><td><select data-map="' + esc(u.key) + '" aria-label="Vault measure for ' + esc(u.name) + '">' + opts() + '</select></td></tr>'; }).join('') + '</tbody></table></div>' : '') +
          (r.heldN ? '<details style="margin:8px 0"><summary>' + r.heldN + ' row' + (r.heldN === 1 ? '' : 's') + ' held back</summary><ul class="muted" style="font-size:12.5px">' + r.held.slice(0, 40).map(function (x) { return '<li>Row ' + x.row + ' (' + esc(x.name) + '): ' + esc(x.why) + '</li>'; }).join('') + '</ul></details>' : '') +
          (r.set.length ? '<p style="margin:12px 0 6px"><b>' + r.set.length + ' monthly values</b> ready, ' + months.length + ' months, from ' + rows.length + ' rows.</p>' +
            '<div class="row" style="gap:16px;flex-wrap:wrap;margin-bottom:8px"><label><input type="radio" name="siMode" value="replace" checked> Replace what is in those months</label><label><input type="radio" name="siMode" value="add"> Add onto it (another site or system)</label></div>' +
            '<div class="tbl-wrap" style="max-height:34vh;overflow:auto"><table class="tbl esg-tbl"><thead><tr><th>Month</th><th>Measure</th><th class="r">Value</th></tr></thead><tbody>' + r.set.slice(0, 300).map(function (x) { return '<tr><td>' + esc(x.period) + '</td><td>' + esc(x.label) + '</td><td class="r">' + nf(x.value, 3) + ' ' + esc(x.unit) + (x.n > 1 ? ' <small class="muted">(' + x.n + ' rows)</small>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div>'
            : '<div class="esg-gaps" style="margin:12px 0">Nothing to import yet' + (r.unmatched.length ? ': match the names above.' : '.') + '</div>');
        document.querySelectorAll('[data-map]').forEach(function (s) { s.value = map[s.getAttribute('data-map')] || ''; s.onchange = function () { map[s.getAttribute('data-map')] = s.value; preview(); }; });
        $('#siGo').hidden = !r.set.length; $('#siGo').textContent = 'Import ' + r.set.length + ' values';
      }).catch(function (e) { if (my === seq) $('#siBody').innerHTML = '<div class="esg-gaps" style="margin:12px 0">' + esc(e.message) + '</div>'; }); }
    var pick = 0;   // each file chosen gets a number: a slow read of an earlier file changes nothing
    $('#siFile').onchange = function () { var f = this.files[0]; if (!f) return; var mine = ++pick; fname = f.name; $('#siName').textContent = f.name; map = {};
      (M.esgReadSheet ? M.esgReadSheet(f) : Promise.reject(new Error('Open an ESG report once to load the sheet reader, then try again.'))).then(function (sheet) { if (mine !== pick) return; var x = rowsOf(sheet); rows = x.rows; if (!rows.length) throw new Error('No rows with a period and a value were found.'); if (rows.length > 20000) throw new Error('This file has ' + rows.length + ' rows: split it into files of up to 20,000.'); preview(); })
        .catch(function (e) { if (mine !== pick) return; rows = []; last = null; seq++; $('#siGo').hidden = true; $('#siBody').innerHTML = '<div class="esg-gaps" style="margin:12px 0">' + esc(e.message) + '</div>'; }); };   // a file that fails leaves nothing of the one before
    $('#siGo').onclick = function () { var b = this, mode = (document.querySelector('[name="siMode"]:checked') || {}).value || 'replace'; b.disabled = true;
      api('esgVaultImport', { key: vk, rows: rows, map: map, mode: mode, file: fname, saveMap: true }).then(function (r) { var m = document.getElementById('modal'); if (M.closeModal) M.closeModal(); else if (m && m.close) m.close(); toast('Imported ' + r.saved + ' monthly values (' + r.months + ' months) from ' + fname); return V.key === vk ? load(vk) : null; }).then(function () { if (V.key === vk) draw(); }).catch(function (e) { b.disabled = false; fail(e); }); };
  }
  // 🔑 another system sends figures straight in: a key per system, shown once (vault-api.mjs)
  function apiAccess() {
    var vk = V.key, url = location.origin + '/.netlify/functions/vault-api';
    var show = function (secret) {
      api('esgVaultKeys', { key: vk }).then(function (r) {
        M.modal('<h2>🔑 API access</h2><p class="muted" style="margin:4px 0 10px">Another system (your ERP, energy platform, Diligent, a meter feed) can send monthly figures straight into this vault. Give each system its own key: you can remove one at any time.</p>' +
          (secret ? '<div class="card" style="padding:10px 12px;margin-bottom:10px;border-color:#e0b100"><b>Your new key</b> <span class="muted">(shown only now: copy it into the other system)</span><input readonly id="kvS" value="' + esc(secret) + '" style="width:100%;margin-top:6px;font-family:monospace" aria-label="The new API key"><button class="btn btn-sm" type="button" id="kvC" style="margin-top:6px">Copy</button></div>' : '') +
          '<table class="tbl"><thead><tr><th>Key</th><th>Made</th><th>Last used</th><th></th></tr></thead><tbody>' + (r.keys.length ? r.keys.map(function (k) { return '<tr><td><b>' + esc(k.label) + '</b> <span class="muted">…' + esc(k.hint || '') + '</span></td><td>' + new Date(k.created).toLocaleDateString('en-GB') + '</td><td>' + (k.last ? new Date(k.last).toLocaleString('en-GB') : 'Not yet') + '</td><td class="right"><button class="btn btn-sm" type="button" data-kdel="' + esc(k.id) + '">Remove</button></td></tr>'; }).join('') : '<tr><td colspan="4" class="muted">No keys yet.</td></tr>') + '</tbody></table>' +
          '<div class="row" style="gap:8px;margin:10px 0"><input id="kvL" maxlength="60" placeholder="Which system? e.g. Diligent, SAP, energy platform" style="flex:1" aria-label="Name for the new key"><button class="btn btn-gold" type="button" id="kvN">＋ Make a key</button></div>' +
          '<details><summary>How the other system sends figures</summary><pre style="white-space:pre-wrap;font-size:12px;background:#f6f6f4;padding:10px;border-radius:8px">POST ' + esc(url) + '\nAuthorization: Bearer &lt;key&gt;\nContent-Type: application/json\n\n{ "mode": "replace",\n  "records": [\n    { "period": "2026-03", "metric": "Electricity consumption", "value": 12500, "unit": "kWh" },\n    { "period": "2026-Q1", "metric": "carbon.diesel", "value": 2400, "unit": "L" }\n  ] }\n\nGET the same address (with the key) lists the measures and their units.\n"mode": "add" adds onto what is there; "dry": true checks without saving.</pre></details>' +
          '<div class="actions" style="justify-content:flex-end"><button class="btn" data-close type="button">Close</button></div>');
        var c = $('#kvC'); if (c) c.onclick = function () { var i = $('#kvS'); i.select(); (navigator.clipboard ? navigator.clipboard.writeText(secret) : Promise.reject()).then(function () { toast('Key copied'); }, function () { document.execCommand('copy'); toast('Key copied'); }); };
        $('#kvN').onclick = function () { var b = this; b.disabled = true; api('esgVaultKeyNew', { key: vk, label: $('#kvL').value }).then(function (k) { show(k.secret); }).catch(function (e) { b.disabled = false; fail(e); }); };
        document.querySelectorAll('[data-kdel]').forEach(function (b) { b.onclick = function () { M.confirmBox('Remove this key?', 'The system using it can no longer send figures.', 'Remove', true).then(function (ok) { if (ok) api('esgVaultKeyDel', { key: vk, id: b.getAttribute('data-kdel') }).then(function () { show(); }).catch(fail); }); }; });
      }).catch(fail);
    };
    show();
  }

  /* ---------- 📎 evidence by year and month ---------- */
  function evidenceTab() {
    var A = V.A, D = ((A.vault && A.vault.docs) || []).slice(), F = {}; A.folders.forEach(function (f) { F[f[0]] = f[1]; });
    var q = V.q.toLowerCase(), L = D.filter(function (d) { return (!V.folder || d.folder === V.folder) && (!q || (d.name + ' ' + d.note + ' ' + d.period + ' ' + (F[d.folder] || '') + ' ' + (d.tags || []).join(' ')).toLowerCase().indexOf(q) >= 0); }).sort(function (a, b) { return b.period.localeCompare(a.period) || b.at - a.at; });
    var groups = {}; L.forEach(function (d) { var y = Number(d.period.slice(0, 4)), mm = Number(d.period.slice(5)), fy = A.fyStart <= 1 ? y : mm >= A.fyStart ? y + 1 : y; ((groups[fy] = groups[fy] || {})[d.period] = groups[fy][d.period] || []).push(d); });
    var ic = function (n) { n = (n || '').toLowerCase(); return /\.pdf$/.test(n) ? '📕' : /\.docx?$/.test(n) ? '📘' : /\.(xlsx?|csv)$/.test(n) ? '📗' : /\.(png|jpe?g|gif|webp|heic)$/.test(n) ? '🖼' : '📄'; };
    return '<div class="card"><div class="row" style="gap:8px;flex-wrap:wrap"><div class="vl-search" style="flex:1;min-width:220px"><span>🔎</span><input id="svQ" type="search" placeholder="Search: a file name, a month, a tag such as the company or FY2026…" value="' + esc(V.q) + '"></div><button class="btn btn-gold" type="button" id="svUp">⬆ File evidence</button></div>' +
      '<div class="vl-f" style="margin-top:10px"><button type="button" class="vl-chip' + (!V.folder ? ' on' : '') + '" data-fo="">All <b>' + D.length + '</b></button>' + A.folders.map(function (f) { var n = D.filter(function (d) { return d.folder === f[0]; }).length; return '<button type="button" class="vl-chip' + (V.folder === f[0] ? ' on' : '') + '" data-fo="' + f[0] + '">' + esc(f[1]) + ' <b>' + n + '</b></button>'; }).join('') + '</div></div>' +
      (L.length ? Object.keys(groups).sort().reverse().map(function (fy) { return '<details class="card sv-year" open><summary><b>' + esc(fyLabel(fy)) + '</b> <span class="muted">' + Object.keys(groups[fy]).reduce(function (a, p) { return a + groups[fy][p].length; }, 0) + ' files</span></summary>' +
          Object.keys(groups[fy]).sort().reverse().map(function (p) { var dd = new Date(p + '-01T00:00:00'); return '<div class="sv-month"><h4>' + esc(MON[dd.getMonth()] + ' ' + dd.getFullYear()) + '</h4>' + groups[fy][p].map(function (d) { return '<div class="vl-r"><span class="vl-ic">' + ic(d.name) + '</span><div class="vl-m"><div class="vl-n"><b>' + esc(d.name) + '</b><span class="vl-tag">' + esc(F[d.folder] || d.folder) + '</span>' + (d.tags || []).map(function (t) { return '<span class="vl-tag sv-tag">' + esc(t) + '</span>'; }).join('') + (d.auto ? '<span class="vl-tag ch">Champ</span>' : '') + '</div><div class="vl-s">' + esc(d.by || '') + ' · filed ' + esc(when(d.at)) + (d.size ? ' · ' + size(d.size) : '') + (d.note ? ' · ' + esc(d.note) : '') + '</div></div><div class="vl-a"><button class="btn btn-sm btn-gold" type="button" data-open="' + esc(d.id) + '">Open</button><button class="btn btn-sm" type="button" data-del="' + esc(d.id) + '" title="Delete">🗑</button></div></div>'; }).join('') + '</div>'; }).join('') + '</details>'; }).join('')
        : '<div class="card vl-empty"><b>📂</b><h3>' + (q || V.folder ? 'Nothing matches' : 'No evidence filed yet') + '</h3><p class="muted">File the bills, invoices, meter reads, safety reports and certificates behind the numbers, each under the month it belongs to. Assurance providers ask for them.</p></div>');
  }
  /* ---------- 📄 reading a bill: the PDF's own text, or OCR for scans and photos (Tesseract, in the browser), then the AI picks out the quantities ---------- */
  var load1 = function (src, test) { return test() ? Promise.resolve() : new Promise(function (res, rej) { var sc = document.createElement('script'); sc.src = src; sc.onload = res; sc.onerror = function () { rej(new Error('Could not load ' + src)); }; document.head.appendChild(sc); }); };
  var OCR = null;
  function ocrWorker(say) {
    if (OCR) return OCR; var base = new URL('vendor/ocr/', location.href).href;
    OCR = load1('vendor/ocr/tesseract.min.js?v=511', function () { return !!window.Tesseract; }).then(function () { say('Starting the text reader (first time: about 6 MB)…');
      return window.Tesseract.createWorker('eng', 1, { workerPath: base + 'worker.min.js', corePath: base, langPath: base.replace(/\/$/, ''), gzip: true, workerBlobURL: false }); });
    OCR.catch(function () { OCR = null; }); return OCR;
  }
  function ocr(src, say) { return ocrWorker(say).then(function (w) { return w.recognize(src); }).then(function (r) { return (r && r.data && r.data.text) || ''; }); }
  function pdfPages(f) { return load1('vendor/pdf.min.js?v=3111', function () { return !!window.pdfjsLib; }).then(function () { window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js?v=3111'; return f.arrayBuffer(); }).then(function (buf) { return window.pdfjsLib.getDocument({ data: buf }).promise; }); }
  function billText(f, say) {
    var isPdf = /\.pdf$/i.test(f.name) || f.type === 'application/pdf', isImg = /^image\//.test(f.type) || /\.(png|jpe?g|webp|bmp|gif|tiff?)$/i.test(f.name);
    if (isImg) { say('Reading the photo with OCR…'); return ocr(f, say).then(function (t) { return { text: t, ocr: true }; }); }
    if (!isPdf) return Promise.reject(new Error(f.name + ': only PDF bills and photos of bills can be read.'));
    say('Reading the PDF…');
    return pdfPages(f).then(function (doc) {
      var n = Math.min(doc.numPages, 6), out = [], chain = Promise.resolve();
      for (var k = 1; k <= n; k++) (function (k) { chain = chain.then(function () { return doc.getPage(k).then(function (pg) { return pg.getTextContent(); }).then(function (c) { out.push(c.items.map(function (i) { return i.str; }).join(' ')); }); }); })(k);
      return chain.then(function () { var t = out.join('\n'); if (t.replace(/\s/g, '').length >= 80) return { text: t, ocr: false };
        // a scanned bill: draw each page and read it with OCR
        var txt = [], c2 = Promise.resolve();
        for (var j = 1; j <= Math.min(n, 4); j++) (function (j) { c2 = c2.then(function () { say('Scanned bill: reading page ' + j + ' of ' + Math.min(n, 4) + ' with OCR…'); return doc.getPage(j).then(function (pg) { var vp = pg.getViewport({ scale: 2 }), cv = document.createElement('canvas'); cv.width = vp.width; cv.height = vp.height; return pg.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise.then(function () { return ocr(cv, say); }).then(function (t1) { txt.push(t1); }); }); }); })(j);
        return c2.then(function () { return { text: txt.join('\n'), ocr: true }; }); });
    });
  }
  function aiBill(text, file) {
    var id = 'sb' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), t0 = Date.now();
    return fetch('/.netlify/functions/planai-background', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-MBS-Admin': '1' }, body: JSON.stringify({ id: id, mode: 'svBill', text: text, file: file, key: V.key }) })
      .then(function (r) { if (r.status === 401 || r.status === 403) throw new Error('Your session has ended. Sign in again.'); if (r.status !== 202 && !r.ok) throw new Error('Could not start the AI (' + r.status + ')'); })
      .then(function poll() { return new Promise(function (res) { setTimeout(res, 2500); }).then(function () { return api('esgAiStatus', { id: id }); }).then(function (d) { if (d.status === 'done' && d.esg) return d.esg; if (d.status === 'error') throw new Error(d.error || 'The AI could not read the bill'); if (Date.now() - t0 > 240000) throw new Error('Reading the bill is taking too long. Try again.'); return poll(); }); });
  }
  // the bill as read: what goes into which month, for the user to check before it is added
  function billReview(f, r) {
    return new Promise(function (res) {
      var sites = (((V.A || {}).vault || {}).sites || []).filter(function (x) { return !x.retired; }), lines = r.lines || [], mm = {}; (r.months || []).forEach(function (m) { (mm[m.period] = mm[m.period] || {})[m.metric] = m.value; });
      var mets = lines.map(function (l) { return l.metric; }).filter(function (x, i, a) { return a.indexOf(x) === i; }), lab = function (k) { var l = lines.filter(function (x) { return x.metric === k; })[0]; return l ? l.label + ' (' + l.unit + ')' : k; };
      M.modal('<h2>📄 ' + esc(f.name) + '</h2><p class="muted" style="margin:4px 0 10px">' + esc([r.supplier, r.kind].filter(Boolean).join(' · ') || 'Bill') + (r.ocr ? ' · read with OCR, so check the figures' : '') + '</p>' +
        (lines.length ? '<table class="tbl"><thead><tr><th>What</th><th class="r">On the bill</th><th class="r">Into the vault</th><th>Period</th><th>Site or account</th></tr></thead><tbody>' + lines.map(function (l) { return '<tr><td><b>' + esc(l.label) + '</b></td><td class="r">' + nf(l.qty, 3) + ' ' + esc(l.qtyUnit) + '</td><td class="r">' + nf(l.value, 4) + ' ' + esc(l.unit) + '</td><td>' + esc(l.from) + ' to ' + esc(l.to) + '</td><td>' + esc([l.site, l.account].filter(Boolean).join(' · ')) + '</td></tr>'; }).join('') + '</tbody></table>' +
          '<h4 style="margin:14px 0 6px">Spread over the months (by days)</h4><table class="tbl"><thead><tr><th>Month</th>' + mets.map(function (k) { return '<th class="r">' + esc(lab(k)) + '</th>'; }).join('') + '</tr></thead><tbody>' + Object.keys(mm).sort().map(function (p) { return '<tr><td>' + p + '</td>' + mets.map(function (k) { return '<td class="r">' + (mm[p][k] == null ? '' : nf(mm[p][k], 4)) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>' : '<p>No quantities could be read from this bill.</p>') +
        ((r.warnings || []).length ? '<p class="muted" style="font-size:12.5px;margin:10px 0 0">⚠ ' + r.warnings.map(esc).join('<br>⚠ ') + '</p>' : '') +
        (r.charges && (r.charges.total != null || r.charges.rate != null) ? '<p style="margin:10px 0 0;font-size:13px">💲 <b>Charges</b>: ' + [r.charges.total != null ? (r.charges.currency || '') + ' ' + nf(r.charges.total, 2) + (r.charges.total < 0 ? ' (a credit)' : '') + ' for the period' : '', r.charges.rate != null ? nf(r.charges.rate, 4) + ' per kWh' : '', r.charges.supply != null ? nf(r.charges.supply, 2) + ' a day supply' : ''].filter(Boolean).join(' · ') + ' <small class="muted">kept as Electricity cost; the site learns its tariff</small></p>' : '') +
        (lines.length && sites.length ? '<label class="sv-brsite">🏢 Site <select id="brSite"><option value="">Not allocated</option>' + sites.map(function (x) { return '<option value="' + esc(x.id) + '"' + (r.site && r.site.id === x.id ? ' selected' : '') + '>' + esc(x.name) + (x.country ? ' · ' + esc(x.country) : '') + '</option>'; }).join('') + '</select>' + (r.site ? '<small class="muted">Matched by ' + esc(r.site.how) + '</small>' : '<small class="muted">No match found: choose the site, or leave it Not allocated</small>') + '</label>' : '') +
        '<p class="muted" style="font-size:12.5px;margin:10px 0 0">The figures are added to what is already in those months (another meter or site), and the same bill is never added twice.</p>' +
        '<div class="actions" style="justify-content:flex-end"><button class="btn" type="button" id="brFile">File only</button>' + (lines.length ? '<button class="btn btn-gold" type="button" id="brAdd">Add the figures and file it</button>' : '') + '</div>');
      var done = false, settle = function (v) { if (!done) { done = true; res(v); } }, md = document.getElementById('modal');
      if (md) md.addEventListener('close', function () { settle(false); }, { once: true });   // Escape or ✕: filed without figures, and the next file carries on
      var close = function (v) { settle(v); var m = document.getElementById('modal'); if (M.closeModal) M.closeModal(); else if (m && m.close) m.close(); };
      $('#brFile').onclick = function () { close(false); }; if ($('#brAdd')) $('#brAdd').onclick = function () { var sl = $('#brSite'); r.siteId = sl ? sl.value : null; close(true); };
    });
  }
  function uploadBox() {
    var A = V.A, now = new Date().toISOString().slice(0, 7), fo = V.folder || 'energy', BILLS = { energy: 1, fuel: 1, water: 1 };   // the folder you are looking at (All: Energy bills); bills are read only in the bill folders
    M.modal('<h2>⬆ File evidence</h2><p class="muted" style="margin:4px 0 12px">Each file is kept under the month it relates to (for a bill, the month the billing period ends).</p><div class="form"><label>Month<input type="month" id="suP" value="' + now + '"></label><label>Folder<select id="suF">' + A.folders.map(function (f) { return '<option value="' + f[0] + '"' + (f[0] === fo ? ' selected' : '') + '>' + esc(f[1]) + '</option>'; }).join('') + '</select></label>' +
      '<label class="full">Note (optional)<input id="suN" maxlength="300" placeholder="e.g. Warehouse 1, Q3 bill"></label><label class="full">Files<input type="file" id="suFiles" multiple accept=".pdf,image/*,.xlsx,.xls,.csv,.docx,.doc,.txt"></label><label class="full ck" id="suReadL" style="display:flex;flex-direction:row;gap:10px;align-items:flex-start;cursor:pointer"><input type="checkbox" id="suRead" style="width:18px;height:18px;flex:0 0 18px;margin:2px 0 0"' + (BILLS[fo] ? ' checked' : '') + '><span>📄 <b>Read bills and add their figures</b> to Data by month (electricity, gas, water, fuel, waste). Scans and photos are read with OCR. You check the figures before anything is added; the month comes from the bill.</span></label><p class="muted" id="suSay" style="font-size:12.5px;margin:6px 0 0"></p></div><div class="actions" style="justify-content:flex-end"><button class="btn" data-close type="button">Cancel</button><button class="btn btn-gold" id="suGo" type="button">File</button></div>');
    $('#suF').onchange = function () { $('#suRead').checked = !!BILLS[this.value]; };
    $('#suGo').onclick = function () { var b = this, files = Array.prototype.slice.call($('#suFiles').files || []), period = $('#suP').value, folder = $('#suF').value, note = $('#suN').value; if (!files.length) return toast('Choose a file'); if (!/^\d{4}-\d{2}$/.test(period)) return toast('Choose the month'); b.disabled = true; b.textContent = 'Filing…';
      var readOn = $('#suRead').checked, say = function (t) { var e = $('#suSay'); if (e) e.textContent = t || ''; }, added = 0;
      files.reduce(function (p, f) { return p.then(function () {
        var per = period, canRead = readOn && (/\.pdf$/i.test(f.name) || /^image\//.test(f.type) || /\.(png|jpe?g|webp|bmp|gif|tiff?)$/i.test(f.name));
        var read = !canRead ? Promise.resolve(null) : billText(f, say).then(function (x) { say('Champ is picking out the quantities…'); return aiBill(x.text, f.name).then(function (r) { r.ocr = x.ocr; return r; }); })
          .then(function (r) { say(''); return billReview(f, r).then(function (add) { if (r.period) per = r.period; return add ? r : null; }); })
          .catch(function (e) { say(''); toast(f.name + ': ' + (e.message || 'could not be read') + ' (filed without figures)'); return null; });
        // the evidence is kept first; its figures go in only once the file is safely filed
        var addFigures = function (r) { if (!r) return null; var body0 = Object.assign({ key: V.key, file: f.name, lines: r.lines, charges: r.charges || null }, r.siteId != null ? { siteId: r.siteId } : {});
          return api('esgVaultAddBill', body0).then(function (z) { added += z.added || 0; if (!z.skipped) return;
            // ♻ already in the vault: offer to replace what it added before (a bill filed on the wrong site, or read wrongly)
            return new Promise(function (res) { M.modal('<h2>♻ ' + esc(f.name) + ' is already in the vault</h2><p style="margin:8px 0">' + z.skipped + ' line' + (z.skipped === 1 ? ' was' : 's were') + ' added from this bill before, so ' + (z.skipped === 1 ? 'it was' : 'they were') + ' not added again. If it was filed on the wrong site or read wrongly, replace what it added with these figures.</p>' +
              '<div class="actions" style="justify-content:flex-end"><button class="btn" type="button" id="rpKeep">Keep as it is</button><button class="btn btn-gold" type="button" id="rpGo">Replace with these figures</button></div>');
              var fin = function () { if (M.closeModal) M.closeModal(); res(); };
              $('#rpKeep').onclick = fin;
              $('#rpGo').onclick = function () { this.disabled = true; api('esgVaultAddBill', Object.assign({}, body0, { replace: true })).then(function (z2) { added += z2.added || 0; toast('♻ ' + f.name + ': replaced (' + (z2.added || 0) + ' line' + (z2.added === 1 ? '' : 's') + ' filed again)'); fin(); }, function (e) { toast(f.name + ': ' + (e.message || 'could not replace'), true); fin(); }); }; }); }, function (e) { toast(f.name + ' is filed, but adding its figures did not confirm (' + (e.message || 'error') + '). Check Data by month; filing the bill again is safe, because a bill is never added twice.'); }); };
        return read.then(function (rd) {
        var b64 = function () { return new Promise(function (res, rej) { var rd = new FileReader(); rd.onload = function () { res(String(rd.result).replace(/^data:[^,]*,/, '')); }; rd.onerror = rd.onabort = function () { rej(new Error('Could not read ' + f.name)); }; rd.readAsDataURL(f); }); };
        return api('esgVaultUrl', { key: V.key, name: f.name }).then(function (u) {
          if (u && u.r2) return fetch(u.url, { method: 'PUT', headers: { 'Content-Type': f.type || 'application/octet-stream' }, body: f }).then(function (r) { if (!r.ok) throw new Error('Upload failed (' + r.status + ')'); return { r2Key: u.key }; });
          if (f.size > 3.5 * 1024 * 1024) throw new Error(f.name + ' is over 3.5 MB: file storage (R2) is needed for large files.'); return b64().then(function (x) { return { file: x }; });
        }).then(function (st) { return api('esgVaultAdd', { key: V.key, period: per, folder: folder, name: f.name, type: f.type, size: f.size, r2Key: st.r2Key || '', file: st.file || '', note: note }); }).then(function () { return addFigures(rd); }); }); }); }, Promise.resolve())
        .then(function () { var m = document.getElementById('modal'); if (m && m.open) { if (M.closeModal) M.closeModal(); else if (m.close) m.close(); } toast('Filed ' + files.length + ' file' + (files.length === 1 ? '' : 's') + (added ? ' · ' + added + ' bill line' + (added === 1 ? '' : 's') + ' added to Data by month' : '')); return load(); }).then(draw).catch(function (e) { b.disabled = false; b.textContent = 'File'; fail(e); }); };
  }

  /* ---------- 🎯 target and settings ---------- */
  function targetTab() {
    var T = (V.A.vault && V.A.vault.target) || {}, A = V.A, inp = function (id, lab, v, unit, ph) { return '<label>' + lab + '<span class="esg-in"><input type="number" step="any" id="' + id + '" value="' + esc(v == null ? '' : v) + '"' + (ph ? ' placeholder="' + esc(ph) + '"' : '') + '>' + (unit ? '<i>' + unit + '</i>' : '') + '</span></label>'; };
    return '<div class="esg-split"><div class="card"><h3 style="margin-top:0">Emissions target</h3><p class="muted" style="font-size:13px;margin:0 0 12px">The path runs in a straight line from the base year to the target, then to net zero. Leave the base emissions blank to take them from the base year\'s data.</p><div class="esg-form">' +
      inp('stBy', 'Base year', T.baseYear, '', A.base || '') + inp('stBt', 'Base-year emissions', T.baseT, 'tCO2e', A.target.baseT != null ? String(A.target.baseT) : '') + inp('stPct', 'Reduction target', T.tgtPct, '%') + inp('stTy', 'Target year', T.tgtYear) + inp('stNz', 'Net zero year', T.nzYear) +
      '<label>Scopes covered<select id="stSc"><option value="1+2"' + (T.scope !== '1+2+3' ? ' selected' : '') + '>Scope 1 and 2</option><option value="1+2+3"' + (T.scope === '1+2+3' ? ' selected' : '') + '>Scope 1, 2 and 3</option></select></label>' +
      '<label>The financial year starts in<select id="stFy">' + MON.map(function (m, i) { return '<option value="' + (i + 1) + '"' + (A.fyStart === i + 1 ? ' selected' : '') + '>' + m + (i === 0 ? ' (calendar year)' : '') + '</option>'; }).join('') + '</select></label></div>' +
      '<div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn btn-gold" type="button" id="stSave">Save</button></div></div>' +
      '<div class="card"><h3 style="margin-top:0">How the vault measures progress</h3><ul class="esg-ul"><li><b>GKH ESG Progress Index</b>: the base year is 100. Ten measures (emissions intensity, Scope 3, renewables, energy, water, waste, safety, women in management, training and governance) are each compared with the base year and weighted; above 100 means better than the base year.</li><li><b>Target path</b>: actual emissions against the straight line to your target. On track: at or below the line; Close: up to 5% above; Off track: more.</li><li><b>Cut still needed</b>: the yearly reduction from the latest full year that reaches the target on time.</li><li>Years come from the ESG reports, or from the months gathered here when there is no report.</li></ul></div></div>';
  }

  /* ---------- events ---------- */
  function wire(b) {
    var put = function (el, raw) { var v = String(raw == null ? '' : raw).replace(/[,\s$€£]/g, '').trim(); if (v !== '' && !isFinite(Number(v))) { el.classList.add('bad'); return false; } el.classList.remove('bad'); el.value = v; queue(el.getAttribute('data-m'), el.getAttribute('data-p'), v, el.getAttribute('data-site') || ''); return true; };
    var gridRows = function () { return Array.prototype.map.call(b.querySelectorAll('.sv-grid tbody tr'), function (tr) { return Array.prototype.slice.call(tr.querySelectorAll('.sv-c:not([readonly])')); }).filter(function (r) { return r.length; }); };
    var posOf = function (el) { var G2 = gridRows(); for (var i = 0; i < G2.length; i++) { var j = G2[i].indexOf(el); if (j >= 0) return [i, j, G2]; } return null; };
    b.querySelectorAll('.sv-c:not([readonly])').forEach(function (el) {
      el.addEventListener('input', function () { put(el, el.value); });
      // 📋 a block pasted from Excel fills across the months and down the rows, as in a spreadsheet
      el.addEventListener('paste', function (ev) { var t = (ev.clipboardData || window.clipboardData).getData('text'); if (!/[\t\n]/.test(String(t).trim())) return; ev.preventDefault();
        var at = posOf(el); if (!at) return; var n = 0, bad = 0; String(t).replace(/\r/g, '').replace(/\n$/, '').split('\n').forEach(function (line, di) { var row = at[2][at[0] + di]; if (!row) return; line.split('\t').forEach(function (c, dj) { var cell = row[at[1] + dj]; if (!cell) return; if (put(cell, c)) n++; else bad++; }); });
        toast('📋 ' + n + ' value' + (n === 1 ? '' : 's') + ' pasted' + (bad ? ', ' + bad + ' not numbers left out' : '')); });
      // ⌨ Enter and the arrow keys move between cells
      el.addEventListener('keydown', function (ev) { var k = ev.key, d = k === 'Enter' || k === 'ArrowDown' ? [1, 0] : k === 'ArrowUp' ? [-1, 0] : k === 'ArrowRight' && el.selectionStart === el.value.length ? [0, 1] : k === 'ArrowLeft' && el.selectionStart === 0 ? [0, -1] : null; if (!d) return;
        var at = posOf(el); if (!at) return; var row = at[2][at[0] + d[0]], cell = row && row[Math.min(at[1] + d[1], row.length - 1)]; if (cell && at[1] + d[1] >= 0) { ev.preventDefault(); cell.focus(); cell.select(); } }); });
    var dt = $('#svDet'); if (dt) dt.onchange = function () { var G = detailGroup(), on = dt.checked, d = {}; d[G.id] = on; flush(); api('esgVaultSetup', { key: V.key, detail: d }).then(function (r) { V.A.vault = r.vault; body(); toast(on ? '🏢 Detail ' + G.label + ' is on' + (activeSites().length ? '' : ': add your sites first') : 'Detail off: one figure a month, as before (the site figures are kept and counted)'); if (on && !activeSites().length && !activeVeh().length) sitesModal(G.id); }).catch(fail); };
    var ss = $('#svSites'); if (ss) ss.onclick = function () { sitesModal((detailGroup() || {}).id); };
    var cv = $('#svCsv'); if (cv) cv.onclick = csvTab;
    b.querySelectorAll('[data-mv]').forEach(function (sl) { sl.onchange = function () { var to = sl.value; if (!to) return; var mt = sl.getAttribute('data-mv'), per = fyMonths(V.fy, V.A.fyStart).map(function (mo) { return mo.p; }); sl.disabled = true; flush();
      api('esgVaultMove', { key: V.key, metric: mt, periods: per, to: to }).then(function (r) { V.A.vault = r.vault; toast('↪ ' + r.moved + ' month' + (r.moved === 1 ? '' : 's') + ' moved to ' + sl.options[sl.selectedIndex].text); body(); }).catch(function (e) { sl.disabled = false; fail(e); }); }; });
    var fy = $('#svFy'); if (fy) fy.onchange = function () { flush(); V.fy = Number(this.value); body(); };
    b.querySelectorAll('[data-cat]').forEach(function (x) { x.onclick = function () { V.cat = x.getAttribute('data-cat'); body(); }; });
    var sa = $('#svAsk'); if (sa) sa.onclick = askTab;
    document.querySelectorAll('[data-svhelp]').forEach(function (x) { x.onclick = function () { var r = document.querySelector('[data-help-for="' + x.getAttribute('data-svhelp') + '"]'); if (!r) return; r.hidden = !r.hidden; x.setAttribute('aria-expanded', String(!r.hidden)); }; });
    var bl = $('#svBills'); if (bl) bl.onclick = function () { bl.disabled = true; api('esgVaultBills', { key: V.key }).then(function (r) { toast(r.bills + ' bill' + (r.bills === 1 ? '' : 's') + ' spread over ' + r.months + ' months'); V.cat = 'Energy'; return load(); }).then(draw).catch(function (e) { bl.disabled = false; fail(e); }); };
    var im = $('#svImp'); if (im) im.onclick = importSheet;
    var q = $('#svQ'); if (q) q.oninput = function () { V.q = q.value; var p0 = q.selectionStart; body(); var q2 = $('#svQ'); q2.focus(); try { q2.setSelectionRange(p0, p0); } catch (x) {} };
    b.querySelectorAll('[data-fo]').forEach(function (x) { x.onclick = function () { V.folder = x.getAttribute('data-fo'); body(); }; });
    var up = $('#svUp'); if (up) up.onclick = uploadBox;
    b.querySelectorAll('[data-open]').forEach(function (x) { x.onclick = function () { api('esgVaultFile', { key: V.key, id: x.getAttribute('data-open') }).then(function (f) { if (f.url) { window.open(f.url, '_blank', 'noopener'); return; } var a = document.createElement('a'); a.href = 'data:' + (f.type || 'application/octet-stream') + ';base64,' + f.file; a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); }).catch(fail); }; });
    b.querySelectorAll('[data-del]').forEach(function (x) { x.onclick = function () { M.confirmBox('Delete this file?', 'It is removed from the vault and cannot be brought back.', 'Delete', true).then(function (ok) { if (!ok) return; api('esgVaultDelete', { key: V.key, id: x.getAttribute('data-del') }).then(function () { toast('Deleted'); return load(); }).then(draw).catch(fail); }); }; });
    var sv = $('#stSave'); if (sv) sv.onclick = function () { var g = function (id) { return $('#' + id).value; }; sv.disabled = true;
      api('esgVaultSave', { key: V.key, target: { baseYear: g('stBy'), baseT: g('stBt'), tgtPct: g('stPct'), tgtYear: g('stTy'), nzYear: g('stNz'), scope: g('stSc') }, fyStart: g('stFy') }).then(function () { toast('Saved'); V.fy = null; return load(); }).then(function () { V.tab = 'performance'; location.hash = '#svault/' + V.key + '/performance'; draw(); }).catch(function (e) { sv.disabled = false; fail(e); }); };
  }

  M.addView('svault', 'Sustainability vault', function (parts) { if (parts[0] && parts[0] !== V.key) { V.A = null; V.fy = null; } return parts[0] ? vaultPage(parts[0], parts[1]) : listPage(); }, 'svault');
  M.svault = { state: function () { return V; }, reload: function () { if (!V.key) return Promise.resolve(); var k = V.key; V.A = null; return load(k).catch(function () {}); } };   // V.A cleared first: a tab opened before the reload lands loads the vault afresh   // state for tests; reload after a supplier's figures are added   // for tests
})();
