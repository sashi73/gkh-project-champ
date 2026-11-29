/* 🧠 GKH Project Champ: the Ask AI tile of an ESG report, set up like a project's Ask AI.
   - ask anything about this company's ESG reporting, or ESG in general; the AI reads the report's figures, jurisdiction,
     registers (stakeholders, RAID log, lessons) and the documents on the right, and answers with its sources
   - every question and answer is kept for the whole team (newest open, older folded), and can be cleared
   - an answer can suggest RAID items and stakeholders: a pop-up lists them ticked, and the ticked ones go into the Control registers
   - documents (PDF, Word, text) are read in the browser (M.piExtract, as for projects) and kept with this report
   Server: esgAskGet / esgAskClear / esgAskDocAdd / esgAskDocDel (netlify/lib/esg-ask.mjs); answers via M.esgBg (mode esgAsk, tab). */
(function () {
  'use strict';
  var M = window.MBS || (window.MBS = {});
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var api = function (a, b) { return M.api(a, b); };
  var toast = function (m, bad) { if (M.toast) M.toast(m, bad); };
  var fail = function (e) { if (M.fail) M.fail(e); else toast((e && e.message) || 'Something went wrong', true); };
  var EX = ['Which standards and laws apply to us, and what is due next?', 'Work out the critical ESG risks for this company', 'Who are the stakeholders we should engage for our material topics?', 'What are our three biggest data gaps before assurance?', 'Does CBAM apply to us, and roughly what could it cost?', 'Summarise what the documents say about our emissions'];
  var TYP = { R: '⚠ Risk', A: '🧩 Assumption', I: '❗ Issue', D: '🔗 Dependency' };
  var S = { id: '', box: null, d: null, pend: {}, seq: 0, draft: '', open: {}, picks: {} };   // pend: the question still running, per report
  function busy() { var p = S.pend[S.id]; return p ? p.q : ''; }

  function fmt(t) { return M.esgAi && M.esgAi._ ? M.esgAi._.fmt(t) : '<p>' + esc(t) + '</p>'; }
  var when = function (ms) { return new Date(ms).toLocaleString('en-AU', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }); };
  var folded = function (k) { var o = S.open[k]; return typeof o === 'boolean' ? !o : k < S.d.log.length - 2; };

  function show(box, id) {
    if (!box) return; if (S.id !== id) { S.d = null; S.open = {}; S.picks = {}; S.draft = ''; } S.id = id; S.box = box;   // a question still running on another report stays pending there
    if (S.d) return draw();
    box.innerHTML = '<div class="empty">Loading Ask AI…</div>';
    api('esgAskGet', { id: id }).then(function (d) { if (S.id !== id) return; S.d = d; draw(); }).catch(function (e) { box.innerHTML = '<div class="empty">Could not open Ask AI: ' + esc(e.message) + '</div>'; });
  }
  function answer(e, k) {
    var f = folded(k), P = S.picks[k] || {};
    return '<div class="pi-a' + (f ? ' pi-folded' : '') + '"><div class="pi-q"><span class="pi-qt">“' + esc(e.q) + '”</span><button type="button" class="btn btn-sm" data-eafold="' + k + '" aria-expanded="' + !f + '">' + (f ? '▸' : '▾') + '</button></div>' +
      (f ? '' : '<div class="eai-a" style="max-width:none">' + fmt(e.a || e.answer) + '</div>' +
        ((e.sources || []).length ? '<small class="eai-src">Based on: ' + esc(e.sources.join(' · ')) + '</small>' : '') +
        ((e.raid || []).length || (e.stakeholders || []).length ? '<div class="ea-add ea-sug"><span>✨ Suggested: ' + [(e.raid || []).length ? (e.raid.length + ' for the RAID log') : '', (e.stakeholders || []).length ? (e.stakeholders.length + ' stakeholder' + (e.stakeholders.length > 1 ? 's' : '')) : ''].filter(Boolean).join(' and ') + '</span><button type="button" class="btn btn-sm btn-gold" data-eapop="' + k + '">Review and add…</button></div>' : '') +
        '<div class="row" style="gap:6px;flex-wrap:wrap;margin-top:8px">' + (e.followups || []).map(function (q) { return '<button class="pi-chip" type="button" data-eafu="' + esc(q) + '">' + esc(q) + '</button>'; }).join('') + '</div>' +
        '<small class="muted" style="display:block;margin-top:6px">' + esc([e.by, e.at ? when(e.at) : '', (e.docs || []).length ? 'read ' + e.docs.join(', ') : ''].filter(Boolean).join(' · ')) + '</small>') + '</div>';
  }
  function draw() {
    var b = S.box, d = S.d; if (!b || !document.body.contains(b) || !d) return; var L = d.log || [];
    b.innerHTML = '<div class="pi-wrap"><div class="pi-main"><div class="card"><div class="card-h"><h2>🧠 Ask AI</h2><span class="sp"></span>' +
        (L.length > 1 ? '<button class="btn btn-sm" type="button" id="eaFold">' + (L.every(function (e, k) { return folded(k); }) ? '▾ Open all' : '▸ Fold all') + '</button>' : '') + (L.length > 3 ? '<button class="btn btn-sm" type="button" id="eaKeep">Keep the 3 newest</button>' : '') + (L.length ? '<button class="btn btn-sm" type="button" id="eaClear">Clear all</button>' : '') + '</div>' +
        '<p class="muted" style="margin:-4px 0 10px">Ask anything about this company\'s ESG reporting, or ESG in general. The AI reads the report (figures, jurisdiction, standards, material topics), the stakeholders, RAID log and lessons, and the documents on the right, and can add risks and stakeholders.</p>' +
        '<div class="pi-ask"><textarea id="eaQ" rows="2" placeholder="e.g. Work out the critical ESG risks for this company">' + esc(S.draft) + '</textarea><button class="btn btn-gold" type="button" id="eaGo"' + (busy() ? ' disabled' : '') + '>' + (busy() ? 'Thinking…' : 'Ask') + '</button></div>' +
        '<div class="pi-ex">' + EX.map(function (x) { return '<button class="pi-chip" type="button" data-eaex="' + esc(x) + '">' + esc(x) + '</button>'; }).join('') + '</div>' +
        '<div id="eaLog">' + (busy() ? '<div class="pi-a"><div class="pi-q">“' + esc(busy()) + '”</div><p class="ask-think">Reading the report' + (d.docs.length ? ' and ' + d.docs.length + ' document' + (d.docs.length > 1 ? 's' : '') : '') + '… (this can take up to a minute)</p></div>' : '') +
          L.map(function (e, k) { return { e: e, k: k }; }).reverse().map(function (o) { return answer(o.e, o.k); }).join('') + (!L.length && !busy() ? '<div class="empty">No questions yet. Try one of the examples above.</div>' : '') + '</div></div></div>' +
      '<div class="pi-side"><div class="card"><div class="card-h"><h2>📎 Documents</h2><span class="sp"></span><label class="btn btn-sm btn-gold" for="eaFile">＋ Upload</label><input type="file" id="eaFile" multiple hidden accept=".pdf,.docx,.txt,.md,.csv,.html,.htm,.json"></div>' +
        '<p class="muted" style="font-size:12.5px;margin:-4px 0 8px">Policies, audit or assurance letters, bills and invoices, permits, certificates or last year\'s report (PDF, Word or text, up to 10). The text is read here in your browser and kept with this report.</p><div id="eaUp"></div>' +
        (d.docs.length ? '<ul class="pi-docs">' + d.docs.map(function (x) { return '<li><span class="pi-dk">📄</span><div><b>' + esc(x.name) + '</b><br><small class="muted">' + esc(x.kind) + (x.pages ? ' · ' + x.pages + ' pages' : '') + ' · ' + esc(x.by || '') + '</small></div><button class="btn btn-sm" type="button" data-eadel="' + esc(x.id) + '" aria-label="Delete ' + esc(x.name) + '">🗑</button></li>'; }).join('') + '</ul>' : '<p class="muted" style="font-size:13px">No documents yet.</p>') + '</div></div></div>';
    wire(b);
  }
  function ask(q) {
    var id = S.id; if (!q || S.pend[id]) return; if (!M.esgBg) return toast('Reload the page to use Ask AI.', true);
    var tk = { q: q, n: ++S.seq }; S.pend[id] = tk; S.draft = ''; draw();
    var mine = function () { return S.pend[id] === tk; }, done = function () { if (mine()) delete S.pend[id]; };   // only this request clears its own report's pending state
    (M.esgFlush ? M.esgFlush() : Promise.resolve()).then(function () {
      M.esgBg({ mode: 'esgAsk', esg: id, q: q, tab: true }, function (r) { var was = mine(); done(); if (!was || S.id !== id) return; S.d.log = (S.d.log || []).concat([r]).slice(-60); S.open = {}; draw(); if ((r.raid || []).length || (r.stakeholders || []).length) pop(S.d.log.length - 1); },
        function (e) { var was = mine(); done(); if (!was || S.id !== id) return; S.draft = q; draw(); fail(e); });
    }, function (e) { var was = mine(); done(); if (!was || S.id !== id) return; S.draft = q; draw(); toast('Your latest changes are not saved yet, so the AI would read older figures: ' + ((e && e.message) || 'try again'), true); });
  }
  // ✨ the AI's suggested RAID items and stakeholders in a pop-up, like the project plan: ticked by default, ones already in a register marked, the ticked ones go straight into the registers
  var RG = { R: 'Risk', A: 'Assumption', I: 'Issue', D: 'Dependency' }, RC = { R: 'Responsible', A: 'Accountable', C: 'Consulted', I: 'Informed' };
  var low = function (v) { return String(v || '').trim().toLowerCase(); };
  function pop(k) {
    var e = (S.d.log || [])[k], id = S.id; if (!e) return;
    api('esgCtlGet', { id: id }).then(function (reg) {
      var haveS = (reg.stk || []).map(function (x) { return low(x.name); }), haveR = (reg.raid || []).map(function (x) { return low(x.title); });
      var R = e.raid || [], K = e.stakeholders || [], inR = function (x) { return haveR.indexOf(low(x.title)) >= 0; }, inK = function (x) { return haveS.indexOf(low(x.name)) >= 0; };
      var cb = function (attr, j, have, label) { return have ? '<span class="pi-have" title="Already in the register">✓ Listed</span>' : '<input type="checkbox" class="pi-cb" ' + attr + '="' + j + '" checked aria-label="Add ' + esc(label) + '">'; };
      M.modal('<h2>✨ Suggestions from Ask AI</h2><p class="muted" style="margin:-4px 0 10px">For “' + esc(String(e.q).slice(0, 160)) + '”. Untick any you don\'t want; the ticked ones go into the registers on the ESG &amp; Sustainability pane. You can edit them there.</p>' +
        (K.length ? '<h3 style="margin:10px 0 6px">👥 Stakeholder register</h3><div class="table-wrap"><table class="pi-tbl"><thead><tr><th><input type="checkbox" data-eaall="s" checked aria-label="All stakeholders"></th><th>Name</th><th>Group</th><th>Role</th><th>RACI</th><th>Interest</th><th>Influence</th><th>Why</th></tr></thead><tbody>' +
          K.map(function (x, j) { return '<tr><td>' + cb('data-eask', j, inK(x), x.name) + '</td><td><b>' + esc(x.name) + '</b></td><td>' + esc(x.group || '') + '</td><td>' + esc(x.role || '') + '</td><td><span class="raci raci-' + esc(x.raci || 'I') + '" title="' + esc(RC[x.raci] || '') + '">' + esc(x.raci || 'I') + '</span></td><td>' + esc(x.interest || '') + '</td><td>' + esc(x.influence || '') + '</td><td>' + esc(x.why || '') + '</td></tr>'; }).join('') + '</tbody></table></div>' : '') +
        (R.length ? '<h3 style="margin:14px 0 6px">🧩 RAID log</h3><div class="table-wrap"><table class="pi-tbl"><thead><tr><th><input type="checkbox" data-eaall="r" checked aria-label="All RAID items"></th><th>Type</th><th>Item</th><th>P</th><th>I</th><th>Priority</th><th>Action</th></tr></thead><tbody>' +
          R.map(function (x, j) { return '<tr><td>' + cb('data-earr', j, inR(x), x.title) + '</td><td>' + esc(RG[x.type] || 'Risk') + '</td><td><b>' + esc(x.title) + '</b><br><small class="muted">' + esc(x.detail || '') + '</small></td><td>' + (x.p || 3) + '</td><td>' + (x.i || 3) + '</td><td>' + esc(x.priority || 'Medium') + '</td><td>' + esc(x.action || '') + '</td></tr>'; }).join('') + '</tbody></table></div>' : '') +
        '<div class="row" style="gap:8px;justify-content:flex-end;margin-top:14px"><button type="button" class="btn" data-close>Not now</button><button type="button" class="btn btn-gold" id="eaPopGo">Add the ticked ones</button></div>');
      document.querySelectorAll('[data-eaall]').forEach(function (a) { a.onchange = function () { document.querySelectorAll(a.getAttribute('data-eaall') === 's' ? '[data-eask]' : '[data-earr]').forEach(function (c) { c.checked = a.checked; }); }; });
      document.getElementById('eaPopGo').onclick = function () {
        var go = this, pS = [].map.call(document.querySelectorAll('[data-eask]:checked'), function (c) { return K[+c.getAttribute('data-eask')]; }), pR = [].map.call(document.querySelectorAll('[data-earr]:checked'), function (c) { return R[+c.getAttribute('data-earr')]; });
        if (!pS.length && !pR.length) return toast('Tick at least one first.', true);
        go.disabled = true; go.textContent = 'Adding…';
        var d0 = new Date(); d0.setDate(d0.getDate() + 14); var due = d0.toISOString().slice(0, 10), nS = 0, nR = 0, why = ' (Ask AI: “' + String(e.q).slice(0, 160) + '”)';
        var jobs = pS.map(function (x) { return function () { return api('esgCtlSave', { id: id, kind: 'stk', item: { name: x.name, group: x.group, role: x.role, raci: x.raci, interest: x.interest, influence: x.influence, topics: x.why, note: 'Suggested by Ask AI' + why } }).then(function () { nS++; }); }; })
          .concat(pR.map(function (x) { return function () { return api('esgCtlSave', { id: id, kind: 'raid', item: { type: x.type, title: x.title, detail: (x.detail || '') + why, area: x.area, p: x.p, i: x.i, priority: x.priority, impact: x.i >= 4 ? 'High' : x.i <= 2 ? 'Low' : 'Medium', action: x.action, owner: x.owner, date: due } }).then(function () { nR++; }); }; }));
        jobs.reduce(function (p0, f) { return p0.then(f); }, Promise.resolve()).then(function () {
          M.closeModal(); toast([nS ? nS + ' added to the stakeholders' : '', nR ? nR + ' added to the RAID log' : ''].filter(Boolean).join(', ')); draw();
        }, function (er) { go.disabled = false; go.textContent = 'Add the ticked ones'; fail(er); toast([nS ? nS + ' stakeholders' : '', nR ? nR + ' RAID items' : ''].filter(Boolean).join(' and ') + (nS || nR ? ' were added before the error' : ''), true); });
      };
    }).catch(fail);
  }
  function upload(files) {
    var id = S.id, box = document.getElementById('eaUp');
    if (!M.piExtract) return toast('The document reader is not loaded yet: open a project once, or reload the page.', true);
    files.reduce(function (c, f) { return c.then(function () { if (box) box.innerHTML = '<p class="ask-think" style="margin:0 0 8px">Reading “' + esc(f.name) + '”…</p>';
      return M.piExtract(f).then(function (x) { return api('esgAskDocAdd', { id: id, name: f.name, kind: /invoice|bill/i.test(f.name) ? 'Invoice or bill' : /polic/i.test(f.name) ? 'Policy' : /audit|assur/i.test(f.name) ? 'Audit or assurance' : /cert/i.test(f.name) ? 'Certificate' : /permit|licen/i.test(f.name) ? 'Permit or licence' : /report/i.test(f.name) ? 'Report' : 'Other', pages: x.pages || 0, text: x.text || '' }); })
        .then(function (r) { if (S.id === id && S.d) S.d.docs.push(r.doc); toast('Added “' + r.doc.name + '”' + (r.truncated ? ' (very long: the first 300,000 characters are kept)' : '')); }, function (e) { toast(e.message, true); }); }); }, Promise.resolve())
      .then(function () { if (S.id === id) draw(); });
  }
  function wire(b) {
    var q = document.getElementById('eaQ'), go = function () { ask(q.value.trim()); };
    document.getElementById('eaGo').onclick = go; q.oninput = function () { S.draft = q.value; };
    q.onkeydown = function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); go(); } };
    b.querySelectorAll('[data-eaex],[data-eafu]').forEach(function (x) { x.onclick = function () { ask(x.getAttribute('data-eaex') || x.getAttribute('data-eafu')); }; });
    b.querySelectorAll('[data-eafold]').forEach(function (x) { x.onclick = function () { var k = +x.getAttribute('data-eafold'); S.open[k] = folded(k); draw(); }; });
    var fo = document.getElementById('eaFold'); if (fo) fo.onclick = function () { var shut = !S.d.log.every(function (e, k) { return folded(k); }); S.d.log.forEach(function (e, k) { S.open[k] = !shut; }); draw(); };
    var cl = function (keep) { var id = S.id; M.confirmBox(keep ? 'Keep only the 3 newest?' : 'Clear all the answers?', (keep ? 'The older answers' : 'Every question and answer') + ' on this report are cleared for everyone. The documents, the RAID log and the stakeholders stay.', keep ? 'Clear older' : 'Clear all', true).then(function (y) { if (!y) return;
      api('esgAskClear', { id: id, keep: keep ? 3 : 0 }).then(function (r) { if (S.id !== id) return; S.d.log = r.log; S.open = {}; S.picks = {}; draw(); toast(r.cleared + ' cleared'); }).catch(fail); }); };
    var c0 = document.getElementById('eaClear'); if (c0) c0.onclick = function () { cl(false); }; var c3 = document.getElementById('eaKeep'); if (c3) c3.onclick = function () { cl(true); };
    b.querySelectorAll('[data-eapop]').forEach(function (x) { x.onclick = function () { pop(+x.getAttribute('data-eapop')); }; });
    document.getElementById('eaFile').onchange = function () { upload([].slice.call(this.files)); this.value = ''; };
    b.querySelectorAll('[data-eadel]').forEach(function (x) { x.onclick = function () { var did = x.getAttribute('data-eadel'), id = S.id, dd = S.d.docs.filter(function (y) { return y.id === did; })[0]; if (!dd) return;
      M.confirmBox('Delete this document?', '“' + esc(dd.name) + '” is removed from this report. Answers already given stay.', 'Delete', true).then(function (y) { if (!y) return; api('esgAskDocDel', { id: id, did: did }).then(function () { if (S.id !== id) return; S.d.docs = S.d.docs.filter(function (z) { return z.id !== did; }); draw(); toast('Document deleted'); }).catch(fail); }); }; });
  }
  M.esgAsk = { show: show };
})();
