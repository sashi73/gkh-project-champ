/* GKH Project Champ: ✅ the review desk. Every statement the checks flagged and every [to confirm] in a written Sustainability Statement or
   ESG Report, in one full-screen grid to work through: keep it as written, fill in the missing fact, edit it, let Champ suggest a version from
   the data, or remove it. Each decision is saved to the written text at once, so the PDF, Word and Magazine follow without writing again.
   window.MBS.esgReview.open({ id, kind, doc, whereFix, onDoc, onClose }) */
(function () {
  var M = window.MBS = window.MBS || {};
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var nm = function (k) { return String(k || 'text').replace(/_/g, ' ').replace(/^./, function (c) { return c.toUpperCase(); }); };
  var R = null;   // the open desk

  // every string in the written sections, with where it lives
  function strings(S) { var out = []; var go = function (v, key) { if (typeof v === 'string') out.push({ key: key, s: v }); else if (Array.isArray(v)) v.forEach(function (x) { go(x, key); }); else if (v && typeof v === 'object') Object.keys(v).forEach(function (k) { go(v[k], key); }); }; Object.keys(S || {}).forEach(function (k) { go(S[k], k); }); return out; }
  // the whole sentence around a position: from the end of the previous sentence (or line) to the end of this one
  function sentenceAt(s, i, len) { var a = i, b = i + len; while (a > 0 && !/[.!?]\s$/.test(s.slice(Math.max(0, a - 2), a)) && s[a - 1] !== '\n') a--; while (b < s.length && !(/[.!?]/.test(s[b - 1] || '') && /\s/.test(s[b] || ' ')) && s[b] !== '\n') b++; return s.slice(a, b).trim(); }
  function find(S, quote) { var q = String(quote || '').replace(/^[“"']|[”"']$/g, '').replace(/(\.\.\.|…)$/, '').trim(); if (q.length < 8) return null; var Q = [q, q.slice(0, 80), q.slice(0, 40)];
    var all = strings(S); for (var t = 0; t < Q.length; t++) for (var j = 0; j < all.length; j++) { var i = all[j].s.indexOf(Q[t]); if (i >= 0) return { key: all[j].key, sentence: sentenceAt(all[j].s, i, Q[t].length) }; } return null; }

  function build(doc) {
    var S = doc.sections || {}, items = [], seen = {};
    (doc.checks || []).forEach(function (c) { var f = find(S, c.quote); var sen = f ? f.sentence : String(c.quote || ''); if (seen[sen]) return; seen[sen] = 1;
      items.push({ kind: /\[to confirm/i.test(sen) ? 'confirm' : 'check', check: { key: c.key, quote: c.quote }, key: (f && f.key) || c.key, why: c.why, by: c.by, sentence: sen, found: !!f, status: 'open' }); });
    strings(S).forEach(function (x) { var re = /\[to confirm[^\]]*\]/gi, m; while ((m = re.exec(x.s))) { var sen = sentenceAt(x.s, m.index, m[0].length); if (seen[sen]) continue; seen[sen] = 1;
      items.push({ kind: 'confirm', key: x.key, why: 'The AI did not have this fact: fill it in, or remove the placeholder or the sentence.', sentence: sen, found: true, status: 'open' }); } });
    items.forEach(function (it, i) { it.n = i + 1; var mk = it.sentence.match(/\[to confirm:?\s*([^\]]*)\]/i); it.marker = mk ? mk[0] : ''; it.ask = mk ? (mk[1] || '').trim() : ''; });
    return items;
  }

  var CSS = '.rvd{position:fixed;inset:0;z-index:9000;background:var(--bg,#f6f5f1);display:flex;flex-direction:column;font-size:13.5px}' +
    '.rvd-top{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:12px 18px;border-bottom:1px solid #d9d6cc;background:#fff}.rvd-top h2{margin:0;font-size:18px}.rvd-sp{flex:1}' +
    '.rvd-bar{height:8px;width:220px;background:#e7e4da;border-radius:6px;overflow:hidden}.rvd-bar i{display:block;height:100%;background:#2f8f5b}' +
    '.rvd-f button{border:1px solid #cfcab9;background:#fff;border-radius:16px;padding:4px 11px;cursor:pointer;font:inherit;font-size:12.5px}.rvd-f button.on{background:#1b2a4a;color:#fff;border-color:#1b2a4a}' +
    '.rvd-q{border:1px solid #cfcab9;border-radius:8px;padding:6px 10px;font:inherit;width:220px}' +
    '.rvd-wrap{flex:1;overflow:auto;padding:0 18px 30px}.rvd table{width:100%;border-collapse:separate;border-spacing:0;background:#fff;margin-top:12px}' +
    '.rvd th{position:sticky;top:0;background:#1b2a4a;color:#fff;text-align:left;font-weight:600;padding:8px 10px;font-size:12.5px;z-index:1}' +
    '.rvd td{border-bottom:1px solid #e3e0d6;border-right:1px solid #eeebe2;padding:9px 10px;vertical-align:top}.rvd tr.done td{background:#f1f7f2}.rvd tr.cur td{box-shadow:inset 0 0 0 9999px rgba(201,162,39,.08)}' +
    '.rvd .sen{line-height:1.5}.rvd .sen mark{background:#fde7a8;padding:0 2px;border-radius:3px}.rvd .why{color:#6b6b6b;font-size:12.5px}' +
    '.rvd .pill{display:inline-block;border-radius:10px;padding:1px 8px;font-size:11.5px;background:#eef0f4}.rvd .p-confirm{background:#fdf0d0}.rvd .p-check{background:#fbe3e1}' +
    '.rvd .act{display:flex;flex-wrap:wrap;gap:5px}.rvd .act button{font:inherit;font-size:12.5px;border:1px solid #cfcab9;background:#fff;border-radius:6px;padding:4px 9px;cursor:pointer}.rvd .act button.go{background:#1b2a4a;color:#fff;border-color:#1b2a4a}' +
    '.rvd .act input,.rvd textarea{font:inherit;border:1px solid #bfb9a6;border-radius:6px;padding:5px 8px}.rvd textarea{width:100%;min-height:74px;margin:4px 0}.rvd .act input{flex:1;min-width:150px}' +
    '.rvd .st{font-size:12px;white-space:nowrap}.rvd .st.ok{color:#2f8f5b;font-weight:600}.rvd .sug{margin-top:6px;background:#f3f1ff;border-left:3px solid #6d5bd0;padding:6px 8px;border-radius:4px}' +
    '.rvd-empty{padding:60px;text-align:center;color:#666}@media (max-width:900px){.rvd .why-col{display:none}}';

  function open(o) {
    close(); R = Object.assign({ filter: 'open', q: '', items: build(o.doc), busy: {} }, o);
    if (!document.getElementById('rvdCss')) { var st = document.createElement('style'); st.id = 'rvdCss'; st.textContent = CSS; document.head.appendChild(st); }
    var el = document.createElement('div'); el.className = 'rvd'; el.id = 'rvd'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Review desk'); document.body.appendChild(el); document.body.style.overflow = 'hidden';
    draw(); document.addEventListener('keydown', key);
  }
  function close() { var el = document.getElementById('rvd'); if (el) el.remove(); document.body.style.overflow = ''; document.removeEventListener('keydown', key); if (R && R.onClose) { var f = R.onClose; R = null; f(); } R = null; }
  function key(ev) { if (ev.key === 'Escape' && !/INPUT|TEXTAREA/.test((ev.target || {}).tagName || '')) close(); }

  function shown() { var q = R.q.toLowerCase(); return R.items.filter(function (it) { return (R.filter === 'all' || (R.filter === 'open' ? it.status === 'open' : R.filter === 'done' ? it.status !== 'open' : it.status === 'open' && it.kind === R.filter)) && (!q || (it.sentence + ' ' + it.key + ' ' + (it.why || '')).toLowerCase().indexOf(q) >= 0); }); }
  function counts() { var c = { all: R.items.length, open: 0, check: 0, confirm: 0, done: 0 }; R.items.forEach(function (it) { if (it.status === 'open') { c.open++; c[it.kind]++; } else c.done++; }); return c; }
  var mark = function (s) { return esc(s).replace(/\[to confirm[^\]]*\]/gi, function (m) { return '<mark>' + m + '</mark>'; }); };

  function row(it) {
    var done = it.status !== 'open', w = R.whereFix ? R.whereFix({ key: it.key, quote: it.sentence }) : null, b = R.busy[it.n];
    var acts = done ? '<span class="st ok">' + esc(it.status) + '</span> <button type="button" data-rv="undo" data-n="' + it.n + '" title="Show this row again (the text keeps your change)">↺</button>'
      : it.editing ? '<textarea data-rvt="' + it.n + '" aria-label="Edit the statement">' + esc(it.draft != null ? it.draft : it.sentence) + '</textarea><div class="act"><button type="button" class="go" data-rv="save" data-n="' + it.n + '">Save</button><button type="button" data-rv="cancel" data-n="' + it.n + '">Cancel</button></div>'
      : '<div class="act">' + (it.kind === 'confirm' && it.marker ? '<input data-rvi="' + it.n + '" placeholder="' + esc(it.ask ? 'Fill in: ' + it.ask : 'The missing fact') + '" aria-label="Fill in the missing fact"><button type="button" class="go" data-rv="fill" data-n="' + it.n + '">Fill in</button>' : '') +
        (it.kind === 'check' ? '<button type="button" class="go" data-rv="keep" data-n="' + it.n + '" title="The statement is right: keep it as written">✓ Keep</button>' : '<button type="button" data-rv="drop" data-n="' + it.n + '" title="Delete only the [to confirm] placeholder, keep the rest of the sentence">Remove placeholder</button>') +
        '<button type="button" data-rv="edit" data-n="' + it.n + '">✎ Edit</button><button type="button" data-rv="ai" data-n="' + it.n + '"' + (b ? ' disabled' : '') + '>' + (b ? '✨ Thinking…' : '✨ Suggest') + '</button><button type="button" data-rv="remove" data-n="' + it.n + '" title="Delete the whole sentence from the report">🗑 Remove</button>' +
        (w ? '<button type="button" data-rv="fix" data-n="' + it.n + '" title="Open the field this comes from">→ ' + esc(w.label || w.name) + '</button>' : '') + '</div>' +
        (it.sug ? '<div class="sug"><b>Champ suggests:</b> ' + esc(it.sug.text) + (it.sug.note ? '<br><small class="why">' + esc(it.sug.note) + '</small>' : '') + '<div class="act" style="margin-top:5px"><button type="button" class="go" data-rv="use" data-n="' + it.n + '">Use it</button><button type="button" data-rv="tweak" data-n="' + it.n + '">Edit it first</button></div></div>' : '') +
        (!it.found ? '<div class="why" style="margin-top:4px">⚠ This exact text was not found in the written report (it may be in a table): keep or remove the flag, or fix it in the data and write again.</div>' : '');
    return '<tr class="' + (done ? 'done' : '') + '" data-row="' + it.n + '"><td>' + it.n + '</td><td><span class="pill p-' + it.kind + '">' + (it.kind === 'confirm' ? 'To confirm' : 'To check') + '</span><br><small>' + esc(nm(it.key)) + '</small></td>' +
      '<td class="sen">' + mark(it.sentence) + '</td><td class="why why-col">' + esc(it.why || '') + '</td><td style="min-width:300px">' + acts + '</td></tr>';
  }
  function draw() {
    var el = document.getElementById('rvd'); if (!el || !R) return; var c = counts(), L = shown(), pct = c.all ? Math.round(100 * c.done / c.all) : 100;
    var f = [['open', 'To do', c.open], ['check', 'To check', c.check], ['confirm', 'To confirm', c.confirm], ['done', 'Done', c.done], ['all', 'All', c.all]];
    el.innerHTML = '<div class="rvd-top"><h2>✅ Review desk · ' + (R.kind === 'report' ? 'ESG Report' : 'Sustainability Statement') + '</h2><div class="rvd-bar" title="' + c.done + ' of ' + c.all + ' done"><i style="width:' + pct + '%"></i></div><small>' + c.done + ' of ' + c.all + ' done</small><span class="rvd-sp"></span>' +
      '<span class="rvd-f">' + f.map(function (x) { return '<button type="button" data-rvf="' + x[0] + '"' + (R.filter === x[0] ? ' class="on"' : '') + '>' + x[1] + ' ' + x[2] + '</button>'; }).join(' ') + '</span>' +
      '<input class="rvd-q" id="rvdQ" placeholder="Search the statements" value="' + esc(R.q) + '"><button type="button" class="btn btn-sm" id="rvdKeep" title="Keep every open “to check” statement in this view as written">✓ Keep all to-check in view</button><button type="button" class="btn btn-sm" id="rvdCsv">⬇ Excel (CSV)</button><button type="button" class="btn btn-sm btn-gold" id="rvdX">Done</button></div>' +
      '<div class="rvd-wrap">' + (L.length ? '<table><thead><tr><th style="width:38px">#</th><th style="width:130px">Where</th><th>Statement in the report</th><th class="why-col" style="width:22%">Why it is flagged</th><th style="width:30%">Your decision</th></tr></thead><tbody>' + L.map(row).join('') + '</tbody></table>'
        : '<div class="rvd-empty">' + (c.open ? 'Nothing matches this view.' : '🎉 Everything is reviewed. Close the desk and download the PDF, Word or Magazine: they use your decisions.') + '</div>') + '</div>';
    wire(el);
  }
  function save(it, op, label) {
    R.busy[it.n] = 1; op.check = it.check || null; op.key = it.key;
    return M.api('esgDocEdit', { id: R.id, kind: R.kind, ops: [op] }).then(function (r) { delete R.busy[it.n]; var ok = r.results && r.results[0] && r.results[0].ok;
      if (!ok) { M.toast('That text was not found in the report any more: it may already be changed', true); draw(); return; }
      if (R.onDoc) R.onDoc(r.doc); it.status = label; it.editing = false; it.sug = null; if (op.type !== 'remove' && op.to) it.sentence = op.type === 'edit' ? op.to : it.sentence; draw(); })
      .catch(function (e) { delete R.busy[it.n]; M.toast(e.message, true); draw(); });
  }
  function wire(el) {
    var by = function (n) { return R.items.filter(function (x) { return x.n === +n; })[0]; };
    el.querySelector('#rvdX').onclick = close;
    el.querySelectorAll('[data-rvf]').forEach(function (b) { b.onclick = function () { R.filter = b.getAttribute('data-rvf'); draw(); }; });
    var q = el.querySelector('#rvdQ'); q.oninput = function () { R.q = q.value; var p = q.selectionStart; draw(); var q2 = document.getElementById('rvdQ'); q2.focus(); q2.setSelectionRange(p, p); };
    el.querySelector('#rvdCsv').onclick = function () { var cell = function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; };
      var csv = '﻿' + [['#', 'Type', 'Section', 'Statement', 'Why flagged', 'Status']].concat(R.items.map(function (it) { return [it.n, it.kind === 'confirm' ? 'To confirm' : 'To check', nm(it.key), it.sentence, it.why || '', it.status === 'open' ? 'To do' : it.status]; })).map(function (r) { return r.map(cell).join(','); }).join('\r\n');
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'review-' + R.kind + '.csv'; document.body.appendChild(a); a.click(); a.remove(); };
    el.querySelector('#rvdKeep').onclick = function () { var L = shown().filter(function (it) { return it.status === 'open' && it.kind === 'check'; }); if (!L.length) return M.toast('No open “to check” statements in this view');
      M.confirmBox('Keep ' + L.length + ' statement' + (L.length === 1 ? '' : 's') + ' as written?', 'Each is marked reviewed and its flag cleared. The text is not changed.', 'Keep them').then(function (ok) { if (!ok) return;
        M.api('esgDocEdit', { id: R.id, kind: R.kind, ops: L.map(function (it) { return { type: 'accept', key: it.key, check: it.check }; }) }).then(function (r) { if (R.onDoc) R.onDoc(r.doc); L.forEach(function (it, i) { if (r.results[i] && r.results[i].ok) it.status = 'Kept'; }); draw(); }).catch(function (e) { M.toast(e.message, true); }); }); };
    el.querySelectorAll('[data-rv]').forEach(function (b) { b.onclick = function () { var it = by(b.getAttribute('data-n')), a = b.getAttribute('data-rv'); if (!it) return;
      if (a === 'keep') return save(it, { type: 'accept' }, 'Kept');
      if (a === 'drop') return save(it, { type: 'edit', from: it.sentence, to: it.sentence.replace(/\s*\[to confirm[^\]]*\]\s*/i, ' ').replace(/\s+([.,;:])/g, '$1').trim() }, 'Placeholder removed');
      if (a === 'fill') { var v = (el.querySelector('[data-rvi="' + it.n + '"]') || {}).value || ''; if (!v.trim()) return M.toast('Type the missing fact first', true); return save(it, { type: 'edit', from: it.sentence, to: it.sentence.replace(it.marker, v.trim()) }, 'Filled in'); }
      if (a === 'remove') return save(it, { type: 'remove', from: it.sentence }, 'Removed');
      if (a === 'edit' || a === 'tweak') { it.editing = true; it.draft = a === 'tweak' && it.sug ? it.sug.text : it.sentence; draw(); var t = el.querySelector('[data-rvt="' + it.n + '"]') || document.querySelector('[data-rvt="' + it.n + '"]'); if (t) t.focus(); return; }
      if (a === 'cancel') { it.editing = false; draw(); return; }
      if (a === 'save') { var t2 = document.querySelector('[data-rvt="' + it.n + '"]'), to = (t2 && t2.value || '').trim(); if (!to) return M.toast('The statement is empty: use Remove instead', true); return save(it, { type: 'edit', from: it.sentence, to: to }, 'Edited'); }
      if (a === 'use') return save(it, { type: 'edit', from: it.sentence, to: it.sug.text }, 'Champ\'s version');
      if (a === 'undo') { it.status = 'open'; draw(); return; }
      if (a === 'fix') { var w = R.whereFix({ key: it.key, quote: it.sentence }); if (w) { close(); location.hash = '#esg/' + R.id + '/' + w.tab + (w.f ? '?f=' + encodeURIComponent(w.f) : ''); } return; }
      if (a === 'ai') { R.busy[it.n] = 1; draw(); M.esgBg({ mode: 'esgSentenceFix', esg: R.id, item: { text: it.sentence, why: it.why, key: it.key } }, function (r) { delete R.busy[it.n]; it.sug = r; draw(); }, function (e) { delete R.busy[it.n]; M.toast(e.message, true); draw(); }); }
    }; });
  }
  M.esgReview = { open: open, close: close, _build: build };
})();
