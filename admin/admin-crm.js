/* GKH Project Champ: 🐶 Admin › CRM. Muffy, the cocker spaniel, finds decision-makers at ESG-active companies (Australia, Malaysia,
   Singapore, the UAE), says why each is worth reaching and drafts the email and a LinkedIn note. The grid works like a spreadsheet:
   sort, filter, edit a cell in place, export. Open a person to check the details and the draft, then Send (every email is approved
   here, one by one) from the GKH mailbox, with the brochure if you like. The inbox tells the grid who replied, bounced or opted out.
   LinkedIn: Champ opens the profile and copies the note; you send it yourself. The owner only. */
(function () {
  'use strict';
  var M = window.MBS; if (!M) return;
  var api = M.api, esc = M.esc, fail = M.fail, toast = M.toast, $ = M.$;
  var S = { sort: 'created', dir: -1, q: '', st: '', ct: '', ty: '', open: '' };
  try { var ss = JSON.parse(localStorage.getItem('crm-sort') || 'null'); if (ss && ss.sort) { S.sort = ss.sort; S.dir = ss.dir; } } catch (e) {}
  var keepSort = function () { try { localStorage.setItem('crm-sort', JSON.stringify({ sort: S.sort, dir: S.dir })); } catch (e) {} };
  var SORTS = [['created:-1', 'Newest first'], ['fit:-1', 'Best fit first'], ['fit:1', 'Lowest fit first'], ['company:1', 'Company A to Z'], ['country:1', 'Country'], ['status:1', 'Status'], ['lastAt:-1', 'Latest activity']];
  var ST = { new: ['New', '#64748b'], ready: ['Ready to send', '#2563eb'], linkedin: ['LinkedIn only', '#0a66c2'], sent: ['Sent', '#7c3aed'], replied: ['Replied', '#059669'], meeting: ['Meeting', '#d97706'], customer: ['Customer', '#15803d'], bounced: ['Bounced', '#dc2626'], optout: ['Opted out', '#991b1b'], notnow: ['Not now', '#94a3b8'] };
  var TY = { prospect: ['Prospect', '#e0f2fe', '#075985'], client: ['Client', '#dcfce7', '#166534'], partner: ['Partner', '#ede9fe', '#5b21b6'], vendor: ['Vendor', '#fef3c7', '#92400e'], competitor: ['Competitor', '#fee2e2', '#991b1b'], reseller: ['Reseller', '#fce7f3', '#9d174d'] };
  // ✉️ who sends: Sashi, Marc or Goban (Settings › Senders)
  var senders = function () { var x = (S.d && S.d.settings && S.d.settings.senders) || []; return x.length ? x : [{ id: 'sashi', name: 'Sashi Kumar Sivam' }]; };
  var frOpts = function (cur) { var L = senders(), c0 = cur || L[0].id; return L.map(function (x) { return '<option value="' + esc(x.id) + '"' + (c0 === x.id ? ' selected' : '') + '>' + esc(x.name.split(' ')[0]) + '</option>'; }).join(''); };
  // ↔️ column widths: drag a header's right edge; kept in this browser
  var colW = function () { try { return JSON.parse(localStorage.getItem('crmColW') || '{}') || {}; } catch (e) { return {}; } };
  var saveColW = function (w) { try { localStorage.setItem('crmColW', JSON.stringify(w)); } catch (e) {} };
  function resizeWire() { var tb = document.querySelector('.crm-grid'); if (!tb) return; if (Object.keys(colW()).length) tb.classList.add('sized');
    Array.prototype.forEach.call(document.querySelectorAll('.crm-rs'), function (h) {
      h.onclick = function (e) { e.stopPropagation(); };
      h.ondblclick = function (e) { e.stopPropagation(); var w = colW(); delete w[h.getAttribute('data-rs')]; saveColW(w); h.parentNode.style.width = ''; };   // double-click: back to automatic
      h.onmousedown = function (e) { e.preventDefault(); e.stopPropagation(); var th = h.parentNode, x0 = e.clientX, w0 = th.getBoundingClientRect().width;
        if (!tb.classList.contains('sized')) { Array.prototype.forEach.call(tb.querySelectorAll('thead th'), function (t) { t.style.width = t.getBoundingClientRect().width + 'px'; }); tb.classList.add('sized'); }
        h.classList.add('on');
        var mv = function (ev) { th.style.width = Math.max(40, Math.round(w0 + ev.clientX - x0)) + 'px'; };
        var up = function () { document.removeEventListener('mousemove', mv); document.removeEventListener('mouseup', up); h.classList.remove('on'); var w = colW(); w[h.getAttribute('data-rs')] = parseInt(th.style.width, 10); saveColW(w); };
        document.addEventListener('mousemove', mv); document.addEventListener('mouseup', up); }; }); }
  M.crmColW = colW;
  var FRC = ['background:#fef3c7;color:#92400e', 'background:#e0e7ff;color:#3730a3', 'background:#dcfce7;color:#166534', 'background:#fce7f3;color:#9d174d'];
  var frIdx = function (cur) { var L = senders(), i = L.map(function (x) { return x.id; }).indexOf(cur || L[0].id); return i < 0 ? 0 : i; };
  var frCol = function (cur) { return FRC[frIdx(cur) % FRC.length]; }, frName = function (cur) { return senders()[frIdx(cur)].name; };
  var tyOpts = function (cur) { return Object.keys(TY).map(function (k) { return '<option value="' + k + '"' + ((cur || 'prospect') === k ? ' selected' : '') + '>' + TY[k][0] + '</option>'; }).join(''); };
  var FLAG = { Australia: '🇦🇺', Malaysia: '🇲🇾', Singapore: '🇸🇬', 'United Arab Emirates': '🇦🇪', 'New Zealand': '🇳🇿' };
  var when = function (t) { return t ? new Date(t).toLocaleDateString('en-AU', { timeZone: 'Australia/Sydney', day: 'numeric', month: 'short' }) : ''; };
  var whenT = function (t) { return t ? new Date(t).toLocaleString('en-AU', { timeZone: 'Australia/Sydney', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : ''; };

  var CSS = '.crm-top{display:flex;gap:18px;align-items:center;flex-wrap:wrap;margin-bottom:14px}' +
    '.mf-box{display:flex;gap:14px;align-items:center;background:linear-gradient(135deg,#fff7ea,#fdebd0);border:1px solid #f1d3a4;border-radius:16px;padding:8px 16px 8px 10px;flex:1 1 520px;min-width:300px}' +
    '.mf-photo{width:86px;height:128px;flex:none;object-fit:contain;object-position:bottom;cursor:pointer;transform-origin:50% 95%;filter:drop-shadow(0 4px 4px rgba(60,40,20,.25))}.mf-photo.talk{animation:mfNod .5s ease-in-out infinite}.mf-photo.hop{animation:mfHop .26s ease-out 3}' +
    '@keyframes mfNod{0%,100%{transform:rotate(0)}50%{transform:rotate(-3deg) scale(1.02)}}@keyframes mfHop{0%,100%{transform:translateY(0)}40%{transform:translateY(-12px) rotate(-3deg)}}@media (prefers-reduced-motion:reduce){.mf-photo{animation:none!important}}' +
    '.mf-say{flex:1;min-width:200px}.mf-bub{background:#fff;border:1px solid #f1d3a4;border-radius:14px 14px 14px 4px;padding:10px 14px;font-size:14px;line-height:1.5;min-height:44px;position:relative}' +
    '.mf-name{font-weight:700;color:#9a5f24;font-size:13px;margin-bottom:4px}.mf-act{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}' +
    '.crm-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;flex:1 1 420px}.crm-tile{background:#fff;border:1px solid var(--line,#e5e7eb);border-radius:12px;padding:10px 12px}.crm-tile b{display:block;font-size:24px}.crm-tile span{font-size:12px;color:#64748b}' +
    '.crm-goal{height:8px;background:#eef2f7;border-radius:6px;margin-top:6px;overflow:hidden}.crm-goal i{display:block;height:100%;background:linear-gradient(90deg,#16a34a,#84cc16)}' +
    '.crm-warn{background:#fff8e6;border:1px solid #f5d27a;border-radius:10px;padding:10px 14px;margin:0 0 12px;font-size:13px}.crm-warn code{background:#fff;border:1px solid #eee;border-radius:4px;padding:0 4px}' +
    '.crm-bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:8px 0}.crm-bar input,.crm-bar select{padding:7px 10px;border:1px solid #cbd5e1;border-radius:8px;font:inherit;width:auto!important;flex:0 0 auto;margin:0}.crm-bar #crmQ{flex:1 1 220px;min-width:180px}.crm-bar .btn{flex:0 0 auto}' +
    '.crm-gridw{overflow:auto;border:1px solid #cbd5e1;border-radius:8px;max-height:64vh;background:#fff}' +
    'table.crm-grid{border-collapse:collapse;width:100%;font-size:13px;min-width:1100px}.crm-grid th{position:sticky;top:0;background:#f1f5f9;border:1px solid #d7dee8;padding:6px 8px;text-align:left;cursor:pointer;white-space:nowrap;z-index:1;user-select:none}' +
    '.crm-grid th:hover{background:#e6edf6}.crm-grid th.on{background:#e0ebfa;color:#1e3a8a}.crm-ar{color:#94a3b8;font-size:11px}.crm-grid th.on .crm-ar{color:#1e3a8a}.crm-grid td{border:1px solid #e3e8ef;padding:4px 8px;vertical-align:middle;white-space:nowrap;max-width:220px;overflow:hidden;text-overflow:ellipsis}.crm-grid tr:hover td{background:#f8fbff}.crm-grid td.rn{color:#94a3b8;text-align:right;background:#f8fafc;width:30px}' +
    '.crm-grid td[data-ph]:empty:before{content:attr(data-ph);color:#94a3b8;font-style:italic}.crm-grid td[contenteditable]{cursor:text}.crm-grid td[contenteditable]:focus{outline:2px solid #2563eb;outline-offset:-2px;background:#fff;white-space:normal;overflow:visible}' +
    '.crm-fr{border:1px solid rgba(0,0,0,.08);border-radius:999px;padding:2px 6px;font:600 12px inherit;cursor:pointer}' +
    '.crm-grid th{position:sticky}.crm-rs{position:absolute;top:0;right:-3px;width:7px;height:100%;cursor:col-resize;z-index:2}.crm-rs:hover,.crm-rs.on{background:rgba(37,99,235,.35)}.crm-grid.sized{table-layout:fixed}.crm-grid.sized td{max-width:none}' +
    '.crm-ty{border:1px solid rgba(0,0,0,.08);border-radius:999px;padding:2px 6px;font:600 12px inherit;cursor:pointer}.crm-st{border:0;border-radius:999px;padding:3px 8px;color:#fff;font:600 12px inherit;cursor:pointer}.crm-fit{display:inline-block;min-width:30px;text-align:center;border-radius:6px;padding:1px 5px;font-weight:700}' +
    '.crm-dr{position:fixed;top:0;right:0;bottom:0;width:min(640px,100vw);background:#fff;box-shadow:-8px 0 30px rgba(15,23,42,.18);z-index:60;overflow:auto;padding:18px 22px}' +
    '.crm-dr h2{margin:0 0 2px}.crm-dr label{display:block;font-size:12px;color:#64748b;margin:10px 0 3px}.crm-dr input,.crm-dr textarea,.crm-dr select{width:100%;box-sizing:border-box;padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;font:inherit}' +
    '.crm-dr textarea{min-height:220px;line-height:1.5}.crm-why{background:#fff7ea;border:1px solid #f1d3a4;border-radius:10px;padding:10px 12px;font-size:13px;margin-top:10px}.crm-g2{display:grid;grid-template-columns:1fr 1fr;gap:0 12px}' +
    '.crm-hist{font-size:12px;color:#475569;margin:6px 0 0;padding-left:18px}.crm-conf{background:#f0f7ff;border:1px solid #bcd6f5;border-radius:10px;padding:12px 14px;margin-top:12px}';

  var say = function (t, o) { if (M.muffy) M.muffy.say(t, o); };
  var muted = function () { return M.muffy ? M.muffy.muted() : false; };

  function bg(payload, onDone, onErr) {   // a background job (finding, sending, the inbox), then ask how it is going until it is done
    var id = 'crm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8), t0 = Date.now();
    fetch('/.netlify/functions/planai-background', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-MBS-Admin': '1' }, body: JSON.stringify(Object.assign({ id: id }, payload)) })
      .then(function (r) { if (r.status === 401 || r.status === 403) throw new Error('Your session has ended. Sign in again.'); if (r.status !== 202 && !r.ok) throw new Error('Could not start (' + r.status + ')'); })
      .then(function poll() { return new Promise(function (res) { setTimeout(res, 3000); }).then(function () { return api('esgAiStatus', { id: id }); }).then(function (d) {
        if (d.status === 'done' && d.esg) return onDone(d.esg);
        if (d.status === 'error') throw new Error(d.error || 'That did not finish');
        if (Date.now() - t0 > 900000) throw new Error('This is taking too long. Try again.');
        return poll(); }); }).catch(onErr);
  }

  function page() {
    var el = $('#view');
    if (!(M.me && M.me.owner)) { el.innerHTML = '<div class="card noaccess"><h2>🔒 Owner only</h2><p class="muted">The CRM is for the owner login.</p></div>'; return; }
    if (!document.getElementById('crmCss')) { var st = document.createElement('style'); st.id = 'crmCss'; st.textContent = CSS; document.head.appendChild(st); }
    el.innerHTML = '<div class="empty">Muffy is fetching the list…</div>';
    return load(true);
  }
  function load(greet) { return api('crmList', {}).then(function (d) { S.d = d; draw(); if (greet) hello(); }).catch(fail); }
  function hello() {
    var d = S.d, L = d.list || [], ready = L.filter(function (c) { return c.status === 'ready'; }).length;
    var t = !d.ready.monid ? 'I need the Monid key in Netlify before I can go sniff out decision-makers.' :
      ready ? ready + (ready === 1 ? ' person is' : ' people are') + ' ready for you. Open one, check the details and my draft, then send!' :
      L.length ? 'Nobody is waiting to be sent right now. Want me to fetch today\'s ' + d.settings.perDay + '?' : 'I\'m Muffy! Press Fetch and I\'ll find ' + d.settings.perCountry + ' decision-makers in each country for you.';
    say(t, { bark: true, speak: false });
  }

  function rows() {
    var L = (S.d.list || []).slice(), q = S.q.toLowerCase();
    L = L.filter(function (c) { return (!S.st || c.status === S.st) && (!S.ty || (c.kind || 'prospect') === S.ty) && (!S.ct || c.country === S.ct) && (!q || [c.name, c.title, c.company, c.email, c.country, c.notes].join(' ').toLowerCase().indexOf(q) >= 0); });
    var k = S.sort; L.sort(function (a, b) { var x = a[k], y = b[k]; if (k === 'fit') { x = +x || 0; y = +y || 0; } else if (k === 'lastAt' || k === 'created') { x = x || 0; y = y || 0; } else { x = String(x || '').toLowerCase(); y = String(y || '').toLowerCase(); } return (x > y ? 1 : x < y ? -1 : 0) * S.dir; });
    return L;
  }
  function draw() {
    var el = $('#view'); if (!el || location.hash.indexOf('#crm') !== 0) return; var d = S.d, L = d.list || [], mo = d.month || {};
    var cnt = function (s) { return L.filter(function (c) { return c.status === s; }).length; };
    var warn = [];
    if (!d.ready.monid) warn.push('Muffy needs <code>MONID_API_KEY</code> to find people.');
    if (!d.ready.smtp) warn.push('To send from ceo@gkhconsultancy.com, add <code>CRM_SMTP_HOST</code>, <code>CRM_SMTP_PORT</code> (465), <code>CRM_SMTP_USER</code> (the full address) and <code>CRM_SMTP_PASS</code>. Replies are read with the same login (<code>CRM_IMAP_HOST</code> if the incoming server differs, port 993).');
    var cols = [['name', 'Name'], ['title', 'Title'], ['company', 'Company'], ['kind', 'Type'], ['sender', 'From'], ['country', 'Country'], ['email', 'Email'], ['phone', 'Phone'], ['fit', 'Fit'], ['status', 'Status'], ['sentAt', 'Sent'], ['lastAt', 'Last activity'], ['linkedin', 'LinkedIn']];
    var R = rows();
    el.innerHTML =
      '<div class="crm-top"><div class="mf-box"><img class="mf-photo" src="' + (M.muffy ? M.muffy.img : '') + '" alt="Muffy" title="Pat Muffy"><div class="mf-say"><div class="mf-name">Muffy · outreach agent</div><div class="mf-bub" id="mfBub"></div>' +
        '<div class="mf-act"><button class="btn btn-gold" id="crmFind">🐾 Fetch today\'s ' + d.settings.perDay + '</button><button class="btn" id="crmQ2">🔎 Look up emails now</button><button class="btn" id="crmSync">📬 Check the inbox</button><a class="btn" href="#targets" id="crmTgt" title="The listed companies of the ASX, NZX and Bursa Malaysia, with their likely reporting group">🎯 Targets</a><button class="btn" id="crmSet">⚙ Settings</button><button class="btn" id="mfOut">' + (M.muffy && M.muffy.isOut() ? '🧺 Muffy back in his basket' : '🐾 Let Muffy out') + '</button><button class="btn" id="crmMute" title="Muffy\'s voice">' + (muted() ? '🔇' : '🔊') + '</button></div></div></div>' +
      '<div class="crm-tiles"><div class="crm-tile"><span>Customers this month</span><b>' + (mo.customers || 0) + ' / ' + (mo.goal || 3) + '</b><div class="crm-goal"><i style="width:' + Math.min(100, Math.round((mo.customers || 0) / (mo.goal || 3) * 100)) + '%"></i></div></div>' +
        '<div class="crm-tile"><span>Ready to send</span><b>' + cnt('ready') + '</b></div><div class="crm-tile"><span>Sent this month</span><b>' + (mo.sent || 0) + '</b></div>' +
        '<div class="crm-tile"><span>Replied this month</span><b>' + (mo.replied || 0) + '</b></div><div class="crm-tile"><span>Meetings</span><b>' + (mo.meetings || 0) + '</b></div></div></div>' +
      (warn.length ? '<div class="crm-warn">⚙ <b>Netlify settings</b> (Site configuration › Environment variables): ' + warn.join(' ') + '</div>' : '') +
      brainLine(d) +
      '<div class="crm-bar"><input id="crmQ" placeholder="Search name, company, email…" value="' + esc(S.q) + '" style="flex:1;min-width:200px">' +
        '<select id="crmSt"><option value="">All statuses</option>' + Object.keys(ST).map(function (k) { return '<option value="' + k + '"' + (S.st === k ? ' selected' : '') + '>' + ST[k][0] + ' (' + cnt(k) + ')</option>'; }).join('') + '</select>' +
        '<select id="crmTy"><option value="">All types</option>' + Object.keys(TY).map(function (k) { return '<option value="' + k + '"' + (S.ty === k ? ' selected' : '') + '>' + TY[k][0] + ' (' + L.filter(function (c) { return (c.kind || 'prospect') === k; }).length + ')</option>'; }).join('') + '</select>' +
        '<select id="crmCt"><option value="">All countries</option>' + (d.settings.countries || []).map(function (c) { return '<option' + (S.ct === c ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select>' +
        '<select id="crmSort" title="Sort the list">' + SORTS.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === S.sort + ':' + S.dir ? ' selected' : '') + '>Sort: ' + o[1] + '</option>'; }).join('') + (SORTS.some(function (o) { return o[0] === S.sort + ':' + S.dir; }) ? '' : '<option selected>Sort: by column</option>') + '</select>' +
        '<span style="display:inline-flex;gap:4px"><input id="crmLi" placeholder="Paste a LinkedIn profile link" style="width:240px"><button class="btn" id="crmLiGo">🔗 Add from LinkedIn</button></span>' +
        '<button class="btn" id="crmAdd">＋ Add a person</button><button class="btn" id="crmCsv">⬇ Export (Excel)</button>' +
        '<span class="muted" style="font-size:12px">' + R.length + ' of ' + L.length + (d.lastFind ? ' · Muffy last fetched ' + esc(whenT(d.lastFind.at)) : '') + (d.lastSync ? ' · inbox read ' + esc(whenT(d.lastSync.at)) : '') + '</span></div>' +
      '<div class="crm-gridw"><table class="crm-grid"><thead><tr><th></th>' + cols.map(function (c) { var w = colW()[c[0]]; return '<th data-sort="' + c[0] + '" title="Sort by ' + c[1].toLowerCase() + ' (drag the right edge to resize)" class="' + (S.sort === c[0] ? 'on' : '') + '"' + (w ? ' style="width:' + w + 'px"' : '') + '>' + c[1] + ' <span class="crm-ar">' + (S.sort === c[0] ? (S.dir > 0 ? '▲' : '▼') : '↕') + '</span><span class="crm-rs" data-rs="' + c[0] + '"></span></th>'; }).join('') + '</tr></thead><tbody>' +
      (R.length ? R.map(function (c, i) { var s = ST[c.status] || ST.new, f = +c.fit || 0;
        return '<tr data-id="' + esc(c.id) + '"><td class="rn">' + (i + 1) + '</td>' +
          '<td><a href="#" data-open="' + esc(c.id) + '"><b>' + esc(c.name) + '</b></a></td>' +
          '<td contenteditable data-f="title">' + esc(c.title) + '</td><td contenteditable data-f="company">' + esc(c.company) + '</td>' +
          '<td><select class="crm-ty" data-ty="' + esc(c.id) + '" style="background:' + TY[c.kind || 'prospect'][1] + ';color:' + TY[c.kind || 'prospect'][2] + '">' + tyOpts(c.kind) + '</select></td>' +
          '<td><select class="crm-fr" data-fr="' + esc(c.id) + '" title="Who sends this email: ' + esc(frName(c.sender)) + '" style="' + frCol(c.sender) + '">' + frOpts(c.sender) + '</select></td>' +
          '<td>' + (FLAG[c.country] || '') + ' ' + esc(c.country === 'United Arab Emirates' ? 'UAE' : c.country || '') + '</td>' +
          '<td contenteditable data-f="email"' + (!c.email ? (c.published && c.published.team && c.published.team[0] ? ' data-ph="team: ' + esc(c.published.team[0].email) + '"' : c.emailWait ? ' data-ph="looking up… or type it"' : '') : '') + '>' + esc(c.email || '') + '</td><td contenteditable data-f="phone">' + esc(c.phone || '') + '</td>' +
          '<td>' + (f ? '<span class="crm-fit" style="background:' + (f >= 80 ? '#dcfce7' : f >= 60 ? '#fef9c3' : '#f1f5f9') + '">' + f + '</span>' : '') + '</td>' +
          '<td><select class="crm-st" data-st="' + esc(c.id) + '" style="background:' + s[1] + '">' + Object.keys(ST).map(function (k) { return '<option value="' + k + '"' + (k === c.status ? ' selected' : '') + '>' + ST[k][0] + '</option>'; }).join('') + '</select></td>' +
          '<td style="text-align:center"><input type="checkbox" data-sent="' + esc(c.id) + '" title="Tick when you have sent the email"' + (c.sentAt || /^(sent|replied|meeting|customer)$/.test(c.status) ? ' checked' : '') + (c.status === 'optout' ? ' disabled' : '') + ' style="width:16px;height:16px;cursor:pointer"></td>' +
          '<td>' + esc(when(c.lastAt || c.created)) + '</td><td>' + (c.linkedin ? '<a href="' + esc(c.linkedin) + '" target="_blank" rel="noopener">Profile ↗</a>' : '') + '</td></tr>'; }).join('')
        : '<tr><td colspan="13" style="padding:26px;text-align:center;color:#64748b">' + (L.length ? 'Nobody matches the filter.' : 'No one yet. Press <b>🐾 Fetch</b> and Muffy finds today\'s decision-makers.') + '</td></tr>') +
      '</tbody></table></div>' + (S.open ? '' : '');
    wire(); if (S.open) drawer(S.open);
  }
  function brainLine(d) {   // what Muffy thinks of his email sources right now
    var b = d.brain || {}, q = d.lastQueue, bits = [];
    if (b.monidAvoidUntil > Date.now()) bits.push('Monid has been slow, so I\'m asking Hunter first until ' + new Date(b.monidAvoidUntil).toLocaleTimeString('en-AU', { timeZone: 'Australia/Sydney', hour: 'numeric', minute: '2-digit' }));
    else if (b.monidMs) bits.push('Monid answers in about ' + Math.max(1, Math.round(b.monidMs / 1000)) + ' s');
    var bk = d.backups || [];
    if (bk.length) bits.push('backups: ' + bk.map(function (x) { return x.name + (x.off ? ' (off: ' + x.off + ')' : ' ' + x.left + ' left') + (x.found ? ', ' + x.found + ' found' : ''); }).join(', ') + ' (kept for the best fits)');
    else bits.push('no backups yet: add GETPROSPECT_API_KEY, APOLLO_API_KEY, HUNTER_API_KEY, TOMBA_API_KEY with TOMBA_API_SECRET, or LUSHA_API_KEY in Netlify');
    if (q && q.at) bits.push('last email round ' + whenT(q.at) + ': ' + (q.found || 0) + ' found' + (q.hunter ? ' (' + q.hunter + ' by the backups)' : '') + ', ' + (q.left || 0) + ' to go' + (q.read ? ', ' + q.read + ' compan' + (q.read === 1 ? 'y\'s' : 'ies\'') + ' reports read (' + (q.published || 0) + ' own address' + (q.published === 1 ? '' : 'es') + ', ' + (q.teamFound || 0) + ' team contacts)' : '') + (q.waitMonid ? ', ' + q.waitMonid + ' waiting for Monid\'s daily reset at ' + new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate() + 1)).toLocaleTimeString('en-AU', { timeZone: 'Australia/Sydney', hour: 'numeric' }) : ''));
    return '<div class="muted" style="font-size:12px;margin:2px 0 6px">🐶 ' + esc(bits.join(' · ')) + '</div>';
  }
  function setStatus(id, st) { return api('crmSave', { id: id, f: { status: st } }).then(function (r) { swap(r.contact); }); }
  function swap(c) { if (!c) return; var L = S.d.list, i = L.findIndex(function (x) { return x.id === c.id; }); if (i >= 0) L[i] = c; else L.unshift(c); }
  function wire() {
    $('.mf-photo').addEventListener('click', function () { var lines = ['I love finding sustainability people!', 'Three customers a month. We can do it!', 'Check my reasons before you send. I sniff hard, but I can be wrong!', 'Replies come back to me from the inbox.']; say(lines[Math.floor(Math.random() * lines.length)], { bark: true }); });
    $('#mfOut').onclick = function () { if (!M.muffy) return; if (M.muffy.isOut()) { M.muffy.home(); this.textContent = '🐾 Let Muffy out'; } else { M.muffy.out(); this.textContent = '🧺 Muffy back in his basket'; } };
    $('#crmMute').onclick = function () { if (!M.muffy) return; M.muffy.mute(!muted()); this.textContent = muted() ? '🔇' : '🔊'; if (muted() && window.speechSynthesis) speechSynthesis.cancel(); };
    $('#crmFind').onclick = function () { var b = this; b.disabled = true; say('Off I go! I search each country, read everyone, and keep the best ' + S.d.settings.perCountry + ' in each. This takes a few minutes.', { bark: true });
      bg({ mode: 'crmFind' }, function (r) { b.disabled = false; load().then(function () { var back = r.rest ? new Date(r.rest).toLocaleString('en-AU', { weekday: 'short', hour: 'numeric', minute: '2-digit' }) : '';
        say((r.added ? 'I found ' + r.added + ' new people! I\'m looking up their work emails now, a few every few minutes, and I write a draft for each one.' : r.rest ? '' : 'Nobody new worth your time today: ' + (r.log || []).join('; ')) +
          (r.rest ? (r.added ? ' ' : '') + 'Monid\'s free LinkedIn search allows 30 searches a day, and today\'s are used up, so I\'m resting. I can search again after ' + back + '. Everyone I found before is still in the list.' : ''), { bark: !!r.added }); }); },
        function (e) { b.disabled = false; say('Whimper. ' + e.message, { speak: false }); }); };
    $('#crmQ2').onclick = function () { var b = this; b.disabled = true; say('On it! I look up the emails a few a minute, so the list fills in over the next ten minutes or so.', { bark: true });
      var t = setInterval(function () { api('crmList', {}).then(function (d) { S.d = d; if (!S.open) draw(); }).catch(function () {}); }, 30000);
      bg({ mode: 'crmQueue' }, function (r) { clearInterval(t); b.disabled = false; load().then(function () { say(r.found ? 'I found ' + r.found + ' email' + (r.found === 1 ? '' : 's') + (r.hunter ? ' (' + (r.monid || 0) + ' from Monid, ' + r.hunter + ' from the backups)' : '') + '! ' + (r.left ? r.left + ' still to go: I keep trying every hour.' : 'That\'s everyone.') : (r.stopped ? 'Monid says ' + r.stopped + '. I\'ll try again later.' : 'No new emails this round. I\'ll keep trying every hour.'), { bark: !!r.found }); }); },
        function (e) { clearInterval(t); b.disabled = false; say('Whimper. ' + e.message, { speak: false }); }); };
    $('#crmSync').onclick = function () { var b = this; b.disabled = true; say('Sniffing the inbox for replies, bounces and opt-outs…');
      bg({ mode: 'crmSync' }, function (r) { b.disabled = false; load().then(function () { say(r.changes ? 'Woof! ' + r.changes + ' update' + (r.changes === 1 ? '' : 's') + ' from the inbox. Look at the statuses.' : 'Nothing new in the inbox yet.', { bark: !!r.changes }); }); },
        function (e) { b.disabled = false; say('Whimper. ' + e.message, { speak: false }); }); };
    $('#crmSet').onclick = settingsPanel;
    $('#crmQ').oninput = function () { S.q = this.value; var p = this.selectionStart; draw(); var q = $('#crmQ'); q.focus(); q.setSelectionRange(p, p); };
    $('#crmSort').onchange = function () { var v = this.value.split(':'); if (v.length < 2) return; S.sort = v[0]; S.dir = +v[1]; keepSort(); draw(); };
    Array.prototype.forEach.call(document.querySelectorAll('[data-sent]'), function (cb) { cb.onchange = function () { var id = cb.getAttribute('data-sent');
      (cb.checked ? api('crmMarkSent', { id: id, how: 'your own mail (ticked)' }) : api('crmSave', { id: id, f: { status: 'ready', sentAt: 0 } })).then(function (r) { swap(r.contact); draw(); toast(cb.checked ? 'Marked as sent' : 'Back to Ready to send'); }).catch(function (e) { cb.checked = !cb.checked; fail(e); }); }; });
    $('#crmTy').onchange = function () { S.ty = this.value; draw(); };
    resizeWire();
    Array.prototype.forEach.call(document.querySelectorAll('[data-fr]'), function (t) { t.onchange = function () { t.setAttribute('style', frCol(t.value)); t.title = 'Who sends this email: ' + frName(t.value); api('crmSave', { id: t.getAttribute('data-fr'), f: { sender: t.value } }).then(function (r) { swap(r.contact); toast('From ' + t.options[t.selectedIndex].text); }).catch(fail); }; });
    Array.prototype.forEach.call(document.querySelectorAll('[data-ty]'), function (t) { t.onchange = function () { var k = t.value; t.style.background = TY[k][1]; t.style.color = TY[k][2]; api('crmSave', { id: t.getAttribute('data-ty'), f: { kind: k } }).then(function (r) { swap(r.contact); toast(r.contact.name + ': ' + TY[k][0]); }).catch(fail); }; });
    $('#crmSt').onchange = function () { S.st = this.value; draw(); }; $('#crmCt').onchange = function () { S.ct = this.value; draw(); };
    var liGo = function () { var u = ($('#crmLi').value || '').trim(), b = $('#crmLiGo'); if (!/linkedin\.com\/in\//i.test(u)) return toast('Paste a LinkedIn profile link (linkedin.com/in/…)', true);
      b.disabled = true; b.textContent = '🔗 Muffy is on it (up to 2 minutes)…'; say('Ooh, a new one! I\'ll read their profile, sniff out the email and check their company\'s report.', { bark: true });
      bg({ mode: 'crmAddLi', url: u }, function (r) { b.disabled = false; b.textContent = '🔗 Add from LinkedIn'; $('#crmLi').value = ''; swap(r.contact); S.open = r.contact.id; draw();
        var c = r.contact; say(r.already ? c.name + ' is already in the list. Here they are.' : c.name + (c.email ? ' is in, with an email and a draft ready to check!' : ' is in. No email yet: I\'ll keep trying every hour.') + (c.fit ? ' Fit ' + c.fit + '.' : ''), { bark: !r.already }); },
        function (e) { b.disabled = false; b.textContent = '🔗 Add from LinkedIn'; say('Whimper. ' + e.message, { speak: false }); }); };
    $('#crmLiGo').onclick = liGo; $('#crmLi').onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); liGo(); } };
    $('#crmAdd').onclick = function () { api('crmSave', { f: { name: 'New person', country: S.ct || 'Australia', status: 'new' } }).then(function (r) { swap(r.contact); S.open = r.contact.id; draw(); }).catch(fail); };
    $('#crmCsv').onclick = csv;
    Array.prototype.forEach.call(document.querySelectorAll('.crm-grid th[data-sort]'), function (th) { th.onclick = function () { var k = th.getAttribute('data-sort'); if (S.sort === k) S.dir = -S.dir; else { S.sort = k; S.dir = k === 'fit' || k === 'lastAt' ? -1 : 1; } keepSort(); draw(); }; });
    Array.prototype.forEach.call(document.querySelectorAll('[data-open]'), function (a) { a.onclick = function (e) { e.preventDefault(); S.open = a.getAttribute('data-open'); drawer(S.open); }; });
    Array.prototype.forEach.call(document.querySelectorAll('[data-st]'), function (s) { s.onchange = function () { var st = s.value; s.style.background = ST[st][1]; setStatus(s.getAttribute('data-st'), st).then(function () { if (st === 'customer') say('WOOF WOOF! A new customer! That\'s ' + ((S.d.month.customers || 0) + 1) + ' this month.', { bark: true }); load(); }).catch(fail); }; });
    Array.prototype.forEach.call(document.querySelectorAll('.crm-grid td[contenteditable]'), function (td) {
      td.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); td.blur(); } if (e.key === 'Escape') { td.textContent = td.getAttribute('data-was') || ''; td.blur(); } };
      td.onfocus = function () { td.setAttribute('data-was', td.textContent); };
      td.onblur = function () { var v = td.textContent.trim(); if (v === (td.getAttribute('data-was') || '').trim()) return; var f = {}; f[td.getAttribute('data-f')] = v; var id = td.parentNode.getAttribute('data-id');
        api('crmSave', { id: id, f: f }).then(function (r) { swap(r.contact); toast('Saved'); if (f.email && r.contact.needDraft) writeDraft(id); else if (f.email) draw(); }).catch(function (e) { td.textContent = td.getAttribute('data-was') || ''; fail(e); }); };
    });
  }
  function writeDraft(id) {   // an email you added: Muffy writes the draft straight away
    var c = (S.d.list || []).find(function (x) { return x.id === id; }); say('Thanks! I\'ll write a draft for ' + (c ? c.name.split(' ')[0] : 'them') + ' now.', { speak: false });
    bg({ mode: 'crmDraft', cid: id }, function (r) { swap(r.contact); if (S.open === id) drawer(id); draw(); say('Draft ready for ' + (c ? c.name.split(' ')[0] : 'them') + '. Open them to check it.'); }, function () {});
  }
  function csv() {
    var cols = ['name', 'title', 'company', 'kind', 'country', 'email', 'emailVerified', 'phone', 'linkedin', 'fit', 'status', 'why', 'sentAt', 'repliedAt'];
    var q = function (v) { v = v == null ? '' : (/At$/.test(this) && v ? new Date(v).toISOString().slice(0, 10) : v); return '"' + String(v).replace(/"/g, '""') + '"'; };
    var txt = '﻿' + cols.join(',') + '\n' + rows().map(function (c) { return cols.map(function (k) { return q.call(k, c[k]); }).join(','); }).join('\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/csv;charset=utf-8' })); a.download = 'GKH CRM ' + new Date().toISOString().slice(0, 10) + '.csv'; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  }

  // ---------- one person: check, edit, draft, send ----------
  function drawer(id) {
    var c = (S.d.list || []).find(function (x) { return x.id === id; }); var old = $('#crmDr'); if (old) old.remove(); if (!c) { S.open = ''; return; }
    var dr = c.draft || {}, d = S.d, sent = c.status === 'sent' || c.sends && c.sends.length, opted = c.status === 'optout';
    var el = document.createElement('div'); el.className = 'crm-dr'; el.id = 'crmDr';
    el.innerHTML = '<div style="display:flex;justify-content:space-between;gap:10px;align-items:start"><div><h2>' + esc(c.name) + '</h2><div class="muted">' + esc([c.title, c.company].filter(Boolean).join(' · ')) + ' ' + (FLAG[c.country] || '') + '</div></div><button class="btn" id="drX">✕</button></div>' +
      (c.why ? '<div class="crm-why">🐶 <b>Why Muffy picked them' + (c.fit ? ' (fit ' + c.fit + ')' : '') + ':</b> ' + esc(c.why) + (c.angle ? '<br><b>Lead with:</b> ' + esc(c.angle) : '') + '<div class="muted" style="font-size:11px;margin-top:4px">From public LinkedIn data and DeepSeek. Check it on their profile before you send.</div></div>' : '') +
      (c.lastReply ? '<div class="crm-why" style="background:#ecfdf5;border-color:#a7f3d0">💬 <b>Their reply</b> (' + esc(whenT(c.lastReply.at)) + '): ' + esc(c.lastReply.text) + '</div>' : '') +
      '<div class="crm-g2"><div><label>Name <span class="muted" style="font-weight:400">and how to address them</span></label><div style="display:flex;gap:6px"><input data-k="hon" list="crmHon" value="' + esc(c.hon || '') + '" placeholder="Ms / Mr / Dr" title="Used in the greeting: Dear Ms Nurasyikin" style="width:92px"><datalist id="crmHon"><option>Ms</option><option>Mr</option><option>Dr</option><option>Prof</option><option>Datuk</option><option>Dato\'</option><option>Datin</option><option>Tan Sri</option><option>Puan</option><option>Encik</option></datalist><input data-k="name" value="' + esc(c.name) + '" style="flex:1"></div></div><div><label>Title</label><input data-k="title" value="' + esc(c.title || '') + '"></div>' +
      '<div><label>Company</label><input data-k="company" value="' + esc(c.company || '') + '"></div><div><label>Type</label><select data-k="kind">' + tyOpts(c.kind) + '</select></div><div><label>From (who sends)</label><select data-k="sender">' + frOpts(c.sender) + '</select></div><div><label>Country</label><select data-k="country">' + ['Australia', 'Malaysia', 'Singapore', 'United Arab Emirates', 'New Zealand'].concat((d.settings.countries || []).filter(function (x) { return ['Australia', 'Malaysia', 'Singapore', 'United Arab Emirates', 'New Zealand'].indexOf(x) < 0; })).map(function (x) { return '<option' + (x === c.country ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select></div>' +
      '<div><label>Email ' + (c.email ? (c.emailVerified ? '<span style="color:#15803d">✓ verified</span>' : '<span style="color:#b45309">not verified</span>') + (c.emailSource ? ' · ' + esc(c.emailSource.replace(/ \(work email\).*/, '')) : '') : '') + '</label><input data-k="email" value="' + esc(c.email || '') + '" placeholder="Found it yourself? Type or paste it here"></div><div><label>Phone</label><input data-k="phone" value="' + esc(c.phone || '') + '"></div>' +
      '<div><label>LinkedIn</label><input data-k="linkedin" value="' + esc(c.linkedin || '') + '"></div><div><label>Company website</label><input data-k="website" value="' + esc(c.website || '') + '"></div></div>' +
      '<div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn" id="drSave">💾 Save details</button><button class="btn" id="drEmail">🔎 Find email</button>' + (c.linkedin ? '<a class="btn" href="' + esc(c.linkedin) + '" target="_blank" rel="noopener">🔗 Open LinkedIn</a>' : '') + '<button class="btn btn-danger" id="drDel" style="margin-left:auto">Remove</button></div>' +
      pubBox(c) + gapBox(c) +
      '<h3 style="margin:18px 0 0">✉ Email</h3>' + (opted ? '<div class="crm-warn">They opted out. Champ will not email them again.</div>' : '') +
      '<label>Subject</label><input id="drSub" value="' + esc(dr.subject || '') + '"><label>Message (Champ adds your signature, LinkedIn link and a one-line opt-out). In Outlook, <b>**this**</b> is bold, <i>*this*</i> italic and <span style="color:#0f5132;font-weight:600">==this==</span> GKH green.</label><textarea id="drBody">' + esc(dr.body || '') + '</textarea>' +
      '<label style="display:flex;gap:8px;align-items:center;color:#1f2937;font-size:14px"><input type="checkbox" id="drBro" style="width:auto"' + (d.brochure ? ' checked' : ' disabled') + '> Attach the brochure ' + (d.brochure ? '(' + esc(d.brochure.name) + ')' : '(none yet: add it in ⚙ Settings)') + '</label>' +
      '<label>Template</label><select id="drTpl"><option value="none"' + (c.template === 'none' ? ' selected' : '') + '>Muffy\'s own writing</option>' + (d.settings.templates || []).map(function (t) { return '<option value="' + esc(t.id) + '"' + ((c.template || d.settings.defaultTemplate) === t.id && c.template !== 'none' ? ' selected' : '') + '>' + esc(t.name) + (t.mode === 'exact' ? ' (exact)' : ' (Muffy follows it)') + (d.settings.defaultTemplate === t.id ? ', default' : '') + '</option>'; }).join('') + '</select>' + (dr.template ? '<div class="muted" style="font-size:12px">This draft used: ' + esc(dr.template) + '</div>' : '') +
      '<label>Your pointers for Muffy (one a line: what to mention, the ask, the tone, the length)</label><textarea id="drPts" style="min-height:70px" placeholder="e.g. Mention our MSI decarbonisation work\nAsk for a call next week\nKeep it under 120 words">' + esc((c.pointers || []).join('\n')) + '</textarea>' +
      '<label style="display:flex;gap:8px;align-items:center;color:#1f2937;font-size:13px"><input type="checkbox" id="drKeep" style="width:auto"> Keep these pointers for every draft</label>' +
      ((d.settings.pointers || []).length ? '<div class="muted" style="font-size:12px">Standing pointers (Settings): ' + esc(d.settings.pointers.join('; ')) + '</div>' : '') +
      '<div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn" id="drRe">✨ Redraft with Muffy</button><button class="btn" id="drOut"' + (opted ? ' disabled' : '') + ' title="Opens a new email in your Outlook app and copies the formatted message, signature and picture: click in the body and press Ctrl+V">✉ Open in Outlook</button><button class="btn" id="drEml"' + (opted ? ' disabled' : '') + ' title="Downloads the whole email as an Outlook draft file: open it and it is ready to send (classic Outlook)">⬇ Outlook draft file</button><button class="btn" id="drOwa"' + (opted ? ' disabled' : '') + ' title="Opens a new email in Outlook on the web (Microsoft 365)">🌐 Outlook on the web</button><button class="btn btn-gold" id="drSend"' + (opted ? ' disabled' : '') + '>📧 ' + (sent ? 'Send a follow-up…' : 'Send…') + '</button></div><div id="drConf"></div>' +
      '<h3 style="margin:18px 0 0">🔗 LinkedIn note</h3><textarea id="drLi" style="min-height:80px">' + esc(dr.li || '') + '</textarea>' +
      '<div style="display:flex;gap:8px;margin-top:8px"><button class="btn" id="drLiGo"' + (c.linkedin ? '' : ' disabled') + '>📋 Copy the note and open their profile</button></div><div class="muted" style="font-size:12px;margin-top:4px">You send it yourself on LinkedIn: Champ never messages for you there.</div>' +
      '<label>Notes</label><textarea id="drNotes" style="min-height:70px">' + esc(c.notes || '') + '</textarea>' +
      '<h3 style="margin:18px 0 0">🕘 History</h3><ul class="crm-hist">' + (c.history || []).slice().reverse().map(function (h) { return '<li>' + esc(whenT(h.at)) + ': ' + esc(h.what) + '</li>'; }).join('') + '</ul>';
    document.body.appendChild(el);
    var val = function (k) { var i = el.querySelector('[data-k="' + k + '"]'); return i ? i.value.trim() : ''; };
    var draft = function () { return { subject: $('#drSub').value, body: $('#drBody').value, li: $('#drLi').value }; };
    var saveAll = function () { var f = { draft: draft(), notes: $('#drNotes').value, template: $('#drTpl') ? $('#drTpl').value : undefined }; ['name', 'hon', 'title', 'company', 'kind', 'sender', 'country', 'email', 'phone', 'linkedin', 'website'].forEach(function (k) { f[k] = val(k); }); if (f.email !== (c.email || '')) f.emailVerified = false; return api('crmSave', { id: id, f: f }).then(function (r) { swap(r.contact); c = r.contact; return r.contact; }); };
    $('#drX').onclick = function () { saveAll().catch(function () {}); el.remove(); S.open = ''; draw(); };
    var gb = $('#drGap'); if (gb) gb.onclick = function () { var b = this; b.disabled = true; b.textContent = '🔍 Muffy is reading their reports (up to 3 minutes)…'; say('Reading their reports and checking the rules for ' + (c.country || 'their country') + '. Sniff sniff!', { speak: false });
      bg({ mode: 'crmGap', cid: id }, function (r) { swap(r.contact); drawer(id); draw(); say(r.gap && r.gap.gaps && r.gap.gaps.length ? 'Found ' + r.gap.gaps.length + ' gaps. The first: ' + r.gap.gaps[0].gap : 'Done. Have a look.', { speak: false }); },
        function (e) { b.disabled = false; b.textContent = '🔍 Analyse their ESG standing'; fail(e); }); };
    var gd = $('#drGapDraft'); if (gd) gd.onclick = function () { var b = this; b.disabled = true; b.textContent = '✍️ Redrafting…'; bg({ mode: 'crmDraft', cid: id, f: {} }, function (r) { swap(r.contact); drawer(id); draw(); say('New draft, built on their gaps.', { speak: false }); }, function (e) { b.disabled = false; b.textContent = '✍️ Redraft the email from these gaps'; fail(e); }); };
    var rd = $('#drRead'); if (rd) rd.onclick = function () { var b = this; b.disabled = true; b.textContent = '📄 Muffy is reading (up to 2 minutes)…'; say('Reading their sustainability report. Sniff sniff!', { speak: false });
      bg({ mode: 'crmRead', cid: id }, function (r) { swap(r.contact); drawer(id); draw(); var f = r.found || {}; say(f.person ? 'Found ' + c.name.split(' ')[0] + '\'s own email in their report!' : f.team && f.team.length ? 'I found their ' + f.team[0].kind + ' contact. Have a look.' : 'Nothing printed in what I read, sorry.', { bark: !!(f.person || (f.team && f.team.length)) }); },
        function (e) { b.disabled = false; b.textContent = '📄 Read their sustainability report'; fail(e); }); };
    Array.prototype.forEach.call(el.querySelectorAll('[data-use]'), function (b) { b.onclick = function () { var p = c.published || {}, rows = (p.person ? [p.person] : []).concat(p.team || []), f = rows[+b.getAttribute('data-use')]; if (!f) return;
      el.querySelector('[data-k="email"]').value = f.email; if (f.phone && !val('phone')) el.querySelector('[data-k="phone"]').value = f.phone;
      api('crmSave', { id: id, f: { email: f.email, emailSource: f.kind === 'person' ? 'Published (their own)' : 'Published (' + f.kind + ' team)', phone: f.phone && !c.phone ? f.phone : undefined } }).then(function (r) { swap(r.contact); c = r.contact; if (r.contact.needDraft) writeDraft(id); else { drawer(id); draw(); } toast('Using ' + f.email); }).catch(fail); }; });
    $('#drSave').onclick = function () { var had = c.email; saveAll().then(function (x) { toast('Saved'); if (x.email && x.email !== had && x.needDraft) writeDraft(id); else drawer(id); }).catch(fail); };
    $('#drDel').onclick = function () { if (!confirm('Remove ' + c.name + ' from the CRM?')) return; api('crmDelete', { id: id }).then(function () { S.d.list = S.d.list.filter(function (x) { return x.id !== id; }); el.remove(); S.open = ''; draw(); }).catch(fail); };
    $('#drEmail').onclick = function () { var b = this; b.disabled = true; b.textContent = '🔎 Looking (up to a minute)…'; saveAll().then(function () { bg({ mode: 'crmEmail', cid: id }, function (r) { swap(r.contact); if (r.error) toast(r.error, true); else say('Found their work email!', { bark: true }); drawer(id); draw(); }, function (e) { b.disabled = false; b.textContent = '🔎 Find email'; fail(e); }); }).catch(fail); };
    $('#drRe').onclick = function () { var b = this, pts = $('#drPts').value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean), keep = $('#drKeep').checked; b.disabled = true; b.textContent = '✨ Muffy is writing' + (pts.length ? ' with your pointers' : '') + '…'; saveAll().then(function () { bg({ mode: 'crmDraft', cid: id, f: { pointers: pts, keep: keep } }, function (r) { swap(r.contact); if (keep) api('crmList', {}).then(function (dd) { S.d.settings = dd.settings; drawer(id); }); drawer(id); say('Fresh draft' + (pts.length ? ', with your pointers' : '') + '. Have a read and change anything you like.'); }, function (e) { b.disabled = false; b.textContent = '✨ Redraft with Muffy'; fail(e); }); }).catch(fail); };
    $('#drLiGo').onclick = function () { var t = $('#drLi').value; saveAll().then(function () { return api('crmSave', { id: id, f: { notes: $('#drNotes').value, status: c.status === 'new' ? 'linkedin' : c.status } }); }).catch(function () {});
      (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { toast('Note copied: paste it in LinkedIn'); }, function () { toast('Copy the note by hand'); }); window.open(c.linkedin, '_blank', 'noopener'); };
    var outlook = function (web) {   // the draft as a new email in Outlook (the app with the formatted message pasted, a draft file, or on the web); then "Did you send it?"
      var to = val('email'); if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(to)) return toast('Check the email address first.', true);
      if ((val('kind') || c.kind) === 'competitor' && !confirm(c.name + ' is marked as a Competitor. Open the email anyway?')) return;
      var got = saveAll().then(function () { return api('crmCompose', { id: id }); }), rich = web === 'app' || web === 'web';
      // ✉️ the formatted message (text, signature, picture) goes on the clipboard while the click still counts, then Outlook opens with the address and subject: paste it in with Ctrl+V
      var copied = rich ? richCopy(got) : Promise.resolve(false);
      got.then(function (m) {
        var q = 'subject=' + encodeURIComponent(m.subject), qPlain = q + '&body=' + encodeURIComponent(m.body.replace(/\n/g, '\r\n'));
        copied.then(function (ok) {
          if (web === 'eml') return emlDraft(m, c).catch(function () { location.href = 'mailto:' + encodeURIComponent(m.to).replace(/%40/g, '@') + '?' + qPlain; });
          if (web === 'web') window.open('https://outlook.office.com/mail/deeplink/compose?to=' + encodeURIComponent(m.to) + '&' + (ok ? q : qPlain), '_blank', 'noopener');
          else location.href = 'mailto:' + encodeURIComponent(m.to).replace(/%40/g, '@') + '?' + (ok ? q : qPlain);
          if (ok) toast('Outlook is opening. Click in the message body and press Ctrl+V: the formatted email, signature' + (m.season ? ' and season\'s greetings' : '') + ' go in.', false);
        });
        $('#drConf').innerHTML = '<div class="crm-conf"><b>Did you send it from Outlook?</b> Champ can\'t see Outlook, so tell it here and Muffy will watch for the reply.' + ($('#drBro').checked ? '<br>📎 Attach the brochure in Outlook yourself.' : '') +
          (web === 'app' || web === 'web' ? '<br>📋 The formatted message is copied: click in the body of the new email and press <b>Ctrl+V</b> (⌘V on a Mac). Nothing pasted? <button class="btn" id="drCopy" style="padding:2px 8px;font-size:12px">📋 Copy the email again</button>' : '') +
          '<div style="display:flex;gap:8px;margin-top:10px"><button class="btn btn-gold" id="drSent">✓ Yes, mark it as sent</button><button class="btn" id="drNo">Not yet</button></div></div>';
        $('#drNo').onclick = function () { $('#drConf').innerHTML = ''; };
        var cp = $('#drCopy'); if (cp) cp.onclick = function () { richCopy(Promise.resolve(m)).then(function (ok) { toast(ok ? 'Copied: click in the Outlook message body and press Ctrl+V.' : 'This browser would not copy it. Use ⬇ Outlook draft file instead.', !ok); }); };
        $('#drSent').onclick = function () { api('crmMarkSent', { id: id, how: web === 'web' ? 'Outlook on the web' : 'Outlook' }).then(function (r) { swap(r.contact); say('Sent to ' + c.name + '! I\'ll watch the inbox for a reply.', { bark: true }); drawer(id); draw(); }).catch(fail); };
      }).catch(fail);
    };
    $('#drOut').onclick = function () { outlook('app'); }; $('#drOwa').onclick = function () { outlook('web'); }; $('#drEml').onclick = function () { outlook('eml'); };
    $('#drSend').onclick = function () {   // you approve each email: what goes, to whom
      var to = val('email'), sub = $('#drSub').value.trim(), bro = $('#drBro').checked; if ((val('kind') || c.kind) === 'competitor' && !confirm(c.name + ' is marked as a Competitor. Email them anyway?')) return;
      if (!d.ready.smtp) return toast('Add the mailbox settings in Netlify first (see the note at the top).', true);
      if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(to)) return toast('Check the email address first.', true); if (!sub || !$('#drBody').value.trim()) return toast('Write the subject and the message first.', true);
      $('#drConf').innerHTML = '<div class="crm-conf"><b>Send this email now?</b><br>To: <b>' + esc(to) + '</b>' + (c.emailVerified ? '' : ' <span style="color:#b45309">(not verified)</span>') + '<br>From: ceo@gkhconsultancy.com<br>Subject: ' + esc(sub) + '<br>' + (bro ? '📎 With the brochure<br>' : '') +
        '<div style="display:flex;gap:8px;margin-top:10px"><button class="btn btn-gold" id="drGo">📧 Send now</button><button class="btn" id="drNo">Not yet</button></div></div>';
      $('#drNo').onclick = function () { $('#drConf').innerHTML = ''; };
      $('#drGo').onclick = function () { var b = this; b.disabled = true; b.textContent = 'Sending…';
        saveAll().then(function () { bg({ mode: 'crmSend', cid: id, f: { to: to, subject: sub, body: $('#drBody').value, brochure: bro } }, function (r) { swap(r.contact); say('Sent to ' + c.name + '! I\'ll watch the inbox for a reply.', { bark: true }); drawer(id); draw(); },
          function (e) { b.disabled = false; b.textContent = '📧 Send now'; fail(e); }); }).catch(fail); };
    };
  }

  // 🔍 ESG gap analysis: where the company stands, what its country and size require, the gaps (from its own report) and how to pitch
  function gapBox(c) {
    var g = c.gap, head = '<h3 style="margin:18px 0 4px">🔍 ESG gap analysis</h3>';
    if (!g) return head + '<div class="muted" style="font-size:13px">Muffy reads their sustainability or annual report and website, checks them against what ' + esc(c.country || 'their country') + ' requires, and finds the gaps your email can speak to.' + ((c.kind === 'client' || c.kind === 'prospect' || !c.kind) ? ' The pitch is built on it (Redraft runs it first if needed).' : '') + ' <button class="btn" id="drGap" style="margin-top:6px">🔍 Analyse their ESG standing</button></div>';
    var st = g.standing || {}, rq = g.requirements || {}, row = function (k, v) { return v ? '<tr><td class="muted" style="padding:3px 8px 3px 0;white-space:nowrap;vertical-align:top">' + esc(k) + '</td><td style="padding:3px 0">' + esc(v) + '</td></tr>' : ''; };
    var VAR = { report: 'A: they publish a sustainability report', some: 'B: ESG only in their annual report or website', none: 'C: nothing on ESG found yet' }, SCOPE = { yes: 'the rules apply to them', 'not yet': 'the rules reach them soon', no: 'not required: the pitch speaks to customers, lenders and investors', unsure: 'not sure the rules apply: the pitch does not claim they must report' }, pitched = (c.kind === 'client' || c.kind === 'prospect' || !c.kind);
    return head + '<div style="font-size:13px"><p style="margin:2px 0 6px">' + esc(g.summary || '') + '</p>' +
      (g.maturity ? '<p style="margin:0 0 6px"><span class="pill" style="background:#e0e7ff;font-size:11.5px">' + (pitched ? '🎯 Pitch variation ' : 'Maturity ') + esc(VAR[g.maturity] || g.maturity) + '</span> <span class="muted" style="font-size:12px">' + esc(SCOPE[g.in_scope] || '') + (g.first_year ? ' · first period ' + esc(g.first_year) : '') + '</span></p>' : '') +
      ((g.strengths || []).length ? '<b>What they do well</b> <span class="muted" style="font-size:12px">(the pitch opens with this)</span><ul style="margin:2px 0 8px;padding-left:18px">' + g.strengths.map(function (x) { return '<li>' + esc(x.what) + (x.source ? ' <a href="' + esc(x.source) + '" target="_blank" rel="noopener" style="font-size:12px">source ↗</a>' : '') + '</li>'; }).join('') + '</ul>' : '') +
      '<b>Where they stand</b><table style="font-size:12.5px;margin:2px 0 8px">' + row('Standards', (st.standards || []).join(', ') || 'none named') + row('Scope 1 and 2', st.scope12) + row('Scope 3', st.scope3) + row('Targets', st.targets) + row('Scenario analysis', st.scenario_analysis) + row('Transition plan', st.transition_plan) + row('Assurance', st.assurance) + '</table>' +
      '<b>What they must do</b><p style="margin:2px 0 8px">' + esc([rq.regime, rq.likely_group ? 'likely ' + rq.likely_group : '', rq.from ? 'from ' + rq.from : ''].filter(Boolean).join(' · ')) + (rq.sure ? ' <span class="muted">(' + esc(rq.sure) + ' confidence)</span>' : '') + (rq.what ? '<br>' + esc(rq.what) : '') + '</p>' +
      '<b>Gaps</b><ol style="margin:2px 0 8px;padding-left:18px">' + (g.gaps || []).map(function (x) { return '<li style="margin:3px 0"><b>' + esc(x.gap) + '</b>' + (x.deadline ? ' <span class="pill" style="background:#fef3c7;font-size:11px">' + esc(x.deadline) + '</span>' : '') + '<br><span class="muted">' + esc(x.why || '') + '</span>' + (x.source ? ' <a href="' + esc(x.source) + '" target="_blank" rel="noopener" style="font-size:12px">source ↗</a>' : '') + '</li>'; }).join('') + '</ol>' +
      ((g.questions || []).length ? '<b>Questions for their board</b><ul style="margin:2px 0 8px;padding-left:18px">' + g.questions.map(function (q) { return '<li>' + esc(q) + '</li>'; }).join('') + '</ul>' : '') +
      '<div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;padding:8px 10px"><b>Our pitch:</b> ' + esc(g.offer || '') + (g.angle ? '<br><b>Angle:</b> ' + esc(g.angle) : '') + (g.opening ? '<br><b>Opening line:</b> <i>' + esc(g.opening) + '</i>' : '') + '</div>' +
      '<div class="muted" style="font-size:12px;margin-top:6px">From ' + (g.sources || []).map(function (u, i) { return '<a href="' + esc(u) + '" target="_blank" rel="noopener">' + (i + 1) + '</a>'; }).join(', ') + ' (read ' + esc(when(g.at)) + '). AI analysis of public documents: check before quoting it. Muffy\'s redraft uses these gaps.</div>' +
      '<div class="row" style="gap:6px;margin-top:8px"><button class="btn" id="drGap">🔍 Analyse again</button><button class="btn btn-gold" id="drGapDraft">' + (pitched ? '🎯 Write the pitch' : '✍️ Redraft the email from these gaps') + '</button></div></div>';
  }
  function pubBox(c) {   // what the company publishes: the addresses and phones printed in its reports, with where they came from
    var p = c.published || {}, rows = (p.person ? [p.person] : []).concat(p.team || []);
    var head = '<h3 style="margin:18px 0 4px">📄 What ' + esc(c.company || 'the company') + ' publishes</h3>';
    if (!c.readAt) return head + '<div class="muted" style="font-size:13px">Muffy hasn\'t read their reports yet. <button class="btn" id="drRead">📄 Read their sustainability report</button></div>';
    if (!rows.length) return head + '<div class="muted" style="font-size:13px">No contact email printed in what Muffy read (' + esc(when(c.readAt)) + '). <button class="btn" id="drRead">📄 Read again</button></div>';
    return head + '<div style="font-size:13px">' + rows.map(function (f, i) {
      return '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:5px 0;border-bottom:1px solid #eef2f7"><b>' + esc(f.email) + '</b><span class="muted">' + esc(f.kind === 'person' ? 'their own' : f.kind) + (f.phone ? ' · tel ' + esc(f.phone) : '') + '</span>' +
        (f.src && f.src.url ? '<a href="' + esc(f.src.url) + '" target="_blank" rel="noopener" style="font-size:12px">' + esc((f.src.title || 'source').slice(0, 60)) + ' ↗</a>' : '') +
        (c.email === f.email ? '<span style="color:#15803d;font-size:12px">✓ in use</span>' : '<button class="btn" data-use="' + i + '" style="margin-left:auto">Use this email</button>') + '</div>'; }).join('') +
      '<div class="muted" style="font-size:12px;margin-top:4px">Printed in their own reports or pages (read ' + esc(when(c.readAt)) + '). A team address reaches the sustainability office, not ' + esc((c.name || '').split(' ')[0]) + ' by name: say who it\'s for in the first line.</div></div>';
  }
  // ---------- importing a template: .docx is unzipped here in the browser; .eml gives its Subject; .html becomes plain text ----------
  function fileText(file) {
    var low = file.name.toLowerCase();
    if (/\.docx$/.test(low)) return file.arrayBuffer().then(docxText).then(function (b) { return splitSubject(b); });
    return file.text().then(function (t) {
      if (/\.eml$/.test(low)) { var head = t.split(/\r?\n\r?\n/)[0], sub = (head.match(/^Subject:\s*(.*)$/mi) || [])[1] || '', body = t.slice(head.length).replace(/^\s+/, ''); if (/<html|<body|<p[ >]/i.test(body)) body = htmlText(body); return { subject: sub.trim(), body: body.trim() }; }
      if (/\.html?$/.test(low)) return splitSubject(htmlText(t));
      return splitSubject(t); });
  }
  function splitSubject(t) { t = String(t || '').replace(/\r\n/g, '\n').trim(); var m = t.match(/^Subject:\s*(.+)\n+/i); return m ? { subject: m[1].trim(), body: t.slice(m[0].length).trim() } : { subject: '', body: t }; }
  // ✉️ the email as an Outlook draft (.eml, opened as a new message ready to send): the text, the sender's signature, then the season's greetings picture, then the opt-out
  function b64u(str) { return btoa(unescape(encodeURIComponent(str))); }
  function wrap76(b) { return b.replace(/.{1,76}/g, function (x) { return x + '\r\n'; }); }
  function emlHtml(m, web) { var e = function (t) { return esc(t); }, P = String(m.html || e(m.text || '')).split(/\n{2,}/).map(function (p) { return '<p style="margin:0 0 12px">' + p.replace(/\n/g, '<br>') + '</p>'; }).join('');   // m.html: the text with its bold, italic and green marks
    return '<html><body><div style="font:11pt Calibri,Arial,sans-serif;color:#1f2937">' + P + '<p style="margin:18px 0 12px;line-height:1.45">' + (m.signHtml || (e(m.sign).replace(/\n/g, '<br>') + (m.linkedin ? '<br><span style="color:#0a66c2">' + e(m.linkedin.replace(/^https?:\/\/(www\.)?/, '')) + '</span>' : ''))) + '</p>' +
      (m.season ? '<p style="margin:14px 0"><img src="' + (web ? location.origin + m.season.img : 'cid:gkhseason') + '" alt="Season\'s Greetings from GKH" width="1200" style="width:100%;max-width:1200px;height:auto;border:0"></p>' : '') +
      (m.about ? '<p style="font-size:7.5pt;line-height:1.45;color:#6b7280;margin-top:16px;border-top:1px solid #e5e7eb;padding-top:8px"><b>About GKH.</b> ' + e(m.about) + '</p>' : '') +
      '<p style="font-size:8.5pt;color:#6b7280;margin-top:18px">If you would rather not hear from me again, reply "unsubscribe" or <a href="' + e(m.optout) + '" style="color:#6b7280">opt out here</a>.</p></div></body></html>'; }
  function emlDraft(m, c) {
    var pic = m.season ? fetch(m.season.img).then(function (r) { if (!r.ok) throw new Error('no picture'); return r.arrayBuffer(); }).catch(function () { m.season = null; return null; }) : Promise.resolve(null);
    return pic.then(function (buf) { var B = 'gkh' + Date.now().toString(36), H = emlHtml(m), img = '';
      if (buf && m.season) { var u = new Uint8Array(buf), bin = ''; for (var i = 0; i < u.length; i += 8192) bin += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); img = '--' + B + '\r\nContent-Type: image/jpeg; name="gkh-seasons-greetings.jpg"\r\nContent-Transfer-Encoding: base64\r\nContent-ID: <gkhseason>\r\nContent-Disposition: inline; filename="gkh-seasons-greetings.jpg"\r\n\r\n' + wrap76(btoa(bin)); }
      var eml = 'To: ' + m.to + '\r\nSubject: =?UTF-8?B?' + b64u(m.subject) + '?=\r\nX-Unsent: 1\r\nMIME-Version: 1.0\r\nContent-Type: multipart/related; boundary="' + B + '"\r\n\r\n' +
        '--' + B + '\r\nContent-Type: text/html; charset="utf-8"\r\nContent-Transfer-Encoding: base64\r\n\r\n' + wrap76(b64u(H)) + img + '--' + B + '--\r\n';
      M.crmLastEml = eml;   // (for the tests)
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([eml], { type: 'message/rfc822' })); a.download = (String(c.name || 'email').replace(/[^A-Za-z0-9 -]+/g, '').trim() || 'email') + ' (draft).eml'; document.body.appendChild(a); a.click(); a.remove();
      toast('Open the downloaded email: Outlook shows it as a new message, ready to send' + (m.season ? ', with the season\'s greetings' : '') + '.'); }); }
  M.crmEmlHtml = emlHtml;
  function richCopy(got) {   // the clipboard, written inside the click (the browser allows it then); false if the browser refuses
    try { if (!navigator.clipboard || !window.ClipboardItem) return Promise.resolve(false);
      var html = got.then(function (m) { return new Blob([emlHtml(m, true)], { type: 'text/html' }); }), plain = got.then(function (m) { return new Blob([m.body], { type: 'text/plain' }); });
      return navigator.clipboard.write([new ClipboardItem({ 'text/html': html, 'text/plain': plain })]).then(function () { return true; }, function () { return false; });
    } catch (e) { return Promise.resolve(false); } }
  function htmlText(h) { var d = new DOMParser().parseFromString(h, 'text/html'); d.querySelectorAll('br').forEach(function (b) { b.replaceWith('\n'); }); d.querySelectorAll('p,div,li,h1,h2,h3,tr').forEach(function (b) { b.append('\n'); }); return (d.body.textContent || '').replace(/\n{3,}/g, '\n\n').trim(); }
  function docxText(buf) {   // a Word file is a zip: find word/document.xml, inflate it, keep the paragraphs
    var u8 = new Uint8Array(buf), dv = new DataView(buf), eocd = -1, i;
    for (i = u8.length - 22; i >= Math.max(0, u8.length - 65558); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) return Promise.reject(new Error('not a Word file'));
    var n = dv.getUint16(eocd + 10, true), p = dv.getUint32(eocd + 16, true);
    for (var k = 0; k < n; k++) { var method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), el2 = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), lho = dv.getUint32(p + 42, true), name = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nl));
      if (name === 'word/document.xml') { var start = lho + 30 + dv.getUint16(lho + 26, true) + dv.getUint16(lho + 28, true), data = u8.subarray(start, start + csize);
        var xmlP = method === 0 ? Promise.resolve(data) : new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
        return xmlP.then(function (x) { var xml = new TextDecoder().decode(x);
          return xml.replace(/<w:tab\/>/g, '\t').replace(/<w:br[^>]*\/>/g, '\n').replace(/<\/w:p>/g, '\n').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/\n{3,}/g, '\n\n').trim(); }); }
      p += 46 + nl + el2 + cl; }
    return Promise.reject(new Error('no text in that Word file'));
  }

  // ---------- settings and the brochure ----------
  function settingsPanel() {
    var s = S.d.settings, old = $('#crmDr'); if (old) old.remove(); S.open = '';
    var all = ['Australia', 'Malaysia', 'Singapore', 'United Arab Emirates', 'New Zealand'];
    var el = document.createElement('div'); el.className = 'crm-dr'; el.id = 'crmDr';
    el.innerHTML = '<div style="display:flex;justify-content:space-between"><h2>⚙ Muffy\'s settings</h2><button class="btn" id="drX">✕</button></div>' +
      '<div class="crm-g2"><div><label>People a day in each country</label><input type="number" min="1" max="8" id="sN" value="' + esc(s.perCountry) + '"></div><div><label>Lowest fit to keep (0 to 100)</label><input type="number" min="0" max="100" id="sFit" value="' + esc(s.minFit) + '"></div></div>' +
      '<label>Countries</label>' + all.map(function (c) { return '<label style="display:inline-flex;gap:6px;margin-right:14px;color:#1f2937;font-size:14px"><input type="checkbox" style="width:auto" data-ct="' + esc(c) + '"' + ((s.countries || []).indexOf(c) >= 0 ? ' checked' : '') + '>' + (FLAG[c] || '') + ' ' + esc(c) + '</label>'; }).join('') +
      '<label>Titles Muffy looks for (one a line; a different one each day)</label><textarea id="sT" style="min-height:90px">' + esc((s.titles || []).join('\n')) + '</textarea>' +
      '<label style="display:flex;gap:8px;align-items:center;color:#1f2937;font-size:14px"><input type="checkbox" style="width:auto" id="sAuto"' + (s.auto ? ' checked' : '') + '> Muffy fetches each morning at 7 am (Sydney), looks up emails through the day and reads the inbox each hour</label>' +
      '<label>What the email should say</label><textarea id="sF" style="min-height:110px">' + esc(s.focus) + '</textarea>' +
      '<h3 style="margin:16px 0 4px">✉ Your email templates</h3><div class="muted" style="font-size:12px">Placeholders filled for each person: {first_name} {last_name} {name} {title} {company} {country} {why} {angle} {my_linkedin}. "Muffy follows it" keeps your structure and wording and personalises the gaps; "Exact" only fills the placeholders.</div><div id="sTpls"></div>' +
      '<div style="display:flex;gap:8px;margin:8px 0 4px;flex-wrap:wrap"><button class="btn" id="sTplNew">＋ New template</button><label class="btn" style="cursor:pointer">📥 Import a file (.docx, .txt, .html, .eml)<input type="file" id="sTplFile" accept=".docx,.txt,.md,.html,.htm,.eml" hidden></label></div>' +
      '<label>Standing pointers for every draft (one a line)</label><textarea id="sPts" style="min-height:80px">' + esc((s.pointers || []).join('\n')) + '</textarea>' +
      '<h4 style="margin:14px 0 4px">✉️ Who sends (the From column)</h4><div class="muted" style="font-size:12px">Each sender\'s signature goes under the email, then the season\'s greetings in season. Add your phone and email here (they are kept with your settings, not in Champ\'s code).</div>' +
      senders().map(function (x, i) { return '<div style="border:1px solid #e5e7eb;border-radius:8px;padding:8px;margin:6px 0"><div style="display:flex;gap:6px"><input data-snd="' + i + '.name" value="' + esc(x.name || '') + '" placeholder="Name"><input data-snd="' + i + '.role" value="' + esc(x.role || '') + '" placeholder="Role (for the pitch)"></div>' +
        '<textarea data-snd="' + i + '.sign" style="min-height:96px;margin-top:6px" placeholder="Signature">' + esc(x.sign || '') + '</textarea><input type="hidden" data-snd="' + i + '.id" value="' + esc(x.id) + '"></div>'; }).join('') +
      '<label>ℹ️ About GKH (small print at the foot of every email; leave empty for none)</label><textarea id="sAbout" maxlength="3000" style="min-height:110px">' + esc(s.about || '') + '</textarea>' +
      '<label>🎁 Offer in pitches (optional: Muffy states it exactly as written, never invents one)</label><input id="sOffer" maxlength="300" value="' + esc(s.offer || '') + '" placeholder="e.g. A complimentary AASB S2 readiness review for organisations that start before 31 March">' +
      '<label>Offer ends</label><input id="sOfferEnd" type="date" value="' + esc(s.offerUntil || '') + '" style="max-width:200px">' +
      '<div class="muted" style="font-size:12px;margin-top:4px">From 10 December to 31 January the pitch opens and closes with a New Year wish. Any introductory price must be a time-limited founding price with the list price stated.</div>' +
      '<label>Your LinkedIn profile</label><input id="sLi" value="' + esc(s.linkedin) + '"><label>Signature</label><textarea id="sSig" style="min-height:90px">' + esc(s.signature) + '</textarea>' +
      '<label>Brochure (PDF, up to about 4 MB)</label><div>' + (S.d.brochure ? '📎 ' + esc(S.d.brochure.name) + ' (' + Math.round(S.d.brochure.size / 1024) + ' KB) <button class="btn" id="sBroX">Remove</button>' : '<span class="muted">None yet</span>') + '</div><input type="file" accept="application/pdf" id="sBro">' +
      '<div style="margin-top:14px"><button class="btn btn-gold" id="sSave">💾 Save settings</button></div>';
    document.body.appendChild(el);
    $('#drX').onclick = function () { el.remove(); };
    var T = JSON.parse(JSON.stringify(s.templates || [])), defT = s.defaultTemplate || '';
    var drawT = function () { $('#sTpls').innerHTML = T.length ? T.map(function (t, i) { return '<div style="border:1px solid #e2e8f0;border-radius:10px;padding:8px 10px;margin-top:8px">' +
        '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><input data-tn="' + i + '" value="' + esc(t.name) + '" style="flex:1;min-width:140px" placeholder="Name"><select data-tm="' + i + '" style="width:auto"><option value="guide"' + (t.mode !== 'exact' ? ' selected' : '') + '>Muffy follows it</option><option value="exact"' + (t.mode === 'exact' ? ' selected' : '') + '>Exact</option></select>' +
        '<label style="display:flex;gap:4px;align-items:center;margin:0;font-size:13px;color:#1f2937"><input type="radio" name="sDef" data-td="' + i + '" style="width:auto"' + (defT === t.id ? ' checked' : '') + '> Default</label><button class="btn" data-tx="' + i + '" title="Delete">🗑</button></div>' +
        '<input data-ts="' + i + '" value="' + esc(t.subject || '') + '" placeholder="Subject (optional)" style="margin-top:6px"><textarea data-tb="' + i + '" style="min-height:120px;margin-top:6px">' + esc(t.body || '') + '</textarea></div>'; }).join('') + '<label style="display:flex;gap:4px;align-items:center;font-size:13px;color:#1f2937;margin-top:6px"><input type="radio" name="sDef" data-td="-1" style="width:auto"' + (!defT ? ' checked' : '') + '> No default: Muffy writes his own unless a person has a template</label>' : '<div class="muted" style="font-size:13px;margin-top:6px">No templates yet.</div>';
      Array.prototype.forEach.call(el.querySelectorAll('[data-tx]'), function (b) { b.onclick = function () { pull(); var i = +b.getAttribute('data-tx'); if (T[i] && T[i].id === defT) defT = ''; T.splice(i, 1); drawT(); }; }); };
    var pull = function () { T.forEach(function (t, i) { var g = function (a) { var x = el.querySelector('[' + a + '="' + i + '"]'); return x ? x.value : ''; }; t.name = g('data-tn'); t.mode = g('data-tm'); t.subject = g('data-ts'); t.body = g('data-tb'); var r = el.querySelector('[data-td="' + i + '"]'); if (r && r.checked) defT = t.id; });
      var none = el.querySelector('[data-td="-1"]'); if (none && none.checked) defT = ''; };
    drawT();
    $('#sTplNew').onclick = function () { pull(); T.push({ id: 'T' + Date.now().toString(36), name: 'My template', subject: 'Introduction: GKH Project Champ for {company}', body: 'Dear {first_name},\n\n', mode: 'guide' }); drawT(); };
    $('#sTplFile').onchange = function () { var file = this.files[0]; if (!file) return; pull();
      fileText(file).then(function (t) { if (!t.body.trim()) return toast('No text found in that file.', true); T.push({ id: 'T' + Date.now().toString(36), name: file.name.replace(/\.[a-z]+$/i, ''), subject: t.subject, body: t.body, mode: 'guide' }); drawT(); toast('Imported: check it, then Save settings'); }).catch(function (e) { toast('Could not read that file: ' + e.message, true); }); this.value = ''; };
    $('#sSave').onclick = function () { pull(); var f = { templates: T, defaultTemplate: defT, perCountry: +$('#sN').value, minFit: +$('#sFit').value, auto: $('#sAuto').checked, focus: $('#sF').value, pointers: $('#sPts').value, offer: $('#sOffer').value, offerUntil: $('#sOfferEnd').value, about: $('#sAbout').value, senders: (function () { var L = []; document.querySelectorAll('[data-snd]').forEach(function (el) { var p = el.getAttribute('data-snd').split('.'), i = +p[0]; L[i] = L[i] || {}; L[i][p[1]] = el.value; }); return L.filter(Boolean); })(), linkedin: $('#sLi').value, signature: $('#sSig').value,
        countries: Array.prototype.filter.call(el.querySelectorAll('[data-ct]'), function (x) { return x.checked; }).map(function (x) { return x.getAttribute('data-ct'); }), titles: $('#sT').value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean) };
      if (!f.countries.length) return toast('Pick at least one country.', true);
      api('crmSettings', { f: f }).then(function (r) { S.d.settings = r.settings; toast('Saved'); el.remove(); draw(); }).catch(fail); };
    var rm = $('#sBroX'); if (rm) rm.onclick = function () { api('crmBrochure', {}).then(function () { S.d.brochure = null; settingsPanel(); }).catch(fail); };
    $('#sBro').onchange = function () { var f = this.files[0]; if (!f) return; if (f.size > 4.1e6) return toast('That PDF is too large (up to about 4 MB).', true);
      var rd = new FileReader(); rd.onload = function () { api('crmBrochure', { name: f.name, data: rd.result }).then(function (r) { S.d.brochure = r.brochure; toast('Brochure saved'); settingsPanel(); }).catch(fail); }; rd.readAsDataURL(f); };
  }

  M.crmFileText = fileText;   // for the tests
  M.addView('crm', 'CRM', page, 'crmout');
})();
