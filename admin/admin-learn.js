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

  function chart(T) {
    if (T.length < 2) return '<div class="empty" style="padding:26px">The trajectory appears after Champ has written two or more pieces. Write a statement or a report, then rate it.</div>';
    var W = 860, H = 250, P = { l: 40, r: 14, t: 14, b: 30 }, n = T.length, x = function (i) { return P.l + (W - P.l - P.r) * (n === 1 ? 0.5 : i / (n - 1)); }, y = function (v) { return P.t + (H - P.t - P.b) * (1 - v / 100); };
    var grid = [0, 25, 50, 75, 100].map(function (v) { return '<line x1="' + P.l + '" x2="' + (W - P.r) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="currentColor" stroke-opacity=".12"/><text x="' + (P.l - 6) + '" y="' + (y(v) + 4) + '" text-anchor="end" font-size="11" fill="currentColor" fill-opacity=".6">' + v + '</text>'; }).join('');
    var dots = T.map(function (p, i) { return '<circle cx="' + x(i).toFixed(1) + '" cy="' + y(p.r).toFixed(1) + '" r="3.2" fill="' + (COL[p.slot] || '#888') + '" fill-opacity=".55"><title>' + esc(SLOTN[p.slot] || p.slot) + ', ' + when(p.at) + ': ' + p.r + '/100</title></circle>'; }).join('');
    var line = 'M' + T.map(function (p, i) { return x(i).toFixed(1) + ',' + y(p.ma).toFixed(1); }).join(' L');
    var first = T[0], last = T[n - 1];
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Quality of Champ\'s writing over time" style="width:100%;height:auto;display:block">' + grid +
      '<path d="' + line + '" fill="none" stroke="#C9A227" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>' + dots +
      '<text x="' + P.l + '" y="' + (H - 8) + '" font-size="11" fill="currentColor" fill-opacity=".6">' + esc(when(first.at)) + '</text><text x="' + (W - P.r) + '" y="' + (H - 8) + '" font-size="11" text-anchor="end" fill="currentColor" fill-opacity=".6">' + esc(when(last.at)) + '</text></svg>' +
      '<div class="row" style="gap:14px;flex-wrap:wrap;font-size:12.5px;margin-top:4px"><span><b style="color:#C9A227">━</b> Moving average (last 10)</span>' + Object.keys(SLOTN).map(function (k) { return '<span><b style="color:' + COL[k] + '">●</b> ' + SLOTN[k] + '</span>'; }).join('') + '</div>';
  }
  function page() {
    V().innerHTML = '<div class="empty">Loading…</div>';
    return api('esgLearn').then(function (d) {
      var gain = d.first10 != null && d.last10 != null && d.scored >= 4 ? d.last10 - d.first10 : null, on = d.rules.filter(function (r) { return r.on; }).length;
      var tile = function (k, v, s) { return '<div class="card" style="flex:1;min-width:170px;padding:14px"><div class="muted" style="font-size:12px;letter-spacing:.04em">' + k + '</div><div style="font-size:26px;font-weight:800;margin:4px 0">' + v + '</div><div class="muted" style="font-size:12.5px">' + s + '</div></div>'; };
      V().innerHTML =
        '<div class="card"><h2 style="margin:0 0 4px">🧠 Champ\'s learning</h2><p class="muted" style="margin:0;font-size:13.5px;line-height:1.5">Every piece Champ writes is a step on a trajectory. Each earns a reward: the automatic checks (gaps left “to confirm”, flagged statements, parts missing), how much of a draft you took, and your 👍 / 👎. ' +
        'Rewards decide which writing approach Champ uses next (the best is used more, the others still tried now and then) and which learned rules stay on; your reasons become new rules. The model\'s own weights are not changed: the pairs of rejected and preferred text are kept, ready to fine-tune a model later.</p></div>' +
        '<div class="row" style="gap:12px;margin:12px 0;flex-wrap:wrap">' + tile('PIECES SCORED', d.scored, d.episodes + ' written in all') + tile('QUALITY NOW', d.last10 != null ? d.last10 + '/100' : '–', 'average of the last 10') +
        tile('SINCE THE START', gain == null ? '–' : (gain >= 0 ? '+' : '') + gain + ' points', d.first10 != null ? 'the first 10 averaged ' + d.first10 + '/100' : 'after a few pieces') + tile('RULES IN USE', on + (d.shared.length ? ' + ' + d.shared.length : ''), (d.shared.length ? d.shared.length + ' from GKH; ' : '') + d.pending + ' reason' + (d.pending === 1 ? '' : 's') + ' waiting') + tile('TRAINING PAIRS', d.pairs, 'rejected and preferred text') + '</div>' +
        '<div class="card"><h3 style="margin:0 0 8px">The trajectory</h3>' + chart(d.traj) + '</div>' +
        '<div class="card" style="margin-top:12px"><h3 style="margin:0 0 8px">Writing approaches (the variants competing)</h3><div class="table-wrap"><table class="sc-table"><thead><tr><th>Kind of writing</th><th>Pieces</th><th>Average</th><th>Approaches: pieces, average</th></tr></thead><tbody>' +
          d.slots.map(function (s) { return '<tr><td><b>' + esc(s.name) + '</b></td><td>' + s.n + '</td><td>' + (s.avg == null ? '–' : s.avg + '/100') + '</td><td style="font-size:13px">' + s.arms.map(function (a) { return esc(a.name) + ': ' + a.n + (a.mean == null ? '' : ', ' + Math.round(100 * a.mean)); }).join(' · ') + '</td></tr>'; }).join('') + '</tbody></table></div></div>' +
        '<div class="card" style="margin-top:12px"><div class="row" style="align-items:center;gap:8px;flex-wrap:wrap"><h3 style="margin:0">Rules Champ has learned</h3><span class="sp"></span><button class="btn btn-sm" id="lrNew" type="button">＋ Add a rule</button></div>' +
          '<p class="muted" style="font-size:12.5px;margin:6px 0 8px">Champ follows the best-scoring rules that are on (up to 12 at a time). A rule Champ learned is switched off by itself if the writing that follows it keeps scoring below the rest; yours stay until you switch them off. Rules are about method and style only, never a client\'s figures.</p>' +
          (d.rules.length ? '<div class="table-wrap"><table class="sc-table"><thead><tr><th>Rule</th><th>For</th><th>From</th><th>Score</th><th></th></tr></thead><tbody>' + d.rules.map(function (r) {
            return '<tr data-rule="' + esc(r.id) + '"' + (r.on ? '' : ' style="opacity:.55"') + '><td>' + esc(r.rule) + (r.offWhy ? '<br><small class="muted">' + esc(r.offWhy) + '</small>' : '') + '</td><td class="nowrap" style="font-size:12.5px">' + esc(r.slot === 'docs' ? 'Reports and statements' : SLOTN[r.slot] || 'All writing') + '</td><td style="font-size:12.5px">' + esc(r.by === 'person' ? 'You' : 'Champ (' + (r.from || '') + ')') + '<br><small class="muted">' + esc(when(r.at)) + '</small></td>' +
              '<td>' + (r.n ? Math.round(100 * r.sum / r.n) + '/100<br><small class="muted">' + r.n + ' piece' + (r.n === 1 ? '' : 's') + '</small>' : '<small class="muted">not used yet</small>') + '</td><td class="nowrap"><button class="btn btn-sm" data-ron type="button">' + (r.on ? 'Switch off' : 'Switch on') + '</button> <button class="btn btn-sm us-del" data-rdel type="button" title="Remove">🗑</button></td></tr>'; }).join('') + '</tbody></table></div>'
            : '<div class="empty">No rules yet. Rate a statement or report with 👎 and a reason, or add one yourself.</div>') +
          (d.shared.length ? '<p class="muted" style="font-size:12.5px;margin:10px 0 0">Also followed here, from GKH: ' + d.shared.map(function (r) { return esc(r.rule); }).join(' · ') + '</p>' : '') + '</div>' +
        '<div class="card" style="margin-top:12px"><div class="row" style="align-items:center;gap:8px;flex-wrap:wrap"><h3 style="margin:0">Latest pieces</h3><span class="sp"></span><button class="btn btn-sm" id="lrPairs" type="button"' + (d.pairs ? '' : ' disabled') + '>⬇ Training pairs (JSONL)</button></div><div class="table-wrap"><table class="sc-table"><thead><tr><th>When</th><th>Kind</th><th>Approach</th><th>Automatic</th><th>Yours</th><th>Reward</th><th>Note</th></tr></thead><tbody>' +
          (d.recent.length ? d.recent.map(function (e) { return '<tr><td class="nowrap">' + esc(when(e.at)) + '</td><td>' + esc(SLOTN[e.slot] || e.slot) + '</td><td>' + esc(e.v) + '</td><td>' + (e.auto == null ? '–' : e.auto) + '</td><td>' + (e.human == null ? '–' : e.slot === 'report' || e.slot === 'statement' ? (e.human ? '👍' : '👎') : Math.round(100 * e.human) + '% taken') + '</td><td><b>' + (e.r == null ? '–' : e.r) + '</b></td><td style="font-size:12.5px">' + esc((e.redo ? 'Written again soon after. ' : '') + (e.why || '')) + '</td></tr>'; }).join('') : '<tr><td colspan="7" class="muted">Nothing written yet.</td></tr>') + '</tbody></table></div></div>';
      wire(d);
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
  M.addView('learning', 'Champ\'s learning', page, 'learning');
})();
