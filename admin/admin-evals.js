/* GKH Project Champ: 🧪 Admin › AI quality. The weekly evals (netlify/lib/evals.mjs): Champ's report writer run on three sample
   organisations and scored for citations, figures and review-desk decisions, run by run; and the AI maturity ladder (Level 1 to 7),
   with the evidence for the level and what the next one needs. The owner only. */
(function () {
  'use strict';
  var M = window.MBS; if (!M) return;
  var api = M.api, esc = M.esc, fail = M.fail, toast = M.toast, $ = M.$;
  var CSS = '.aq-wrap{max-width:1100px}.aq-ladder{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;margin:10px 0 6px}' +
    '.aq-step{border:1px solid #e2e8f0;border-radius:10px;padding:8px 8px 10px;background:#fff;min-height:96px;font-size:12px;line-height:1.35;color:#475569}' +
    '.aq-step b{display:block;font-size:13px;color:#0f172a;margin:2px 0 4px}.aq-step .n{font:700 11px/1 inherit;color:#94a3b8}' +
    '.aq-step.done{background:#f0fdf4;border-color:#bbf7d0}.aq-step.now{background:linear-gradient(160deg,#fff7ed,#ffedd5);border:2px solid #f59e0b;box-shadow:0 4px 14px rgba(245,158,11,.25)}' +
    '.aq-step.now .n{color:#b45309}.aq-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;margin:12px 0}' +
    '.aq-card{background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:10px 12px}.aq-card span{font-size:12px;color:#64748b}.aq-card b{display:block;font-size:26px}' +
    '.aq-good{color:#15803d}.aq-mid{color:#b45309}.aq-bad{color:#b91c1c}' +
    'table.aq-t{border-collapse:collapse;width:100%;font-size:13px;background:#fff}.aq-t th,.aq-t td{border:1px solid #e3e8ef;padding:6px 8px;text-align:left;vertical-align:top}.aq-t th{background:#f1f5f9}' +
    '.aq-ex{font-size:12px;color:#7c2d12;margin:2px 0 0;padding-left:16px}@media (max-width:800px){.aq-ladder{grid-template-columns:repeat(2,1fr)}}';
  var tone = function (n) { return n == null ? '' : n >= 90 ? 'aq-good' : n >= 75 ? 'aq-mid' : 'aq-bad'; };
  var whenT = function (t) { return t ? new Date(t).toLocaleString('en-AU', { timeZone: 'Australia/Sydney', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : ''; };

  function page() {
    var el = $('#view');
    if (!(M.me && M.me.owner)) { el.innerHTML = '<div class="card noaccess"><h2>🔒 Owner only</h2><p class="muted">AI quality is for the owner login.</p></div>'; return; }
    if (!document.getElementById('aqCss')) { var st = document.createElement('style'); st.id = 'aqCss'; st.textContent = CSS; document.head.appendChild(st); }
    el.innerHTML = '<div class="empty">Loading the scores…</div>';
    return api('evalView', {}).then(draw).catch(fail);
  }
  function draw(d) {
    var el = $('#view'), L = d.level || {}, runs = d.runs || [], r0 = runs[0], sc = (r0 && r0.scores) || {};
    var ladder = (d.ladder || []).map(function (s) { var cls = s[0] < L.level ? 'done' : s[0] === L.level ? 'now' : '';
      return '<div class="aq-step ' + cls + '"><span class="n">LEVEL ' + s[0] + (s[0] === L.level ? ' · ' + esc(L.sub || '') : s[0] < L.level ? ' ✓' : '') + '</span><b>' + esc(s[1]) + '</b>' + esc(s[2]) + '</div>'; }).join('');
    var card = function (label, n) { return '<div class="aq-card"><span>' + label + '</span><b class="' + tone(n) + '">' + (n == null ? '–' : n) + '</b></div>'; };
    var latest = r0 ? (r0.results || []).map(function (r) {
      if (r.error) return '<tr><td>' + esc(r.label) + '</td><td colspan="4" class="aq-bad">Could not run: ' + esc(r.error) + '</td></tr>';
      var ex = [].concat((r.cite.examples || []).map(function (x) { return 'Citation: ' + x; }), (r.fig.examples || []).map(function (x) { return 'Figure not in the data: ' + x; }), ((r.dec || {}).examples || []).map(function (x) { return 'Decision: ' + x; }));
      return '<tr><td><b>' + esc(r.label) + '</b><div class="muted" style="font-size:12px">' + esc(r.kind === 'report' ? 'ESG report, part ' + 'ABCDEFG'[r.part] : 'Sustainability statement, half ' + (r.part + 1)) + ' · ' + r.words + ' words</div>' + (ex.length ? '<ul class="aq-ex">' + ex.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') + '</td>' +
        '<td class="' + tone(r.score) + '"><b>' + r.score + '</b></td><td class="' + tone(r.cite.score) + '">' + r.cite.score + '<div class="muted" style="font-size:11px">' + r.cite.total + ' cited</div></td><td class="' + tone(r.fig.score) + '">' + r.fig.score + '<div class="muted" style="font-size:11px">' + r.fig.total + ' figures</div></td><td class="' + tone(r.dec && r.dec.score) + '">' + (r.dec ? r.dec.score : '–') + '</td></tr>'; }).join('') : '';
    var hist = runs.slice(0, 12).map(function (r) { var s = r.scores || {}; return '<tr><td>' + esc(whenT(r.at)) + '</td><td>' + esc(r.by || '') + '</td><td>' + esc(r.model || '') + '</td><td class="' + tone(s.overall) + '"><b>' + (s.overall == null ? '–' : s.overall) + '</b></td><td>' + (s.citations == null ? '–' : s.citations) + '</td><td>' + (s.figures == null ? '–' : s.figures) + '</td><td>' + (s.decisions == null ? '–' : s.decisions) + '</td></tr>'; }).join('');
    el.innerHTML = '<div class="aq-wrap"><div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:center"><div><h2 style="margin:0">🧪 AI quality</h2><div class="muted">Champ\'s report writer, tested every Sunday night on three sample organisations, exactly as it writes for clients. Nothing is saved to any client\'s records.</div></div>' +
      '<button class="btn btn-gold" id="aqRun">▶ Run the evals now</button></div>' +
      '<h3 style="margin:18px 0 0">The ladder: Level ' + L.level + ', ' + esc(L.name || '') + ' (' + esc(L.sub || '') + ')</h3><div class="aq-ladder">' + ladder + '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;font-size:13px"><div><b>In place</b><ul style="margin:4px 0;padding-left:18px">' + (L.have || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div><div><b>For the next level</b><ul style="margin:4px 0;padding-left:18px">' + (L.next || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div></div>' +
      '<div class="aq-cards">' + card('Overall', sc.overall) + card('Citations', sc.citations) + card('Figures', sc.figures) + card('Decisions kept', sc.decisions) + '</div>' +
      (r0 ? '<h3 style="margin:8px 0 6px">Latest run, ' + esc(whenT(r0.at)) + '</h3><table class="aq-t"><tr><th>Sample</th><th>Score</th><th>Citations</th><th>Figures</th><th>Decisions</th></tr>' + latest + '</table>' +
        '<h3 style="margin:16px 0 6px">Week by week</h3><table class="aq-t"><tr><th>When</th><th>By</th><th>Model</th><th>Overall</th><th>Citations</th><th>Figures</th><th>Decisions</th></tr>' + hist + '</table>'
        : '<div class="empty" style="margin-top:10px">No runs yet. Press <b>Run the evals now</b>, or wait for Sunday night.</div>') +
      '<p class="muted" style="font-size:12px;margin-top:14px">Citations: every IFRS or AASB paragraph cited must be in the verified library. Figures: every number written with a unit must trace to the sample\'s data (as given, a share, a sum or a rounding). Decisions: facts confirmed on the review desk are kept and removed statements never come back. 90 and above is green, 75 to 89 amber.</p></div>';
    $('#aqRun').onclick = function () { var b = this; b.disabled = true; b.textContent = '⏳ Writing and scoring (2 to 6 minutes)…'; run(function () { page(); badge(); toast('Evals done'); }, function (e) { b.disabled = false; b.textContent = '▶ Run the evals now'; fail(e); }); };
  }
  function run(done, err) {   // a background run, then ask how it is going until it is done
    var id = 'aq' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8), t0 = Date.now();
    fetch('/.netlify/functions/planai-background', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-MBS-Admin': '1' }, body: JSON.stringify({ id: id, mode: 'evalRun' }) })
      .then(function (r) { if (r.status === 401 || r.status === 403) throw new Error('Your session has ended. Sign in again.'); if (r.status !== 202 && !r.ok) throw new Error('Could not start (' + r.status + ')'); })
      .then(function poll() { return new Promise(function (ok) { setTimeout(ok, 5000); }).then(function () { return api('esgAiStatus', { id: id }); }).then(function (d) {
        if (d.status === 'done') return done(d.esg); if (d.status === 'error') throw new Error(d.error || 'The evals did not finish'); if (Date.now() - t0 > 900000) throw new Error('This is taking too long. Try again.'); return poll(); }); }).catch(err);
  }
  // the badge in the top bar, on every page (the owner only): the level, and the latest score; a click opens AI quality
  var ICON = ['', '🌍', '☀️', '🌌', '🪐', '♾️', '✨', '👁️'];
  function badge() {
    if (!(M.me && M.me.owner)) return; var bar = document.querySelector('.gkh-bar'); if (!bar) return;
    api('evalLevel', {}).then(function (d) {
      var b = document.getElementById('aiLevel'); if (!b) { b = document.createElement('a'); b.id = 'aiLevel'; b.href = '#aiq';
        b.style.cssText = 'margin-left:14px;padding:3px 10px;border-radius:999px;border:1px solid rgba(245,158,11,.7);color:#fcd34d;font:600 12px/1.6 inherit;text-decoration:none;white-space:nowrap;background:rgba(245,158,11,.12)';
        var sm = bar.querySelector('small'); if (sm) bar.insertBefore(b, sm); else bar.appendChild(b); }
      b.textContent = (ICON[d.level] || '🌌') + ' AI Level ' + d.level + ' · ' + d.name + (d.score != null ? ' · ' + d.score : '');
      b.title = 'Champ\'s AI maturity: Level ' + d.level + ' of 7 (' + d.sub + ')' + (d.score != null ? ', latest eval score ' + d.score : ', no eval run yet') + '. Click for AI quality.';
    }).catch(function () {});
  }
  M.aiLevel = badge;
  var tries = 0; (function wait() { if (M.me) return badge(); if (++tries < 40) setTimeout(wait, 500); })();
  M.addView('aiq', 'AI quality', page, 'aiq');
})();
