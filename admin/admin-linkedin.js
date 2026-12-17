/* GKH Project Champ: 💼 Admin › LinkedIn library. Every LinkedIn post and article GKH writes (ESG Radar's daily post, the Week in ESG
   article, posts pasted in by hand), kept in Champ's store for research: search it, open a post, record its link and how it did,
   and export the whole corpus as JSONL to study what works and refine the writing model. Data: netlify/lib/linkedin.mjs. The owner only. */
(function () {
  'use strict';
  var M = window.MBS; if (!M) return;
  var api = M.api, esc = M.esc, fail = M.fail, toast = M.toast, $ = M.$;
  var S = { q: '' };
  var dmy = function (d) { return /^\d{4}-\d{2}-\d{2}$/.test(d || '') ? new Date(d + 'T00:00:00Z').toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : ''; };
  var AG = { 'esg-radar': 'ESG Radar', 'week-in-esg': 'Week in ESG', manual: 'Added by hand' };

  function page() {
    var el = $('#view');
    if (!(M.me && M.me.owner)) { el.innerHTML = '<div class="card noaccess"><h2>🔒 Owner only</h2><p class="muted">The LinkedIn library is for the owner login.</p></div>'; return; }
    el.innerHTML = '<div class="empty">Loading the LinkedIn library…</div>';
    return load();
  }
  function load() { return api('liList', { q: S.q }).then(draw).catch(fail); }
  function draw(d) {
    var el = $('#view'); if (!el || location.hash.indexOf('#linkedin') !== 0) return; S.d = d;
    el.innerHTML = '<div class="ag-head"><div><h1 style="margin:0">💼 LinkedIn library</h1><p class="muted" style="margin:4px 0 0">Every LinkedIn post and article GKH writes, kept in Champ (Blobs or the database, and the nightly backup) as a research corpus: what we said, when, and how it did.</p></div>' +
      '<div class="row" style="gap:8px"><button class="btn" type="button" id="liExp">⬇ Export for research (JSONL)</button><button class="btn btn-gold" type="button" id="liAdd">＋ Add a post</button></div></div>' +
      '<div class="cs-tiles"><div class="cs-tile cs-green"><span>Posts kept</span><b>' + d.total + '</b><small>from ' + (d.agents.length ? d.agents.map(function (a) { return AG[a] || a; }).join(', ') : 'no agent yet') + '</small></div><div class="cs-tile"><span>Published</span><b>' + d.published + '</b><small>with their LinkedIn link</small></div></div>' +
      '<div class="card"><input id="liQ" type="search" placeholder="Search titles, hashtags, editions" value="' + esc(S.q) + '" style="max-width:420px">' +
      (d.list.length ? '<div class="table-wrap" style="margin-top:10px"><table><thead><tr><th>Date</th><th>From</th><th>Kind</th><th>Title</th><th>Status</th><th>Reactions</th></tr></thead><tbody>' + d.list.map(function (s) {
        return '<tr data-li="' + esc(s.id) + '" style="cursor:pointer"><td class="nowrap">' + esc(dmy(s.date)) + '</td><td>' + esc(AG[s.agent] || s.agent) + (s.edition ? ' <small class="muted">' + esc(s.edition) + '</small>' : '') + '</td><td>' + esc(s.kind) + '</td><td>' + esc(s.title) + (s.tags && s.tags.length ? '<div class="muted" style="font-size:12px">' + esc(s.tags.join(' ')) + '</div>' : '') + '</td><td>' + esc(s.status) + (s.url ? ' <a href="' + esc(s.url) + '" target="_blank" rel="noopener" title="Open on LinkedIn">↗</a>' : '') + '</td><td>' + (s.reactions == null ? '–' : esc(s.reactions)) + '</td></tr>'; }).join('') + '</tbody></table></div>'
        : '<p class="muted" style="margin:10px 0 0">' + (S.q ? 'Nothing matches.' : 'No posts yet. ESG Radar and Week in ESG add theirs after each run (agent-hook, action "post"); paste older posts with ＋ Add a post.') + '</p>') + '</div>';
    var t; $('#liQ').oninput = function () { var v = this.value; clearTimeout(t); t = setTimeout(function () { S.q = v; load(); }, 300); };
    $('#liAdd').onclick = function () { edit(null); };
    $('#liExp').onclick = function () { api('liExport', {}).then(function (r) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([r.jsonl], { type: 'application/x-ndjson' })); a.download = r.name; document.body.appendChild(a); a.click(); a.remove(); }).catch(fail); };
    el.querySelectorAll('[data-li]').forEach(function (r) { r.onclick = function (e) { if (e.target.tagName === 'A') return; api('liGet', { id: r.getAttribute('data-li') }).then(function (x) { edit(x.post); }).catch(fail); }; });
  }
  function edit(p) {
    var d = S.d || {}, x = p || { kind: 'Post', status: 'Published', date: new Date().toISOString().slice(0, 10), metrics: {}, hashtags: [] }, m = x.metrics || {};
    var opt = function (L, v) { return L.map(function (o) { return '<option' + (o === v ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join(''); };
    M.modal('<h2>' + (p ? '💼 ' + esc(p.title || 'Post') : '＋ Add a LinkedIn post') + '</h2><form id="liF" class="us-form">' +
      '<label>Date<input type="date" name="date" value="' + esc(x.date || '') + '"></label><label>Kind<select name="kind">' + opt(d.kinds || ['Post', 'Article', 'Comment'], x.kind) + '</select></label><label>Status<select name="status">' + opt(d.statuses || ['Draft', 'Published', 'Not used'], x.status) + '</select></label>' +
      '<label class="full">Title<input name="title" maxlength="200" value="' + esc(x.title || '') + '"></label><label class="full">Text<textarea name="text" rows="12">' + esc(x.text || '') + '</textarea></label>' +
      '<label class="full">Hashtags<input name="hashtags" value="' + esc((x.hashtags || []).join(' ')) + '"></label><label class="full">LinkedIn link (once published)<input name="url" value="' + esc(x.url || '') + '" placeholder="https://www.linkedin.com/posts/…"></label>' +
      '<label>Impressions<input name="impressions" type="number" min="0" value="' + esc(m.impressions == null ? '' : m.impressions) + '"></label><label>Reactions<input name="reactions" type="number" min="0" value="' + esc(m.reactions == null ? '' : m.reactions) + '"></label><label>Comments<input name="comments" type="number" min="0" value="' + esc(m.comments == null ? '' : m.comments) + '"></label><label>Reposts<input name="reposts" type="number" min="0" value="' + esc(m.reposts == null ? '' : m.reposts) + '"></label>' +
      '<label class="full">Notes (what worked, what to try next)<textarea name="notes" rows="3">' + esc(x.notes || '') + '</textarea></label>' +
      ((x.sources || []).length ? '<div class="full muted" style="font-size:12px">Sources: ' + x.sources.map(function (s) { return s.url ? '<a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.title || s.url) + '</a>' : esc(s.title); }).join(' · ') + '</div>' : '') +
      '<div class="full row" style="gap:8px"><button class="btn btn-gold" type="submit">💾 Save</button>' + (p ? '<button class="btn" type="button" id="liCopy">📋 Copy text</button><button class="btn btn-danger" type="button" id="liDel" style="margin-left:auto">Delete</button>' : '') + '</div></form>');
    var F = $('#liF');
    F.onsubmit = function (e) { e.preventDefault(); var f = { date: F.date.value, kind: F.kind.value, status: F.status.value, title: F.title.value, text: F.text.value, hashtags: F.hashtags.value, url: F.url.value, notes: F.notes.value, metrics: { impressions: F.impressions.value, reactions: F.reactions.value, comments: F.comments.value, reposts: F.reposts.value } };
      if (!p) f.agent = 'manual';
      api('liSave', { id: p ? p.id : undefined, f: f }).then(function () { M.closeModal(); toast('Saved to the library'); load(); }).catch(fail); };
    var c = $('#liCopy'); if (c) c.onclick = function () { try { navigator.clipboard.writeText(p.text).then(function () { toast('Copied'); }); } catch (e) { toast('Select the text and copy it', true); } };
    var dl = $('#liDel'); if (dl) dl.onclick = function () { M.confirmBox('Delete this post from the library?', 'It is removed from Champ for good.', 'Delete', true).then(function (ok) { if (ok) api('liDelete', { id: p.id }).then(function () { M.closeModal(); load(); }).catch(fail); }); };
  }
  M.addView('linkedin', 'LinkedIn library', page);
})();
