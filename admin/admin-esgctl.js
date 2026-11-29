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
  function reg() { return R[S.id] || { stk: [], raid: [], lessons: [] }; }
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
    var grid = '<div class="ec-grid" role="group" aria-label="Power and interest grid">' + ['satisfied', 'close', 'monitor', 'informed'].map(function (k) {
      var G = L.filter(function (x) { return quad(x) === k; });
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
      '<section class="card"><h3>Engagement due in the next 14 days</h3>' + (due.length ? '<ul class="rd-soon">' + due.map(function (x) { return '<li><span><b>' + esc(x.name) + '</b> ' + esc(x.how || 'engagement') + '</span><span class="' + (x.next < td ? 'rd-late' : 'muted') + '">' + esc(day(x.next)) + '</span></li>'; }).join('') + '</ul>' : '<p class="muted">Nothing due.</p>') + '</section></aside></div></div>';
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

  /* ---------- 📘 Lessons learned ---------- */
  function lessonsHtml() {
    var L = reg().lessons, F = L.filter(function (x) { return (!S.type || x.kind === S.type || x.cat === S.type) && (!S.open || x.status !== 'Actioned') && hit(x, ['what', 'cause', 'next', 'owner', 'cat']); });
    var by = {}; L.forEach(function (x) { by[x.cat] = by[x.cat] || { w: 0, i: 0 }; by[x.cat][x.kind === 'Went well' ? 'w' : 'i']++; });
    var cats = Object.keys(by).sort(function (a, b) { return (by[b].w + by[b].i) - (by[a].w + by[a].i); });
    var table = !F.length ? '<div class="empty rd-empty">' + (L.length ? 'Nothing matches.' : 'No lessons yet. Capture them as you go: what made the data hard to collect, what the assurer asked for, which supplier answered quickly. Next year\'s report starts from here.') + '</div>' :
      '<div class="table-wrap"><table class="rt rd-tab"><thead><tr><th></th><th>Lesson</th><th>Category</th><th>Next time</th><th>Owner</th><th>Status</th><th></th></tr></thead><tbody>' +
      F.map(function (x) { return '<tr class="' + (x.status === 'Actioned' ? 'tdone' : '') + '"><td>' + (x.kind === 'Went well' ? '<span title="Went well">👍</span>' : '<span title="To improve">🔧</span>') + '</td>' +
        '<td><b class="rd-ti">' + esc(x.what) + '</b>' + (x.cause ? '<small class="rd-de">Why: ' + esc(x.cause) + '</small>' : '') + '<small class="rd-de">' + esc([x.area && x.area !== 'other' ? AREA[x.area] : '', day(x.date)].filter(Boolean).join(' · ')) + '</small></td>' +
        '<td>' + esc(x.cat) + '</td><td><small>' + esc(x.next || '') + '</small></td><td>' + esc(x.owner || '') + '</td><td>' + esc(x.status) + '</td><td class="nowrap"><button type="button" class="btn btn-sm" data-ec-ed="' + esc(x.id) + '">Edit</button></td></tr>'; }).join('') + '</tbody></table></div>';
    var w = L.filter(function (x) { return x.kind === 'Went well'; }).length;
    return '<div class="raid ec">' + head('📘', 'Lessons learned', 'What went well and what to improve in this reporting cycle: data collection, emission factors, suppliers, materiality, assurance and disclosure. Mark a lesson Actioned once next year\'s process has changed.',
      '<button type="button" class="btn btn-sm btn-gold" data-ec-add>＋ Add lesson</button>') +
      '<div class="rd-main"><section class="card rd-reg">' + bar([['', 'All'], ['To improve', '🔧 To improve'], ['Went well', '👍 Went well']], S.type, 'Search the lessons…') + table + '</section>' +
      '<aside class="rd-side"><section class="card"><h3>At a glance</h3><div class="ec-ll"><span><b>' + (L.length - w) + '</b> to improve</span><span><b>' + w + '</b> went well</span><span><b>' + L.filter(function (x) { return x.status === 'Actioned'; }).length + '</b> actioned</span></div></section>' +
      '<section class="card"><h3>By category</h3>' + (cats.length ? '<ul class="rd-soon">' + cats.map(function (c) { return '<li><button type="button" class="ec-cat" data-ec-f="' + esc(c) + '">' + esc(c) + '</button><span class="muted">' + (by[c].i ? '🔧 ' + by[c].i : '') + (by[c].w ? ' 👍 ' + by[c].w : '') + '</span></li>'; }).join('') + '</ul>' : '<p class="muted">None yet.</p>') + '</section></aside></div></div>';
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
      F = two(sel('kind', 'Kind', ['To improve', 'Went well']), sel('cat', 'Category', CATS)) + area('what', 'What happened', 'e.g. Fuel card data came in three formats and took two weeks to clean') + area('cause', 'Why (root cause)') +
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
    var rid = S.id, stk = kind === 'stk';
    M.esgAi.pick({ title: stk ? '✨ Stakeholders suggested by AI' : '✨ RAID items found by AI', intro: stk ? 'Champ looks at the industry, the country, the operations and the material topics for the groups you should engage.' : 'Champ reads the report\'s gaps and figures for risks, assumptions, issues and dependencies to producing it.',
      payload: { mode: 'esgSuggest', esg: rid, what: kind },
      rows: function (r) { return (r.items || []).map(function (x) { return { value: x, html: stk
        ? '<b>' + esc(x.name) + '</b> <span class="muted">' + esc(x.group || '') + (x.raci ? ' · ' + esc(x.raci) : '') + ' · interest ' + esc(x.interest || '') + ', influence ' + esc(x.influence || '') + '</span><small>' + esc(x.topics || '') + (x.why ? ' – ' + esc(x.why) : '') + '</small>'
        : '<span class="rd-t rd-t' + esc(x.type) + '">' + ((TYPES[x.type] || TYPES.R)[2]) + ' ' + esc((TYPES[x.type] || TYPES.R)[0]) + '</span> <b>' + esc(x.title) + '</b>' + (x.area && AREA[x.area] ? ' <span class="muted">· ' + esc(AREA[x.area]) + '</span>' : '') + '<small>' + esc(x.detail || x.why || '') + (x.action ? ' → ' + esc(x.action) : '') + '</small>' }; }); },
      apply: function (L) { var n = 0, td = today();
        return L.reduce(function (p, x) { return p.then(function () { if (x._saved) return; var it = Object.assign({}, x); delete it.why; delete it._saved; if (!stk) { it.date = it.date || addDays(td, 14); it.status = ''; }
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
    b.querySelectorAll('[data-ec-add]').forEach(function (x) { x.onclick = function () { var d = x.closest('details'); if (d) d.open = false; edit('', x.getAttribute('data-ec-add')); }; });
    b.querySelectorAll('[data-ec-ed]').forEach(function (x) { x.onclick = function () { edit(x.getAttribute('data-ec-ed')); }; });
    b.querySelectorAll('[data-ec-f]').forEach(function (x) { x.onclick = function () { var v = x.getAttribute('data-ec-f'); S.type = S.type === v && v ? '' : v; draw(); }; });
    b.querySelectorAll('[data-ec-grid]').forEach(function (x) { x.onclick = function () { var v = x.getAttribute('data-ec-grid'); S.grid = S.grid === v ? '' : v; draw(); }; });
    b.querySelectorAll('[data-ec-start]').forEach(function (x) { x.onclick = function () { var s = STARTERS[+x.getAttribute('data-ec-start')]; edit('', '', { name: s[1], group: s[0], raci: s[2], interest: s[3], influence: s[4], how: 'Survey' }); }; });
    var o = b.querySelector('[data-ec-open]'); if (o) o.onchange = function () { S.open = o.checked; draw(); };
    var q = b.querySelector('[data-ec-q]'); if (q) q.oninput = function () { S.q = q.value; var at = q.selectionStart; draw(); var q2 = S.box.querySelector('[data-ec-q]'); if (q2) { q2.focus(); try { q2.setSelectionRange(at, at); } catch (x) {} } };
    var c = b.querySelector('[data-ec-csv]'); if (c) c.onclick = csv;
    b.querySelectorAll('[data-ec-ai]').forEach(function (x) { x.onclick = function () { aiSuggest(x.getAttribute('data-ec-ai')); }; });
  }

  M.esgCtl = { show: show, _: { rag: rag, quad: quad } };
})();
