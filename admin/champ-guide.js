/* GKH Project Champ: 🎙 Ask Champ in the dashboard. A guide to the console, not a chat: tap the microphone (or type), ask
   "how do I make a project charter?" and Champ shows you on the screen: a pointer glides to each place to click, the spot is
   lit up, and a bubble says what to do. Click the real thing (or Next) to go on, or "Show me" and Champ clicks the safe steps
   for you (it never saves, signs or sends anything for you). No language questions: it listens in the console's language. */
(function () {
  'use strict';
  var M = window.MBS; if (!M) return;
  var api = M.api, esc = M.esc, $ = function (s) { return document.querySelector(s); };
  var lang = function () { return (window.ChampI18n && window.ChampI18n.get()) || 'en'; };
  // ChampI18n.strings answers with { english: translated }: turn it back into the list, in order (English when a piece has none)
  var tr = function (list) {
    if (!(window.ChampI18n && window.ChampI18n.strings) || lang() === 'en') return Promise.resolve(list);
    return window.ChampI18n.strings(list, lang()).then(function (map) { map = map || {}; return list.map(function (t) { var k = String(t || '').trim(); return map[k] || t; }); }).catch(function () { return list; });
  };
  var planHash = function () { var m = location.hash.match(/^#plan\/([^/]+)/); return m ? m[1] : ''; };
  var tab = function (t) { return 'a.tab[href$="/' + t + '"]'; };

  // ---------- the tours: each step points at one thing on the screen ----------
  // go: open a page first · sel: what to point at · say: what to do · click: Champ may click it for you ("Show me")
  // plan: the step needs a project open (Champ asks you to pick one) · end: the last word
  var OPEN = { plan: 1, click: 1, sel: 'tr[data-plan]', say: 'First open a project: click one in the list.' };
  var T = [
    { id: 'charter', t: 'Generate the project charter', k: 'charter|project charter|piagam|சாசன|sign off charter', steps: [OPEN,
      { sel: '[data-dact=charter]', say: 'Press “📜 Generate the charter” in the documents bar at the top of the project.', click: 1 },
      { sel: '.thm, #chPrev', say: 'Pick a colour theme and the language for the document.' },
      { sel: '#chPrev', say: '“👁 Preview” shows it before you download it.' },
      { sel: '#chPdf', say: 'Download it as a PDF, or press Word next to it for an editable copy. Up to 4 pages.' }] },
    { id: 'plandoc', t: 'Generate the project plan document', k: 'project plan document|plan document|20 page|narrative|pelan projek', steps: [OPEN,
      { sel: '[data-dact=plan]', say: 'Press “📘 Generate the project plan”.', click: 1 },
      { sel: '#pdAi', say: '“✨ Write the narrative with AI” writes the text (about 20 pages).' },
      { sel: '#pdPdf', say: 'Then download it as a PDF (or Word).' }] },
    { id: 'bom', t: 'Generate a Bill of Materials (BOM)', k: 'bom|bill of materials|materials|bahan', steps: [OPEN,
      { sel: tab('bom'), say: 'Open the 🧱 BOM tab. (No BOM tab? Switch it on with ⚙ Modules.)', click: 1, alt: '#modBtn' },
      { sel: '#bomAi', say: '“✨ Draft with AI” writes the BOM from the plan. Or “＋ Line” to add your own.' },
      { sel: '.bom-tbl, #bomAdd', say: 'Check each line: quantity, unit price, the task it belongs to, then tick ✓.' },
      { sel: '#bomSign', say: '“✍ Sign off” when every line is checked: the BOM then goes into the Costing as Materials.' }] },
    { id: 'user', t: 'Create a new user (login)', k: 'new user|create user|add user|login|access|password|pengguna', owner: 1, steps: [
      { go: '#users', sel: '#usNew', say: 'In Users & access press “＋ New user”.', click: 1 },
      { sel: '#nuF [name=email]', say: 'Type their email: it is their username.' },
      { sel: '#nuF .us-rpick', say: 'Pick the role: PMO Director, Program manager, Project manager, Contractor or Project personnel.' },
      { sel: '#nuF [name=pw]', say: 'Choose their password (10 characters or more, letters and a number) and type it again.' },
      { sel: '#nuF [type=submit]', say: '“Next: confirm” shows a summary. Check it, press “Confirm and create”, then set the projects and modules they can use.' }] },
    { id: 'project', t: 'Start a new project', k: 'new project|create project|start project|projek baru', steps: [
      { go: '#projects/new', sel: '#champNew [name=progPick]', say: 'Choose the program. Its client, sponsor and contact details fill in by themselves.' },
      { sel: '#champNew [name=name]', say: 'Give the project a name.' },
      { sel: '#champNew [name=summary]', say: 'Say what it is about: the AI uses it to draft the plan.' },
      { sel: '#champNew [type=submit]', say: 'Press “Create project and plan it”, then pick a template, a blank plan or ✨ AI.' }] },
    { id: 'task', t: 'Add a task to the schedule', k: 'add task|new task|level 1|milestone|tugas', steps: [OPEN,
      { sel: tab('schedule'), say: 'Open ▤ Gantt.', click: 1 },
      { sel: '[data-addend], #addTask', say: '“＋ Task (level 1)” adds a task at the end; the ＋ next to a task adds one right below it. Fill in days, Qty and Unit $ for its cost.' }] },
    { id: 'note', t: 'Leave a sticky note on a task', k: 'sticky|note|remark|nota', steps: [OPEN,
      { sel: tab('schedule'), say: 'Open ▤ Gantt (or the Kanban board).', click: 1 },
      { sel: '.stkb', say: 'Press 🗒 on a task. Write the note, pick red, amber or green, and press Enter to save.' }] },
    { id: 'board', t: 'See the whole Kanban board at once', k: 'kanban|board|full view|picture|papan', steps: [OPEN,
      { sel: tab('board'), say: 'Open 📋 Backlog & Board (on the Kanban board view).', click: 1 },
      { sel: '#kbFull', say: '“🖼 Full view” shows the whole board as one picture. You can save it as a PNG.', click: 1 }] },
    { id: 'budget', t: 'Work out and approve the costing', k: 'costing|budget|cost|approve budget|kos|bajet', steps: [OPEN,
      { sel: tab('budget'), say: 'Open 💰 Costing: labour from the tasks, materials from the signed-off BOM.', click: 1 },
      { sel: '#bdSet', say: '“Set as approved budget” asks for your name, role and signature.' }] },
    { id: 'risk', t: 'Add a risk', k: 'risk|risiko|threat', steps: [OPEN,
      { sel: tab('risks'), say: 'Open ⚠ Risks.', click: 1 },
      { sel: '#addRisk', say: '“＋ Add risk”: describe it, rate likelihood and impact, and the response.' }] },
    { id: 'critical', t: 'See the critical path', k: 'critical path|critical|laluan kritikal|slack|float', steps: [OPEN,
      { sel: tab('critical'), say: 'Open ⚡ Critical path: the chain of tasks that sets the finish date.', click: 1 }] },
    { id: 'change', t: 'Raise a change request', k: 'change request|change control|change|perubahan', steps: [OPEN,
      { sel: tab('change'), say: 'Open 🔁 Change control to raise and approve changes (every decision is kept as a record).', click: 1 }] },
    { id: 'intel', t: 'Ask AI about a project', k: 'ask ai about|ask the ai|question about project|analyse', steps: [OPEN,
      { sel: tab('intel'), say: 'Open 🧠 Ask AI.', click: 1 },
      { sel: '#piQ', say: 'Type your question about the project and press Ask.' }] },
    { id: 'people', t: 'Add a person to the team', k: 'add person|people|team member|staff|contractor|kakitangan', owner: 1, steps: [
      { go: '#people', sel: '#ppNew', say: 'In People press “＋ Person”: group, role, rate per hour, credentials.', click: 1 }] },
    { id: 'profile', t: 'Fill in my profile, credentials and resume', k: 'my profile|resume|cv|credential|qualification|certification|profil', steps: [
      { go: '#me', sel: '#meEdit', say: 'Press “Edit my profile”: your rate per hour, education, qualifications, certifications and resume.', click: 1 }] },
    { id: 'calendar', t: 'See the team calendar and workload', k: 'calendar|workload|who is busy|kalendar', steps: [
      { go: '#people/calendar', sel: '.pc-t', say: 'The team calendar: who is on what, day by day. Workload is the next tab.' }] },
    { id: 'backlog', t: 'Refine the Product Backlog (DOR ready)', k: 'backlog|product backlog|dor|definition of ready|refine|story points|grooming', steps: [OPEN,
      { sel: tab('board'), say: 'Open 📋 Backlog & Board. The first time, pick Kanban or Scrum: every Gantt task goes into the Product Backlog.', click: 1 },
      { sel: '#agNew, .ag-choose', say: 'Click an item (or ✏) to give it a description, story points, urgency and an owner: then it is ✅ DOR ready. ＋ Item adds one (to the Gantt too).' },
      { sel: '[data-agto]', say: 'Pull a ready item onto the Kanban board (→ Board) or into a sprint (→ Sprint 1, → Sprint 2).' }] },
    { id: 'sprint', t: 'Plan and start a sprint (Scrum)', k: 'sprint|scrum|start sprint|sprint goal|velocity|burn-down|burndown|retro', steps: [OPEN,
      { sel: tab('board'), say: 'Open 📋 Backlog & Board (a Scrum project).', click: 1 },
      { sel: '[data-agv=plan]', say: '🗓 Sprint planning: Sprint 1 and Sprint 2 buckets next to the backlog.', click: 1 },
      { sel: '[data-spf=goal]', say: 'Write the sprint goal and objective, and move items in with → S1.' },
      { sel: '[data-agstart]', say: '▶ Start sprint. At the end, ■ Complete sprint asks if the goal was met; 📈 Charts & retro has the burn-down, velocity and the most valuable team member.' }] },
    { id: 'deps', t: 'Link projects and see their dependencies', k: 'dependency|dependencies|link projects|depends on|cross-program|swimlane', steps: [
      { go: '#deps', sel: '#dbBoard', say: 'Portfolio > Dependency board: programs as swimlanes, projects as bars, arrows for the links. Red means the plans clash.' },
      { sel: '#dbAdd', say: '“🔗 Link projects”: pick the project that must come first, the one that waits for it, the type (finish to start …) and any lag.' }] },
    { id: 'programs', t: 'Create a program and put projects in it', k: 'program|programme|new program|move project', steps: [
      { go: '#programs', sel: '#pgNew', say: 'Portfolio > Programs: “＋ New program” (manager, sponsor, client, email, phone). Open a program to add or move projects into it.' }] },
    { id: 'summary', t: 'See the portfolio summary', k: 'portfolio summary|summary|health|on track|at risk', steps: [
      { go: '#portfolio/summary', sel: '#view .card', say: 'Portfolio > Summary: every project on track, watch or at risk, with budget, SPI, CPI, late tasks and high risks, worst first.' }] },
    { id: 'pipeline', t: 'Move a project through the PMBOK phases', k: 'pipeline|phase|initiation|closing|pmbok', steps: [
      { go: '#portfolio/board', sel: '#view .card, #view', say: 'Portfolio > Pipeline board: Initiation, Planning, Execution, Monitoring & Evaluation, Closing. Drag a card to set its phase.' }] },
    { id: 'language', t: 'Change the language of the console', k: 'language|bahasa|மொழி|translate', steps: [
      { sel: '#champLangBtn', say: 'Press the language button and pick a language: the whole console changes.' }] }];

  // ---------- 🔊 Champ's voice (Azure, the same voice as the website): reads replies and every step aloud ----------
  var V = { audio: null, n: 0, on: (function () { try { return localStorage.getItem('cgVoice') !== 'off'; } catch (e) { return true; } })() };
  function hush() { V.n++; if (V.audio) { try { V.audio.pause(); } catch (e) {} V.audio = null; } if (window.ChampVoice) window.ChampVoice.stop(); V.paused = false; var el = document.getElementById('cgVoice'); if (el) el.classList.remove('talk'); var pb = document.getElementById('cgPause'); if (pb) { pb.textContent = '⏸'; pb.title = 'Pause Champ'; } }
  // phones (iPhone above all) only let a page play sound that starts from a tap: one player, woken by the first tap, then reused
  var SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
  function unlock() { if (V.el) return; try { V.el = new Audio(); V.el.setAttribute('playsinline', ''); V.el.src = SILENT; var pr = V.el.play(); if (pr && pr.catch) pr.catch(function () {}); } catch (e) { V.el = null; } }
  document.addEventListener('pointerdown', function (e) { if (e.target.closest && e.target.closest('#cgPanel, #cgBtn, #mNav, .cg-tip')) unlock(); }, true);
  // Champ reads in short parts, one after the other (the next part is fetched while one plays), so a long brief starts
  // quickly, is never cut short and keeps a steady, clear voice. clear: a little slower and louder (the project brief).
  function parts(text) {
    var out = [], cur = ''; String(text).replace(/\s+/g, ' ').trim().replace(/([^0-9][.!?…])\s+/g, '$1\n').split('\n').forEach(function (sn) {
      while (sn.length > 380) { var cut = sn.lastIndexOf(', ', 380); cut = cut > 120 ? cut + 1 : 380; if (cur) { out.push(cur); cur = ''; } out.push(sn.slice(0, cut).trim()); sn = sn.slice(cut).trim(); }
      if ((cur + ' ' + sn).trim().length > 380) { if (cur) out.push(cur); cur = sn; } else cur = (cur + ' ' + sn).trim(); });
    if (cur) out.push(cur); return out.slice(0, 30);
  }
  var NOVOICE = { rw: 1 };   // Kinyarwanda: no speech service speaks or hears it yet, so Champ writes only
  function speak(text, clear) {
    hush(); if (!V.on || !text || NOVOICE[lang()]) return; var n = V.n, el = $('#cgVoice'), list = parts(text), got = [];
    var get = function (i) { if (got[i]) return got[i]; return (got[i] = fetch('/.netlify/functions/tts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: list[i], lang: lang(), clear: !!clear }) })
      .then(function (r) { if (!r.ok) return r.json().catch(function () { return {}; }).then(function (j) { throw new Error(j.error || 'Champ’s voice is not available right now.'); }); return r.blob(); })); };
    var done = function () { if (el) el.classList.remove('talk'); };
    var CV = window.ChampVoice, backup = function (i) { if (n !== V.n) return done(); if (el) el.classList.add('talk'); if (!CV || !CV.say(list.slice(i).join(' '), lang(), done, clear)) done(); };   // Azure did not answer: the browser's own voice
    if (CV && CV.azureDown()) return backup(0);
    var play = function (i) {
      if (n !== V.n || i >= list.length) return done();
      return get(i).catch(function (e) { if (CV && CV.can()) { CV.markDown(e && e.message); backup(i); return null; } throw e; }).then(function (bl) { if (!bl) return;
        if (n !== V.n) return; if (i + 1 < list.length) get(i + 1).catch(function () {});   // the next part, while this one plays
        var a = V.el || new Audio(); a.volume = 1; a.src = URL.createObjectURL(bl); V.audio = a; if (el) el.classList.add('talk');
        a.onended = function () { if (n === V.n) play(i + 1); else done(); };
        var pr = a.play(); return pr && pr.catch ? pr.catch(function (e) { if (e && e.name === 'NotAllowedError') throw e; return play(i + 1); }) : pr;   // a part that will not play: go on to the next
      });
    };
    var first = play(0); if (first && first.catch) first.catch(function (e) { done(); if (window.console) console.warn('Champ voice:', e && e.message);
      // the browser blocked sound until you tap something: say so once; anything else stays quiet (the words are on the screen)
      if (n === V.n && !V.warned && e && (e.name === 'NotAllowedError' || /interact|NotAllowed|user gesture/i.test(e.message || ''))) { V.warned = true; tr(['Tap 🔊 so I can speak.']).then(function (x) { say('bot', '🔇 ' + x[0]); }); } });
  }
  function voiceBtn() { var b = $('#cgVoice'); if (b) { b.textContent = V.on ? '🔊' : '🔇'; b.title = V.on ? 'Champ speaks: tap to mute' : 'Muted: tap so Champ speaks'; } }

  // ---------- the pointer, the spotlight and the bubble ----------
  var G = { tour: null, i: 0, auto: false, el: null, off: null, x: innerWidth - 80, y: innerHeight - 80 };
  function ui() {
    if ($('#cgLayer')) return;
    var d = document.createElement('div'); d.id = 'cgLayer';
    d.innerHTML = '<div class="cg-spot" hidden></div><div class="cg-cursor" hidden><svg viewBox="0 0 24 24" width="30" height="30"><path d="M3 2l7 19 2.5-7.5L20 11z" fill="#1F1D18" stroke="#F5D77A" stroke-width="1.6" stroke-linejoin="round"/></svg><i></i></div>' +
      '<div class="cg-tip" hidden><div class="cg-tip-h"><b id="cgTitle"></b><span id="cgN"></span></div><p id="cgSay"></p><div class="cg-tip-b"><button type="button" class="btn btn-sm" id="cgBack">◀</button><button type="button" class="btn btn-sm" id="cgShow">▶ Show me</button><button type="button" class="btn btn-sm btn-gold" id="cgNext">Next ▶</button><button type="button" class="btn btn-sm" id="cgEnd" title="End the guide">✕</button></div></div>';
    document.body.appendChild(d);
    $('#cgNext').onclick = function () { step(G.i + 1); };
    $('#cgBack').onclick = function () { step(Math.max(0, G.i - 1)); };
    $('#cgEnd').onclick = end;
    $('#cgShow').onclick = function () { G.auto = !G.auto; this.textContent = G.auto ? '⏸ Pause' : '▶ Show me'; if (G.auto) autoGo(); };
    addEventListener('resize', place); addEventListener('scroll', place, true);
  }
  function waitFor(sel, ms) {
    return new Promise(function (res) { var t0 = Date.now(); (function look() {
      var el = null; String(sel).split(/\s*,\s*/).some(function (s) { var x = document.querySelector(s); if (x && x.offsetParent !== null) { el = x; return true; } return false; });
      if (el) return res(el); if (Date.now() - t0 > (ms || 6000)) return res(null); setTimeout(look, 150); })(); });
  }
  function waitHash(re, ms) { return new Promise(function (res) { var t0 = Date.now(); (function look() { if (re.test(location.hash)) return res(true); if (!G.tour || Date.now() - t0 > (ms || 120000)) return res(false); setTimeout(look, 250); })(); }); }
  function place() {
    var el = G.el, sp = $('.cg-spot'), tip = $('.cg-tip'), cur = $('.cg-cursor'); if (!sp || !G.tour) return;
    if (!el || !document.body.contains(el)) { sp.hidden = true; tip.hidden = false; tip.style.left = Math.max(12, innerWidth / 2 - 170) + 'px'; tip.style.top = '90px'; return; }
    var r = el.getBoundingClientRect(), pad = 6;
    sp.hidden = false; sp.style.left = (r.left - pad) + 'px'; sp.style.top = (r.top - pad) + 'px'; sp.style.width = (r.width + pad * 2) + 'px'; sp.style.height = (r.height + pad * 2) + 'px';
    var tw = Math.min(340, innerWidth - 24), below = r.bottom + 14 + 170 < innerHeight;
    tip.hidden = false; tip.style.width = tw + 'px'; tip.style.left = Math.max(12, Math.min(innerWidth - tw - 12, r.left + r.width / 2 - tw / 2)) + 'px';
    tip.style.top = (below ? r.bottom + 14 : Math.max(12, r.top - tip.offsetHeight - 14)) + 'px';
    G.x = r.left + Math.min(r.width / 2, 40); G.y = r.top + r.height / 2; cur.style.transform = 'translate(' + G.x + 'px,' + G.y + 'px)';
  }
  function step(i) {
    var tour = G.tour; if (!tour) return; if (G.off) { G.off(); G.off = null; }
    if (i >= tour.steps.length) return finish();
    G.i = i; var s = tour.steps[i], sp = $('.cg-spot'), tip = $('.cg-tip'), cur = $('.cg-cursor');
    $('#cgTitle').textContent = tour.title; $('#cgN').textContent = (i + 1) + ' / ' + tour.steps.length; $('#cgBack').disabled = i === 0;
    $('#cgNext').textContent = i === tour.steps.length - 1 ? 'Done ✓' : 'Next ▶';
    tr([s.say]).then(function (x) { $('#cgSay').textContent = x[0]; place(); speak(x[0]); });
    var go = function () {
      if (s.plan && planHash()) return step(i + 1);   // a project is open already
      if (s.plan) { if (!/^#projects$/.test(location.hash)) location.hash = '#projects'; waitHash(/^#plan\//).then(function (ok) { if (ok && G.tour === tour && G.i === i) setTimeout(function () { step(i + 1); }, 500); }); }
      else if (s.go && location.hash !== s.go) location.hash = s.go;
      waitFor(s.sel, s.plan ? 8000 : 7000).then(function (el) {
        if (G.tour !== tour || G.i !== i) return;
        if (!el && s.alt) return waitFor(s.alt, 1500).then(function (a) { show(a); });
        show(el);
      });
    };
    var show = function (el) {
      G.el = el; cur.hidden = false; sp.hidden = !el;
      if (el) { try { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { el.scrollIntoView(); } }
      setTimeout(function () { place(); cur.classList.remove('tap'); setTimeout(function () { cur.classList.add('tap'); }, 750); }, 320);
      if (!el) { tr(['(It is not on this screen right now: open the page first, or press Next.)']).then(function (x) { $('#cgSay').textContent += ' ' + x[0]; }); return; }
      if (s.plan) { if (G.auto) autoGo(); return; }   // opening a project moves the guide on by itself
      // clicking the real thing moves the guide on
      var h = function () { setTimeout(function () { if (G.tour === tour && G.i === i) step(i + 1); }, 450); };
      el.addEventListener('click', h, true); G.off = function () { el.removeEventListener('click', h, true); };
      if (G.auto) autoGo();
    };
    go();
  }
  function autoGo() {
    var tour = G.tour, i = G.i, s = tour && tour.steps[i]; if (!s) return;
    var t0 = Date.now(), go = function () { if (!G.auto || G.tour !== tour || G.i !== i) return;
      if (V.audio && !V.audio.ended && !V.audio.paused && Date.now() - t0 < 15000) return setTimeout(go, 400);   // let Champ finish the sentence
      if (s.click && G.el) G.el.click(); else step(i + 1); };
    setTimeout(go, 2200);
  }
  function start(tour) {
    if (tour.owner && !(M.me || {}).owner) { reply('Only the project manager (super user) can do “' + tour.t + '”. Ask them, or I can show you something else.'); return; }
    ui(); closePanel(); G.tour = { id: tour.id, title: tour.t, steps: tour.steps }; G.auto = false; $('#cgShow').textContent = '▶ Show me';
    tr([tour.t]).then(function (x) { if (G.tour) G.tour.title = x[0]; $('#cgTitle').textContent = x[0]; });
    $('#cgLayer').classList.add('on'); step(0);
  }
  function end() { hush(); if (G.off) { G.off(); G.off = null; } G.tour = null; G.el = null; var l = $('#cgLayer'); if (l) { l.classList.remove('on'); l.querySelectorAll('.cg-spot,.cg-cursor,.cg-tip').forEach(function (x) { x.hidden = true; }); } }
  function finish() { var t = G.tour && G.tour.title; end(); openPanel(); reply('✓ That is how: ' + t + '. Ask me anything else.'); }

  // ---------- the panel: a big microphone (and a box to type in) ----------
  function btn() {
    if ($('#cgBtn') || !document.getElementById('app')) return;
    var b = document.createElement('button'); b.id = 'cgBtn'; b.type = 'button'; b.title = 'Ask Champ: how do I…?'; b.innerHTML = '<img src="../assets/gkh-globe.webp" alt=""><span>Ask Champ</span>';
    b.title = 'Ask Champ (drag to move it anywhere; double-click to put it back)';
    b.onclick = function () { if (b._dragged) { b._dragged = false; return; } if ($('#cgPanel') && !$('#cgPanel').hidden) closePanel(); else openPanel(); };
    document.body.appendChild(b); watchCheck(); dragBtn(b);
  }
  // 🩺 Champ watches the project you are in: the button takes its health colour (red, amber, green) and, when you open Champ
  // in a project, the first thing it says is how the project is doing and what it would do about it
  var W = { core: '', rag: '', at: 0, told: {} };
  var RAGTXT = { red: '🔴 Act now', amber: '🟠 Watch closely', green: '🟢 On track', grey: '⚪ Not enough data yet' };
  function watchBtn() {
    var b = $('#cgBtn'), core = planHash(), on = core && W.core === core && W.rag;
    var ceo = /^#ceo(\/|$)/.test(location.hash) && M.ceoRag;   // 👔 the CEO view: the same button, coloured by the whole portfolio
    if (b && ceo) { ['red', 'amber', 'green', 'grey'].forEach(function (c) { b.classList.remove('cg-' + c); }); b.classList.add('cg-' + M.ceoRag);
      b.title = 'Champ\'s view of the portfolio. Tap to ask anything.'; var sp0 = b.querySelector('span'); if (sp0) sp0.textContent = M.ceoRag === 'red' ? 'Champ: act now' : M.ceoRag === 'amber' ? 'Champ: watch' : 'Champ: on track'; b = null; }
    if (b) {
      ['red', 'amber', 'green', 'grey'].forEach(function (c) { b.classList.remove('cg-' + c); });
      var sp = b.querySelector('span');
      if (on) { b.classList.add('cg-' + W.rag); b.title = 'Champ is watching this project: ' + (RAGTXT[W.rag] || '').replace(/^\S+ /, '') + '. Tap for Champ\'s view.'; if (sp) sp.textContent = W.fin ? { failed: 'Champ: project failed', partial: 'Champ: partly met', success: 'Champ: succeeded' }[W.fin] || 'Champ' : W.rag === 'red' ? 'Champ: act now' : W.rag === 'amber' ? 'Champ: watch' : W.rag === 'green' ? 'Champ: on track' : 'Ask Champ'; }
      else { b.title = 'Ask Champ: how do I…?'; if (sp) sp.textContent = 'Ask Champ'; }
    }
    var p = $('#cgPanel'); if (p) { ['red', 'amber', 'green', 'grey'].forEach(function (c) { p.classList.remove('cg-' + c); }); if (on) p.classList.add('cg-' + W.rag); }
  }
  function watchCheck(force) {
    var core = planHash();
    if (!core) { W.core = ''; W.rag = ''; watchBtn(); return Promise.resolve(null); }
    if (!force && W.core === core && Date.now() - W.at < 90000) { watchBtn(); return Promise.resolve(W); }
    return api('planWatchGet', { core: core, quick: true }).then(function (r) { if (planHash() !== core) return null; W.core = core; W.rag = r.rag; W.fin = r.n && r.n.finished ? r.n.verdict : ''; W.at = Date.now(); watchBtn(); return W; }).catch(function () { return null; });
  }
  window.addEventListener('hashchange', function () { setTimeout(function () { watchCheck(); }, 400); });
  setInterval(function () { if (planHash() && !document.hidden) watchCheck(true); }, 120000);
  M.champBtn = function () { watchBtn(); };
  M.champGreet = function (text) { tr([text]).then(function (x) { M.toast('🎙 ' + x[0]); lastBot = x[0]; speak(x[0]); }); };   // 👔 a few words when a screen opens (the CEO view)
  M.watchCheck = watchCheck; M.champHush = hush;   // other features (the lessons video) quiet Champ before they speak
  // 🩺 Champ's watch across every project (Programs and Summary): red / amber / green, what changed since yesterday, the alerts
  var DOT = { red: '🔴', amber: '🟠', green: '🟢', grey: '⚪' }, WORD = { red: 'Act now', amber: 'Watch closely', green: 'On track', grey: 'No data yet' }, ORD = { red: 0, amber: 1, green: 2, grey: 3 };
  M.watchPanel = function (host, only) {
    if (!host) return; host.innerHTML = '<div class="wt card"><div class="wt-h"><b>🩺 Champ\'s watch</b><small class="muted">Checking every project…</small></div></div>';
    var draw = function (d, msg) {
      var items = (d.items || []).filter(function (x) { return !only || only(x); }), C = { red: 0, amber: 0, green: 0, grey: 0 }; items.forEach(function (x) { C[x.rag]++; });
      var AL = {}; (d.alerts || []).forEach(function (a) { if (Date.now() - a.at < 864e5 && !AL[a.core]) AL[a.core] = a; });
      items.forEach(function (x) { var a = AL[x.core]; if (!x.was && a && a.to === x.rag) x.was = a.from; });
      var worse = items.filter(function (x) { return x.was && ORD[x.rag] < ORD[x.was]; }), better = items.filter(function (x) { return x.was && ORD[x.rag] > ORD[x.was] && x.rag !== 'grey'; });
      var when = function (t) { return t ? new Date(t).toLocaleString('en-AU', { timeZone: 'Australia/Sydney', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : ''; };
      var edit = M.allowed && M.allowed('projects', 'edit') && !(M.me && M.me.scope);
      var row = function (x) { var ch = x.was && x.was !== x.rag ? '<span class="wt-ch ' + (ORD[x.rag] < ORD[x.was] ? 'down' : 'up') + '" title="Yesterday: ' + WORD[x.was] + '">' + (ORD[x.rag] < ORD[x.was] ? '▼ was ' : '▲ was ') + DOT[x.was] + '</span>' : '';
        return '<a class="wt-r wt-' + x.rag + '" href="#plan/' + esc(x.core) + '/overview" data-wtc="' + esc(x.core) + '"><i class="wt-d"></i><span class="wt-n"><b>' + esc(x.name) + '</b>' + ch + '<small>' + esc(x.program || '') + (x.since && x.rag !== 'green' ? ' · ' + WORD[x.rag].toLowerCase() + ' since ' + esc(x.since.slice(8) + '/' + x.since.slice(5, 7)) : '') + '</small></span>' +
          '<span class="wt-why">' + esc(x.headline || (x.reasons || [])[0] || (x.rag === 'green' ? 'On schedule and within budget.' : '')) + '</span>' +
          '<span class="wt-k">' + (x.SPI != null ? 'SPI <b>' + x.SPI.toFixed(2) + '</b>' : '') + (x.CPI != null ? ' CPI <b>' + x.CPI.toFixed(2) + '</b>' : '') + (x.slip > 0 ? '<br>' + x.slip + ' days late' : '') + '</span></a>'; };
      var FV = { failed: ['❌ Failed', 'red'], partial: ['🟠 Partly succeeded', 'amber'], success: ['✅ Succeeded', 'green'] }, f2 = function (x) { return x != null ? Number(x).toFixed(2) : '-'; };
      var fin = (d.done || []).filter(function (x) { return !only || only(x); });
      var finRow = function (x) { return '<a class="wt-r wt-' + x.rag + ' wt-done" href="#plan/' + esc(x.core) + '/overview" data-wtc="' + esc(x.core) + '"><i class="wt-d"></i><span class="wt-n"><b>' + esc(x.name) + '</b><small>' + esc(x.program || '') + ' · finished ' + esc(String(x.finish || '').split('-').reverse().join('/')) + '</small></span>' +
        '<span class="wt-why"><b class="wt-v">' + FV[x.verdict][0] + '</b> ' + esc(x.headline || (x.reasons || [])[0] || 'On time and within budget.') + '</span>' +
        '<span class="wt-k">Time <b>' + f2(x.SPIt) + '</b> CPI <b>' + f2(x.CPI) + '</b><br>' + (x.slip > 0 ? x.slip + ' days late' : 'on time') + (x.over > 0 ? ' · ' + Math.round(x.over) + '% over' : ' · in budget') + '</span></a>'; };
      var act = items.filter(function (x) { return x.rag === 'red' || x.rag === 'amber'; }), ok = items.filter(function (x) { return x.rag === 'green' || x.rag === 'grey'; });
      host.innerHTML = '<div class="wt card"><div class="wt-h"><b>🩺 Champ\'s watch</b>' +
        '<span class="wt-c"><span class="wt-chip red">🔴 ' + C.red + ' act now</span><span class="wt-chip amber">🟠 ' + C.amber + ' watch</span><span class="wt-chip green">🟢 ' + C.green + ' on track</span></span><span class="sp"></span>' +
        '<small class="muted">Checked ' + esc(when(d.at)) + ' · every morning at 7 am</small><button class="btn btn-sm" type="button" id="wtNow" title="Check every project again now (the health rules)">↻ Check now</button>' +
        (edit ? '<button class="btn btn-sm btn-gold" type="button" id="wtAi" title="Champ reviews every red and amber project and writes what it would do">✨ Champ\'s review</button>' : '') + '</div>' +
        (msg ? '<p class="wt-msg">' + esc(msg) + '</p>' : '') +
        (d.voice ? '<p class="wt-voice">🔇 <b>Champ\'s voice is down</b>: ' + esc(d.voice.why) + ' Champ uses the browser\'s voice until then.</p>' : '') +
        (worse.length || better.length ? '<div class="wt-al">' + (worse.length ? '<span>⚠ <b>Got worse</b>: ' + worse.map(function (x) { return esc(x.name) + ' ' + DOT[x.was] + '→' + DOT[x.rag]; }).join(' · ') + '</span>' : '') + (better.length ? '<span>✓ Better: ' + better.map(function (x) { return esc(x.name) + ' ' + DOT[x.was] + '→' + DOT[x.rag]; }).join(' · ') + '</span>' : '') + '</div>' : '') +
        (act.length ? '<div class="wt-list">' + act.map(row).join('') + '</div>' : '<p class="muted" style="margin:6px 0">' + (items.length ? 'Every project is on track. Keep progress and costs up to date and Champ keeps watching.' : 'No projects in progress to watch yet.') + '</p>') +
        (ok.length ? '<details class="wt-ok"><summary>🟢 ' + ok.length + ' on track</summary><div class="wt-list">' + ok.map(row).join('') + '</div></details>' : '') +
        (fin.length ? '<div class="wt-fin"><p class="wt-ft">🏁 <b>Finished projects: how they ended</b><span>' + ['failed', 'partial', 'success'].map(function (v) { var k = fin.filter(function (x) { return x.verdict === v; }).length; return k ? '<span class="wt-chip ' + FV[v][1] + '">' + FV[v][0] + ' ' + k + '</span>' : ''; }).join('') + '</span><small class="muted">Time index = planned ÷ actual duration (1.00 = on time) · CPI = value ÷ cost (1.00 = on budget)</small></p><div class="wt-list">' + fin.map(finRow).join('') + '</div></div>' : '') + '</div>';
      var nb = host.querySelector('#wtNow'); if (nb) nb.onclick = function () { nb.disabled = true; nb.textContent = 'Checking…'; api('watchBoard', { refresh: true, voice: true, lang: lang() }).then(function (r) { draw(r); }).catch(function (e) { nb.disabled = false; M.fail(e); }); };
      var ab = host.querySelector('#wtAi'); if (ab) ab.onclick = function () {
        ab.disabled = true; ab.textContent = '✨ Champ is reviewing…'; var id = 'watchall' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), n = 0;
        fetch('/.netlify/functions/planai-background', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-MBS-Admin': '1', 'X-Champ-Lang': lang() }, body: JSON.stringify({ mode: 'watchAll', id: id, lang: lang() }) }).catch(function () {});
        (function poll() { setTimeout(function () { api('planAiStatus', { id: id }).then(function (st) {
          if (st.status === 'done') return api('watchBoard', { lang: lang() }).then(function (r) { draw(r, 'Champ reviewed ' + ((st.board || {}).briefs || 0) + ' project' + (((st.board || {}).briefs || 0) === 1 ? '' : 's') + ' that needed it. Open one and tap Champ for the full view.'); });
          if (st.status === 'error' || ++n > 120) { ab.disabled = false; ab.textContent = '✨ Champ\'s review'; return; } poll(); }).catch(function () { if (++n <= 120) poll(); }); }, 3000); })();
      };
    };
    api('watchBoard', { lang: lang() }).then(function (d) { draw(d); }).catch(function () { host.innerHTML = ''; });
  };
  // the brief: a card in the conversation
  // 🔊 Champ reads a project's brief out once; opening it again shows it quietly (🔊 Read it to me plays it again), until the brief changes
  function saidOnce(r) {
    var k = (W.core || planHash()) + '|' + r.rag + '|' + String((r.brief || {}).headline || '').slice(0, 80), S0 = {};
    try { S0 = JSON.parse(sessionStorage.getItem('cgSaid') || '{}'); } catch (e) {}
    if (S0[k]) return false; S0[k] = 1; try { sessionStorage.setItem('cgSaid', JSON.stringify(S0)); } catch (e) {} return true;
  }
  // 🔊 what Champ reads out: the headline, why, and what it would do (the titles, in order)
  function briefTalk(r) {   // short on purpose (the voice is paid per character): headline, the summary in one line, the steps by title, what to watch, an offer to help
    var b = r.brief || {}, end = function (x) { x = String(x || '').trim(); return x && !/[.!?]$/.test(x) ? x + '.' : x; };
    // one short line: the first sentence, cut at its first natural break (a colon, dash or comma) when it is long
    var brief1 = function (x, max) { x = String(x || '').replace(/\s*\([^)]*\)/g, '').trim(); var f = (x.match(/^.*?[.!?](\s|$)/) || [x])[0].trim().replace(/[.!?]$/, '');
      if (f.length > max) { var m = f.slice(20).search(/[:;—–]| - |, /); if (m >= 0 && m + 20 <= max) f = f.slice(0, m + 20); else { f = f.slice(0, max); f = f.slice(0, f.lastIndexOf(' ')); } } return end(f); };
    var t = [end(b.headline), b.say ? end(b.say) : brief1(b.summary, 110)], A = (b.actions || []).filter(function (a) { return a && a.title; }).slice(0, 5);
    var fin = r.n && r.n.finished;
    if (A.length) t.push((fin ? (r.n.verdict === 'success' ? 'What I would repeat: ' : 'How I would have done it better: ') : r.rag === 'green' ? 'Keep doing this: ' : 'If this were my project, I would: ') + A.map(function (a, i) { return (i + 1) + ', ' + String(a.title).replace(/[.!?]$/, ''); }).join('. ') + '.');
    var Wt = (b.watch || []).filter(Boolean).slice(0, 3); if (Wt.length) t.push('Keep an eye on: ' + Wt.map(function (x) { return brief1(x, 70).replace(/[.!?]$/, ''); }).join('; ') + '.');
    if (fin) t.push('Open Lessons learned to capture the full story.');
    var BYE = r.rag === 'green' ? ['Nice work so far. Give me a shout if anything changes.', 'All good for now. I\'m here if you need me.', 'Keep it up. Ask me anything, any time.']
      : ['If you need a hand with any of this, just ask.', 'Want help with any of these? Just ask me.', 'I\'m right here if you want to work through it together.', 'Happy to help you plan the next move. Just ask.', 'Ask me anything about it. I\'m happy to help.'];
    t.push(BYE[Math.floor(Math.random() * BYE.length)]);   // a different sign-off each time, so Champ doesn't sound like a recording
    return t.filter(Boolean).join(' ');
  }


  function briefCard(r, thinking) {
    var L = $('#cgLog'); if (!L) return; var b = r.brief || {}, d = document.createElement('div'); d.className = 'cgp-m cgp-bot cgp-brief cg-' + r.rag;
    var N = r.n || {}, fin = !!N.finished, f2 = function (x) { return x != null ? Number(x).toFixed(2) : '-'; };
    d.innerHTML = '<div class="cgb-h"><b>' + esc(fin ? { failed: '🏁 Finished: failed', partial: '🏁 Finished: partly succeeded', success: '🏁 Finished: succeeded' }[N.verdict] || '🏁 Finished' : RAGTXT[r.rag] || '') + '</b><small>' + esc(r.name || '') + '</small></div>' +
      '<p class="cgb-l">' + esc(b.headline || '') + '</p>' +
      (fin ? '<p class="cgb-k"><span>Time index <b>' + f2(N.SPIt) + '</b></span><span>CPI <b>' + f2(N.CPI) + '</b></span><span>' + (N.slip_days > 0 ? '<b>' + N.slip_days + '</b> days late' : 'On time') + '</span><span>' + (N.over_pct > 0 ? '<b>' + Math.round(N.over_pct) + '%</b> over budget' : 'Within budget') + '</span></p>' : '') +
      (b.summary ? '<p>' + esc(b.summary) + '</p>' : '') +
      (r.reasons && r.rag !== 'green' ? '<ul class="cgb-why">' + r.reasons.filter(function (x) { return x.lvl !== 'green'; }).slice(0, 5).map(function (x) { return '<li class="cgb-' + x.lvl + '">' + esc(x.text) + '</li>'; }).join('') + '</ul>' : '') +
      ((b.actions || []).length ? '<p class="cgb-t">' + (fin ? (N.verdict === 'success' ? 'What I would repeat next time:' : 'How I would have done this better:') : r.rag === 'green' ? 'Keep doing' : 'If this were my project, I would:') + '</p><ol class="cgb-a">' + b.actions.map(function (a) { return '<li><b>' + esc(a.title) + '</b>' + (a.detail ? '<br><span>' + esc(a.detail) + '</span>' : '') + '</li>'; }).join('') + '</ol>' : '') +
      ((b.watch || []).length ? '<p class="cgb-t">Keep an eye on</p><ul class="cgb-w">' + b.watch.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') +
      (b.note ? '<p class="cgb-n">📚 ' + esc(b.note) + '</p>' : '') +
      '<div class="cgb-go">' + (fin ? '<button type="button" data-cgbt="lessons" class="cgb-ll">📘 Lessons learned</button><button type="button" data-cgbt="issues">❗ Issues</button><button type="button" data-cgbt="budget">💰 Costing</button>' : '<button type="button" data-cgbt="critical">⚡ Critical path</button><button type="button" data-cgbt="risks">⚠ Risks</button><button type="button" data-cgbt="budget">💰 Costing</button>') + '<button type="button" data-cgread title="Champ reads this out">🔊 Read it to me</button><button type="button" data-cgbr title="Champ looks again now">↻ Look again</button></div>' +
      (thinking ? '<p class="cgb-think">💭 Champ is working out what it would do…</p>' : '') +
      '<small class="cgb-at">' + (b.ai ? 'Champ\'s view' : 'From the health rules') + ' · ' + esc(new Date(r.at || Date.now()).toLocaleString('en-AU', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })) + '</small>';
    L.appendChild(d); d.scrollIntoView({ block: 'start' });
    d.querySelectorAll('[data-cgbt]').forEach(function (x) { x.onclick = function () { location.hash = '#plan/' + W.core + '/' + x.getAttribute('data-cgbt'); }; });
    var rb = d.querySelector('[data-cgbr]'); if (rb) rb.onclick = function () { d.remove(); watchBrief(true); };
    if (thinking) return d; if (b.ai) d.classList.add('cgb-ai');
    var talk = briefTalk(r); lastBot = talk; if (saidOnce(r)) speak(talk, true);
    var rd = d.querySelector('[data-cgread]'); if (rd) rd.onclick = function () { V.on = true; try { localStorage.setItem('cgVoice', 'on'); } catch (e) {} voiceBtn(); speak(talk, true); };
    return d;
  }
  function watchBrief(refresh) {
    var core = planHash(); if (!core) return false;
    W.told[core] = Date.now();
    var wait = say('bot', refresh ? 'Looking at the project again…' : 'Checking this project…');
    api('planWatchGet', { core: core, lang: lang() }).then(function (r) {
      if (wait) wait.remove(); W.core = core; W.rag = r.rag; W.at = Date.now(); watchBtn();
      if (!(r.stale || refresh)) return briefCard(r);
      var card = briefCard(r, true);   // the rules' view straight away, then Champ's own view (the AI, in the background)
      var id = 'watch' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      fetch('/.netlify/functions/planai-background', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-MBS-Admin': '1', 'X-Champ-Lang': lang() }, body: JSON.stringify({ mode: 'watch', id: id, core: core, lang: lang() }) }).catch(function () {});
      var n = 0; (function poll() { setTimeout(function () {
        api('planAiStatus', { id: id }).then(function (st) {
          if (st.status === 'done' && st.watch) { if (card && card.parentNode) card.remove(); W.rag = st.watch.rag; watchBtn(); briefCard(st.watch); return; }
          if (st.status === 'error' || ++n > 45) { if (card) { var th = card.querySelector('.cgb-think'); if (th) th.remove(); } lastBot = briefTalk(r); if (saidOnce(r)) speak(lastBot, true); return; }
          poll();
        }).catch(function () { if (++n <= 45) poll(); });
      }, n < 4 ? 1500 : 2500); })();
    }).catch(function () { if (wait) wait.remove(); delete W.told[core]; greet(false); });
    return true;
  }
  // ✋ move Champ anywhere: drag the button (it remembers the spot, as a share of the screen); double-click puts it back bottom right.
  //    The panel opens beside wherever the button is, so it never sits over the same corner of the page.
  var POS_KEY = 'champBtnPos';
  function savedPos() { try { var v = JSON.parse(localStorage.getItem(POS_KEY) || 'null'); return v && isFinite(v.x) && isFinite(v.y) ? v : null; } catch (e) { return null; } }
  function putBtn(b, x, y) { var w = b.offsetWidth || 140, h = b.offsetHeight || 44; x = Math.max(6, Math.min(innerWidth - w - 6, x)); y = Math.max(6, Math.min(innerHeight - h - 6, y));
    b.style.left = x + 'px'; b.style.top = y + 'px'; b.style.right = 'auto'; b.style.bottom = 'auto'; }
  function applyPos(b) { var v = savedPos(); if (!v) { b.style.left = b.style.top = b.style.right = b.style.bottom = ''; return; } putBtn(b, v.x * innerWidth, v.y * innerHeight); }
  function dragBtn(b) {
    applyPos(b); window.addEventListener('resize', function () { applyPos(b); placePanel(); });
    b.addEventListener('dragstart', function (e) { e.preventDefault(); });   // the globe image must not start a browser drag (it cancels the move)
    b.addEventListener('mousedown', function (e) { e.preventDefault(); });   // no text selection or link drag starting under the button (a click still fires)
    window.addEventListener('dragstart', function (e) { if (st) e.preventDefault(); }, true);   // nothing else may start a browser drag while Champ is held
    Array.prototype.forEach.call(b.querySelectorAll('img'), function (i) { i.draggable = false; });
    var st = null;
    b.addEventListener('pointerdown', function (e) { if (e.button !== 0) return; var r = b.getBoundingClientRect(); st = { x: e.clientX, y: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, moved: false }; });
    window.addEventListener('pointermove', function (e) { if (!st) return; if (!st.moved && Math.abs(e.clientX - st.x) + Math.abs(e.clientY - st.y) < 6) return;
      e.preventDefault();
      if (!st.moved) { st.moved = true; b.classList.add('cg-drag'); document.body.classList.add('cg-dragging'); try { window.getSelection().removeAllRanges(); } catch (er) {} try { b.setPointerCapture(e.pointerId); } catch (er) {} }
      putBtn(b, e.clientX - st.dx, e.clientY - st.dy); placePanel(); });
    var end = function () { if (!st) return; document.body.classList.remove('cg-dragging'); if (st.moved) { b._dragged = true; b.classList.remove('cg-drag'); var r = b.getBoundingClientRect();
        try { localStorage.setItem(POS_KEY, JSON.stringify({ x: r.left / innerWidth, y: r.top / innerHeight })); } catch (e) {} setTimeout(function () { b._dragged = false; }, 50); } st = null; };
    window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);
    b.addEventListener('dblclick', function () { try { localStorage.removeItem(POS_KEY); } catch (e) {} applyPos(b); placePanel(); });
  }
  // 📐 the panel always fits on screen: it opens on the side of the button with more room, its height is capped to that room
  //    (the conversation scrolls inside), and it is placed again whenever its content grows or the window changes size
  function placePanel() {
    var p = $('#cgPanel'), b = $('#cgBtn'); if (!p || p.hidden || !b) return;
    var M8 = 10, r = b.getBoundingClientRect(), pw = Math.min(p.offsetWidth || 360, innerWidth - 2 * M8);
    var above = r.top - M8 * 2, below = innerHeight - r.bottom - M8 * 2, side = savedPos() ? (above >= below ? 'up' : 'down') : 'up', room = Math.max(220, side === 'up' ? above : below);
    p.style.maxHeight = Math.min(560, room, innerHeight - 2 * M8) + 'px';
    var ph = Math.min(p.offsetHeight, innerHeight - 2 * M8);
    if (!savedPos()) { p.style.left = p.style.top = ''; p.style.right = '18px'; p.style.bottom = Math.max(M8, innerHeight - r.top + M8) + 'px'; return; }
    var x = r.left + r.width / 2 > innerWidth / 2 ? r.right - pw : r.left, y = side === 'up' ? r.top - ph - M8 : r.bottom + M8;
    p.style.left = Math.max(M8, Math.min(innerWidth - pw - M8, x)) + 'px'; p.style.top = Math.max(M8, Math.min(innerHeight - ph - M8, y)) + 'px'; p.style.right = 'auto'; p.style.bottom = 'auto';
  }

  function openPanel() {
    var p = $('#cgPanel');
    if (!p) {
      p = document.createElement('div'); p.id = 'cgPanel';
      var LL = (window.ChampI18n && window.ChampI18n.langs) || [['en', 'English']];
      p.innerHTML = '<div class="cgp-h"><img src="../assets/gkh-globe.webp" alt=""><b>Champ</b><select id="cgLang" title="Champ\'s language (the whole console changes too)">' + LL.map(function (l) { return '<option value="' + l[0] + '" data-full="' + esc(l[1]) + '" data-code="' + esc(String(l[0]).slice(0, 2).toUpperCase()) + '"' + (l[0] === lang() ? ' selected' : '') + '>' + esc(String(l[0]).slice(0, 2).toUpperCase()) + '</option>'; }).join('') + '</select>' +
        '<button type="button" class="cgp-v" id="cgVoice"></button><span class="cg-ctl"><button type="button" id="cgPause" title="Pause Champ">⏸</button><button type="button" id="cgStop" title="Stop Champ talking">⏹</button></span><button type="button" class="cgp-x" title="Close">✕</button></div><div class="cgp-log" id="cgLog"></div>' +
        '<div class="cgp-menu" id="cgMenu" hidden></div>' +
        '<p class="cgp-hint" id="cgHint">Tap 🎙 and ask, or say “menu”.</p>' +
        '<form class="cgp-f" id="cgF"><button type="button" class="cgp-mic" id="cgMic" title="Tap and ask; I listen until you finish (tap again to send). Say “menu” for the list.">🎙</button><input id="cgQ" maxlength="300" placeholder="Ask me anything…"><button class="cgp-send" type="submit" title="Ask">➤</button><button type="button" class="cgp-mbtn" id="cgMenuBtn" title="Menu: everything I can show you">☰</button></form>';
      document.body.appendChild(p);
      p.querySelector('.cgp-x').onclick = closePanel; voiceBtn();
      // ⏸ ⏹ while Champ talks: pause (and carry on), or stop
      $('#cgPause').onclick = function () { var b = this; if (!V.paused) { V.paused = true; if (V.audio) try { V.audio.pause(); } catch (e) {} try { window.speechSynthesis && window.speechSynthesis.pause(); } catch (e) {} b.textContent = '▶'; b.title = 'Carry on'; }
        else { V.paused = false; if (V.audio) { var pr = V.audio.play(); if (pr && pr.catch) pr.catch(function () {}); } try { window.speechSynthesis && window.speechSynthesis.resume(); } catch (e) {} b.textContent = '⏸'; b.title = 'Pause Champ'; } };
      $('#cgStop').onclick = function () { hush(); };
      $('#cgVoice').onclick = function () { V.on = !V.on; try { localStorage.setItem('cgVoice', V.on ? 'on' : 'off'); } catch (e) {} voiceBtn(); if (!V.on) hush(); else { V.warned = false; speak(lastBot || 'Hello!'); } };
      // 🌐 the language box shows just the code (EN); the full names show while it is open
      var lgs = $('#cgLang'), lgFull = function (f) { Array.prototype.forEach.call(lgs.options, function (o) { o.textContent = o.getAttribute(f ? 'data-full' : 'data-code'); }); };
      lgs.onmousedown = lgs.onfocus = function () { lgFull(true); }; lgs.onblur = function () { lgFull(false); };
      lgs.onchange = function () { lgFull(false); var l = this.value; if (window.ChampI18n) window.ChampI18n.set(l); };   // the champ:lang listener redraws the panel
      $('#cgF').onsubmit = function (e) { e.preventDefault(); var q = $('#cgQ').value.trim(); if (q) { $('#cgQ').value = ''; ask(q); } };
      $('#cgMic').onclick = mic; $('#cgMenuBtn').onclick = function () { menu(); };
      chipsFill(p);
    }
    p.hidden = false; watchBtn(); stratMode(); placePanel();
    if (!p._ro && window.ResizeObserver) { p._ro = new ResizeObserver(function () { placePanel(); }); p._ro.observe(p); }   // its content grows (Champ's message arrives): place it again
    var core = planHash();
    if (core && !W.told[core]) watchBrief(false);   // in a project: Champ's view of it comes first
    else if (!core) greet(false);   // in a project, Champ's view of it is the hello
  }
  // ☰ the menu: everything Champ can show you, in groups (tap ☰, or say / type "menu")
  var MENU = [['📂 Portfolio', ['programs', 'deps', 'summary', 'pipeline']], ['📁 In a project', ['backlog', 'sprint', 'charter', 'plandoc', 'bom', 'task', 'note', 'board', 'budget', 'risk', 'critical', 'change', 'intel']], ['🚀 Getting started', ['project', 'profile', 'language']], ['👥 Team and access', ['user', 'people', 'calendar']]];
  var IC = { backlog: '📋', sprint: '🏃', programs: '🗂', deps: '🔗', summary: '📊', pipeline: '▦', charter: '📜', plandoc: '📘', bom: '🧱', task: '＋', note: '🗒', board: '🖼', budget: '💰', risk: '⚠', critical: '⚡', change: '🔁', intel: '🧠', project: '📅', profile: '🙋', language: '🌐', user: '🔐', people: '👥', calendar: '📆' };
  function chipsFill(p) {
    var ids = [].concat.apply([], MENU.map(function (g) { return g[1]; })), tt = ids.map(function (id) { return T.filter(function (x) { return x.id === id; })[0].t; });
    tr(tt.concat(MENU.map(function (g) { return g[0]; }), ['Tap 🎙 and ask, or say “menu”.', 'Ask me anything…', 'Everything I can show you'])).then(function (L) {
      var at = 0, g0 = tt.length;
      $('#cgMenu').innerHTML = '<div class="cgp-mh">' + esc(L[L.length - 1]) + '<button type="button" id="cgMenuX">✕</button></div>' + MENU.map(function (g, gi) {
        return '<p>' + esc(L[g0 + gi]) + '</p><div class="cgp-mg">' + g[1].map(function (id) { var t = L[at++]; return '<button type="button" data-cgt="' + id + '"><i>' + IC[id] + '</i>' + esc(t) + '</button>'; }).join('') + '</div>'; }).join('');
      $('#cgHint').textContent = L[L.length - 3]; $('#cgQ').placeholder = L[L.length - 2];
      p.querySelectorAll('[data-cgt]').forEach(function (b) { b.onclick = function () { $('#cgMenu').hidden = true; start(T.filter(function (x) { return x.id === b.getAttribute('data-cgt'); })[0]); }; });
      $('#cgMenuX').onclick = function () { $('#cgMenu').hidden = true; };
    });
  }
  function menu(spoken) { openPanel(); var m = $('#cgMenu'); m.hidden = spoken ? false : !m.hidden; if (!m.hidden) { m.scrollTop = 0; if (spoken) reply('Here is everything I can show you. Pick one, or just ask.'); } }
  var MENU_WORDS = /^(the )?(menu|main menu|show (me )?(the )?menu|open (the )?menu|options|help|what can you do\??|what can you show me\??|menu utama|tunjuk menu|மெனு|菜单|メニュー|메뉴|منو|القائمة|मेनू|เมนู)[.!? ]*$/i;
  // the hello: once a session (and again in a new language)
  var GREET = 'Hello, I’m Champ! 👋 Think of me as your co-pilot in Project Champ. Ask me how to do anything, like making a charter, a BOM or a new user, and I’ll show you exactly where to click, step by step. I can also answer your project management questions, like what to do when a project runs late. Tap 🎙 and just ask, or say “menu” to see everything I can show you.';
  function greet(again) {
    var k = 'cgHello'; try { if (!again && sessionStorage.getItem(k) === lang()) { var L0 = $('#cgLog'); if (L0 && !L0.children.length) reply('Hi again! What can I help with?', true); return; } sessionStorage.setItem(k, lang()); } catch (e) {}
    var L = $('#cgLog'); if (L && again) L.innerHTML = ''; reply(GREET);
  }
  // closing Champ clears the conversation: it opens clean next time (in a project, with its view of the project again)
  function closePanel() { var p = $('#cgPanel'); if (!p) return; p.hidden = true; hush(); micStop(); var L = $('#cgLog'); if (L) L.innerHTML = ''; var m = $('#cgMenu'); if (m) m.hidden = true; W.told = {}; lastBot = ''; }
  function say(who, text) { var L = $('#cgLog'); if (!L) return; var d = document.createElement('div'); d.className = 'cgp-m cgp-' + who; d.textContent = text; L.appendChild(d); L.scrollTop = L.scrollHeight; return d; }
  var lastBot = '';
  function reply(text, quiet) { var p = $('#cgPanel'); if (!p || p.hidden) { if (p) p.hidden = false; else openPanel(); } tr([text]).then(function (x) { say('bot', x[0]); lastBot = x[0]; if (!quiet) speak(x[0]); }); }

  // ❓ the help centre's articles (assets/help/articles.js): shown in the panel, and offered with Champ's answers
  var H = null, hLoad = function () { if (!H) H = import('../assets/help/articles.js?v=13').catch(function () { H = null; return null; }); return H; };
  function helpCard(a, sub) {   // an article (or one of its sections) in the panel, in the console's language
    var subs = (a.subs || []).filter(function (x) { return !sub || x.id === sub; }); if (!subs.length) subs = a.subs || [];
    var list = [a.t, a.s, '▶ Show me', 'Open in the help centre'];
    subs.forEach(function (x) { list.push(x.h); x.st.forEach(function (y) { list.push(y); }); if (x.tip) list.push(x.tip); });
    return tr(list).then(function (L) {
      var i = 4, d = document.createElement('div'); d.className = 'cgp-m cgp-bot cgp-help';
      var h = '<b class="cgp-ht">📖 ' + esc(L[0]) + '</b><p>' + esc(L[1]) + '</p>';
      subs.forEach(function (x) { h += '<div class="cgp-hs"><b>' + esc(L[i++]) + '</b><ol>' + x.st.map(function () { return '<li>' + esc(L[i++]) + '</li>'; }).join('') + '</ol>' + (x.tip ? '<small>💡 ' + esc(L[i++]) + '</small>' : '') + '</div>'; });
      var t = a.g && T.filter(function (x) { return x.id === a.g; })[0];
      h += '<div class="cgp-hb">' + (t ? '<button type="button" class="cgp-show" data-hshow>' + esc(L[2]) + '</button>' : '') + '<a href="#help/' + esc(a.id) + (sub ? '/' + esc(sub) : '') + '" class="cgp-hl">' + esc(L[3]) + ' ↗</a></div>';
      d.innerHTML = h;
      var b = d.querySelector('[data-hshow]'); if (b) b.onclick = function () { start(t); };
      return { el: d, say: L[1] };
    });
  }
  function showHelp(id, sub, quiet) {
    openPanel();
    var n = ++showHelp.n, live = function () { var p = $('#cgPanel'); return n === showHelp.n && p && !p.hidden; };   // closed (or asked again) meanwhile: drop it
    return hLoad().then(function (m) { if (!live()) return; var a = m && m.byId(id); if (!a) return reply('That help article is not here any more. Ask me instead.');
      return helpCard(a, sub).then(function (c) { var L = $('#cgLog'); if (!L || !live()) return; L.appendChild(c.el); L.scrollTop = Math.max(0, c.el.offsetTop - 8); lastBot = c.say; if (!quiet) speak(c.say); }); });
  }
  showHelp.n = 0;
  function helpLink(d, id, sub) {   // "📖 Read: …" under one of Champ's answers
    hLoad().then(function (m) { var a = m && m.byId(id); if (!a || !d) return; var s = sub && (a.subs || []).filter(function (x) { return x.id === sub; })[0];
      tr(['📖 Read: ' + (s ? s.h : a.t)]).then(function (x) { var b = document.createElement('button'); b.type = 'button'; b.className = 'cgp-show cgp-read'; b.textContent = x[0]; b.onclick = function () { showHelp(id, sub); }; d.appendChild(b); }); });
  }

  // what did they ask for? words first (fast, works offline), then the AI (any language, any wording)
  function local(q) {
    var s = q.toLowerCase(), best = null, top = 0;
    T.forEach(function (t) { var n = 0; t.k.split('|').forEach(function (w) { if (w && s.indexOf(w) >= 0) n += w.length; }); if (n > top) { top = n; best = t; } });
    return top >= 3 ? best : null;
  }
  var HOW = /\b(how|where|show me|guide me|walk me|can i|cara|bagaimana|di mana|tunjuk)\b|எப்படி|எங்கே|如何|怎么|どうやって|어떻게|چگونه|كيف|कैसे|ทำอย่างไร/i;
  // 🧭 on the CEO view Champ is a strategy adviser (the ideas of Drucker and Porter, never named to the user): questions go to the CEO screen's own adviser (admin-ceo.js)
  var stratOn = function () { return /^#ceo(\/|$)/.test(location.hash) && !!M.ceoAsk; };
  function stratMode() {
    var p = $('#cgPanel'); if (!p) return; var on = stratOn();   // still Champ: same name and look, with the whole project environment and an executive layer behind it
    if (on && !p.getAttribute('data-strat')) { p.setAttribute('data-strat', '1'); tr(['Ask me anything about your projects: who the customer or project manager is, what a contract or document says, what is late, the risks, the money, or what we should do next. I search everything in Champ to answer.']).then(function (x) { say('bot', x[0]); }); }
    if (!on) p.removeAttribute('data-strat');
  }
  window.addEventListener('hashchange', stratMode);
  // 👔 moving onto or off the CEO view: Champ folds back into its button (the conversation there is about the portfolio)
  var lastCeo = /^#ceo(\/|$)/.test(location.hash);
  window.addEventListener('hashchange', function () { var now = /^#ceo(\/|$)/.test(location.hash); if (now !== lastCeo) { var p = $('#cgPanel'); if (p && !p.hidden) closePanel(); } lastCeo = now; watchBtn(); });
  function stratAsk(q) {
    var wait = say('bot', '🔎 Searching your projects…');
    M.ceoAsk(q).then(function (a) {
      if (wait) wait.remove(); var d = say('bot', ''); lastBot = a.say || a.answer;
      d.innerHTML = '<div class="cgp-rep"><p>' + esc(a.answer) + '</p>' + (a.options && a.options.length ? '<b>Options</b><ol>' + a.options.map(function (o) { return '<li><b>' + esc(o.option) + '</b><br><span class="up">▲ ' + esc(o.upside) + '</span><br><span class="dn">▼ ' + esc(o.downside) + '</span></li>'; }).join('') + '</ol>' : '') +
        (a.decision ? '<b>Decision</b><p>' + esc(a.decision) + '</p>' : '') + (a.measures && a.measures.length ? '<b>Track</b><ul>' + a.measures.map(function (m) { return '<li>' + esc(m) + '</li>'; }).join('') + '</ul>' : '') + '</div>';
      var L = $('#cgLog'); if (L) L.scrollTop = L.scrollHeight;
      // 🔊 the whole answer, read out in the order it is on screen, so the CEO gets the full picture by ear
      var dot = function (t) { t = String(t || '').trim(); return t && !/[.!?]$/.test(t) ? t + '.' : t; }, ord = ['First', 'Second', 'Third'];
      var full = [dot(a.answer)].concat((a.options || []).length ? ['There are ' + a.options.length + ' options.'] : [], (a.options || []).map(function (o, i) { return (ord[i] || 'Next') + ' option: ' + dot(o.option) + ' The upside: ' + dot(o.upside) + ' The downside: ' + dot(o.downside); }),
        a.decision ? ['My decision: ' + dot(a.decision)] : [], (a.measures || []).length ? ['What to track: ' + dot(a.measures.join('; '))] : []).join(' ');
      lastBot = full; speak(full);
    }).catch(function (e) { if (wait) wait.remove(); say('bot', (e && e.message) || 'I could not answer just now. Ask again in a moment.'); });
  }
  var TREE_WORDS = /\b(circuit ?tree|champ ?tree|tree ?view|(open|show|see)( me)?( the)? (champ |circuit )?tree)\b|^tree$|pokok litar|pokok champ/i;   // 🌳 the circuit tree, full screen
  function ask(q) {
    if (window.MBS && window.MBS.bumi && window.MBS.bumi.isCall(q)) { window.MBS.bumi.show(); return; }   // 🌍 "Bumi", typed or said: she appears instead of Champ answering
    openPanel(); say('me', q);
    if (TREE_WORDS.test(q.trim()) && M.openTree) { reply('Opening the Champ circuit tree. Tap a branch to light it up; press Close or Esc to come back.'); setTimeout(M.openTree, 400); return; }
    if (stratOn() && !MENU_WORDS.test(q.trim())) return stratAsk(q);
    if (MENU_WORDS.test(q.trim())) return menu(true);
    var hit = (HOW.test(q) || q.split(/\s+/).length <= 4) ? local(q) : null; if (hit) return start(hit);   // "how do I make a charter?": straight to the guide
    var wait = say('bot', '…');
    api('guideAsk', { q: q, page: location.hash.slice(1, 60), core: planHash(), tours: T.map(function (t) { return { id: t.id, t: t.t }; }) }).then(function (r) {
      if (wait) wait.remove();
      var t = T.filter(function (x) { return x.id === r.tour; })[0];
      if (r.answer) { var d = say('bot', r.answer); lastBot = r.answer; if (!(t && r.how)) speak(r.answer);
        if (r.notes && r.notes.length) { var nt = document.createElement('small'); nt.className = 'cgp-kb'; nt.textContent = '📚 ' + r.notes.join(' · '); d.appendChild(nt); }
        if (r.help && r.help.id) helpLink(d, r.help.id, r.help.sub);
        if (t && !r.how) tr(['▶ Show me: ' + t.t]).then(function (x) { var b = document.createElement('button'); b.type = 'button'; b.className = 'cgp-show'; b.textContent = x[0]; b.onclick = function () { start(t); }; d.appendChild(b); }); }
      if (t && (r.how || !r.answer)) setTimeout(function () { start(t); }, r.answer ? 900 : 0);
      else if (!r.answer && r.help && r.help.id) showHelp(r.help.id, r.help.sub);
      else if (!r.answer) reply('I can show you how to: ' + T.slice(0, 8).map(function (x) { return x.t.toLowerCase(); }).join(', ') + '. Which one?');
    }).catch(function () { if (wait) wait.remove(); hLoad().then(function (m) { var r0 = m && m.search(q, 1)[0]; if (r0) return showHelp(r0.id, r0.sub); reply('I can show you how to: ' + T.slice(0, 8).map(function (x) { return x.t.toLowerCase(); }).join(', ') + '. Which one?'); }); });
  }

  // 🎙 tap to talk: records until you stop talking, then Champ's ears (Azure) write it down in the console's language
  var rec = null;
  // the browser's own speech recognition first (Chrome, Edge, Safari: instant, many languages); Azure when the browser has none
  var SRL = { en: 'en-AU', ms: 'ms-MY', id: 'id-ID', ta: 'ta-IN', zh: 'zh-CN', hi: 'hi-IN', ar: 'ar-AE', fa: 'fa-IR', vi: 'vi-VN', th: 'th-TH', tl: 'fil-PH', ja: 'ja-JP', ko: 'ko-KR', es: 'es-ES', fr: 'fr-FR', de: 'de-DE', pt: 'pt-BR', sw: 'sw-KE', km: 'km-KH' };
  var sr = null, micGen = 0;
  // 🎙 closing Champ stops the microphone and drops anything it was still hearing or sending
  function micStop() { micGen++; var x = sr; sr = null; mic.finish = null; if (x) { try { x.abort(); } catch (e) {} } if (rec && rec.state === 'recording') { rec.silent = true; try { rec.stop(); } catch (e) {} } var m = $('#cgMic'); if (m) m.classList.remove('rec', 'busy'); }
  function mic() {
    var m = $('#cgMic'), SR = window.SpeechRecognition || window.webkitSpeechRecognition, gen = micGen; hush();
    if (sr) { if (mic.finish) mic.finish(); else { try { sr.stop(); } catch (e) {} } return; }   // tap again: done talking
    if (NOVOICE[lang()]) return reply('Voice isn’t available in Kinyarwanda yet. Please type your question and I’ll answer in writing.', true);
    if (SR && !mic.azure) {
      // listens until you have finished: pauses to breathe or think do not end it. It stops after ~3 seconds of silence once
      // you have spoken (8 seconds if you have not started), or when you tap the microphone again; if the browser ends the
      // session on its own mid-question, it is restarted and keeps what you said so far
      var finals = '', interim = '', failed = false, done = false, timer = null, GAP = 3000, r = null;
      var text = function () { return (finals + ' ' + interim).replace(/\s+/g, ' ').trim(); };
      var finish = function () { done = true; clearTimeout(timer); try { if (r) r.stop(); } catch (e) {} };
      var arm = function (ms) { clearTimeout(timer); timer = setTimeout(finish, ms); };
      var listen = function () {
      r = new SR(); r.lang = SRL[lang()] || 'en-AU'; r.interimResults = true; r.maxAlternatives = 1; r.continuous = true;
      r.onresult = function (e) { interim = ''; for (var k = e.resultIndex; k < e.results.length; k++) { var tx = e.results[k][0].transcript; if (e.results[k].isFinal) finals += ' ' + tx; else interim += ' ' + tx; } $('#cgQ').value = text(); if (text()) arm(GAP); };
        r.onerror = function (e) { if (e.error === 'no-speech' || e.error === 'aborted') return; failed = true; if (e.error === 'not-allowed') reply('The microphone is blocked. Allow it in the browser (the 🔒 next to the address), or type your question.'); else if (e.error === 'network' || e.error === 'language-not-supported' || e.error === 'service-not-allowed' || e.error === 'audio-capture') { mic.azure = true; } else if (e.error === 'no-speech' || e.error === 'aborted') failed = false; };
      r.onend = function () { if (gen !== micGen) return;   // Champ was closed
        if (interim) { finals += ' ' + interim; interim = ''; } if (!done && !failed) { try { listen(); return; } catch (e) {} } clearTimeout(timer); sr = null; mic.finish = null; m.classList.remove('rec'); var q = text(); $('#cgQ').value = ''; if (NOVOICE[lang()]) return;   /* switched to Kinyarwanda meanwhile: text only, drop it */ if (q) ask(q); else if (mic.azure && failed) mic(); else if (!failed) reply('I did not catch that. Tap the microphone and ask again, or type it.', true); };
      sr = r; r.start(); };
      mic.finish = finish;
      try { listen(); arm(8000); m.classList.add('rec');
        if (window.ChampMicCheck) window.ChampMicCheck(function (msg) { if (sr) { failed = true; finish(); } reply(msg); });   // the computer gives the browser a switched-off microphone: say so
        return; } catch (e) { sr = null; mic.finish = null; mic.azure = true; }
    }
    if (rec && rec.state === 'recording') { rec.stop(); return; }
    if (!navigator.mediaDevices || !window.MediaRecorder) return reply('This browser cannot use the microphone here. Type your question instead.');
    navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }).then(function (stream) {
      var chunks = [], types = ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/mp4', 'audio/webm'], mt = types.filter(function (t) { return MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t); })[0] || '';
      rec = new MediaRecorder(stream, mt ? { mimeType: mt } : undefined); m.classList.add('rec');
      rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
      rec.onstop = function () {
        stream.getTracks().forEach(function (t) { t.stop(); }); m.classList.remove('rec'); m.classList.add('busy');
        var type = (rec.mimeType || mt || 'audio/webm').split(';')[0], blob = new Blob(chunks, { type: type }), l = lang(), langs = l === 'en' ? 'en' : l + ',en';
        if (rec.silent || NOVOICE[lang()]) { m.classList.remove('busy'); return; }   // already explained, or switched to Kinyarwanda (text only): the microphone is switched off
        if (blob.size < 1200) { m.classList.remove('busy'); return reply('I did not hear anything. Tap the microphone and ask again.'); }
        fetch('/.netlify/functions/stt?langs=' + encodeURIComponent(langs) + '&prefer=' + encodeURIComponent(l), { method: 'POST', headers: { 'Content-Type': type }, body: blob })
          .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || 'Voice input is not available right now. Type your question instead.'); return j; }); })
          .then(function (j) { m.classList.remove('busy'); if (gen !== micGen) return; if (j.text) ask(j.text); else reply('I did not catch that. Tap the microphone and ask again, or type it.'); })
          .catch(function (e) { m.classList.remove('busy'); reply(e.message); });
      };
      rec.start();
      if (window.ChampMicCheck) window.ChampMicCheck(function (msg) { if (rec.state === 'recording') { rec.silent = true; rec.stop(); } reply(msg); });
      // stops by itself after you finish talking (about 1.3 s of quiet), or after 12 seconds
      var stopAt = setTimeout(function () { if (rec.state === 'recording') rec.stop(); }, 45000);   // a long question is fine (up to 45 seconds)
      try {
        var AC = window.AudioContext || window.webkitAudioContext, ctx = new AC(), an = ctx.createAnalyser(), buf = new Uint8Array(1024), spoke = false, quiet = 0, t0 = Date.now(), floor = 0, nf = 0;
        ctx.createMediaStreamSource(stream).connect(an); an.fftSize = 1024;
        (function tick() {
          if (rec.state !== 'recording') { clearTimeout(stopAt); ctx.close && ctx.close(); return; }
          an.getByteTimeDomainData(buf); var sum = 0; for (var i = 0; i < buf.length; i++) { var x = (buf[i] - 128) / 128; sum += x * x; }
          var rms = Math.sqrt(sum / buf.length), now = Date.now();
          if (now - t0 < 350) { floor += rms; nf++; return setTimeout(tick, 40); }
          if (rms > Math.max(0.012, floor / Math.max(1, nf) * 2.5)) { spoke = true; quiet = 0; } else if (spoke) { quiet = quiet || now; if (now - quiet > 2500) { rec.stop(); return; } }
          if (!spoke && now - t0 > 7000) { rec.stop(); return; }
          setTimeout(tick, 40);
        })();
      } catch (e) {}
    }).catch(function () { reply('The microphone is blocked. Allow it in the browser (the 🔒 next to the address), or type your question.'); });
  }

  // the console changed language (from anywhere): Champ follows, nothing of the old language is left in the panel
  window.addEventListener('champ:lang', function () { if (NOVOICE[lang()]) { if (rec && rec.state === 'recording') { rec.silent = true; try { rec.stop(); } catch (e) {} } if (sr) { try { sr.abort ? sr.abort() : sr.stop(); } catch (e) {} } } });   // switched to Kinyarwanda mid-recording: stop it, drop the audio
  window.addEventListener('champ:lang', function () { var p = $('#cgPanel'); if (!p) return; var sl = $('#cgLang'); if (sl) sl.value = lang(); hush(); chipsFill(p); var L = $('#cgLog'); if (L) L.innerHTML = ''; if (!p.hidden) greet(true); });
  M.guide = { start: function (id) { var t = T.filter(function (x) { return x.id === id; })[0]; if (t) start(t); }, ask: ask, tours: T, help: showHelp };
  new MutationObserver(function () { if (!document.getElementById('app').hidden) btn(); }).observe(document.getElementById('app'), { attributes: true, attributeFilter: ['hidden'] });
  setTimeout(function () { if (!document.getElementById('app').hidden) btn(); }, 800);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && G.tour) end(); });
})();
