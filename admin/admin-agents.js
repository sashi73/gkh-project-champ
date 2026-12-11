/* GKH Project Champ: 🤖 Admin › Agent console. The AI agents that work for GKH (ESG Radar first): what each one does, where it
   runs, its schedule, its status, its last run and its log. Pause or resume one, retire it (its history stays, for audit), or pause
   them all. Each agent asks Champ before it runs (and stops when paused) and reports when it is done, with a key made here.
   The owner only. */
(function () {
  'use strict';
  var M = window.MBS; if (!M) return;
  var api = M.api, esc = M.esc, fail = M.fail, toast = M.toast, $ = M.$;
  var when = function (t) { return t ? new Date(t).toLocaleString('en-AU', { timeZone: 'Australia/Sydney', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : ''; };
  var ago = function (t) { if (!t) return ''; var m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' d ago'; };
  var ST = { on: ['On', 'ag-on'], paused: ['Paused', 'ag-pause'], retired: ['Retired', 'ag-ret'] };
  var S = { open: {} };

  function page() {
    var el = $('#view');
    if (!(M.me && M.me.owner)) { el.innerHTML = '<div class="card noaccess"><h2>🔒 Owner only</h2><p class="muted">The Agent console is for the owner login.</p></div>'; return; }
    el.innerHTML = '<div class="empty">Loading the agents…</div>';
    return api('agentList', {}).then(draw).catch(fail);
  }
  function draw(d) {
    var el = $('#view'); if (!el || location.hash.indexOf('#agents') !== 0) return; S.d = d;
    var A = d.agents || [], live = A.filter(function (a) { return a.status !== 'retired'; }), need = A.filter(function (a) { return a.health && a.health.attention; });
    var runs7 = A.reduce(function (n, a) { return n + (a.runs || []).filter(function (r) { return Date.now() - r.at < 7 * 864e5; }).length; }, 0);
    el.innerHTML =
      '<div class="ag-head"><div><h1 style="margin:0">🤖 Agent console</h1><p class="muted" style="margin:4px 0 0">Every AI agent working for GKH: what it does, when it runs, what it did. Pause, resume or retire any of them here.</p></div>' +
      '<button type="button" class="btn ' + (d.pauseAll ? 'btn-gold' : 'btn-danger') + '" id="agAll">' + (d.pauseAll ? '▶ Resume all agents' : '⏸ Pause all agents') + '</button></div>' +
      (d.pauseAll ? '<div class="ag-banner">⏸ <b>All agents are paused</b>' + (d.pauseAllBy ? ' by ' + esc(d.pauseAllBy) : '') + (d.pauseAllAt ? ', ' + esc(when(d.pauseAllAt)) : '') + '. Each agent asks Champ before it runs and stops while this is on.</div>' : '') +
      '<div class="cs-tiles"><div class="cs-tile cs-green"><span>Agents working</span><b>' + live.filter(function (a) { return a.status === 'on'; }).length + '</b><small>' + live.length + ' active, ' + (A.length - live.length) + ' retired</small></div>' +
      '<div class="cs-tile' + (need.length ? ' cs-red' : '') + '"><span>Need you</span><b>' + need.length + '</b><small>a failed run or a missed schedule</small></div>' +
      '<div class="cs-tile"><span>Runs this week</span><b>' + runs7 + '</b><small>reported to Champ</small></div>' +
      '<div class="cs-tile"><span>Agent keys</span><b>' + (d.keys || []).length + '</b><small>' + ((d.keys || []).length ? 'for agents to check in' : 'make one so agents can check in') + '</small></div></div>' +
      A.map(card).join('') + keysCard(d) + howCard();
    wire(d);
  }
  function card(a) {
    var h = a.health || {}, last = h.last, st = ST[a.status] || ST.on, open = !!S.open[a.id];
    return '<div class="card ag-card' + (a.status === 'retired' ? ' ag-retired' : '') + '" data-ag="' + esc(a.id) + '">' +
      '<div class="ag-top"><div style="flex:1;min-width:260px"><h2 style="margin:0">' + esc(a.name) + ' <span class="ag-st ' + st[1] + '">' + st[0] + '</span>' + (h.attention ? ' <span class="ag-st ag-warn">Needs you</span>' : '') + '</h2>' +
      '<p style="margin:6px 0 0">' + esc(a.job || '') + '</p>' + (a.reason && a.status !== 'on' ? '<p class="muted" style="margin:6px 0 0">' + (a.status === 'retired' ? 'Retired' : 'Paused') + (a.changedBy ? ' by ' + esc(a.changedBy) : '') + (a.changedAt ? ', ' + esc(when(a.changedAt)) : '') + ': ' + esc(a.reason) + '</p>' : '') + '</div>' +
      '<div class="ag-acts">' + (a.inChamp && a.status === 'on' && !(S.d || {}).pauseAll ? '<button type="button" class="btn btn-sm btn-gold" data-agn>▶ Run now</button>' : '') + (a.status === 'on' ? '<button type="button" class="btn btn-sm" data-agp>⏸ Pause</button>' : a.status === 'paused' ? '<button type="button" class="btn btn-sm btn-gold" data-agr>▶ Resume</button>' : '') +
      (a.status !== 'retired' ? ' <button type="button" class="btn btn-sm" data-age>✏ Edit</button> <button type="button" class="btn btn-sm btn-danger" data-agx>Retire</button>' : '') + '</div></div>' +
      '<div class="ag-grid"><div><span>Where it runs</span><b>' + esc(a.where || '–') + '</b></div><div><span>Schedule</span><b>' + esc(a.schedule || '–') + '</b></div><div><span>Output</span><b>' + esc(a.outputs || '–') + '</b></div>' +
      '<div><span>Last run</span><b>' + (last ? (last.ok ? '✓ ' : '✕ ') + esc(when(last.at)) + ' <small class="muted">(' + esc(ago(last.at)) + ')</small>' : '<span class="muted">No run reported yet</span>') + '</b></div></div>' +
      (h.why ? '<p class="ag-why">⚠ ' + esc(h.why) + '</p>' : '') +
      (last && (last.lead || last.summary) ? '<p class="ag-last">' + (last.edition ? '<b>Edition ' + esc(last.edition) + '</b> · ' : '') + esc(last.lead || '') + (last.recipients ? ' · sent to ' + last.recipients : '') + '</p>' : '') +
      '<details class="ag-log"' + (open ? ' open' : '') + ' data-agl><summary>Run log (' + (a.runCount || 0) + ')</summary>' +
      ((a.runs || []).length ? '<div class="table-wrap"><table><thead><tr><th>When</th><th>Result</th><th>Edition</th><th>Lead / summary</th><th>Sent to</th></tr></thead><tbody>' + a.runs.map(function (r) {
        return '<tr><td class="nowrap">' + esc(when(r.at)) + '</td><td>' + (r.skipped ? '<span class="ag-st ag-pause">Skipped</span>' : r.ok ? '<span class="ag-st ag-on">OK</span>' : '<span class="ag-st ag-warn">Failed</span>') + '</td><td>' + esc(r.edition || '') + '</td><td>' + esc(r.lead || r.summary || '') + (r.error ? '<br><small class="err">' + esc(r.error) + '</small>' : '') + (r.source ? '<br><small><a href="' + esc(r.source) + '" target="_blank" rel="noopener">source</a></small>' : '') + '</td><td>' + (r.recipients || '') + '</td></tr>'; }).join('') + '</tbody></table></div>'
        : '<p class="muted" style="margin:8px 0 0">Nothing reported yet. The agent reports here after each run once it has a key (below).</p>') + '</details></div>';
  }
  function keysCard(d) {
    var K = d.keys || [];
    return '<div class="card"><div class="ag-top"><div style="flex:1"><h2 style="margin:0">🔑 Agent keys</h2><p class="muted" style="margin:4px 0 0">An agent uses a key to ask Champ whether it may run, and to report what it did. A key is shown once; Champ keeps only a fingerprint. Revoke a key and the agents using it can no longer check in.</p></div>' +
      '<button type="button" class="btn btn-sm btn-gold" id="agKey">＋ Make a key</button></div>' +
      (K.length ? '<div class="table-wrap"><table><thead><tr><th>Key</th><th>Label</th><th>Made</th><th>Last used</th><th></th></tr></thead><tbody>' + K.map(function (k) { return '<tr><td><code>' + esc(k.id) + '</code></td><td>' + esc(k.label) + '</td><td>' + esc(when(k.at)) + (k.by ? '<br><small class="muted">' + esc(k.by) + '</small>' : '') + '</td><td>' + (k.used ? esc(ago(k.used)) : '<span class="muted">never</span>') + '</td><td><button type="button" class="btn btn-sm" data-agk="' + esc(k.id) + '">Revoke</button></td></tr>'; }).join('') + '</tbody></table></div>' : '<p class="muted" style="margin:8px 0 0">No keys yet.</p>') + '</div>';
  }
  function howCard() {
    return '<details class="card ag-how"><summary><b>How the agents connect</b></summary><p>Before a run, an agent sends <code>POST /.netlify/functions/agent-hook</code> with <code>{ "action": "check", "agent": "esg-radar" }</code> and its key (<code>Authorization: Bearer cak_…</code>). Champ answers <code>go: false</code> when the agent is paused or retired, or when all agents are paused, and the agent stops. After the run it sends <code>{ "action": "report", "agent": "esg-radar", "ok": true, "edition": "02", "lead": "…", "recipients": 9 }</code>. An agent that reports under a new name is added here by itself.</p><p class="muted">Changing when an agent runs is done where it is scheduled (for ESG Radar: Claude\'s scheduled tasks); update its Schedule line here with ✏ Edit so the console stays right.</p></details>';
  }
  function wire(d) {
    var el = $('#view');
    $('#agAll').onclick = function () { var on = !d.pauseAll; M.confirmBox(on ? 'Pause all agents?' : 'Resume all agents?', on ? 'Every agent stops at its next check-in until you resume them.' : 'Agents that are switched on run again at their next scheduled time.', on ? 'Pause all' : 'Resume all', on).then(function (ok) { if (ok) api('agentPauseAll', { on: on }).then(function (r) { toast(on ? '⏸ All agents paused' : '▶ Agents resumed'); draw(r); }).catch(fail); }); };
    el.querySelectorAll('[data-ag]').forEach(function (c) { var id = c.getAttribute('data-ag'), a = (d.agents || []).filter(function (x) { return x.id === id; })[0];
      var set = function (status, reason) { api('agentSet', { id: id, status: status, reason: reason || '' }).then(function (r) { toast(status === 'on' ? '▶ ' + a.name + ' resumed' : status === 'paused' ? '⏸ ' + a.name + ' paused' : a.name + ' retired'); draw(r); }).catch(fail); };
      var b = c.querySelector('[data-agn]'); if (b) b.onclick = function () { b.disabled = true; api('agentRunNow', { id: id }).then(function () { toast('▶ ' + a.name + ' started: its run appears here in a minute or two'); setTimeout(function () { api('agentList').then(draw).catch(function () {}); }, 45000); }).catch(function (e) { b.disabled = false; fail(e); }); };
      b = c.querySelector('[data-agp]'); if (b) b.onclick = function () { set('paused', 'Paused from the Agent console'); };
      b = c.querySelector('[data-agr]'); if (b) b.onclick = function () { set('on'); };
      b = c.querySelector('[data-agx]'); if (b) b.onclick = function () {
        M.modal('<h2>Retire ' + esc(a.name) + '?</h2><p>It stops for good. Its history stays readable here, for audit.</p><label class="full">Why it is retired<textarea id="agWhy" rows="3" maxlength="300" placeholder="e.g. Replaced by the weekly digest"></textarea></label><div class="actions" style="justify-content:flex-end"><button class="btn" data-close type="button">Cancel</button><button class="btn btn-danger" id="agWhyGo" type="button">Retire it</button></div>');
        $('#agWhyGo').onclick = function () { var w = $('#agWhy').value.trim(); if (!w) return toast('Give a reason for retiring it', true); M.closeModal(); set('retired', w); }; };
      b = c.querySelector('[data-age]'); if (b) b.onclick = function () {
        M.modal('<h2>✏ ' + esc(a.name) + '</h2><form id="agF" class="us-form"><label class="full">Name<input name="name" maxlength="80" value="' + esc(a.name) + '"></label><label class="full">What it does<textarea name="job" rows="3" maxlength="300">' + esc(a.job || '') + '</textarea></label><label class="full">Where it runs<input name="where" maxlength="120" value="' + esc(a.where || '') + '"></label><label class="full">Schedule<input name="schedule" maxlength="120" value="' + esc(a.schedule || '') + '"></label><label>Runs every (hours)<input name="everyH" type="number" min="1" max="744" value="' + esc(String(a.everyH || 24)) + '"></label><label class="full">Output<input name="outputs" maxlength="200" value="' + esc(a.outputs || '') + '"></label><div class="actions full" style="justify-content:flex-end"><button class="btn" data-close type="button">Cancel</button><button class="btn btn-gold" type="submit">Save</button></div></form>');
        var F = $('#agF'); F.onsubmit = function (e) { e.preventDefault(); api('agentEdit', { id: id, f: { name: F.name.value, job: F.job.value, where: F.where.value, schedule: F.schedule.value, everyH: F.everyH.value, outputs: F.outputs.value } }).then(function (r) { M.closeModal(); toast('Saved'); draw(r); }).catch(fail); }; };
      var lg = c.querySelector('[data-agl]'); if (lg) lg.ontoggle = function () { S.open[id] = lg.open; }; });
    $('#agKey').onclick = function () { api('agentKeyMake', { label: 'ESG Radar and other agents' }).then(function (r) { draw(r);
      M.modal('<h2>🔑 Your new agent key</h2><p>Copy it now: Champ shows it only once.</p><p><code id="agSecret" style="word-break:break-all;font-size:14px">' + esc(r.made.secret) + '</code></p><p class="muted">Give it to the agent (for ESG Radar: ask Claude to add it to the daily task).</p><div class="actions" style="justify-content:flex-end"><button class="btn" type="button" id="agCopy">Copy</button><button class="btn btn-gold" data-close type="button">Done</button></div>');
      $('#agCopy').onclick = function () { try { navigator.clipboard.writeText(r.made.secret).then(function () { toast('Copied'); }); } catch (e) { toast('Select the key and copy it', true); } }; }).catch(fail); };
    el.querySelectorAll('[data-agk]').forEach(function (b) { b.onclick = function () { var id = b.getAttribute('data-agk'); M.confirmBox('Revoke key ' + id + '?', 'Agents using it can no longer check in or report.', 'Revoke', true).then(function (ok) { if (ok) api('agentKeyRevoke', { id: id }).then(function (r) { toast('Key revoked'); draw(r); }).catch(fail); }); }; });
  }
  M.addView('agents', 'Agent console', page);
})();
