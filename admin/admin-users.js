/* GKH Project Champ: Users & access.
   The super user (the Netlify login, ADMIN_USERNAME / ADMIN_PASSWORD) makes every login: their email, a password the super user
   chooses, the role, then a confirm step, then the permissions (modules and projects). Four kinds of people:
     Super user (everything, always), Project manager (admin: every module, every project),
     Contractor and Project personnel (limited: the modules and projects the super user gives them),
     Google sign-ins (view only; can only be switched off or on).
   The server enforces all of it; the menu hides what a login can't open. */
(function () {
  'use strict';
  var M = window.MBS; if (!M) return;
  var api = M.api, esc = M.esc, toast = M.toast, fail = M.fail, $ = M.$;
  var V = function () { return M.view(); };
  var S = { data: null, plans: [] };
  var MODS = [['projects', 'Projects', 'Programs, projects, plans, Gantt, Board, costing, risks, change control, Ask AI'], ['people', 'People', 'The team register, credentials, calendar and workload (only the project manager adds people)'], ['crm', 'Enquiries & visitors', 'Enquiries and website visitors'],
    ['data', 'Ask AI & reports', 'Ask AI, SQL wizard and reports (the activity log is the super user\'s)'], ['users', 'Users & access', 'This page: PMO Directors add program and project managers; project managers add their contractors and project personnel; the super user makes any login and upgrades people']];
  var KIND = {
    CFO: { ic: '💵', cls: 'ceo', about: 'One per company. Runs billing: contract values, milestone invoices and payments received, across every project (read-only on plans). Starts on the Finance screen.' },
    CEO: { ic: '👔', cls: 'ceo', about: 'One per company. Sees every project and the money (health, budget, spend, revenue, profit), read-only, and starts on the CEO view. No people\'s personal detail and no admin screens.' },
    'Program manager': { ic: '🗺', cls: 'pm', about: 'Runs one or more programs, chosen in People › Program managers. Sees only those programs, the projects in them and the people on those projects: no other programs, projects or people. Starts on the Program view; creates programs and projects; Ask AI & reports over their own projects. No money, customers or logins.' },
    'PMO Director': { ic: '🏛', cls: 'ceo', about: 'Third in charge after the CEO and the CFO (there can be several). Runs delivery across every program and project: the program and project managers, consultants and contractors report in. Starts on the PMO view. Projects, People, sub-contractors, Ask AI & reports and Users & access (adds and looks after program managers, project managers, contractors and project personnel); billing read-only; no customers.' },
    'Project manager': { ic: '🧭', cls: 'pm', about: 'Runs the projects given to them (and any project naming them as manager): those projects only, with their costs and billing (raises milestone invoices; internal projects have no billing), the people on them, Ask AI & reports over them, and logins for their contractors and project personnel. Projects they create are added to them. No customers, activity log or builds.' },
    'Scrum Master': { ic: '🏃', cls: 'pm', about: 'Leads delivery on the projects given to them (and any project naming them): the Backlog & Board, sprints and the plan, the people on them, Ask AI & reports over them, and the billing of those projects (raises milestone invoices; internal projects have no billing). No other projects, customers or admin.' },
    'Product Owner': { ic: '🎯', cls: 'pm', about: 'Owns the product backlog on the projects given to them (and any project naming them): priorities, Definition of Ready, sprint goals, the plan and its people, Ask AI & reports over them, and the billing of those projects (raises milestone invoices; internal projects have no billing). No other projects, customers or admin.' },
    Contractor: { ic: '🛠', cls: 'ct', about: 'Limited: Projects only, and only the projects you tick.' },
    'Project personnel': { ic: '👥', cls: 'pp', about: 'Limited: Projects and Ask AI, on all projects or only the ones you tick.' },
    'System administrator': { ic: '🛠', cls: 'cu', about: 'Makes and looks after logins (program managers, contractors and project personnel) and sees the activity log. You switch any other module on or off for them in Permissions. Never the PMO view, CEO view, Finance or the Finance vault.' },
    EPSU: { ic: '🏢', cls: 'ceo', about: 'Environment Program Super User: the super user of an environment of their own, made only by the GKH super user. Starts with a clean slate and sees nothing outside it.' },
    Custom: { ic: '⚙', cls: 'cu', about: 'You set each module yourself.' } };
  var LEADS = ['Project manager', 'Scrum Master', 'Product Owner'];   // 📁 the delivery leads: their own projects only
  var LVI = { none: 'No access', view: '👁 View', edit: '✎ Edit' };
  var isSuper = function () { return !!(M.me || {}).owner; };
  var isTeam = function () { return !!(S.data && S.data.team); };   // a project manager or director: adds and looks after contractors and project personnel
  var canTouch = function (u) { return isSuper() || (isTeam() && u.kind === 'email' && (S.data.pick || ['Contractor', 'Project personnel']).indexOf(u.role) >= 0 && u.id !== (M.me || {}).uid); };
  var scoped = function () { var p = (M.me || {}).pgm; return !!(p && p.kind === 'project'); };   // 📁 a project manager: logins only on their own projects
  var pickRoles = function () { return isSuper() ? ['CEO', 'CFO', 'PMO Director', 'Program manager', 'Project manager', 'Scrum Master', 'Product Owner', 'Contractor', 'Project personnel', 'System administrator'].concat(trueSuper() && !(M.me || {}).env ? ['EPSU'] : []) : ((S.data && S.data.pick) || ['Contractor', 'Project personnel']); };
  var when = function (t) { return t ? new Date(t).toLocaleString('en-AU', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : 'Never'; };
  var roleMods = function (r) { var x = (S.data.roles || []).filter(function (y) { return y.name === r; })[0]; return Object.assign({}, x && x.mods); };
  var lv = function (v) { return '<span class="us-lv ' + (v || 'none') + '" title="' + esc(LVI[v || 'none']) + '">' + (v === 'edit' ? '✎' : v === 'view' ? '👁' : '–') + '</span>'; };
  var pwBad = function (pw) { return pw.length < 10 ? 'Use at least 10 characters' : !/[a-z]/i.test(pw) || !/\d/.test(pw) ? 'Use letters and at least one number' : ''; };

  var trueSuper = function () { var me = M.me || {}; return !!me.owner && !me.epsu; };   // 🏢 the GKH super user (never an EPSU): looks after the environments
  function load() { return Promise.all([api('userList'), api('planList', {}).catch(function () { return { plans: [] }; }), null, api('teamList').catch(function () { return { teams: [], users: [] }; })]).then(function (r) { S.data = r[0]; S.plans = r[1].plans || []; S.progs = (r[1].programs || []).filter(function (p) { return p.status !== 'closed'; }); S.envs = r[2] ? r[2].envs || [] : null; S.envDef = r[2] ? r[2].def || { set: false } : null; S.teams = r[3].teams || []; }); }
  function page() { return load().then(draw); }
  function projText(u) {
    if (u.kind === 'google' && !u.upgraded) return 'All (view only)';
    if (u.role === 'Program manager') return (u.programs || []).length ? (u.programs.length + ' program' + (u.programs.length > 1 ? 's' : '')) : 'No program yet';
    if (u.role === 'CEO' || u.role === 'CFO' || u.role === 'PMO Director' || ((u.projAll || u.kind === 'person') && LEADS.indexOf(u.role) < 0)) return 'All projects';
    var L = (u.projects || []).map(function (c) { var p = S.plans.filter(function (x) { return x.core === c; })[0]; return esc(p ? p.name : c); });
    return L.length ? L.slice(0, 3).join(', ') + (L.length > 3 ? ' +' + (L.length - 3) : '') : '<span class="bad">None yet</span>';
  }
  function badge(u) {
    if (u.kind === 'google' && !u.upgraded) return '<span class="us-role us-r-g">G Google · view only</span>';
    if (u.kind === 'google') { var kg = KIND[u.role]; return '<span class="us-role us-r-' + (kg ? kg.cls : 'old') + '">' + (kg ? kg.ic + ' ' : '') + esc(u.role) + '</span> <small class="muted">signs in with Google</small>'; }
    var k = KIND[u.role]; return '<span class="us-role us-r-' + (k ? k.cls : 'old') + '">' + (k ? k.ic + ' ' : '') + esc(u.role) + '</span>' + (u.kind === 'subbie' || u.kind === 'person' ? ' <small class="muted" title="Made before the new Users & access: open Permissions to move it over">(older login)</small>' : '');
  }

  function draw() {
    var d = S.data, U = d.users, me = M.me || {};
    var count = function (r) { return U.filter(function (u) { return u.kind === 'google' && !u.upgraded ? r === 'g' : u.role === r; }).length; };
    V().innerHTML = '<div class="row us-head"><div><h2 style="margin:0">🔐 Users &amp; access</h2><p class="muted" style="margin:2px 0 0;font-size:13px">' + (isSuper() && (M.me || {}).epsu ? 'You are the <b>EPSU</b> of <b>' + esc((M.me || {}).envName || '') + '</b>: you make the logins in your environment with the person\'s email and a password you choose, and set what they can use. Nobody outside your environment sees them.' : isSuper() ? 'You are the <b>super user</b>: you make each login with the person\'s email and a password you choose, set what they can use, and upgrade people (⬆).' : isTeam() ? 'You can add <b>contractors</b> and <b>project personnel</b> and look after their logins. Only the super user makes project managers and directors, and upgrades people.' : 'Who can sign in and what each person can use. Only the super user can change it.') + '</p></div><span class="sp"></span>' +
        (isSuper() || isTeam() ? '<button class="btn btn-gold" id="usNew" type="button">＋ New user</button>' : '<span class="us-role us-r-pm">View only</span>') + '</div>' +
      '<div class="us-kpis">' + [me.env ? ['🏢', 'EPSU', count('EPSU')] : ['⭐', 'Super user', 1], ['👔', 'CEO', count('CEO')], ['💵', 'CFO', count('CFO')], ['🏛', 'PMO Director', count('PMO Director')], ['🗺', 'Program manager', count('Program manager')], ['🧭', 'Project managers', count('Project manager')], ['🏃', 'Scrum Masters', count('Scrum Master')], ['🎯', 'Product Owners', count('Product Owner')], ['🛠', 'Contractors', count('Contractor')], ['👥', 'Project personnel', count('Project personnel')], ['G', 'Google (view only)', count('g')]].map(function (k) { return '<div class="us-kpi"><span>' + k[0] + '</span><b>' + k[2] + '</b><small>' + k[1] + '</small></div>'; }).join('') + '</div>' +
      '<div class="card"><div class="table-wrap"><table class="sc-table us-table"><thead><tr><th>Person</th><th>Role</th><th>Projects</th>' + MODS.map(function (m) { return '<th class="us-m" title="' + esc(m[1] + ': ' + m[2]) + '">' + esc(m[1]) + '</th>'; }).join('') + '<th>Last sign-in</th><th></th></tr></thead><tbody>' +
        (me.env ? '' : '<tr class="us-owner"><td><b>' + esc(d.superName || 'Super user') + '</b><br><small class="muted">' + (me.owner ? esc(me.user) + ' · ' : '') + 'the Netlify login (ADMIN_USERNAME)</small></td><td><span class="us-role owner">⭐ Super user</span></td><td>All projects</td>' + MODS.map(function () { return '<td class="us-m">' + lv('edit') + '</td>'; }).join('') + '<td class="muted">–</td><td></td></tr>') +
        U.map(function (u) {
          return '<tr data-uid="' + esc(u.id) + '" class="' + (u.active ? '' : 'tdone') + '"><td><b>' + esc(u.name) + '</b>' + (u.active ? '' : ' <span class="bad" style="font-size:11.5px">· switched off</span>') + '<br><small class="muted">' + esc(u.username) + (u.mustChange2 ? ' · sets own password at first sign-in' : '') + '</small></td>' +
            '<td>' + badge(u) + '</td><td class="us-pj">' + projText(u) + '</td>' + MODS.map(function (m) { return '<td class="us-m">' + lv((u.mods || {})[m[0]]) + '</td>'; }).join('') +
            '<td class="nowrap muted" style="font-size:12.5px">' + esc(when(u.lastLogin)) + '</td><td class="nowrap">' + (canTouch(u) ? (isSuper() && u.kind === 'google' ? '<button class="btn btn-sm btn-gold" data-uup type="button" title="Give them a role (they keep signing in with Google)">⬆ ' + (u.upgraded ? 'Role' : 'Upgrade') + '</button> ' : '') + '<button class="btn btn-sm" data-uperm type="button">' + (u.kind === 'google' ? 'On / off' : '⚙ Permissions') + '</button>' + (u.kind === 'google' ? '' : ' <button class="btn btn-sm" data-upw type="button" title="Set a new password">🔑</button>') + (trueSuper() && !me.env && u.kind !== 'subbie' && u.role !== 'EPSU' ? ' <button class="btn btn-sm" data-uepsu type="button" title="Upgrade to EPSU: their own new, empty environment">🏢 EPSU</button>' : '') + ' <button class="btn btn-sm us-del" data-udel type="button" title="Delete this login">🗑</button>' : '') + '</td></tr>';
        }).join('') +
        (U.length ? '' : '<tr><td colspan="9"><div class="empty">No logins yet: only the super user can sign in.' + (isSuper() ? ' Press <b>＋ New user</b>.' : '') + '</div></td></tr>') +
        '</tbody></table></div><p class="muted" style="font-size:12.5px;margin:10px 0 0">✎ Edit · 👁 View · – No access (hidden from their menu). Changing someone\'s permissions, switching them off or setting a new password signs them out straight away.</p></div>' +
      teamCard() +
      '<div class="card" style="margin-top:14px"><h2>Who gets what</h2><div class="us-kinds">' +
        (me.env ? '<div class="us-k"><b>🏢 EPSU</b><span>' + esc(KIND.EPSU.about) + ' Makes the logins and teams here; no ESG &amp; Sustainability and no customers.</span></div>' : '') +
        (me.env ? '' : '<div class="us-k"><b>⭐ Super user (' + esc(d.superName || '') + ')</b><span>The username and password set in Netlify. Everything, always: makes any login, sets passwords and permissions, upgrades people, and alone sees customers, the activity log and builds. Nobody can lock it out.</span></div>') +
        ['CEO', 'CFO', 'PMO Director', 'Program manager', 'Project manager', 'Scrum Master', 'Product Owner', 'Contractor', 'Project personnel'].map(function (r) { var m = roleMods(r); return '<div class="us-k"><b>' + KIND[r].ic + ' ' + esc(r) + '</b><span>' + esc(KIND[r].about) + '</span><div class="us-k-m">' + MODS.map(function (x) { return '<i>' + lv(m[x[0]]) + ' ' + esc(x[1]) + '</i>'; }).join('') + '</div></div>'; }).join('') +
        '<div class="us-k"><b>G Google sign-in</b><span>Anyone who signs in with Google gets <b>view only</b> on everything (never Users &amp; access). The super user can switch each one off, or <b>⬆ upgrade</b> them to a role: they keep signing in with Google.</span></div></div></div>';
    var n = $('#usNew'); if (n) n.onclick = function () { newUser(); };
    wireExtra();
    V().querySelectorAll('tr[data-uid]').forEach(function (tr) {
      var u = S.data.users.filter(function (y) { return y.id === tr.getAttribute('data-uid'); })[0]; if (!u) return;
      var b = tr.querySelector('[data-uperm]'); if (b) b.onclick = function () { if (u.kind === 'google') editGoogle(u); else perms(u); };
      var up = tr.querySelector('[data-uup]'); if (up) up.onclick = function () { upgrade(u); };
      var ue = tr.querySelector('[data-uepsu]'); if (ue) ue.onclick = function () { toEpsu(u); };
      var w = tr.querySelector('[data-upw]'); if (w) w.onclick = function () { setPw(u); };
      var x = tr.querySelector('[data-udel]'); if (x) x.onclick = function () {
        M.confirmBox('Delete the login for ' + u.name + '?', u.username + ' can no longer sign in. Their work on the projects stays.', 'Delete the login').then(function (y) { if (y) api('userDelete', { id: u.id }).then(function () { toast('Login deleted'); return load().then(draw); }).catch(fail); });
      };
    });
  }

  // ---------- ＋ New user: 1 details → 2 confirm → 3 permissions ----------
  function steps(n) { return '<ol class="us-steps">' + ['Details', 'Confirm', 'Permissions'].map(function (t, i) { return '<li class="' + (i + 1 < n ? 'done' : i + 1 === n ? 'on' : '') + '"><span>' + (i + 1 < n ? '✓' : i + 1) + '</span>' + t + '</li>'; }).join('') + '</ol>'; }
  function newUser(f) {
    f = f || { email: '', name: '', role: 'Project personnel', pw: '', must: false };
    M.modal('<h2>＋ New user</h2>' + steps(1) +
      '<form class="form" id="nuF" autocomplete="off"><label>Email (their username)<input name="email" type="email" required maxlength="160" value="' + esc(f.email) + '" placeholder="name@company.com"></label>' +
      '<label>Full name<input name="name" maxlength="100" value="' + esc(f.name) + '" placeholder="e.g. Aisha Rahman"></label>' +
      '<div class="full"><b>Role</b><div class="us-rpick">' + pickRoles().map(function (r) { return '<label class="us-rcard"><input type="radio" name="role" value="' + esc(r) + '"' + (f.role === r ? ' checked' : '') + '><span><b>' + KIND[r].ic + ' ' + esc(r) + '</b><small>' + esc(KIND[r].about) + '</small></span></label>'; }).join('') + '</div></div>' +
      '<label class="full" id="nuEnvRow"' + (f.role === 'EPSU' ? '' : ' hidden') + '>🏢 Environment name <small class="muted">(a new, empty environment that this EPSU runs: e.g. the organisation or program it is for)</small><input name="envName" maxlength="100" value="' + esc(f.envName || '') + '" placeholder="e.g. Acme Holdings PMO"></label>' +
      '<label>Password (you choose it)<span class="us-pwrow"><input name="pw" type="password" required minlength="10" autocomplete="new-password" value="' + esc(f.pw) + '"><button class="btn btn-sm" type="button" id="nuShow">Show</button></span><small class="muted">At least 10 characters, with letters and a number</small></label>' +
      '<label>Password again<input name="pw2" type="password" required autocomplete="new-password" value="' + esc(f.pw) + '"></label>' +
      '<label class="full us-chk"><input type="checkbox" name="must"' + (f.must ? ' checked' : '') + '> <span>Ask them to choose their own password the first time they sign in</span></label>' +
      (scoped() ? '<div class="full"><b>Their projects</b> <small class="muted">tick at least one of your projects</small><div class="us-projs" id="pmProjs">' + S.plans.map(function (p) { return '<label><input type="checkbox" data-np value="' + esc(p.core) + '"' + ((f.projects || []).indexOf(p.core) >= 0 ? ' checked' : '') + '> <span><b>' + esc(p.name) + '</b><br><small class="muted">' + esc(p.ref || p.core) + '</small></span></label>'; }).join('') + '</div></div>' : '') +
      '<div class="full actions"><button class="btn" data-close type="button">Cancel</button><button class="btn btn-gold" type="submit">Next: confirm →</button></div></form>');
    $('#modal .modal-card').classList.add('sc-wide');
    var F = $('#nuF');
    $('#nuShow').onclick = function () { var t = F.pw.type === 'password' ? 'text' : 'password'; F.pw.type = t; F.pw2.type = t; this.textContent = t === 'text' ? 'Hide' : 'Show'; };
    setTimeout(function () { F.email.focus(); }, 30);
    F.querySelectorAll('[name=role]').forEach(function (x) { x.onchange = function () { $('#nuEnvRow').hidden = x.value !== 'EPSU' || !x.checked; if (x.value === 'EPSU' && x.checked && !F.envName.value) F.envName.value = (F.name.value.trim() || 'New') + '\'s environment'; }; });
    F.onsubmit = function (e) {
      e.preventDefault();
      var o = { email: F.email.value.trim().toLowerCase(), name: F.name.value.trim(), role: (F.querySelector('[name=role]:checked') || {}).value || 'Project personnel', pw: F.pw.value, must: F.must.checked, projects: [].map.call(F.querySelectorAll('[data-np]:checked'), function (x) { return x.value; }) };
      o.envName = F.envName.value.trim(); if (o.role === 'EPSU' && !o.envName) return toast('Name their environment', true);
      if (scoped() && !o.projects.length) return toast('Tick at least one of your projects for this login', true);
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(o.email)) return toast('Type their email address', true);
      if (S.data.users.some(function (u) { return u.username === o.email; })) return toast(o.email + ' already has a login', true);
      var bad = pwBad(o.pw); if (bad) return toast(bad, true);
      if (o.pw !== F.pw2.value) return toast('The two passwords are not the same', true);
      confirmNew(o);
    };
  }
  function confirmNew(o) {
    var m = roleMods(o.role);
    M.modal('<h2>＋ New user</h2>' + steps(2) + '<p style="margin:4px 0 10px">Please check, then confirm. The login is made only when you press <b>Confirm and create</b>.</p>' +
      '<table class="pp-kv us-confirm"><tbody><tr><td class="muted">Name</td><td><b>' + esc(o.name || o.email) + '</b></td></tr><tr><td class="muted">Username (email)</td><td><b>' + esc(o.email) + '</b></td></tr>' +
      (o.role === 'EPSU' ? '<tr><td class="muted">Environment</td><td>🏢 <b>' + esc(o.envName) + '</b><br><small class="muted">New and empty. They see only this environment; GKH\'s team never sees it.</small></td></tr>' : '') +
      '<tr><td class="muted">Role</td><td>' + KIND[o.role].ic + ' <b>' + esc(o.role) + '</b><br><small class="muted">' + esc(KIND[o.role].about) + '</small></td></tr>' +
      '<tr><td class="muted">Password</td><td><code id="cnPw">••••••••••</code> <button class="btn btn-sm" type="button" id="cnShow">Show</button>' + (o.must ? '<br><small class="muted">They choose their own at first sign-in</small>' : '') + '</td></tr>' +
      '<tr><td class="muted">Starts with</td><td>' + MODS.map(function (x) { return lv(m[x[0]]) + ' ' + esc(x[1]); }).join(' · ') + '<br><small class="muted">' + (LEADS.indexOf(o.role) >= 0 ? 'Only the projects you tick on the next step (and any naming them as manager)' : o.role === 'Program manager' ? 'Only the programs you tick on the next step' : o.role === 'Contractor' ? 'No projects until you tick them on the next step' : 'All projects (you can limit it on the next step)') + '</small></td></tr></tbody></table>' +
      '<div class="actions" style="justify-content:space-between;margin-top:12px"><button class="btn" type="button" id="cnBack">← Back</button><span><button class="btn" data-close type="button">Cancel</button> <button class="btn btn-gold" type="button" id="cnGo">✓ Confirm and create</button></span></div>');
    $('#cnShow').onclick = function () { var c = $('#cnPw'); var sh = c.textContent.indexOf('•') === 0; c.textContent = sh ? o.pw : '••••••••••'; this.textContent = sh ? 'Hide' : 'Show'; };
    $('#cnBack').onclick = function () { newUser(o); };
    $('#cnGo').onclick = function () {
      var b = this; b.disabled = true;
      if (o.role === 'EPSU') return api('envCreate', { name: o.envName, epsuName: o.name, email: o.email, password: o.pw, mustChange: o.must }).then(function (r) { M.closeModal(); toast('🏢 ' + r.env.name + ' made: ' + r.user.username + ' is its EPSU'); return page(); }).catch(function (e) { b.disabled = false; fail(e); });
      api('userCreate', { user: { email: o.email, name: o.name, role: o.role, password: o.pw, mustChange: o.must, projects: o.projects || [] } }).then(function (r) {
        toast('Login made: ' + r.user.username);
        return load().then(function () { draw(); perms(S.data.users.filter(function (u) { return u.id === r.user.id; })[0] || r.user, true); });
      }).catch(function (e) { b.disabled = false; fail(e); });
    };
  }

  // ---------- ⚙ permissions: role, modules, projects, on/off ----------
  function perms(u, isNew) {
    var role = KIND[u.role] ? u.role : 'Custom', mods = Object.assign({}, u.mods), all = u.role === 'CEO' || u.role === 'CFO' || u.role === 'PMO Director' || ((!!u.projAll || u.kind === 'person') && LEADS.concat('Program manager').indexOf(u.role) < 0), mine = (u.projects || []).slice(), myPg = (u.programs || []).slice();
    var matrix = function () { return MODS.map(function (m) { return '<tr><td><b>' + esc(m[1]) + '</b><br><small class="muted">' + esc(m[2]) + '</small></td>' + ['none', 'view', 'edit'].map(function (v) { var off = m[0] === 'users' && v === 'edit'; return '<td class="us-m"><label class="us-pick"><input type="radio" name="um_' + m[0] + '" value="' + v + '"' + (mods[m[0]] === v ? ' checked' : '') + (off ? ' disabled title="Only the super user changes Users & access"' : '') + '> ' + LVI[v] + '</label></td>'; }).join('') + '</tr>'; }).join(''); };
    var projs = function () { return S.plans.length ? S.plans.map(function (p) { return '<label><input type="checkbox" value="' + esc(p.core) + '"' + (mine.indexOf(p.core) >= 0 ? ' checked' : '') + '> <span><b>' + esc(p.name) + '</b><br><small class="muted">' + esc(p.ref || p.core) + '</small></span></label>'; }).join('') : '<div class="empty">No projects yet.</div>'; };
    M.modal('<h2>⚙ ' + esc(u.name) + '</h2>' + (isNew ? steps(3) + '<p class="ok" style="margin:0 0 8px">✓ The login for <b>' + esc(u.username) + '</b> is made. Now set what they can use.</p>' : '<p class="muted" style="margin:-4px 0 10px">' + esc(u.username) + '</p>') +
      '<div class="form"><label class="full">Display name<input id="pmName" maxlength="100" value="' + esc(u.name) + '"></label>' +
      '<div class="full"><b>Role</b><div class="us-rpick" id="pmRoles">' + (isSuper() ? pickRoles().concat(['Custom']) : pickRoles()).map(function (r) { return '<label class="us-rcard"><input type="radio" name="pmRole" value="' + esc(r) + '"' + (role === r ? ' checked' : '') + '><span><b>' + KIND[r].ic + ' ' + esc(r) + '</b><small>' + esc(KIND[r].about) + '</small></span></label>'; }).join('') + '</div></div>' +
      '<div class="full table-wrap"><table class="sc-table us-matrix"><thead><tr><th>Module</th><th class="us-m">No access</th><th class="us-m">View</th><th class="us-m">Edit</th></tr></thead><tbody id="pmMx">' + matrix() + '</tbody></table></div>' +
      '<div class="full" id="pmPgmBox" hidden><b>🗺 Programs</b> <small class="muted">they see only these programs, the projects in them and the people on those projects</small><div class="us-projs">' + ((S.progs || []).length ? S.progs.map(function (p) { return '<label><input type="checkbox" data-pg value="' + esc(p.id) + '"' + (myPg.indexOf(p.id) >= 0 ? ' checked' : '') + '> <span><b>' + esc(p.name) + '</b><br><small class="muted">' + esc(p.key || p.id) + '</small></span></label>'; }).join('') : '<div class="muted">No programs yet.</div>') + '</div></div>' +
      '<div class="full" id="pmProjBox"><b>Projects</b><label class="us-chk" style="margin:6px 0"><input type="checkbox" id="pmAll"' + (all ? ' checked' : '') + '> <span><b>All projects</b> <small class="muted">(the CEO, the CFO and PMO Directors always have all of them; a project manager has only the projects ticked, plus any project naming them as its manager)</small></span></label><div class="us-projs" id="pmProjs"' + (all ? ' hidden' : '') + '>' + projs() + '</div></div>' +
      '<label class="full us-chk"><input type="checkbox" id="pmOn"' + (u.active !== false ? ' checked' : '') + '> <span><b>Can sign in</b> <small class="muted">Untick to switch the login off (they are signed out straight away)</small></span></label></div>' +
      '<div class="actions"><button class="btn" data-close type="button">' + (isNew ? 'Later' : 'Cancel') + '</button><button class="btn btn-gold" id="pmSave" type="button">Save permissions</button></div>');
    $('#modal .modal-card').classList.add('sc-wide');
    var wire = function () { document.querySelectorAll('#pmMx input[type=radio]').forEach(function (r) { r.onchange = function () { mods[r.name.slice(3)] = r.value; if (isSuper() && role !== 'Custom') return;   // the super user changes a module and the login keeps its role (CFO, delivery lead, program manager…: their scope and billing stay)   // 📁 a delivery lead or program manager keeps their role (and so their project scope and billing); only the module changes
      role = 'Custom'; var c = document.querySelector('[name=pmRole][value="Custom"]'); if (c) c.checked = true; }; }); };
    var pmLock = function () { var pg = role === 'Program manager'; $('#pmPgmBox').hidden = !pg; $('#pmProjBox').hidden = pg; var pm = role === 'CEO' || role === 'CFO' || role === 'PMO Director', own = LEADS.indexOf(role) >= 0, a = $('#pmAll'); if (pm) a.checked = true; if (own) a.checked = false; a.disabled = pm || own; $('#pmProjs').hidden = a.checked; };
    document.querySelectorAll('[name=pmRole]').forEach(function (r) { r.onchange = function () { role = r.value; if (role !== 'Custom') { mods = roleMods(role); $('#pmMx').innerHTML = matrix(); wire(); if (role === 'Contractor') $('#pmAll').checked = false; } pmLock(); }; });
    $('#pmAll').onchange = function () { $('#pmProjs').hidden = this.checked; };
    wire(); pmLock();
    $('#pmSave').onclick = function () {
      var a = $('#pmAll').checked, P = Array.prototype.map.call(document.querySelectorAll('#pmProjs input:checked'), function (x) { return x.value; }), G = Array.prototype.map.call(document.querySelectorAll('#pmPgmBox input[data-pg]:checked'), function (x) { return x.value; });
      if (role === 'Program manager' ? !G.length && !confirm('No programs ticked: they will see nothing until you give them a program. Save anyway?') : !a && !P.length && !confirm('No projects ticked: they will see no projects until you give them some. Save anyway?')) return;
      api('userSave', { user: { id: u.id, name: $('#pmName').value.trim(), role: role, mods: mods, projAll: a, projects: P, active: $('#pmOn').checked } }).then(function () {
        return role === 'Program manager' ? api('userPrograms', { id: u.id, programs: G }) : null;   // 🗺 their programs
      }).then(function () {
        M.closeModal(); toast('Permissions saved'); return load().then(draw);
      }).catch(fail);
    };
  }

  // ---------- 🔑 the super user sets a new password ----------
  function setPw(u) {
    M.modal('<h2>🔑 New password for ' + esc(u.name) + '</h2><p class="muted" style="margin:-4px 0 10px">' + esc(u.username) + '. They are signed out and use the new password from now on.</p>' +
      '<form class="form" id="spF" autocomplete="off"><label class="full">New password<span class="us-pwrow"><input name="pw" type="password" required minlength="10" autocomplete="new-password"><button class="btn btn-sm" type="button" id="spShow">Show</button></span><small class="muted">At least 10 characters, with letters and a number</small></label>' +
      '<label class="full">Again<input name="pw2" type="password" required autocomplete="new-password"></label>' +
      '<label class="full us-chk"><input type="checkbox" name="must"> <span>Ask them to choose their own password when they next sign in</span></label>' +
      '<div class="full actions"><button class="btn" data-close type="button">Cancel</button><button class="btn btn-gold" type="submit">Set the password</button></div></form>');
    var F = $('#spF');
    $('#spShow').onclick = function () { var t = F.pw.type === 'password' ? 'text' : 'password'; F.pw.type = t; F.pw2.type = t; this.textContent = t === 'text' ? 'Hide' : 'Show'; };
    F.onsubmit = function (e) { e.preventDefault(); var bad = pwBad(F.pw.value); if (bad) return toast(bad, true); if (F.pw.value !== F.pw2.value) return toast('The two passwords are not the same', true);
      api('userSetPw', { id: u.id, password: F.pw.value, mustChange: F.must.checked }).then(function () { M.closeModal(); toast('Password set for ' + u.username); return load().then(draw); }).catch(fail); };
  }

  // G a Google sign-in: view only; it can only be switched on or off
  function editGoogle(u) {
    M.modal('<h2>G ' + esc(u.name) + '</h2><p class="muted" style="margin:-4px 0 10px">Signed in with Google as <b>' + esc(u.username) + '</b>. Google sign-ins are <b>view only</b> on everything and never see Users &amp; access. Last sign-in: ' + esc(when(u.lastLogin)) + '.</p>' +
      '<p class="muted" style="font-size:12.5px">Want them to edit? Delete this Google sign-in and make them a login with <b>＋ New user</b> (same email).</p>' +
      '<label class="us-chk"><input type="checkbox" id="usActive"' + (u.active ? ' checked' : '') + '> <span><b>Can sign in</b> <small class="muted">Untick to stop this Google account signing in</small></span></label>' +
      '<div class="actions"><button class="btn" data-close type="button">Cancel</button><button class="btn btn-gold" id="usSave" type="button">Save</button></div>');
    $('#usSave').onclick = function () { api('userSave', { user: { id: u.id, active: $('#usActive').checked } }).then(function (r) { M.closeModal(); toast(r.user.active ? 'Google sign-in on' : 'Google sign-in switched off'); return load().then(draw); }).catch(fail); };
  }

  // ⬆ the super user upgrades a Google sign-in to a role (they keep signing in with Google), or takes them back to view only
  function upgrade(u) {
    var cur = u.upgraded ? u.role : 'view', mine = (u.projects || []).slice();
    var opts = [['view', 'G', 'View only (Google)', 'View on everything, never Users & access']].concat(['CEO', 'CFO', 'PMO Director', 'Program manager', 'Project manager', 'Scrum Master', 'Product Owner', 'Contractor', 'Project personnel'].map(function (r) { return [r, KIND[r].ic, r, KIND[r].about]; }));
    M.modal('<h2>⬆ Upgrade ' + esc(u.name) + '</h2><p class="muted" style="margin:-4px 0 10px">' + esc(u.username) + ' signs in with Google. Give them a role: they keep signing in with Google and get that role\'s access straight away (they are signed out once so it takes effect).</p>' +
      '<div class="us-rpick" id="upR">' + opts.map(function (o) { return '<label class="us-rcard"><input type="radio" name="upRole" value="' + esc(o[0]) + '"' + (cur === o[0] ? ' checked' : '') + '><span><b>' + o[1] + ' ' + esc(o[2]) + '</b><small>' + esc(o[3]) + '</small></span></label>'; }).join('') + '</div>' +
      '<div id="upP" hidden style="margin-top:10px"><b>Projects</b><label class="us-chk" style="margin:6px 0"><input type="checkbox" id="upAll"' + (u.projAll ? ' checked' : '') + '> <span><b>All projects</b></span></label><div class="us-projs" id="upProjs">' + S.plans.map(function (p) { return '<label><input type="checkbox" value="' + esc(p.core) + '"' + (mine.indexOf(p.core) >= 0 ? ' checked' : '') + '> <span><b>' + esc(p.name) + '</b></span></label>'; }).join('') + '</div></div>' +
      '<div class="actions"><button class="btn" data-close type="button">Cancel</button><button class="btn btn-gold" id="upGo" type="button">Save</button></div>');
    $('#modal .modal-card').classList.add('sc-wide');
    var sync = function () { var r = (document.querySelector('[name=upRole]:checked') || {}).value, ld = LEADS.indexOf(r) >= 0, lim = r === 'Contractor' || r === 'Project personnel' || ld; $('#upP').hidden = !lim; if (ld) $('#upAll').checked = false; $('#upAll').disabled = ld; $('#upProjs').hidden = $('#upAll').checked; };
    document.querySelectorAll('[name=upRole]').forEach(function (x) { x.onchange = sync; }); $('#upAll').onchange = sync; sync();
    $('#upGo').onclick = function () {
      var r = (document.querySelector('[name=upRole]:checked') || {}).value; if (!r) return;
      api('userUpgrade', { id: u.id, role: r, projAll: $('#upAll').checked, projects: Array.prototype.map.call(document.querySelectorAll('#upProjs input:checked'), function (x) { return x.value; }) })
        .then(function (x) { M.closeModal(); toast(r === 'view' ? u.name + ' is back to view only' : u.name + ' is now ' + r); return load().then(draw); }).catch(fail);
    };
  }

  // your own password (and the first sign-in when the super user asked them to choose one)
  function changePassword(forced) {
    var me = M.me || {};
    if (me.kind === 'google') return M.modal('<h2>🔑 Your password</h2><p>You signed in with your <b>Google account</b> (' + esc(me.user) + '), so there is no password here. Manage it at Google.</p><div class="actions"><button class="btn btn-gold" data-close type="button">OK</button></div>');
    if (me.owner && !me.epsu) return M.modal('<h2>🔑 Your password</h2><p>You are the <b>super user</b>. Your username and password are set in Netlify (ADMIN_USERNAME and ADMIN_PASSWORD under Project configuration, Environment variables). Change them there.</p><div class="actions"><button class="btn btn-gold" data-close type="button">OK</button></div>');
    M.modal('<h2>🔑 ' + (forced ? 'Choose your own password' : 'Change your password') + '</h2>' + (forced ? '<p>Welcome, ' + esc(me.name || me.user) + '. Choose your own password to carry on.</p>' : '') +
      '<form class="form" id="pwF"><label class="full">' + (forced ? 'The password you were given' : 'Current password') + '<input type="password" name="old" required autocomplete="current-password"></label>' +
      '<label class="full">New password<input type="password" name="pw" required minlength="10" autocomplete="new-password"><small class="muted">At least 10 characters, with letters and a number</small></label>' +
      '<label class="full">New password again<input type="password" name="pw2" required autocomplete="new-password"></label>' +
      '<div class="full actions">' + (forced ? '<button class="btn" type="button" id="pwOut">Sign out</button>' : '<button class="btn" data-close type="button">Cancel</button>') + '<button class="btn btn-gold" type="submit">Save my password</button></div></form>');
    if (forced) { var x = document.querySelector('#modal [data-close], #modal .modal-x'); if (x) x.remove(); $('#modal').setAttribute('data-locked', '1'); }
    var o = $('#pwOut'); if (o) o.onclick = function () { $('#modal').removeAttribute('data-locked'); api('logout').then(function () { location.hash = ''; location.reload(); }); };
    $('#pwF').onsubmit = function (e) { e.preventDefault(); var f = e.target;
      if (f.pw.value !== f.pw2.value) return toast('The two new passwords are not the same', true);
      api('userPassword', { old: f.old.value, password: f.pw.value }).then(function () { $('#modal').removeAttribute('data-locked'); M.closeModal(); toast('Password saved'); if (forced) location.reload(); }).catch(fail);
    };
  }

  /* ---------------- 🏢 Environments (EPSU) and 👥 Teams ---------------- */
  function envCard() {
    if (!S.envs) return '';
    var me = M.me || {};
    return '<div class="card us-env" style="margin-top:14px"><div class="row" style="align-items:center;gap:10px;flex-wrap:wrap"><h2 style="margin:0">🏢 Environments (EPSU)</h2><span class="sp"></span><button class="btn btn-gold" id="envNew" type="button">＋ New EPSU</button></div>' +
      '<div class="row" style="align-items:center;gap:10px;margin:8px 0 2px;font-size:13.5px">🔑 <span>Default EPSU password: ' + (S.envDef && S.envDef.set ? '<b class="good">set</b> <small class="muted">(' + esc(when(S.envDef.at)) + '; kept scrambled, so nobody can read it back)</small>' : '<b class="muted">not set</b>') + '</span><button class="btn btn-sm" id="envDef" type="button">' + (S.envDef && S.envDef.set ? 'Change' : 'Set it') + '</button></div>' +
      '<p class="muted" style="font-size:13px;margin:6px 0 10px">An <b>Environment Program Super User</b> runs an environment of their own: they start with a clean slate, make their own logins (CEO, CFO, PMO Director, managers, contractors and personnel) and teams, and never see anything outside it, nor does anyone in GKH except you. Ask AI and Champ answer only from inside it. No ESG &amp; Sustainability and no customers. Only you make, freeze and restore them.</p>' +
      (S.envs.length ? '<div class="table-wrap"><table class="sc-table"><thead><tr><th>Environment</th><th>EPSU</th><th>Logins</th><th>Made</th><th>Status</th><th></th></tr></thead><tbody>' + S.envs.map(function (e) {
        return '<tr data-env="' + esc(e.id) + '"><td><b>' + esc(e.name) + '</b><br><small class="muted">' + esc(e.id) + '</small></td><td>' + esc(e.epsuName || '') + '<br><small class="muted">' + esc(e.epsuEmail || '') + '</small></td><td>' + (e.users || 0) + '</td><td class="nowrap muted" style="font-size:12.5px">' + esc(when(e.at)) + '</td>' +
          '<td>' + (e.frozen ? '<span class="bad">❄ Frozen</span><br><small class="muted">' + esc(when(e.frozenAt)) + '</small>' : '<span class="good">● Active</span>') + '</td>' +
          '<td class="nowrap"><button class="btn btn-sm" data-envopen type="button" title="Work inside this environment">' + (me.env === e.id ? '✓ Open' : '↪ Open') + '</button> <button class="btn btn-sm" data-envpw type="button" title="Set the EPSU password">🔑 Password</button> ' +
          (e.frozen ? '<button class="btn btn-sm btn-gold" data-envon type="button">↺ Restore</button>' : '<button class="btn btn-sm us-del" data-envoff type="button" title="Revoke: every login in it stops working; the data is kept">❄ Freeze</button>') + '</td></tr>';
      }).join('') + '</tbody></table></div>' : '<div class="empty">No environments yet. Press <b>＋ New EPSU</b> to make the first.</div>') + '</div>';
  }
  function teamCard() {
    var me = M.me || {}, users = S.data.users || [], nameOf = function (id) { var u = users.filter(function (x) { return x.id === id; })[0]; return u ? u.name : id; };
    return '<div class="card us-teams" style="margin-top:14px"><div class="row" style="align-items:center;gap:10px;flex-wrap:wrap"><h2 style="margin:0">👥 Teams</h2><span class="sp"></span>' + (me.owner ? '<button class="btn" id="teamNew" type="button">＋ New team</button>' : '') + '</div>' +
      '<p class="muted" style="font-size:13px;margin:6px 0 10px">Named groups of the logins ' + (me.env ? 'in this environment' : 'here') + '.</p>' +
      (S.teams.length ? '<div class="us-kinds">' + S.teams.map(function (t) { return '<div class="us-k" data-team="' + esc(t.id) + '"><b>👥 ' + esc(t.name) + '</b><span>' + (t.about ? esc(t.about) + '<br>' : '') + (t.members.length ? t.members.map(function (m) { return esc(nameOf(m)); }).join(', ') : '<i class="muted">No members yet</i>') + '</span>' + (me.owner ? '<div><button class="btn btn-sm" data-tedit type="button">✎ Edit</button> <button class="btn btn-sm us-del" data-tdel type="button">🗑</button></div>' : '') + '</div>'; }).join('') + '</div>' : '<div class="empty">No teams yet.</div>') + '</div>';
  }
  function envNew() {
    M.modal('<h2>🏢 New EPSU</h2><p class="muted" style="font-size:13px">Makes a new, empty environment and its Environment Program Super User. Share the email and password with them yourself: they set their own password when they first sign in.</p><form id="envF" class="us-form"><label class="full">Environment name<input name="name" required maxlength="100" placeholder="e.g. Acme Holdings PMO"></label><label>EPSU\'s name<input name="epsuName" maxlength="100"></label><label>EPSU\'s email (their username)<input name="email" type="email" required maxlength="160"></label>' + (S.envDef && S.envDef.set ? '<label class="full us-chk"><input type="checkbox" name="useDef" checked> <span>Use my default EPSU password</span></label>' : '') + '<label class="full" id="envPwRow">Password<input name="password" type="text" minlength="10" autocomplete="off"></label><label class="full us-chk"><input type="checkbox" name="must" checked> <span>Make them change it the first time they sign in</span></label><div class="actions full" style="justify-content:flex-end"><button class="btn" data-close type="button">Cancel</button><button class="btn btn-gold" type="submit">Make the environment</button></div></form>');
    var F = $('#envF'); var rb = crypto.getRandomValues(new Uint32Array(2)); F.password.value = rb[0].toString(36).slice(0, 5) + 'Champ' + (100 + (rb[1] % 900)); setTimeout(function () { F.name.focus(); }, 30);
    var sync = function () { $('#envPwRow').hidden = !!(F.useDef && F.useDef.checked); }; if (F.useDef) F.useDef.onchange = sync; sync();
    F.onsubmit = function (e) { e.preventDefault(); var b = F.querySelector('[type=submit]'); b.disabled = true;
      api('envCreate', { name: F.name.value.trim(), epsuName: F.epsuName.value.trim(), email: F.email.value.trim().toLowerCase(), password: F.password.value, useDefault: !!(F.useDef && F.useDef.checked), mustChange: F.must.checked }).then(function (r) { M.closeModal(); toast('🏢 ' + r.env.name + ' made: ' + r.user.username + ' can sign in'); return envPage(); }).catch(function (x) { b.disabled = false; fail(x); }); };
  }
  function teamEdit(t) {
    t = t || { name: '', about: '', members: [] }; var users = S.data.users || [];
    M.modal('<h2>👥 ' + (t.id ? 'Edit team' : 'New team') + '</h2><form id="teamF" class="us-form"><label class="full">Name<input name="name" required maxlength="80" value="' + esc(t.name) + '"></label><label class="full">About <small class="muted">(optional)</small><input name="about" maxlength="200" value="' + esc(t.about || '') + '"></label><div class="full"><b>Members</b><div class="us-projs">' + (users.length ? users.map(function (u) { return '<label><input type="checkbox" name="m" value="' + esc(u.id) + '"' + (t.members.indexOf(u.id) >= 0 ? ' checked' : '') + '> ' + esc(u.name) + ' <small class="muted">' + esc(u.role) + '</small></label>'; }).join('') : '<span class="muted">Make some logins first.</span>') + '</div></div><div class="actions full" style="justify-content:flex-end"><button class="btn" data-close type="button">Cancel</button><button class="btn btn-gold" type="submit">Save the team</button></div></form>');
    var F = $('#teamF'); F.onsubmit = function (e) { e.preventDefault();
      api('teamSave', { team: { id: t.id, name: F.name.value.trim(), about: F.about.value.trim(), members: Array.prototype.map.call(F.querySelectorAll('[name=m]:checked'), function (x) { return x.value; }) } }).then(function () { M.closeModal(); toast('✓ Team saved'); return page(); }).catch(fail); };
  }
  function toEpsu(u) {
    M.modal('<h2>🏢 Upgrade ' + esc(u.name) + ' to EPSU</h2><p style="font-size:13.5px;line-height:1.5">' + esc(u.name) + ' becomes the <b>Environment Program Super User</b> of a new, empty environment. They are signed out now, and from then on they see <b>only that environment</b>: none of GKH\'s programs, projects, people or data, and GKH no longer sees what they do there. They keep their email' + (u.kind === 'google' ? '; as Google sign-in is not used in an environment, they get a temporary password' : ' and password') + '. You can freeze or restore it any time under Environments.</p><form id="ueF" class="us-form"><label class="full">Environment name<input name="name" required maxlength="100" value="' + esc(u.name + '\'s environment') + '"></label><div class="actions full" style="justify-content:flex-end"><button class="btn" data-close type="button">Cancel</button><button class="btn btn-gold" type="submit">🏢 Upgrade to EPSU</button></div></form>');
    var F = $('#ueF'); setTimeout(function () { F.name.select(); }, 30);
    F.onsubmit = function (e) { e.preventDefault(); var b = F.querySelector('[type=submit]'); b.disabled = true;
      api('envUpgrade', { uid: u.id, name: F.name.value.trim() }).then(function (r) { M.closeModal(); toast('🏢 ' + u.name + ' is now the EPSU of ' + r.env.name);
        if (r.temp) M.modal('<h2>🔑 Temporary password</h2><p>' + esc(r.user.username) + ' signs in with this, then sets their own:</p><p style="font-size:20px"><b>' + esc(r.temp) + '</b></p><div class="actions" style="justify-content:flex-end"><button class="btn btn-gold" data-close type="button">Done</button></div>');
        return page(); }).catch(function (x) { b.disabled = false; fail(x); }); };
  }
  function envPw(e) {
    var def = S.envDef && S.envDef.set;
    M.modal('<h2>🔑 Password for ' + esc(e.epsuName || e.epsuEmail) + '</h2><p class="muted" style="font-size:13px">EPSU of <b>' + esc(e.name) + '</b> (' + esc(e.epsuEmail || '') + '). They are signed out when you save.</p><form id="epF" class="us-form">' +
      '<label class="full us-chk"><input type="radio" name="mode" value="default"' + (def ? ' checked' : ' disabled') + '> <span>My default EPSU password' + (def ? '' : ' <small class="muted">(set it first, on the Environments card)</small>') + '</span></label>' +
      '<label class="full us-chk"><input type="radio" name="mode" value="typed"' + (def ? '' : ' checked') + '> <span>This password:</span></label><label class="full" id="epTyped"><input name="password" type="text" minlength="10" autocomplete="off" placeholder="At least 10 characters, with letters and a number"></label>' +
      '<label class="full us-chk"><input type="radio" name="mode" value="temp"> <span>A new temporary password (shown once)</span></label>' +
      '<label class="full us-chk" style="margin-top:6px"><input type="checkbox" name="must" checked> <span>Make them change it the first time they sign in</span></label>' +
      '<div class="actions full" style="justify-content:flex-end"><button class="btn" data-close type="button">Cancel</button><button class="btn btn-gold" type="submit">Save the password</button></div></form>');
    var F = $('#epF'), sync = function () { $('#epTyped').hidden = F.querySelector('[name=mode]:checked').value !== 'typed'; };
    F.querySelectorAll('[name=mode]').forEach(function (x) { x.onchange = sync; }); sync();
    F.onsubmit = function (ev) { ev.preventDefault(); var mode = F.querySelector('[name=mode]:checked').value; if (mode === 'typed') { var bad = pwBad(F.password.value); if (bad) return toast(bad, true); }
      api('envSetPw', { id: e.id, mode: mode, password: F.password.value, mustChange: F.must.checked }).then(function (r) { M.closeModal();
        if (r.temp) M.modal('<h2>🔑 Temporary password</h2><p>' + esc(r.user.username) + '</p><p style="font-size:20px"><b>' + esc(r.temp) + '</b></p><div class="actions" style="justify-content:flex-end"><button class="btn btn-gold" data-close type="button">Done</button></div>');
        else toast('🔑 Password set for ' + (e.epsuName || e.epsuEmail) + (r.mustChange ? ': they choose their own at first sign-in' : '')); }).catch(fail); };
  }
  function envDefault() {
    M.modal('<h2>🔑 Default EPSU password</h2><p class="muted" style="font-size:13px">Used when you make an EPSU or set an EPSU\'s password with “my default”. It is kept scrambled: nobody can read it back, you included, so keep a note of it.</p><form id="edF" class="us-form"><label class="full">Password<input name="pw" type="password" required minlength="10" autocomplete="new-password"></label><label class="full">Again<input name="pw2" type="password" required autocomplete="new-password"></label><div class="actions full" style="justify-content:flex-end"><button class="btn" data-close type="button">Cancel</button><button class="btn btn-gold" type="submit">Save the default</button></div></form>');
    var F = $('#edF'); setTimeout(function () { F.pw.focus(); }, 30);
    F.onsubmit = function (ev) { ev.preventDefault(); var bad = pwBad(F.pw.value); if (bad) return toast(bad, true); if (F.pw.value !== F.pw2.value) return toast('The two passwords are not the same', true);
      api('envDefaultSet', { password: F.pw.value }).then(function () { M.closeModal(); toast('🔑 Default EPSU password saved'); return envPage(); }).catch(fail); };
  }
  function wireExtra() {
    var ed = $('#envDef'); if (ed) ed.onclick = envDefault;
    var n = $('#envNew'); if (n) n.onclick = envNew;
    V().querySelectorAll('tr[data-env]').forEach(function (tr) {
      var id = tr.getAttribute('data-env'), e = S.envs.filter(function (x) { return x.id === id; })[0];
      tr.querySelector('[data-envopen]').onclick = function () { M.envSwitch(id); };
      tr.querySelector('[data-envpw]').onclick = function () { envPw(e); };
      var off = tr.querySelector('[data-envoff]'); if (off) off.onclick = function () { M.confirmBox('Freeze ' + e.name + '?', 'Revokes the EPSU: every login in this environment stops working straight away. Nothing is deleted, and you can restore it.', '❄ Freeze', true).then(function (ok) { if (ok) api('envFreeze', { id: id }).then(function () { toast('❄ ' + e.name + ' frozen'); return envPage(); }).catch(fail); }); };
      var on = tr.querySelector('[data-envon]'); if (on) on.onclick = function () { api('envRestore', { id: id }).then(function () { toast('↺ ' + e.name + ' restored'); return envPage(); }).catch(fail); };
    });
    var tn = $('#teamNew'); if (tn) tn.onclick = function () { teamEdit(); };
    V().querySelectorAll('[data-team]').forEach(function (el) {
      var t = S.teams.filter(function (x) { return x.id === el.getAttribute('data-team'); })[0]; if (!t) return;
      var ed = el.querySelector('[data-tedit]'); if (ed) ed.onclick = function () { teamEdit(t); };
      var dl = el.querySelector('[data-tdel]'); if (dl) dl.onclick = function () { M.confirmBox('Delete the team ' + t.name + '?', 'The logins stay; only the group goes.', 'Delete').then(function (ok) { if (ok) api('teamDelete', { id: t.id }).then(function () { return page(); }).catch(fail); }); };
    });
  }

  M.users = { changePassword: changePassword };
  M.addView('users', 'Users & access', page, 'users');
  // 🏢 Environments: the super user's own page (menu, after Help): every environment they can open, and looking after them. Nothing here is logged.
  function envPage() {
    if (!(M.me || {}).su) { V().innerHTML = '<div class="empty">Not available.</div>'; return Promise.resolve(); }
    return api('envList').then(function (r) { S.envs = r.envs || []; S.envDef = r.def || { set: false }; S.teams = S.teams || []; S.data = S.data || { users: [] };
      var me = M.me || {};
      V().innerHTML = '<div class="card us-env-here"><div class="row" style="align-items:center;gap:12px;flex-wrap:wrap"><h2 style="margin:0">🌐 GKH</h2><span class="muted" style="font-size:13px">Your own console: all of GKH\'s programs, projects, people and data.</span><span class="sp"></span>' + (me.env ? '<button class="btn btn-gold" id="envGkh" type="button">↩ Back to GKH</button>' : '<b class="good">✓ You are here</b>') + '</div></div>' + envCard();
      var g = $('#envGkh'); if (g) g.onclick = function () { M.envSwitch(''); };
      wireExtra();
    });
  }
  M.addView('envs', 'Environments', envPage, 'envs');
})();
