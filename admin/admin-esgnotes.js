/* 🗒 Sticky notes on an ESG report: the same notes as on a project's tasks (red urgent, amber semi-urgent, green fine, ✓ when done),
   one set per section (Scope 1 & 2, Human rights, Carbon credits…). A note that @mentions someone is pushed to their 🎯 Today and the phone app.
   Uses the project note styles (champ.css .stkpop). Called by admin-esg.js: M.esgNotes.attach(id, tab) after each draw. */
(function () {
  'use strict';
  var M = window.MBS || (window.MBS = {});
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var api = function (a, b) { return M.api(a, b); };
  var toast = function (m, bad) { if (M.toast) M.toast(m, bad); };
  var STK = { R: ['Urgent', '#DC2626'], A: ['Semi-urgent', '#D97706'], G: ['Fine', '#16A34A'] };
  var NAME = { overview: 'Overview', org: 'Organisation', standards: 'Standards', material: 'Material topics', achieve: 'Achievements', carbon: 'Scope 1 & 2', scope3: 'Scope 3', resources: 'Energy, water & waste', climate: 'Climate risk',
    workforce: 'Workforce & safety', rights: 'Human rights', community: 'Community', board: 'Board', ethics: 'Ethics & risk', certs: 'Certifications', policies: 'Policies', avoid: 'Avoided emissions', credits: 'Carbon credits', pricing: 'Pricing & CBAM', statement: 'Statement', report: 'ESG report', records: 'Records', stake: 'Stakeholders', raid: 'RAID log', lessons: 'Lessons learned' };
  var N = {}, YOU = '', PEOPLE = null, cur = { id: '', tab: '' }, ST = { col: 'G', edit: '', all: false, fld: '', fldName: '' };
  var me = function () { return (M.me && (M.me.name || M.me.user)) || 'Admin'; };
  var isOwner = function () { return !!(M.me && M.me.owner); };
  var openOf = function (L) { return L.filter(function (n) { return !n.done; }); };
  var top = function (L) { var o = openOf(L); return o.some(function (n) { return n.c === 'R'; }) ? 'R' : o.some(function (n) { return n.c === 'A'; }) ? 'A' : o.length ? 'G' : L.length ? 'B' : ''; };
  var bySec = function (id, sec) { return (N[id] || []).filter(function (n) { return sec === 'overview' && ST.all ? true : n.sec === sec; }); };
  var when = function (ms) { return new Date(ms).toLocaleString('en-AU', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }); };
  var pretty = function (d) { var x = new Date(d + 'T00:00:00'); return isNaN(x) ? d : x.toLocaleDateString('en-AU', { day: 'numeric', month: 'short' }); };
  var TG = function () { return window.CHAMP_TAGS || null; };
  function tagify(h) { var g = TG(); if (!g) return h; return h.replace(/(^|[^\p{L}\p{N}_&])#([\p{L}_]+)/gu, function (m, a, w) { var t = g.tagOf(w); return t ? a + '<span class="ntag" style="--tc:' + t.c + '" title="' + esc(t.m) + '">' + t.i + ' #' + t.id + '</span>' : m; }); }
  function mention(h) { return h.replace(/(^|\s)@([\p{L}][\p{L}\p{M}.'-]*(?: [\p{L}][\p{L}\p{M}.'-]*){0,2})/gu, function (m, a, w) { return a + '<b class="esn-at">@' + w + '</b>'; }); }

  /* ---------- the badges: a coloured count on each section tile and on the 🗒 Notes button ---------- */
  function badges() {
    var id = cur.id, L = N[id] || [], nav = document.getElementById('planTabs'); if (!nav) return;
    nav.querySelectorAll('.tab').forEach(function (a) {
      var sec = (a.getAttribute('href') || '').split('/')[2] || '', S = L.filter(function (n) { return n.sec === sec; }), o = openOf(S), c = top(S), b = a.querySelector('.esn-dot');
      if (!o.length) { if (b) b.remove(); return; }
      if (!b) { b = document.createElement('b'); b.className = 'esn-dot'; a.appendChild(b); }
      b.className = 'esn-dot stk-' + c; b.textContent = o.length; b.title = o.length + ' open note' + (o.length > 1 ? 's' : '') + ': ' + o[o.length - 1].text.slice(0, 80);
    });
    fieldBtns();
    var btn = document.getElementById('esnBtn'); if (!btn) return;
    var S = cur.tab === 'overview' ? L : L.filter(function (n) { return n.sec === cur.tab; }), o = openOf(S), c = top(S);
    btn.className = 'btn btn-sm esn-btn stk-' + (c || 'X');
    btn.innerHTML = '🗒 Notes' + (o.length ? ' <b>' + o.length + '</b>' : c === 'B' ? ' ✓' : '');
    btn.title = cur.tab === 'overview' ? 'Every note on this report' : 'Notes on ' + (NAME[cur.tab] || 'this section') + ': leave a remark for the team; @ someone to send it to their Today';
  }
  // 🗒 a small note button on every field of a form section, with a coloured count of its open notes
  function fieldBtns() {
    var body = document.getElementById('esgBody'), id = cur.id, sec = cur.tab; if (!body) return;
    // 📜 a row that is not a form field (a policy on the Policies tab): [data-note-fld] holds its 🗒 button and the open notes' text, so Bumi's notes sit on the policy itself
    body.querySelectorAll('[data-note-fld]').forEach(function (host) {
      var k = host.getAttribute('data-note-fld'), nm = host.getAttribute('data-note-name') || k, L = (N[id] || []).filter(function (n) { return n.sec === sec && n.fld === k; }), o = openOf(L), c = top(L);
      var b = host.querySelector('.esn-f');
      if (!b) { b = document.createElement('button'); b.type = 'button'; b.className = 'esn-f'; host.appendChild(b);
        b.onclick = function (e) { e.preventDefault(); e.stopPropagation(); ST.fld = k; ST.fldSec = sec; ST.fldName = nm; panel(b, '', true); }; }
      b.className = 'esn-f' + (o.length ? ' stk-' + c + ' has' : L.length ? ' done' : '');
      b.innerHTML = '🗒' + (o.length ? '<b>' + o.length + '</b>' : '');
      b.title = o.length ? o.length + ' open note' + (o.length > 1 ? 's' : '') + ' on ' + nm : 'Leave a note on ' + nm + ' for the team (@ someone to send it to their Today)';
      b.setAttribute('aria-label', 'Notes on ' + nm);
      var box = host.parentNode.querySelector(':scope > .esn-inline'); if (!box) { box = document.createElement('div'); box.className = 'esn-inline'; host.parentNode.appendChild(box); }
      box.innerHTML = o.slice(-2).reverse().map(function (n) { return '<div class="esn-in stk-' + (n.c || 'G') + '"><b>' + esc(n.by || '') + (n.due ? ' · due ' + esc(pretty(n.due)) : '') + '</b> ' + tagify(mention(esc(n.text))) + '</div>'; }).join('') + (o.length > 2 ? '<small class="muted">and ' + (o.length - 2) + ' more: press 🗒</small>' : '');
      box.hidden = !o.length;
    });
    body.querySelectorAll('[data-s][data-k]').forEach(function (el) {
      var lab = el.closest('label'), k = el.getAttribute('data-k'); if (!lab || el.getAttribute('data-s') !== sec) return;
      var sp = lab.querySelector(':scope > span'); if (!sp) return;
      var b = sp.querySelector('.esn-f'), L = (N[id] || []).filter(function (n) { return n.sec === sec && n.fld === k; }), o = openOf(L), c = top(L);
      if (!b) { b = document.createElement('button'); b.type = 'button'; b.className = 'esn-f'; sp.appendChild(b);
        b.onclick = function (e) { e.preventDefault(); e.stopPropagation(); ST.fld = k; ST.fldSec = sec; ST.fldName = sp.firstChild ? String(sp.firstChild.textContent || '').trim() : k; panel(b, '', true); }; }
      b.className = 'esn-f' + (o.length ? ' stk-' + c + ' has' : L.length ? ' done' : '');
      b.innerHTML = '🗒' + (o.length ? '<b>' + o.length + '</b>' : '');
      b.title = o.length ? o.length + ' open note' + (o.length > 1 ? 's' : '') + ' on this field: ' + o[o.length - 1].text.slice(0, 80) : 'Leave a note on this field for the team (@ someone to send it to their Today)';
      b.setAttribute('aria-label', 'Notes on ' + (sp.firstChild ? sp.firstChild.textContent : k));
    });
  }
  function load(id) { return api('esgNotes', { id: id }).then(function (d) { N[id] = d.notes || []; if (d.you) YOU = d.you; if (cur.id === id) { badges(); var p = document.getElementById('esnPop'); if (p) p._draw(); } }).catch(function () {}); }

  // after each draw of the report: the 🗒 Notes button beside 📥 Import, and the dots on the tiles
  function attach(id, tab) {
    var changed = cur.id !== id; cur = { id: id, tab: tab };
    var head = document.querySelector('.plan-head'), imp = document.getElementById('esgImp');
    if (head && imp && !document.getElementById('esnBtn')) { var b = document.createElement('button'); b.type = 'button'; b.id = 'esnBtn'; b.className = 'btn btn-sm esn-btn'; b.innerHTML = '🗒 Notes'; head.insertBefore(b, imp); b.onclick = function () { panel(b); }; }
    var p = document.getElementById('esnPop'); if (p) { if (changed || (ST.fld && ST.fldSec !== tab)) { p.remove(); ST.fld = ''; } else p._draw(); }
    badges(); load(id);
    var fc = M.focus; if (fc && fc.esg === id && fc.note && Date.now() - (fc.at || 0) < 20000) { M.focus = null; setTimeout(function () { var bt = document.getElementById('esnBtn'); if (bt) panel(bt, fc.note); }, 400); }   // 🎯 from Today: open the note
  }

  /* ---------- the panel ---------- */
  function panel(anchor, hl, forField) {
    if (!forField) { ST.fld = ''; ST.fldName = ''; }
    var old = document.getElementById('esnPop'); if (old) { var same = old._anchor === anchor; old.remove(); if (!hl && same) return; }
    // @ people: the staff logins, and the 👥 Stakeholder register of this report
    // asked again each time the panel opens: the Stakeholder register may have changed
    { var pid = cur.id; Promise.all([api('esgNotePeople', {}).catch(function () { return { people: [] }; }), api('esgCtlGet', { id: pid }).catch(function () { return { stk: [] }; })]).then(function (rs) {
      var seen = {}, L = []; (rs[0].people || []).forEach(function (p) { var k = p.name.toLowerCase(); if (!seen[k]) { seen[k] = 1; L.push(p); } });
      (rs[1].con || []).forEach(function (x) { var k = String(x.name || '').toLowerCase(); if (k && !seen[k]) { seen[k] = 1; L.push({ name: x.name, role: ['Consultant', x.role].filter(Boolean).join(' · '), stk: true }); } });   // the consultants doing the work
      (rs[1].stk || []).forEach(function (x) { var k = String(x.name || '').toLowerCase(); if (k && !seen[k]) { seen[k] = 1; L.push({ name: x.name, role: [x.group, x.role].filter(Boolean).join(' · '), stk: true }); } else if (seen[k]) L.forEach(function (p) { if (p.name.toLowerCase() === k) p.inReg = true; }); });
      L._for = pid; if (cur.id === pid) PEOPLE = L; }); }
    var pop = document.createElement('div'); pop._anchor = anchor; pop.id = 'esnPop'; pop.className = 'stkpop esn-pop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', 'Notes'); document.body.appendChild(pop);
    var id = cur.id, first = true;
    // a redraw keeps what is being typed (a note not saved yet, its due date)
    var keep = function () { var ta = document.getElementById('esnTx'), du = document.getElementById('esnDue'); return { tx: ta ? ta.value : '', due: du ? du.value : '' }; };
    var save = function (p, ok, clear) { var k = keep(); return p.then(function (d) { N[id] = d.notes || N[id]; if (d.you) YOU = d.you; if (clear) k = { tx: '', due: '' }; badges(); draw(k); if (d.raidError) toast(d.raidError, true); else if (ok) toast(ok + (d.note && d.note.raidRef ? ': also in the RAID log as ' + d.note.raidRef : '')); return true; }).catch(function (e) { toast(e.message, true); var b = pop.querySelector('[data-eadd]'); if (b) b.disabled = false; return false; }); };
    var draw = function (kp) {
      kp = kp || keep();
      var fld = ST.fld, sec = fld ? ST.fldSec || cur.tab : cur.tab, all = !fld && (sec === 'overview' || ST.all), L = (N[id] || []).filter(function (n) { return fld ? n.sec === sec && n.fld === fld : all || n.sec === sec; }).slice().sort(function (a, b) { return (a.done - b.done) || (b.at - a.at); }), col = ST.col;
      pop.innerHTML = '<div class="stk-h"><b>🗒 Notes</b><span class="stk-t">' + esc(fld ? (NAME[sec] || '') + ' › ' + ST.fldName : all ? 'Every section of this report' : NAME[sec] || '') + '</span><span class="sp"></span>' +
        (sec !== 'overview' && !fld ? '<label class="esn-all" title="Show the notes on every section"><input type="checkbox" data-eall' + (ST.all ? ' checked' : '') + '> All sections</label>' : '') +
        '<button type="button" class="stk-x" data-eclose title="Close (Esc)">✕</button></div>' +
        '<div class="stk-list">' + (L.length ? L.map(function (x) {
          var ed = ST.edit === x.id, mine = (YOU && x.by === YOU) || x.by === me() || isOwner();
          return '<div class="stk-n stk-' + x.c + (x.done ? ' done' : '') + (hl === x.id ? ' esn-hl' : '') + '" data-nid="' + esc(x.id) + '"><div class="stk-m">' +
            '<label class="stk-ck" title="' + (x.done ? 'Done: untick to open it again' : 'Tick when it is done') + '"><input type="checkbox" data-edone' + (x.done ? ' checked' : '') + '></label>' +
            (x.done ? '<span class="stk-tag stk-alldone">✓ Done</span>' : '<span class="stk-tag">' + STK[x.c][0] + '</span>') +
            (all ? '<a class="esn-sec" href="#esg/' + esc(id) + '/' + esc(x.sec) + '">' + esc(NAME[x.sec] || x.sec) + '</a>' : '') + (x.fld && !fld ? '<span class="esn-fld" title="A note on this field">› ' + esc(x.fldName || x.fld) + '</span>' : '') +
            '<small>' + esc(x.by || '') + ' · ' + esc(when(x.at)) + (x.due ? ' · due ' + esc(pretty(x.due)) : '') + (x.editedAt ? ' · edited' : '') + (x.done && x.doneBy ? ' · done by ' + esc(x.doneBy) : '') + '</small>' + (x.raidRef ? '<a class="esn-raid" href="#esg/' + esc(id) + '/raid" title="This note is also in the RAID log">🧩 ' + esc(x.raidRef) + '</a>' : '') + '<span class="sp"></span>' +
            (ed || x.done ? '' : '<button type="button" data-eed title="Edit">✎</button>') + (mine && !ed ? '<button type="button" data-edel title="Delete">🗑</button>' : '') + '</div>' +
            (ed ? '<div class="stk-ed"><textarea data-etx rows="3" maxlength="1500">' + esc(x.text) + '</textarea><div class="stk-row">' + ['R', 'A', 'G'].map(function (k) { return '<button type="button" class="stk-c stk-' + k + (x.c === k ? ' on' : '') + '" data-ecol2="' + k + '"><i></i>' + STK[k][0] + '</button>'; }).join('') +
              '<span class="sp"></span><button type="button" class="btn btn-sm" data-ecancel>Cancel</button><button type="button" class="btn btn-sm btn-gold" data-esave>💾 Save</button></div></div>'
              : '<div class="stk-tx" data-eedit title="Double-click to edit">' + mention(tagify(esc(x.text))).replace(/\n/g, '<br>') + '</div>') + '</div>'; }).join('')
          : '<p class="muted" style="margin:6px 2px">No notes yet. Leave a remark for the team: a figure to check, a document still missing, what to fix before the report goes out. Type @ to send it to someone\'s Today.</p>') + '</div>' +
        (sec === 'overview' && !all ? '' : '<div class="stk-add"><textarea id="esnTx" rows="2" maxlength="1500" placeholder="' + esc('Note on ' + (fld ? ST.fldName : NAME[sec === 'overview' ? 'overview' : sec] || 'this section') + ': Enter saves, Shift+Enter for a new line, @ to send it to someone, # to tag it') + '"></textarea>' +
          (TG() ? '<div class="stk-tagrow">' + TG().TAGS.map(function (g) { return '<button type="button" class="ntag ntag-b" style="--tc:' + g.c + '" data-etag="' + g.id + '" title="' + esc(g.m) + '">' + g.i + ' ' + g.id + '</button>'; }).join('') + '</div>' +
            '<p class="stk-tip">🎙 <b>Champ:</b> tag a note so everyone knows what it is: type <b>#</b> or tap a tag. <b>#risk</b>, <b>#issue</b>, <b>#blocker</b> and <b>#waiting</b> also go into the 🧩 RAID log; <b>#proof</b> marks the evidence an assurer will ask for. <button type="button" class="stk-tipmore" data-etagmore>' + (ST.tagMore ? 'Hide' : 'What do they mean?') + '</button></p>' +
            (ST.tagMore ? '<ul class="stk-legend">' + TG().TAGS.map(function (g) { return '<li><span class="ntag" style="--tc:' + g.c + '">' + g.i + ' #' + g.id + '</span> ' + esc(g.m) + ({ risk: ' Goes to the RAID log as a risk.', issue: ' Goes to the RAID log as an issue.', blocker: ' Goes to the RAID log as a critical issue.', waiting: ' Goes to the RAID log as a dependency.' }[g.id] || '') + '</li>'; }).join('') + '</ul>' : '') : '') + '<div class="stk-row">' +
          ['R', 'A', 'G'].map(function (k) { return '<button type="button" class="stk-c stk-' + k + (col === k ? ' on' : '') + '" data-ecol="' + k + '"><i></i>' + STK[k][0] + '</button>'; }).join('') +
          '<label class="stk-due" title="Optional: when it must be sorted by">Due by <input type="date" id="esnDue"></label><span class="sp"></span><button type="button" class="btn btn-sm btn-gold" data-eadd>💾 Save note</button></div></div>');
      place();
      pop.querySelector('[data-eclose]').onclick = function () { pop.remove(); };
      var ea = pop.querySelector('[data-eall]'); if (ea) ea.onchange = function () { ST.all = ea.checked; draw(); };
      pop.querySelectorAll('[data-ecol]').forEach(function (b) { b.onclick = function () { ST.col = b.getAttribute('data-ecol'); pop.querySelectorAll('[data-ecol]').forEach(function (q) { q.classList.toggle('on', q === b); }); }; });
      var nidOf = function (el) { return el.closest('[data-nid]').getAttribute('data-nid'); };
      var add = pop.querySelector('[data-eadd]'); if (add) add.onclick = function () { var ta = document.getElementById('esnTx'), tx = ta.value.trim(); if (!tx) { ta.focus(); return; }
        add.disabled = true; save(api('esgNoteAdd', { id: id, sec: sec === 'overview' ? 'overview' : sec, fld: fld, fldName: fld ? ST.fldName : '', c: ST.col, text: tx, due: (document.getElementById('esnDue') || {}).value || '' }), /@\S/.test(tx) ? '🗒 Saved: it is in the Today of the people you @mentioned' : '🗒 Note saved', true); };
      pop.querySelectorAll('[data-edone]').forEach(function (b) { b.onchange = function () { save(api('esgNoteSet', { id: id, nid: nidOf(b), done: b.checked })); }; });
      pop.querySelectorAll('[data-edel]').forEach(function (b) { b.onclick = function () { save(api('esgNoteSet', { id: id, nid: nidOf(b), del: true }), 'Note deleted'); }; });
      var edit = function (el) { ST.edit = nidOf(el); var n = (N[id] || []).filter(function (q) { return q.id === ST.edit; })[0]; ST.ecol = n ? n.c : 'G'; draw(); var t = pop.querySelector('[data-etx]'); if (t) { t.focus(); t.setSelectionRange(t.value.length, t.value.length); } };
      pop.querySelectorAll('[data-eed]').forEach(function (b) { b.onclick = function () { edit(b); }; });
      pop.querySelectorAll('[data-eedit]').forEach(function (d) { d.ondblclick = function () { if (!d.closest('.done')) edit(d); }; });
      pop.querySelectorAll('[data-ecol2]').forEach(function (b) { b.onclick = function () { ST.ecol = b.getAttribute('data-ecol2'); pop.querySelectorAll('[data-ecol2]').forEach(function (q) { q.classList.toggle('on', q === b); }); }; });
      var ec = pop.querySelector('[data-ecancel]'); if (ec) ec.onclick = function () { ST.edit = ''; draw(); };
      var es = pop.querySelector('[data-esave]'); if (es) { var doSave = function () { var t = pop.querySelector('[data-etx]').value.trim(), nid = ST.edit; if (!t || !nid) return; es.disabled = true;
          api('esgNoteSet', { id: id, nid: nid, text: t, c: ST.ecol }).then(function (d) { ST.edit = ''; N[id] = d.notes || N[id]; badges(); draw(); }).catch(function (e) { es.disabled = false; toast(e.message, true); }); };   // the editor stays open (with the text) until the save works
        es.onclick = doSave; pop.querySelector('[data-etx]').onkeydown = function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); doSave(); } if (e.key === 'Escape') { e.stopPropagation(); ST.edit = ''; draw(); } }; atPick(pop.querySelector('[data-etx]')); }
      pop.querySelectorAll('[data-etag]').forEach(function (b) { b.onmousedown = function (e) { e.preventDefault(); }; b.onclick = function () { var t = document.getElementById('esnTx'); if (!t) return; var at = t.selectionStart, v = t.value, ins = (at && !/\s$/.test(v.slice(0, at)) ? ' ' : '') + '#' + b.getAttribute('data-etag') + ' '; t.value = v.slice(0, at) + ins + v.slice(at); t.focus(); t.setSelectionRange(at + ins.length, at + ins.length); }; });
      var tm = pop.querySelector('[data-etagmore]'); if (tm) tm.onclick = function () { ST.tagMore = !ST.tagMore; var k2 = keep(); pop._draw(); var t2 = document.getElementById('esnTx'); if (t2) t2.value = k2.tx; };
      var ta = document.getElementById('esnTx'), du0 = document.getElementById('esnDue'); if (ta && kp.tx) ta.value = kp.tx; if (du0 && kp.due) du0.value = kp.due; if (ta) { ta.onkeydown = function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); add.onclick(); } }; atPick(ta); if (first && !hl) setTimeout(function () { ta.focus(); }, 30); }
      if (hl) { var h = pop.querySelector('.esn-hl'); if (h && h.scrollIntoView) h.scrollIntoView({ block: 'nearest' }); }
      first = false;
    };
    var place = function () { var r = anchor && document.body.contains(anchor) ? anchor.getBoundingClientRect() : null, w = pop.offsetWidth, h = pop.offsetHeight;
      if (!r) { pop.style.left = Math.max(10, (innerWidth - w) / 2) + 'px'; pop.style.top = Math.max(10, (innerHeight - h) / 2) + 'px'; return; }
      var x = Math.min(innerWidth - w - 10, Math.max(10, r.right - w)), y = r.bottom + 6; if (y + h > innerHeight - 10) y = Math.max(10, innerHeight - h - 10); pop.style.left = x + 'px'; pop.style.top = y + 'px'; };
    pop._draw = draw; draw();
    if (hl && !(N[id] || []).some(function (n) { return n.id === hl && (n.sec === cur.tab || cur.tab === 'overview'); })) { ST.all = true; draw(); }
  }

  /* ---------- @ someone: the staff logins; the note then shows in their 🎯 Today and on the phone app ---------- */
  function atPick(ta) {
    if (!ta || ta._at) return; ta._at = 1; var box = null, hits = [], sel = 0;
    var close = function () { if (box) { box.remove(); box = null; } };
    var token = function () { var v = ta.value.slice(0, ta.selectionStart), m = v.match(/(^|\s)([@#])([^\s@#]*)$/); return m ? { q: m[3].toLowerCase(), at: v.length - m[3].length - 1, k: m[2] } : null; };
    var pick = function (n) { var tk = token(); if (!tk) return close(); var end = ta.selectionStart, after = ta.value.slice(end), ins = tk.k + n + ' '; ta.value = ta.value.slice(0, tk.at) + ins + after.replace(/^\S*/, ''); var c = tk.at + ins.length; ta.setSelectionRange(c, c); close(); ta.focus(); };
    var draw = function () { var tk = token(); if (!tk) return close();
      if (tk.k === '#') hits = (TG() ? TG().TAGS : []).filter(function (g) { return !tk.q || g.id.indexOf(tk.q) === 0 || g.n.toLowerCase().indexOf(tk.q) === 0; }).map(function (g) { return { name: g.id, tag: g }; });
      else hits = (PEOPLE || []).filter(function (p) { return !tk.q || (p.name + ' ' + p.role).toLowerCase().indexOf(tk.q) >= 0; }).slice(0, 12);
      if (tk.k === '#' && !hits.length) return close(); sel = Math.min(sel, Math.max(0, hits.length - 1));
      if (!box) { box = document.createElement('div'); box.className = 'stk-at'; box.onmousedown = function (e) { e.preventDefault(); }; document.body.appendChild(box); }
      var pr = (ta.closest('.stkpop') || ta).getBoundingClientRect(), bw = 240, x = pr.left - 8 - bw >= 8 ? pr.left - 8 - bw : Math.min(innerWidth - bw - 8, pr.right + 8), rc = ta.getBoundingClientRect();
      box.style.position = 'fixed'; box.style.left = x + 'px'; box.style.top = Math.max(8, Math.min(rc.top, innerHeight - 320)) + 'px'; box.style.width = bw + 'px';
      box.innerHTML = tk.k === '#' ? '<p class="stk-at-n">Tag the note</p>' + hits.map(function (h, i) { return '<button type="button" class="' + (i === sel ? 'on' : '') + '" data-at="' + esc(h.name) + '"><b><span class="ntag" style="--tc:' + h.tag.c + '">' + h.tag.i + ' #' + h.tag.id + '</span></b><small>' + esc(h.tag.m) + '</small></button>'; }).join('')
        : PEOPLE == null ? '<p>Loading the people…</p>' : !hits.length ? '<p>No one by that name. Add them to the 👥 Stakeholder register (Control), or give them a Champ login.</p>'
        : '<p class="stk-at-n">Send it to their Today</p>' + hits.map(function (p, i) { return '<button type="button" class="' + (i === sel ? 'on' : '') + '" data-at="' + esc(p.name) + '"><b>' + esc(p.name) + (p.stk ? ' <span class="esn-stk" title="From the Stakeholder register: no Champ login, so it is not sent to a Today">👥</span>' : p.inReg ? ' <span class="esn-stk" title="In the Stakeholder register">👥</span>' : '') + '</b>' + (p.role ? '<small>' + esc(p.role) + '</small>' : '') + '</button>'; }).join('');
      box.querySelectorAll('[data-at]').forEach(function (b) { b.onclick = function () { pick(b.getAttribute('data-at')); }; });
    };
    ta.addEventListener('input', function () { sel = 0; draw(); }); ta.addEventListener('blur', function () { setTimeout(close, 150); });
    var old = ta.onkeydown;
    ta.onkeydown = function (e) {
      if (box && hits.length && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : hits.length - 1)) % hits.length; draw(); return; }
      if (box && hits.length && (e.key === 'Enter' || e.key === 'Tab') && !e.isComposing) { e.preventDefault(); pick(hits[sel].name); return; }
      if (box && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
      return old ? old.call(ta, e) : undefined;
    };
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { var p = document.getElementById('esnPop'); if (p && !document.querySelector('.stk-at')) p.remove(); } });
  window.addEventListener('hashchange', function () { if (!/^#esg\//.test(location.hash)) { var p = document.getElementById('esnPop'); if (p) p.remove(); } });
  M.esgNotes = { attach: attach, reload: load, fields: fieldBtns };
})();
