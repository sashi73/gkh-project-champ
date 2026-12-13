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
  // 👔 common choices for who owns a policy and who approves it; any other name or role can still be typed
  var OWNERS = ['Company Secretary', 'Chief Executive Officer (CEO)', 'Chief Financial Officer (CFO)', 'Chief Operating Officer (COO)', 'Chief Sustainability Officer (CSO)', 'Head of Human Resources', 'Head of Legal / General Counsel', 'Compliance Officer', 'Risk Manager', 'Health and Safety Manager', 'Data Protection Officer', 'Head of Procurement', 'Head of IT / Information Security', 'Sustainability Manager'];
  var APPROVERS = ['Board of Directors', 'Board Audit and Risk Committee', 'Board Sustainability Committee', 'Board Nomination and Remuneration Committee', 'Chairman of the Board', 'Chief Executive Officer (CEO)', 'Managing Director', 'Executive Committee', 'Management Committee', 'Company Secretary', 'Owner / Sole Director'];
  var ROLELISTS = '<datalist id="polOwners">' + OWNERS.map(function (x) { return '<option value="' + x + '">'; }).join('') + '</datalist><datalist id="polApprovers">' + APPROVERS.map(function (x) { return '<option value="' + x + '">'; }).join('') + '</datalist>';
  var STATUS = ['Draft', 'Under legal review', 'Approved', 'Superseded'];
  function load(src, test) { return test() ? Promise.resolve() : new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = function () { rej(new Error('Could not load ' + src.split('?')[0] + '. Check the connection and try again.')); }; document.head.appendChild(s); }); }
  var libsDocx = function () { return load('vendor/docx.iife.js?v=951', function () { return !!window.docx; }); };
  var libsPdf = function () { return load('vendor/jspdf.umd.min.js?v=252', function () { return !!window.jspdf; }).then(function () { return load('vendor/jspdf.plugin.autotable.min.js?v=384', function () { return !!(window.jspdf && window.jspdf.jsPDF.API.autoTable); }); }); };
  var day = function (d) { if (!d) return ''; var x = new Date(d + 'T00:00:00'); return isNaN(x) ? d : x.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); };
  var fileOf = function (p, ext) { return (String(p.org || 'Company').replace(/[^\w\- ]+/g, '').trim() + ' ' + shortTitle(p) + ' v' + p.version).replace(/\s+/g, '-') + '.' + ext; };
  var save = function (blob, name) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000); };

  // the document as numbered parts: definitions go into the Definitions section (or after Scope when there is none)
  function parts(p) {
    var S0 = (p.sections || []).map(function (s) { return { h: s.h, clauses: s.clauses.slice(), defs: null }; }), defs = p.defs || [];
    if (defs.length) { var di = S0.findIndex(function (s) { return /defin|takrif|definici|définit|begriff/i.test(s.h); });
      if (di < 0) { var si = S0.findIndex(function (s) { return /scope|skop|ruang|alcance|champ|geltung/i.test(s.h); }); di = si >= 0 ? si + 1 : Math.min(2, S0.length); S0.splice(di, 0, { h: 'Definitions', clauses: ['In this Policy, the following terms have the meanings set out below.'], defs: null }); }
      S0[di].defs = defs; }
    return S0;
  }
  var control = function (p) { return [['Organisation', p.org || '']].concat(regOf() ? [['Registration No.', regOf().replace(/^registration no\.?\s*/i, '')]] : []).concat([ ['Policy owner', p.owner || '[Role responsible for this Policy]'], ['Version', p.version], ['Status', p.status], ['Approved by', p.approvedBy || '[Board of Directors]'], ['Date approved', p.approvedOn ? day(p.approvedOn) : '[Date]'], ['Next review', p.reviewOn ? day(p.reviewOn) : '[Date, at least every two years]']]); };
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
      summary + '<div class="row" style="justify-content:flex-end;margin-top:10px"><button type="button" class="btn btn-sm btn-gold" id="polImport" title="Bring in the organisation\'s existing policies at once: each is matched, rated against good practice and can be improved">⬆ Import our policies</button></div>' + '<div class="table-wrap" style="margin-top:10px"><table class="tbl pol-tbl"><thead><tr><th>Policy</th><th style="width:15%">Your data says</th><th style="width:22%">Champ\'s draft</th><th style="width:30%"></th></tr></thead><tbody>' +
      (shown.length ? '' : '<tr><td colspan="4" class="muted">None in this group.</td></tr>') + shown.map(function (p) { var L = latest[p.id], r = REC[d.onRecord[p.id] || ''] || REC[''], busy = S.busy[p.id];
        return '<tr' + (p.tier === 'optional' ? ' class="pol-opt"' : '') + '><td><b>' + esc(p.title) + '</b> <span class="pol-nh" data-note-fld="pol_' + esc(p.id) + '" data-note-name="' + esc(p.title) + '"></span><span class="pol-tier pol-t-' + esc(p.tier || 'good') + '">' + esc(p.label || '') + '</span><br><small class="muted">' + esc(p.covers) + '</small>' + (p.note ? '<br><small class="pol-note">⚖️ ' + esc(p.note) + '</small>' : '') + '</td><td><span class="pol-pill ' + r[1] + '">' + r[0] + '</span></td>' +
          '<td>' + (L ? '<span class="pol-pill ' + (L.status === 'Approved' ? 'pol-ok' : 'pol-dr') + '">' + esc(L.status) + '</span> v' + esc(L.version) + '<br><small class="muted">' + (L.source === 'uploaded' ? '⬆ Uploaded' + (L.file ? ': ' + esc(L.file) : '') + '<br>' : '') + esc(new Date(L.at).toLocaleDateString('en-GB')) + ' · ' + (L.words || 0).toLocaleString() + ' words' + (L.lang && L.lang !== 'en' ? ' · ' + esc(L.lang) : '') + '</small>' : '<small class="muted">None yet</small>') + '</td>' +
          '<td class="pol-act">' + (busy ? '<span class="muted">' + (busy === 'review' ? '🔎 Reviewing… about a minute' : busy === 'up' ? '⬆ Reading the file…' : busy === 'amend' ? '✨ Amending… about a minute' : '✨ Writing… about a minute') + '</span>' : '<button type="button" class="btn btn-sm' + (!L && d.onRecord[p.id] !== 'yes' ? ' btn-gold' : '') + '" data-polw="' + p.id + '">' + (L ? '✨ New version' : '✨ Write it') + '</button>') +
          (busy ? '' : ' <button type="button" class="btn btn-sm" data-polup="' + p.id + '" title="Upload the organisation\'s own policy (PDF, Word or text): Champ keeps its wording and reviews it against good practice">⬆ Upload ours</button>') + (L && !busy ? ' <button type="button" class="btn btn-sm' + (L.score != null ? ' pol-scb ' + (L.score >= 80 ? 'pol-sc-ok' : L.score >= 60 ? 'pol-sc-mid' : 'pol-sc-low') : '') + '" data-polrv="' + esc(L.id) + '" data-has="' + (L.score != null ? 1 : '') + '">' + (L.score != null ? '🔎 Good practice ' + L.score + '/100' : '🔎 Review') + '</button>' : '') +
          (L && !busy ? ' <button type="button" class="btn btn-sm" data-polimp="' + esc(L.id) + '" title="Champ reviews it against good practice (if not done yet) and writes an improved draft version with every gap added; your wording is kept">✨ Improve</button>' : '') + (L ? ' <button type="button" class="btn btn-sm" data-polo="' + esc(L.id) + '">Open</button> <button type="button" class="btn btn-sm" data-polword="' + esc(L.id) + '">Word</button> <button type="button" class="btn btn-sm" data-polpdf="' + esc(L.id) + '">PDF</button>' : '') + '</td></tr>'; }).join('') +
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
    var pi = document.getElementById('polImport'); if (pi) pi.onclick = importMany;
    el.querySelectorAll('[data-polimp]').forEach(function (b) { b.onclick = function () { improveOne(b.getAttribute('data-polimp')); }; });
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
      '<div class="pol-meta"><label>Version<input id="puV" maxlength="12" placeholder="e.g. 2.1"></label><label class="cr-chk" style="align-self:end"><input type="checkbox" id="puA"> Approved and in force</label><label>Date approved<input type="date" id="puD" max="' + today + '"></label><label>Approved by<input id="puB" list="polApprovers" autocomplete="off" maxlength="120" placeholder="e.g. Board of Directors">' + ROLELISTS + '</label></div>' +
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
  function reviewOne(pid, type, then) {
    var id = S.id; type = type || String(pid || '').split('-')[0]; S.busy[type] = 'review'; draw();
    M.esgBg({ mode: 'esgPolicyReview', esg: id, pid: pid }, function (r) { delete S.busy[type]; if (S.id !== id) return; refresh(); getP(pid).then(function (p) { if (then) then(p, r.review); else showReview(p, r.review); }).catch(failed); },
      function (e) { delete S.busy[type]; draw(); failed(e); });
  }
  // ✨ amended with the ticked gaps: a new draft version, every other word kept; the changes are listed when it opens
  function amendOne(p, gaps) {
    var id = S.id, type = p.type; S.busy[type] = 'amend'; draw();
    M.esgBg({ mode: 'esgPolicyAmend', esg: id, pid: p.id, gaps: gaps }, function (r) { delete S.busy[type]; if (S.id !== id) return; refresh(); toast('✨ ' + r.policy.title + ' v' + r.policy.version + ' drafted with ' + r.changes.length + ' change' + (r.changes.length === 1 ? '' : 's')); open(r.policy.id); },
      function (e) { delete S.busy[type]; draw(); failed(e); });
  }
  // ✨ improve in one press: the good-practice review (done first if there is none), then a new draft with every gap added
  function improveOne(pid) {
    var go = function (p, R) { var g = ((R || p.review || {}).gaps) || []; if (!g.length) { toast('✓ ' + p.title + ' already meets good practice: nothing to add'); return showReview(p, R || p.review); } amendOne(p, g); };
    getP(pid).then(function (p) { if (p.review && p.review.gaps) go(p, p.review); else reviewOne(pid, p.type, go); }).catch(failed);
  }
  // ⬆ the organisation's existing policies brought in together: each file matched to a policy in the library by its title, checked, then uploaded and reviewed
  function guessType(name, text) { var lib = S.d.library || [], hay = (String(name).replace(/\.[a-z0-9]+$/i, '') + ' ' + String(text || '').slice(0, 400)).toLowerCase().replace(/[^a-z0-9 ]+/g, ' '), best = null, bs = 0;
    var STOP = { policy: 1, and: 1, the: 1, of: 1, management: 1, iso: 1, our: 1 };
    lib.forEach(function (x) { var w = x.title.toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(function (t) { return t.length > 2 && !STOP[t]; }); if (!w.length) return;
      var sc = w.filter(function (t) { return hay.indexOf(t) >= 0; }).length / w.length; if (sc > bs) { bs = sc; best = x.id; } });
    return bs >= 0.5 ? best : ''; }
  function importMany() {
    M.modal('<h2>⬆ Import our policies</h2><p class="muted" style="margin:4px 0 10px">Choose the organisation\'s existing policies (several at once). Champ matches each to a policy in the library by its title, keeps the wording as it is, rates it against good practice, and offers ✨ Improve on each.</p>' +
      '<label class="full">Policies (PDF with text, Word .docx or text)<input type="file" id="pmF" multiple accept=".pdf,.docx,.txt,.md,.html,.htm"></label><div id="pmList" style="margin-top:10px"></div>' +
      '<label class="cr-chk" style="margin-top:8px"><input type="checkbox" id="pmA"> These are approved and in force</label>' +
      '<div class="actions" style="justify-content:flex-end"><button class="btn" data-close type="button">Cancel</button><button class="btn btn-gold" id="pmGo" type="button" disabled>Import and review</button></div>');
    var rows = [], lib = (S.d.library || []).slice().sort(function (a, b) { return a.title.localeCompare(b.title); });
    var drawList = function () { M.$('#pmList').innerHTML = rows.length ? '<table class="tbl"><thead><tr><th>File</th><th>Which policy is it?</th></tr></thead><tbody>' + rows.map(function (r, i) { return '<tr><td>' + esc(r.f.name) + (r.reading ? ' <small class="muted">reading…</small>' : '') + '</td><td><select data-pmt="' + i + '"><option value="">Skip this file</option>' + lib.map(function (x) { return '<option value="' + x.id + '"' + (x.id === r.type ? ' selected' : '') + '>' + esc(x.title) + '</option>'; }).join('') + '</select></td></tr>'; }).join('') + '</tbody></table>' : '';
      M.$('#pmGo').disabled = !rows.some(function (r) { return r.type && !r.reading; });
      document.querySelectorAll('[data-pmt]').forEach(function (sl) { sl.onchange = function () { rows[+sl.getAttribute('data-pmt')].type = sl.value; drawList(); }; }); };
    M.$('#pmF').onchange = function () { rows = Array.prototype.slice.call(this.files || []).slice(0, 30).map(function (f) { return { f: f, type: guessType(f.name), reading: true }; }); drawList();
      rows.forEach(function (r) { (M.fileText ? M.fileText(r.f) : Promise.reject(new Error('no reader'))).then(function (x) { r.text = (x && x.text) || ''; if (!r.type) r.type = guessType(r.f.name, r.text); }).catch(function () { r.text = ''; }).then(function () { r.reading = false; drawList(); }); }); };
    M.$('#pmGo').onclick = function () { var ok = M.$('#pmA').checked, id = S.id, todo = rows.filter(function (r) { return r.type && r.text; }); if (!todo.length) return toast('Nothing readable to import', true); M.closeModal();
      todo.forEach(function (r) { S.busy[r.type] = 'up'; }); draw();
      todo.reduce(function (pr, r) { return pr.then(function () { return api('esgPolicyUpload', { id: id, type: r.type, text: r.text, file: r.f.name, version: '', status: ok ? 'Approved' : 'Draft', approvedOn: '', approvedBy: '' })
        .then(function (x) { delete S.busy[r.type]; applySync(x.synced); r.pid = x.policy.id; }).catch(function (e) { delete S.busy[r.type]; toast(r.f.name + ': ' + e.message, true); }); }); }, Promise.resolve())
        .then(function () { return refresh(); }).then(function () { var done = todo.filter(function (r) { return r.pid; }); toast('⬆ ' + done.length + ' polic' + (done.length === 1 ? 'y' : 'ies') + ' imported: Champ is rating each against good practice');
          done.reduce(function (pr, r) { return pr.then(function () { return new Promise(function (res) { reviewOne(r.pid, r.type, function () { res(); }); setTimeout(res, 150000); }); }); }, Promise.resolve()).then(function () { refresh(); }); });
    };
  }
  function changesHtml(p) {
    var C = p.changes || []; if (!C.length) return '';
    var K = { added: ['pol-ok', 'Added'], amended: ['pol-part', 'Amended'], section: ['pol-unk', 'New section'] };
    return '<details class="pol-chg" open><summary>✨ ' + C.length + ' change' + (C.length === 1 ? '' : 's') + ' from version ' + esc((p.amendedFrom || {}).version || '') + ', from the good-practice review</summary>' +
      C.map(function (c) { var k = K[c.kind] || K.added; return '<div class="pol-chg-r"><span class="pol-pill ' + k[0] + '">' + k[1] + '</span> <b>' + esc(c.where) + '</b>' + (c.gap ? ' <small class="muted">(' + esc(c.gap) + ')</small>' : '') + (c.kind !== 'section' ? '<p>' + esc(c.text) + '</p>' : '') + (c.was ? '<p class="pol-chg-was">Was: ' + esc(c.was) + '</p>' : '') + '</div>'; }).join('') + '</details>';
  }
  function showReview(p, R) {
    if (!R) return toast('No review yet', true);
    var cls = R.score >= 80 ? 'pol-sc-ok' : R.score >= 60 ? 'pol-sc-mid' : 'pol-sc-low', SEV = { High: 'pol-no', Medium: 'pol-part', Low: 'pol-unk' };
    M.modal('<div class="pol-rv"><div class="row" style="gap:14px;align-items:center"><div class="pol-rv-sc ' + cls + '"><b>' + R.score + '</b><small>/100</small></div><div style="flex:1"><h2 style="margin:0">🔎 ' + esc(p.title) + ' v' + esc(p.version) + '</h2><p class="muted" style="margin:2px 0 0;font-size:13px">Reviewed against good practice' + (p.source === 'uploaded' ? ' · your uploaded policy' + (p.file ? ' (' + esc(p.file) + ')' : '') : ' · Champ\'s draft') + ' · ' + esc(new Date(R.at).toLocaleDateString('en-GB')) + '</p></div></div>' +
      (R.verdict ? '<p style="margin:12px 0 6px">' + esc(R.verdict) + '</p>' : '') +
      (R.strengths.length ? '<h3 class="pol-rv-h">What it does well</h3><ul class="pol-rv-ok">' + R.strengths.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') +
      (R.gaps.length ? '<h3 class="pol-rv-h">What to add or strengthen</h3>' + R.gaps.map(function (g, i) { return '<div class="pol-rv-gap"><div class="row" style="gap:8px"><input type="checkbox" class="pol-rv-tick" data-rvtick="' + i + '" checked aria-label="Use this gap when amending"><span class="pol-pill ' + (SEV[g.severity] || 'pol-unk') + '">' + esc(g.severity) + '</span><b>' + esc(g.item) + '</b></div>' + (g.why ? '<p class="muted" style="margin:4px 0">' + esc(g.why) + '</p>' : '') + (g.suggest ? '<details><summary>Suggested clause</summary><p class="pol-rv-cl">' + esc(g.suggest) + '</p><button type="button" class="btn btn-sm" data-rvadd="' + i + '">＋ Add to the policy</button></details>' : '') + '</div>'; }).join('') : '<p>No gaps found.</p>') +
      (R.laws.length ? '<h3 class="pol-rv-h">Laws it should mention</h3><ul>' + R.laws.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') +
      (R.reviewBy ? '<p class="muted" style="font-size:13px">Next review: ' + esc(R.reviewBy) + '</p>' : '') +
      '<p class="muted" style="font-size:12px">Champ\'s review is a starting point, not legal advice: have changes checked by a qualified legal adviser before the board approves them.</p></div>' +
      '<div class="actions" style="justify-content:flex-end;flex-wrap:wrap"><button class="btn" data-close type="button">Close</button><button class="btn" id="rvAgain" type="button">🔎 Review again</button><button class="btn" id="rvOpen" type="button">Open the policy</button>' + (R.gaps.length ? '<button class="btn btn-gold" id="rvAmend" type="button" title="Champ adds the ticked gaps to the policy as a new draft version; the rest of your wording stays as it is">✨ Amend the policy (<span id="rvN">' + R.gaps.length + '</span>)</button>' : '') + '</div>');
    M.$('#rvOpen').onclick = function () { M.closeModal(); open(p.id); };
    M.$('#rvAgain').onclick = function () { M.closeModal(); reviewOne(p.id, p.type); };
    var ticks = function () { return Array.prototype.map.call(document.querySelectorAll('[data-rvtick]:checked'), function (x) { return +x.getAttribute('data-rvtick'); }); };
    document.querySelectorAll('[data-rvtick]').forEach(function (x) { x.onchange = function () { var n = ticks().length, b = M.$('#rvAmend'); if (b) { M.$('#rvN').textContent = n; b.disabled = !n; } }; });
    if (M.$('#rvAmend')) M.$('#rvAmend').onclick = function () { var g = ticks(); if (!g.length) return toast('Tick at least one gap', true); M.closeModal(); amendOne(p, g); };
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
      M.modal('<div class="pol-ed"><h3 style="margin:0 0 2px">📜 ' + esc(shortTitle(p)) + '</h3><p class="muted" style="margin:0 0 10px;font-size:13px">' + esc(p.org) + ' · version ' + esc(p.version) + ' · written ' + esc(new Date(p.at).toLocaleString('en-GB')) + (p.editedBy ? ' · last edited by ' + esc(p.editedBy) : '') + '</p>' +
        ROLELISTS + '<div class="pol-meta"><label>Status<select id="peSt">' + STATUS.map(function (s) { return '<option' + (s === p.status ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></label><label>Policy owner<input id="peOw" list="polOwners" autocomplete="off" maxlength="120" value="' + esc(p.owner || '') + '" placeholder="e.g. Company Secretary"></label><label>Approved by<input id="peAb" list="polApprovers" autocomplete="off" maxlength="120" value="' + esc(p.approvedBy || '') + '" placeholder="e.g. Board of Directors"></label><label>Date approved<input id="peAo" type="date" value="' + esc(p.approvedOn || '') + '"></label><label>Next review<input id="peRo" type="date" value="' + esc(p.reviewOn || '') + '"></label></div>' +
        (p.status !== 'Approved' ? '<p class="pol-warn">' + esc(DRAFT_NOTE) + '</p>' : '') + changesHtml(p) +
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
  // 🎨 the policy documents in the organisation's own look: its logo, and the colours of its report style (or a neutral navy)
  var hexRgb = function (h) { h = String(h || '').replace('#', ''); if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join(''); var n = parseInt(h, 16); return /^[0-9a-f]{6}$/i.test(h) ? [n >> 16 & 255, n >> 8 & 255, n & 255] : null; };
  var lumOf = function (c) { return (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255; };
  var mixRgb = function (a, b, t) { return [0, 1, 2].map(function (i) { return Math.round(a[i] * (1 - t) + b[i] * t); }); };
  var toHex = function (c) { return c.map(function (x) { return ('0' + x.toString(16)).slice(-2); }).join('').toUpperCase(); };
  function brandOf() {
    var e = S.ent || {}, v = ((((e.brand || {}).mag) || {}).vars) || {}, cand = [hexRgb(v.ink), hexRgb(v.a1), hexRgb(v.a2)].filter(function (c) { return c && lumOf(c) < 0.33; });
    var ink = cand[0] || [11, 42, 91], acc = [hexRgb(v.a1), hexRgb(v.a2), hexRgb(v.a3)].filter(function (c) { return c && lumOf(c) >= 0.2 && lumOf(c) <= 0.8 && c.join() !== ink.join(); })[0] || [196, 154, 74];
    var B = { ink: ink, acc: acc, tint: mixRgb(ink, [255, 255, 255], 0.9), logo: null };
    return (M.esg && M.esg.logoOf ? M.esg.logoOf(e) : Promise.resolve(null)).then(function (u) { if (!u) return B;
      return new Promise(function (res) { var im = new Image(); im.onload = function () { try { var k = Math.min(1, 600 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k)); var g2 = c.getContext('2d'); g2.drawImage(im, 0, 0, c.width, c.height); B.logo = { png: c.toDataURL('image/png'), w: c.width, h: c.height }; try { var D = g2.getImageData(0, 0, c.width, c.height).data, L = 0, N = 0, T = 0; for (var q = 0; q < D.length; q += 16) { if (D[q + 3] > 40) { L += (0.2126 * D[q] + 0.7152 * D[q + 1] + 0.0722 * D[q + 2]) / 255; N++; } else T++; } B.logo.light = N > 0 && L / N > 0.62; B.logo.clear = T > N * 0.15; } catch (x) {} try { var c3 = document.createElement('canvas'); c3.width = c.width; c3.height = c.height; var g3 = c3.getContext('2d'); g3.drawImage(c, 0, 0); var Q = g3.getImageData(0, 0, c3.width, c3.height), d3 = Q.data; for (var q3 = 0; q3 < d3.length; q3 += 4) { if (d3[q3 + 3] < 10) continue; var mx = Math.max(d3[q3], d3[q3 + 1], d3[q3 + 2]) / 255, mn = Math.min(d3[q3], d3[q3 + 1], d3[q3 + 2]) / 255; if ((mx + mn) / 2 < 0.3) { d3[q3] = d3[q3 + 1] = d3[q3 + 2] = 255; } } g3.putImageData(Q, 0, 0); B.logo.dark = c3.toDataURL('image/png'); } catch (x) {}   /* for the dark banner: the dark lettering turned white, the colours kept, so the logo sits on the blue with no box */   /* a light logo (white lettering) sits straight on the dark banner; a dark one on a white panel */ } catch (x) { /* no logo */ } res(B); }; im.onerror = function () { res(B); }; im.src = u; }); }).catch(function () { return B; });
  }
  // the policy's own name (the company and its number are shown separately, in small type) and the registration number
  var shortTitle = function (p) { var x = String(p.title || '').replace(/\s*\((?:company\s+)?(?:registration|reg\.?|company)\s*(?:no\.?|number)?[^)]*\)/ig, '').trim(), first = String(p.org || '').trim().toLowerCase().split(/\s+/)[0] || '', m = x.match(/^(.*?)\s+[\u2014\u2013-]\s+(.+)$/) || x.match(/^(.*?)\s*[:|]\s+(.+)$/); if (m && first && m[2].toLowerCase().indexOf(first) >= 0) x = m[1]; return x.trim() || p.title; };
  var regOf = function () { var r = String(((S.ent || {}).org || {}).reg || '').trim(); return r ? (/^(reg|company|registration)/i.test(r) ? r : 'Registration No. ' + r) : ''; };
  var subline = function (p) { return 'Version ' + p.version + ' · ' + (p.status === 'Approved' && p.approvedOn ? 'Approved ' + day(p.approvedOn) : p.status); };   // approved once, with its date
  var signRows = function (p) { return [['Approved by', p.approvedBy || '', '', p.approvedOn ? day(p.approvedOn) : ''], ['Policy owner', p.owner || '', '', '']]; };
  var UNCTRL = 'Uncontrolled when printed: check the current version before relying on it.';

  function word(p) {
    return Promise.all([libsDocx(), brandOf()]).then(function (z) {
      var X = window.docx, B = z[1], rtl = !!RTL[p.lang], F = 'Arial', P = parts(p), kids = [], INK = toHex(B.ink), ACC = toHex(B.acc), TINT = toHex(B.tint), W = 9300;
      var run = function (t, o) { return new X.TextRun(Object.assign({ text: String(t == null ? '' : t), font: F, size: 22, rightToLeft: rtl }, o || {})); };
      var para = function (t, o, ro) { return new X.Paragraph(Object.assign({ children: [run(t, ro)], bidirectional: rtl, spacing: { after: 120, line: 300 } }, o || {})); };
      var NB = { top: { style: X.BorderStyle.NONE, size: 0, color: 'FFFFFF' }, bottom: { style: X.BorderStyle.NONE, size: 0, color: 'FFFFFF' }, left: { style: X.BorderStyle.NONE, size: 0, color: 'FFFFFF' }, right: { style: X.BorderStyle.NONE, size: 0, color: 'FFFFFF' } };
      var LB = { top: { style: X.BorderStyle.SINGLE, size: 4, color: 'D7DCE3' }, bottom: { style: X.BorderStyle.SINGLE, size: 4, color: 'D7DCE3' }, left: { style: X.BorderStyle.SINGLE, size: 4, color: 'D7DCE3' }, right: { style: X.BorderStyle.SINGLE, size: 4, color: 'D7DCE3' } };
      var cell = function (kids2, w, o) { o = o || {}; return new X.TableCell({ children: kids2, width: { size: w, type: X.WidthType.DXA }, borders: o.b || LB, shading: o.fill ? { type: X.ShadingType.CLEAR, color: 'auto', fill: o.fill } : undefined, margins: { top: o.pad || 80, bottom: o.pad || 80, left: 140, right: 140 } }); };
      var u8 = function (d) { var b = atob(d.split(',')[1]), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
      // the cover banner
      var ban = [];
      var title = shortTitle(p), reg = regOf(), logoRow = null;
      if (B.logo) { var lh = 34, lw = Math.min(150, Math.round(lh * B.logo.w / B.logo.h)); ban.push(new X.Paragraph({ alignment: X.AlignmentType.RIGHT, children: [new X.ImageRun({ type: 'png', data: u8(B.logo.dark || B.logo.png), transformation: { width: lw, height: Math.round(lw * B.logo.h / B.logo.w) } })], spacing: { after: 200 } })); }
      if (p.org) ban.push(new X.Paragraph({ bidirectional: rtl, spacing: { after: 280 }, children: [run(p.org, { size: 20, bold: true, color: 'FFFFFF' })].concat(reg ? [run('   ' + reg, { size: 15, color: 'CDD6E4' })] : []) }));
      ban.push(para(title, { spacing: { after: 120, line: 260 } }, { size: 46, bold: true, color: 'FFFFFF' }));
      ban.push(para(subline(p), { spacing: { after: 60 } }, { size: 20, color: 'FFFFFF' }));
      kids.push(new X.Table({ width: { size: W, type: X.WidthType.DXA }, columnWidths: [W], rows: (logoRow ? [logoRow] : []).concat([new X.TableRow({ children: [cell(ban, W, { fill: INK, b: NB, pad: 420 })] }), new X.TableRow({ height: { value: 90, rule: X.HeightRule.EXACT }, children: [cell([new X.Paragraph({ children: [] })], W, { fill: ACC, b: NB, pad: 0 })] })]) }));
      if (p.status !== 'Approved') kids.push(para(DRAFT_NOTE, { spacing: { before: 200, after: 120 } }, { size: 18, bold: true, color: 'B91C1C' }));
      kids.push(para('Document control', { spacing: { before: 320, after: 120 }, keepNext: true }, { size: 26, bold: true, color: INK }));
      kids.push(new X.Table({ width: { size: W, type: X.WidthType.DXA }, columnWidths: [2700, W - 2700], rows: control(p).map(function (r) { return new X.TableRow({ children: [cell([para(r[0], { spacing: { after: 0 } }, { size: 19, bold: true, color: INK })], 2700, { fill: TINT }), cell([para(r[1], { spacing: { after: 0 } }, { size: 19 })], W - 2700)] }); }) }));
      kids.push(para(UNCTRL, { spacing: { before: 200 } }, { size: 16, italics: true, color: '6B7280' }));
      // the policy
      var body = [];
      if (p.purpose) body.push(para(p.purpose, { spacing: { after: 240, line: 320 } }));
      P.forEach(function (s, i) {
        body.push(new X.Paragraph({ children: [run((i + 1) + '  ', { size: 26, bold: true, color: ACC }), run(s.h, { size: 26, bold: true, color: INK })], heading: X.HeadingLevel.HEADING_1, bidirectional: rtl, keepNext: true, spacing: { before: 300, after: 120 }, border: { bottom: { style: X.BorderStyle.SINGLE, size: 4, color: 'D7DCE3', space: 4 } } }));
        s.clauses.forEach(function (c, j) { body.push(new X.Paragraph({ children: [run((i + 1) + '.' + (j + 1) + '\t', { bold: true, color: INK }), run(c)], bidirectional: rtl, tabStops: [{ type: X.TabStopType.LEFT, position: 720 }], indent: { left: 720, hanging: 720 }, spacing: { after: 120, line: 300 } })); });
        if (s.defs) body.push(new X.Table({ width: { size: W, type: X.WidthType.DXA }, columnWidths: [2600, W - 2600], rows: s.defs.map(function (d) { return new X.TableRow({ children: [cell([para(d.term, { spacing: { after: 0 } }, { size: 19, bold: true, color: INK })], 2600, { fill: TINT }), cell([para(d.meaning, { spacing: { after: 0 } }, { size: 19 })], W - 2600)] }); }) }));
      });
      body.push(para('Approval and sign-off', { spacing: { before: 400, after: 120 }, keepNext: true }, { size: 26, bold: true, color: INK }));
      var SW = [2000, 2900, 2600, W - 7500], hd = ['Role', 'Name', 'Signature', 'Date'];
      body.push(new X.Table({ width: { size: W, type: X.WidthType.DXA }, columnWidths: SW, rows: [new X.TableRow({ tableHeader: true, children: hd.map(function (h, k) { return cell([para(h, { spacing: { after: 0 } }, { size: 19, bold: true, color: 'FFFFFF' })], SW[k], { fill: INK }); }) })].concat(signRows(p).map(function (r) { return new X.TableRow({ height: { value: 640, rule: X.HeightRule.ATLEAST }, children: r.map(function (t, k) { return cell([para(t, { spacing: { after: 0 } }, { size: 19, bold: !k })], SW[k]); }) }); })) }));
      var small = { size: 16, color: '6B7280' };
      var head = new X.Header({ children: [new X.Paragraph({ bidirectional: rtl, tabStops: [{ type: X.TabStopType.RIGHT, position: W }], border: { bottom: { style: X.BorderStyle.SINGLE, size: 12, color: INK, space: 4 } }, children: [run((p.org ? p.org + ' · ' : '') + shortTitle(p), { size: 16, bold: true, color: INK }), run('\t' + (p.status !== 'Approved' ? 'DRAFT · ' : '') + 'Version ' + p.version, { size: 16, color: p.status !== 'Approved' ? 'B91C1C' : '6B7280', bold: p.status !== 'Approved' })] })] });
      var foot = new X.Footer({ children: [new X.Paragraph({ bidirectional: rtl, tabStops: [{ type: X.TabStopType.RIGHT, position: W }], border: { top: { style: X.BorderStyle.SINGLE, size: 6, color: ACC, space: 4 } }, children: [run(UNCTRL, small), run('\tPage ', small), new X.TextRun({ children: [X.PageNumber.CURRENT], font: F, size: 16, color: '6B7280' }), run(' of ', small), new X.TextRun({ children: [X.PageNumber.TOTAL_PAGES], font: F, size: 16, color: '6B7280' })] })] });
      var page = { margin: { top: 1200, bottom: 1200, left: 1300, right: 1300 } };
      var doc = new X.Document({ creator: p.org || 'Company', title: shortTitle(p), styles: { default: { document: { run: { font: F, size: 22 } } } },
        sections: [{ properties: { page: page }, footers: { default: foot }, children: kids }, { properties: { page: page }, headers: { default: head }, footers: { default: foot }, children: body }] });
      return X.Packer.toBlob(doc).then(function (b) { save(b, fileOf(p, 'docx')); toast('📄 Word file downloaded'); });
    });
  }

  /* ---------- 📕 PDF: drawn directly for Latin-script languages; others open the print view (Save as PDF) ---------- */
  function htmlOf(p) {
    var rtl = RTL[p.lang], P = parts(p);
    return '<!doctype html><html lang="' + esc(p.lang || 'en') + '"' + (rtl ? ' dir="rtl"' : '') + '><head><meta charset="utf-8"><title>' + esc(shortTitle(p)) + '</title><style>body{font-family:Arial,"Noto Sans",sans-serif;color:#1f2937;max-width:760px;margin:28px auto;padding:0 20px;font-size:11pt;line-height:1.5}h1{color:#0b2a5b;font-size:22pt;margin:0 0 14px}h2{color:#0b2a5b;font-size:13pt;margin:20px 0 8px;break-after:avoid}.org{color:#555}.warn{color:#b91c1c;font-weight:700;font-size:9.5pt}table{border-collapse:collapse;width:100%;margin:8px 0}td{border:1px solid #d1d5db;padding:5px 8px;vertical-align:top;font-size:10pt}td:first-child{background:#eef1f5;font-weight:700;width:32%}.cl{display:flex;gap:10px;margin:0 0 6px}.cl b{flex:0 0 42px;font-weight:400}@page{margin:22mm}</style></head><body>' +
      '<div class="org">' + esc(p.org || '') + (regOf() ? ' <small>' + esc(regOf()) + '</small>' : '') + '</div><h1>' + esc(shortTitle(p)) + '</h1>' + (p.status !== 'Approved' ? '<p class="warn">' + esc(DRAFT_NOTE) + '</p>' : '') +
      '<table>' + control(p).map(function (r) { return '<tr><td>' + esc(r[0]) + '</td><td>' + esc(r[1]) + '</td></tr>'; }).join('') + '</table>' + (p.purpose ? '<p>' + esc(p.purpose) + '</p>' : '') +
      P.map(function (s, i) { return '<h2>' + (i + 1) + '. ' + esc(s.h) + '</h2>' + s.clauses.map(function (c, j) { return '<div class="cl"><b>' + (i + 1) + '.' + (j + 1) + '</b><span>' + esc(c) + '</span></div>'; }).join('') + (s.defs ? '<table>' + s.defs.map(function (d) { return '<tr><td>' + esc(d.term) + '</td><td>' + esc(d.meaning) + '</td></tr>'; }).join('') + '</table>' : ''); }).join('') + '</body></html>';
  }
  function pdf(p) {
    if (!LATIN[p.lang || 'en']) { var w = window.open('', '_blank'); if (!w) { toast('Allow pop-ups for this site to open the print view', true); return Promise.resolve(); } w.document.write(htmlOf(p)); w.document.close(); setTimeout(function () { w.focus(); w.print(); }, 500); toast('Choose "Save as PDF" in the print window'); return Promise.resolve(); }
    return Promise.all([libsPdf(), brandOf()]).then(function (z) {
      var B = z[1], J = new window.jspdf.jsPDF({ unit: 'pt', format: 'a4' }), W = J.internal.pageSize.getWidth(), H = J.internal.pageSize.getHeight(), m = 56, top = 76, bot = 62, y = m, P = parts(p), lh = 14.5, INK = B.ink, ACC = B.acc, TX = [31, 41, 55], GR = [107, 114, 128];
      var col = function (c, kind) { J['set' + kind + 'Color'](c[0], c[1], c[2]); };
      var room = function (h) { if (y + h > H - bot) { J.addPage(); y = top; } };
      var text = function (t, o) { o = o || {}; J.setFont('helvetica', o.bold ? 'bold' : o.italic ? 'italic' : 'normal'); J.setFontSize(o.size || 10.5); col(o.color || TX, 'Text'); var x = o.x || m, L = J.splitTextToSize(String(t), (o.w || (W - 2 * m)) - (x - m)); L.forEach(function (l) { room(o.lh || lh); J.text(l, x, y); y += o.lh || lh; }); };
      // the cover: the organisation's banner, the title, and the document control table
      // the cover: logo, the company name with its registration number in small type, then the policy's own name
      var title = shortTitle(p), reg = regOf(); J.setFont('helvetica', 'bold'); J.setFontSize(26); var TL = J.splitTextToSize(title, W - 2 * m);
      var lgH = 30, lgW = B.logo ? Math.min(150, lgH * B.logo.w / B.logo.h) : 0, lgHt = B.logo ? lgW * B.logo.h / B.logo.w : 0;
      var BH = Math.max(190, 64 + (p.org ? 30 : 0) + TL.length * 30 + 46);
      col(INK, 'Fill'); J.rect(0, 0, W, BH, 'F'); col(ACC, 'Fill'); J.rect(0, BH, W, 5, 'F');
      if (B.logo) J.addImage(B.logo.dark || B.logo.png, 'PNG', W - m - lgW, 30, lgW, lgHt);   // top right, on the blue
      var ty = 30 + Math.max(lgHt, 14) + 30;
      if (p.org) { J.setFont('helvetica', 'bold'); J.setFontSize(10.5); J.setTextColor(255, 255, 255); J.text(p.org, m, ty); if (reg) { var ow = J.getTextWidth(p.org); J.setFont('helvetica', 'normal'); J.setFontSize(8); J.setTextColor(205, 214, 228); J.text(reg, m + ow + 8, ty); } ty += 34; }
      J.setFont('helvetica', 'bold'); J.setFontSize(26); J.setTextColor(255, 255, 255); TL.forEach(function (l) { J.text(l, m, ty); ty += 30; });
      J.setFont('helvetica', 'normal'); J.setFontSize(10.5); J.setTextColor(225, 231, 240); J.text(subline(p), m, ty + 2);
      y = BH + 40;
      if (p.status !== 'Approved') { text(DRAFT_NOTE, { bold: true, size: 9, color: [185, 28, 28], lh: 12 }); y += 8; }
      text('Document control', { bold: true, size: 13, color: INK, lh: 18 }); y += 2;
      J.autoTable({ startY: y, body: control(p), theme: 'grid', styles: { font: 'helvetica', fontSize: 9.5, cellPadding: 5.5, textColor: TX, lineColor: [215, 220, 227], lineWidth: 0.5 }, columnStyles: { 0: { fontStyle: 'bold', fillColor: B.tint, textColor: INK, cellWidth: 150 } }, margin: { left: m, right: m } });
      y = J.lastAutoTable.finalY + 14; text(UNCTRL, { italic: true, size: 8.5, color: GR, lh: 11 });
      // the policy, from page 2
      J.addPage(); y = top;
      if (p.purpose) { text(p.purpose, { lh: 15.5 }); y += 10; }
      P.forEach(function (s, i) { room(52); y += 10; J.setFont('helvetica', 'bold'); J.setFontSize(13); col(ACC, 'Text'); J.text(String(i + 1), m, y); col(INK, 'Text'); var HL = J.splitTextToSize(s.h, W - 2 * m - 24); HL.forEach(function (l, k) { if (k) { y += 16; } J.text(l, m + 24, y); }); y += 7; col([215, 220, 227], 'Draw'); J.setLineWidth(0.6); J.line(m, y, W - m, y); y += 15;
        s.clauses.forEach(function (c, j) { J.setFont('helvetica', 'normal'); J.setFontSize(10.5); var L = J.splitTextToSize(String(c), W - 2 * m - 40); room(lh * Math.min(L.length, 3)); J.setFont('helvetica', 'bold'); J.setFontSize(10); col(INK, 'Text'); J.text((i + 1) + '.' + (j + 1), m, y); J.setFont('helvetica', 'normal'); J.setFontSize(10.5); col(TX, 'Text'); L.forEach(function (l, k) { if (k) room(lh); J.text(l, m + 40, y); y += lh; }); y += 5; });
        if (s.defs) { J.autoTable({ startY: y, body: s.defs.map(function (d) { return [d.term, d.meaning]; }), theme: 'grid', styles: { font: 'helvetica', fontSize: 9.5, cellPadding: 4.5, textColor: TX, lineColor: [215, 220, 227], lineWidth: 0.5 }, columnStyles: { 0: { fontStyle: 'bold', fillColor: B.tint, textColor: INK, cellWidth: 130 } }, margin: { left: m + 40, right: m, top: top } }); y = J.lastAutoTable.finalY + 12; } });
      // approval and sign-off
      room(150); y += 16; text('Approval and sign-off', { bold: true, size: 13, color: INK, lh: 18 }); y += 2;
      J.autoTable({ startY: y, head: [['Role', 'Name', 'Signature', 'Date']], body: signRows(p), theme: 'grid', headStyles: { fillColor: INK, textColor: [255, 255, 255], fontStyle: 'bold' }, styles: { font: 'helvetica', fontSize: 9.5, cellPadding: 6, textColor: TX, lineColor: [215, 220, 227], lineWidth: 0.5, minCellHeight: 34, valign: 'middle' }, columnStyles: { 0: { fontStyle: 'bold', cellWidth: 100 }, 2: { cellWidth: 150 }, 3: { cellWidth: 80 } }, margin: { left: m, right: m, top: top } });
      // the running header (from page 2), the footer and the draft watermark on every page
      var n = J.getNumberOfPages(), draft = p.status !== 'Approved', GS = J.GState ? new J.GState({ opacity: 0.07 }) : null;
      for (var i = 1; i <= n; i++) { J.setPage(i);
        if (i > 1) { col(INK, 'Fill'); J.rect(0, 0, W, 34, 'F'); col(ACC, 'Fill'); J.rect(0, 34, W, 2.5, 'F'); J.setFont('helvetica', 'bold'); J.setFontSize(8.5); J.setTextColor(255, 255, 255); var hd = J.splitTextToSize((p.org ? p.org + ' · ' : '') + p.title, W - 2 * m - 130)[0]; J.text(hd, m, 22); J.setFont('helvetica', 'normal'); J.text((draft ? 'DRAFT · ' : '') + 'Version ' + p.version, W - m, 22, { align: 'right' }); }
        col(ACC, 'Draw'); J.setLineWidth(0.8); J.line(m, H - 44, W - m, H - 44); J.setFont('helvetica', 'normal'); J.setFontSize(7.5); col(GR, 'Text'); J.text(UNCTRL, m, H - 30); J.text('Page ' + i + ' of ' + n, W - m, H - 30, { align: 'right' });
        if (draft) { if (GS) { J.saveGraphicsState(); J.setGState(GS); } J.setFont('helvetica', 'bold'); J.setFontSize(120); J.setTextColor(185, 28, 28); J.text('DRAFT', W / 2, H / 2 + 40, { align: 'center', angle: 35 }); if (GS) J.restoreGraphicsState(); } }
      J.setProperties({ title: p.title, author: p.org || '', creator: '' });
      save(J.output('blob'), fileOf(p, 'pdf')); toast('📕 PDF downloaded');
    });
  }

  M.policies = { box: box, wire: function (id, ent, onEvidence) { if (S.id !== id) { S.d = null; S.busy = {}; } S.id = id; S.ent = ent; S.onEvidence = onEvidence; S.lang = (window.ChampI18n && window.ChampI18n.get && window.ChampI18n.get()) || S.lang || 'en'; if (S.d) draw(); refresh(); }, _parts: parts, _html: htmlOf, _open: open, _review: function (pid) { getP(pid).then(function (p) { showReview(p, p.review); }); } };
})();
