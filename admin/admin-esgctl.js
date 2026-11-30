/* 🧭 GKH Project Champ: the Control registers of an ESG report (the Control group in the ESG menu).
   - 👥 Stakeholders: groups and people, RACI, interest and influence (the power and interest grid), how they are engaged,
     the material topics they raise and when they were last and next engaged (GRI 2-29)
   - 🧩 RAID log: risks, assumptions, issues and dependencies against the report's sections; the same rules, quadrants and
     heat map as a project's RAID log; an item with an owner and a date shows in that person's 🎯 Today
   - 📘 Lessons learned: what went well and what to improve in each reporting cycle, by category
   Data: esgCtlGet / esgCtlSave / esgCtlDel (netlify/lib/esg-control.mjs), kept apart from the report form.
   Called by admin-esg.js: M.esgCtl.show(kind, box, id, entity). Uses the RAID log styles (champ.css .rd-*). */
(function () {
  'use strict';
  var M = window.MBS || (window.MBS = {});
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var api = function (a, b) { return M.api(a, b); };
  var toast = function (m, bad) { if (M.toast) M.toast(m, bad); };
  var fail = function (e) { if (M.fail) M.fail(e); else toast((e && e.message) || 'Something went wrong', true); };
  var today = function () { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };
  var day = function (s) { return s ? new Date(s + 'T00:00:00Z').toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: '2-digit', timeZone: 'UTC' }) : ''; };
  var addDays = function (s, n) { var d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

  var GROUPS = ['Investors and shareholders', 'Lenders and insurers', 'Board and executives', 'Employees and unions', 'Customers', 'Suppliers and contractors', 'Communities', 'Indigenous peoples',
    'Regulators and government', 'NGOs and civil society', 'Industry bodies', 'Rating agencies and assurers', 'Media', 'Other'];
  var METHODS = ['', 'Survey', 'Interview', 'Workshop', 'Meeting', 'AGM or investor call', 'Site visit', 'Grievance channel', 'Newsletter', 'Other'];
  var HML = ['High', 'Medium', 'Low'], RACI = { R: 'Responsible', A: 'Accountable', C: 'Consulted', I: 'Informed' };
  var AREA = { org: 'Organisation', material: 'Material topics', carbon: 'Scope 1 & 2', scope3: 'Scope 3', resources: 'Energy, water & waste', climate: 'Climate risk', workforce: 'Workforce & safety', rights: 'Human rights',
    community: 'Community', board: 'Board', ethics: 'Ethics & risk', certs: 'Certifications', avoid: 'Avoided emissions', credits: 'Carbon credits', pricing: 'Pricing & CBAM', statement: 'Statement', report: 'ESG report', other: 'Other' };
  var TYPES = { R: ['Risk', 'Risks', '⚠'], A: ['Assumption', 'Assumptions', '🧩'], I: ['Issue', 'Issues', '❗'], D: ['Dependency', 'Dependencies', '🔗'] };
  var ABOUT = { R: 'might happen', A: 'taken as true, to check', I: 'has happened', D: 'needed from outside' };
  var STATUS = { R: ['Open', 'Closed'], A: ['Unchecked', 'Holds', 'Does not hold'], I: ['Open', 'In progress', 'Resolved'], D: ['Waiting', 'At risk', 'Delivered'] };
  var DL = { R: 'Review by', A: 'Check by', I: 'Due', D: 'Needed by' };
  var CATS = ['Data collection', 'Emission factors', 'Scope 3 and suppliers', 'Materiality', 'Stakeholder engagement', 'Assurance', 'Disclosure and standards', 'Targets and transition plan', 'Governance', 'Systems and tools', 'Timeline', 'Other'];
  var RAGW = { red: 'Act now', amber: 'Watch', green: 'In hand', grey: 'Closed' }, ORD = { red: 0, amber: 1, green: 2, grey: 3 };
  // the stakeholder groups most ESG reports engage, offered as one-click starters
  var STARTERS = [['Investors and shareholders', 'Investors', 'A', 'High', 'High'], ['Employees and unions', 'Employees', 'C', 'High', 'Medium'], ['Customers', 'Customers', 'C', 'Medium', 'Medium'],
    ['Suppliers and contractors', 'Key suppliers', 'C', 'Medium', 'Medium'], ['Communities', 'Local communities', 'C', 'High', 'Low'], ['Regulators and government', 'Regulator', 'I', 'Medium', 'High'],
    ['Lenders and insurers', 'Banks and lenders', 'I', 'Medium', 'High'], ['NGOs and civil society', 'NGOs', 'I', 'High', 'Medium']];

  var aiSaved = false;   // set while the report's pending edits have just been saved, so the AI reads the latest figures
  var R = {}, CH = {}, S = { kind: '', id: '', box: null, e: null, type: '', open: true, q: '', grid: '' }, PEOPLE = null;

  // 🚦 the same rules as the server (netlify/lib/esg-control.mjs) and a project's RAID log
  function rag(x, td) {
    var t = x.type;
    if (t === 'R') { if (x.status === 'Closed') return 'grey'; var s = (x.p || 3) * (x.i || 3); return s >= 15 ? 'red' : s >= 8 || (x.date && x.date < td) ? 'amber' : 'green'; }
    if (t === 'A') { if (x.status === 'Does not hold') return 'red'; if (x.status === 'Holds') return 'green'; return x.date && x.date < td ? (x.impact === 'High' ? 'red' : 'amber') : x.impact === 'High' ? 'amber' : 'green'; }
    if (t === 'I') { if (x.status === 'Resolved') return 'grey'; if (x.date && x.date < td) return 'red'; return x.priority === 'Critical' || x.priority === 'High' ? 'red' : x.priority === 'Medium' ? 'amber' : 'green'; }
    if (x.status === 'Delivered') return 'grey'; if (x.status === 'At risk' || (x.date && x.date < td)) return 'red'; return 'green';
  }
  var isOpen = function (x) { return ['Closed', 'Holds', 'Resolved', 'Delivered'].indexOf(x.status) < 0; };
  var dot = function (r) { return '<i class="rd-dot rd-' + r + '" title="' + esc(RAGW[r]) + '"></i>'; };
  var opts = function (L, v, lab) { return L.map(function (o) { return '<option value="' + esc(o) + '"' + (String(o) === String(v) ? ' selected' : '') + '>' + esc(lab ? lab(o) : o || '—') + '</option>'; }).join(''); };
  var quad = function (x) { var hi = function (v) { return v === 'High'; }; return hi(x.influence) && hi(x.interest) ? 'close' : hi(x.influence) ? 'satisfied' : hi(x.interest) ? 'informed' : 'monitor'; };
  var QUAD = { close: ['Manage closely', 'High influence, high interest'], satisfied: ['Keep satisfied', 'High influence'], informed: ['Keep informed', 'High interest'], monitor: ['Monitor', 'Lower influence and interest'] };

  function show(kind, box, id, e) {
    if (!box) return;
    if (S.id !== id || S.kind !== kind) { S.type = ''; S.open = true; S.q = ''; S.grid = ''; }   // filters belong to one register
    S.kind = kind; S.box = box; S.id = id; S.e = e;
    if (R[id]) draw();
    var ch = CH[id] || 0;
    api('esgCtlGet', { id: id }).then(function (d) { if ((CH[id] || 0) !== ch) return; R[id] = d; if (S.id === id && S.box && document.body.contains(S.box)) draw(); }).catch(function (x) { if (!R[id]) box.innerHTML = '<div class="empty">Could not open this register: ' + esc(x.message || 'try again') + '</div>'; });
    if (!PEOPLE) api('esgNotePeople', {}).then(function (d) { PEOPLE = (d.people || []).map(function (p) { return p.name; }); }).catch(function () { PEOPLE = []; });
  }
  function reg() { var r = R[S.id] || { stk: [], raid: [], lessons: [] }; r.con = r.con || []; return r; }
  function owners() { var seen = {}, out = []; reg().stk.map(function (x) { return x.name; }).concat(PEOPLE || []).forEach(function (n) { var k = String(n || '').toLowerCase(); if (n && !seen[k]) { seen[k] = 1; out.push(n); } }); return out; }
  function draw() { var b = S.box; if (!b || !document.body.contains(b)) return; var y = window.scrollY; b.innerHTML = S.kind === 'stk' ? stkHtml() : S.kind === 'raid' ? raidHtml() : lessonsHtml(); wire(b); window.scrollTo(0, y); }
  function head(icon, title, text, btns) {
    return '<div class="rd-head"><div><h2>' + icon + ' ' + esc(title) + '</h2><p class="muted">' + text + '</p></div><div class="rd-acts">' + btns + '<button type="button" class="btn btn-sm" data-ec-csv>⬇ Spreadsheet (CSV)</button></div></div>';
  }
  function bar(chips, cur, ph) {
    return '<div class="rd-bar"><div class="rd-chips" role="group" aria-label="Filter">' + chips.map(function (c) { return '<button type="button" class="rd-chip' + (cur === c[0] ? ' on' : '') + '" aria-pressed="' + (cur === c[0]) + '" data-ec-f="' + esc(c[0]) + '">' + esc(c[1]) + '</button>'; }).join('') + '</div>' +
      (S.kind !== 'stk' ? '<label class="rd-tog"><input type="checkbox" data-ec-open' + (S.open ? ' checked' : '') + '> Open only</label>' : '') +
      '<input type="search" class="rd-find" data-ec-q placeholder="' + esc(ph) + '" aria-label="' + esc(ph) + '" value="' + esc(S.q) + '"></div>';
  }
  var hit = function (x, keys) { var q = S.q.toLowerCase(); return !q || keys.map(function (k) { return x[k] || ''; }).join(' ').toLowerCase().indexOf(q) >= 0; };

  /* ---------- 👥 Stakeholders ---------- */
  function stkHtml() {
    var L = reg().stk, td = today(), F = L.filter(function (x) { return (!S.grid || quad(x) === S.grid) && (!S.type || x.group === S.type) && hit(x, ['name', 'role', 'topics', 'note', 'group']); });
    var have = {}; L.forEach(function (x) { have[x.group] = 1; });
    var starters = STARTERS.filter(function (s) { return !have[s[0]]; }), nA = L.filter(function (x) { return x.raci === 'A'; }).length;
    var CN = reg().con.map(function (x) { return { name: '🧑‍💼 ' + x.name, interest: x.interest || 'High', influence: x.influence || 'High' }; });   // the consultants on the grid too (they deliver the work)
    var grid = '<div class="ec-grid" role="group" aria-label="Power and interest grid">' + ['satisfied', 'close', 'monitor', 'informed'].map(function (k) {
      var G = L.filter(function (x) { return quad(x) === k; }).concat(CN.filter(function (x) { return quad(x) === k; }));
      return '<button type="button" class="ec-cell ec-' + k + (S.grid === k ? ' on' : '') + '" data-ec-grid="' + k + '" aria-pressed="' + (S.grid === k) + '"><b>' + esc(QUAD[k][0]) + ' <em>' + G.length + '</em></b><small>' + esc(QUAD[k][1]) + '</small>' +
        '<span>' + (G.length ? G.slice(0, 4).map(function (x) { return esc(x.name); }).join(', ') + (G.length > 4 ? ' +' + (G.length - 4) : '') : '—') + '</span></button>';
    }).join('') + '<span class="ec-ay">Influence ↑</span><span class="ec-ax">Interest →</span></div>';
    var due = L.filter(function (x) { return x.next && x.next <= addDays(td, 14); }).sort(function (a, b) { return a.next < b.next ? -1 : 1; });
    var table = !F.length ? '<div class="empty rd-empty">' + (L.length ? 'Nothing matches.' : 'No stakeholders yet. Add the groups you engage (investors, employees, communities…), or start with the common ones above.') + '</div>' :
      '<div class="table-wrap"><table class="rt rd-tab"><thead><tr><th>Stakeholder</th><th>Group</th><th>RACI</th><th>Interest</th><th>Influence</th><th>Engaged by</th><th>Topics they raise</th><th>Last</th><th>Next</th><th></th></tr></thead><tbody>' +
      F.map(function (x) { var late = x.next && x.next < td;
        return '<tr><td><b class="rd-ti">' + esc(x.name) + '</b>' + (x.role ? '<small class="rd-de">' + esc(x.role) + '</small>' : '') + (x.email || x.phone ? '<small class="rd-de">' + esc([x.email, x.phone].filter(Boolean).join(' · ')) + '</small>' : '') + '</td>' +
          '<td>' + esc(x.group) + '</td><td><span class="raci raci-' + esc(x.raci) + '" title="' + esc(RACI[x.raci] || '') + '">' + esc(x.raci) + '</span></td><td>' + esc(x.interest) + '</td><td>' + esc(x.influence) + '</td><td>' + esc(x.how || '') + '</td>' +
          '<td><small>' + esc(x.topics || '') + '</small></td><td class="nowrap">' + esc(day(x.last)) + '</td><td class="nowrap' + (late ? ' rd-late' : '') + '">' + esc(day(x.next)) + '</td>' +
          '<td class="nowrap"><button type="button" class="btn btn-sm" data-ec-ed="' + esc(x.id) + '">Edit</button></td></tr>'; }).join('') + '</tbody></table></div>';
    return '<div class="raid ec">' + head('👥', 'Stakeholders', 'Everyone who affects or is affected by the organisation\'s sustainability performance: who they are, how much they care and can influence, how you engage them and what they raise (GRI 2-29, and the input to the material topics). Owners in the RAID log are picked from here.',
      '<button type="button" class="btn btn-sm btn-ai" data-ec-ai="stk">✨ Suggest with AI</button><button type="button" class="btn btn-sm btn-gold" data-ec-add>＋ Add stakeholder</button>') +
      (starters.length ? '<div class="ch-skchips"><span class="muted">Commonly engaged:</span>' + starters.map(function (s) { return '<button type="button" class="ch-skchip" data-ec-start="' + STARTERS.indexOf(s) + '">＋ ' + esc(s[1]) + '</button>'; }).join('') + '</div>' : '') +
      (L.length && nA !== 1 ? '<p class="ch-skmsg">⚠ ' + (nA ? nA + ' stakeholders are Accountable: usually one person or body (often the board) signs off the report.' : 'Nobody is Accountable yet: name who signs off the report, usually the board or its sustainability committee.') + '</p>' : '') +
      '<div class="rd-main"><section class="card rd-reg">' + bar([['', 'All']].concat(GROUPS.filter(function (g) { return have[g]; }).map(function (g) { return [g, g]; })), S.type, 'Search stakeholders…') + table + '</section>' +
      '<aside class="rd-side"><section class="card"><h3>Power and interest</h3>' + grid + '<p class="muted rd-note">Press a box to list only those stakeholders.</p></section>' +
      '<section class="card"><h3>Engagement due in the next 14 days</h3>' + (due.length ? '<ul class="rd-soon">' + due.map(function (x) { return '<li><span><b>' + esc(x.name) + '</b> ' + esc(x.how || 'engagement') + '</span><span class="' + (x.next < td ? 'rd-late' : 'muted') + '">' + esc(day(x.next)) + '</span></li>'; }).join('') + '</ul>' : '<p class="muted">Nothing due.</p>') + '</section></aside></div>' + conHtml() + '</div>';
  }

  /* ---------- 🧑‍💼 Consultants: the people doing the work internally, and the parts of the report each covers ---------- */
  var CON_AREAS = [['env', 'Environmental'], ['soc', 'Social'], ['gov', 'Governance'], ['avoid', 'Carbon avoidance and credits'], ['scope3', 'Scope 3'], ['setup', 'Setup'], ['vault', 'Sustainability Vault (evidence)'], ['qa', 'QA (quality assurance)']];
  var DIAL = [['Australia', '+61'], ['Malaysia', '+60'], ['Singapore', '+65'], ['Indonesia', '+62'], ['New Zealand', '+64'], ['Papua New Guinea', '+675'], ['Thailand', '+66'], ['Philippines', '+63'], ['Vietnam', '+84'], ['Brunei', '+673'],
    ['India', '+91'], ['Sri Lanka', '+94'], ['China', '+86'], ['Hong Kong', '+852'], ['Japan', '+81'], ['United Arab Emirates', '+971'], ['Saudi Arabia', '+966'], ['Qatar', '+974'], ['Oman', '+968'], ['Bahrain', '+973'], ['Kuwait', '+965'], ['Jordan', '+962'], ['Iran', '+98'],
    ['Rwanda', '+250'], ['Kenya', '+254'], ['Uganda', '+256'], ['Tanzania', '+255'], ['Nigeria', '+234'], ['South Africa', '+27'], ['United Kingdom', '+44'], ['Malta', '+356'], ['Germany', '+49'], ['United States or Canada', '+1']];
  var areaName = function (k) { var a = CON_AREAS.filter(function (x) { return x[0] === k; })[0]; return a ? a[1] : k; };
  function conHtml() {
    var L = reg().con;
    return '<section class="card ec-con"><div class="row" style="gap:8px;align-items:center;flex-wrap:wrap"><h3 style="margin:0">🧑‍💼 Consultants</h3><span class="muted" style="font-size:13px">The people assigned to do the work, and the parts of the report each one covers. Bumi sends her sticky notes to them, so each needs an email (their sign-in).</span><span class="sp"></span><button type="button" class="btn btn-sm" data-con-paste title="Paste several people at once, for this report or every report">📋 Paste a list</button><button type="button" class="btn btn-sm btn-gold" data-con-add>＋ Add consultant</button></div>' +
      (L.length ? '<div class="table-wrap"><table class="rt rd-tab"><thead><tr><th>Name</th><th>Role</th><th>Assigned to</th><th>Email</th><th>Phone</th><th></th></tr></thead><tbody>' + L.map(function (x) {
        return '<tr><td><b class="rd-ti">' + esc(x.name) + '</b>' + (x.kind === 'Contractor' ? '<small class="rd-de">Contractor</small>' : '') + '</td><td>' + esc(x.role || '') + '</td><td>' + ((x.areas || []).length ? (x.areas || []).map(function (a) { return '<span class="ec-area">' + esc(areaName(a)) + '</span>'; }).join(' ') : '<span class="muted">Not assigned yet</span>') + '</td>' +
          '<td>' + (x.email ? '<a href="mailto:' + esc(x.email) + '">' + esc(x.email) + '</a>' : '<span class="rd-late" title="Bumi cannot send them sticky notes until they have an email (their sign-in)">Email needed</span>') + '</td><td class="nowrap">' + (x.phone ? '<a href="tel:' + esc(String(x.phone).replace(/[\s-]/g, '')) + '">' + esc(x.phone) + '</a>' : '') + '</td><td class="nowrap"><button type="button" class="btn btn-sm" data-con-ed="' + esc(x.id) + '">Edit</button></td></tr>'; }).join('') + '</tbody></table></div>'
      : '<div class="empty rd-empty">No consultants yet. Add the people doing the work, and tick the parts of the report each one covers.</div>') + '</section>';
  }
  // 📋 many people at once: one per line, Name | Type | Role | Areas | Email | Phone (tabs, | or ; between them)
  function areasOf(t) { t = ' ' + String(t || '').toLowerCase() + ' '; var A = [];
    [['env', /\benv|\be\b/], ['soc', /\bsoc|\bs\b/], ['gov', /\bgov|\bg\b/], ['avoid', /carbon|avoid|credit/], ['scope3', /scope\s*3/], ['setup', /set\s*up/], ['vault', /vault|evidence/], ['qa', /\bqa\b|quality/]].forEach(function (r) { if (r[1].test(t)) A.push(r[0]); }); return A; }
  function parseCon(txt) {
    return String(txt || '').split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean).map(function (l) {
      var c = l.split(/\t|\s*\|\s*|\s*;\s*/).map(function (x) { return x.trim(); });
      if (/^name$/i.test(c[0])) return null;   // a header row
      var kind = /contractor/i.test(c[1] || '') ? 'Contractor' : 'Consultant', ph = String(c[5] || '').replace(/^\+\s+/, '+').trim();
      return { name: c[0] || '', kind: kind, role: c[2] || '', areas: areasOf(c[3]), email: c[4] || '', phone: ph };
    }).filter(Boolean);
  }
  function conPaste() {
    var rid = S.id;
    M.modal('<h2>📋 Paste or import a list of consultants</h2><p class="muted" style="margin:-4px 0 10px">One person per line: <b>Name | Type | Role | Areas | Email | Phone</b> (tabs or ; work too, so you can paste from a spreadsheet). Type is Consultant or Contractor. Areas: Setup, E, S, G, Carbon avoidance and credits, Scope 3, Vault, QA. Everyone needs an email: it is how they sign in and receive Bumi\'s sticky notes. Phone with its country code, e.g. +61 412 345 678. Someone already listed (same email or name) is updated, not added twice. Or import an Excel or CSV file with those columns (headings in any order). Untick anyone you do not want on this report.</p>' +
      '<form id="cpF" class="champ-form"><div class="row" style="gap:8px;align-items:center;margin:0 0 8px"><label class="btn btn-sm" style="margin:0;cursor:pointer">📥 Import from Excel or CSV<input type="file" id="cpFile" accept=".xlsx,.csv,.txt" hidden></label><span class="muted" id="cpFileName"></span></div><textarea id="cpT" rows="8" style="width:100%;font-family:inherit" placeholder="Jane Lee | Consultant | Environmental lead | E, Carbon avoidance and credits | jane@example.com | +61 412 345 678"></textarea>' +
      '<div id="cpPrev" style="margin:10px 0"></div><label class="sc-cb"><input type="checkbox" id="cpAll" checked> Add them to <b>every ESG report</b> (and the project of any report run as a project), not only this one</label>' +
      '<div class="actions"><button type="button" class="btn" data-close>Cancel</button> <button class="btn btn-gold" type="submit" id="cpGo">Add them</button></div></form>');
    var T = document.getElementById('cpT'), P = document.getElementById('cpPrev'), L = [], OFF = {};   // OFF: the people unticked (by email or name), kept while the list is edited
    var kOf = function (x) { return String(x.email || x.name || '').toLowerCase(); };
    var picked = function () { return L.filter(function (x) { return !OFF[kOf(x)]; }); };
    var prev = function () { L = parseCon(T.value); var bad = 0;
      var on = picked().length;
      P.innerHTML = L.length ? '<div class="table-wrap"><table class="rt rd-tab"><thead><tr><th><input type="checkbox" id="cpPickAll" aria-label="Include everyone"' + (on === L.length ? ' checked' : '') + '></th><th>Name</th><th>Type</th><th>Role</th><th>Areas</th><th>Email</th><th>Phone</th></tr></thead><tbody>' + L.map(function (x) {
        var okP = !x.phone || /^\+\d{1,4}[\d\s-]{4,20}$/.test(x.phone), okE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x.email || ''), inc = !OFF[kOf(x)]; if (inc && (!x.name || !okP || !okE)) bad++;
        return '<tr' + (inc ? '' : ' style="opacity:.45"') + '><td><input type="checkbox" data-pick="' + esc(kOf(x)) + '"' + (inc ? ' checked' : '') + ' aria-label="Include ' + esc(x.name || 'this person') + '"></td><td>' + (x.name ? esc(x.name) : '<span class="rd-late">Name missing</span>') + '</td><td>' + esc(x.kind) + '</td><td>' + esc(x.role) + '</td><td>' + (x.areas.length ? x.areas.map(function (a) { return '<span class="ec-area">' + esc(areaName(a)) + '</span>'; }).join(' ') : '<span class="muted">none found</span>') + '</td>' +
          '<td' + (okE ? '' : ' class="rd-late"') + '>' + (x.email ? esc(x.email) : 'Email needed') + '</td><td class="nowrap' + (okP ? '' : ' rd-late') + '">' + esc(x.phone) + (okP ? '' : ' (add the country code)') + '</td></tr>'; }).join('') + '</tbody></table></div>' + '<p class="muted" style="margin:6px 0 0">' + on + ' of ' + L.length + ' ticked to add.</p>' + (bad ? '<p class="rd-late" style="margin:6px 0 0">' + bad + ' ticked line' + (bad > 1 ? 's need' : ' needs') + ' fixing (in red) before they can be added, or untick ' + (bad > 1 ? 'them' : 'it') + '.</p>' : '') : '';
      var go = document.getElementById('cpGo'); go.disabled = !on || bad > 0; go.textContent = on ? 'Add ' + (on === 1 ? 'this person' : 'these ' + on) : 'Add them'; return bad; };
    T.oninput = prev; prev(); setTimeout(function () { T.focus(); }, 30);
    P.onchange = function (ev) { var c = ev.target; if (c.id === 'cpPickAll') { L.forEach(function (x) { if (c.checked) delete OFF[kOf(x)]; else OFF[kOf(x)] = 1; }); prev(); return; }
      var k = c.getAttribute && c.getAttribute('data-pick'); if (k == null) return; if (c.checked) delete OFF[k]; else OFF[k] = 1; prev(); };
    // 📥 an Excel (.xlsx) or CSV file: each row becomes a line in the box, its columns matched by their headings (Name, Type, Role, Areas, Email, Phone)
    document.getElementById('cpFile').onchange = function () {
      var f = this.files && this.files[0]; if (!f) return; this.value = ''; document.getElementById('cpFileName').textContent = 'Reading ' + f.name + '…';
      var put = function (rows) {
        rows = rows.map(function (r) { return r.map(function (v) { return String(v == null ? '' : v).replace(/[|;\t\r\n]+/g, ', ').trim(); }); }).filter(function (r) { return r.some(Boolean); });
        var h = (rows[0] || []).map(function (v) { return v.toLowerCase(); }), col = {}, W = { name: /name/, kind: /^type|kind|consultant or/, role: /role|title|position/, areas: /area/, email: /e-?mail/, phone: /phone|mobile|contact|tel/ };
        Object.keys(W).forEach(function (k) { var i = h.findIndex(function (x) { return W[k].test(x); }); if (i >= 0) col[k] = i; });
        var hasHead = col.name != null && col.email != null; if (!hasHead) col = { name: 0, kind: 1, role: 2, areas: 3, email: 4, phone: 5 };
        var lines = rows.slice(hasHead ? 1 : 0).map(function (r) { return ['name', 'kind', 'role', 'areas', 'email', 'phone'].map(function (k) { return col[k] != null ? r[col[k]] || '' : ''; }).join(' | '); });
        T.value = (T.value.trim() ? T.value.trim() + '\n' : '') + lines.join('\n'); prev();
        document.getElementById('cpFileName').textContent = f.name + ': ' + lines.length + ' row' + (lines.length === 1 ? '' : 's') + ' read';
      };
      var oops = function (e) { document.getElementById('cpFileName').textContent = ''; fail(e && e.message ? e : new Error('That file could not be read.')); };
      if (/\.xlsx$/i.test(f.name)) {
        var X = window.ExcelJS ? Promise.resolve(window.ExcelJS) : new Promise(function (res, rej) { var sc = document.createElement('script'); sc.src = 'vendor/exceljs.min.js?v=440'; sc.onload = function () { res(window.ExcelJS); }; sc.onerror = function () { rej(new Error('Could not load the Excel library.')); }; document.head.appendChild(sc); });
        X.then(function (EX) { return f.arrayBuffer().then(function (b) { var wb = new EX.Workbook(); return wb.xlsx.load(b).then(function () { var ws = wb.worksheets[0], rows = []; if (!ws) throw new Error('That workbook has no sheet.');
          ws.eachRow({ includeEmpty: false }, function (row) { var a = []; for (var i = 1; i <= ws.columnCount; i++) a.push(row.getCell(i).text); rows.push(a); }); put(rows); }); }); }).catch(oops);
      } else f.text().then(function (t) { put(t.split(/\r?\n/).map(function (l) { return l.split(/\t|,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(function (v) { return v.replace(/^"|"$/g, '').replace(/""/g, '"'); }); })); }).catch(oops);
    };
    document.getElementById('cpF').onsubmit = function (ev) { ev.preventDefault(); if (prev() || !picked().length) return; L = picked(); var all = document.getElementById('cpAll').checked, go = document.getElementById('cpGo'); go.disabled = true; go.textContent = 'Adding…';
      api('esgConBulk', { id: rid, all: all, people: L }).then(function (d) {
        CH[rid] = (CH[rid] || 0) + 1; if (d.reg) R[rid] = d.reg; M.closeModal(); if (S.id === rid) draw();
        var n = (d.reports || []).length, A = (d.reports || []).reduce(function (a, x) { return a + x.added; }, 0), U = (d.reports || []).reduce(function (a, x) { return a + x.updated; }, 0);
        toast(L.length + ' people: ' + A + ' added and ' + U + ' updated across ' + n + ' report' + (n === 1 ? '' : 's') + (d.projects ? ', and ' + d.projects + ' project' + (d.projects === 1 ? '' : 's') + '\' stakeholders' : ''));
      }).catch(function (e) { go.disabled = false; go.textContent = 'Add them'; fail(e); }); };
  }
  function conEdit(cid) {
    var rid = S.id, x = cid ? reg().con.filter(function (y) { return y.id === cid; })[0] : null, ph = String((x && x.phone) || ''), m = ph.match(/^(\+\d{1,4})\s*(.*)$/);
    var ctry = ((M.esg && M.esg.state && (M.esg.state().e || {}).org) || {}).country || '', d0 = (DIAL.filter(function (d) { return d[0] === ctry; })[0] || DIAL[0])[1];
    var code = m ? m[1] : d0, num = m ? m[2] : ph, areas = (x && x.areas) || [];
    M.modal('<h2>' + (x ? 'Edit consultant' : 'Add a consultant') + '</h2><form id="conF" class="champ-form">' +
      '<label>Name<input name="name" maxlength="120" required value="' + esc((x && x.name) || '') + '"></label><label>Type<select name="kind"><option>Consultant</option><option' + (x && x.kind === 'Contractor' ? ' selected' : '') + '>Contractor</option></select></label><label>Role<input name="role" maxlength="120" placeholder="e.g. Lead ESG consultant, Carbon analyst" value="' + esc((x && x.role) || '') + '"></label>' +
      '<fieldset class="ec-areas"><legend>Assigned to</legend>' + CON_AREAS.map(function (a) { return '<label class="sc-cb"><input type="checkbox" name="area" value="' + a[0] + '"' + (areas.indexOf(a[0]) >= 0 ? ' checked' : '') + '> ' + esc(a[1]) + '</label>'; }).join('') + '</fieldset>' +
      '<label>Email (their sign-in: Bumi\'s sticky notes reach them here)<input type="email" name="email" maxlength="160" required value="' + esc((x && x.email) || '') + '"></label>' +
      '<div class="row" style="gap:10px">' + ['interest', 'influence'].map(function (k) { var v = (x && x[k]) || 'High'; return '<label style="flex:1">' + (k === 'interest' ? 'Interest' : 'Influence') + '<select name="' + k + '">' + ['High', 'Medium', 'Low'].map(function (o) { return '<option' + (o === v ? ' selected' : '') + '>' + o + '</option>'; }).join('') + '</select></label>'; }).join('') + '</div>' +
      '<label for="conNum">Contact number</label><div class="row" style="gap:6px"><select name="code" aria-label="Country code" style="max-width:200px">' + DIAL.map(function (d) { return '<option value="' + d[1] + '"' + (d[1] === code ? ' selected' : '') + '>' + esc(d[0]) + ' (' + d[1] + ')</option>'; }).join('') +
        (DIAL.some(function (d) { return d[1] === code; }) ? '' : '<option value="' + esc(code) + '" selected>' + esc(code) + '</option>') + '</select><input id="conNum" name="num" inputmode="tel" maxlength="24" placeholder="412 345 678" value="' + esc(num) + '" style="flex:1"></div>' +
      '<div class="actions" style="justify-content:space-between"><span>' + (x ? '<button type="button" class="btn btn-danger" id="conDel">Delete</button>' : '') + '</span><span><button type="button" class="btn" data-close>Cancel</button> <button class="btn btn-gold" type="submit">' + (x ? 'Save' : 'Add') + '</button></span></div></form>');
    var f = document.getElementById('conF'); setTimeout(function () { f.elements.name.focus(); }, 30);
    var done = function (d, msg) { CH[rid] = (CH[rid] || 0) + 1; R[rid] = d.reg; if (document.getElementById('conF') === f) M.closeModal(); toast(msg); if (S.id === rid) draw(); };
    f.onsubmit = function (ev) { ev.preventDefault(); var E0 = f.elements, n0 = E0.num.value.replace(/^0+(?=\d)/, '').trim();   // a leading 0 (trunk prefix) is dropped after the country code
      var it = { id: x ? x.id : '', name: E0.name.value.trim(), kind: E0.kind.value, interest: E0.interest.value, influence: E0.influence.value, role: E0.role.value.trim(), email: E0.email.value.trim(), phone: n0 ? E0.code.value + ' ' + n0 : '', areas: [].filter.call(f.querySelectorAll('[name=area]'), function (c) { return c.checked; }).map(function (c) { return c.value; }) };
      var btn = f.querySelector('[type=submit]'); btn.disabled = true;
      api('esgCtlSave', { id: rid, kind: 'con', item: it }).then(function (d) { done(d, x ? 'Saved' : 'Added'); }).catch(function (e) { btn.disabled = false; fail(e); }); };
    var del = document.getElementById('conDel');
    if (del) del.onclick = function () { M.confirmBox('Delete this consultant?', '“' + esc(x.name) + '” is removed from the consultants. This cannot be undone.', 'Delete', true).then(function (ok) { if (!ok) return; api('esgCtlDel', { id: rid, kind: 'con', iid: x.id }).then(function (d) { done(d, 'Deleted'); }).catch(fail); }); };
  }

  /* ---------- 🧩 RAID log ---------- */
  function raidItems() { var td = today(), n = { R: 0, A: 0, I: 0, D: 0 }, order = { R: 0, A: 1, I: 2, D: 3 };
    return reg().raid.slice().sort(function (a, b) { return order[a.type] - order[b.type]; }).map(function (x) { return Object.assign({}, x, { ref: x.type + ++n[x.type], rag: rag(x, td), open: isOpen(x), score: x.type === 'R' ? (x.p || 3) * (x.i || 3) : 0 }); }); }
  function raidHtml() {
    var td = today(), L = raidItems(), F = L.filter(function (x) { return (!S.type || x.type === S.type) && (!S.open || x.open) && hit(x, ['title', 'detail', 'owner', 'action', 'ref']); });
    var quads = '<div class="rd-q">' + ['R', 'A', 'I', 'D'].map(function (t) {
      var Q = L.filter(function (x) { return x.type === t; }), open = Q.filter(function (x) { return x.open; }), red = Q.filter(function (x) { return x.rag === 'red'; }).length, amb = Q.filter(function (x) { return x.rag === 'amber'; }).length;
      var top = open.slice().sort(function (a, b) { return ORD[a.rag] - ORD[b.rag] || b.score - a.score; }).slice(0, 2);
      return '<button type="button" class="rd-qb rd-q' + t + (S.type === t ? ' on' : '') + '" data-ec-f="' + t + '" aria-pressed="' + (S.type === t) + '"><span class="rd-qh"><i>' + TYPES[t][2] + '</i><b>' + esc(TYPES[t][1]) + '</b><small>' + esc(ABOUT[t]) + '</small></span>' +
        '<span class="rd-qn"><b>' + open.length + '</b> open' + (red ? ' · <em class="rd-r">' + red + ' red</em>' : '') + (amb ? ' · <em class="rd-a">' + amb + ' amber</em>' : '') + '</span>' +
        '<span class="rd-qt">' + (top.length ? top.map(function (x) { return '<span>' + dot(x.rag) + esc(x.title) + '</span>'; }).join('') : '<span class="muted">None open</span>') + '</span></button>';
    }).join('') + '</div>';
    var open = L.filter(function (x) { return x.type === 'R' && x.open; }), heat = '<div class="rd-heat" role="img" aria-label="Open risks by probability and impact"><span class="rd-hy">Probability</span><div class="rd-hg">';
    for (var p = 5; p >= 1; p--) for (var i = 1; i <= 5; i++) { var n = open.filter(function (x) { return (x.p || 3) === p && (x.i || 3) === i; }).length, s = p * i; heat += '<span class="rd-h ' + (s >= 15 ? 'rd-red' : s >= 8 ? 'rd-amber' : 'rd-green') + '">' + (n || '') + '</span>'; }
    heat += '</div><span class="rd-hx">Impact →</span></div>';
    var end = addDays(td, 14), soon = L.filter(function (x) { return x.open && x.date && x.date <= end; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; }).slice(0, 8);
    var measure = function (x) { return x.type === 'R' ? '<span class="rd-sc rd-' + x.rag + '">' + x.score + '</span><small> P' + (x.p || 3) + '×I' + (x.i || 3) + '</small>' : x.type === 'I' ? esc(x.priority) : x.type === 'A' ? esc(x.impact) + ' impact' : ''; };
    var table = !F.length ? '<div class="empty rd-empty">' + (L.length ? 'Nothing matches.' : 'Nothing logged yet. Typical ESG items: a supplier not sending Scope 3 data (dependency), grid factors not yet published (assumption), a late assurance provider (risk), a data gap found by the auditor (issue).') + '</div>' :
      '<div class="table-wrap"><table class="rt rd-tab"><thead><tr><th></th><th>Ref</th><th>Type</th><th>Item</th><th>Section</th><th>Measure</th><th>Owner</th><th>Date</th><th>Status</th><th></th></tr></thead><tbody>' +
      F.map(function (x) { var late = x.open && x.date && x.date < td;
        return '<tr class="' + (x.open ? '' : 'tdone') + '"><td>' + dot(x.rag) + '</td><td class="nowrap"><b>' + esc(x.ref) + '</b></td><td><span class="rd-t rd-t' + x.type + '">' + TYPES[x.type][2] + ' ' + esc(TYPES[x.type][0]) + '</span></td>' +
          '<td><b class="rd-ti">' + esc(x.title) + '</b>' + (x.detail ? '<small class="rd-de">' + esc(x.detail) + '</small>' : '') + (x.action ? '<small class="rd-de">→ ' + esc(x.action) + '</small>' : '') + '</td>' +
          '<td>' + (x.area && x.area !== 'other' ? '<a href="#esg/' + esc(S.id) + '/' + esc(x.area) + '">' + esc(AREA[x.area] || x.area) + '</a>' : esc(AREA.other)) + '</td><td class="nowrap">' + measure(x) + '</td><td>' + esc(x.owner || '') + '</td>' +
          '<td class="nowrap' + (late ? ' rd-late' : '') + '">' + (x.date ? '<small>' + esc(DL[x.type]) + '</small><br>' + esc(day(x.date)) : '') + '</td><td>' + esc(x.status) + '</td>' +
          '<td class="nowrap"><button type="button" class="btn btn-sm" data-ec-ed="' + esc(x.id) + '">Edit</button></td></tr>'; }).join('') + '</tbody></table></div>';
    var add = S.type ? '<button type="button" class="btn btn-sm btn-gold" data-ec-add="' + S.type + '">＋ Add ' + esc(TYPES[S.type][0].toLowerCase()) + '</button>' :
      '<details class="rd-addm"><summary class="btn btn-sm btn-gold rd-add">＋ Add…</summary><div class="rd-addl" role="menu">' + ['R', 'A', 'I', 'D'].map(function (t) { return '<button type="button" role="menuitem" data-ec-add="' + t + '">' + TYPES[t][2] + ' ' + esc(TYPES[t][0]) + '</button>'; }).join('') + '</div></details>';
    return '<div class="raid ec">' + head('🧩', 'RAID log', 'Risks, assumptions, issues and dependencies for this report, each against the section it affects. The same rules as a project\'s RAID log: red to act now, amber to watch. An item with an owner and a date shows in that person\'s 🎯 Today.', '<button type="button" class="btn btn-sm btn-ai" data-ec-ai="raid">✨ Find with AI</button>' + add) + quads +
      '<div class="rd-main"><section class="card rd-reg">' + bar([['', 'All'], ['R', 'Risks'], ['A', 'Assumptions'], ['I', 'Issues'], ['D', 'Dependencies']], S.type, 'Search the RAID log…') + table + '</section>' +
      '<aside class="rd-side"><section class="card"><h3>Risk heat map</h3>' + heat + '<p class="muted rd-note">Open risks by probability and impact. Red: act now.</p></section>' +
      '<section class="card"><h3>Due in the next 14 days</h3>' + (soon.length ? '<ul class="rd-soon">' + soon.map(function (x) { return '<li>' + dot(x.rag) + '<span><b>' + esc(x.ref) + '</b> ' + esc(x.title) + '</span><span class="' + (x.date < td ? 'rd-late' : 'muted') + '">' + esc(day(x.date)) + '</span></li>'; }).join('') + '</ul>' : '<p class="muted">Nothing due.</p>') + '</section></aside></div></div>';
  }

  /* ---------- 📘 Lessons learned: the same page as a project's (add, ✨ suggest, 📚 library, 📄 the illustrated report and the 90-second video) ---------- */
  var LL = {};   // report id → { lib, rep (undefined: loading), hide: {}, open: {} }
  var llOf = function (id) { var o = LL[id] = LL[id] || { lib: null, rep: undefined, hide: {}, open: {} };
    if (!o.loading) { o.loading = 1; api('esgLessonsLibrary', { id: id, limit: 12 }).then(function (r) { o.lib = r; if (S.id === id && S.kind === 'lessons') draw(); }).catch(function () { o.lib = { lessons: [] }; });
      api('esgLessonsReportGet', { id: id }).then(function (r) { o.rep = r.report || null; if (S.id === id && S.kind === 'lessons') draw(); }).catch(function () { o.rep = null; }); }
    return o; };
  var dmy = function (ms) { return new Date(ms).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' }); };
  function catBars(L) {   // went well / to improve, by category (drawn, no chart library)
    var by = {}; L.forEach(function (x) { var k = x.cat || 'Other'; by[k] = by[k] || [0, 0]; by[k][x.kind === 'Went well' ? 0 : 1]++; });
    var K = Object.keys(by).sort(function (a, b) { return (by[b][0] + by[b][1]) - (by[a][0] + by[a][1]); }).slice(0, 8), mx = Math.max.apply(null, K.map(function (k) { return by[k][0] + by[k][1]; }).concat([1]));
    return K.length ? '<div class="ec-bars" role="img" aria-label="Lessons by category">' + K.map(function (k) { var w = by[k][0] / mx * 100, i = by[k][1] / mx * 100;
      return '<div class="ec-bar"><span>' + esc(k) + '</span><i><b class="g" style="width:' + w + '%"></b><b class="r" style="width:' + i + '%"></b></i><em>' + (by[k][0] ? '👍 ' + by[k][0] : '') + (by[k][1] ? ' 🔧 ' + by[k][1] : '') + '</em></div>'; }).join('') + '</div>' : '';
  }
  function lessonsHtml() {
    var id = S.id, o = llOf(id), L = reg().lessons, F = L.filter(function (x) { return (!S.type || x.kind === S.type || x.cat === S.type) && (!S.open || x.status !== 'Actioned') && hit(x, ['title', 'what', 'cause', 'next', 'owner', 'cat']); });
    var w = L.filter(function (x) { return x.kind === 'Went well'; }).length, used = {}; L.forEach(function (x) { if (x.ref) used[x.ref] = 1; });
    var sug = ((o.lib || {}).lessons || []).filter(function (x) { var k = x.rid + ':' + x.iid; return !used[k] && !o.hide[k]; }).slice(0, 6);
    var item = function (x) { var op = o.open[x.id], pos = x.kind === 'Went well';
      return '<div class="ll-item ' + (pos ? 'pos' : 'neg') + (x.status === 'Actioned' ? ' ec-done' : '') + '"><div class="ll-ih" data-ec-llo="' + esc(x.id) + '" role="button" tabindex="0" aria-expanded="' + !!op + '"><span class="ll-dot">' + (pos ? '👍' : '🔧') + '</span><b>' + esc(x.title || x.what.slice(0, 90)) + '</b>' +
        '<span class="ll-tag">' + esc(x.cat) + '</span>' + (x.area && x.area !== 'other' ? '<span class="ll-tag">' + esc(AREA[x.area] || x.area) + '</span>' : '') + (x.source === 'ai' ? '<span class="ll-tag">✨ AI</span>' : x.source === 'library' ? '<span class="ll-tag" title="' + esc(x.from) + '">📚 ' + esc(x.from) + '</span>' : '') +
        '<span class="sp"></span><span class="ll-tag">' + (x.status === 'Actioned' ? '✓ Actioned' : 'Captured') + '</span></div>' +
        (op ? '<div class="ll-body"><p><b>What happened:</b> ' + esc(x.what) + '</p>' + (x.cause ? '<p><b>Root cause:</b> ' + esc(x.cause) + '</p>' : '') + (x.next ? '<p><b>Next time:</b> ' + esc(x.next) + '</p>' : '') +
          '<p class="muted" style="font-size:12px">' + esc([x.owner, x.date ? day(x.date) : ''].filter(Boolean).join(' · ')) + '</p><div class="ll-ib"><button type="button" class="btn btn-sm" data-ec-ed="' + esc(x.id) + '">✎ Edit</button><button type="button" class="btn btn-sm" data-ec-llact="' + esc(x.id) + '">' + (x.status === 'Actioned' ? '↺ Not actioned yet' : '✓ Mark actioned') + '</button></div></div>' : '') + '</div>'; };
    return '<div class="ec ll-esg"><div class="card ll-top"><div class="ll-h"><div><h3 style="margin:0">📘 Lessons learned</h3><p class="muted" style="margin:2px 0 0;font-size:12.5px">Capture lessons as the reporting cycle runs: data collection, emission factors, suppliers, materiality, assurance and disclosure. Every ESG report in Project Champ learns from the library.</p></div><span class="sp"></span>' +
        '<button class="btn btn-sm" data-ec-add type="button">＋ Add a lesson</button><button class="btn btn-sm" data-ec-ai="lessons" type="button" title="The AI reads this report\'s gaps, figures, RAID log, notes and stakeholders, and drafts lessons for you to tick">✨ Suggest lessons</button>' +
        '<button class="btn btn-sm" data-ec-lib type="button">📚 Lessons library</button><button class="btn btn-sm btn-gold" data-ec-llrep type="button" title="The AI writes a 4-page illustrated lessons-learned report, with a 90-second video">📄 ' + (o.rep ? 'Rewrite the report' : 'Write the report') + '</button><button type="button" class="btn btn-sm" data-ec-csv>⬇ CSV</button></div>' +
        '<div class="ll-stat"><span>📘 <b>' + L.length + '</b> lesson' + (L.length === 1 ? '' : 's') + '</span><span>👍 ' + w + ' to repeat</span><span>🔧 ' + (L.length - w) + ' to improve</span><span>✓ ' + L.filter(function (x) { return x.status === 'Actioned'; }).length + ' actioned</span>' +
          (o.rep ? '<button class="ll-link" data-ec-llopen type="button">📄 Open the report (' + esc(dmy(o.rep.at)) + ') ›</button>' : o.rep === undefined ? '<span class="muted">Loading the report…</span>' : '') + '</div>' + catBars(L) + '</div>' +
      (sug.length ? '<div class="card ll-past"><h4 style="margin:0 0 4px">📚 From other ESG reports <small class="muted" style="font-weight:400">lessons other companies learned that fit this one</small></h4><div class="ll-cards">' + sug.map(function (x) { var k = x.rid + ':' + x.iid;
        return '<div class="ll-card ' + (x.kind === 'Went well' ? 'pos' : 'neg') + '"><div class="ll-ct"><b>' + esc(x.what.slice(0, 110)) + '</b><small class="muted">' + esc([x.company, x.industry, x.cat].filter(Boolean).join(' · ')) + '</small></div>' + (x.next ? '<p>➜ ' + esc(x.next) + '</p>' : '') +
          '<div class="ll-use"><button class="btn btn-sm" data-ec-libadd="' + esc(k) + '">＋ Lesson</button><button class="btn btn-sm" data-ec-librisk="' + esc(k) + '">⚠ As a risk</button><button class="btn btn-sm" data-ec-libno="' + esc(k) + '" title="Not relevant here">✕</button></div></div>'; }).join('') + '</div></div>' : '') +
      '<div class="card">' + bar([['', 'All'], ['To improve', '🔧 To improve'], ['Went well', '👍 Went well']], S.type, 'Search the lessons…') +
      '<div class="ll-log">' + (F.length ? F.slice().sort(function (a, b) { return (b.at || 0) - (a.at || 0); }).map(item).join('') : '<div class="dm-empty">' + (L.length ? 'Nothing matches.' : 'No lessons yet. Add one as soon as something teaches the team something, or press ✨ Suggest lessons and the AI drafts them from this report.') + '</div>') + '</div></div></div>';
  }
  function saveLesson(rid, it, ok) { return api('esgCtlSave', { id: rid, kind: 'lessons', item: it }).then(function (d) { CH[rid] = (CH[rid] || 0) + 1; R[rid] = d.reg; if (S.id === rid) draw(); if (ok) toast(ok); return d; }); }
  function fromLib(x, how, rid) {   // rid: the report it is added to (the one the library was opened for); rejects on failure so the button can be pressed again
    rid = rid || S.id; var k = x.rid + ':' + x.iid;
    if (how === 'risk') return api('esgCtlSave', { id: rid, kind: 'raid', item: { type: 'R', title: (x.what || '').slice(0, 190), detail: 'From ' + x.company + (x.cause ? ': ' + x.cause : ''), area: x.area || 'other', action: x.next || '', p: 3, i: 3, date: addDays(today(), 14) } })
      .then(function (d) { CH[rid] = (CH[rid] || 0) + 1; R[rid] = d.reg; llOf(rid).hide[k] = 1; if (S.id === rid) draw(); toast('Added to the RAID log as a risk'); }, function (e) { fail(e); throw e; });
    return saveLesson(rid, { kind: x.kind, cat: x.cat, area: x.area, what: x.what, cause: x.cause, next: x.next, status: 'Captured', date: today(), source: 'library', ref: k, from: x.company }, 'Lesson added from ' + x.company).catch(function (e) { fail(e); throw e; });
  }
  function libraryModal() {
    var rid = S.id;
    M.modal('<h2>📚 Lessons library</h2><p class="muted" style="margin:-4px 0 8px">Every lesson from the other ESG reports in Project Champ, closest to this one first (same industry and country). Search, then reuse one here.</p><input id="ecLlQ" type="search" placeholder="🔎 e.g. supplier data, grid factor, assurance, materiality" style="width:100%"><div id="ecLlL" style="margin-top:10px"><p class="muted">Loading…</p></div><div class="actions"><button class="btn" data-close type="button">Close</button></div>');
    var show = function (q) { api('esgLessonsLibrary', { id: rid, q: q, limit: 60 }).then(function (r) { var box = document.getElementById('ecLlL'); if (!box) return;
      box.innerHTML = (r.lessons.length ? r.lessons.map(function (x) { return '<div class="ll-card ' + (x.kind === 'Went well' ? 'pos' : 'neg') + '"><div class="ll-ct"><b>' + esc(x.what.slice(0, 140)) + '</b><small class="muted">' + esc([x.company, x.industry, x.country, x.cat].filter(Boolean).join(' · ')) + '</small></div>' + (x.next ? '<p><small>➜ ' + esc(x.next) + '</small></p>' : '') +
        '<div class="ll-use"><button class="btn btn-sm" data-ecpick="' + esc(x.rid + ':' + x.iid) + '">＋ Use as a lesson here</button></div></div>'; }).join('') : '<p class="muted">' + (q ? 'Nothing found.' : 'No lessons in the other ESG reports yet.') + '</p>') + '<p class="muted" style="font-size:12px">' + r.total + ' lesson' + (r.total === 1 ? '' : 's') + ' in the library.</p>';
      box.querySelectorAll('[data-ecpick]').forEach(function (b) { b.onclick = function () { var x = r.lessons.filter(function (y) { return y.rid + ':' + y.iid === b.getAttribute('data-ecpick'); })[0]; if (!x) return; b.disabled = true; fromLib(x, 'lesson', rid).then(function () { b.textContent = '✓ Added'; }, function () { b.disabled = false; }); }; }); }).catch(fail); };
    var t; document.getElementById('ecLlQ').oninput = function () { clearTimeout(t); var q = this.value; t = setTimeout(function () { show(q); }, 350); }; show('');
  }
  function writeReport() {
    if (!aiSaved) { var me0 = S.id; return (M.esgFlush ? M.esgFlush() : Promise.resolve()).then(function () { if (S.id === me0) { aiSaved = true; try { writeReport(); } finally { aiSaved = false; } } }, function (e) { toast('Your latest changes are not saved yet, so the AI would read older figures: ' + ((e && e.message) || 'try again'), true); }); }
    var rid = S.id; if (reg().lessons.length < 2) return toast('Add at least two lessons first (or press ✨ Suggest lessons), then write the report.', true);
    if (!M.esgBg) return toast('Reload the page to use the AI.', true);
    M.modal('<h2>📄 The lessons-learned report</h2><p class="muted" style="margin:-4px 0 10px">The AI reads the lessons, the report\'s figures, the RAID log, the notes and the stakeholders, and writes a 4-page illustrated report with a 90-second video. This takes a minute or two.</p><div id="ecLlW" class="rd-wait"><span class="spin"></span> ✨ Writing the report…</div>');
    M.esgBg({ mode: 'esgLessonsReport', esg: rid }, function (r) { var o = llOf(rid); o.rep = r.report; if (document.getElementById('ecLlW')) M.closeModal(); if (S.id === rid) draw(); openReport(r.report); },
      function (e) { var w = document.getElementById('ecLlW'); if (w) w.outerHTML = '<p class="err">' + esc(e.message) + '</p><div class="actions"><button class="btn" data-close type="button">Close</button></div>'; else toast(e.message, true); });
  }
  // 📄 the report: four A4 pages in the project report's style (the same .ll-* look), printable, as Word, with the 90-second video
  function openReport(rep) {
    if (!rep) return; var D = rep.data, F = rep.facts, K = M.lessonsKit || {}, ic = function (k) { return K.icon ? K.icon(k, 30) : ''; };
    var old = document.getElementById('llDoc'); if (old) old.remove();
    var kpi = function (lab, val, sub, cls) { return '<div class="ll-k ' + (cls || '') + '"><small>' + esc(lab) + '</small><b>' + esc(val) + '</b><span>' + esc(sub || '') + '</span></div>'; };
    var tone = function (v) { return v >= 70 ? 'good' : v >= 50 ? 'warn' : 'bad'; };
    var foot = function (n) { return '<div class="ll-foot"><span>' + esc(D.title) + ' · ' + esc(F.project) + '</span><span>Project Champ · page ' + n + ' of 4</span></div>'; };
    var cards = function (arr, cls) { return (arr || []).map(function (x) { return '<div class="ll-rc ' + cls + '">' + ic(x.icon) + '<div><b>' + esc(x.title) + '</b><p>' + esc(x.detail) + '</p>' + (x.cause ? '<p class="ll-cause"><b>Root cause:</b> ' + esc(x.cause) + '</p>' : '') + '</div></div>'; }).join(''); };
    var bars = function (rows) { var mx = Math.max.apply(null, rows.map(function (r) { return r[1]; }).concat([1])); return '<div class="ec-bars">' + rows.map(function (r) { return '<div class="ec-bar"><span>' + esc(r[0]) + '</span><i><b class="' + (r[2] || 'g') + '" style="width:' + (r[1] / mx * 100) + '%"></b></i><em>' + esc(r[3] != null ? r[3] : r[1]) + '</em></div>'; }).join('') + '</div>'; };
    var byCat = Object.keys(F.by_cat || {}).map(function (k) { return [k, F.by_cat[k][0] + F.by_cat[k][1], F.by_cat[k][1] >= F.by_cat[k][0] ? 'r' : 'g', '👍 ' + F.by_cat[k][0] + '  🔧 ' + F.by_cat[k][1]]; }).sort(function (a, b) { return b[1] - a[1]; });
    var story = K.parts5 ? K.parts5(D) : [];
    var html = '<div id="llDoc" class="ll-doc"><div class="ll-bar"><b>📄 ' + esc(D.title) + '</b><span class="sp"></span>' +
      (K.video ? '<button class="btn btn-sm" id="llVid" type="button">🎬 Play the 90-second video</button>' : '') + '<button class="btn btn-sm" id="llPrint" type="button">🖨 Print or save as PDF</button><button class="btn btn-sm" id="llWord" type="button">⬇ Word</button><button class="btn btn-sm" id="llClose" type="button">✕ Close</button></div><div class="ll-pages">' +
      '<section class="ll-pg"><div class="ll-cover"><small>LESSONS LEARNED · ' + esc((F.year || '') + ' · ' + dmy(rep.at)) + '</small><h1>' + esc(D.title) + '</h1><p>' + esc(D.subtitle) + '</p></div><p class="ll-head">' + esc(D.headline) + '</p>' +
        '<div class="ll-kpis">' + kpi('Environment', F.env + ' / 100', '', tone(F.env)) + kpi('Social', F.soc + ' / 100', '', tone(F.soc)) + kpi('Governance', F.gov + ' / 100', '', tone(F.gov)) + kpi('Report readiness', (F.readiness != null ? F.readiness + '%' : '–'), F.lessons + ' lessons · ' + F.actioned + ' actioned', tone(F.readiness || 0)) + '</div>' +
        '<div class="ll-two"><div>' + (D.story || []).map(function (x) { return '<p>' + esc(x) + '</p>'; }).join('') + '</div><div class="ll-gr"><h4>Scores out of 100</h4>' + bars([['Environment', F.env, F.env >= 50 ? 'g' : 'r'], ['Social', F.soc, F.soc >= 50 ? 'g' : 'r'], ['Governance', F.gov, F.gov >= 50 ? 'g' : 'r'], ['Overall ESG', F.esg, F.esg >= 50 ? 'g' : 'r']]) + '</div></div>' + foot(1) + '</section>' +
      '<section class="ll-pg"><h2 class="ll-h2 good">👍 What went well</h2><div class="ll-rcs">' + cards(D.went_well, 'good') + '</div>' + (D.quote ? '<blockquote class="ll-q">“' + esc(D.quote) + '”</blockquote>' : '') + foot(2) + '</section>' +
      '<section class="ll-pg"><h2 class="ll-h2 bad">🔧 What to improve</h2><div class="ll-rcs">' + cards(D.went_wrong, 'bad') + '</div><div class="ll-gr"><h4>Lessons by category</h4>' + bars(byCat) + '</div>' + foot(3) + '</section>' +
      '<section class="ll-pg"><h2 class="ll-h2">➜ Recommendations for next year</h2><table class="ll-rec"><thead><tr><th>#</th><th>Recommendation</th><th>Owner</th><th>When</th><th>Applies to</th></tr></thead><tbody>' + (D.recommendations || []).map(function (r, i) { return '<tr><td>' + (i + 1) + '</td><td><b>' + esc(r.title) + '</b><br><small>' + esc(r.detail) + '</small></td><td>' + esc(r.owner) + '</td><td>' + esc(r.when) + '</td><td>' + esc(r.applies_to) + '</td></tr>'; }).join('') + '</tbody></table>' +
        '<div class="ll-two"><div><h4>📚 Checklist for next year\'s report</h4><ul class="ll-chk">' + (D.reuse || []).map(function (x) { return '<li>☐ ' + esc(x) + '</li>'; }).join('') + '</ul></div><div><h4>🎬 The story in 90 seconds</h4><div class="ll-story">' + story.map(function (s, i) { return '<p><b>' + (i + 1) + '. ' + esc(s.head) + '</b><br><small>' + esc(s.say) + '</small></p>'; }).join('') + '</div></div></div>' +
        '<p class="muted" style="font-size:11px;margin-top:10px">Written by AI from this report\'s lessons, figures and registers. Check it before you share it.</p>' + foot(4) + '</section></div></div>';
    document.body.insertAdjacentHTML('beforeend', html); document.body.classList.add('ll-open');
    var close = function () { var d = document.getElementById('llDoc'); if (d) d.remove(); document.body.classList.remove('ll-open'); if (K.stop) K.stop(); };
    document.getElementById('llClose').onclick = close;
    document.getElementById('llPrint').onclick = function () { window.print(); };
    document.getElementById('llWord').onclick = function () { word(rep).then(function (b) { var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = ('Lessons learned - ' + F.project).replace(/[\\/:*?"<>|]+/g, '-').slice(0, 90) + '.docx'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 800); }).catch(fail); };
    var vb = document.getElementById('llVid'); if (vb) vb.onclick = function () { K.video(rep); };
  }
  var loadJs = function (src, ok) { return ok() ? Promise.resolve() : new Promise(function (res, rej) { var s0 = document.createElement('script'); s0.src = src; s0.onload = function () { ok() ? res() : rej(new Error('Could not load ' + src)); }; s0.onerror = function () { rej(new Error('Could not load the Word maker. Check the connection and try again.')); }; document.head.appendChild(s0); }); };
  function word(rep) {
    var D = rep.data, F = rep.facts;
    return loadJs('vendor/docx.iife.js?v=951', function () { return !!window.docx; }).then(function () {
      var X = window.docx, P = function (t, o) { return new X.Paragraph(Object.assign({ children: [new X.TextRun(Object.assign({ text: String(t || '') }, (o && o.run) || {}))] }, o || {})); }, H = function (t) { return new X.Paragraph({ text: t, heading: X.HeadingLevel.HEADING_2 }); };
      var kids = [new X.Paragraph({ text: D.title, heading: X.HeadingLevel.TITLE }), P(D.subtitle), P(F.project + (F.year ? ' · ' + F.year : '')), P(D.headline, { run: { bold: true } }),
        P('Environment ' + F.env + ' · Social ' + F.soc + ' · Governance ' + F.gov + ' (out of 100) · report readiness ' + (F.readiness != null ? F.readiness + '%' : '–') + ' · ' + F.lessons + ' lessons, ' + F.actioned + ' actioned')]
        .concat((D.story || []).map(function (x) { return P(x); })).concat([H('What went well')]).concat([].concat.apply([], (D.went_well || []).map(function (x) { return [P(x.title, { run: { bold: true } }), P(x.detail)]; })))
        .concat([H('What to improve')]).concat([].concat.apply([], (D.went_wrong || []).map(function (x) { return [P(x.title, { run: { bold: true } }), P(x.detail), P('Root cause: ' + (x.cause || ''), { run: { italics: true } })]; })))
        .concat([H('Recommendations for next year')]).concat((D.recommendations || []).map(function (r, i) { return P((i + 1) + '. ' + r.title + ': ' + r.detail + ' (' + [r.owner, r.when, r.applies_to].filter(Boolean).join(' · ') + ')'); }))
        .concat([H('Checklist for next year\'s report')]).concat((D.reuse || []).map(function (x) { return P('☐ ' + x); })).concat(D.quote ? [P('“' + D.quote + '”', { run: { italics: true } })] : []);
      return X.Packer.toBlob(new X.Document({ creator: 'Project Champ', title: D.title, sections: [{ children: kids }] }));
    });
  }

  /* ---------- the edit form (one modal for all three) ---------- */
  function edit(id, type, preset) {
    var kind = S.kind, rid = S.id, L = reg()[kind], x = id ? L.filter(function (y) { return y.id === id; })[0] : null, td = today();
    if (id && !x) return;
    if (kind === 'raid') type = x ? x.type : type || 'R';
    var v = x || preset || (kind === 'stk' ? { group: 'Other', raci: 'I', interest: 'Medium', influence: 'Medium' } : kind === 'raid' ? { type: type, p: 3, i: 3, impact: 'Medium', priority: 'Medium', status: STATUS[type][0], area: 'other', date: addDays(td, 14) } : { kind: 'To improve', cat: 'Data collection', area: 'other', status: 'Captured', date: td });
    var inp = function (k, lab, t, ph, req) { return '<label>' + esc(lab) + '<input name="' + k + '" type="' + (t || 'text') + '" value="' + esc(v[k] == null ? '' : v[k]) + '"' + (ph ? ' placeholder="' + esc(ph) + '"' : '') + (req ? ' required' : '') + (k === 'owner' ? ' list="ecOwners"' : '') + ' maxlength="200"></label>'; };
    var sel = function (k, lab, L2, labf) { return '<label>' + esc(lab) + '<select name="' + k + '">' + opts(L2, v[k], labf) + '</select></label>'; };
    var MAXL = { topics: 400, note: 800 };   // the same limits as the server
    var area = function (k, lab, ph) { return '<label>' + esc(lab) + '<textarea name="' + k + '" rows="3" maxlength="' + (MAXL[k] || 1200) + '" placeholder="' + esc(ph || '') + '">' + esc(v[k] || '') + '</textarea></label>'; };
    var two = function (a, b) { return '<div class="champ-2">' + a + b + '</div>'; };
    var areaSel = sel('area', 'Section it affects', Object.keys(AREA), function (k) { return AREA[k]; });
    var F, title;
    if (kind === 'stk') { title = '👥 ' + (x ? 'Edit stakeholder' : 'New stakeholder');
      F = two(inp('name', 'Name or group', '', 'e.g. Bursa Malaysia, Employees, Kampung Ulu community', true), sel('group', 'Stakeholder group', GROUPS)) + inp('role', 'Role or contact person') +
        two(sel('raci', 'Part in the report (RACI)', ['R', 'A', 'C', 'I'], function (k) { return k + ' – ' + RACI[k]; }), sel('how', 'How you engage them', METHODS)) +
        two(sel('interest', 'Interest in your ESG performance', HML), sel('influence', 'Influence on the organisation', HML)) + area('topics', 'Topics they raise', 'e.g. Scope 3, wages in the supply chain, river water quality') +
        two(inp('last', 'Last engaged', 'date'), inp('next', 'Next engagement', 'date')) + two(inp('email', 'Email', 'email'), inp('phone', 'Phone', 'tel')) + area('note', 'Notes');
    } else if (kind === 'raid') { title = TYPES[type][2] + ' ' + (x ? 'Edit ' : 'New ') + TYPES[type][0].toLowerCase();
      var what = { R: 'What could go wrong?', A: 'What the report takes as true, e.g. the 2025 grid factor is published by March', I: 'What happened?', D: 'What you need from outside, e.g. Scope 3 figures from the top 10 suppliers' }[type];
      F = inp('title', TYPES[type][0], '', what, true) + area('detail', type === 'A' ? 'How it will be checked' : 'Details') + areaSel +
        (type === 'R' ? two(sel('p', 'Probability (1 to 5)', [1, 2, 3, 4, 5]), sel('i', 'Impact (1 to 5)', [1, 2, 3, 4, 5])) : type === 'A' ? sel('impact', 'Impact if it does not hold', HML) : type === 'I' ? sel('priority', 'Priority', ['Critical', 'High', 'Medium', 'Low']) : '') +
        two(inp('owner', 'Owner', '', 'From the stakeholders or the team'), inp('date', DL[type], 'date')) + sel('status', 'Status', STATUS[type]) + area('action', type === 'I' ? 'Resolution' : 'Action', 'What will be done, by whom');
    } else { title = '📘 ' + (x ? 'Edit lesson' : 'New lesson');
      F = inp('title', 'Lesson (short title)', '', 'e.g. Ask suppliers for data in Q1, not Q3') + two(sel('kind', 'Kind', ['To improve', 'Went well']), sel('cat', 'Category', CATS)) + area('what', 'What happened', 'e.g. Fuel card data came in three formats and took two weeks to clean') + area('cause', 'Why (root cause)') +
        area('next', 'Next time', 'What to do differently, or keep doing') + areaSel + two(inp('owner', 'Owner'), inp('date', 'Date', 'date')) + sel('status', 'Status', ['Captured', 'Actioned']);
    }
    M.modal('<h2>' + esc(title) + '</h2><form id="ecF" class="champ-form">' + F + '<datalist id="ecOwners">' + owners().map(function (n) { return '<option value="' + esc(n) + '">'; }).join('') + '</datalist>' +
      '<div class="actions" style="justify-content:space-between"><span>' + (x ? '<button type="button" class="btn btn-danger" id="ecDel">Delete</button>' : '') + '</span><span><button type="button" class="btn" data-close>Cancel</button> <button class="btn btn-gold" type="submit">Save</button></span></div></form>');
    var f = document.getElementById('ecF'); setTimeout(function () { var q = f.querySelector('input,textarea'); if (q) q.focus(); }, 30);
    f.onsubmit = function (ev) { ev.preventDefault(); var o = { id: x ? x.id : '' }; if (kind === 'raid') o.type = type;
      Array.prototype.forEach.call(f.elements, function (el) { if (el.name) o[el.name] = el.value.trim(); });
      var btn = f.querySelector('[type=submit]'); btn.disabled = true;
      api('esgCtlSave', { id: rid, kind: kind, item: o }).then(function (d) { done(d, x ? 'Saved' : 'Added'); }).catch(function (e) { btn.disabled = false; fail(e); }); };
    // the answer belongs to the report the form was opened on, whatever is on screen now
    var done = function (d, msg) { CH[rid] = (CH[rid] || 0) + 1; R[rid] = d.reg; if (document.getElementById('ecF') === f) M.closeModal(); toast(msg); if (S.id === rid) draw(); };
    var del = document.getElementById('ecDel');
    if (del) del.onclick = function () { M.confirmBox('Delete this item?', '“' + esc(x.name || x.title || x.what || '') + '” is removed from the register. This cannot be undone.', 'Delete', true).then(function (ok) { if (!ok) return;
      api('esgCtlDel', { id: rid, kind: kind, iid: x.id }).then(function (d) { done(d, 'Deleted'); }).catch(fail); }); };
  }

  /* ---------- ✨ the AI suggests stakeholders or RAID items from the report; the ticked ones are added one by one ---------- */
  function aiSuggest(kind) {
    if (!M.esgAi) return toast('Reload the page to use the AI.', true);
    if (!aiSaved) { var me0 = S.id; return (M.esgFlush ? M.esgFlush() : Promise.resolve()).then(function () { if (S.id === me0) { aiSaved = true; try { aiSuggest(kind); } finally { aiSaved = false; } } }, function (e) { toast('Your latest changes are not saved yet, so the AI would read older figures: ' + ((e && e.message) || 'try again'), true); }); }
    var rid = S.id, stk = kind === 'stk', les = kind === 'lessons';
    M.esgAi.pick({ title: les ? '✨ Lessons suggested by AI' : stk ? '✨ Stakeholders suggested by AI' : '✨ RAID items found by AI', intro: les ? 'Champ reads this report\'s gaps, figures, RAID log, notes and stakeholders, and drafts lessons: what went well and what to improve.' : stk ? 'Champ looks at the industry, the country, the operations and the material topics for the groups you should engage.' : 'Champ reads the report\'s gaps and figures for risks, assumptions, issues and dependencies to producing it.',
      payload: { mode: 'esgSuggest', esg: rid, what: kind },
      rows: function (r) { return (r.items || []).map(function (x) { return { value: x, html: les
        ? '<b>' + (x.kind === 'Went well' ? '👍 ' : '🔧 ') + esc(x.what || '') + '</b> <span class="muted">' + esc(x.cat || '') + (x.area && AREA[x.area] ? ' · ' + esc(AREA[x.area]) : '') + '</span><small>' + (x.cause ? 'Why: ' + esc(x.cause) + ' ' : '') + (x.next ? '➜ ' + esc(x.next) : '') + '</small>'
        : stk
        ? '<b>' + esc(x.name) + '</b> <span class="muted">' + esc(x.group || '') + (x.raci ? ' · ' + esc(x.raci) : '') + ' · interest ' + esc(x.interest || '') + ', influence ' + esc(x.influence || '') + '</span><small>' + esc(x.topics || '') + (x.why ? ' – ' + esc(x.why) : '') + '</small>'
        : '<span class="rd-t rd-t' + esc(x.type) + '">' + ((TYPES[x.type] || TYPES.R)[2]) + ' ' + esc((TYPES[x.type] || TYPES.R)[0]) + '</span> <b>' + esc(x.title) + '</b>' + (x.area && AREA[x.area] ? ' <span class="muted">· ' + esc(AREA[x.area]) + '</span>' : '') + '<small>' + esc(x.detail || x.why || '') + (x.action ? ' → ' + esc(x.action) : '') + '</small>' }; }); },
      apply: function (L) { var n = 0, td = today();
        return L.reduce(function (p, x) { return p.then(function () { if (x._saved) return; var it = Object.assign({}, x); delete it.why; delete it._saved; if (les) { it.status = 'Captured'; it.date = td; it.source = 'ai'; } else if (!stk) { it.date = it.date || addDays(td, 14); it.status = ''; }
          return api('esgCtlSave', { id: rid, kind: kind, item: it }).then(function (d) { x._saved = true; n++; CH[rid] = (CH[rid] || 0) + 1; R[rid] = d.reg; }); }); }, Promise.resolve())
          .then(function () { if (S.id === rid) draw(); return n; }, function (e) { if (S.id === rid) draw(); throw e; }); } });
  }

  /* ---------- ⬇ a spreadsheet of the register (CSV, opens in Excel or Google Sheets) ---------- */
  function csv() {
    var rows, name = ((S.e && S.e.org) || {}).name || 'ESG report';
    if (S.kind === 'stk') rows = [['Stakeholder', 'Group', 'Role', 'RACI', 'Interest', 'Influence', 'Grid', 'Engaged by', 'Topics', 'Last engaged', 'Next engagement', 'Email', 'Phone', 'Notes']].concat(reg().stk.map(function (x) { return [x.name, x.group, x.role, x.raci, x.interest, x.influence, QUAD[quad(x)][0], x.how, x.topics, x.last, x.next, x.email, x.phone, x.note]; }));
    else if (S.kind === 'raid') rows = [['Ref', 'Type', 'Item', 'Details', 'Section', 'Probability', 'Impact', 'Score', 'Priority or impact', 'Owner', 'Date', 'Status', 'RAG', 'Action']].concat(raidItems().map(function (x) { return [x.ref, TYPES[x.type][0], x.title, x.detail, AREA[x.area] || '', x.type === 'R' ? x.p : '', x.type === 'R' ? x.i : '', x.score || '', x.type === 'I' ? x.priority : x.type === 'A' ? x.impact : '', x.owner, x.date, x.status, RAGW[x.rag], x.action]; }));
    else rows = [['Kind', 'Category', 'What happened', 'Why', 'Next time', 'Section', 'Owner', 'Date', 'Status']].concat(reg().lessons.map(function (x) { return [x.kind, x.cat, x.what, x.cause, x.next, AREA[x.area] || '', x.owner, x.date, x.status]; }));
    var cell = function (c) { c = String(c == null ? '' : c); if (/^[=+\-@\t\r]/.test(c)) c = "'" + c; return /[",\n\r]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; };   // no formulas from typed text
    var blob = new Blob(['﻿' + rows.map(function (r) { return r.map(cell).join(','); }).join('\r\n')], { type: 'text/csv;charset=utf-8' }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name.replace(/[^\w\- ]+/g, '').trim() + ' - ' + { stk: 'Stakeholders', raid: 'RAID log', lessons: 'Lessons learned' }[S.kind] + '.csv';
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  function wire(b) {
    b.querySelectorAll('[data-con-paste]').forEach(function (x) { x.onclick = conPaste; });
    b.querySelectorAll('[data-con-add]').forEach(function (x) { x.onclick = function () { conEdit(''); }; });
    b.querySelectorAll('[data-con-ed]').forEach(function (x) { x.onclick = function () { conEdit(x.getAttribute('data-con-ed')); }; });
    b.querySelectorAll('[data-ec-add]').forEach(function (x) { x.onclick = function () { var d = x.closest('details'); if (d) d.open = false; edit('', x.getAttribute('data-ec-add')); }; });
    b.querySelectorAll('[data-ec-ed]').forEach(function (x) { x.onclick = function () { edit(x.getAttribute('data-ec-ed')); }; });
    b.querySelectorAll('[data-ec-f]').forEach(function (x) { x.onclick = function () { var v = x.getAttribute('data-ec-f'); S.type = S.type === v && v ? '' : v; draw(); }; });
    b.querySelectorAll('[data-ec-grid]').forEach(function (x) { x.onclick = function () { var v = x.getAttribute('data-ec-grid'); S.grid = S.grid === v ? '' : v; draw(); }; });
    b.querySelectorAll('[data-ec-start]').forEach(function (x) { x.onclick = function () { var s = STARTERS[+x.getAttribute('data-ec-start')]; edit('', '', { name: s[1], group: s[0], raci: s[2], interest: s[3], influence: s[4], how: 'Survey' }); }; });
    var o = b.querySelector('[data-ec-open]'); if (o) o.onchange = function () { S.open = o.checked; draw(); };
    var q = b.querySelector('[data-ec-q]'); if (q) q.oninput = function () { S.q = q.value; var at = q.selectionStart; draw(); var q2 = S.box.querySelector('[data-ec-q]'); if (q2) { q2.focus(); try { q2.setSelectionRange(at, at); } catch (x) {} } };
    var c = b.querySelector('[data-ec-csv]'); if (c) c.onclick = csv;
    b.querySelectorAll('[data-ec-llo]').forEach(function (h) { var t = function () { var o = llOf(S.id), k = h.getAttribute('data-ec-llo'); o.open[k] = !o.open[k]; draw(); }; h.onclick = t; h.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); t(); } }; });
    b.querySelectorAll('[data-ec-llact]').forEach(function (x) { x.onclick = function () { var it = reg().lessons.filter(function (y) { return y.id === x.getAttribute('data-ec-llact'); })[0]; if (!it) return; x.disabled = true; saveLesson(S.id, Object.assign({}, it, { status: it.status === 'Actioned' ? 'Captured' : 'Actioned' }), it.status === 'Actioned' ? 'Back to captured' : '✓ Actioned').catch(function (e) { x.disabled = false; fail(e); }); }; });
    var libFind = function (k) { return ((llOf(S.id).lib || {}).lessons || []).filter(function (y) { return y.rid + ':' + y.iid === k; })[0]; };
    b.querySelectorAll('[data-ec-libadd]').forEach(function (x) { x.onclick = function () { var l = libFind(x.getAttribute('data-ec-libadd')); if (l) { x.disabled = true; fromLib(l, 'lesson').catch(function () { x.disabled = false; }); } }; });
    b.querySelectorAll('[data-ec-librisk]').forEach(function (x) { x.onclick = function () { var l = libFind(x.getAttribute('data-ec-librisk')); if (l) { x.disabled = true; fromLib(l, 'risk').catch(function () { x.disabled = false; }); } }; });
    b.querySelectorAll('[data-ec-libno]').forEach(function (x) { x.onclick = function () { llOf(S.id).hide[x.getAttribute('data-ec-libno')] = 1; draw(); }; });
    var lb = b.querySelector('[data-ec-lib]'); if (lb) lb.onclick = libraryModal;
    var lr = b.querySelector('[data-ec-llrep]'); if (lr) lr.onclick = writeReport;
    var lo = b.querySelector('[data-ec-llopen]'); if (lo) lo.onclick = function () { openReport(llOf(S.id).rep); };
    b.querySelectorAll('[data-ec-ai]').forEach(function (x) { x.onclick = function () { aiSuggest(x.getAttribute('data-ec-ai')); }; });
  }

  M.esgCtl = { show: show, _: { rag: rag, quad: quad } };
})();
