/* ✨ GKH Project Champ: Ask AI in the ESG & Sustainability section.
   - M.esgAi.ask(id, entity, tab): a chat about this report or ESG in general (standards, laws, CBAM, carbon markets, human rights…),
     answered from the report's own figures, jurisdiction and registers; starter questions follow the section you are on
   - M.esgAi.pick(opts): the AI's suggestions as a list to tick; only the ticked ones are added (stakeholders, RAID items, CBAM goods, carbon prices)
   Runs as a background AI job (planai-background: esgAsk / esgSuggest), through M.esgBg from admin-esg.js. Nothing is saved without the user. */
(function () {
  'use strict';
  var M = window.MBS || (window.MBS = {});
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var toast = function (m, bad) { if (M.toast) M.toast(m, bad); };
  var H = {};   // report id → the chat so far [{ q, a, sources, followups }]
  var STARTERS = {
    _: ['Which standards and laws apply to us, and what is due next?', 'What are our three biggest data gaps before assurance?', 'How do our emissions compare with our sector?', 'What should our next three sustainability actions be?'],
    carbon: ['Is our Scope 2 calculated correctly, location and market based?', 'Which emission factors should we use in our country?'],
    scope3: ['Which Scope 3 categories matter most for our industry?', 'How do we get usable data from suppliers?'],
    climate: ['Which climate scenarios should we use for IFRS S2?', 'How do we set a science-based target?'],
    rights: ['What does modern slavery law require of us here?', 'What human rights due diligence is expected in our jurisdiction?'],
    pricing: ['Does CBAM apply to us, and roughly what could it cost?', 'Which carbon taxes or emissions trading schemes cover us?'],
    credits: ['Are our carbon credits high quality (ICVCM CCP, corresponding adjustments)?', 'Can we claim carbon neutrality with these credits?'],
    avoid: ['How should we report avoided emissions without overclaiming?'],
    material: ['Explain double materiality for our industry.', 'Which topics are usually material for companies like us?'],
    stake: ['Who should we engage for our material topics?', 'Draft a stakeholder engagement plan for this year.'],
    raid: ['What are the main risks to finishing this report on time?'],
    certs: ['Which certifications would add most credibility for us?'],
    board: ['What board oversight of sustainability do investors expect?']
  };

  // the answer as safe HTML: paragraphs and "- " lists
  function fmt(t) {
    var out = '', list = false;
    String(t || '').split(/\n/).forEach(function (l) { var m = l.match(/^\s*[-•*]\s+(.*)/);
      if (m) { if (!list) { out += '<ul>'; list = true; } out += '<li>' + bold(esc(m[1])) + '</li>'; return; }
      if (list) { out += '</ul>'; list = false; } if (l.trim()) out += '<p>' + bold(esc(l)) + '</p>'; });
    return out + (list ? '</ul>' : '');
  }
  function bold(h) { return h.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>'); }

  function ask(id, e, tab) {
    var gen = 0, L = H[id] = H[id] || [], name = ((e && e.org) || {}).name || 'this report', busy = false;
    var chips = (STARTERS[tab] || []).concat(STARTERS._).slice(0, 5);
    M.modal('<div class="eai"><h2>✨ Ask AI <small class="muted">ESG and sustainability</small></h2>' +
      '<p class="muted eai-sub">Ask about <b>' + esc(name) + '</b> or ESG in general: standards, laws, CBAM, carbon markets, human rights. Answers use this report\'s figures, country and registers; check laws and dates against the current versions before you rely on them.</p>' +
      '<div class="eai-log" id="eaiLog" aria-live="polite"></div><div class="eai-chips" id="eaiChips"></div>' +
      '<form class="eai-f" id="eaiF"><textarea id="eaiQ" rows="2" maxlength="1500" placeholder="e.g. Does CBAM apply to our cement exports?" aria-label="Your question"></textarea><button class="btn btn-gold" type="submit" id="eaiGo">Ask</button></form>' +
      (L.length ? '<button type="button" class="btn btn-sm eai-clear" id="eaiClr">Start a new chat</button>' : '') + '</div>');
    var log = document.getElementById('eaiLog'), q = document.getElementById('eaiQ'), f = document.getElementById('eaiF');
    var draw = function (waiting) {
      log.innerHTML = L.map(function (x) { return '<div class="eai-q">' + esc(x.q) + '</div><div class="eai-a">' + fmt(x.a) + (x.sources && x.sources.length ? '<small class="eai-src">Based on: ' + esc(x.sources.join(' · ')) + '</small>' : '') + '</div>'; }).join('') +
        (waiting ? '<div class="eai-q">' + esc(waiting) + '</div><div class="eai-a eai-wait"><span class="spin"></span> Champ is thinking… (up to a minute)</div>' : '') +
        (!L.length && !waiting ? '<p class="muted eai-empty">Pick a question below or type your own.</p>' : '');
      var last = L[L.length - 1], fu = !waiting && last && last.followups && last.followups.length ? last.followups : waiting ? [] : chips;
      document.getElementById('eaiChips').innerHTML = fu.map(function (c) { return '<button type="button" class="ch-skchip" data-eaiq="' + esc(c) + '">' + esc(c) + '</button>'; }).join('');
      document.querySelectorAll('[data-eaiq]').forEach(function (b) { b.onclick = function () { q.value = b.getAttribute('data-eaiq'); go(); }; });
      log.scrollTop = log.scrollHeight;
    };
    var go = function () {
      var text = q.value.trim(); if (!text || busy) return; if (!M.esgBg) return toast('Reload the page to use Ask AI.', true);
      busy = true; var g = ++gen; q.value = ''; document.getElementById('eaiGo').disabled = true; draw(text);
      M.esgBg({ mode: 'esgAsk', esg: id, q: text, hist: L.slice(-4).map(function (x) { return { q: x.q, a: x.a }; }) }, function (r) {
        if (g !== gen) return;   // the chat was cleared while it was thinking
        busy = false; L.push({ q: text, a: r.answer, sources: r.sources, followups: r.followups });
        if (document.getElementById('eaiLog') === log) { document.getElementById('eaiGo').disabled = false; draw(); q.focus(); }
      }, function (err) { if (g !== gen) return; busy = false; if (document.getElementById('eaiLog') === log) { document.getElementById('eaiGo').disabled = false; q.value = text; draw(); } toast((err && err.message) || 'The AI could not answer', true); });
    };
    f.onsubmit = function (ev) { ev.preventDefault(); go(); };
    q.onkeydown = function (ev) { if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); go(); } };
    var clr = document.getElementById('eaiClr'); if (clr) clr.onclick = function () { gen++; busy = false; L.length = 0; clr.remove(); document.getElementById('eaiGo').disabled = false; draw(); };
    draw(); setTimeout(function () { q.focus(); }, 30);
  }

  var open = function () { var m = document.getElementById('modal'); return m ? !m.hidden : null; };
  // ✨ suggestions to tick: { title, intro, mode payload, rows(result) → [{ html, value }], apply(values) → Promise }
  function pick(o) {
    if (!M.esgBg) return toast('Reload the page to use the AI.', true);
    var mine = function () { var w = document.getElementById('eaiWait'); return pick.cur === token && open() !== false && !!w && w.getAttribute('data-tok') === token; };
    var token = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); pick.cur = token;
    M.modal('<h2>' + esc(o.title) + '</h2><p class="muted">' + esc(o.intro) + '</p><div class="rd-wait" id="eaiWait" data-tok="' + token + '"><span class="spin"></span> Champ is reading the report… (up to a minute)</div>');
    M.esgBg(o.payload, function (r) {
      if (!mine()) return;   // closed, or another form opened, while it was thinking
      var rows = o.rows(r);
      if (!rows.length) { M.modal('<h2>' + esc(o.title) + '</h2><p>Nothing new to suggest: the AI found nothing missing.</p><div class="actions"><button class="btn" data-close>Close</button></div>'); return; }
      M.modal('<h2>' + esc(o.title) + '</h2><p class="muted">Tick the ones to add. You can change each one after it is added. Figures are only filled in where the report supports them.</p>' +
        '<form id="eaiPick"><div class="eai-pick">' + rows.map(function (x, i) { return '<label class="eai-pi"><input type="checkbox" name="p" value="' + i + '" checked><span>' + x.html + '</span></label>'; }).join('') + '</div>' +
        '<div class="actions" style="justify-content:space-between"><label class="rd-tog"><input type="checkbox" id="eaiAll" checked> All</label><span><button type="button" class="btn" data-close>Cancel</button> <button class="btn btn-gold" type="submit">Add the ticked ones</button></span></div></form>');
      var f = document.getElementById('eaiPick');
      document.getElementById('eaiAll').onchange = function () { var c = this.checked; f.querySelectorAll('[name=p]').forEach(function (b) { b.checked = c; }); };
      f.onsubmit = function (ev) { ev.preventDefault(); var pickd = [].slice.call(f.querySelectorAll('[name=p]:checked')).map(function (b) { return rows[+b.value].value; });
        if (!pickd.length) return toast('Tick at least one, or press Cancel', true);
        var btn = f.querySelector('[type=submit]'); btn.disabled = true;
        Promise.resolve().then(function () { return o.apply(pickd); }).then(function (n) { if (document.getElementById('eaiPick') === f) M.closeModal(); toast('Added ' + (n || pickd.length)); }).catch(function (e) { btn.disabled = false; toast((e && e.message) || 'Could not add them', true); }); };
    }, function (err) { if (!mine()) return; M.modal('<h2>' + esc(o.title) + '</h2><p class="err">' + esc((err && err.message) || 'The AI could not finish') + '</p><div class="actions"><button class="btn" data-close>Close</button></div>'); });
  }

  M.esgAi = { ask: ask, pick: pick, _: { fmt: fmt } };
})();
