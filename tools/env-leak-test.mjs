// 🏢 Environments (EPSU): the leak test. GKH and two environments each get data with a secret marker; every screen, list,
// report and AI prompt is then checked from every side, so nothing ever crosses (and freezing switches an environment off).
// Run: node tools/env-leak-test.mjs [site folder]
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';

const SITE = path.resolve(process.argv[2] || '.'), PORT = 8917, BASE = `http://127.0.0.1:${PORT}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [], ok = (area, name, pass, detail = '') => { results.push({ area, name, pass: !!pass, detail }); };
const require = createRequire(path.join(SITE, 'package.json'));
const { BlobsServer } = await import(require.resolve('@netlify/blobs/server'));
const dir = path.join(os.tmpdir(), 'champ-env-blobs'); fs.rmSync(dir, { recursive: true, force: true });
const blobs = new BlobsServer({ directory: dir, token: 'tok', port: 0 }); const { port: bport } = await blobs.start();
const ctxB64 = Buffer.from(JSON.stringify({ siteID: 'champ', token: 'tok', edgeURL: `http://localhost:${bport}`, uncachedEdgeURL: `http://localhost:${bport}`, apiURL: `http://localhost:${bport}` })).toString('base64');

// a fake AI that keeps every prompt it is sent, so we can check what each environment's AI was shown
let PROMPTS = [];
const llm = http.createServer((q, s) => { let b = ''; q.on('data', (d) => (b += d)); q.on('end', () => {
  PROMPTS.push(b); s.setHeader('Content-Type', 'application/json');
  const j = JSON.parse(b || '{}'), json = j.response_format && j.response_format.type === 'json_object';
  const content = json ? JSON.stringify({ answer: 'Leak test answer.', headline: 'Steady.', faring: 'ok', concerns: [], positives: [], strategy: [], focus: [], cash_view: 'ok', conclusion: 'ok', say: 'ok', verdict: 'steady', options: [], sql: 'SELECT 1', tour: '', how: false, help: '' }) : 'Leak test answer.';
  s.end(JSON.stringify({ choices: [{ message: { content } }], usage: { total_tokens: 10 } })); }); }).listen(0);
await sleep(50);
const env = { ...process.env, PORT: String(PORT), HOST: '127.0.0.1', NETLIFY_BLOBS_CONTEXT: ctxB64, ADMIN_USERNAME: '', ADMIN_PASSWORD: '', ADMIN_SESSION_SECRET: '', OWNER_EMAIL: 'owner@example.com',
  LLM_API_KEY: 'test-key', LLM_BASE_URL: `http://127.0.0.1:${llm.address().port}`, LLM_MODEL: 'deepseek-chat', LIMIT_ADMIN: '100000' };
const srv = spawn('node', ['local-server.mjs'], { cwd: SITE, env, stdio: ['ignore', 'pipe', 'pipe'] });
let log = ''; srv.stdout.on('data', (d) => (log += d)); srv.stderr.on('data', (d) => (log += d));
for (let i = 0; i < 80 && !/running/i.test(log); i++) await sleep(150);

let cookie = '';
const api = async (action, data = {}) => { const r = await fetch(`${BASE}/.netlify/functions/admin`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-MBS-Admin': '1', ...(cookie ? { cookie } : {}) }, body: JSON.stringify({ action, ...data }) });
  const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0]; let j = {}; try { j = await r.json(); } catch {} return { status: r.status, j }; };
const login = async (username, password) => { cookie = ''; return api('login', { username, password }); };
const bg = async (body) => { const id = 'lt' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10); body.id = id;
  await fetch(`${BASE}/.netlify/functions/planai-background`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-MBS-Admin': '1', cookie }, body: JSON.stringify(body) });
  for (let i = 0; i < 40; i++) { const r = await api('planAiStatus', { id }); if (r.j.status === 'done' || r.j.status === 'error') return r.j; await sleep(200); } return {}; };

