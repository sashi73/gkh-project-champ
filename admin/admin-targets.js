/* GKH Project Champ: 🎯 Admin › CRM › Targets. The listed companies of the ASX, the NZX Main Board and Bursa Malaysia (Main and ACE),
   the reporting group each one is likely in, and its contact pages. Champ reads the lists and sizes the companies from what the web
   publishes; you add each company's published contact yourself (one at a time: the Spam Act bans harvesting addresses), and it goes
   to the CRM for the gap analysis and the pitch. The owner only. */
(function () {
  'use strict';
  var M = window.MBS; if (!M) return;
  var api = M.api, esc = M.esc, fail = M.fail, toast = M.toast, $ = M.$;
  var S = { ex: '', grp: 'focus', st: '', q: '', rmin: '', rmax: '', show: 100, d: null };
  try { var k = JSON.parse(localStorage.getItem('tgt-f') || 'null'); if (k) { S.ex = k.ex || ''; S.grp = k.grp || 'focus'; S.st = k.st || ''; S.rmin = k.rmin || ''; S.rmax = k.rmax || ''; } } catch (e) {}
  var keep = function () { try { localStorage.setItem('tgt-f', JSON.stringify({ ex: S.ex, grp: S.grp, st: S.st, rmin: S.rmin, rmax: S.rmax })); } catch (e) {} };
  var FLAG = { ASX: '🇦🇺', NZX: '🇳🇿', BURSA: '🇲🇾' }, CUR = { AUD: 'A$', NZD: 'NZ$', MYR: 'RM' };
  var GC = { G1: ['#fee2e2', '#991b1b'], G2: ['#ffedd5', '#9a3412'], G3: ['#fef9c3', '#854d0e'], CRE: ['#fee2e2', '#991b1b'], VOL: ['#e0f2fe', '#075985'], out: ['#f1f5f9', '#64748b'], unknown: ['#f8fafc', '#94a3b8'] };
  var CSS = '.tg-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:10px 0}.tg-tiles{display:flex;gap:10px;flex-wrap:wrap;margin:10px 0}.tg-tile{background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:10px 14px;min-width:190px}' +
    '.tg-tile b{font-size:18px}.tg-tile span{display:block;font-size:12px;color:#64748b}.tg-note{background:#f0f7ff;border:1px solid #bcd6f5;border-radius:10px;padding:10px 12px;font-size:13px;margin:8px 0}' +
    '.tg-gridw{overflow:auto;max-height:70vh;border:1px solid #e2e8f0;border-radius:10px;background:#fff}.tg-grid{border-collapse:collapse;width:100%;font-size:13px}.tg-grid th{position:sticky;top:0;background:#f8fafc;text-align:left;padding:7px 8px;border-bottom:1px solid #e2e8f0;white-space:nowrap}' +
    '.tg-grid td{padding:6px 8px;border-bottom:1px solid #f1f5f9;vertical-align:top}.tg-grid td.n{text-align:right;white-space:nowrap}.tg-pill{display:inline-block;border-radius:999px;padding:2px 8px;font-size:12px;font-weight:600;white-space:nowrap}' +
    '.tg-pg a{margin-right:6px;white-space:nowrap}.tg-act button{padding:3px 8px;font-size:12px;margin:0 3px 3px 0}.tg-modal{position:fixed;inset:0;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;z-index:2000}' +
    '.tg-box{background:#fff;border-radius:14px;padding:18px 20px;width:min(560px,94vw);max-height:90vh;overflow:auto}.tg-box label{display:block;font-size:12px;color:#475569;margin-top:10px}.tg-box input,.tg-box select{width:100%}';

  function page() {
    var el = $('#view');
    if (!(M.me && M.me.owner)) { el.innerHTML = '<div class="card noaccess"><h2>🔒 Owner only</h2><p class="muted">The CRM is for the owner login.</p></div>'; return; }
    if (!document.getElementById('tgCss')) { var st = document.createElement('style'); st.id = 'tgCss'; st.textContent = CSS; document.head.appendChild(st); }
    el.innerHTML = '<div class="empty">Loading the listed companies…</div>';
    return load();
  }
  function load() { return api('crmTgtList', {}).then(function (d) { S.d = d; draw(); }).catch(fail); }
  var mny = function (v, cur) { if (v == null) return ''; var p = CUR[cur] || ''; return v >= 1000 ? p + (Math.round(v / 100) / 10) + 'b' : p + Math.round(v) + 'm'; };
  var mcap = function (t) { var v = t.mcap != null ? t.mcap / 1e6 : t.size && t.size.mcap != null ? t.size.mcap : null; return mny(v, t.cur); };
  function focus(t) { var g = (t.group || {}).code; return t.ex === 'ASX' ? g === 'G2' || g === 'G3' || g === 'unknown' : t.ex === 'NZX' ? true : g === 'G2' || g === 'G3'; }
  function rows() {
    var L = (S.d.list || []).slice(), q = S.q.toLowerCase(), lo = S.rmin === '' ? null : +S.rmin, hi = S.rmax === '' ? null : +S.rmax;
    L = L.filter(function (t) { var g = (t.group || {}).code, rev = t.size ? t.size.rev : null;
      if (S.ex && t.ex !== S.ex) return false;
      if (S.grp === 'focus' && !focus(t)) return false; if (S.grp && S.grp !== 'focus' && g !== S.grp) return false;
      if (S.st && t.status !== S.st) return false; if (!S.st && t.status === 'skip') return false;
      if ((lo != null || hi != null) && (rev == null || (lo != null && rev < lo) || (hi != null && rev > hi))) return false;
      return !q || [t.code, t.name, t.sector, t.market].join(' ').toLowerCase().indexOf(q) >= 0; });
    L.sort(function (a, b) { var x = a.size && a.size.rev != null ? a.size.rev : -1, y = b.size && b.size.rev != null ? b.size.rev : -1; return y - x || String(a.name).localeCompare(b.name); });
    return L;
  }
  function draw() {
    var el = $('#view'); if (!el || location.hash.indexOf('#targets') !== 0) return; var d = S.d, L = d.list || [], R = rows();
    var tile = function (ex) { var X = L.filter(function (t) { return t.ex === ex; }), last = (d.last || {})[ex];
      return '<div class="tg-tile"><span>' + FLAG[ex] + ' ' + esc(d.ex[ex].name) + '</span><b>' + X.length + '</b> companies<span>' + X.filter(function (t) { return t.size; }).length + ' sized · ' + X.filter(focus).length + ' in focus · ' + X.filter(function (t) { return t.status === 'added'; }).length + ' in the CRM' +
        (last ? ' · list read ' + new Date(last.at).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' }) : '') + '</span></div>'; };
    var unsized = R.filter(function (t) { return !t.size && t.status !== 'skip'; }).length;
    el.innerHTML = '<div class="tg-bar"><a class="btn" href="#crm">← CRM</a><h2 style="margin:0 8px">🎯 Targets: listed companies</h2></div>' +
      '<div class="tg-note">Champ reads the exchanges\' lists and sizes each company from what it publishes, then works out its reporting group (Australia: Groups 2 and 3 at the raised thresholds from 1 July 2027; New Zealand: NZ$1b and over must report; Malaysia: Main Market Group 2, ACE Market Group 3). ' +
        'Champ doesn\'t collect email addresses in bulk, because the Spam Act bans address-harvesting. Open a company\'s investor relations or company secretary page and add the contact it publishes for that role, with <b>＋ Contact</b>. It goes to the CRM, where the gap analysis and the pitch work as usual, and every email carries the opt-out.</div>' +
      '<div class="tg-tiles">' + ['ASX', 'NZX', 'BURSA'].map(tile).join('') + '</div>' +
      '<div class="tg-bar"><button class="btn" id="tgAsx">🇦🇺 Read the ASX list</button><button class="btn" id="tgNzx">🇳🇿 Read the NZX list</button>' +
        '<span style="display:inline-flex;gap:4px;align-items:center"><select id="tgUpEx"><option value="ASX">ASX</option><option value="NZX">NZX</option><option value="BURSA" selected>Bursa Malaysia</option></select>' +
        '<select id="tgUpMk" title="For a Bursa list without a market column"><option value="">Market from the file</option><option>Main Market</option><option>ACE Market</option></select>' +
        '<label class="btn" style="margin:0">⬆ Upload a list (CSV)<input type="file" id="tgUp" accept=".csv,.txt,.tsv,text/csv" style="display:none"></label></span></div>' +
      '<div class="tg-bar"><input id="tgQ" placeholder="Search code, company, sector…" value="' + esc(S.q) + '" style="flex:1;min-width:180px">' +
        '<select id="tgEx"><option value="">All exchanges</option><option value="ASX"' + (S.ex === 'ASX' ? ' selected' : '') + '>ASX</option><option value="NZX"' + (S.ex === 'NZX' ? ' selected' : '') + '>NZX</option><option value="BURSA"' + (S.ex === 'BURSA' ? ' selected' : '') + '>Bursa Malaysia</option></select>' +
        '<select id="tgGrp">' + [['focus', 'Our focus (AU Groups 2 and 3, NZ, MY Groups 2 and 3)'], ['', 'All groups'], ['G1', 'Group 1'], ['G2', 'Group 2'], ['G3', 'Group 3'], ['CRE', 'NZ: must report (NZ$1b+)'], ['VOL', 'NZ: voluntary'], ['unknown', 'Not sized yet'], ['out', 'Below Group 3']].map(function (o) { return '<option value="' + o[0] + '"' + (S.grp === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>' +
        '<select id="tgSt"><option value="">Not skipped</option><option value="new"' + (S.st === 'new' ? ' selected' : '') + '>Not sized</option><option value="sized"' + (S.st === 'sized' ? ' selected' : '') + '>Sized</option><option value="added"' + (S.st === 'added' ? ' selected' : '') + '>In the CRM</option><option value="skip"' + (S.st === 'skip' ? ' selected' : '') + '>Skipped</option></select>' +
        '<span style="display:inline-flex;gap:4px;align-items:center;font-size:12px">Revenue (m) <input id="tgRmin" type="number" min="0" placeholder="from" value="' + esc(S.rmin) + '" style="width:80px"> to <input id="tgRmax" type="number" min="0" placeholder="to" value="' + esc(S.rmax) + '" style="width:80px"></span>' +
        '<button class="btn btn-gold" id="tgSize"' + (unsized ? '' : ' disabled') + '>📏 Size the next ' + Math.min(20, unsized) + ' shown</button>' +
        '<span class="muted" style="font-size:12px">' + R.length + ' of ' + L.length + '</span></div>' +
      '<div class="tg-gridw"><table class="tg-grid"><thead><tr><th>Code</th><th>Company</th><th>Market</th><th>Sector</th><th>Market value</th><th>Revenue</th><th>Assets</th><th>Staff</th><th>Group</th><th>Pages</th><th></th></tr></thead><tbody>' +
      (R.length ? R.slice(0, S.show).map(function (t) { var g = t.group || { code: 'unknown', label: 'Not sized yet' }, gc = GC[g.code] || GC.unknown, s = t.size || {}, r = t.route || {};
        return '<tr data-id="' + esc(t.id) + '"><td><b>' + FLAG[t.ex] + ' ' + esc(t.code) + '</b></td><td>' + esc(t.name) + (t.size && t.size.fy ? '<div class="muted" style="font-size:11px">' + esc(t.size.fy) + (t.size.sure ? ' · ' + esc(t.size.sure) + ' confidence' : '') + '</div>' : '') + '</td>' +
          '<td>' + esc(t.market || '') + '</td><td>' + esc(t.sector || '') + '</td><td class="n">' + esc(mcap(t)) + '</td><td class="n">' + esc(mny(s.rev, t.cur)) + '</td><td class="n">' + esc(mny(s.assets, t.cur)) + '</td><td class="n">' + (s.fte != null ? esc(String(s.fte)) : '') + '</td>' +
          '<td><span class="tg-pill" style="background:' + gc[0] + ';color:' + gc[1] + '" title="' + esc([g.why, g.from ? 'Reports ' + g.from : ''].filter(Boolean).join('. ')) + '">' + esc(g.label) + '</span></td>' +
          '<td class="tg-pg">' + (r.website ? '<a href="' + esc(r.website) + '" target="_blank" rel="noopener">🌐 Site</a>' : '') + (r.ir ? '<a href="' + esc(r.ir) + '" target="_blank" rel="noopener">Investors</a>' : '') + (r.cosec ? '<a href="' + esc(r.cosec) + '" target="_blank" rel="noopener">Co Sec</a>' : '') + (r.contact ? '<a href="' + esc(r.contact) + '" target="_blank" rel="noopener">Contact</a>' : '') + '</td>' +
          '<td class="tg-act">' + (t.status === 'added' ? '<a href="#crm" class="tg-pill" style="background:#dcfce7;color:#166534">In the CRM</a> ' : '<button class="btn" data-add="' + esc(t.id) + '" title="Add the contact this company publishes for a role">＋ Contact</button>') +
            '<button class="btn" data-size="' + esc(t.id) + '" title="Read its latest figures and find its contact pages">📏' + (t.size ? ' Again' : ' Size') + '</button>' +
            (t.status === 'skip' ? '<button class="btn" data-unskip="' + esc(t.id) + '">↩ Keep</button>' : t.status !== 'added' ? '<button class="btn" data-skip="' + esc(t.id) + '" title="Not for us: hide it">✕</button>' : '') + '</td></tr>'; }).join('') +
        (R.length > S.show ? '<tr><td colspan="11" style="text-align:center;padding:12px"><button class="btn" id="tgMore">Show ' + Math.min(100, R.length - S.show) + ' more</button></td></tr>' : '')
        : '<tr><td colspan="11" style="padding:26px;text-align:center;color:#64748b">' + (L.length ? 'No company matches the filter.' : 'No companies yet. Read the ASX or NZX list, or upload Bursa Malaysia\'s.') + '</td></tr>') +
      '</tbody></table></div>';
    wire();
  }
  function bg(payload, onDone, onErr) {
    var id = 'tgt' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8), t0 = Date.now();
    fetch('/.netlify/functions/planai-background', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-MBS-Admin': '1' }, body: JSON.stringify(Object.assign({ id: id }, payload)) })
      .then(function (r) { if (r.status === 401 || r.status === 403) throw new Error('Your session has ended. Sign in again.'); if (r.status !== 202 && !r.ok) throw new Error('Could not start (' + r.status + ')'); })
      .then(function poll() { return new Promise(function (res) { setTimeout(res, 4000); }).then(function () { return api('esgAiStatus', { id: id }); }).then(function (d) {
        if (d.status === 'done' && d.esg) return onDone(d.esg); if (d.status === 'error') throw new Error(d.error || 'That did not finish');
        if (Date.now() - t0 > 900000) throw new Error('This is taking too long. Try again.'); if (Date.now() - t0 > 30000 && (Date.now() - t0) % 60000 < 4500) load(); return poll(); }); }).catch(onErr);
  }
  function size(ids, btn) {
    if (!ids.length) return; if (btn) { btn.disabled = true; btn.textContent = '📏 Sizing ' + ids.length + '…'; }
    toast('Sizing ' + ids.length + (ids.length === 1 ? ' company' : ' companies') + ': about half a minute each. You can keep working.');
    bg({ mode: 'crmTgtSize', ids: ids }, function (r) { toast('Sized ' + r.done + (r.failed && r.failed.length ? '; ' + r.failed.length + ' could not be read' : '') + (r.left ? '; ' + r.left + ' left for next time' : '')); load(); }, function (e) { fail(e); load(); });
  }
  function readList(ex, btn) { btn.disabled = true; var t = btn.textContent; btn.textContent = 'Reading…';
    api('crmTgtImport', { ex: ex }).then(function (r) { toast(r.added + ' new, ' + r.updated + ' updated'); load(); }).catch(function (e) { btn.disabled = false; btn.textContent = t; fail(e); }); }
  function wire() {
    var set = function (k, v) { S[k] = v; S.show = 100; keep(); draw(); };
    $('#tgAsx').onclick = function () { readList('ASX', this); }; $('#tgNzx').onclick = function () { readList('NZX', this); };
    $('#tgUp').onchange = function () { var f = this.files[0]; if (!f) return; if (f.size > 3e6) return toast('That file is too large (up to about 3 MB).', true);
      var rd = new FileReader(); rd.onload = function () { api('crmTgtImport', { ex: $('#tgUpEx').value, market: $('#tgUpMk').value, text: rd.result }).then(function (r) { toast(r.added + ' new, ' + r.updated + ' updated'); load(); }).catch(fail); }; rd.readAsText(f); };
    var qT; $('#tgQ').oninput = function () { var v = this.value; clearTimeout(qT); qT = setTimeout(function () { S.q = v; S.show = 100; draw(); var q = $('#tgQ'); if (q) { q.focus(); q.setSelectionRange(v.length, v.length); } }, 250); };
    $('#tgEx').onchange = function () { set('ex', this.value); }; $('#tgGrp').onchange = function () { set('grp', this.value); }; $('#tgSt').onchange = function () { set('st', this.value); };
    $('#tgRmin').onchange = function () { set('rmin', this.value); }; $('#tgRmax').onchange = function () { set('rmax', this.value); };
    $('#tgSize').onclick = function () { size(rows().filter(function (t) { return !t.size && t.status !== 'skip'; }).slice(0, 20).map(function (t) { return t.id; }), this); };
    var more = $('#tgMore'); if (more) more.onclick = function () { S.show += 100; draw(); };
    Array.prototype.forEach.call(document.querySelectorAll('[data-size]'), function (b) { b.onclick = function () { size([b.getAttribute('data-size')], b); }; });
    Array.prototype.forEach.call(document.querySelectorAll('[data-skip],[data-unskip]'), function (b) { b.onclick = function () { var id = b.getAttribute('data-skip') || b.getAttribute('data-unskip');
      api('crmTgtStatus', { ids: [id], status: b.hasAttribute('data-skip') ? 'skip' : 'new' }).then(load).catch(fail); }; });
    Array.prototype.forEach.call(document.querySelectorAll('[data-add]'), function (b) { b.onclick = function () { addPanel(b.getAttribute('data-add')); }; });
  }
  function addPanel(id) {
    var t = (S.d.list || []).filter(function (x) { return x.id === id; })[0]; if (!t) return; var r = t.route || {}, pg = r.ir || r.cosec || r.contact || r.website || '';
    var el = document.createElement('div'); el.className = 'tg-modal';
    el.innerHTML = '<div class="tg-box"><h3 style="margin:0 0 4px">＋ Contact for ' + esc(t.name) + '</h3>' +
      '<p class="muted" style="font-size:13px;margin:0">Open the company\'s page, find the address it publishes for the role, and copy it here.</p>' +
      '<div class="tg-pg" style="margin:8px 0">' + (r.ir ? '<a href="' + esc(r.ir) + '" target="_blank" rel="noopener">Investors ↗</a>' : '') + (r.cosec ? '<a href="' + esc(r.cosec) + '" target="_blank" rel="noopener">Company secretary ↗</a>' : '') + (r.contact ? '<a href="' + esc(r.contact) + '" target="_blank" rel="noopener">Contact ↗</a>' : '') + (r.website ? '<a href="' + esc(r.website) + '" target="_blank" rel="noopener">Website ↗</a>' : '') + (pg ? '' : '<span class="muted">Press 📏 Size first and Champ finds the pages.</span>') + '</div>' +
      '<label>Role</label><select id="taRole"><option>Investor relations</option><option>Company secretary</option><option>Head of sustainability</option><option>Chief financial officer</option><option>Chief executive officer</option></select>' +
      '<label>Name (if the page gives one)</label><input id="taName" placeholder="optional">' +
      '<label>Email, as published</label><input id="taEmail" type="email" placeholder="investors@company.com">' +
      '<label>The page that publishes it</label><input id="taPage" value="' + esc(pg) + '" placeholder="https://…">' +
      '<label style="display:flex;gap:8px;align-items:flex-start;font-size:13px;color:#0f172a"><input type="checkbox" id="taOk" style="width:auto;margin-top:3px"> The company publishes this address on that page for this role, and the page doesn\'t say it wants no marketing emails.</label>' +
      '<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:14px"><button class="btn" id="taX">Cancel</button><button class="btn btn-gold" id="taGo">Add to the CRM</button></div></div>';
    document.body.appendChild(el);
    el.onclick = function (e) { if (e.target === el) el.remove(); }; el.querySelector('#taX').onclick = function () { el.remove(); };
    el.querySelector('#taGo').onclick = function () { var q = function (s) { return el.querySelector(s); };
      api('crmTgtAdd', { id: id, f: { title: q('#taRole').value, name: q('#taName').value, email: q('#taEmail').value, page: q('#taPage').value, published: q('#taOk').checked } })
        .then(function (x) { el.remove(); toast('Added to the CRM: ' + ((x.contact || {}).company || '') + '. Open it there for the gap analysis and the pitch.'); load(); }).catch(fail); };
  }
  M.tgtRows = function () { return S.d ? rows() : []; };   // for the tests
  M.addView('targets', 'CRM targets', page, 'crmout');
})();
