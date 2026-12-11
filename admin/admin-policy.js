/* GKH Project Champ: 📜 Policies. Their own tab in the Governance group of an ESG report: the policies a governance code expects
   (whistleblowing, anti-bribery and corruption, code of conduct and more), what the organisation's data says it has, and a policy
   written for it by Champ on request: formal policy style (numbered clauses, defined terms, plain English), tailored to the
   organisation, laws cited only from Champ's list, gaps left as [placeholders]. Each draft can be edited, moved through
   Draft → Under legal review → Approved, added to the register as evidence, and downloaded as Word or PDF.
   window.MBS.policies.box(id) gives the panel's HTML; .wire(id, entity, onEvidence) brings it to life. */
(function () {
  'use strict';
  var M = window.MBS; if (!M) return;
  var esc = M.esc, api = M.api, toast = M.toast;
  var S = { id: null, d: null, lang: 'en', busy: {} };
  var RTL = { ar: 1, fa: 1, ur: 1 }, LATIN = { en: 1, ms: 1, id: 1, fr: 1, de: 1, es: 1, pt: 1, vi: 1, sw: 1, rw: 1 };
  var STATUS = ['Draft', 'Under legal review', 'Approved', 'Superseded'];
  function load(src, test) { return test() ? Promise.resolve() : new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = function () { rej(new Error('Could not load ' + src.split('?')[0] + '. Check the connection and try again.')); }; document.head.appendChild(s); }); }
  var libsDocx = function () { return load('vendor/docx.iife.js?v=951', function () { return !!window.docx; }); };
  var libsPdf = function () { return load('vendor/jspdf.umd.min.js?v=252', function () { return !!window.jspdf; }).then(function () { return load('vendor/jspdf.plugin.autotable.min.js?v=384', function () { return !!(window.jspdf && window.jspdf.jsPDF.API.autoTable); }); }); };
  var day = function (d) { if (!d) return ''; var x = new Date(d + 'T00:00:00'); return isNaN(x) ? d : x.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); };
  var fileOf = function (p, ext) { return (String(p.org || 'Company').replace(/[^\w\- ]+/g, '').trim() + ' ' + p.title + ' v' + p.version).replace(/\s+/g, '-') + '.' + ext; };
  var save = function (blob, name) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000); };

  // the document as numbered parts: definitions go into the Definitions section (or after Scope when there is none)
  function parts(p) {
    var S0 = (p.sections || []).map(function (s) { return { h: s.h, clauses: s.clauses.slice(), defs: null }; }), defs = p.defs || [];
    if (defs.length) { var di = S0.findIndex(function (s) { return /defin|takrif|definici|définit|begriff/i.test(s.h); });
      if (di < 0) { var si = S0.findIndex(function (s) { return /scope|skop|ruang|alcance|champ|geltung/i.test(s.h); }); di = si >= 0 ? si + 1 : Math.min(2, S0.length); S0.splice(di, 0, { h: 'Definitions', clauses: ['In this Policy, the following terms have the meanings set out below.'], defs: null }); }
      S0[di].defs = defs; }
    return S0;
  }
  var control = function (p) { return [['Organisation', p.org || ''], ['Policy owner', p.owner || '[Role responsible for this Policy]'], ['Version', p.version], ['Status', p.status], ['Approved by', p.approvedBy || '[Board of Directors]'], ['Date approved', p.approvedOn ? day(p.approvedOn) : '[Date]'], ['Next review', p.reviewOn ? day(p.reviewOn) : '[Date, at least every two years]']]; };
  var DRAFT_NOTE = 'DRAFT FOR LEGAL REVIEW. Prepared with GKH Project Champ from the organisation\'s data. Complete the [bracketed] items, have it reviewed by a qualified legal adviser in each jurisdiction where it applies, and approve it before use.';

  /* ---------- the panel under the governance code register ---------- */
  function box() { return '<div class="card pol-card" id="polBox"><p class="muted" style="margin:0">Loading the policies…</p></div>'; }
  function draw() {
    var el = document.getElementById('polBox'); if (!el || !S.d) return; var d = S.d, langs = (window.ChampI18n && window.ChampI18n.langs) || [['en', 'English']];
    var latest = {}; (d.policies || []).forEach(function (p) { if (!latest[p.type] || p.at > latest[p.type].at) latest[p.type] = p; });
    var ORD = { core: 0, listed: 1, large: 2, where: 3, good: 4, optional: 5 }, lib = d.library.filter(function (p) { return !p.listedOnly || d.listed; }).sort(function (a, b) { return (ORD[a.tier] || 0) - (ORD[b.tier] || 0); });   // what fits the company first
    var REC = { yes: ['On record', 'pol-ok'], partly: ['Partly in place', 'pol-part'], no: ['Not in place', 'pol-no'], '': ['Not recorded', 'pol-unk'] };
    var need = lib.filter(function (p) { return d.onRecord[p.id] === 'no' && !latest[p.id]; }).length;
    // 📊 the summary: where the organisation stands across the library; each count filters the table
    var inPl = function (p) { var L = latest[p.id]; return (L && L.status === 'Approved') || d.onRecord[p.id] === 'yes'; }, rec = function (p) { return p.tier === 'core' || p.tier === 'listed' || p.tier === 'large'; }, st = function (p, x) { return latest[p.id] && latest[p.id].status === x; };
    var FL = [['all', 'All policies', function () { return true; }], ['inplace', 'In place', inPl], ['draft', 'Drafts', function (p) { return st(p, 'Draft'); }], ['review', 'Under legal review', function (p) { return st(p, 'Under legal review'); }], ['approved', 'Approved', function (p) { return st(p, 'Approved'); }],
      ['rec', 'Recommended for this organisation', rec], ['todo', 'Recommended, not yet in place', function (p) { return rec(p) && !inPl(p); }], ['good', 'Good practice', function (p) { return p.tier === 'good'; }], ['where', 'Where it applies', function (p) { return p.tier === 'where'; }], ['optional', 'Optional at this size', function (p) { return p.tier === 'optional'; }]];
    var cnt = {}; FL.forEach(function (f) { cnt[f[0]] = lib.filter(f[2]).length; }); var recIn = lib.filter(function (p) { return rec(p) && inPl(p); }).length;
    var fnow = (FL.filter(function (f) { return f[0] === S.filter; })[0] || FL[0]), shown = lib.filter(fnow[2]);
    var tile = function (k, big, sub, cls) { var f = FL.filter(function (x) { return x[0] === k; })[0]; return '<button type="button" class="pol-sum-t' + (cls ? ' ' + cls : '') + (S.filter === k || (!S.filter && k === 'all') ? ' on' : '') + '" data-polf="' + k + '" aria-pressed="' + (S.filter === k) + '"><b>' + big + '</b><span>' + esc(f[1]) + '</span>' + (sub ? '<small>' + sub + '</small>' : '') + '</button>'; };
    var summary = '<div class="pol-sum" role="group" aria-label="Policy summary: press a count to filter the table">' +
      tile('rec', recIn + '<i>/' + cnt.rec + '</i>', 'in place' + (cnt.todo ? ', ' + cnt.todo + ' to go' : ', all done'), 'pol-s-rec') + tile('inplace', cnt.inplace, 'of ' + cnt.all + ' policies', 'pol-s-ok') + tile('draft', cnt.draft, '', 'pol-s-dr') + tile('review', cnt.review, '', 'pol-s-dr') + tile('approved', cnt.approved, '', 'pol-s-ok') +
      tile('todo', cnt.todo, 'to consider first', 'pol-s-todo') + tile('good', cnt.good, 'good to have') + tile('where', cnt.where, 'if it applies') + (cnt.optional ? tile('optional', cnt.optional, 'at this size') : '') + tile('all', cnt.all, 'in the library') + '</div>' +
      (fnow[0] !== 'all' ? '<p class="pol-fnote">Showing <b>' + shown.length + '</b>: ' + esc(fnow[1].toLowerCase()) + '. <button type="button" class="linkbtn" data-polf="all">Show all ' + cnt.all + '</button></p>' : '');
    el.innerHTML = '<div class="row" style="align-items:flex-start;gap:10px;flex-wrap:wrap"><div style="flex:1;min-width:260px"><h3 style="margin:0">📜 Policies</h3><p class="muted" style="margin:4px 0 0;font-size:13px">The organisation\'s policies, from the code of conduct, whistleblowing and anti-bribery to health and safety, human rights, the environment and privacy, ranked by how much they matter for this organisation. Champ writes any of them: formal policy style, tailored to its data, laws from its country, ready for legal review and board approval.' + (need ? ' <b>' + need + ' marked as not in place.</b>' : '') + (d.fit && d.fit.level === 'optional' ? ' <span class="muted">Board-level policies are optional for an unlisted company of this size: start with the ones recommended for every company.</span>' : '') + '</p></div>' +
      '<label class="pol-lang">Language <select id="polLang" data-noi18n>' + langs.map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === S.lang ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join('') + '</select></label></div>' +
      summary + '<div class="table-wrap" style="margin-top:10px"><table class="tbl pol-tbl"><thead><tr><th>Policy</th><th style="width:15%">Your data says</th><th style="width:22%">Champ\'s draft</th><th style="width:30%"></th></tr></thead><tbody>' +
      (shown.length ? '' : '<tr><td colspan="4" class="muted">None in this group.</td></tr>') + shown.map(function (p) { var L = latest[p.id], r = REC[d.onRecord[p.id] || ''] || REC[''], busy = S.busy[p.id];
        return '<tr' + (p.tier === 'optional' ? ' class="pol-opt"' : '') + '><td><b>' + esc(p.title) + '</b> <span class="pol-nh" data-note-fld="pol_' + esc(p.id) + '" data-note-name="' + esc(p.title) + '"></span><span class="pol-tier pol-t-' + esc(p.tier || 'good') + '">' + esc(p.label || '') + '</span><br><small class="muted">' + esc(p.covers) + '</small>' + (p.note ? '<br><small class="pol-note">⚖️ ' + esc(p.note) + '</small>' : '') + '</td><td><span class="pol-pill ' + r[1] + '">' + r[0] + '</span></td>' +
          '<td>' + (L ? '<span class="pol-pill ' + (L.status === 'Approved' ? 'pol-ok' : 'pol-dr') + '">' + esc(L.status) + '</span> v' + esc(L.version) + '<br><small class="muted">' + (L.source === 'uploaded' ? '⬆ Uploaded' + (L.file ? ': ' + esc(L.file) : '') + '<br>' : '') + esc(new Date(L.at).toLocaleDateString('en-GB')) + ' · ' + (L.words || 0).toLocaleString() + ' words' + (L.lang && L.lang !== 'en' ? ' · ' + esc(L.lang) : '') + '</small>' : '<small class="muted">None yet</small>') + '</td>' +
          '<td class="pol-act">' + (busy ? '<span class="muted">' + (busy === 'review' ? '🔎 Reviewing… about a minute' : busy === 'up' ? '⬆ Reading the file…' : '✨ Writing… about a minute') + '</span>' : '<button type="button" class="btn btn-sm' + (!L && d.onRecord[p.id] !== 'yes' ? ' btn-gold' : '') + '" data-polw="' + p.id + '">' + (L ? '✨ New version' : '✨ Write it') + '</button>') +
          (busy ? '' : ' <button type="button" class="btn btn-sm" data-polup="' + p.id + '" title="Upload the organisation\'s own policy (PDF, Word or text): Champ keeps its wording and reviews it against good practice">⬆ Upload ours</button>') + (L && !busy ? ' <button type="button" class="btn btn-sm' + (L.score != null ? ' pol-scb ' + (L.score >= 80 ? 'pol-sc-ok' : L.score >= 60 ? 'pol-sc-mid' : 'pol-sc-low') : '') + '" data-polrv="' + esc(L.id) + '" data-has="' + (L.score != null ? 1 : '') + '">' + (L.score != null ? '🔎 Good practice ' + L.score + '/100' : '🔎 Review') + '</button>' : '') +
          (L ? ' <button type="button" class="btn btn-sm" data-polo="' + esc(L.id) + '">Open</button> <button type="button" class="btn btn-sm" data-polword="' + esc(L.id) + '">Word</button> <button type="button" class="btn btn-sm" data-polpdf="' + esc(L.id) + '">PDF</button>' : '') + '</td></tr>'; }).join('') +
      '</tbody></table></div><p class="muted" style="font-size:12.5px;margin:8px 0 0">Champ never invents names, hotlines, amounts or dates: it leaves them as [bracketed] items to complete. Laws are cited only from Champ\'s checked list for the country. Every draft needs legal review before the board approves it.</p>';
    wireRows();
    if (M.esgNotes && M.esgNotes.fields) M.esgNotes.fields();   // 🗒 Bumi's and the team's notes on each policy
  }
  function refresh() { var id = S.id; return api('esgPolicyList', { id: id }).then(function (d) { if (S.id !== id) return; S.d = d; draw(); }).catch(function (e) { var el = document.getElementById('polBox'); if (el) el.innerHTML = '<p class="err">' + esc(e.message) + '</p>'; }); }
  function wireRows() {
    var el = document.getElementById('polBox'); if (!el) return;
    var sel = el.querySelector('#polLang'); if (sel) sel.onchange = function () { S.lang = sel.value; };
    el.querySelectorAll('[data-polf]').forEach(function (b) { b.onclick = function () { var k = b.getAttribute('data-polf'); S.filter = k === 'all' || S.filter === k ? '' : k; draw(); }; });
    el.querySelectorAll('[data-polw]').forEach(function (b) { b.onclick = function () { writeOne(b.getAttribute('data-polw')); }; });
    el.querySelectorAll('[data-polo]').forEach(function (b) { b.onclick = function () { open(b.getAttribute('data-polo')); }; });
    el.querySelectorAll('[data-polup]').forEach(function (b) { b.onclick = function () { uploadOne(b.getAttribute('data-polup')); }; });
    el.querySelectorAll('[data-polrv]').forEach(function (b) { b.onclick = function () { var pid = b.getAttribute('data-polrv'); if (b.getAttribute('data-has')) getP(pid).then(function (p) { showReview(p, p.review); }).catch(failed); else reviewOne(pid); }; });
    el.querySelectorAll('[data-polword]').forEach(function (b) { b.onclick = function () { getP(b.getAttribute('data-polword')).then(word).catch(failed); }; });
    el.querySelectorAll('[data-polpdf]').forEach(function (b) { b.onclick = function () { getP(b.getAttribute('data-polpdf')).then(pdf).catch(failed); }; });
  }
  var failed = function (e) { if (!e || !e.shown) toast((e && e.message) || 'That did not work', true); };
  var getP = function (pid) { return api('esgPolicyGet', { id: S.id, pid: pid }).then(function (r) { return r.policy; }); };
  // ✅ the approved policy's answer in the report, kept in step on screen too ("Code of conduct published: Yes")
  function applySync(x) { if (!x) return; var e = S.ent; if (e) { e[x.sec] = e[x.sec] || {}; e[x.sec][x.key] = x.value; if (x.rev) e.rev = x.rev; } toast('✅ ' + x.label + ': ' + x.value + ' (from the approved policy)'); }

  /* ---------- ⬆ the organisation's own policy uploaded, then 🔎 reviewed against good practice ---------- */
  function uploadOne(type) {
    var lib = (S.d.library || []).find(function (x) { return x.id === type; }) || { title: 'Policy' }, today = new Date().toISOString().slice(0, 10);
    M.modal('<h2>⬆ Upload your ' + esc(lib.title) + '</h2><p class="muted" style="margin:4px 0 10px">Champ keeps your wording as it is, splits it into its sections so you can edit it here, and reviews it against good practice for your country, sector and size: what it covers well, what is missing, and clauses you could add.</p>' +
      '<label class="full">The policy (PDF with text, Word .docx or text)<input type="file" id="puF" accept=".pdf,.docx,.txt,.md,.html,.htm"></label>' +
      '<div class="pol-meta"><label>Version<input id="puV" maxlength="12" placeholder="e.g. 2.1"></label><label class="cr-chk" style="align-self:end"><input type="checkbox" id="puA"> Approved and in force</label><label>Date approved<input type="date" id="puD" max="' + today + '"></label><label>Approved by<input id="puB" maxlength="120" placeholder="e.g. Board of Directors"></label></div>' +
      '<p class="muted" style="font-size:12.5px;margin:6px 0 0">An approved policy counts as in place in the report, and the matching answer in the report (for example “Code of conduct published”) is set to Yes.</p>' +
      '<div class="actions" style="justify-content:flex-end"><button class="btn" data-close type="button">Cancel</button><button class="btn btn-gold" id="puGo" type="button">Upload and review</button></div>');
    M.$('#puGo').onclick = function () {
      var f = (M.$('#puF').files || [])[0]; if (!f) return toast('Choose the policy file', true);
      if (!M.fileText) return toast('Champ could not load its file reader. Reload the page and try again.', true);
      var ok = M.$('#puA').checked, meta = { version: M.$('#puV').value.trim(), status: ok ? 'Approved' : 'Draft', approvedOn: ok ? M.$('#puD').value : '', approvedBy: ok ? M.$('#puB').value.trim() : '' }, id = S.id;
      M.closeModal(); S.busy[type] = 'up'; draw();
      M.fileText(f).then(function (x) { return (M.esgFlush ? M.esgFlush() : Promise.resolve()).catch(function () {}).then(function () { return api('esgPolicyUpload', Object.assign({ id: id, type: type, text: (x && x.text) || '', file: f.name }, meta)); }); })
        .then(function (r) { delete S.busy[type]; applySync(r.synced); toast('⬆ ' + r.policy.title + ' v' + r.policy.version + ' uploaded: Champ is reviewing it'); return refresh().then(function () { reviewOne(r.policy.id, type); }); })
        .catch(function (e) { delete S.busy[type]; draw(); failed(e); });
    };
  }
  function reviewOne(pid, type) {
    var id = S.id; type = type || String(pid || '').split('-')[0]; S.busy[type] = 'review'; draw();
    M.esgBg({ mode: 'esgPolicyReview', esg: id, pid: pid }, function (r) { delete S.busy[type]; if (S.id !== id) return; refresh(); getP(pid).then(function (p) { showReview(p, r.review); }).catch(failed); },
      function (e) { delete S.busy[type]; draw(); failed(e); });
  }
  function showReview(p, R) {
    if (!R) return toast('No review yet', true);
    var cls = R.score >= 80 ? 'pol-sc-ok' : R.score >= 60 ? 'pol-sc-mid' : 'pol-sc-low', SEV = { High: 'pol-no', Medium: 'pol-part', Low: 'pol-unk' };
    M.modal('<div class="pol-rv"><div class="row" style="gap:14px;align-items:center"><div class="pol-rv-sc ' + cls + '"><b>' + R.score + '</b><small>/100</small></div><div style="flex:1"><h2 style="margin:0">🔎 ' + esc(p.title) + ' v' + esc(p.version) + '</h2><p class="muted" style="margin:2px 0 0;font-size:13px">Reviewed against good practice' + (p.source === 'uploaded' ? ' · your uploaded policy' + (p.file ? ' (' + esc(p.file) + ')' : '') : ' · Champ\'s draft') + ' · ' + esc(new Date(R.at).toLocaleDateString('en-GB')) + '</p></div></div>' +
      (R.verdict ? '<p style="margin:12px 0 6px">' + esc(R.verdict) + '</p>' : '') +
      (R.strengths.length ? '<h3 class="pol-rv-h">What it does well</h3><ul class="pol-rv-ok">' + R.strengths.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') +
      (R.gaps.length ? '<h3 class="pol-rv-h">What to add or strengthen</h3>' + R.gaps.map(function (g, i) { return '<div class="pol-rv-gap"><div class="row" style="gap:8px"><span class="pol-pill ' + (SEV[g.severity] || 'pol-unk') + '">' + esc(g.severity) + '</span><b>' + esc(g.item) + '</b></div>' + (g.why ? '<p class="muted" style="margin:4px 0">' + esc(g.why) + '</p>' : '') + (g.suggest ? '<details><summary>Suggested clause</summary><p class="pol-rv-cl">' + esc(g.suggest) + '</p><button type="button" class="btn btn-sm" data-rvadd="' + i + '">＋ Add to the policy</button></details>' : '') + '</div>'; }).join('') : '<p>No gaps found.</p>') +
      (R.laws.length ? '<h3 class="pol-rv-h">Laws it should mention</h3><ul>' + R.laws.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') +
      (R.reviewBy ? '<p class="muted" style="font-size:13px">Next review: ' + esc(R.reviewBy) + '</p>' : '') +
      '<p class="muted" style="font-size:12px">Champ\'s review is a starting point, not legal advice: have changes checked by a qualified legal adviser before the board approves them.</p></div>' +
      '<div class="actions" style="justify-content:flex-end"><button class="btn" data-close type="button">Close</button><button class="btn" id="rvAgain" type="button">🔎 Review again</button><button class="btn btn-gold" id="rvOpen" type="button">Open the policy</button></div>');
    M.$('#rvOpen').onclick = function () { M.closeModal(); open(p.id); };
    M.$('#rvAgain').onclick = function () { M.closeModal(); reviewOne(p.id, p.type); };
    document.querySelectorAll('[data-rvadd]').forEach(function (b) { b.onclick = function () { var g = R.gaps[+b.getAttribute('data-rvadd')], secs = (p.sections || []).slice();   // the clause goes into a section at the end, for the user to move and adapt
      var k = secs.findIndex(function (x) { return x.h === 'Additions from the good-practice review'; }); if (k < 0) { secs.push({ h: 'Additions from the good-practice review', clauses: [] }); k = secs.length - 1; }
      if (secs[k].clauses.indexOf(g.suggest) >= 0) return toast('Already added'); secs[k] = { h: secs[k].h, clauses: secs[k].clauses.concat([g.suggest]) };
      b.disabled = true; api('esgPolicySave', { id: S.id, pid: p.id, patch: { sections: secs } }).then(function () { p.sections = secs; b.textContent = '✓ Added'; toast('Added to the policy, under “Additions from the good-practice review”'); refresh(); }).catch(function (e) { b.disabled = false; failed(e); }); }; });
  }

  function writeOne(type) {
    var id = S.id; S.busy[type] = 1; draw();
    var go = function () { M.esgBg({ mode: 'esgPolicyWrite', esg: id, type: type, lang: S.lang }, function (r) { delete S.busy[type]; if (S.id !== id) return; toast('📜 ' + r.policy.title + ' v' + r.policy.version + ' written: open it to check and complete it'); refresh().then(function () { open(r.policy.id); }); },
      function (e) { delete S.busy[type]; draw(); failed(e); }); };
    (M.esgFlush ? M.esgFlush() : Promise.resolve()).catch(function () {}).then(go);
  }

  /* ---------- open one policy: check, complete, approve ---------- */
  function open(pid) {
    getP(pid).then(function (p) {
      var rtl = RTL[p.lang] ? ' dir="rtl"' : '', P = parts(p);
      M.modal('<div class="pol-ed"><h3 style="margin:0 0 2px">📜 ' + esc(p.title) + '</h3><p class="muted" style="margin:0 0 10px;font-size:13px">' + esc(p.org) + ' · version ' + esc(p.version) + ' · written ' + esc(new Date(p.at).toLocaleString('en-GB')) + (p.editedBy ? ' · last edited by ' + esc(p.editedBy) : '') + '</p>' +
        '<div class="pol-meta"><label>Status<select id="peSt">' + STATUS.map(function (s) { return '<option' + (s === p.status ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></label><label>Policy owner<input id="peOw" maxlength="120" value="' + esc(p.owner || '') + '" placeholder="e.g. Company Secretary"></label><label>Approved by<input id="peAb" maxlength="120" value="' + esc(p.approvedBy || '') + '" placeholder="e.g. Board of Directors"></label><label>Date approved<input id="peAo" type="date" value="' + esc(p.approvedOn || '') + '"></label><label>Next review<input id="peRo" type="date" value="' + esc(p.reviewOn || '') + '"></label></div>' +
        (p.status !== 'Approved' ? '<p class="pol-warn">' + esc(DRAFT_NOTE) + '</p>' : '') +
        ((p.laws && (p.laws.national.length || p.laws.international.length)) ? '<details style="margin:6px 0"><summary style="cursor:pointer;font-weight:600;font-size:13px">Laws and frameworks Champ allowed it to cite</summary><ul style="font-size:12.5px;margin:4px 0 0 18px;padding:0">' + p.laws.national.concat(p.laws.international).map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul></details>' : '') +
        '<div' + rtl + '><label class="pol-lbl">Purpose (the opening paragraph)<textarea id="pePu" rows="3" maxlength="1500">' + esc(p.purpose || '') + '</textarea></label>' +
        '<label class="pol-lbl">Definitions <small class="muted">one per line: Term: meaning</small><textarea id="peDf" rows="' + Math.min(10, (p.defs || []).length + 2) + '">' + esc((p.defs || []).map(function (d) { return d.term + ': ' + d.meaning; }).join('\n')) + '</textarea></label>' +
        (p.sections || []).map(function (s, i) { return '<div class="pol-sec"><div class="pol-n">' + (i + 1) + '</div><div style="flex:1"><input data-psh="' + i + '" maxlength="160" value="' + esc(s.h) + '"><textarea data-psc="' + i + '" rows="' + Math.min(14, s.clauses.length * 2 + 1) + '" title="One clause per paragraph (a blank line between clauses)">' + esc(s.clauses.join('\n\n')) + '</textarea></div></div>'; }).join('') + '</div>' +
        '<div class="row" style="gap:8px;flex-wrap:wrap;margin-top:12px;justify-content:space-between"><div class="row" style="gap:8px"><button class="btn" type="button" id="peDel">Delete</button>' + (p.status === 'Approved' ? '<button class="btn" type="button" id="peEv" title="Add it to the Evidence column of the governance themes it supports">⚖️ Add to the register</button>' : '') + '</div>' +
        '<div class="row" style="gap:8px"><button class="btn" type="button" id="peWord">Word</button><button class="btn" type="button" id="pePdf">PDF</button><button class="btn btn-gold" type="button" id="peSave">Save</button></div></div></div>');
      var collect = function () {
        var secs = (p.sections || []).map(function (s, i) { return { h: (document.querySelector('[data-psh="' + i + '"]') || {}).value || s.h, clauses: String((document.querySelector('[data-psc="' + i + '"]') || {}).value || '').split(/\n\s*\n/).map(function (t) { return t.replace(/\s*\n\s*/g, ' ').trim(); }).filter(Boolean) }; });
        var defs = String(M.$('#peDf').value || '').split('\n').map(function (l) { var i = l.indexOf(':'); return i > 0 ? { term: l.slice(0, i).trim(), meaning: l.slice(i + 1).trim() } : null; }).filter(function (d) { return d && d.term && d.meaning; });
        return { status: M.$('#peSt').value, owner: M.$('#peOw').value, approvedBy: M.$('#peAb').value, approvedOn: M.$('#peAo').value, reviewOn: M.$('#peRo').value, purpose: M.$('#pePu').value, defs: defs, sections: secs };
      };
      var persist = function () { var patch = collect(); return (M.esgFlush ? M.esgFlush() : Promise.resolve()).catch(function () {}).then(function () { return api('esgPolicySave', { id: S.id, pid: p.id, patch: patch }); }).then(function (r) { Object.assign(p, patch); applySync(r && r.synced); refresh(); return p; }); };
      M.$('#peSave').onclick = function () { persist().then(function () { M.closeModal(); toast('📜 Saved'); }, failed); };
      M.$('#peWord').onclick = function () { persist().then(word).catch(failed); };
      M.$('#pePdf').onclick = function () { persist().then(pdf).catch(failed); };
      M.$('#peDel').onclick = function () { M.confirmBox('Delete this draft?', esc(p.title) + ' version ' + esc(p.version) + ' is removed from Champ. Files you downloaded are not affected.', 'Delete').then(function (y) { if (!y) return; api('esgPolicyDelete', { id: S.id, pid: p.id }).then(function () { M.closeModal(); refresh(); toast('Deleted'); }, failed); }); };
      if (M.$('#peEv')) M.$('#peEv').onclick = function () { persist().then(function () { var lib = (S.d.library || []).find(function (x) { return x.id === p.type; }) || { themes: [] }; if (S.onEvidence) S.onEvidence(lib.themes, p.title + ' (v' + p.version + (p.approvedOn ? ', approved ' + day(p.approvedOn) : '') + ')'); M.closeModal(); toast('⚖️ Added to the evidence of ' + lib.themes.length + ' governance theme' + (lib.themes.length === 1 ? '' : 's')); }, failed); };
    }).catch(failed);
  }

  /* ---------- 📄 Word ---------- */
  function word(p) {
    return libsDocx().then(function () {
      var X = window.docx, rtl = !!RTL[p.lang], F = 'Arial', P = parts(p), kids = [];
      var run = function (t, o) { return new X.TextRun(Object.assign({ text: String(t == null ? '' : t), font: F, size: 22, rightToLeft: rtl }, o || {})); };
      var para = function (t, o, ro) { return new X.Paragraph(Object.assign({ children: [run(t, ro)], bidirectional: rtl, spacing: { after: 120, line: 300 } }, o || {})); };
      var cell = function (t, head) { return new X.TableCell({ children: [para(t, { spacing: { after: 40 } }, head ? { bold: true, size: 20 } : { size: 20 })], shading: head ? { fill: 'EEF1F5' } : undefined, margins: { top: 60, bottom: 60, left: 100, right: 100 } }); };
      var table = function (rows, w) { return new X.Table({ width: { size: 100, type: X.WidthType.PERCENTAGE }, columnWidths: w, rows: rows.map(function (r) { return new X.TableRow({ children: [cell(r[0], true), cell(r[1])] }); }) }); };
      kids.push(para(p.org || '', { spacing: { after: 60 } }, { size: 22, color: '555555' }));
      kids.push(para(p.title, { heading: X.HeadingLevel.TITLE, spacing: { after: 240 } }, { size: 40, bold: true, color: '0B2A5B' }));
      if (p.status !== 'Approved') kids.push(para(DRAFT_NOTE, { spacing: { after: 200 } }, { size: 18, bold: true, color: 'B91C1C' }));
      kids.push(table(control(p), [2800, 6200]));
      if (p.purpose) kids.push(para(p.purpose, { spacing: { before: 240, after: 200 } }));
      P.forEach(function (s, i) {
        kids.push(para((i + 1) + '.  ' + s.h, { heading: X.HeadingLevel.HEADING_1, spacing: { before: 280, after: 120 }, keepNext: true }, { size: 26, bold: true, color: '0B2A5B' }));
        s.clauses.forEach(function (c, j) { kids.push(new X.Paragraph({ children: [run((i + 1) + '.' + (j + 1) + '\t'), run(c)], bidirectional: rtl, tabStops: [{ type: X.TabStopType.LEFT, position: 720 }], indent: { left: 720, hanging: 720 }, spacing: { after: 120, line: 300 } })); });
        if (s.defs) kids.push(table(s.defs.map(function (d) { return [d.term, d.meaning]; }), [2600, 6400]));
      });
      var foot = new X.Footer({ children: [new X.Paragraph({ bidirectional: rtl, children: [run((p.org ? p.org + ' · ' : '') + p.title + ' · Version ' + p.version + (p.status !== 'Approved' ? ' · DRAFT' : '') + ' · Page ', { size: 16, color: '777777' }), new X.TextRun({ children: [X.PageNumber.CURRENT], font: F, size: 16, color: '777777' })] })] });
      var doc = new X.Document({ creator: p.org || 'Company', title: p.title, styles: { default: { document: { run: { font: F, size: 22 } } } }, sections: [{ properties: { page: { margin: { top: 1300, bottom: 1300, left: 1300, right: 1300 } } }, footers: { default: foot }, children: kids }] });
      return X.Packer.toBlob(doc).then(function (b) { save(b, fileOf(p, 'docx')); toast('📄 Word file downloaded'); });
    });
  }

  /* ---------- 📕 PDF: drawn directly for Latin-script languages; others open the print view (Save as PDF) ---------- */
  function htmlOf(p) {
    var rtl = RTL[p.lang], P = parts(p);
    return '<!doctype html><html lang="' + esc(p.lang || 'en') + '"' + (rtl ? ' dir="rtl"' : '') + '><head><meta charset="utf-8"><title>' + esc(p.title) + '</title><style>body{font-family:Arial,"Noto Sans",sans-serif;color:#1f2937;max-width:760px;margin:28px auto;padding:0 20px;font-size:11pt;line-height:1.5}h1{color:#0b2a5b;font-size:22pt;margin:0 0 14px}h2{color:#0b2a5b;font-size:13pt;margin:20px 0 8px;break-after:avoid}.org{color:#555}.warn{color:#b91c1c;font-weight:700;font-size:9.5pt}table{border-collapse:collapse;width:100%;margin:8px 0}td{border:1px solid #d1d5db;padding:5px 8px;vertical-align:top;font-size:10pt}td:first-child{background:#eef1f5;font-weight:700;width:32%}.cl{display:flex;gap:10px;margin:0 0 6px}.cl b{flex:0 0 42px;font-weight:400}@page{margin:22mm}</style></head><body>' +
      '<div class="org">' + esc(p.org || '') + '</div><h1>' + esc(p.title) + '</h1>' + (p.status !== 'Approved' ? '<p class="warn">' + esc(DRAFT_NOTE) + '</p>' : '') +
      '<table>' + control(p).map(function (r) { return '<tr><td>' + esc(r[0]) + '</td><td>' + esc(r[1]) + '</td></tr>'; }).join('') + '</table>' + (p.purpose ? '<p>' + esc(p.purpose) + '</p>' : '') +
      P.map(function (s, i) { return '<h2>' + (i + 1) + '. ' + esc(s.h) + '</h2>' + s.clauses.map(function (c, j) { return '<div class="cl"><b>' + (i + 1) + '.' + (j + 1) + '</b><span>' + esc(c) + '</span></div>'; }).join('') + (s.defs ? '<table>' + s.defs.map(function (d) { return '<tr><td>' + esc(d.term) + '</td><td>' + esc(d.meaning) + '</td></tr>'; }).join('') + '</table>' : ''); }).join('') + '</body></html>';
  }
  function pdf(p) {
    if (!LATIN[p.lang || 'en']) { var w = window.open('', '_blank'); if (!w) { toast('Allow pop-ups for this site to open the print view', true); return Promise.resolve(); } w.document.write(htmlOf(p)); w.document.close(); setTimeout(function () { w.focus(); w.print(); }, 500); toast('Choose "Save as PDF" in the print window'); return Promise.resolve(); }
    return libsPdf().then(function () {
      var J = new window.jspdf.jsPDF({ unit: 'pt', format: 'a4' }), W = J.internal.pageSize.getWidth(), H = J.internal.pageSize.getHeight(), m = 56, y = m, P = parts(p), lh = 14.5;
      var room = function (h) { if (y + h > H - m) { J.addPage(); y = m; } };
      var text = function (t, o) { o = o || {}; J.setFont('helvetica', o.bold ? 'bold' : 'normal'); J.setFontSize(o.size || 10.5); J.setTextColor.apply(J, o.color || [31, 41, 55]); var x = o.x || m, L = J.splitTextToSize(String(t), (o.w || (W - 2 * m)) - (x - m)); L.forEach(function (l) { room(lh); J.text(l, x, y); y += o.lh || lh; }); };
      text(p.org || '', { color: [85, 85, 85] }); y += 4; text(p.title, { bold: true, size: 20, color: [11, 42, 91], lh: 24 }); y += 6;
      if (p.status !== 'Approved') { text(DRAFT_NOTE, { bold: true, size: 9, color: [185, 28, 28], lh: 12 }); y += 6; }
      J.autoTable({ startY: y, body: control(p), theme: 'grid', styles: { font: 'helvetica', fontSize: 9.5, cellPadding: 4, textColor: [31, 41, 55], lineColor: [209, 213, 219] }, columnStyles: { 0: { fontStyle: 'bold', fillColor: [238, 241, 245], cellWidth: 140 } }, margin: { left: m, right: m } });
      y = J.lastAutoTable.finalY + 16; if (p.purpose) { text(p.purpose); y += 6; }
      P.forEach(function (s, i) { room(40); y += 8; text((i + 1) + '.  ' + s.h, { bold: true, size: 12.5, color: [11, 42, 91], lh: 17 }); y += 2;
        s.clauses.forEach(function (c, j) { var L = J.splitTextToSize(String(c), W - 2 * m - 40); room(lh * Math.min(L.length, 3)); J.setFont('helvetica', 'normal'); J.setFontSize(10.5); J.setTextColor(31, 41, 55); J.text((i + 1) + '.' + (j + 1), m, y); L.forEach(function (l, k) { if (k) room(lh); J.text(l, m + 40, y); y += lh; }); y += 4; });
        if (s.defs) { J.autoTable({ startY: y, body: s.defs.map(function (d) { return [d.term, d.meaning]; }), theme: 'grid', styles: { font: 'helvetica', fontSize: 9.5, cellPadding: 4, textColor: [31, 41, 55], lineColor: [209, 213, 219] }, columnStyles: { 0: { fontStyle: 'bold', fillColor: [238, 241, 245], cellWidth: 130 } }, margin: { left: m + 40, right: m } }); y = J.lastAutoTable.finalY + 10; } });
      var n = J.getNumberOfPages(); for (var i = 1; i <= n; i++) { J.setPage(i); J.setFont('helvetica', 'normal'); J.setFontSize(8); J.setTextColor(119, 119, 119); J.text((p.org ? p.org + ' · ' : '') + p.title + ' · Version ' + p.version + (p.status !== 'Approved' ? ' · DRAFT' : '') + ' · Page ' + i + ' of ' + n, m, H - 28); }
      J.setProperties({ title: p.title, author: p.org || '', creator: '' });
      save(J.output('blob'), fileOf(p, 'pdf')); toast('📕 PDF downloaded');
    });
  }

  M.policies = { box: box, wire: function (id, ent, onEvidence) { if (S.id !== id) { S.d = null; S.busy = {}; } S.id = id; S.ent = ent; S.onEvidence = onEvidence; S.lang = (window.ChampI18n && window.ChampI18n.get && window.ChampI18n.get()) || S.lang || 'en'; if (S.d) draw(); refresh(); }, _parts: parts, _html: htmlOf };
})();