// every screen and list a login can open (each is asked; whatever comes back must not hold another side's marker)
const READS = [['planList', {}], ['planProgramList', {}], ['planPipelineList', {}], ['planRaidList', {}], ['planCeoGet', {}], ['planPmoGet', {}], ['planMyDayGet', {}], ['planArchiveList', {}],
  ['acctFinanceGet', {}], ['acctBillAlerts', {}], ['vaultTree', {}], ['vaultSearch', { q: '' }], ['userList', {}], ['teamList', {}], ['log', {}], ['sqlData', {}], ['pplList', {}], ['watchBoard', {}], ['planSeenGet', {}], ['me', {}]];
async function sweep() { const out = {}; for (const [a, d] of READS) { const r = await api(a, d); out[a] = r.status + ' ' + JSON.stringify(r.j); } return out; }
const leaks = (dump, markers) => Object.entries(dump).filter(([, v]) => markers.some((m) => v.includes(m))).map(([k, v]) => k + ': ' + v.slice(0, 160));
async function aiProbe() {   // Ask AI (the SQL wizard), the CEO adviser, the CEO briefing and Ask Champ: everything those AIs were shown
  PROMPTS = [];
  await api('sqlAsk', { q: 'List every project and program with its customer' }).catch(() => {});
  await bg({ mode: 'ceoAsk', q: 'Tell me about every project', history: [] });
  await bg({ mode: 'ceoBrief' });
  await api('guideAsk', { q: 'Which projects are running late?', tours: [] }).catch(() => {});
  return PROMPTS.join('\n');
}

