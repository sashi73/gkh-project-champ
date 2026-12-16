/* GKH Project Champ: 🐶 Admin › CRM. Muffy, the cocker spaniel, finds decision-makers at ESG-active companies (Australia, Malaysia,
   Singapore, the UAE), says why each is worth reaching and drafts the email and a LinkedIn note. The grid works like a spreadsheet:
   sort, filter, edit a cell in place, export. Open a person to check the details and the draft, then Send (every email is approved
   here, one by one) from the GKH mailbox, with the brochure if you like. The inbox tells the grid who replied, bounced or opted out.
   LinkedIn: Champ opens the profile and copies the note; you send it yourself. The owner only. */
(function () {
  'use strict';
  var M = window.MBS; if (!M) return;
  var api = M.api, esc = M.esc, fail = M.fail, toast = M.toast, $ = M.$;
  var S = { sort: 'created', dir: -1, q: '', st: '', ct: '', open: '' };
  var ST = { new: ['New', '#64748b'], ready: ['Ready to send', '#2563eb'], linkedin: ['LinkedIn only', '#0a66c2'], sent: ['Sent', '#7c3aed'], replied: ['Replied', '#059669'], meeting: ['Meeting', '#d97706'], customer: ['Customer', '#15803d'], bounced: ['Bounced', '#dc2626'], optout: ['Opted out', '#991b1b'], notnow: ['Not now', '#94a3b8'] };
  var FLAG = { Australia: '🇦🇺', Malaysia: '🇲🇾', Singapore: '🇸🇬', 'United Arab Emirates': '🇦🇪' };
  var when = function (t) { return t ? new Date(t).toLocaleDateString('en-AU', { timeZone: 'Australia/Sydney', day: 'numeric', month: 'short' }) : ''; };
  var whenT = function (t) { return t ? new Date(t).toLocaleString('en-AU', { timeZone: 'Australia/Sydney', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : ''; };

  // ---------- Muffy: an SVG cocker spaniel who wags, tilts, flaps her ears, barks and talks ----------
  var MUFFY = '<svg class="mf-dog" viewBox="0 0 200 200" aria-hidden="true">' +
    '<g class="mf-tail"><path d="M150 150 q30 -10 34 -38 q4 -14 -6 -12 q-8 18 -32 34z" fill="#c9883d"/></g>' +
    '<ellipse cx="108" cy="160" rx="52" ry="30" fill="#d89a4e"/>' +
    '<ellipse cx="82" cy="186" rx="12" ry="8" fill="#c9883d"/><ellipse cx="128" cy="186" rx="12" ry="8" fill="#c9883d"/>' +
    '<g class="mf-head">' +
      '<g class="mf-earl"><path d="M58 70 q-26 6 -30 44 q-4 34 14 44 q18 6 26 -14 q8 -30 4 -60z" fill="#b8742e"/><path d="M40 120 q-6 14 2 26 M48 112 q-6 18 0 32 M34 104 q-4 12 0 22" stroke="#9a5f24" stroke-width="3" fill="none" stroke-linecap="round"/></g>' +
      '<g class="mf-earr"><path d="M142 70 q26 6 30 44 q4 34 -14 44 q-18 6 -26 -14 q-8 -30 -4 -60z" fill="#b8742e"/><path d="M160 120 q6 14 -2 26 M152 112 q6 18 0 32 M166 104 q4 12 0 22" stroke="#9a5f24" stroke-width="3" fill="none" stroke-linecap="round"/></g>' +
      '<ellipse cx="100" cy="82" rx="46" ry="44" fill="#e0a95c"/>' +
      '<path d="M70 52 q10 -18 30 -16 q20 -2 30 16 q-14 -6 -30 -4 q-16 -2 -30 4z" fill="#c9883d"/>' +
      '<g class="mf-eyes"><ellipse cx="82" cy="80" rx="8" ry="9" fill="#2b1a0e"/><ellipse cx="118" cy="80" rx="8" ry="9" fill="#2b1a0e"/><circle cx="85" cy="77" r="2.6" fill="#fff"/><circle cx="121" cy="77" r="2.6" fill="#fff"/></g>' +
      '<path d="M74 68 q8 -5 15 0 M111 68 q8 -5 15 0" stroke="#9a5f24" stroke-width="2.5" fill="none" stroke-linecap="round"/>' +
      '<ellipse cx="100" cy="106" rx="24" ry="18" fill="#f1cf98"/>' +
      '<ellipse cx="100" cy="96" rx="9" ry="6.5" fill="#2b1a0e"/><ellipse cx="97" cy="94" rx="2.5" ry="1.5" fill="#6b5240"/>' +
      '<path d="M100 102 v6 M100 108 q-8 6 -14 0 M100 108 q8 6 14 0" stroke="#2b1a0e" stroke-width="2.2" fill="none" stroke-linecap="round"/>' +
      '<g class="mf-mouth"><path d="M88 112 q12 14 24 0z" fill="#7a2e2a"/><path d="M93 116 q7 10 14 0 q-2 8 -7 8 q-5 0 -7 -8z" fill="#e8737a"/></g>' +
      '<ellipse cx="72" cy="100" rx="6" ry="3.5" fill="#f0a0a0" opacity=".55"/><ellipse cx="128" cy="100" rx="6" ry="3.5" fill="#f0a0a0" opacity=".55"/>' +
    '</g></svg>';
  var CSS = '.crm-top{display:flex;gap:18px;align-items:center;flex-wrap:wrap;margin-bottom:14px}' +
    '.mf-box{display:flex;gap:14px;align-items:center;background:linear-gradient(135deg,#fff7ea,#fdebd0);border:1px solid #f1d3a4;border-radius:16px;padding:10px 16px 10px 8px;flex:1 1 520px;min-width:300px}' +
    '.mf-dog{width:112px;height:112px;flex:none;cursor:pointer;overflow:visible}.mf-dog .mf-head{transform-origin:100px 120px;animation:mfTilt 5s ease-in-out infinite}' +
    '.mf-dog .mf-tail{transform-origin:150px 150px;animation:mfWag .45s ease-in-out infinite alternate}.mf-dog .mf-earl{transform-origin:58px 72px;animation:mfEarL 3.2s ease-in-out infinite}.mf-dog .mf-earr{transform-origin:142px 72px;animation:mfEarR 3.2s ease-in-out infinite}' +
    '.mf-dog .mf-eyes{transform-origin:100px 80px;animation:mfBlink 4.4s infinite}.mf-dog .mf-mouth{transform-origin:100px 112px;transform:scaleY(.25);opacity:.6}' +
    '.mf-talk .mf-mouth{animation:mfTalk .22s ease-in-out infinite alternate;opacity:1}.mf-bark{animation:mfHop .28s ease-out 2}.mf-bark .mf-earl,.mf-bark .mf-earr{animation-duration:.3s}.mf-zoom .mf-tail{animation-duration:.18s}' +
    '@keyframes mfTilt{0%,70%,100%{transform:rotate(0)}78%,90%{transform:rotate(-9deg)}}@keyframes mfWag{from{transform:rotate(-14deg)}to{transform:rotate(16deg)}}' +
    '@keyframes mfEarL{0%,80%,100%{transform:rotate(0)}88%{transform:rotate(9deg)}}@keyframes mfEarR{0%,80%,100%{transform:rotate(0)}88%{transform:rotate(-9deg)}}' +
    '@keyframes mfBlink{0%,94%,100%{transform:scaleY(1)}97%{transform:scaleY(.1)}}@keyframes mfTalk{from{transform:scaleY(.3)}to{transform:scaleY(1.1)}}@keyframes mfHop{0%,100%{transform:translateY(0)}40%{transform:translateY(-12px) rotate(-3deg)}}' +
    '@media (prefers-reduced-motion:reduce){.mf-dog *{animation:none!important}}' +
    '.mf-say{flex:1;min-width:200px}.mf-bub{background:#fff;border:1px solid #f1d3a4;border-radius:14px 14px 14px 4px;padding:10px 14px;font-size:14px;line-height:1.5;min-height:44px;position:relative}' +
    '.mf-name{font-weight:700;color:#9a5f24;font-size:13px;margin-bottom:4px}.mf-act{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}' +
    '.crm-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;flex:1 1 420px}.crm-tile{background:#fff;border:1px solid var(--line,#e5e7eb);border-radius:12px;padding:10px 12px}.crm-tile b{display:block;font-size:24px}.crm-tile span{font-size:12px;color:#64748b}' +
    '.crm-goal{height:8px;background:#eef2f7;border-radius:6px;margin-top:6px;overflow:hidden}.crm-goal i{display:block;height:100%;background:linear-gradient(90deg,#16a34a,#84cc16)}' +
    '.crm-warn{background:#fff8e6;border:1px solid #f5d27a;border-radius:10px;padding:10px 14px;margin:0 0 12px;font-size:13px}.crm-warn code{background:#fff;border:1px solid #eee;border-radius:4px;padding:0 4px}' +
    '.crm-bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:8px 0}.crm-bar input,.crm-bar select{padding:7px 10px;border:1px solid #cbd5e1;border-radius:8px;font:inherit}' +
    '.crm-gridw{overflow:auto;border:1px solid #cbd5e1;border-radius:8px;max-height:64vh;background:#fff}' +
    'table.crm-grid{border-collapse:collapse;width:100%;font-size:13px;min-width:1100px}.crm-grid th{position:sticky;top:0;background:#f1f5f9;border:1px solid #d7dee8;padding:6px 8px;text-align:left;cursor:pointer;white-space:nowrap;z-index:1;user-select:none}' +
    '.crm-grid td{border:1px solid #e3e8ef;padding:4px 8px;vertical-align:middle;white-space:nowrap;max-width:220px;overflow:hidden;text-overflow:ellipsis}.crm-grid tr:hover td{background:#f8fbff}.crm-grid td.rn{color:#94a3b8;text-align:right;background:#f8fafc;width:30px}' +
    '.crm-grid td[contenteditable]{cursor:text}.crm-grid td[contenteditable]:focus{outline:2px solid #2563eb;outline-offset:-2px;background:#fff;white-space:normal;overflow:visible}' +
    '.crm-st{border:0;border-radius:999px;padding:3px 8px;color:#fff;font:600 12px inherit;cursor:pointer}.crm-fit{display:inline-block;min-width:30px;text-align:center;border-radius:6px;padding:1px 5px;font-weight:700}' +
    '.crm-dr{position:fixed;top:0;right:0;bottom:0;width:min(640px,100vw);background:#fff;box-shadow:-8px 0 30px rgba(15,23,42,.18);z-index:60;overflow:auto;padding:18px 22px}' +
    '.crm-dr h2{margin:0 0 2px}.crm-dr label{display:block;font-size:12px;color:#64748b;margin:10px 0 3px}.crm-dr input,.crm-dr textarea,.crm-dr select{width:100%;box-sizing:border-box;padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;font:inherit}' +
    '.crm-dr textarea{min-height:220px;line-height:1.5}.crm-why{background:#fff7ea;border:1px solid #f1d3a4;border-radius:10px;padding:10px 12px;font-size:13px;margin-top:10px}.crm-g2{display:grid;grid-template-columns:1fr 1fr;gap:0 12px}' +
    '.crm-hist{font-size:12px;color:#475569;margin:6px 0 0;padding-left:18px}.crm-conf{background:#f0f7ff;border:1px solid #bcd6f5;border-radius:10px;padding:12px 14px;margin-top:12px}';

  var V = { n: 0 };
  function bark() {   // two little woofs (Web Audio: a falling tone with a puff of noise)
    var dog = $('.mf-dog'); if (dog) { dog.classList.remove('mf-bark'); void dog.getBoundingClientRect(); dog.classList.add('mf-bark'); }
    try { var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; var ac = V.ac || (V.ac = new AC()); if (ac.state === 'suspended') ac.resume();
      [0, 0.24].forEach(function (d) { var t = ac.currentTime + d, o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter();
        o.type = 'sawtooth'; o.frequency.setValueAtTime(520, t); o.frequency.exponentialRampToValueAtTime(190, t + 0.14); f.type = 'lowpass'; f.frequency.value = 1400;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.17);
        o.connect(f); f.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + 0.2);
        var n = ac.createBufferSource(), b = ac.createBuffer(1, ac.sampleRate * 0.08, ac.sampleRate), ch = b.getChannelData(0); for (var i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / ch.length);
        var ng = ac.createGain(); ng.gain.value = 0.12; n.buffer = b; n.connect(ng); ng.connect(ac.destination); n.start(t); }); } catch (e) { /* no sound: fine */ }
  }
  function muted() { try { return localStorage.getItem('crm-muffy-mute') === '1'; } catch (e) { return false; } }
  function say(text, opts) {   // Muffy types it out, wags faster, and (unless muted) says it aloud
    opts = opts || {}; var b = $('#mfBub'), dog = $('.mf-dog'); if (!b) return; var my = ++V.n, i = 0;
    if (opts.bark) bark(); if (dog) dog.classList.add('mf-talk', 'mf-zoom');
    var done = function () { if (my !== V.n) return; var d = $('.mf-dog'); if (d) d.classList.remove('mf-talk', 'mf-zoom'); };
    (function type() { if (my !== V.n) return; i += 3; b.textContent = text.slice(0, i); if (i < text.length) setTimeout(type, 18); else if (!(window.speechSynthesis && speechSynthesis.speaking)) setTimeout(done, 400); })();
    try { if (!muted() && window.speechSynthesis && opts.speak !== false) { speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(text.replace(/[🐶🐾✉️📬✨]/g, ''));
      var vs = speechSynthesis.getVoices(), v = vs.filter(function (x) { return /en-(AU|GB)/i.test(x.lang) && /female|karen|catherine|libby|sonia|natasha|serena/i.test(x.name); })[0] || vs.filter(function (x) { return /^en/i.test(x.lang); })[0];
      if (v) u.voice = v; u.pitch = 1.45; u.rate = 1.06; u.onend = done; speechSynthesis.speak(u); } } catch (e) { done(); }
  }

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
    var t = !d.ready.monid ? 'Woof! I need the Monid key in Netlify before I can go and sniff out decision-makers.' :
      ready ? 'Woof! ' + ready + (ready === 1 ? ' person is' : ' people are') + ' ready for you. Open one, check the details and the draft, then send.' :
      L.length ? 'Woof! Nobody is waiting to be sent. Want me to fetch today\'s ' + d.settings.perDay + '?' : 'Woof! I\'m Muffy. Press Fetch and I\'ll find ' + d.settings.perDay + ' decision-makers at ESG-active companies for you.';
    say(t, { bark: true, speak: false });
  }

  function rows() {
    var L = (S.d.list || []).slice(), q = S.q.toLowerCase();
    L = L.filter(function (c) { return (!S.st || c.status === S.st) && (!S.ct || c.country === S.ct) && (!q || [c.name, c.title, c.company, c.email, c.country, c.notes].join(' ').toLowerCase().indexOf(q) >= 0); });
    var k = S.sort; L.sort(function (a, b) { var x = a[k], y = b[k]; if (k === 'fit') { x = +x || 0; y = +y || 0; } else if (k === 'lastAt' || k === 'created') { x = x || 0; y = y || 0; } else { x = String(x || '').toLowerCase(); y = String(y || '').toLowerCase(); } return (x > y ? 1 : x < y ? -1 : 0) * S.dir; });
    return L;
  }
  function draw() {
    var el = $('#view'); if (!el || location.hash.indexOf('#crm') !== 0) return; var d = S.d, L = d.list || [], mo = d.month || {};
    var cnt = function (s) { return L.filter(function (c) { return c.status === s; }).length; };
    var warn = [];
    if (!d.ready.monid) warn.push('Muffy needs <code>MONID_API_KEY</code> to find people.');
    if (!d.ready.smtp) warn.push('To send from ceo@gkhconsultancy.com, add <code>CRM_SMTP_HOST</code>, <code>CRM_SMTP_PORT</code> (465), <code>CRM_SMTP_USER</code> (the full address) and <code>CRM_SMTP_PASS</code>. Replies are read with the same login (<code>CRM_IMAP_HOST</code> if the incoming server differs, port 993).');
    var cols = [['name', 'Name'], ['title', 'Title'], ['company', 'Company'], ['country', 'Country'], ['email', 'Email'], ['phone', 'Phone'], ['fit', 'Fit'], ['status', 'Status'], ['lastAt', 'Last activity'], ['linkedin', 'LinkedIn']];
    var R = rows();
    el.innerHTML =
      '<div class="crm-top"><div class="mf-box">' + MUFFY + '<div class="mf-say"><div class="mf-name">Muffy · outreach agent</div><div class="mf-bub" id="mfBub"></div>' +
        '<div class="mf-act"><button class="btn btn-gold" id="crmFind">🐾 Fetch today\'s ' + d.settings.perDay + '</button><button class="btn" id="crmSync">📬 Check the inbox</button><button class="btn" id="crmSet">⚙ Settings</button><button class="btn" id="crmMute" title="Muffy\'s voice">' + (muted() ? '🔇' : '🔊') + '</button></div></div></div>' +
      '<div class="crm-tiles"><div class="crm-tile"><span>Customers this month</span><b>' + (mo.customers || 0) + ' / ' + (mo.goal || 3) + '</b><div class="crm-goal"><i style="width:' + Math.min(100, Math.round((mo.customers || 0) / (mo.goal || 3) * 100)) + '%"></i></div></div>' +
        '<div class="crm-tile"><span>Ready to send</span><b>' + cnt('ready') + '</b></div><div class="crm-tile"><span>Sent this month</span><b>' + (mo.sent || 0) + '</b></div>' +
        '<div class="crm-tile"><span>Replied this month</span><b>' + (mo.replied || 0) + '</b></div><div class="crm-tile"><span>Meetings</span><b>' + (mo.meetings || 0) + '</b></div></div></div>' +
      (warn.length ? '<div class="crm-warn">⚙ <b>Netlify settings</b> (Site configuration › Environment variables): ' + warn.join(' ') + '</div>' : '') +
      '<div class="crm-bar"><input id="crmQ" placeholder="Search name, company, email…" value="' + esc(S.q) + '" style="flex:1;min-width:200px">' +
        '<select id="crmSt"><option value="">All statuses</option>' + Object.keys(ST).map(function (k) { return '<option value="' + k + '"' + (S.st === k ? ' selected' : '') + '>' + ST[k][0] + ' (' + cnt(k) + ')</option>'; }).join('') + '</select>' +
        '<select id="crmCt"><option value="">All countries</option>' + (d.settings.countries || []).map(function (c) { return '<option' + (S.ct === c ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select>' +
        '<button class="btn" id="crmAdd">＋ Add a person</button><button class="btn" id="crmCsv">⬇ Export (Excel)</button>' +
        '<span class="muted" style="font-size:12px">' + R.length + ' of ' + L.length + (d.lastFind ? ' · Muffy last fetched ' + esc(whenT(d.lastFind.at)) : '') + (d.lastSync ? ' · inbox read ' + esc(whenT(d.lastSync.at)) : '') + '</span></div>' +
      '<div class="crm-gridw"><table class="crm-grid"><thead><tr><th></th>' + cols.map(function (c) { return '<th data-sort="' + c[0] + '">' + c[1] + (S.sort === c[0] ? (S.dir > 0 ? ' ▲' : ' ▼') : '') + '</th>'; }).join('') + '</tr></thead><tbody>' +
      (R.length ? R.map(function (c, i) { var s = ST[c.status] || ST.new, f = +c.fit || 0;
        return '<tr data-id="' + esc(c.id) + '"><td class="rn">' + (i + 1) + '</td>' +
          '<td><a href="#" data-open="' + esc(c.id) + '"><b>' + esc(c.name) + '</b></a></td>' +
          '<td contenteditable data-f="title">' + esc(c.title) + '</td><td contenteditable data-f="company">' + esc(c.company) + '</td>' +
          '<td>' + (FLAG[c.country] || '') + ' ' + esc(c.country === 'United Arab Emirates' ? 'UAE' : c.country || '') + '</td>' +
          '<td contenteditable data-f="email">' + esc(c.email || '') + '</td><td contenteditable data-f="phone">' + esc(c.phone || '') + '</td>' +
          '<td>' + (f ? '<span class="crm-fit" style="background:' + (f >= 80 ? '#dcfce7' : f >= 60 ? '#fef9c3' : '#f1f5f9') + '">' + f + '</span>' : '') + '</td>' +
          '<td><select class="crm-st" data-st="' + esc(c.id) + '" style="background:' + s[1] + '">' + Object.keys(ST).map(function (k) { return '<option value="' + k + '"' + (k === c.status ? ' selected' : '') + '>' + ST[k][0] + '</option>'; }).join('') + '</select></td>' +
          '<td>' + esc(when(c.lastAt || c.created)) + '</td><td>' + (c.linkedin ? '<a href="' + esc(c.linkedin) + '" target="_blank" rel="noopener">Profile ↗</a>' : '') + '</td></tr>'; }).join('')
        : '<tr><td colspan="11" style="padding:26px;text-align:center;color:#64748b">' + (L.length ? 'Nobody matches the filter.' : 'No one yet. Press <b>🐾 Fetch</b> and Muffy finds today\'s decision-makers.') + '</td></tr>') +
      '</tbody></table></div>' + (S.open ? '' : '');
    wire(); if (S.open) drawer(S.open);
  }
  function setStatus(id, st) { return api('crmSave', { id: id, f: { status: st } }).then(function (r) { swap(r.contact); }); }
  function swap(c) { if (!c) return; var L = S.d.list, i = L.findIndex(function (x) { return x.id === c.id; }); if (i >= 0) L[i] = c; else L.unshift(c); }
  function wire() {
    $('.mf-dog').addEventListener('click', function () { var lines = ['Woof! I love finding sustainability people.', 'Woof woof! Three a day keeps the pipeline full.', 'Arf! Check my reasons before you send, I sniff hard but I can be wrong.', 'Woof! Replies come back to me from the inbox.']; say(lines[Math.floor(Math.random() * lines.length)], { bark: true }); });
    $('#crmMute').onclick = function () { try { localStorage.setItem('crm-muffy-mute', muted() ? '0' : '1'); } catch (e) {} this.textContent = muted() ? '🔇' : '🔊'; if (muted() && window.speechSynthesis) speechSynthesis.cancel(); };
    $('#crmFind').onclick = function () { var b = this; b.disabled = true; say('Woof! Off I go. I search each country, read everyone, and keep the best ' + S.d.settings.perDay + '. This takes a few minutes.', { bark: true });
      bg({ mode: 'crmFind', n: S.d.settings.perDay }, function (r) { b.disabled = false; load().then(function () { say(r.added ? 'Woof woof! I found ' + r.added + ' new ' + (r.added === 1 ? 'person' : 'people') + '. Open each one to check my reasons and the draft.' : 'Arf. Nobody new worth your time today: ' + (r.log || []).join('; '), { bark: !!r.added }); }); },
        function (e) { b.disabled = false; say('Whimper. ' + e.message, { speak: false }); }); };
    $('#crmSync').onclick = function () { var b = this; b.disabled = true; say('Sniffing the inbox for replies, bounces and opt-outs…');
      bg({ mode: 'crmSync' }, function (r) { b.disabled = false; load().then(function () { say(r.changes ? 'Woof! ' + r.changes + ' update' + (r.changes === 1 ? '' : 's') + ' from the inbox. Look at the statuses.' : 'Nothing new in the inbox yet.', { bark: !!r.changes }); }); },
        function (e) { b.disabled = false; say('Whimper. ' + e.message, { speak: false }); }); };
    $('#crmSet').onclick = settingsPanel;
    $('#crmQ').oninput = function () { S.q = this.value; var p = this.selectionStart; draw(); var q = $('#crmQ'); q.focus(); q.setSelectionRange(p, p); };
    $('#crmSt').onchange = function () { S.st = this.value; draw(); }; $('#crmCt').onchange = function () { S.ct = this.value; draw(); };
    $('#crmAdd').onclick = function () { api('crmSave', { f: { name: 'New person', country: S.ct || 'Australia', status: 'new' } }).then(function (r) { swap(r.contact); S.open = r.contact.id; draw(); }).catch(fail); };
    $('#crmCsv').onclick = csv;
    Array.prototype.forEach.call(document.querySelectorAll('.crm-grid th[data-sort]'), function (th) { th.onclick = function () { var k = th.getAttribute('data-sort'); if (S.sort === k) S.dir = -S.dir; else { S.sort = k; S.dir = k === 'fit' || k === 'lastAt' ? -1 : 1; } draw(); }; });
    Array.prototype.forEach.call(document.querySelectorAll('[data-open]'), function (a) { a.onclick = function (e) { e.preventDefault(); S.open = a.getAttribute('data-open'); drawer(S.open); }; });
    Array.prototype.forEach.call(document.querySelectorAll('[data-st]'), function (s) { s.onchange = function () { var st = s.value; s.style.background = ST[st][1]; setStatus(s.getAttribute('data-st'), st).then(function () { if (st === 'customer') say('WOOF WOOF! A new customer! That is ' + ((S.d.month.customers || 0) + 1) + ' this month.', { bark: true }); load(); }).catch(fail); }; });
    Array.prototype.forEach.call(document.querySelectorAll('.crm-grid td[contenteditable]'), function (td) {
      td.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); td.blur(); } if (e.key === 'Escape') { td.textContent = td.getAttribute('data-was') || ''; td.blur(); } };
      td.onfocus = function () { td.setAttribute('data-was', td.textContent); };
      td.onblur = function () { var v = td.textContent.trim(); if (v === (td.getAttribute('data-was') || '').trim()) return; var f = {}; f[td.getAttribute('data-f')] = v; var id = td.parentNode.getAttribute('data-id');
        api('crmSave', { id: id, f: f }).then(function (r) { swap(r.contact); toast('Saved'); }).catch(fail); };
    });
  }
  function csv() {
    var cols = ['name', 'title', 'company', 'country', 'email', 'emailVerified', 'phone', 'linkedin', 'fit', 'status', 'why', 'sentAt', 'repliedAt'];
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
      '<div class="crm-g2"><div><label>Name</label><input data-k="name" value="' + esc(c.name) + '"></div><div><label>Title</label><input data-k="title" value="' + esc(c.title || '') + '"></div>' +
      '<div><label>Company</label><input data-k="company" value="' + esc(c.company || '') + '"></div><div><label>Country</label><select data-k="country">' + ['Australia', 'Malaysia', 'Singapore', 'United Arab Emirates'].concat((d.settings.countries || []).filter(function (x) { return ['Australia', 'Malaysia', 'Singapore', 'United Arab Emirates'].indexOf(x) < 0; })).map(function (x) { return '<option' + (x === c.country ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select></div>' +
      '<div><label>Email ' + (c.email ? (c.emailVerified ? '<span style="color:#15803d">✓ verified</span>' : '<span style="color:#b45309">not verified</span>') : '') + '</label><input data-k="email" value="' + esc(c.email || '') + '" placeholder="name@company.com"></div><div><label>Phone</label><input data-k="phone" value="' + esc(c.phone || '') + '"></div>' +
      '<div><label>LinkedIn</label><input data-k="linkedin" value="' + esc(c.linkedin || '') + '"></div><div><label>Company website</label><input data-k="website" value="' + esc(c.website || '') + '"></div></div>' +
      '<div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn" id="drSave">💾 Save details</button><button class="btn" id="drEmail">🔎 Find email</button>' + (c.linkedin ? '<a class="btn" href="' + esc(c.linkedin) + '" target="_blank" rel="noopener">🔗 Open LinkedIn</a>' : '') + '<button class="btn btn-danger" id="drDel" style="margin-left:auto">Remove</button></div>' +
      '<h3 style="margin:18px 0 0">✉ Email</h3>' + (opted ? '<div class="crm-warn">They opted out. Champ will not email them again.</div>' : '') +
      '<label>Subject</label><input id="drSub" value="' + esc(dr.subject || '') + '"><label>Message (Champ adds your signature, LinkedIn link and a one-line opt-out)</label><textarea id="drBody">' + esc(dr.body || '') + '</textarea>' +
      '<label style="display:flex;gap:8px;align-items:center;color:#1f2937;font-size:14px"><input type="checkbox" id="drBro" style="width:auto"' + (d.brochure ? ' checked' : ' disabled') + '> Attach the brochure ' + (d.brochure ? '(' + esc(d.brochure.name) + ')' : '(none yet: add it in ⚙ Settings)') + '</label>' +
      '<div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn" id="drRe">✨ Redraft with Muffy</button><button class="btn btn-gold" id="drSend"' + (opted ? ' disabled' : '') + '>📧 ' + (sent ? 'Send a follow-up…' : 'Send…') + '</button></div><div id="drConf"></div>' +
      '<h3 style="margin:18px 0 0">🔗 LinkedIn note</h3><textarea id="drLi" style="min-height:80px">' + esc(dr.li || '') + '</textarea>' +
      '<div style="display:flex;gap:8px;margin-top:8px"><button class="btn" id="drLiGo"' + (c.linkedin ? '' : ' disabled') + '>📋 Copy the note and open their profile</button></div><div class="muted" style="font-size:12px;margin-top:4px">You send it yourself on LinkedIn: Champ never messages for you there.</div>' +
      '<label>Notes</label><textarea id="drNotes" style="min-height:70px">' + esc(c.notes || '') + '</textarea>' +
      '<h3 style="margin:18px 0 0">🕘 History</h3><ul class="crm-hist">' + (c.history || []).slice().reverse().map(function (h) { return '<li>' + esc(whenT(h.at)) + ': ' + esc(h.what) + '</li>'; }).join('') + '</ul>';
    document.body.appendChild(el);
    var val = function (k) { var i = el.querySelector('[data-k="' + k + '"]'); return i ? i.value.trim() : ''; };
    var draft = function () { return { subject: $('#drSub').value, body: $('#drBody').value, li: $('#drLi').value }; };
    var saveAll = function () { var f = { draft: draft(), notes: $('#drNotes').value }; ['name', 'title', 'company', 'country', 'email', 'phone', 'linkedin', 'website'].forEach(function (k) { f[k] = val(k); }); if (f.email !== (c.email || '')) f.emailVerified = false; return api('crmSave', { id: id, f: f }).then(function (r) { swap(r.contact); c = r.contact; return r.contact; }); };
    $('#drX').onclick = function () { saveAll().catch(function () {}); el.remove(); S.open = ''; draw(); };
    $('#drSave').onclick = function () { saveAll().then(function () { toast('Saved'); }).catch(fail); };
    $('#drDel').onclick = function () { if (!confirm('Remove ' + c.name + ' from the CRM?')) return; api('crmDelete', { id: id }).then(function () { S.d.list = S.d.list.filter(function (x) { return x.id !== id; }); el.remove(); S.open = ''; draw(); }).catch(fail); };
    $('#drEmail').onclick = function () { var b = this; b.disabled = true; b.textContent = '🔎 Looking (up to a minute)…'; saveAll().then(function () { bg({ mode: 'crmEmail', id: id }, function (r) { swap(r.contact); if (r.error) toast(r.error, true); else say('Woof! Found their work email.', { bark: true }); drawer(id); draw(); }, function (e) { b.disabled = false; b.textContent = '🔎 Find email'; fail(e); }); }).catch(fail); };
    $('#drRe').onclick = function () { var b = this; b.disabled = true; b.textContent = '✨ Muffy is writing…'; saveAll().then(function () { bg({ mode: 'crmDraft', id: id }, function (r) { swap(r.contact); drawer(id); say('Fresh draft. Have a read and change anything you like.'); }, function (e) { b.disabled = false; b.textContent = '✨ Redraft with Muffy'; fail(e); }); }).catch(fail); };
    $('#drLiGo').onclick = function () { var t = $('#drLi').value; saveAll().then(function () { return api('crmSave', { id: id, f: { notes: $('#drNotes').value, status: c.status === 'new' ? 'linkedin' : c.status } }); }).catch(function () {});
      (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { toast('Note copied: paste it in LinkedIn'); }, function () { toast('Copy the note by hand'); }); window.open(c.linkedin, '_blank', 'noopener'); };
    $('#drSend').onclick = function () {   // you approve each email: what goes, to whom
      var to = val('email'), sub = $('#drSub').value.trim(), bro = $('#drBro').checked;
      if (!d.ready.smtp) return toast('Add the mailbox settings in Netlify first (see the note at the top).', true);
      if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(to)) return toast('Check the email address first.', true); if (!sub || !$('#drBody').value.trim()) return toast('Write the subject and the message first.', true);
      $('#drConf').innerHTML = '<div class="crm-conf"><b>Send this email now?</b><br>To: <b>' + esc(to) + '</b>' + (c.emailVerified ? '' : ' <span style="color:#b45309">(not verified)</span>') + '<br>From: ceo@gkhconsultancy.com<br>Subject: ' + esc(sub) + '<br>' + (bro ? '📎 With the brochure<br>' : '') +
        '<div style="display:flex;gap:8px;margin-top:10px"><button class="btn btn-gold" id="drGo">📧 Send now</button><button class="btn" id="drNo">Not yet</button></div></div>';
      $('#drNo').onclick = function () { $('#drConf').innerHTML = ''; };
      $('#drGo').onclick = function () { var b = this; b.disabled = true; b.textContent = 'Sending…';
        saveAll().then(function () { bg({ mode: 'crmSend', id: id, f: { to: to, subject: sub, body: $('#drBody').value, brochure: bro } }, function (r) { swap(r.contact); say('Woof! Sent to ' + c.name + '. I\'ll watch the inbox for a reply.', { bark: true }); drawer(id); draw(); },
          function (e) { b.disabled = false; b.textContent = '📧 Send now'; fail(e); }); }).catch(fail); };
    };
  }

  // ---------- settings and the brochure ----------
  function settingsPanel() {
    var s = S.d.settings, old = $('#crmDr'); if (old) old.remove(); S.open = '';
    var all = ['Australia', 'Malaysia', 'Singapore', 'United Arab Emirates'];
    var el = document.createElement('div'); el.className = 'crm-dr'; el.id = 'crmDr';
    el.innerHTML = '<div style="display:flex;justify-content:space-between"><h2>⚙ Muffy\'s settings</h2><button class="btn" id="drX">✕</button></div>' +
      '<div class="crm-g2"><div><label>People a day</label><input type="number" min="1" max="10" id="sN" value="' + esc(s.perDay) + '"></div><div><label>Lowest fit to keep (0 to 100)</label><input type="number" min="0" max="100" id="sFit" value="' + esc(s.minFit) + '"></div></div>' +
      '<label>Countries</label>' + all.map(function (c) { return '<label style="display:inline-flex;gap:6px;margin-right:14px;color:#1f2937;font-size:14px"><input type="checkbox" style="width:auto" data-ct="' + esc(c) + '"' + ((s.countries || []).indexOf(c) >= 0 ? ' checked' : '') + '>' + (FLAG[c] || '') + ' ' + esc(c) + '</label>'; }).join('') +
      '<label>Titles Muffy looks for (one a line; a different one each day)</label><textarea id="sT" style="min-height:90px">' + esc((s.titles || []).join('\n')) + '</textarea>' +
      '<label style="display:flex;gap:8px;align-items:center;color:#1f2937;font-size:14px"><input type="checkbox" style="width:auto" id="sAuto"' + (s.auto ? ' checked' : '') + '> Muffy fetches each morning at 7 am (Sydney) and reads the inbox</label>' +
      '<label>What the email should say</label><textarea id="sF" style="min-height:110px">' + esc(s.focus) + '</textarea>' +
      '<label>Your LinkedIn profile</label><input id="sLi" value="' + esc(s.linkedin) + '"><label>Signature</label><textarea id="sSig" style="min-height:90px">' + esc(s.signature) + '</textarea>' +
      '<label>Brochure (PDF, up to about 4 MB)</label><div>' + (S.d.brochure ? '📎 ' + esc(S.d.brochure.name) + ' (' + Math.round(S.d.brochure.size / 1024) + ' KB) <button class="btn" id="sBroX">Remove</button>' : '<span class="muted">None yet</span>') + '</div><input type="file" accept="application/pdf" id="sBro">' +
      '<div style="margin-top:14px"><button class="btn btn-gold" id="sSave">💾 Save settings</button></div>';
    document.body.appendChild(el);
    $('#drX').onclick = function () { el.remove(); };
    $('#sSave').onclick = function () { var f = { perDay: +$('#sN').value, minFit: +$('#sFit').value, auto: $('#sAuto').checked, focus: $('#sF').value, linkedin: $('#sLi').value, signature: $('#sSig').value,
        countries: Array.prototype.filter.call(el.querySelectorAll('[data-ct]'), function (x) { return x.checked; }).map(function (x) { return x.getAttribute('data-ct'); }), titles: $('#sT').value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean) };
      if (!f.countries.length) return toast('Pick at least one country.', true);
      api('crmSettings', { f: f }).then(function (r) { S.d.settings = r.settings; toast('Saved'); el.remove(); draw(); }).catch(fail); };
    var rm = $('#sBroX'); if (rm) rm.onclick = function () { api('crmBrochure', {}).then(function () { S.d.brochure = null; settingsPanel(); }).catch(fail); };
    $('#sBro').onchange = function () { var f = this.files[0]; if (!f) return; if (f.size > 4.1e6) return toast('That PDF is too large (up to about 4 MB).', true);
      var rd = new FileReader(); rd.onload = function () { api('crmBrochure', { name: f.name, data: rd.result }).then(function (r) { S.d.brochure = r.brochure; toast('Brochure saved'); settingsPanel(); }).catch(fail); }; rd.readAsDataURL(f); };
  }

  M.addView('crm', 'CRM', page, 'crmout');
})();
