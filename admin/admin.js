/* MBS Console (CRM). Talks only to /.netlify/functions/admin. Everything shown is escaped (customer text is untrusted). */
(function () {
  'use strict';
  var API = '../.netlify/functions/admin';
  var STAGES = ['new', 'called', 'quoted', 'won', 'completed', 'invoiced', 'paid', 'lost'];
  var OPEN = ['new', 'called', 'quoted', 'won', 'completed', 'invoiced'];
  // GKH Project Champ: Pre-sales → Proposal submitted → Invoiced (milestone payments 1 to 12) → Signed off and closed
  var LABEL = { new: 'Pre-sales', called: 'Pre-sales', quoted: 'Proposal submitted', won: 'Awarded', completed: 'Awarded', invoiced: 'Invoiced', paid: 'Signed off and closed', lost: 'Lost' };
  var CHAMP_STAGES = ['new', 'quoted', 'invoiced', 'paid', 'lost'];
  var COLOR = { new: '#3B82F6', called: '#8B5CF6', quoted: '#F59E0B', won: '#10B981', completed: '#14B8A6', invoiced: '#6366F1', paid: '#16A34A', lost: '#9CA3AF' };
  var NEXT = { new: ['quoted', 'lost'], called: ['quoted', 'lost'], quoted: ['invoiced', 'lost'], won: ['invoiced'], completed: ['invoiced'], invoiced: ['invoiced', 'paid'], paid: [], lost: ['new'] };
  var TRADES = { B: 'Building & renovations', C: 'Concrete & cracks', W: 'Waterproofing & leaks', R: 'Roofing & gutters', T: 'Tiling', D: 'Doors & windows', G: 'Gyprock & plaster', O: 'Outdoor: decks, pergolas & fencing', F: 'Painting & finishes', E: 'Electrical', P: 'Plumbing', S: 'Storm damage', M: 'General maintenance' };
  var STORES = { 'mbs-jobs': 'Live database', 'mbs-jobs-test': 'Test database', 'mbs-visits': 'Visitor counter' };

  var $ = function (s, el) { return (el || document).querySelector(s); };
  var view = $('#view');
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var money = function (n) { return '$' + (Math.round((Number(n) || 0) * 100) / 100).toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
  var gst = function (n) { return Math.round((Number(n) || 0) / 11 * 100) / 100; };
  var date = function (t) { return t ? new Date(t).toLocaleString('en-AU', { timeZone: 'Australia/Sydney', day: 'numeric', month: 'short', year: '2-digit', hour: 'numeric', minute: '2-digit' }) : ''; };
  var day = function (t) { return t ? new Date(t).toLocaleDateString('en-AU', { timeZone: 'Australia/Sydney', day: 'numeric', month: 'short', year: 'numeric' }) : ''; };
  var chip = function (s) { return '<span class="chip st-' + esc(s) + '">' + esc(LABEL[s] || s) + '</span>'; };
  var tel = function (p) { return String(p || '').replace(/[^\d+]/g, ''); };

  // the console in English: project names written in another language (a Tamil, Malay or French project) are shown in
  // English too. Only names that are clearly not English are sent (another script, or common Malay / French / Spanish ...
  // words); the stored names are not changed. In any other language the page translation already does this.
  var FOREIGN = /[^\u0000-\u024F\u2000-\u2BFF\uFE00-\uFE0F\uD800-\uDFFF]|\b(dan|untuk|yang|dengan|di|ke|dari|laporan|perundingan|projek|majlis|jamuan|pengurusan|pelan|kajian|pembangunan|harijadi|perkahwinan|sistem|baharu|et|pour|des|du|le|la|les|une|projet|gestion|mise|el|los|las|para|y|del|proyecto|und|der|die|für|projekt|com|uma|não|untuk)\b/i;
  var NAMED = { planPipelineList: ['cards'], planList: ['plans'], planProgramList: ['cards', 'plans'] };
  function namesInEnglish(action, j) {
    var lang = (window.ChampI18n && window.ChampI18n.get()) || 'en', keys = NAMED[action];
    if (lang !== 'en' || !keys || !window.ChampI18n || !window.ChampI18n.strings) return j;
    var rows = [], list = [];
    keys.forEach(function (k) { (Array.isArray(j[k]) ? j[k] : []).forEach(function (x) { ['name', 'title'].forEach(function (f) { var v = x && x[f]; if (typeof v === 'string' && FOREIGN.test(v)) { rows.push([x, f, v]); if (list.indexOf(v) < 0) list.push(v); } }); }); });
    if (!list.length) return j;
    return window.ChampI18n.strings(list, 'en', true).then(function (m) { rows.forEach(function (r) { var t = m[r[2]]; if (t) { r[0][r[1] + 'Orig'] = r[2]; r[0][r[1]] = t; } }); return j; }).catch(function () { return j; });
  }
  function api(action, data) {
    return fetch(API, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-MBS-Admin': '1', 'X-Champ-Lang': (window.ChampI18n && window.ChampI18n.get()) || 'en' }, body: JSON.stringify(Object.assign({ action: action }, data || {})) })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (r.status === 401 && action !== 'login') { showLogin(); throw new Error('Please log in again'); }
          if (!r.ok) throw new Error(j.error || ('Error ' + r.status));
          return namesInEnglish(action, j);
        });
      });
  }
  var toastT;
  function toast(msg, err) {
    var t = $('#toast'); t.textContent = msg; t.className = 'toast show' + (err ? ' err' : '');
    clearTimeout(toastT); toastT = setTimeout(function () { t.className = 'toast' + (err ? ' err' : ''); }, 3200);
  }
  function fail(e) { toast(e.message || String(e), true); }
  // 🪟 pop-ups stay open until you close them (✕, Cancel or Esc): a stray click outside no longer shuts them
  function modal(html) { $('#modalBody').innerHTML = html; var c = $('#modal .modal-card'); if (c && !c.querySelector('.modal-x')) c.insertAdjacentHTML('afterbegin', '<button type="button" class="modal-x" data-close title="Close" aria-label="Close">✕</button>'); $('#modal').hidden = false; var f = $('#modalBody input,#modalBody button'); if (f) f.focus(); }
  function closeModal() { if ($('#modal').getAttribute('data-locked')) return; $('#modal').hidden = true; $('#modalBody').innerHTML = ''; }
  $('#modal').addEventListener('click', function (e) { var x = e.target.closest && e.target.closest('[data-close]'); if (x) closeModal(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('#modal').hidden) closeModal(); });
  function confirmBox(title, text, okLabel, danger) {
    return new Promise(function (res) {
      modal('<h2>' + esc(title) + '</h2><p>' + text + '</p><div class="actions" style="justify-content:flex-end"><button class="btn" data-close type="button">Cancel</button><button class="btn ' + (danger ? 'btn-danger' : 'btn-gold') + '" id="okBtn" type="button">' + esc(okLabel) + '</button></div>');
      $('#okBtn').onclick = function () { closeModal(); res(true); };
      $('#modal').addEventListener('click', function once(e) { if (e.target.closest && e.target.closest('[data-close]')) { $('#modal').removeEventListener('click', once); res(false); } });
    });
  }

  /* ---------------- login ---------------- */
  function showLogin() { if (window.ChampPhone && window.ChampPhone.is) { location.replace('../login.html'); return; }   // 📱 phones sign in on the phone login page
    $('#app').hidden = true; $('#login').hidden = false; setTimeout(function () { var u = $('#loginForm [name=username]'); if (u) u.focus(); }, 50); }
  // v86: Users & access: what the signed-in person can use. The menu shows only the modules they have; a page they can't use says so.
  var NAVMOD = { raid: 'projects', pgm: 'projects', pmo: 'projects', ceo: 'projects', finance: 'projects', vault: 'projects', enquiries: 'crm', dashboard: 'crm', jobs: 'crm', customers: 'crm', new: 'crm', reminders: 'crm', wonderbird: 'crm', projects: 'projects', projnew: 'projects', programs: 'projects', deps: 'projects', psummary: 'projects', pboard: 'projects', builds: 'users', visitors: 'crm', quotes: 'accounts', invoices: 'accounts', expenses: 'accounts', accounts: 'accounts',
    inventory: 'stock', suppliers: 'stock', subs: 'subbies', subscomp: 'subbies', people: 'people', peoplecomp: 'people', peoplework: 'people', peoplecal: 'people', payroll: 'people', leave: 'people', ask: 'data', sql: 'data', data: 'data', activity: 'data', analytics: 'data', users: 'users' };
  var VIEWMOD = { esg: null, esgq: null, cso: null, svault: null, raid: 'projects', pgm: 'projects', pmo: 'projects', ceo: 'projects', finance: 'projects', vault: 'projects', programs: 'projects', deps: 'projects', enquiries: 'crm', visitors: 'crm', dashboard: 'crm', jobs: 'crm', job: 'crm', new: 'crm', reminders: 'crm', wonderbird: 'crm', reports: 'crm', customers: 'crm', customer: 'crm', projects: 'projects', portfolio: 'projects', plan: 'projects', swms: 'projects',
    quotes: 'accounts', invoices: 'accounts', doc: 'accounts', expenses: 'accounts', accounts: 'accounts', inventory: 'stock', subs: 'subbies', people: 'people', payroll: 'people', leave: 'people', myleave: null, me: null, help: null, sql: 'data', data: 'data', activity: 'data', analytics: 'data', users: 'users' };
  var LVN = { none: 0, view: 1, edit: 2 };
  function allowed(mod, lv, alt) { var me = window.MBS && window.MBS.me; if (!me || me.owner) return true; var m = me.mods || {}; if (LVN[m[mod]] >= LVN[lv || 'view']) return true; if (me.scope) return false; return (alt || []).some(function (k) { return LVN[m[k]] >= 1; }); }   // v91: a sub-contractor: no support reads
  function applyAccess(me) {
    window.MBS.me = me;
    var vEl = document.querySelector('.side-foot .ver, .ver'); if (vEl && me && me.build) { vEl.textContent = 'PC ' + me.build.label; vEl.title = 'Build ' + me.build.build + (me.build.commit ? ' · commit ' + me.build.commit : '') + ' (Admin > Builds)'; }
    Array.prototype.forEach.call(document.querySelectorAll('[data-nav]'), function (a) { var mod = NAVMOD[a.getAttribute('data-nav')]; a.hidden = (!!mod && !allowed(mod, 'view')) || (a.hasAttribute('data-owner') && !me.owner && !(me.role === 'System administrator' && a.getAttribute('data-nav') === 'activity')); });   // 🛠 a System administrator sees the activity log   // the super user's own pages (activity log, builds, knowledge base)
    Array.prototype.forEach.call(document.querySelectorAll('.side-nav .side-h'), function (h) { var n = h.nextElementSibling, any = false; while (n && !n.classList.contains('side-h')) { if (n.matches('[data-nav]') && !n.hidden) any = true; n = n.nextElementSibling; } h.hidden = !any; });
    var ceoOk = !!(me.owner || ['CEO', 'CFO', 'PMO Director'].indexOf(me.role) >= 0) && !me.scope;   // 👔 the CEO view: the CEO, the super user, directors and managers
    Array.prototype.forEach.call(document.querySelectorAll('[data-ceo]'), function (a) { a.hidden = !ceoOk; });
    var pmoOk = !!(me.owner || me.role === 'CEO' || me.role === 'PMO Director') && !me.scope;   // 🧭 the PMO view: the PMO Director (their home), the CEO and the super user
    Array.prototype.forEach.call(document.querySelectorAll('[data-pmo]'), function (a) { a.hidden = !pmoOk; });
    Array.prototype.forEach.call(document.querySelectorAll('[data-pgmv]'), function (a) { a.hidden = me.role !== 'Program manager'; });   // 🗺 the Program view: program managers only (their home)
    var lead = ['Project manager', 'Scrum Master', 'Product Owner'].indexOf(me.role) >= 0 && !!(me.pgm && me.pgm.kind === 'project');   // 📁 a delivery lead: the billing of their own client projects
    var finOk = (!!(me.owner || me.role === 'CEO' || me.role === 'CFO') && !me.scope) || lead;   // 💵 Finance: the CEO, the CFO and the super user; 🔒 the vault: they, program directors and project managers (to file)
    Array.prototype.forEach.call(document.querySelectorAll('[data-fin]'), function (a) { a.hidden = !finOk; });
    Array.prototype.forEach.call(document.querySelectorAll('a[data-fin]'), function (a) { var t = a.lastChild; if (t && t.nodeType === 3) t.nodeValue = lead ? 'Billing' : 'Finance'; });   // a delivery lead sees it as Billing (their projects)
    if (!me.scope && window.MBS && MBS.finBadge) setTimeout(function () { MBS.finBadge(true); }, 1500);   // 💵 Finance also shows for program directors and project managers with billing to see, with its red count
    Array.prototype.forEach.call(document.querySelectorAll('[data-archive]'), function (a) { a.hidden = !(!me.scope && (me.owner || me.role === 'CEO' || me.role === 'PMO Director' || me.role === 'Site administrator')); });   // 🗄 the project archive
    Array.prototype.forEach.call(document.querySelectorAll('[data-vault]'), function (a) { a.hidden = !(finOk || (['PMO Director', 'Project manager', 'Scrum Master', 'Product Owner'].indexOf(me.role) >= 0 && !me.scope)); });
    document.body.classList.toggle('is-ceo', me.role === 'CEO' || me.role === 'CFO');   // read-only on plans: no New project
    $('#who').textContent = me.name || me.user; $('#who').title = (me.epsu ? 'EPSU' : me.owner ? 'Super user' : me.role) + ' · click to change your password';
    var r = $('#whoRole'); if (r) r.textContent = me.owner ? '⭐ Super user' : me.role;
    document.body.classList.toggle('is-owner', !!me.owner);
    envAccess(me);
    document.body.classList.toggle('is-subbie', !!me.scope);   // v91: a sub-contractor signed in to their project
  }
  // 🏢 an environment (EPSU): People (the register, team calendar, workload, my profile) yes; no ESG & Sustainability, no customers, and in Admin only Users & access and the activity log
  var ENV_HIDE = ['agents', 'linkedin', 'crmout', 'aiq', 'cso', 'esg', 'svault', 'esgq', 'learning', 'enquiries', 'visitors', 'knowledge', 'data', 'builds', 'dashboard', 'jobs', 'customers', 'new', 'reminders', 'wonderbird', 'inventory', 'suppliers', 'subs', 'subscomp', 'payroll', 'leave', 'quotes', 'invoices', 'expenses', 'accounts'];
  function envAccess(me) {
    if (me.env) {
      Array.prototype.forEach.call(document.querySelectorAll('[data-nav]'), function (a) { if (ENV_HIDE.indexOf(a.getAttribute('data-nav')) >= 0) a.hidden = true; });
      Array.prototype.forEach.call(document.querySelectorAll('.side-nav .side-h'), function (h) { var n = h.nextElementSibling, any = false; while (n && !n.classList.contains('side-h')) { if (n.matches('[data-nav],[data-today]') && !n.hidden) any = true; n = n.nextElementSibling; } h.hidden = !any; });
    }
    var r = $('#whoRole'); if (r) r.textContent = me.epsu ? '🏢 EPSU · ' + (me.envName || me.env) : me.owner && me.env ? '⭐ Super user · in ' + (me.envName || me.env) : r.textContent;
    document.body.classList.toggle('in-env', !!me.env);
    var chip = $('#envChip'); if (!chip) { var top = document.querySelector('header.top'); if (top) { chip = document.createElement('span'); chip.id = 'envChip'; chip.className = 'env-chip'; top.insertBefore(chip, top.querySelector('.top-search')); } }
    // the company's environment in the banner, bold on its own gradient (fixed colours, so it reads the same in every skin and theme)
    var bar = document.querySelector('.gkh-bar'), eb = $('#envBanner');
    if (bar && me.env && !eb) { eb = document.createElement('em'); eb.id = 'envBanner'; eb.className = 'env-banner'; bar.insertBefore(eb, bar.querySelector('small')); }
    if (eb) { eb.hidden = !me.env; eb.innerHTML = me.env ? '<i aria-hidden="true">🏢</i><b>' + esc(me.envName || me.env) + '</b>' + (/environment/i.test(me.envName || '') ? '' : '<u>Environment</u>') : ''; eb.title = me.env ? 'Everything here is in ' + (me.envName || me.env) + '\'s own environment' : ''; }
    if (chip) { chip.hidden = !me.env; chip.textContent = me.env ? '🏢 ' + (me.envName || me.env) : ''; chip.title = me.env ? 'You are working in the environment ' + (me.envName || me.env) + ' (' + me.env + '): nothing outside it shows here.' : ''; }
    // 🏢 Environments (after Help): the super user's alone, in every view; nobody else ever sees it
    Array.prototype.forEach.call(document.querySelectorAll('[data-envnav]'), function (a) { a.hidden = !me.su; });
    var old = $('#envSwitch'); if (old) old.remove();
  }
  function envSwitch(id) { api('envSwitch', { env: id || '' }).then(function () { try { sessionStorage.removeItem('champToday'); } catch (e) {} location.hash = '#programs'; location.reload(); }).catch(fail); }
  function firstPage() { var me0 = window.MBS && window.MBS.me; if (me0 && me0.scope) return 'portfolio'; if (me0 && me0.role === 'CEO') return 'ceo'; if (me0 && me0.role === 'PMO Director') return 'pmo'; if (me0 && me0.role === 'Program manager') return 'pgm'; if (me0 && me0.role === 'CFO') return 'finance';   // 💵 the CFO starts on Finance   // 👔 the CEO starts on the CEO view   // a contractor or project personnel: their projects only
    var order = [['programs', 'projects'], ['dashboard', 'crm'], ['quotes', 'accounts'], ['subs', 'subbies'], ['people', 'people'], ['sql/ask', 'data'], ['users', 'users']];
    for (var i = 0; i < order.length; i++) if (allowed(order[i][1], 'view')) return order[i][0]; return 'portfolio'; }
  // 🎯 Today: the start screen, once each time you sign in (a reload in the same tab does not bring it back)
  function todayReset() { try { sessionStorage.removeItem('champToday'); } catch (e) {} }
  function todayShow() { var seen = false, off = false; try { seen = sessionStorage.getItem('champToday') === '1'; sessionStorage.setItem('champToday', '1'); off = localStorage.getItem('champTodayOff') === '1'; } catch (e) {} if (!window.MBS.today) return; if (!seen && !off) window.MBS.today.open(true); else window.MBS.today.refresh(); }   // champTodayOff: the test suite only
  function showApp(user) {
    $('#login').hidden = true;
    api('me').then(function (me) {
      window.MBS.me = me; applyAccess(me);
      // 🧪 the sample programs, projects and ESG companies load by themselves once, the first time the super user signs in after this build
      if (me.owner && me.sampleDue) api('sampleSeed', { auto: true, today: new Date().toISOString().slice(0, 10) }).then(function (r) { var m = (r && r.made) || {}; if ((m.programs || []).length + (m.projects || []).length + (m.companies || []).length) window.MBS.toast('🧪 Sample data added: ' + (m.programs || []).length + ' programs, ' + (m.projects || []).length + ' projects and ' + (m.companies || []).length + ' ESG companies. Open Programs or ESG & Sustainability to see them.'); }).catch(function () {});
      if (window.ChampPhone && window.ChampPhone.is && window.MBS.phoneApp) { window.MBS.phoneApp.start(me); return; }   // 📱 a phone: only Today, like a messenger (champ-phone-app.js)
      $('#app').hidden = false;
      if (me.mustChange && window.MBS.users) { view.innerHTML = '<div class="empty">Set your own password to carry on.</div>'; window.MBS.users.changePassword(true); return; }
      if (me.scope) { var h = location.hash.slice(1), pc = (h.match(/^plan\/([^/]+)/) || [])[1]; if (!(/^(portfolio|raid|me|help)/.test(h) || (pc && me.scope.indexOf(pc) >= 0))) { location.hash = '#' + firstPage(); todayShow(); return; } }   // v91: their project only
      var vmod = VIEWMOD[(location.hash.slice(1) || 'programs').split('/')[0]];   // v108: null = any signed-in user (My leave)
      if (vmod !== null && !allowed(vmod || 'crm', 'view')) { var fp = firstPage(); if (location.hash.slice(1) !== fp) { location.hash = '#' + fp; todayShow(); return; } }
      if (me.role === 'CEO' || me.role === 'CFO') { var land = me.role === 'CEO' ? 'ceo' : 'finance', h0 = location.hash.slice(1); if (!h0 || h0 === 'programs' || h0 === 'portfolio') { location.hash = '#' + land; return; } route(); return; }   // 👔 the CEO lands on the CEO view, 💵 the CFO on Finance (no task list)   // 👔 the CEO lands on the CEO view (no task list)
      if (me.role === 'Program manager') { var h2 = location.hash.slice(1); if (!h2 || h2 === 'portfolio') { location.hash = '#pgm'; todayShow(); return; } }   // 🗺 a Program manager lands on their Program view
      if (me.role === 'PMO Director') { var h1 = location.hash.slice(1); if (!h1 || h1 === 'portfolio') { location.hash = '#pmo'; todayShow(); return; } }   // 🧭 the PMO Director lands on the PMO view (with their Today)
      route(); todayShow();
    }).catch(function () { showLogin(); });
  }
  $('#loginForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target, msg = $('#loginMsg'), btn = f.querySelector('button[type="submit"], button:not(.pw-eye)');   // the sign-in button, never the password eye inside the box
    msg.textContent = ''; btn.disabled = true; btn.textContent = 'Signing in…';
    var pj = $('#loginProj');
    api('login', { username: f.username.value, password: f.password.value, project: pj.hidden ? '' : f.project.value.trim() })
      .then(function (j) {
        if (j.needProject) { pj.hidden = false; msg.textContent = 'You are signing in as a sub-contractor: enter your project code.'; f.project.required = true; f.project.focus(); return; }   // v91
        f.password.value = ''; todayReset(); showApp(j.user);
      })
      .catch(function (err) { msg.textContent = err.message; if (pj.hidden) { f.password.value = ''; f.password.focus(); } else f.project.focus(); })
      .then(function () { btn.disabled = false; btn.textContent = 'Sign in'; });
  });
  // v97: "Sign in with Google" when the test site has it switched on (GOOGLE_CLIENT_ID)
  function googleButton() {
    api('loginOptions').then(function (o) {
      if (!o.google) return;
      var box = $('#gsiBox'), go = function () {
        try {
          window.google.accounts.id.initialize({ client_id: o.google, ux_mode: 'popup', callback: function (r) {
            var msg = $('#loginMsg'); msg.textContent = 'Signing in with Google…';
            api('loginGoogle', { credential: r.credential }).then(function (j) { msg.textContent = ''; todayReset(); showApp(j.user); }).catch(function (e) { msg.textContent = e.message; });
          } });
          window.google.accounts.id.renderButton($('#gsiBtn'), { theme: 'outline', size: 'large', text: 'signin_with', shape: 'pill', width: 280 });
          box.hidden = false;
        } catch (e) {}
      };
      box.hidden = false;
      if (window.google && window.google.accounts) return go();
      var sc = document.createElement('script'); sc.src = 'https://accounts.google.com/gsi/client'; sc.async = true; sc.onload = go;
      sc.onerror = function () { $('#gsiBtn').innerHTML = '<p class="muted" style="font-size:12.5px;margin:0">Google sign-in could not load. Check your connection.</p>'; };
      document.head.appendChild(sc);
    }).catch(function () {});
  }
  googleButton();
  $('#logout').addEventListener('click', function () { api('logout').then(function () { location.href = '../login.html'; }); });
  $('#who').addEventListener('click', function () { if (window.MBS.users) window.MBS.users.changePassword(false); });
  var closeMenu = function () { $('#side').classList.remove('open'); };
  $('#menuBtn').addEventListener('click', function () { $('#side').classList.toggle('open'); });
  $('#sideClose').addEventListener('click', closeMenu);
  $('#backdrop').addEventListener('click', closeMenu);

  /* v55: fold the menu into a slim strip of icons (desktop and tablet): tap the ‹ › tab, drag it, swipe the menu, or press [ */
  (function () {
    var side = $('#side'), fold = $('#sideFold'), KEY = 'mbsSideMini';
    var get = function () { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } };
    var set = function (mini) {
      document.body.classList.toggle('side-mini', mini);
      fold.textContent = mini ? '›' : '‹';
      fold.setAttribute('aria-label', mini ? 'Show the menu' : 'Hide the menu');
      fold.title = mini ? 'Show the menu (or swipe right). Press [ to switch.' : 'Hide the menu (or swipe left). Press [ to switch.';
      try { localStorage.setItem(KEY, mini ? '1' : '0'); } catch (e) {}
      setTimeout(function () { window.dispatchEvent(new Event('resize')); }, 260);   // charts, maps and the Gantt fit the new width
    };
    // the names show as tooltips when only the icons are showing
    Array.prototype.forEach.call(document.querySelectorAll('.side-nav a'), function (a) { if (!a.title) a.title = a.textContent.trim(); });
    set(get());
    // tap = switch; drag the tab left or right = fold or unfold (a slider)
    var drag = null;
    fold.addEventListener('pointerdown', function (e) { drag = { x: e.clientX, moved: false }; try { fold.setPointerCapture(e.pointerId); } catch (x) {} });
    fold.addEventListener('pointermove', function (e) { if (drag && Math.abs(e.clientX - drag.x) > 6) drag.moved = true; });
    fold.addEventListener('pointerup', function (e) {
      if (!drag) return; var dx = e.clientX - drag.x, was = drag; drag = null;
      if (was.moved && Math.abs(dx) > 25) set(dx < 0); else if (!was.moved) set(!document.body.classList.contains('side-mini'));
    });
    fold.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); set(!document.body.classList.contains('side-mini')); } });
    // swipe on the menu itself (touch screens)
    var sx = null, sy = null;
    side.addEventListener('touchstart', function (e) { if (window.innerWidth <= 820) return; sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    side.addEventListener('touchend', function (e) {
      if (sx == null) return; var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy; sx = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) set(dx < 0);
    }, { passive: true });
    // keyboard: [ switches (not while typing)
    document.addEventListener('keydown', function (e) {
      if (e.key !== '[' || e.ctrlKey || e.metaKey || e.altKey || window.innerWidth <= 820) return;
      var a = document.activeElement; if (a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable)) return;
      set(!document.body.classList.contains('side-mini'));
    });
    window.MBS_sideMini = set;   // for tests
  })();
  $('#topSearch').addEventListener('submit', function (e) { e.preventDefault(); var q = $('#q').value.trim(); location.hash = q ? '#jobs/search/' + encodeURIComponent(q) : '#jobs'; });

  /* ---------------- router ---------------- */
  var VIEWS = { dashboard: dashboard, jobs: jobs, job: jobView, new: newJob, reminders: reminders, reports: reports, data: dataExplorer, activity: activity, analytics: analytics };
  var TITLES = { dashboard: 'Dashboard', jobs: 'Projects', job: 'Project', new: 'New project', reminders: 'Reminders', reports: 'Reports', data: 'Data & backups', activity: 'Activity log', analytics: 'Analytics & AI' };
  var NAVKEY = { job: 'jobs' };
  var routeGen = 0;
  function route() {
    if ($('#app').hidden) return;
    var gen = ++routeGen;   // a new page: errors from the one before it (still loading) are not shown, even if this one is refused
    var parts = (location.hash.slice(1) || 'programs').split('/').map(decodeURIComponent);
    if (parts[0] === 'inventory') { location.replace('#portfolio'); return; }   // GKH Project Champ: no Inventory
    var name = VIEWS[parts[0]] ? parts[0] : (VIEWS.programs ? 'programs' : 'portfolio');
    if (VIEWMOD[name] && !allowed(VIEWMOD[name], 'view', name === 'job' ? ['projects'] : null)) {   // v86: no access to this module
      $('#title').textContent = TITLES[name]; view.innerHTML = '<div class="card noaccess"><h2>🔒 No access</h2><p class="muted">Your login (' + esc((window.MBS.me || {}).role || '') + ') doesn\'t include this part of the console. Ask an administrator if you need it.</p><p><a class="btn" href="#' + firstPage() + '">Go to my start page</a></p></div>'; return;
    }
    $('#title').textContent = TITLES[name];
    document.title = TITLES[name] + ' · GKH Project Champ';
    var navOn = name === 'portfolio' ? ((parts[1] || (function () { try { return localStorage.getItem('champTab'); } catch (e) { return ''; } })() || 'board') === 'summary' ? 'psummary' : 'pboard') : name === 'projects' && parts[1] === 'new' ? 'projnew' : name === 'sql' ? 'ask' : name === 'inventory' && parts[1] === 'suppliers' ? 'suppliers' : (NAVKEY[name] || name);
    Array.prototype.forEach.call(document.querySelectorAll('[data-nav]'), function (a) { a.classList.toggle('on', a.getAttribute('data-nav') === navOn); });
    $('#side').classList.remove('open');
    view.innerHTML = '<div class="empty">Loading…</div>';
    Promise.resolve(VIEWS[name](parts.slice(1))).catch(function (e) { if (gen === routeGen) fail(e); });   // an error from a page you have left is not shown
    view.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);
  // a new language: draw the page again from scratch, so nothing from the language before is left on the screen
  window.addEventListener('champ:lang', function () { if (!$('#app').hidden) setTimeout(route, 60); });

  /* ---------------- dashboard ---------------- */
  // Dashboard: summary (figures) or the pipeline board (every job in its column). The choice is remembered.
  function dashMode(m) { try { if (m) localStorage.setItem('mbsDash', m); return localStorage.getItem('mbsDash') || 'summary'; } catch (e) { return m || 'summary'; } }
  function modeTabs(m) {
    return '<div class="tabs dashmode" style="margin:0"><button class="tab' + (m === 'summary' ? ' on' : '') + '" data-dash="summary">📊 Summary</button><button class="tab' + (m === 'board' ? ' on' : '') + '" data-dash="board">▦ Pipeline board</button></div>';
  }
  function bindMode() { view.querySelectorAll('[data-dash]').forEach(function (b) { b.onclick = function () { dashMode(b.getAttribute('data-dash')); dashboard(); }; }); }
  function dashboard() {
    var mode = dashMode();
    if (mode === 'board' && window.MBS && window.MBS.board) {
      view.innerHTML = '<div class="row" style="margin-bottom:12px">' + modeTabs('board') + '<span class="sp"></span><span class="muted" style="font-size:13px">Every job, from the first enquiry to closed</span></div><div id="boardHost"></div>';
      bindMode();
      return window.MBS.board.render($('#boardHost'));
    }
    if (window.MBS && window.MBS.board) window.MBS.board.full(false);
    var per = sessionStorage.getItem('mbs-per') || 'month';
    return api('dashboard', { period: per }).then(function (d) {
      var r = d.report, pipeTotal = OPEN.reduce(function (a, s) { return a + (r.pipeline[s] || 0); }, 0) || 1;
      view.innerHTML =
        '<div class="row" style="margin-bottom:14px">' + modeTabs('summary') + '<div class="tabs" style="margin:0">' +
          ['week', 'month', 'fy', 'all'].map(function (p) { return '<button class="tab' + (p === per ? ' on' : '') + '" data-per="' + p + '">' + { week: 'This week', month: 'This month', fy: 'Financial year', all: 'All time' }[p] + '</button>'; }).join('') +
        '</div><span class="sp"></span><span class="muted">Showing ' + esc(d.period) + '</span></div>' +
        '<div class="grid kpis">' +
          kpi('Enquiries', r.enquiries, r.called + ' called') +
          kpi('Quotes sent', r.quotes, money(r.quoteValue)) +
          kpi('Jobs won', r.won, money(r.wonValue) + (r.winRate !== null ? ' · ' + r.winRate + '% win rate' : '')) +
          kpi('Invoiced', money(r.invTotal), 'GST ' + money(r.invGst) + ' · ex GST ' + money(r.invEx), 'gold') +
          kpi('Paid', money(r.paidTotal), r.paid + ' invoice' + (r.paid === 1 ? '' : 's') + ' · GST ' + money(r.paidGst)) +
          kpi('Owed now', money(r.owedTotal), r.owed + ' unpaid invoice' + (r.owed === 1 ? '' : 's')) +
        '</div>' +
        '<div class="grid two" style="margin-top:16px">' +
          '<div class="card"><div class="card-h"><h2>Pipeline: ' + d.open + ' open job' + (d.open === 1 ? '' : 's') + '</h2><a class="btn btn-sm" href="#jobs">All jobs →</a></div>' +
            '<div class="pipe">' + OPEN.map(function (s) { return r.pipeline[s] ? '<span title="' + LABEL[s] + '" style="width:' + (r.pipeline[s] / pipeTotal * 100) + '%;background:' + COLOR[s] + '"></span>' : ''; }).join('') + '</div>' +
            '<div class="legend">' + OPEN.map(function (s) { return '<a href="#jobs/' + s + '" style="text-decoration:none"><span class="dot" style="background:' + COLOR[s] + '"></span>' + LABEL[s] + ' <b>' + (r.pipeline[s] || 0) + '</b></a>'; }).join('') + '</div>' +
            '<h2 style="margin:20px 0 8px">Latest enquiries</h2>' + jobTable(d.recent, true) + '</div>' +
          '<div class="card"><div class="card-h"><h2>Upcoming reminders</h2><a class="btn btn-sm" href="#reminders">All →</a></div>' +
            (d.reminders.length ? '<div class="list">' + d.reminders.map(remItem).join('') + '</div>' : '<div class="empty">No reminders coming up.</div>') + '</div>' +
        '</div>';
      view.querySelectorAll('[data-per]').forEach(function (b) { b.onclick = function () { sessionStorage.setItem('mbs-per', b.getAttribute('data-per')); dashboard(); }; });
      bindMode();
      bindRows();
    });
  }
  function kpi(k, v, s, cls) { return '<div class="card kpi ' + (cls || '') + '"><div class="k">' + esc(k) + '</div><div class="v">' + esc(v) + '</div><div class="s">' + esc(s) + '</div></div>'; }
  function remItem(r) {
    return '<div class="item"><div><b>' + esc(r.when) + '</b><br>' + esc(r.text) + (r.core ? '<br><small><a href="#job/' + esc(r.core) + '">' + esc(r.core) + '</a></small>' : '') + '</div>' +
      '<button class="btn btn-sm" data-unremind="' + r.id + '" title="Delete reminder">✕</button></div>';
  }
  function jobTable(list, compact) {
    if (!list.length) return '<div class="empty">No jobs here yet.</div>';
    return '<div class="table-wrap"><table><thead><tr><th>Job</th><th>Customer</th><th class="hide-sm">Suburb</th>' + (compact ? '' : '<th class="hide-sm">Service</th>') +
      '<th>Stage</th><th class="hide-sm">Value</th><th class="hide-sm">Created</th></tr></thead><tbody>' +
      list.map(function (j) {
        var val = j.invoice ? money(j.invoice.amount) : j.quote ? money(j.quote.amount) : '';
        return '<tr class="click" data-job="' + esc(j.core) + '"><td class="ref">' + esc(j.ref) + '</td><td><b>' + esc(j.name) + '</b><br><small class="muted">' + esc(j.phone) + '</small></td>' +
          '<td class="hide-sm">' + esc(j.suburb) + '</td>' + (compact ? '' : '<td class="hide-sm">' + esc(j.service) + '</td>') + '<td>' + chip(j.stage) + '</td>' +
          '<td class="hide-sm">' + esc(val) + '</td><td class="hide-sm">' + esc(day(j.created)) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
  }
  function bindRows() {
    view.querySelectorAll('tr[data-job]').forEach(function (tr) { tr.onclick = function () { location.hash = '#job/' + tr.getAttribute('data-job'); }; });
    view.querySelectorAll('[data-unremind]').forEach(function (b) {
      b.onclick = function (e) { e.preventDefault(); api('unremind', { id: Number(b.getAttribute('data-unremind')) }).then(function () { toast('Reminder deleted'); route(); }).catch(fail); };
    });
  }

  /* ---------------- jobs ---------------- */
  function jobs(args) {
    var stage = args[0] && args[0] !== 'search' ? args[0] : 'open', q = args[0] === 'search' ? args[1] || '' : '';
    if (q) $('#q').value = q;
    return api('jobs', { stage: q ? 'all' : stage, q: q }).then(function (d) {
      var tabs = ['open', 'all'].concat(STAGES);
      view.innerHTML = '<div class="tabs">' + tabs.map(function (s) {
          return '<a class="tab' + (!q && s === stage ? ' on' : '') + '" href="#jobs/' + s + '" style="text-decoration:none">' + (s === 'open' ? 'Open' : s === 'all' ? 'All' : LABEL[s]) + '</a>';
        }).join('') + '</div>' +
        '<div class="card"><div class="card-h"><h2>' + (q ? 'Search: “' + esc(q) + '”' : (stage === 'open' ? 'Open jobs' : stage === 'all' ? 'All jobs' : LABEL[stage])) + ' <span class="muted">(' + d.jobs.length + ')</span></h2>' +
        '<div class="actions"><a class="btn btn-sm" href="' + API + '?action=export">⬇ Export CSV</a><a class="btn btn-sm btn-gold" href="#new">＋ New job</a></div></div>' + jobTable(d.jobs) + '</div>';
      bindRows();
    });
  }

  /* ---------------- one job ---------------- */
  function jobView(args) {
    return api('job', { ref: args[0] }).then(function (d) {
      var j = d.job, next = NEXT[j.stage] || [];
      var q = j.quote, inv = j.invoice, ms = j.milestones || [];
      $('#title').textContent = 'Project'; document.title = 'Project ' + j.ref + ' · GKH Project Champ';
      var stLabel = LABEL[j.stage] + (j.stage === 'invoiced' && j.milestone ? ': milestone ' + j.milestone : '');
      var nextLabel = function (s) { return s === 'invoiced' ? (j.stage === 'invoiced' ? '🧾 Invoice the next milestone' : '🧾 Invoiced (milestone payment)') : s === 'paid' ? '✅ Signed off and closed' : s === 'quoted' ? '📨 Proposal submitted' : s === 'lost' ? 'Lost' : s === 'new' ? '↺ Back to Pre-sales' : LABEL[s]; };
      view.innerHTML =
        '<div class="row" style="margin-bottom:14px"><a class="btn btn-sm" href="#projects">← Projects</a><h2 style="font-size:22px">' + esc(j.ref) + '</h2><span class="chip st-' + esc(j.stage) + '">' + esc(stLabel) + '</span><span class="sp"></span>' +
          (j.phone ? '<a class="btn btn-sm" href="tel:' + esc(tel(j.phone)) + '">📞 Call</a><a class="btn btn-sm" href="sms:' + esc(tel(j.phone)) + '">💬 SMS</a>' : '') +
          (j.email ? '<a class="btn btn-sm" href="mailto:' + esc(j.email) + '">✉ Email</a>' : '') +
          (j.mapsUrl ? '<a class="btn btn-sm" href="' + esc(j.mapsUrl) + '" target="_blank" rel="noopener">🗺 Directions</a>' : '') + '</div>' +
        '<div class="grid two">' +
          '<div class="grid" style="align-content:start">' +
            '<div class="card"><h2>Client &amp; project</h2><dl class="kv">' +
              kv('Client', j.name) + kv('Phone', j.phone) + kv('Email', j.email) + kv('Location', j.suburb) + kv('Project', j.service) + kv('Program', j.program) +
              kv('Source', j.source) + kv('Created', date(j.created)) +
              (q && q.amount ? kv('Proposal value', money(q.amount)) : '') +
              (j.lost_reason ? kv('Lost because', j.lost_reason) : '') +
            '</dl>' + (j.summary ? '<h2 style="margin:16px 0 6px">Details</h2><p style="margin:0;white-space:pre-wrap">' + esc(j.summary) + '</p>' : '') + '</div>' +
            '<div class="card"><h2>Project stage</h2>' +
              '<ol class="stg-flow">' + ['new', 'quoted', 'invoiced', 'paid'].map(function (s, i) {
                var order = { new: 0, called: 0, quoted: 1, won: 1, completed: 1, invoiced: 2, paid: 3 }, at = order[j.stage], cls = j.stage === 'lost' ? '' : i < at ? 'done' : i === at ? 'on' : '';
                return '<li class="' + cls + '"><i>' + (cls === 'done' ? '✓' : i + 1) + '</i><span>' + esc(LABEL[s]) + (s === 'invoiced' && ms.length ? '<small>' + ms.length + ' of up to 12 milestone payments</small>' : '') + '</span></li>'; }).join('') + '</ol>' +
              (j.stage === 'lost' ? '<p class="muted" style="margin:6px 0 0">This project was lost' + (j.lost_reason ? ': ' + esc(j.lost_reason) : '') + '.</p>' : '') +
              '<div class="actions" id="stageBtns" style="margin-top:12px">' +
              (next.length ? next.map(function (s) { return '<button class="btn ' + (s === 'lost' || s === 'new' ? '' : 'btn-gold') + '" data-stage="' + s + '">' + esc(nextLabel(s)) + '</button>'; }).join('') : '<span class="muted">This project is ' + esc(stLabel.toLowerCase()) + '.</span>') +
              '<span class="sp"></span><select id="anyStage" aria-label="Set any stage" style="width:auto"><option value="">Set any stage…</option>' + CHAMP_STAGES.map(function (s) { return '<option value="' + s + '">' + LABEL[s] + '</option>'; }).join('') + '</select>' +
            '</div><div id="stageForm"></div>' +
            (ms.length ? '<h3 style="margin:14px 0 6px;font-size:14px">🧾 Milestone payments invoiced</h3><div class="table-wrap"><table><thead><tr><th>Milestone</th><th>Amount</th><th>Invoiced</th></tr></thead><tbody>' +
              ms.map(function (m) { return '<tr><td><b>Payment ' + m.n + '</b></td><td>' + (m.amount ? money(m.amount) : '<span class="muted">–</span>') + '</td><td>' + esc(date(m.at)) + '</td></tr>'; }).join('') +
              (ms.some(function (m) { return m.amount; }) ? '<tr><td><b>Total</b></td><td><b>' + money(ms.reduce(function (a, m) { return a + (m.amount || 0); }, 0)) + '</b></td><td></td></tr>' : '') + '</tbody></table></div>' : '') +
            '</div>' +
          '</div>' +
          '<div class="grid" style="align-content:start">' +
            '<div class="card"><h2>Reminders</h2>' + (d.reminders.length ? '<div class="list">' + d.reminders.map(remItem).join('') + '</div>' : '<p class="muted" style="margin:0 0 6px">None set.</p>') +
              '<div class="actions" style="margin-top:10px"><button class="btn btn-sm" data-rem="in 1h">In 1 hour</button><button class="btn btn-sm" data-rem="tomorrow 9am">Tomorrow 9am</button><button class="btn btn-sm" data-rem="in 7d">In 7 days</button></div>' +
              '<form class="inline-form" id="remForm"><input name="when" placeholder="When? e.g. fri 2pm, 28/11 10am" required><input name="text" placeholder="What for?"><button class="btn btn-sm btn-dark">Add</button></form></div>' +
            '<div class="card"><h2>Notes</h2><form class="inline-form" id="noteForm" style="margin:0 0 12px"><input name="text" placeholder="Add a note…" required><button class="btn btn-sm btn-dark">Add note</button></form>' +
              ((j.notes || []).length ? '<div class="list">' + j.notes.slice().reverse().map(function (n) { return '<div class="item"><div>' + esc(n.text) + '<br><small>' + esc(n.by) + ' · ' + esc(date(n.at)) + '</small></div></div>'; }).join('') + '</div>' : '') + '</div>' +
            '<div class="card"><h2>History</h2><ul class="timeline">' + (j.history || []).slice().reverse().map(function (h) { return '<li>' + esc(h.text) + '<small>' + esc(h.by) + ' · ' + esc(date(h.at)) + '</small></li>'; }).join('') + '</ul></div>' +
          '</div>' +
        '</div>';
      var core = j.core;
      var go = function (stage, extra) {
        return api('stage', Object.assign({ ref: core, stage: stage }, extra || {})).then(function (r) { toast(LABEL[stage] + (extra && extra.milestone ? ': milestone payment ' + extra.milestone : '') + (r.after !== r.before ? ' · now ' + r.after : '')); route(); }).catch(fail);
      };
      var askStage = function (stage) {
        var box = $('#stageForm');
        if (stage === 'invoiced') {   // a milestone payment: which one (1 to 12), and the amount if you want to record it
          var done = {}; ms.forEach(function (m) { done[m.n] = 1; });
          var nx = 1; while (done[nx] && nx < 12) nx++;
          box.innerHTML = '<form class="inline-form stg-inv"><b>Milestone payment</b><select name="milestone" required>' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(function (n) { return '<option value="' + n + '"' + (n === nx ? ' selected' : '') + '>' + n + (done[n] ? ' (already invoiced)' : '') + '</option>'; }).join('') + '</select>' +
            '<input name="amount" inputmode="decimal" placeholder="Amount (optional)"><button class="btn btn-sm btn-gold">Mark invoiced</button></form>';
          var fi = box.querySelector('form');
          fi.onsubmit = function (e) { e.preventDefault(); go('invoiced', { milestone: +fi.milestone.value, amount: fi.amount.value }); };
          fi.milestone.focus();
        } else if (stage === 'quoted') {
          box.innerHTML = '<form class="inline-form"><b>Proposal value</b><input name="amount" inputmode="decimal" placeholder="optional, e.g. 380000"><button class="btn btn-sm btn-gold">Proposal submitted</button></form>';
          var f = box.querySelector('form');
          f.onsubmit = function (e) { e.preventDefault(); go('quoted', { amount: f.amount.value }); };
          f.amount.focus();
        } else if (stage === 'paid') {
          box.innerHTML = '<form class="inline-form"><b>Sign off and close this project?</b><span class="muted">It moves to Closing on the Pipeline board.</span><button class="btn btn-sm btn-gold">✅ Signed off and closed</button></form>';
          box.querySelector('form').onsubmit = function (e) { e.preventDefault(); go('paid'); };
        } else if (stage === 'lost') {
          box.innerHTML = '<form class="inline-form"><b>Why was it lost?</b><input name="reason" placeholder="optional, e.g. went with another supplier"><button class="btn btn-sm btn-danger">Mark lost</button></form>';
          var g = box.querySelector('form'); g.onsubmit = function (e) { e.preventDefault(); go('lost', { reason: g.reason.value }); }; g.reason.focus();
        } else { go(stage); }
      };
      view.querySelectorAll('[data-stage]').forEach(function (b) { b.onclick = function () { askStage(b.getAttribute('data-stage')); }; });
      $('#anyStage').onchange = function () { if (this.value) askStage(this.value); };
      view.querySelectorAll('[data-rem]').forEach(function (b) { b.onclick = function () { api('remind', { ref: core, when: b.getAttribute('data-rem'), text: 'Follow up ' + j.name }).then(function (r) { toast('Reminder set for ' + r.reminder.when); route(); }).catch(fail); }; });
      $('#remForm').onsubmit = function (e) { e.preventDefault(); var f = e.target; api('remind', { ref: core, when: f.when.value, text: f.text.value || 'Follow up ' + j.name }).then(function (r) { toast('Reminder set for ' + r.reminder.when); route(); }).catch(fail); };
      $('#noteForm').onsubmit = function (e) { e.preventDefault(); api('note', { ref: core, text: e.target.text.value }).then(function () { toast('Note added'); route(); }).catch(fail); };
      bindRows();
      jobExtras.forEach(function (fn) { try { fn(j); } catch (err) { fail(err); } });
    });
  }
  function kv(k, v) { return v ? '<dt>' + esc(k) + '</dt><dd>' + esc(v) + '</dd>' : ''; }

  /* ---------------- new job ---------------- */
  function newJob() {
    view.innerHTML = '<div class="card" style="max-width:820px"><h2>Add a job (e.g. a phone enquiry)</h2><form class="form" id="newForm">' +
      '<label>Customer name *<input name="name" required></label><label>Phone *<input name="phone" type="tel" required></label>' +
      '<label>Email<input name="email" type="email"></label><label>Suburb<input name="suburb" placeholder="e.g. Castle Hill"></label>' +
      '<label>Service<input name="service" placeholder="e.g. Leaking shower"></label>' +
      '<label>Trade<select name="trade"><option value="">Work it out from the service</option>' + Object.keys(TRADES).map(function (k) { return '<option value="' + k + '">' + k + ' · ' + esc(TRADES[k]) + '</option>'; }).join('') + '</select></label>' +
      '<label>Best time to call<input name="best_time" placeholder="e.g. Tomorrow morning"></label><label>Source<select name="source"><option>Phone call</option><option>Walk-in / site</option><option>Referral</option><option>Email</option><option>Other</option></select></label>' +
      '<label class="full">Details<textarea name="summary" rows="4" placeholder="What needs doing?"></textarea></label>' +
      '<div class="full actions"><button class="btn btn-gold">Create job</button><a class="btn" href="#jobs">Cancel</a></div></form></div>';
    $('#newForm').onsubmit = function (e) {
      e.preventDefault();
      var f = e.target, data = {};
      ['name', 'phone', 'email', 'suburb', 'service', 'trade', 'best_time', 'source', 'summary'].forEach(function (k) { data[k] = f[k].value; });
      api('create', data).then(function (r) { toast('Created ' + r.job.ref); location.hash = '#job/' + r.job.core; }).catch(fail);
    };
    $('#newForm [name=name]').focus();
  }

  /* ---------------- reminders ---------------- */
  function reminders() {
    return api('reminders').then(function (d) {
      view.innerHTML = '<div class="grid two"><div class="card"><h2>All reminders (' + d.reminders.length + ')</h2>' +
        (d.reminders.length ? '<div class="list">' + d.reminders.map(remItem).join('') + '</div>' : '<div class="empty">No reminders set.</div>') + '</div>' +
        '<div class="card"><h2>Add a reminder</h2><form class="form" id="remAll" style="grid-template-columns:1fr">' +
        '<label>When *<input name="when" placeholder="in 2h · tomorrow 9am · fri 2pm · 28/11 10am" required></label>' +
        '<label>Job number (optional)<input name="ref" placeholder="e.g. PW-261028-000001 or just 1"></label>' +
        '<label>What for?<input name="text" placeholder="e.g. order tiles"></label><div class="actions"><button class="btn btn-gold">Add reminder</button></div>' +
        '<p class="muted" style="margin:0">Reminders arrive in Telegram (everyone who gets the job alerts).</p></form></div></div>';
      bindRows();
      $('#remAll').onsubmit = function (e) { e.preventDefault(); var f = e.target; api('remind', { when: f.when.value, ref: f.ref.value.trim(), text: f.text.value }).then(function (r) { toast('Reminder set for ' + r.reminder.when); route(); }).catch(fail); };
    });
  }

  /* ---------------- reports ---------------- */
  function reports(args) {
    var per = args[0] || 'month';
    return api('report', { period: per }).then(function (d) {
      var r = d.report;
      var rows = [
        ['New enquiries', r.enquiries, ''], ['Customers called', r.called, ''], ['Quotes sent', r.quotes, money(r.quoteValue) + ' inc GST'],
        ['Jobs won', r.won, money(r.wonValue) + (r.winRate !== null ? ' · win rate ' + r.winRate + '%' : '')], ['Jobs lost', r.lost, ''],
        ['Jobs completed', r.completed, ''], ['Invoices raised', r.invoiced, money(r.invTotal) + ' inc GST'],
        ['  GST on invoices', '', money(r.invGst)], ['  Invoiced ex GST', '', money(r.invEx)],
        ['Invoices paid', r.paid, money(r.paidTotal) + ' (GST ' + money(r.paidGst) + ')'], ['Still owed', r.owed, money(r.owedTotal) + ' (GST ' + money(r.owedGst) + ')']
      ];
      view.innerHTML = '<div class="tabs">' + [['week', 'This week'], ['lastweek', 'Last week'], ['month', 'This month'], ['lastmonth', 'Last month'], ['fy', 'Financial year'], ['year', 'Calendar year'], ['all', 'All time']].map(function (p) {
          return '<a class="tab' + (p[0] === per ? ' on' : '') + '" href="#reports/' + p[0] + '" style="text-decoration:none">' + p[1] + '</a>'; }).join('') + '</div>' +
        '<div class="card" style="max-width:820px"><div class="card-h"><h2>Report: ' + esc(d.period) + (d.from ? ' <span class="muted">(from ' + esc(day(d.from)) + ')</span>' : '') + '</h2>' +
        '<div class="actions"><button class="btn btn-sm" onclick="window.print()">🖨 Print</button><a class="btn btn-sm" href="' + API + '?action=export">⬇ Export all jobs (CSV)</a></div></div>' +
        '<div class="table-wrap"><table><tbody>' + rows.map(function (x) { return '<tr><td' + (/^ /.test(x[0]) ? ' style="padding-left:28px;color:#6B6860"' : '') + '>' + esc(x[0].trim()) + '</td><td style="text-align:right;font-weight:800">' + esc(x[1]) + '</td><td style="text-align:right">' + esc(x[2]) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
        '<p class="muted" style="margin:14px 0 0">Amounts include GST unless marked. GST = 1/11 of the GST-inclusive amount.</p></div>';
    });
  }

  /* ---------------- data explorer ---------------- */
  var dataState = { store: 'mbs-jobs', kind: 'all' };
  function dataExplorer(args) {
    if (args[0] && STORES[args[0]]) dataState.store = args[0];
    var st = dataState.store;
    return Promise.all([api('stores'), api('dataList', { store: st })]).then(function (res) {
      var stores = res[0].stores, rows = res[1].rows;
      var kinds = ['all'].concat(Array.from(new Set(rows.map(function (r) { return r.kind; }))));
      if (kinds.indexOf(dataState.kind) < 0) dataState.kind = 'all';
      var shown = rows.filter(function (r) { return dataState.kind === 'all' || r.kind === dataState.kind; });
      var other = st === 'mbs-jobs' ? 'mbs-jobs-test' : st === 'mbs-jobs-test' ? 'mbs-jobs' : '';
      view.innerHTML = dbHolder() +
        '<div class="tabs">' + stores.map(function (s) { return '<a class="tab' + (s.store === st ? ' on' : '') + '" href="#data/' + s.store + '" style="text-decoration:none">' + esc(STORES[s.store]) + '<b>' + s.count + '</b></a>'; }).join('') + '</div>' +
        '<div class="note" style="margin-bottom:14px">Tick the records you want, then <b>delete</b> them or <b>move</b> them to the ' + (st === 'mbs-jobs-test' ? 'live' : 'test') + ' database. A job always takes its photos (and reminders) with it. Download a backup first if unsure.</div>' +
        '<div class="card"><div class="card-h"><div class="tabs" style="margin:0">' + kinds.map(function (k) { return '<button class="tab' + (k === dataState.kind ? ' on' : '') + '" data-kind="' + esc(k) + '">' + esc(k === 'all' ? 'Everything' : k) + '</button>'; }).join('') + '</div>' +
          '<div class="actions"><a class="btn btn-sm" href="' + API + '?action=backup&store=' + encodeURIComponent(st) + '">⬇ Backup (JSON)</a>' +
          (st !== 'mbs-visits' ? '<button class="btn btn-sm" id="reindex">↻ Rebuild job list</button>' : '') + '</div></div>' +
          '<div class="row" style="margin-bottom:10px"><b id="selCount">0 selected</b><span class="sp"></span>' +
            (other ? '<button class="btn btn-sm btn-dark" id="moveBtn" disabled>Move to ' + esc(STORES[other].toLowerCase()) + '</button>' : '') +
            '<button class="btn btn-sm btn-danger" id="delBtn" disabled>Delete selected</button></div>' +
          (shown.length ? '<div class="table-wrap"><table><thead><tr><th><input type="checkbox" id="selAll" aria-label="Select all" style="width:auto"></th><th>Record</th><th>Type</th><th>Details</th><th></th></tr></thead><tbody>' +
            shown.map(function (r) {
              var det = r.kind === 'job' ? '<span class="ref">' + esc(r.ref || '') + '</span> ' + (r.stage ? chip(r.stage) : '') + '<br><b>' + esc(r.name || '(not in job list)') + '</b> <small class="muted">' + esc([r.suburb, r.service].filter(Boolean).join(' · ')) + ' ' + esc(day(r.created)) + '</small>'
                : r.kind === 'photo' ? 'Photo of job <span class="ref">' + esc(r.job) + '</span>'
                : r.kind === 'counter' ? '<span style="color:#B45309">Job-number counter (delete = numbers restart at 000001)</span>'
                : r.kind === 'index' ? '<span style="color:#B45309">Job list used by the console and bot (rebuild instead of deleting)</span>'
                : r.kind === 'reminders' ? 'All reminders' : '';
              return '<tr><td><input type="checkbox" class="sel" value="' + esc(r.key) + '" aria-label="Select ' + esc(r.key) + '" style="width:auto"></td><td class="ref">' + esc(r.key) + '</td><td>' + esc(r.kind) + '</td><td>' + det + '</td>' +
                '<td><button class="btn btn-sm" data-view="' + esc(r.key) + '">View</button></td></tr>';
            }).join('') + '</tbody></table></div>' : '<div class="empty">Nothing stored here.</div>') +
        '</div>';
      var sels = function () { return Array.prototype.map.call(view.querySelectorAll('.sel:checked'), function (c) { return c.value; }); };
      var upd = function () { var n = sels().length; $('#selCount').textContent = n + ' selected'; $('#delBtn').disabled = !n; if ($('#moveBtn')) $('#moveBtn').disabled = !n; };
      view.querySelectorAll('.sel').forEach(function (c) { c.onchange = upd; });
      if ($('#selAll')) $('#selAll').onchange = function () { var on = this.checked; view.querySelectorAll('.sel').forEach(function (c) { c.checked = on; }); upd(); };
      view.querySelectorAll('[data-kind]').forEach(function (b) { b.onclick = function () { dataState.kind = b.getAttribute('data-kind'); dataExplorer([]); }; });
      view.querySelectorAll('[data-view]').forEach(function (b) {
        b.onclick = function () {
          var k = b.getAttribute('data-view');
          if (k.indexOf('photo:') === 0) { modal('<h2 class="ref">' + esc(k) + '</h2><img src="' + API + '?action=photo&store=' + encodeURIComponent(st) + '&key=' + encodeURIComponent(k) + '" style="max-width:100%;border-radius:10px;margin-top:12px" alt=""><div class="actions" style="justify-content:flex-end;margin-top:12px"><button class="btn" data-close>Close</button></div>'); return; }
          api('dataGet', { store: st, key: k }).then(function (d) { modal('<h2 class="ref" style="margin-bottom:12px">' + esc(k) + '</h2><pre class="json">' + esc(JSON.stringify(d.value, null, 2)) + '</pre><div class="actions" style="justify-content:flex-end;margin-top:12px"><button class="btn" data-close>Close</button></div>'); }).catch(fail);
        };
      });
      $('#delBtn').onclick = function () {
        var keys = sels(), risky = keys.filter(function (k) { return k === 'seq' || k === 'index' || k === 'reminders'; });
        confirmBox('Delete ' + keys.length + ' record' + (keys.length > 1 ? 's' : '') + '?', 'This permanently deletes them from the <b>' + esc(STORES[st].toLowerCase()) + '</b>' + (risky.length ? '. <span style="color:#C2410C">Includes ' + esc(risky.join(', ')) + '.</span>' : '') + ' It cannot be undone.', 'Delete', true)
          .then(function (ok) { if (ok) return api('dataDelete', { store: st, keys: keys }).then(function (r) { toast('Deleted ' + r.deleted.length + ' item(s)'); dataExplorer([]); }); }).catch(fail);
      };
      if ($('#moveBtn')) $('#moveBtn').onclick = function () {
        var keys = sels();
        confirmBox('Move ' + keys.length + ' record' + (keys.length > 1 ? 's' : '') + '?', 'Jobs and photos move to the <b>' + esc(STORES[other].toLowerCase()) + '</b> (counters and lists stay where they are).', 'Move')
          .then(function (ok) { if (ok) return api('dataMove', { from: st, to: other, keys: keys }).then(function (r) { toast('Moved ' + r.moved.length + ' item(s)'); dataExplorer([]); }); }).catch(fail);
      };
      if ($('#reindex')) $('#reindex').onclick = function () { api('rebuildIndex', { store: st }).then(function (r) { toast('Job list rebuilt: ' + r.jobs + ' jobs'); dataExplorer([]); }).catch(fail); };
      dbPanel();
    }).catch(function (e) { view.innerHTML = dbHolder() + '<div class="empty">The records could not be read: ' + esc(e.message) + '</div>'; dbPanel(); });   // the storage panel still works (it reads only Blobs)
  }
  /* ---------------- 🗄 where the data lives: Blobs first, the database second (storage.mjs, db-move.mjs), super user only ---------------- */
  var mb = function (n) { n = Number(n) || 0; return n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'; };
  // 📦 the daily backup to a computer (champ-backup.mjs): a read-only key, and a Windows script that saves a dated zip on the C drive
  function pcHtml(d) {
    var k = d.backupKey, when = function (t) { return t ? new Date(t).toLocaleString('en-AU', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : 'never'; };
    return '<div style="margin-top:14px;padding-top:12px;border-top:1px dashed var(--line,#E7E4DC)"><b>📦 Daily backup to your computer</b> <small class="muted">a third copy, saved in C:\\GKH-Champ-Backups every night at 11 pm (a dated zip a day, the last 30 kept)</small>' +
      '<p style="margin:6px 0">' + (k ? 'Backup key made ' + esc(when(k.at)) + '; last used ' + esc(when(k.last)) + '.' : 'No backup key yet.') + '</p>' +
      '<div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn btn-sm' + (k ? '' : ' btn-gold') + '" data-pc="new">🔑 ' + (k ? 'Make a new key' : 'Make the backup key') + '</button>' + (k ? '<button class="btn btn-sm" data-pc="revoke">Revoke the key</button>' : '') + '<button class="btn btn-sm" data-pc="script">⬇ The Windows script</button><button class="btn btn-sm" data-pc="how">How to set it up</button></div></div>';
  }
  // the Windows script (PowerShell 5.1, built into Windows): kept as one block of text, the site's address put in
  function pcScript() {
    return `# GKH Project Champ: the daily backup to this computer (a third copy of the data, after Netlify Blobs and the database).
# It reads the backup key from backup-key.txt next to it, downloads every record and file, and saves a dated zip. Keeps the last 30.
$Site = '__SITE__'
$Root = 'C:\\GKH-Champ-Backups'
$Keep = 30
$ErrorActionPreference = 'Stop'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$Log = Join-Path $Root 'backup-log.txt'
function Say($t) { Add-Content $Log ((Get-Date -Format 'yyyy-MM-dd HH:mm') + '  ' + $t) }
try {
  $KeyFile = Join-Path $Root 'backup-key.txt'
  if (!(Test-Path $KeyFile)) { throw "Put the backup key in $KeyFile" }
  $H = @{ 'X-Champ-Backup' = (Get-Content $KeyFile -Raw).Trim() }
  $Dir = Join-Path $Root ('champ-' + (Get-Date -Format 'yyyy-MM-dd_HHmm'))
  New-Item -ItemType Directory -Force -Path $Dir | Out-Null
  $utf8 = New-Object System.Text.UTF8Encoding($false)
  $r = Invoke-WebRequest -UseBasicParsing -Uri "$Site/.netlify/functions/champ-backup?what=stores" -Headers $H
  [IO.File]::WriteAllText((Join-Path $Dir '_stores.json'), $r.Content, $utf8)
  $stores = @([regex]::Matches($r.Content, '"store":"([^"]+)"') | ForEach-Object { $_.Groups[1].Value })
  $n = 0
  foreach ($s in $stores) {
    $q = ''; $page = 0
    do {
      $r = Invoke-WebRequest -UseBasicParsing -Uri "$Site/.netlify/functions/champ-backup?store=$([uri]::EscapeDataString($s))$q" -Headers $H
      [IO.File]::WriteAllText((Join-Path $Dir ($s + '.' + $page.ToString('0000') + '.json')), $r.Content, $utf8)
      $j = $r.Content | ConvertFrom-Json
      if ($j.next -ne $null -and $j.after -ne $null) { $q = '&after=' + [uri]::EscapeDataString([string]$j.after) } elseif ($j.next -ne $null) { $q = '&cursor=' + $j.next } else { $q = $null }
      $page++; $n++
    } while ($q -ne $null)
  }
  Compress-Archive -Path (Join-Path $Dir '*') -DestinationPath ($Dir + '.zip') -Force
  Remove-Item $Dir -Recurse -Force
  Get-ChildItem $Root -Filter 'champ-*.zip' | Sort-Object Name -Descending | Select-Object -Skip $Keep | Remove-Item -Force
  Say ('OK  ' + $stores.Count + ' stores, ' + $n + ' parts -> ' + $Dir + '.zip')
} catch { Say ('FAILED  ' + $_.Exception.Message); throw }
`.replace('__SITE__', location.origin).replace(/\n/g, '\r\n');
  }
  function pcWire(box, d) {
    var dl = function (name, text) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); };
    var how = function (key) {
      modal('<h2>📦 Daily backup to your computer</h2>' + (key ? '<p><b>Your backup key</b> (shown only now: copy it into the file in step 2):</p><pre class="json" style="user-select:all;white-space:pre-wrap;word-break:break-all">' + esc(key) + '</pre>' : '') +
        '<ol style="line-height:1.6"><li>Make the folder <code>C:\\GKH-Champ-Backups</code> and save <b>the Windows script</b> there (<code>champ-backup.ps1</code>).</li>' +
        '<li>In that folder make a text file <code>backup-key.txt</code> and paste the backup key into it. The key can only read a backup: it cannot sign in or change anything. Keep the file on this computer only.</li>' +
        '<li>Open <b>Windows PowerShell</b> and run this once, so Windows runs it every day at 11 pm (or as soon as the computer is on, if it was off then):<pre class="json" style="white-space:pre-wrap;user-select:all">$a = New-ScheduledTaskAction -Execute \'powershell.exe\' -Argument \'-NoProfile -ExecutionPolicy Bypass -File "C:\\GKH-Champ-Backups\\champ-backup.ps1"\'\n$t = New-ScheduledTaskTrigger -Daily -At 11pm\n$s = New-ScheduledTaskSettingsSet -StartWhenAvailable\nRegister-ScheduledTask -TaskName \'GKH Champ daily backup\' -Action $a -Trigger $t -Settings $s</pre></li>' +
        '<li>Try it now: in Task Scheduler, right-click <b>GKH Champ daily backup</b> &rarr; Run. A zip appears in the folder, and <code>backup-log.txt</code> says OK.</li></ol>' +
        '<p class="muted">Each zip holds every record (as JSON) and every file (photos, receipts, PDFs). Lost the key, or the computer? <b>Make a new key</b>: the old one stops working.</p><div class="actions"><button class="btn" data-close>Close</button></div>');
    };
    box.querySelectorAll('[data-pc]').forEach(function (b) { b.onclick = function () { var w = b.getAttribute('data-pc');
      if (w === 'script') return dl('champ-backup.ps1', pcScript());
      if (w === 'how') return how('');
      if (w === 'revoke') return confirmBox('Revoke the backup key?', 'The daily backup on your computer stops until you make a new key and put it in backup-key.txt.', 'Revoke', true).then(function (ok) { if (ok) api('backupKeyRevoke', {}).then(function () { toast('Backup key revoked'); dbPanel(); }).catch(fail); });
      (d.backupKey ? confirmBox('Make a new backup key?', 'The key in backup-key.txt on your computer stops working: replace it with the new one.', 'Make it') : Promise.resolve(true)).then(function (ok) { if (ok) api('backupKeyNew', {}).then(function (r) { dbPanel(); how(r.key); }).catch(fail); }); }; });
  }
  function dbHolder() { return window.MBS.me && window.MBS.me.owner && !window.MBS.me.uid ? '<div id="dbPanel" style="margin-bottom:16px"></div>' : ''; }
  var dbPoll = 0;
  function dbPanel() {
    var box = $('#dbPanel'); if (!box) return;
    api('dbMoveStatus', {}).then(function (d) {
      var R = d.report || {}, B = d.backup || {}, st = d.state || {}, sn = d.snapshot, working = R.status === 'working' || B.status === 'working';
      var when = function (t) { return t ? new Date(t).toLocaleString('en-AU', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : ''; };
      var line = function (x, what) { if (!x || !x.mode) return ''; return '<li><b>' + esc(what) + ':</b> ' + (x.status === 'working' ? 'running…' : x.ok ? 'done ' + esc(when(x.finished)) : '<span style="color:#B42318">' + esc(x.error || (x.problems || []).length + ' differences') + '</span>') +
        (x.ok && x.mode === 'merge' ? ' · ' + x.added + ' added, ' + x.updated + ' brought up to date, ' + x.kept + ' kept as they are in Blobs' + (x.conflicts && x.conflicts.length ? ' <details style="display:inline"><summary>list</summary><pre class="json">' + esc(x.conflicts.join('\n')) + '</pre></details>' : '') : '') +
        (x.ok && x.mode === 'backup' ? ' · ' + x.changed + ' changed, ' + x.deleted + ' deleted, ' + x.records + ' records in all' : '') + (x.ok && x.mode === 'back' ? ' · ' + x.records + ' records copied' : '') + '</li>'; };
      var btn = function (mode, label, gold, title) { return '<button class="btn btn-sm' + (gold ? ' btn-gold' : '') + '" data-dbm="' + mode + '"' + (working ? ' disabled' : '') + ' title="' + esc(title) + '">' + esc(label) + '</button>'; };
      var steps = d.using === 'postgres'
        ? '<p>Champ runs on <b>the database (Postgres)</b>. To make Blobs first: <b>1.</b> ' + (st.reconciled ? '✓ the data is in Blobs.' : 'copy everything into Blobs (needs the database reachable), ') + ' <b>2.</b> in Netlify set <code>CHAMP_DB</code> to <code>blobs</code> and redeploy.</p>' + btn('back', '⬇ Copy everything from the database into Blobs', true, 'The newest data from the database into Blobs; then switch')
        : '<p>Champ runs on <b>Netlify Blobs</b>' + (d.second ? ', with the database as the second choice (nightly backup, and reads when Blobs fails).' : d.database ? '. The database second choice is off (CHAMP_DB_BACKUP=off).' : '. No database is set (CHAMP_DATABASE_URL), so there is no nightly backup.') + '</p>' +
          (d.second && !st.reconciled ? '<p class="note">⚠ The database may still hold data saved before the switch. When it is reachable, press <b>Bring the database\'s newer data across</b>: records nobody has changed in Blobs since the switch' + (sn ? ' (fingerprint ' + esc(when(sn.at)) + ', ' + sn.records + ' records)' : '') + ' take the database\'s version; anything changed in both is kept and listed. The nightly backup starts after that.</p>' +
            (sn ? btn('merge', '🔀 Bring the database\'s newer data across', true, 'Never overwrites anything saved in Blobs since the switch') : btn('snapshot', '📸 Take the fingerprint of Blobs now', true, 'Marks what is in Blobs now; then bring the database\'s data across')) : '') +
          (d.second && st.reconciled ? btn('backup', '💾 Back up to the database now', false, 'What changed in Blobs since the last backup (it also runs every night at 2 am)') : '');
      box.innerHTML = '<div class="card"><div class="card-h"><h3 style="margin:0">🗄 Where the data lives</h3></div>' + steps +
        '<div class="row" style="gap:8px;flex-wrap:wrap;margin-top:8px">' + btn('check', '📏 Check the size', false, 'How much is in Blobs: stores, records, files and the biggest ones (reads Blobs only)') + (d.database ? btn('dbsize', '🗄 Database size', false, 'How big the Postgres database is: tables, stores, records and the biggest (read-only)') : '') + (d.database ? btn('compare', 'Compare Blobs with the database', false, 'Lists records missing or different (reads both)') : '') + '</div>' +
        (R.mode === 'check' && R.ok !== false && R.status !== 'working' && R.records != null ? '<p style="margin:10px 0 0"><b>Size:</b> ' + R.records + ' records (' + mb(R.recordBytes) + ') and ' + R.files + ' files (' + mb(R.fileBytes) + ') in ' + (R.stores || []).length + ' stores: <b>' + mb(R.recordBytes + R.fileBytes) + '</b> in all.' + ((R.biggest || []).length ? ' Biggest: ' + R.biggest.slice(0, 3).map(function (x) { return esc(x.key) + ' (' + mb(x.bytes) + ')'; }).join(', ') + '.' : '') + '</p>' : '') +
        pcHtml(d) +
        '<ul style="margin:10px 0 0;padding-left:18px;font-size:13px">' + line(R, { back: 'Copy into Blobs', merge: 'Bring across', snapshot: 'Fingerprint', compare: 'Compare', copy: 'Copy to the database', 'only-missing': 'Copy new to the database', check: 'Check' }[R.mode] || 'Last move') + line(B, 'Last backup') + '</ul></div>';
      pcWire(box, d);
      box.querySelectorAll('[data-dbm]').forEach(function (b) { b.onclick = function () { var m = b.getAttribute('data-dbm');
        if (m === 'dbsize') { b.disabled = true; api('dbSize', {}).then(function (z) { b.disabled = false; var o = $('#dbSizeOut'); if (!o) { o = document.createElement('div'); o.id = 'dbSizeOut'; b.parentNode.after(o); }
          o.innerHTML = !z.database ? '<p class="muted">No database is set.</p>' : '<p style="margin:10px 0 0"><b>Database:</b> ' + mb(z.total) + ' on disk (records table ' + mb(z.kvTable) + ', files table ' + mb(z.filesTable) + ') · ' + z.records + ' records, ' + z.files + ' files.</p>' +
            '<details><summary>By store and biggest records</summary><table class="tbl" style="margin-top:6px"><tr><th>Store</th><th>Records</th><th>Size</th></tr>' + (z.stores || []).map(function (r) { return '<tr><td>' + esc(r.store) + '</td><td>' + r.records + '</td><td>' + mb(r.bytes) + '</td></tr>'; }).join('') + '</table>' +
            '<p class="muted" style="margin:6px 0 0">Biggest: ' + (z.biggest || []).map(function (r) { return esc(r.store + ' / ' + r.key) + ' (' + mb(r.bytes) + ')'; }).join(', ') + '</p></details>'; }).catch(function (e) { b.disabled = false; fail(e); }); return; }
        var go = function () { b.disabled = true; fetch('/.netlify/functions/db-move-background', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json', 'X-MBS-Admin': '1' }, body: JSON.stringify({ mode: m }) }).then(function () { toast('Started: it can take a few minutes'); setTimeout(dbPanel, 1500); }).catch(fail); };
        if (m === 'back' || m === 'merge') confirmBox(m === 'back' ? 'Copy everything into Blobs?' : 'Bring the database\'s newer data across?', m === 'back' ? 'Every record in the database is copied into Blobs (the newest data). Nothing is deleted. Then switch CHAMP_DB to blobs in Netlify and redeploy.' : 'Records nobody has changed in Blobs since the switch take the database\'s version; records missing in Blobs are added; anything changed in both is kept as it is in Blobs and listed.', 'Go').then(function (ok) { if (ok) go(); }); else go(); }; });
      clearTimeout(dbPoll); if (working) dbPoll = setTimeout(function () { if ($('#dbPanel')) dbPanel(); }, 4000);
    }).catch(function (e) { box.innerHTML = '<div class="card"><b>🗄 Where the data lives</b><p class="muted">' + esc(e.message) + '</p></div>'; });
  }

  /* ---------------- activity + analytics ---------------- */
  function activity() {
    return api('log').then(function (d) {
      view.innerHTML = '<div class="card" style="max-width:900px"><h2>Recent console activity</h2>' + (d.log.length ? '<ul class="timeline">' + d.log.map(function (x) { return '<li>' + esc(x.text) + '<small>' + esc(x.user) + ' · ' + esc(date(x.at)) + '</small></li>'; }).join('') + '</ul>' : '<div class="empty">Nothing yet.</div>') + '</div>';
    });
  }
  function analytics() {
    view.innerHTML = '<div class="note" style="margin-bottom:16px"><span class="badge">Coming next</span> &nbsp;This space is ready for business intelligence on your job data.</div><div class="soon">' +
      [['📈 Trends', 'Enquiries, quotes, wins and revenue by week and month; seasonality and busiest suburbs.'], ['📊 Power BI', 'Live Power BI reports and dashboards embedded here, fed from the job database.'],
       ['🤖 AI insights', 'Ask questions in plain English: “which suburbs bring the biggest jobs?”, “why are we losing quotes?”.'], ['💵 Accounting', 'Invoices, payments and GST summaries for BAS, linked to each job.'],
       ['🎯 Win-rate analysis', 'Quote-to-win rate by trade, source and response time.'], ['👷 Team', 'Staff logins, job assignment and workload.']]
      .map(function (x) { return '<div class="card"><h2>' + x[0] + '</h2><p class="muted" style="margin:0">' + esc(x[1]) + '</p></div>'; }).join('') + '</div>';
  }

  /* ---------------- shared with admin-acct.js (accounting screens) ---------------- */
  var jobExtras = [];
  window.MBS = {
    api: api, esc: esc, money: money, gst: gst, date: date, day: day, chip: chip, toast: toast, fail: fail, modal: modal, closeModal: closeModal,
    confirmBox: confirmBox, route: route, $: $, view: function () { return view; }, API: API, envSwitch: envSwitch,
    foreign: function (t) { return FOREIGN.test(String(t || '')); },
    addView: function (name, title, fn, navKey) { VIEWS[name] = fn; TITLES[name] = title; if (navKey) NAVKEY[name] = navKey; },
    allowed: allowed, me: null,
    onJob: function (fn) { jobExtras.push(fn); }
  };

  /* ---------------- start ---------------- */
  // wait until every console script (accounts, SQL, planner) has added its pages, so a link like #plan/... opens the right page
  function start() { api('me').then(function (j) { showApp(j.user); }).catch(function () { showLogin(); }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();

// 🔎 a long dropdown you can type into: any <select data-search> gets a box above it; type three letters (say "air") and
// only the matching choices show (the group name counts too, so "transport" finds Airlines). Pick one with a click or
// Enter; the select underneath keeps the value, so saving works as before.
(function () {
  var norm = function (s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); };
  function enhance(sel) {
    if (sel.__srch) return; sel.__srch = true;
    var box = document.createElement('div'); box.className = 'srch';
    var inp = document.createElement('input'); inp.type = 'text'; inp.className = 'srch-in'; inp.autocomplete = 'off'; inp.setAttribute('role', 'combobox'); inp.setAttribute('aria-expanded', 'false');
    inp.setAttribute('aria-label', 'Type to find ' + (sel.getAttribute('data-search') || 'a choice'));
    var list = document.createElement('div'); list.className = 'srch-list'; list.setAttribute('role', 'listbox'); list.hidden = true;
    sel.parentNode.insertBefore(box, sel); box.appendChild(inp); box.appendChild(list); box.appendChild(sel); sel.classList.add('srch-sel'); sel.tabIndex = -1; sel.setAttribute('aria-hidden', 'true');
    var cur = -1, hits = [];
    var label = function () { var o = sel.options[sel.selectedIndex]; return o && o.value ? o.text : ''; };
    var show = function () { inp.value = label(); inp.placeholder = sel.options[0] && !sel.options[0].value ? sel.options[0].text.replace(/…$/, '') + ': type to search' : 'Type to search'; };
    var all = function () { var out = []; Array.prototype.forEach.call(sel.options, function (o) { if (o.value) out.push({ v: o.value, t: o.text, g: o.parentNode.tagName === 'OPTGROUP' ? o.parentNode.label : '' }); }); return out; };
    var draw = function (q) {
      var Q = norm(q).trim(), A = all(); hits = !Q ? A : A.filter(function (x) { return norm(x.t).indexOf(Q) >= 0 || norm(x.g).indexOf(Q) >= 0; })
        .sort(function (a, b) { var p = function (x) { var t = norm(x.t); return t.indexOf(Q) === 0 ? 0 : t.indexOf(Q) >= 0 ? 1 : 2; }; return p(a) - p(b); });
      cur = hits.length ? 0 : -1; var g = null, h = '';
      hits.slice(0, 200).forEach(function (x, i) { if (!Q && x.g !== g) { g = x.g; if (g) h += '<div class="srch-g">' + g.replace(/[<>&]/g, '') + '</div>'; }
        h += '<div class="srch-o' + (i === cur ? ' on' : '') + (x.v === sel.value ? ' sel' : '') + '" role="option" data-i="' + i + '">' + x.t.replace(/[<>&]/g, '') + (Q && x.g ? '<small>' + x.g.replace(/[<>&]/g, '') + '</small>' : '') + '</div>'; });
      list.innerHTML = h || '<div class="srch-none">Nothing matches "' + String(q).replace(/[<>&]/g, '') + '"</div>'; list.hidden = false; inp.setAttribute('aria-expanded', 'true');
    };
    var close = function () { list.hidden = true; inp.setAttribute('aria-expanded', 'false'); show(); };
    var pick = function (x) { if (!x) return; if (sel.value !== x.v) { sel.value = x.v; sel.dispatchEvent(new Event('input', { bubbles: true })); sel.dispatchEvent(new Event('change', { bubbles: true })); } close(); };
    var mark = function () { Array.prototype.forEach.call(list.querySelectorAll('.srch-o'), function (n) { var on = +n.getAttribute('data-i') === cur; n.classList.toggle('on', on); if (on) n.scrollIntoView({ block: 'nearest' }); }); };
    inp.addEventListener('focus', function () { inp.select(); draw(''); });
    inp.addEventListener('input', function () { draw(inp.value); });
    inp.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); if (list.hidden) draw(''); if (hits.length) { cur = (cur + (ev.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length; mark(); } }
      else if (ev.key === 'Enter') { if (!list.hidden) { ev.preventDefault(); pick(hits[cur]); } }
      else if (ev.key === 'Escape') { if (!list.hidden) { ev.preventDefault(); ev.stopPropagation(); close(); } }
      else if (ev.key === 'Tab') close();
    });
    list.addEventListener('mousedown', function (ev) { var n = ev.target.closest('.srch-o'); if (n) { ev.preventDefault(); pick(hits[+n.getAttribute('data-i')]); } });
    inp.addEventListener('blur', function () { setTimeout(function () { if (document.activeElement !== inp) close(); }, 120); });
    sel.addEventListener('change', show); show();
    if (sel.disabled) inp.disabled = true;
  }
  var scan = function (root) { (root.querySelectorAll ? root : document).querySelectorAll('select[data-search]').forEach(enhance); };
  var start = function () { scan(document); new MutationObserver(function (ms) { ms.forEach(function (m) { m.addedNodes.forEach(function (n) { if (n.nodeType === 1) { if (n.matches && n.matches('select[data-search]')) enhance(n); else scan(n); } }); }); }).observe(document.body, { childList: true, subtree: true }); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  if (window.MBS) window.MBS.searchSelect = enhance;
})();