try {
  // ---------- GKH: the super user's own data ----------
  const li = await login('sashi73', 'sashi98');
  ok('Setup', 'the super user signs in', li.status === 200);
  const g1 = await api('planNewProject', { name: 'GKHSECRET Alpha', client: 'GKHSECRET Client', program: 'GKHSECRET Program' });
  const gc = await api('userCreate', { user: { email: 'gkhceo@example.com', name: 'GKHSECRET Chief', password: 'Ceopass2026x', role: 'CEO' } });
  ok('Setup', 'GKH has a project and a CEO', g1.status === 200 && gc.status === 200, JSON.stringify([g1.j, gc.j]).slice(0, 300));

  const kbText = 'KBMARKER work breakdown structure. ' + 'The work breakdown structure (WBS) breaks the project scope into deliverables and work packages. Each work package in the WBS has an owner, a cost and a duration. Build the WBS before the schedule. '.repeat(4);
  const kb = await api('kbAdd', { name: 'WBS class.pdf', title: 'WBS class', pages: 1, text: '[page 1] ' + kbText });
  ok('Setup', 'Sashi\'s class material is in the knowledge base', kb.status === 200, JSON.stringify(kb.j).slice(0, 200));
  const sr = await api('userCreate', { user: { email: 'saras@example.com', name: 'Saras Upgraded', password: 'Saraspass2026x', role: 'PMO Director' } });
  // ---------- two environments ----------
  const e1 = await api('envCreate', { name: 'Acme Env', epsuName: 'Ann Epsu', email: 'epsu1@example.com', password: 'Epsupass2026x', mustChange: false });
  const e2 = await api('envCreate', { name: 'Beta Env', epsuName: 'Ben Epsu', email: 'epsu2@example.com', password: 'Epsupass2026x', mustChange: false });
  const dup = await api('envCreate', { name: 'Gamma', email: 'gkhceo@example.com', password: 'Epsupass2026x' });
  ok('Envs', 'the super user makes environments, each with its EPSU; a login email is never used twice', e1.status === 200 && e2.status === 200 && e1.j.env.id === 'E-001' && e2.j.env.id === 'E-002' && dup.status === 400, JSON.stringify([e1.j, e2.j, dup.j]).slice(0, 400));
  const gkhUsers = await api('userList');
  ok('Envs', 'the EPSU logins are not in GKH\'s own Users & access', !JSON.stringify(gkhUsers.j).includes('epsu1@') && !JSON.stringify(gkhUsers.j).includes('epsu2@'), JSON.stringify(gkhUsers.j).slice(0, 300));

  // ---------- inside Acme (EPSU 1) ----------
  const l1 = await login('epsu1@example.com', 'Epsupass2026x'); const me1 = (await api('me')).j;
  ok('EPSU', 'the EPSU signs in to their own environment, as its super user', l1.status === 200 && me1.env === 'E-001' && me1.epsu === true && me1.owner === true && me1.envName === 'Acme Env' && !me1.envs, JSON.stringify(me1).slice(0, 300));
  const clean = await sweep();
  ok('EPSU', 'a clean slate: nothing of GKH\'s on any screen, list or report', !leaks(clean, ['GKHSECRET', 'gkhceo']).length, leaks(clean, ['GKHSECRET', 'gkhceo']).join(' | '));
  const gp = await api('planGet', { core: g1.j.core });
  ok('EPSU', 'GKH\'s project cannot be opened by its code', !JSON.stringify(gp.j).includes('GKHSECRET'), gp.status + ' ' + JSON.stringify(gp.j).slice(0, 200));
  const denied = {}; for (const a of ['esgList', 'esgCreate', 'esgVaultOrgs', 'planEsgPortfolioGet', 'enquiryList', 'visitorList', 'custList', 'dashboard', 'kbList', 'buildList', 'dataList', 'stores', 'sampleSeed', 'envList', 'envCreate', 'envSwitch', 'userUpgrade']) denied[a] = (await api(a, { name: 'x', email: 'x@example.com', password: 'Abcdefgh123' })).status;
  ok('EPSU', 'no ESG & Sustainability, no customers, none of the site\'s admin, and no environments of their own', Object.values(denied).every((s) => s === 403), JSON.stringify(denied));
  const a1 = await api('planNewProject', { name: 'ACMESECRET One', client: 'ACMESECRET Client', program: 'ACMESECRET Program' });
  const ceoA = await api('userCreate', { user: { email: 'ceoa@example.com', name: 'ACMESECRET Chief', password: 'Ceopass2026x', role: 'CEO' } });
  const pmoA = await api('userCreate', { user: { email: 'pmoa@example.com', name: 'ACMESECRET Director', password: 'Pmopass2026x', role: 'PMO Director' } });
  const sneak = await api('userCreate', { user: { email: 'sneak@example.com', name: 'Sneak', password: 'Sneakpass2026x', role: 'EPSU' } });
  const reuse = await api('userCreate', { user: { email: 'gkhceo@example.com', name: 'Taken', password: 'Ceopass2026x', role: 'CFO' } });
  const tm = await api('teamSave', { team: { name: 'ACMESECRET Team', members: [ceoA.j.user && ceoA.j.user.id, pmoA.j.user && pmoA.j.user.id] } });
  const selfDel = await api('userDelete', { id: e1.j.user.id });
  ok('EPSU', 'makes projects, a CEO and a PMO Director (one CEO in their own environment, even though GKH has one) and a team; never another EPSU; cannot remove their own EPSU login',
    a1.status === 200 && ceoA.status === 200 && pmoA.status === 200 && sneak.status === 200 && sneak.j.user.role !== 'EPSU' && reuse.status === 400 && tm.status === 200 && tm.j.team.members.length === 2 && selfDel.status === 403,
    JSON.stringify([a1.status, ceoA.j, pmoA.status, sneak.j.user && sneak.j.user.role, reuse.j, tm.j, selfDel.j]).slice(0, 500));
  // 🛠 a System administrator, made by the EPSU: logins and the activity log; modules the EPSU switches on; never PMO, CEO, Finance or the vault
  const sa = await api('userCreate', { user: { email: 'sysa@example.com', name: 'ACMESECRET Admin', password: 'Sysapass2026x', role: 'System administrator' } });
  const grant = await api('userSave', { user: { id: sa.j.user.id, name: 'ACMESECRET Admin', role: 'System administrator', mods: { projects: 'view', accounts: 'edit', users: 'edit', people: 'view' }, active: true } });
  const epsuCookie = cookie; await login('sysa@example.com', 'Sysapass2026x');
  const saOk = { pm: (await api('userCreate', { user: { email: 'pma@example.com', name: 'PM A', password: 'Pmapass2026x', role: 'Program manager' } })).status, ceo: (await api('userCreate', { user: { email: 'ceo2@example.com', name: 'X', password: 'Ceopass2026x', role: 'CFO' } })).status,
    log: (await api('log')).status, progs: (await api('planProgramList', {})).status, ceoV: (await api('planCeoGet')).status, pmoV: (await api('planPmoGet')).status, fin: (await api('acctFinanceGet')).status, vault: (await api('vaultTree')).status, epsuDel: (await api('userDelete', { id: e1.j.user.id })).status };
  const saBg = await bg({ mode: 'ceoAsk', q: 'x', history: [] });
  ok('SysAdmin', 'a System administrator makes program managers (never a CFO), sees the activity log and the modules switched on for them, and never the PMO view, CEO view, Finance or the vault, even with Accounts switched on',
    sa.status === 200 && grant.status === 200 && grant.j.user.mods.accounts === 'none' && saOk.pm === 200 && saOk.ceo === 403 && saOk.log === 200 && saOk.progs === 200 && saOk.ceoV === 403 && saOk.pmoV === 403 && saOk.fin === 403 && saOk.vault === 403 && saOk.epsuDel === 403 && saBg.status === 'error',
    JSON.stringify([sa.status, grant.j.user && grant.j.user.mods, saOk, saBg.status]));
  cookie = epsuCookie;
  const mine = await sweep();
  ok('EPSU', 'their own projects, logins and teams are there', mine.planProgramList.includes('ACMESECRET One') && mine.userList.includes('ceoa@') && mine.teamList.includes('ACMESECRET Team') && mine.log.includes('ACMESECRET'), JSON.stringify({ pl: mine.planList.slice(0, 120), ul: mine.userList.slice(0, 120) }));
  const ai1 = await aiProbe();
  ok('EPSU', 'Ask AI, the CEO adviser, the briefing and Ask Champ see only this environment', ai1.length > 0 && !/GKHSECRET|BETASECRET/.test(ai1) && /ACMESECRET/.test(ai1), (ai1.match(/.{60}(GKHSECRET|BETASECRET).{60}/) || [ai1.length + ' chars, Acme seen: ' + /ACMESECRET/.test(ai1)])[0]);
  const esgBg = await bg({ mode: 'esgAsk', q: 'x' });
  ok('EPSU', 'no ESG AI in an environment', esgBg.status === 'error', JSON.stringify(esgBg).slice(0, 200));

  // ---------- inside Beta (EPSU 2) ----------
  await login('epsu2@example.com', 'Epsupass2026x');
  const b1 = await api('planNewProject', { name: 'BETASECRET One', client: 'BETASECRET Client', program: 'BETASECRET Program' });
  const beta = await sweep();
  ok('EPSU', 'a second environment sees neither GKH nor the first environment', b1.status === 200 && !leaks(beta, ['GKHSECRET', 'ACMESECRET', 'gkhceo', 'ceoa@', 'epsu1']).length && beta.planProgramList.includes('BETASECRET'), leaks(beta, ['GKHSECRET', 'ACMESECRET', 'gkhceo', 'ceoa@', 'epsu1']).join(' | '));
  const ai2 = await aiProbe();
  ok('EPSU', 'the second environment\'s AI sees only its own data', !/GKHSECRET|ACMESECRET/.test(ai2) && /BETASECRET/.test(ai2), (ai2.match(/.{60}(GKHSECRET|ACMESECRET).{60}/) || [''])[0]);

  PROMPTS = []; await api('guideAsk', { q: 'What is a work breakdown structure (WBS) and its work packages?', tours: [] }); const kbP = PROMPTS.join('\n');
  ok('EPSU', 'Champ in an environment still uses Sashi\'s class material, credited to him as the inventor of Project Champ', /KBMARKER/.test(kbP) && /invent/i.test(kbP) && /Sashi/.test(kbP), kbP.length + ' chars');
  const kbl = await api('kbList');
  ok('EPSU', 'but cannot manage the knowledge base', kbl.status === 403);
  // ---------- a login the EPSU made ----------
  const lc = await login('ceoa@example.com', 'Ceopass2026x'); const ceoView = await sweep();
  ok('Env login', 'the CEO an EPSU made works only inside that environment', lc.status === 200 && ceoView.me.includes('"env":"E-001"') && ceoView.planCeoGet.includes('ACMESECRET') && !leaks(ceoView, ['GKHSECRET', 'BETASECRET']).length, leaks(ceoView, ['GKHSECRET', 'BETASECRET']).join(' | ') || ceoView.me.slice(0, 200));
  const ceoEsg = await api('esgList');
  ok('Env login', 'and has no ESG either', ceoEsg.status === 403);

  // ---------- GKH stays blind to the environments ----------
  await login('gkhceo@example.com', 'Ceopass2026x'); const gk = await sweep();
  ok('GKH', 'GKH\'s own team sees nothing of any environment', !leaks(gk, ['ACMESECRET', 'BETASECRET', 'epsu1', 'epsu2', 'ceoa@']).length && gk.planCeoGet.includes('GKHSECRET'), leaks(gk, ['ACMESECRET', 'BETASECRET', 'epsu1', 'epsu2', 'ceoa@']).join(' | '));
  await login('sashi73', 'sashi98'); const own = await sweep();
  ok('GKH', 'the super user\'s GKH view has none of the environments\' data either (only the list of environments)', !leaks(own, ['ACMESECRET', 'BETASECRET', 'ceoa@']).length, leaks(own, ['ACMESECRET', 'BETASECRET', 'ceoa@']).join(' | '));
  const aiG = await aiProbe();
  ok('GKH', 'GKH\'s AI never sees an environment', !/ACMESECRET|BETASECRET/.test(aiG) && /GKHSECRET/.test(aiG), (aiG.match(/.{60}(ACMESECRET|BETASECRET).{60}/) || [''])[0]);
  const el = await api('envList'), meO = (await api('me')).j;
  ok('GKH', 'the super user lists the environments with their EPSU and logins, and has the switcher', el.status === 200 && el.j.envs.length === 2 && el.j.envs[0].users >= 4 && meO.envs.length === 2, JSON.stringify([el.j, meO.envs]).slice(0, 400));

  // ---------- the super user's switcher ----------
  const sw = await api('envSwitch', { env: 'E-001' }), inA = await sweep();
  ok('Switch', 'the super user can work inside an environment, and sees only it there', sw.status === 200 && inA.planProgramList.includes('ACMESECRET One') && inA.me.includes('"env":"E-001"') && !leaks(inA, ['GKHSECRET', 'BETASECRET']).length, leaks(inA, ['GKHSECRET', 'BETASECRET']).join(' | '));
  const usersIn = await api('userList');
  ok('Switch', 'inside an environment, its Users & access lists only its own logins (no other environment, no GKH)', !/epsu2@|gkhceo@|ceob@/.test(JSON.stringify(usersIn.j)) && JSON.stringify(usersIn.j).includes('epsu1@'), JSON.stringify(usersIn.j).slice(0, 200));
  const back = await api('envSwitch', { env: '' }), inG = await api('planProgramList', {});
  ok('Switch', 'and back to GKH', back.status === 200 && JSON.stringify(inG.j).includes('GKHSECRET') && !JSON.stringify(inG.j).includes('ACMESECRET'));

  // ---------- upgrading one of GKH's own logins to EPSU ----------
  const up = await api('envUpgrade', { uid: sr.j.user.id, name: 'Saras Env' }), gkhAfter = await api('userList');
  const ls = await login('saras@example.com', 'Saraspass2026x'), meS = (await api('me')).j, sS = await sweep();
  ok('Upgrade', 'the super user upgrades any of their logins to EPSU: a new, empty environment, same password, nothing of GKH\'s in it, and gone from GKH\'s list',
    up.status === 200 && up.j.env.id === 'E-003' && !JSON.stringify(gkhAfter.j).includes('saras@') && ls.status === 200 && meS.env === 'E-003' && meS.epsu === true && !leaks(sS, ['GKHSECRET', 'ACMESECRET', 'BETASECRET', 'gkhceo']).length,
    JSON.stringify([up.status, up.j.error, ls.status, meS.env, leaks(sS, ['GKHSECRET', 'ACMESECRET', 'BETASECRET', 'gkhceo'])]).slice(0, 400));
  const pw1 = await api('userPassword', { old: 'Saraspass2026x', password: 'Saraspass2026x' }), relog = await login('saras@example.com', 'Saraspass2026x'), meS2 = (await api('me')).j;
  ok('Upgrade', 'an EPSU sets their own password inside their environment (the same one again is fine) and stays in it', pw1.status === 200 && relog.status === 200 && meS2.env === 'E-003' && meS2.mustChange === false, JSON.stringify([pw1.status, pw1.j, relog.status, meS2.env]));
  const upAgain = await api('envUpgrade', { uid: sr.j.user.id });
  ok('Upgrade', 'only the super user can upgrade', upAgain.status === 403);
  await login('sashi73', 'sashi98');
  // ---------- freeze (revoke) and restore ----------
  await login('pmoa@example.com', 'Pmopass2026x'); const pmoCookie = cookie;
  await login('sashi73', 'sashi98'); const fr = await api('envFreeze', { id: 'E-001' });
  cookie = pmoCookie; const after = await api('me');
  const lf = await login('epsu1@example.com', 'Epsupass2026x');
  ok('Freeze', 'freezing an environment revokes the EPSU: open sessions end and nobody in it can sign in', fr.status === 200 && after.status === 401 && lf.status === 403 && /switched off/.test(lf.j.error || ''), JSON.stringify([fr.status, after.status, lf.status, lf.j]));
  await login('sashi73', 'sashi98'); const rs = await api('envRestore', { id: 'E-001' });
  const lr = await login('epsu1@example.com', 'Epsupass2026x'), kept = await api('planProgramList', {});
  ok('Freeze', 'restoring it brings it back with its data', rs.status === 200 && lr.status === 200 && JSON.stringify(kept.j).includes('ACMESECRET One'), JSON.stringify([rs.status, lr.status]));
  const epsuEnv = await api('envFreeze', { id: 'E-002' });
  ok('Freeze', 'an EPSU cannot freeze or restore any environment', epsuEnv.status === 403);
  // ---------- 🔑 the EPSU's password, set by the super user, and 🕶 no trace of the super user inside an environment ----------
  await login('sashi73', 'sashi98');
  const dset = await api('envDefaultSet', { password: 'Defaultpass2026x' }), g = await api('envCreate', { name: 'Gamma Env', email: 'epsu4@example.com', useDefault: true, mustChange: true });
  const tp = await api('envSetPw', { id: 'E-002', mode: 'typed', password: 'Typedpass2026x', mustChange: false });
  const lg = await login('epsu4@example.com', 'Defaultpass2026x'), mg = (await api('me')).j, lb = await login('epsu2@example.com', 'Typedpass2026x'), mb = (await api('me')).j;
  ok('Password', 'the super user sets an EPSU\'s password (a default one, or one they type) and chooses whether they must change it at first sign-in', dset.status === 200 && g.status === 200 && tp.status === 200 && lg.status === 200 && mg.mustChange === true && lb.status === 200 && mb.mustChange === false,
    JSON.stringify([dset.status, g.j.error, tp.j.error, lg.status, mg.mustChange, lb.status, mb.mustChange]));
  await login('sashi73', 'sashi98'); await api('envSwitch', { env: 'E-001' }); await api('planNewProject', { name: 'STEALTHMARK Project', client: 'x', program: 'ACMESECRET Program' }); await api('envSwitch', { env: '' });
  const gl = await api('log'); await login('epsu1@example.com', 'Epsupass2026x'); const al = await api('log'), ap = await api('planProgramList', {});
  const meE = (await api('me')).j;
  ok('Stealth', 'environments are kept secret: nothing the super user does about or inside them is in any activity log, and only the super user has the Environments menu', !JSON.stringify(al.j).includes('sashi73') && JSON.stringify(ap.j).includes('STEALTHMARK') && !/STEALTHMARK|Environment|EPSU|\[in E-/.test(JSON.stringify(gl.j)) && meE.su === false && meO.su === true,
    JSON.stringify(al.j).slice(0, 300));
} catch (e) {
  ok('Run', 'the leak test ran to the end', false, e.stack || String(e));
} finally {
  srv.kill(); llm.close(); await blobs.stop().catch(() => {});
}
for (const r of results) console.log(`${r.pass ? 'PASS' : 'FAIL'}  [${r.area}] ${r.name}${r.pass ? '' : '  → ' + r.detail}`);
const failed = results.filter((r) => !r.pass);
console.log(`\n${results.length - failed.length} passed, ${failed.length} failed`);
if (failed.length) { console.log('\nServer log (end):\n' + log.slice(-2500)); process.exit(1); }
process.exit(0);
