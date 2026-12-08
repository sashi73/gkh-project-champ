/* 🧠 Champ's learning: the trajectory of the quality of Champ's writing, the instruction variants competing for each kind of writing,
   the rules Champ has learned (switch them on or off, add your own), and the preference pairs kept for fine-tuning a model later.
   Only the super user (or the EPSU of an environment) sees it. */
(function () {
  'use strict';
  var M = window.MBS; if (!M) return;
  var api = M.api, esc = M.esc, toast = M.toast, fail = function (e) { toast((e && e.message) || 'Something went wrong', true); };
  var V = function () { return M.view(); }, $ = function (s) { return document.querySelector(s); };
  var when = function (t) { return t ? new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : ''; };
  var SLOTN = { report: 'ESG report', statement: 'Statement', govFill: 'Governance register', matFill: 'Material topics' };
  var COL = { report: '#2F6FB2', statement: '#2E8B6E', govFill: '#B26B2F', matFill: '#7A4FB2' };

  // 📈 the main chart: each ESG report's score on the 100-point scorecard, against leading reports and the target of 85
  function benchChart(R, B) {
    if (!R || !R.length) return '<div class="empty" style="padding:22px">No ESG reports yet. Each report appears here with its score once it has data.</div>';
    var tgt = (B && B.target) || 85, W = 860, rowH = 34, top = 46, L = 250, Rr = 70, H = top + R.length * rowH + 26, x = function (v) { return L + (W - L - Rr) * v / 100; };
    // the reference lines, with labels moved apart when they are close
    var refs = [[tgt, 'Target ' + tgt, '#B23A2F']]; if (B && B.top != null) refs.push([B.top, 'Leading reports, top quarter ' + B.top, '#2E8B6E']); if (B && B.median != null) refs.push([B.median, 'Leading reports, middle ' + B.median, '#555']);
    refs.sort(function (a, b) { return b[0] - a[0]; }); var rowY = [14, 30];
    var refSvg = refs.map(function (r, k) { var lx = x(r[0]), ly = rowY[k % 2], anchor = lx > W - Rr - 120 ? 'end' : 'middle';
      return '<line x1="' + lx + '" x2="' + lx + '" y1="' + (ly + 4) + '" y2="' + (H - 22) + '" stroke="' + r[2] + '" stroke-width="2" stroke-dasharray="5 4"/><text x="' + lx + '" y="' + ly + '" text-anchor="' + anchor + '" font-size="12.5" font-weight="700" fill="' + r[2] + '">' + esc(r[1]) + '</text>'; }).join('');
    var grid = [0, 25, 50, 75, 100].map(function (v) { return '<line x1="' + x(v) + '" x2="' + x(v) + '" y1="' + (top - 6) + '" y2="' + (H - 22) + '" stroke="currentColor" stroke-opacity=".1"/><text x="' + x(v) + '" y="' + (H - 6) + '" text-anchor="middle" font-size="12" fill="currentColor" fill-opacity=".65">' + v + '</text>'; }).join('');
    var bars = R.map(function (r, k) { var y0 = top + k * rowH, c = r.score >= tgt ? '#2E8B6E' : r.score >= 60 ? '#C9A227' : '#C96A2F', name = String(r.name || '') + (r.year ? ' ' + r.year : '');
      return '<a href="#esg/' + esc(r.id) + '"><text x="' + (L - 10) + '" y="' + (y0 + 19) + '" text-anchor="end" font-size="13" fill="currentColor">' + esc(name.length > 36 ? name.slice(0, 35) + '…' : name) + '<title>' + esc(name) + '</title></text></a>' +
        '<rect x="' + x(0) + '" y="' + (y0 + 5) + '" width="' + (x(100) - x(0)) + '" height="20" rx="4" fill="currentColor" fill-opacity=".05"/>' +
        '<rect x="' + x(0) + '" y="' + (y0 + 5) + '" width="' + Math.max(2, x(r.score) - x(0)) + '" height="20" rx="4" fill="' + c + '"><title>' + esc(name) + ': ' + r.score + '/100</title></rect>' +
        '<text x="' + (x(r.score) + 6) + '" y="' + (y0 + 20) + '" font-size="13" font-weight="800" fill="currentColor">' + r.score + '</text>' +
        '<text x="' + (W - 4) + '" y="' + (y0 + 20) + '" text-anchor="end" font-size="12" fill="' + (r.score >= tgt ? '#2E8B6E' : 'currentColor') + '" fill-opacity="' + (r.score >= tgt ? 1 : 0.7) + '">' + (r.score >= tgt ? '✓ at target' : '+' + (tgt - r.score) + ' to go') + '</text>'; }).join('');
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Each ESG report\'s score out of 100 against leading reports and the target of ' + tgt + '" style="width:100%;height:auto;display:block;font-family:inherit">' + grid + refSvg + bars + '</svg>' +
      '<p class="muted" style="font-size:12.5px;margin:6px 0 0">Score out of 100 on the same scorecard used for leading reports (8 weighted categories). Bars: <b style="color:#2E8B6E">■</b> at or above ' + tgt + ' · <b style="color:#C9A227">■</b> 60 to ' + (tgt - 1) + ' · <b style="color:#C96A2F">■</b> below 60. Click a report to open it; its benchmark card lists the gaps worth the most points.</p>';
  }
  // 📈 how each report's score has moved over time (one point per day it was looked at)
  function histChart(R, B) {
    var S = (R || []).filter(function (r) { return (r.hist || []).length >= 2; }); if (!S.length) return '<p class="muted" style="font-size:12.5px;margin:8px 0 0">The line over time appears once a report has been scored on two or more days.</p>';
    var tgt = (B && B.target) || 85, days = []; S.forEach(function (r) { r.hist.forEach(function (h) { if (days.indexOf(h.d) < 0) days.push(h.d); }); }); days.sort();
    var W = 860, H = 240, P = { l: 40, r: 170, t: 16, b: 28 }, n = days.length, x = function (d) { var i = days.indexOf(d); return P.l + (W - P.l - P.r) * (n === 1 ? 0.5 : i / (n - 1)); }, y = function (v) { return P.t + (H - P.t - P.b) * (1 - v / 100); };
    var PAL = ['#2F6FB2', '#2E8B6E', '#B26B2F', '#7A4FB2', '#C9A227', '#B23A2F'];
    var grid = [0, 25, 50, 75, 100].map(function (v) { return '<line x1="' + P.l + '" x2="' + (W - P.r) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="currentColor" stroke-opacity=".1"/><text x="' + (P.l - 6) + '" y="' + (y(v) + 4) + '" text-anchor="end" font-size="12" fill="currentColor" fill-opacity=".65">' + v + '</text>'; }).join('');
    var lab = function (d) { var t = new Date(d + 'T00:00:00'); return t.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }); };
    var ticks = (n <= 6 ? days : [days[0], days[Math.floor(n / 3)], days[Math.floor(2 * n / 3)], days[n - 1]]).map(function (d) { return '<text x="' + x(d) + '" y="' + (H - 8) + '" text-anchor="middle" font-size="12" fill="currentColor" fill-opacity=".65">' + esc(lab(d)) + '</text>'; }).join('');
    var ends = [], lines = S.slice(0, 6).map(function (r, k) { var c = PAL[k], pts = r.hist.map(function (h) { return x(h.d).toFixed(1) + ',' + y(h.s).toFixed(1); }), last = r.hist[r.hist.length - 1]; ends.push({ y: y(last.s), t: (r.name || '') + ' ' + last.s, c: c });
      return '<polyline points="' + pts.join(' ') + '" fill="none" stroke="' + c + '" stroke-width="2.5" stroke-linejoin="round"/>' + r.hist.map(function (h) { return '<circle cx="' + x(h.d).toFixed(1) + '" cy="' + y(h.s).toFixed(1) + '" r="3" fill="' + c + '"><title>' + esc(r.name) + ', ' + esc(lab(h.d)) + ': ' + h.s + '</title></circle>'; }).join(''); }).join('');
    ends.sort(function (a, b) { return a.y - b.y; }); for (var i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 15) ends[i].y = ends[i - 1].y + 15;
    var endSvg = ends.map(function (e) { var t = e.t.length > 24 ? e.t.slice(0, 23) + '…' : e.t; return '<text x="' + (W - P.r + 8) + '" y="' + (e.y + 4) + '" font-size="12" font-weight="700" fill="' + e.c + '">' + esc(t) + '</text>'; }).join('');
    return '<h4 style="margin:14px 0 4px;font-size:14px">Scores over time</h4><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Report scores over time" style="width:100%;height:auto;display:block">' + grid +
      '<line x1="' + P.l + '" x2="' + (W - P.r) + '" y1="' + y(tgt) + '" y2="' + y(tgt) + '" stroke="#B23A2F" stroke-width="2" stroke-dasharray="5 4"/><text x="' + (P.l + 6) + '" y="' + (y(tgt) - 6) + '" font-size="12.5" font-weight="700" fill="#B23A2F">Target ' + tgt + '</text>' + lines + endSvg + ticks + '</svg>';
  }
  // 🧠 the second chart: the automatic checks on each piece Champ writes (a different measure from the scorecard, so no benchmark lines here)
  function chart(T) {
    if (T.length < 2) return '<div class="empty" style="padding:22px">This appears after Champ has written two or more pieces.</div>';
    var W = 860, H = 220, P = { l: 40, r: 14, t: 14, b: 28 }, n = T.length, x = function (i) { return P.l + (W - P.l - P.r) * (n === 1 ? 0.5 : i / (n - 1)); }, y = function (v) { return P.t + (H - P.t - P.b) * (1 - v / 100); };
    var grid = [0, 25, 50, 75, 100].map(function (v) { return '<line x1="' + P.l + '" x2="' + (W - P.r) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="currentColor" stroke-opacity=".1"/><text x="' + (P.l - 6) + '" y="' + (y(v) + 4) + '" text-anchor="end" font-size="12" fill="currentColor" fill-opacity=".65">' + v + '</text>'; }).join('');
    var dots = T.map(function (p, i) { return '<circle cx="' + x(i).toFixed(1) + '" cy="' + y(p.r).toFixed(1) + '" r="4.5" fill="' + (COL[p.slot] || '#888') + '"><title>' + esc(SLOTN[p.slot] || p.slot) + ', ' + when(p.at) + ': ' + p.r + '/100</title></circle>'; }).join('');
    var line = 'M' + T.map(function (p, i) { return x(i).toFixed(1) + ',' + y(p.ma).toFixed(1); }).join(' L');
    var idx = n <= 5 ? T.map(function (_, i) { return i; }) : [0, Math.floor(n / 3), Math.floor(2 * n / 3), n - 1];
    var ticks = idx.map(function (i, k) { var a = k === 0 ? 'start' : k === idx.length - 1 ? 'end' : 'middle'; return '<text x="' + x(i) + '" y="' + (H - 8) + '" text-anchor="' + a + '" font-size="12" fill="currentColor" fill-opacity=".65">' + esc(new Date(T[i].at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })) + '</text>'; }).join('');
    var kinds = Object.keys(SLOTN).filter(function (k) { return T.some(function (p) { return p.slot === k; }); });
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Writing checks score of each piece Champ wrote" style="width:100%;height:auto;display:block">' + grid +
      '<path d="' + line + '" fill="none" stroke="currentColor" stroke-opacity=".55" stroke-width="2.5" stroke-linejoin="round"/>' + dots + ticks + '</svg>' +
      '<div class="row" style="gap:14px;flex-wrap:wrap;font-size:12.5px;margin-top:4px"><span><b style="opacity:.55">━</b> Average of the last 10 pieces</span>' + kinds.map(function (k) { return '<span><b style="color:' + COL[k] + '">●</b> ' + SLOTN[k] + '</span>'; }).join('') + '</div>';
  }
  function page() {
    V().innerHTML = '<div class="empty">Loading…</div>';
    return Promise.all([api('esgLearn'), api('esgBenchLib').catch(function () { return null; }), api('esgBenchAll').catch(function () { return { reports: [] }; })]).then(function (rr) { var d = rr[0], B = rr[1], RP = (rr[2] && rr[2].reports) || [];
      var gain = d.first10 != null && d.last10 != null && d.scored >= 4 ? d.last10 - d.first10 : null, on = d.rules.filter(function (r) { return r.on; }).length;
      var tile = function (k, v, s) { return '<div class="card" style="flex:1;min-width:170px;padding:14px"><div class="muted" style="font-size:12px;letter-spacing:.04em">' + k + '</div><div style="font-size:26px;font-weight:800;margin:4px 0">' + v + '</div><div class="muted" style="font-size:12.5px">' + s + '</div></div>'; };
      V().innerHTML =
        '<div class="card"><h2 style="margin:0 0 4px">🧠 Champ\'s learning</h2><p class="muted" style="margin:0;font-size:13.5px;line-height:1.5">Every piece Champ writes is a step on a trajectory. Each earns a reward: the automatic checks (gaps left “to confirm”, flagged statements, parts missing), how much of a draft you took, and your 👍 / 👎. ' +
        'Rewards decide which writing approach Champ uses next (the best is used more, the others still tried now and then) and which learned rules stay on; your reasons become new rules. The model\'s own weights are not changed: the pairs of rejected and preferred text are kept, ready to fine-tune a model later.</p></div>' +
        '<div class="row" style="gap:12px;margin:12px 0;flex-wrap:wrap">' + tile('PIECES SCORED', d.scored, d.episodes + ' written in all') + tile('QUALITY NOW', d.last10 != null ? d.last10 + '/100' : '–', 'average of the last 10') +
        tile('SINCE THE START', gain == null ? '–' : (gain >= 0 ? '+' : '') + gain + ' points', d.first10 != null ? 'the first 10 averaged ' + d.first10 + '/100' : 'after a few pieces') + tile('RULES IN USE', on + (d.shared.length ? ' + ' + d.shared.length : ''), (d.shared.length ? d.shared.length + ' from GKH; ' : '') + d.pending + ' reason' + (d.pending === 1 ? '' : 's') + ' waiting') + tile('TRAINING PAIRS', d.pairs, 'rejected and preferred text') + '</div>' +
        '<div class="card"><h3 style="margin:0 0 2px">Our ESG reports: the road to ' + ((B && B.target) || 85) + '</h3><p class="muted" style="margin:0 0 8px;font-size:13px">How each report scores today against leading published reports.</p>' + benchChart(RP, B) + histChart(RP, B) + '</div>' +
        '<div class="card" style="margin-top:12px"><h3 style="margin:0 0 2px">Champ\'s writing checks, piece by piece</h3><p class="muted" style="margin:0 0 8px;font-size:13px">Each dot is one piece Champ wrote, scored 0 to 100 on its automatic checks (gaps left “to confirm”, flagged statements, missing parts) and your 👍 / 👎. This is a different measure from the scorecard above: it shows whether Champ\'s writing is getting cleaner.</p>' + chart(d.traj) + '</div>' + libCard(B) +
        '<div class="card" style="margin-top:12px"><h3 style="margin:0 0 8px">Writing approaches (the variants competing)</h3><div class="table-wrap"><table class="sc-table"><thead><tr><th>Kind of writing</th><th>Pieces</th><th>Average</th><th>Approaches: pieces, average</th></tr></thead><tbody>' +
          d.slots.map(function (s) { return '<tr><td><b>' + esc(s.name) + '</b></td><td>' + s.n + '</td><td>' + (s.avg == null ? '–' : s.avg + '/100') + '</td><td style="font-size:13px">' + s.arms.map(function (a) { return esc(a.name) + ': ' + a.n + (a.mean == null ? '' : ', ' + Math.round(100 * a.mean)); }).join(' · ') + '</td></tr>'; }).join('') + '</tbody></table></div></div>' +
        '<div class="card" style="margin-top:12px"><div class="row" style="align-items:center;gap:8px;flex-wrap:wrap"><h3 style="margin:0">Rules Champ has learned</h3><span class="sp"></span><button class="btn btn-sm" id="lrNew" type="button">＋ Add a rule</button></div>' +
          '<p class="muted" style="font-size:12.5px;margin:6px 0 8px">Champ follows the best-scoring rules that are on (up to 12 at a time). A rule Champ learned is switched off by itself if the writing that follows it keeps scoring below the rest; yours stay until you switch them off. Rules are about method and style only, never a client\'s figures.</p>' +
          (d.rules.length ? '<div class="table-wrap"><table class="sc-table"><thead><tr><th>Rule</th><th>For</th><th>From</th><th>Score</th><th></th></tr></thead><tbody>' + d.rules.map(function (r) {
            return '<tr data-rule="' + esc(r.id) + '"' + (r.on ? '' : ' style="opacity:.55"') + '><td>' + esc(r.rule) + (r.offWhy ? '<br><small class="muted">' + esc(r.offWhy) + '</small>' : '') + '</td><td class="nowrap" style="font-size:12.5px">' + esc(r.slot === 'docs' ? 'Reports and statements' : SLOTN[r.slot] || 'All writing') + '</td><td style="font-size:12.5px">' + esc(r.by === 'person' ? 'You' : r.by === 'review' ? '🎓 ' + (r.from || 'Expert review') : r.by === 'sample' ? '📄 ' + (r.from || 'GKH sample') : 'Champ (' + (r.from || '') + ')') + '<br><small class="muted">' + esc(when(r.at)) + '</small></td>' +
              '<td>' + (r.n ? Math.round(100 * r.sum / r.n) + '/100<br><small class="muted">' + r.n + ' piece' + (r.n === 1 ? '' : 's') + '</small>' : '<small class="muted">not used yet</small>') + '</td><td class="nowrap"><button class="btn btn-sm" data-ron type="button">' + (r.on ? 'Switch off' : 'Switch on') + '</button> <button class="btn btn-sm us-del" data-rdel type="button" title="Remove">🗑</button></td></tr>'; }).join('') + '</tbody></table></div>'
            : '<div class="empty">No rules yet. Rate a statement or report with 👎 and a reason, or add one yourself.</div>') +
          (d.shared.length ? '<p class="muted" style="font-size:12.5px;margin:10px 0 0">Also followed here, from GKH: ' + d.shared.map(function (r) { return esc(r.rule); }).join(' · ') + '</p>' : '') + '</div>' +
        '<div class="card" style="margin-top:12px"><div class="row" style="align-items:center;gap:8px;flex-wrap:wrap"><h3 style="margin:0">Latest pieces</h3><span class="sp"></span><button class="btn btn-sm" id="lrPairs" type="button"' + (d.pairs ? '' : ' disabled') + '>⬇ Training pairs (JSONL)</button></div><div class="table-wrap"><table class="sc-table"><thead><tr><th>When</th><th>Kind</th><th>Approach</th><th>Automatic</th><th>Yours</th><th>Reward</th><th>Note</th></tr></thead><tbody>' +
          (d.recent.length ? d.recent.map(function (e) { return '<tr><td class="nowrap">' + esc(when(e.at)) + '</td><td>' + esc(SLOTN[e.slot] || e.slot) + '</td><td>' + esc(e.v) + '</td><td>' + (e.auto == null ? '–' : e.auto) + '</td><td>' + (e.human == null ? '–' : e.slot === 'report' || e.slot === 'statement' ? (e.human ? '👍' : '👎') : Math.round(100 * e.human) + '% taken') + '</td><td><b>' + (e.r == null ? '–' : e.r) + '</b></td><td style="font-size:12.5px">' + esc((e.redo ? 'Written again soon after. ' : '') + (e.why || '')) + '</td></tr>'; }).join('') : '<tr><td colspan="7" class="muted">Nothing written yet.</td></tr>') + '</tbody></table></div></div>';
      wire(d); wireLib(B);
    }).catch(function (e) { V().innerHTML = '<div class="empty">' + esc(e.message) + '</div>'; });
  }
  function wire(d) {
    var nb = $('#lrNew'); if (nb) nb.onclick = function () {
      M.modal('<h2>＋ A rule for Champ</h2><form id="lrF" class="us-form"><label class="full">The rule <small class="muted">(one sentence, starting with a verb)</small><textarea name="rule" rows="3" maxlength="260" required placeholder="e.g. Give every emissions figure its scope, boundary and year"></textarea></label><label class="full">For<select name="slot"><option value="">All of Champ\'s writing</option><option value="docs">Reports and statements</option><option value="govFill">Governance register drafts</option><option value="matFill">Material topic drafts</option></select></label><div class="actions full" style="justify-content:flex-end"><button class="btn" data-close type="button">Cancel</button><button class="btn btn-gold" type="submit">Add the rule</button></div></form>');
      var F = $('#lrF'); F.onsubmit = function (e) { e.preventDefault(); api('esgLearnRule', { rule: F.rule.value.trim(), slot: F.slot.value }).then(function () { M.closeModal(); toast('🧠 Rule added'); page(); }).catch(fail); };
    };
    V().querySelectorAll('tr[data-rule]').forEach(function (tr) { var id = tr.getAttribute('data-rule'), r = d.rules.filter(function (x) { return x.id === id; })[0];
      tr.querySelector('[data-ron]').onclick = function () { api('esgLearnRule', { id: id, on: !r.on }).then(page).catch(fail); };
      tr.querySelector('[data-rdel]').onclick = function () { M.confirmBox('Remove this rule?', r.rule, 'Remove').then(function (ok) { if (ok) api('esgLearnRule', { id: id, del: true }).then(page).catch(fail); }); }; });
    var pb = $('#lrPairs'); if (pb) pb.onclick = function () { api('esgLearnPairs').then(function (r) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([r.jsonl], { type: 'application/jsonl' })); a.download = 'champ-training-pairs.jsonl'; document.body.appendChild(a); a.click(); a.remove(); }).catch(fail); };
  }
  /* ---------- 📚 the benchmark library: the best published reports, scored on the same 30-practice scorecard as Champ's ---------- */
  function libCard(B) {
    if (!B) return '';
    var me = M.me || {}, L = B.list || [], edit = !me.env;
    return '<div class="card" style="margin-top:12px"><div class="row" style="align-items:center;gap:8px;flex-wrap:wrap"><h3 style="margin:0">📚 Benchmark library</h3><span class="muted" style="font-size:12.5px">' + B.scored + ' scored' + (B.median != null ? ' · median ' + B.median + ' · top quarter ' + B.top : '') + '</span><span class="sp"></span>' + (edit ? '<button class="btn btn-sm btn-gold" id="bkOwn" type="button">＋ One of our sample reports</button> <button class="btn btn-sm" id="bkUp" type="button">＋ A published report (PDF)</button> <button class="btn btn-sm" id="bkLink" type="button">＋ Suggest by link</button>' : '') + '</div>' +
      '<p class="muted" style="font-size:12.5px;margin:6px 0 8px">Leading published reports, each read once by Champ and scored on the 100-point scorecard below (37 practices in 8 weighted categories). Only the scores and a short note of where each practice was found are kept, never the report\'s wording. Each ESG report and statement is set against its peers: the same sector and country when there are 3 or more, then the sector, then the whole library. Suggested reports are scored once you add their PDF. The files themselves are kept in Champ\'s file storage. <b>Our sample reports</b> (written by GKH) also teach Champ how GKH writes: Champ draws out up to six writing rules from each (never a client\'s figures or names) and adds them to the rules below.</p>' +
      '<div class="table-wrap"><table class="sc-table"><thead><tr><th>Report</th><th>Sector</th><th>Country</th><th>Score</th><th></th></tr></thead><tbody>' + (L.length ? L.map(function (b) {
        return '<tr data-bk="' + esc(b.id) + '"><td><b>' + esc(b.company) + '</b>' + (b.own ? ' <span class="pill" style="font-size:11px">GKH sample</span>' : '') + '<br><small class="muted">' + esc(b.title || '') + (b.year ? ' · ' + esc(b.year) : '') + (b.url ? ' · <a href="' + esc(b.url) + '" target="_blank" rel="noopener">site</a>' : '') + '</small></td><td>' + esc(b.sector || '') + '</td><td>' + esc(b.country || '') + '</td>' +
          '<td>' + (b.status === 'scored' ? '<b>' + b.total + '</b>/100' : '<small class="muted">' + (b.approved ? 'approved: add its PDF' : 'suggested by ' + esc(b.source === 'Champ suggested' ? 'Champ' : 'you')) + '</small>') + '</td><td class="nowrap">' +
          (edit ? (b.r2 ? '<button class="btn btn-sm" data-bkfile type="button" title="Download the file">⬇</button> ' : '') + (b.status === 'scored' ? '<button class="btn btn-sm" data-bkview type="button">Notes</button> ' : (b.approved ? '' : '<button class="btn btn-sm" data-bkok type="button">✓ Approve</button> ') + '<button class="btn btn-sm btn-gold" data-bkpdf type="button">Add its PDF</button> ') + '<button class="btn btn-sm us-del" data-bkdel type="button" title="Remove">🗑</button>' : '') + '</td></tr>'; }).join('') : '<tr><td colspan="5" class="muted">No benchmark reports yet.</td></tr>') + '</tbody></table></div>' +
      '<details style="margin-top:10px"><summary style="cursor:pointer;font-weight:600">The 100-point scorecard: 8 weighted categories, 37 practices, and how many leaders show each</summary><div class="table-wrap"><table class="sc-table" style="margin-top:6px"><thead><tr><th>Category (weight)</th><th>Practice</th><th>Leaders showing it</th></tr></thead><tbody>' +
        B.crit.map(function (c) { var w = (B.cats || []).filter(function (x) { return x.name === c.area; })[0]; return '<tr><td style="font-size:12.5px">' + esc(c.area) + (w ? ' (' + w.weight + ')' : '') + '</td><td>' + esc(c.practice) + '</td><td>' + (c.leaders == null ? '–' : c.leaders + '%') + '</td></tr>'; }).join('') + '</tbody></table></div></details></div>';
  }
  function benchPick(t) { var cap = 110000; if (t.length <= cap) return t; var want = /sustainab|emission|scope [123]|tco2|greenhouse|target|net.?zero|base year|energy|water|waste|employee|safety|injur|ltifr|training|board|director|independent|remunerat|corruption|whistle|assur|materiality|scenario|transition|risk|index|gri|ifrs|tcfd|esrs|methodolog|estimat/i;
    var out = [t.slice(0, 25000)], n = 25000; t.slice(25000).split(/\n{2,}|\[page \d+\]/).forEach(function (p) { if (n >= cap || !want.test(p)) return; p = p.trim().slice(0, 2500); out.push(p); n += p.length + 2; }); var s0 = out.join('\n\n'); while (new Blob([s0]).size > 230000) s0 = s0.slice(0, Math.floor(s0.length * 0.85)); return s0; }
  function bgJob(payload, done, err) {   // a background AI job, then ask how it is going until it is done
    var id = 'bk' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); payload.id = id;
    fetch('/.netlify/functions/planai-background', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-MBS-Admin': '1' }, credentials: 'same-origin', body: JSON.stringify(payload) }).catch(function () {});
    var n = 0, poll = function () { api('esgAiStatus', { id: id }).then(function (r) { if (r.status === 'done') return done(r.esg || {}); if (r.status === 'error') return err(new Error(r.error || 'The AI could not finish.')); if (++n > 150) return err(new Error('This is taking too long. Try again.')); setTimeout(poll, 3000); }).catch(function () { if (++n > 150) return err(new Error('Lost touch with the server.')); setTimeout(poll, 3000); }); };
    setTimeout(poll, 3000);
  }
  function readPdf(bid, own) {
    var inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.pdf,.docx,.txt';
    inp.onchange = function () { var f = inp.files[0]; if (!f) return;
      M.modal('<h2>📚 Reading ' + esc(f.name) + '</h2><p class="ask-think" id="bkMsg" style="margin:10px 0">Reading the document…</p><div class="actions" style="justify-content:flex-end"><button class="btn" data-close type="button">Close</button></div>');
      var msg = function (t) { var m = $('#bkMsg'); if (m) m.textContent = t; };
      // the file goes to storage while it is read; the scoring waits for both
      var store = api('esgBenchUpload', { name: f.name }).then(function (u) { if (!u || !u.r2) return null; return fetch(u.url, { method: 'PUT', headers: { 'Content-Type': f.type || 'application/octet-stream' }, body: f }).then(function (x) { if (!x.ok) throw new Error('The file could not be stored (' + x.status + ')'); return u.key; }); });
      Promise.all([M.readDoc(f, function (k, n) { if (n > 3) msg('Reading page ' + k + ' of ' + n + '…'); }), store]).then(function (rr) { var x = rr[0], key = rr[1];
        msg('✨ Champ is scoring it on the 37 practices' + (own ? ' and learning how it is written' : '') + ' (a long report takes a minute or two)…');
        bgJob({ mode: 'esgBenchRead', bid: bid || '', text: benchPick(String(x.text || '')), file: f.name, own: !!own, r2: key || '', size: f.size }, function (r) { M.closeModal(); toast('📚 ' + ((r.report || {}).company || 'Report') + ' scored ' + ((r.report || {}).total || 0) + '/100' + (r.lessons ? '; Champ learned ' + r.lessons + ' writing rule' + (r.lessons === 1 ? '' : 's') + ' from it' : '') + (key ? '' : ' (the file itself was not kept: file storage is not set up)')); page(); }, function (e) { msg(e.message); }); }).catch(function (e) { msg(e.message); }); };
    inp.click();
  }
  function wireLib(B) {
    if (!B) return; var L = B.list || [];
    var up = $('#bkUp'); if (up) up.onclick = function () { readPdf('', false); };
    var ow = $('#bkOwn'); if (ow) ow.onclick = function () { readPdf('', true); };
    var ln = $('#bkLink'); if (ln) ln.onclick = function () {
      M.modal('<h2>＋ Suggest a benchmark report</h2><form id="bkF" class="us-form"><label>Company<input name="company" required maxlength="120"></label><label>Report<input name="title" maxlength="160" placeholder="e.g. Sustainability Report 2025"></label><label>Sector<input name="sector" maxlength="80"></label><label>Country<input name="country" maxlength="60"></label><label class="full">Link<input name="url" type="url" maxlength="400" placeholder="https://"></label><div class="actions full" style="justify-content:flex-end"><button class="btn" data-close type="button">Cancel</button><button class="btn btn-gold" type="submit">Add it</button></div></form>');
      var F = $('#bkF'); F.onsubmit = function (e) { e.preventDefault(); api('esgBenchAdd', { company: F.company.value, title: F.title.value, sector: F.sector.value, country: F.country.value, url: F.url.value }).then(function () { M.closeModal(); page(); }).catch(fail); }; };
    V().querySelectorAll('tr[data-bk]').forEach(function (tr) { var id = tr.getAttribute('data-bk'), b = L.filter(function (x) { return x.id === id; })[0]; if (!b) return;
      var q = function (s0) { return tr.querySelector(s0); };
      if (q('[data-bkok]')) q('[data-bkok]').onclick = function () { api('esgBenchEdit', { id: id, approve: true }).then(page).catch(fail); };
      if (q('[data-bkpdf]')) q('[data-bkpdf]').onclick = function () { readPdf(id, false); };
      if (q('[data-bkfile]')) q('[data-bkfile]').onclick = function () { api('esgBenchFile', { id: id }).then(function (r) { window.open(r.url, '_blank', 'noopener'); }).catch(fail); };
      if (q('[data-bkdel]')) q('[data-bkdel]').onclick = function () { M.confirmBox('Remove ' + b.company + ' from the library?', 'Its scores leave the benchmark.', 'Remove').then(function (ok) { if (ok) api('esgBenchEdit', { id: id, del: true }).then(page).catch(fail); }); };
      if (q('[data-bkview]')) q('[data-bkview]').onclick = function () {
        M.modal('<h2>📚 ' + esc(b.company) + ' · ' + b.total + '/100</h2><p class="muted" style="font-size:12.5px">' + esc(b.title || '') + (b.year ? ' · ' + esc(b.year) : '') + ' · scored ' + new Date(b.scoredAt).toLocaleDateString() + '</p><div style="max-height:60vh;overflow:auto"><table class="sc-table"><tbody>' +
          B.crit.map(function (c) { var v = (b.scores || {})[c.id]; return '<tr><td>' + (v === 1 ? '✅' : v === 0.5 ? '◐' : '–') + '</td><td><b>' + esc(c.practice) + '</b><br><small class="muted">' + esc((b.notes || {})[c.id] || '') + '</small></td></tr>'; }).join('') + '</tbody></table></div><div class="actions" style="justify-content:flex-end"><button class="btn btn-gold" data-close type="button">Done</button></div>'); };
    });
  }
  M.addView('learning', 'Champ\'s learning', page, 'learning');
})();
