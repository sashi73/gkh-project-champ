import { langCtx } from '../lib/ai.mjs';
import { runIn, runQuiet } from '../lib/envctx.mjs';
// MBS Console: "✨ Ask AI to build the plan", and (v38) "✨ Fit to finish-by". A Netlify background function (name ends in -background):
// the browser gets an immediate 202, the AI can take up to a couple of minutes, and the result is saved in Blobs
// as aiplan:<id>; the console asks for it with the "planAiStatus" action until it is ready.
import * as A from '../lib/admin-lib.mjs';
import * as kv from '../lib/kv.mjs';
import { buildAiPlan, fitPlanAi, charterEnhance, costEstimate } from '../lib/plan.mjs';
import * as INTEL from '../lib/plan-intel.mjs';
import * as SWMS from '../lib/swms.mjs';
import * as COMMS from '../lib/comms.mjs';
import * as REPORTS from '../lib/reports.mjs';
import * as U from '../lib/users.mjs';
import * as SUB from '../lib/subbies.mjs';
import * as PPL from '../lib/people.mjs';
import * as BOM from '../lib/bom.mjs';
import * as PLANDOC from '../lib/plandoc.mjs';
import * as DOCI from '../lib/docingest.mjs';

const ok = () => new Response('', { status: 202 });
export default async (req) => {
  const lg = String(req.headers.get('x-champ-lang') || '').slice(0, 5).toLowerCase();   // 🌐 the console language: the AI writes in it
  // 🏢 the job runs in the environment of whoever asked (envctx.mjs): it reads and writes that environment's data only
  let envId = '', su = false; try { await A.ensureSecret(); const ses = A.readSession(req); envId = ses ? await U.envFor(ses) : ''; su = !!(ses && !ses.uid && envId); } catch (e) { console.log('environment check failed: ' + e.message); }
  return runQuiet(su, () => runIn(envId, () => langCtx.run(/^[a-z]{2}$/.test(lg) ? lg : 'en', () => run(req))));
};
async function run(req) {
  let id = '';
  try {
    if (req.method !== 'POST' || req.headers.get('x-mbs-admin') !== '1') return new Response('', { status: 403 });
    await A.ensureSecret();
    if (req.headers.get('x-champ-cron')) {   // 🩺 the morning watch (from champ-watch): every project checked, Champ's view of the ones that need it
      const { sydToday } = await import('../lib/ai.mjs'), t = sydToday(), y = new Date(Date.parse(t) - 864e5).toISOString().slice(0, 10);
      if (!A.cronOk(req, [t, y])) return new Response('', { status: 403 });
      const cb = await req.clone().json().catch(() => ({}));
      if (cb.mode === 'agentsCron' || cb.mode === 'agentRun') {   // 🤖 the in-Champ agents (champ-agents every hour, or Run now in the Agent console)
        const AJ = await import('../lib/agent-jobs.mjs'), r = cb.mode === 'agentRun' ? { [cb.agent]: await AJ.runOne(String(cb.agent || '')) } : await AJ.runDue();
        console.log('Agents: ' + JSON.stringify(Object.keys(r)));
        if (cb.mode === 'agentsCron' && !r.muffy) await AJ.muffyHourly().catch((e) => console.log('muffy hourly: ' + e.message));   // 🐶 the inbox and the next few emails, each hour Muffy is on
        return ok();
      }
      const W = await import('../lib/watch.mjs'), r = await W.sweep({ ai: true });
      await kv.set('watch:run', { at: Date.now(), by: 'schedule', briefs: r.briefs, counts: r.counts, alerts: (r.alerts || []).length }).catch(() => {});
      for (const e of (await U.envList().catch(() => [])).filter((x) => !x.frozen)) {   // 🏢 each environment's projects, in that environment only
        await runIn(e.id, async () => { const re = await W.sweep({ ai: true }).catch((x) => ({ error: x.message })); await kv.set('watch:run', { at: Date.now(), by: 'schedule', briefs: re.briefs, counts: re.counts, alerts: (re.alerts || []).length }).catch(() => {}); });
      }
      return ok();
    }
    const session = A.readSession(req);
    if (!session) return new Response('', { status: 401 });
    const ctx = await U.context(session, '', (pid, u) => (u && u.kind === 'email' ? true : u && u.kind === 'google' ? !!String(process.env.GOOGLE_CLIENT_ID || '').trim() : u && u.kind === 'subbie' ? SUB.canLogin(u.subId) : PPL.canLogin(pid)));   // v86: Users & access
    if (!ctx) return new Response('', { status: 401 });
    let body = {};
    try { body = await req.json(); } catch { return new Response('', { status: 400 }); }
    id = String(body.id || '').replace(/[^a-z0-9]/gi, '').slice(0, 40);
    if (id.length < 12) return new Response('', { status: 400 });
    const refuse = async (why) => { await kv.set('aiplan:' + id, { status: 'error', error: why, at: Date.now() }).catch(() => {}); return new Response('', { status: 403 }); };   // the browser polls: tell it why
    if (!U.allowsBg(ctx, body.mode)) return refuse('This login cannot change this project.');
    if (ctx.env && /^(esg|sv|pesg)/i.test(String(body.mode || ''))) return refuse('ESG & Sustainability is not part of this environment.');   // 🏢
    if (ctx.role === 'System administrator' && /^(ceo|pmo|fin|acct)/i.test(String(body.mode || ''))) return refuse('The CEO and PMO views are not open to a System administrator.');   // 🛠
    // 💰 AI work that reads or writes money (costing, BOM, reports, the project plan document, change impacts, the watch, document reviews, the CEO's briefing):
    //    not for a login without money (contractors, project personnel ...)
    if (!U.seesMoney(ctx) && ['bom', 'cost', 'report', 'plandoc', 'charter', 'cr', 'fit', 'watch', 'watchAll', 'docAnalyse', 'docReview', 'ceoBrief', 'ceoAsk', 'vaultRedact', 'lessonsReport', 'lessonsSuggest'].includes(body.mode)) { await kv.set('aiplan:' + id, { status: 'error', error: 'Cost and billing work is only for the project manager and the finance team.', at: Date.now() }); return ok(); }
    if (body.mode === 'svBill') {   // 🗄 the Sustainability vault: any utility or fuel bill (its text, read or OCR'd in the browser), spread over its months (nothing saved until the user adds it)
      await kv.set('aiplan:' + id, { status: 'working', at: Date.now() });
      const VA = await import('../lib/esg-vault.mjs'), r = await VA.readAnyBill(body.text, String(body.file || '').slice(0, 120), body.key ? String(body.key).slice(0, 80) : '').catch((e) => ({ error: e.message }));
      await kv.set('aiplan:' + id, { esg: r.error ? null : r, error: r.error, status: r.error ? 'error' : 'done', at: Date.now() });
      return ok();
    }
    if (body.mode === 'esgAnnual') {   // 📄 ESG: read an annual or sustainability report (nothing is saved until the user takes it, and figures from another year need a signature)
      await kv.set('aiplan:' + id, { status: 'working', at: Date.now() });
      const E = await import('../lib/esg.mjs'), r = await E.readAnnual(String(body.text || '').slice(0, 2000000), String(body.file || '').slice(0, 120), `Admin (${session.u})`).catch((e) => ({ error: e.message }));
      await kv.set('aiplan:' + id, { esg: r.error ? null : r, error: r.error, status: r.error ? 'error' : 'done', at: Date.now() });
      if (!r.error) await A.audit(session.u, `ESG: read an annual report, ${r.file} (${r.year || 'year unclear'}, ${r.tokens} tokens)`).catch(() => {});
      return ok();
    }
    if (body.mode === 'esgBill' || body.mode === 'esgMap') {   // 🌿 ESG: read an electricity bill, or map a spreadsheet's columns onto the ESG fields (anyone signed in; nothing is saved until the user applies it)
      await kv.set('aiplan:' + id, { status: 'working', at: Date.now() });
      const E = await import('../lib/esg.mjs');
      const r = body.mode === 'esgBill' ? await E.readBill(body.text, String(body.file || '').slice(0, 120), `Admin (${session.u})`).catch((e) => ({ error: e.message })) : await E.mapColumns(body.head, body.rows, `Admin (${session.u})`).catch((e) => ({ error: e.message }));
      await kv.set('aiplan:' + id, { esg: r.error ? null : r, error: r.error, status: r.error ? 'error' : 'done', at: Date.now() });
      return ok();
    }
    if (body.mode === 'svaultExplain') {   // ❓ Champ explains a tab of the Sustainability vault's monthly data (nothing saved)
      await kv.set('aiplan:' + id, { status: 'working', at: Date.now() });
      const E = await import('../lib/esg.mjs'), r = await E.explainTab(body.tab, String(body.q || ''), `Admin (${session.u})`).catch((e) => ({ error: e.message }));
      await kv.set('aiplan:' + id, { esg: r.error ? null : r, error: r.error, status: r.error ? 'error' : 'done', at: Date.now() });
      if (!r.error) await A.audit(session.u, `ESG vault: Champ explained a tab (${r.tokens} tokens)`).catch(() => {});
      return ok();
    }
    if (body.mode === 'esgMatFill') {   // ✨ the details of material topics (nothing saved until the user takes them)
      await kv.set('aiplan:' + id, { status: 'working', at: Date.now() });
      const E = await import('../lib/esg.mjs'), r = await E.matFill(String(body.esg || '').slice(0, 24), body.keys, `Admin (${session.u})`).catch((e) => ({ error: e.message }));
      await kv.set('aiplan:' + id, { esg: r.error ? null : r, error: r.error, status: r.error ? 'error' : 'done', at: Date.now() });
      if (!r.error) await A.audit(session.u, `ESG: AI filled material topic details (${Object.keys(r.topics).length} topics, ${r.tokens} tokens)`).catch(() => {});
      return ok();
    }
    if (body.mode === 'esgBenchRead') {   // 📚 a published report read and scored for the benchmark library (scores and short notes only)
      if (!session || session.uid || ctx.env) return refuse('Only GKH\'s super user adds benchmark reports.');
      await kv.set('aiplan:' + id, { status: 'working', at: Date.now() });
      const E = await import('../lib/esg.mjs'), r = await E.benchRead(String(body.bid || ''), String(body.text || ''), String(body.file || ''), session.u, { own: !!body.own, r2: String(body.r2 || ''), size: Number(body.size) || 0 }).catch((e) => ({ error: e.message }));
      await kv.set('aiplan:' + id, { esg: r.error ? null : r, error: r.error, status: r.error ? 'error' : 'done', at: Date.now() });
      if (!r.error) await A.audit(session.u, 'Benchmark report scored: ' + ((r.report || {}).company || '') + ' (' + ((r.report || {}).total || 0) + '/100)').catch(() => {});
      return ok();
    }
    if (body.mode === 'esgLearnStep') {   // 🧠 turn the latest 👍 / 👎 reasons into rules now, without waiting for the next report
      await kv.set('aiplan:' + id, { status: 'working', at: Date.now() });
      const E = await import('../lib/esg.mjs'), r = await E.learnStep([]).catch((e) => ({ error: e.message }));
      await kv.set('aiplan:' + id, { esg: r.error ? null : r, error: r.error, status: r.error ? 'error' : 'done', at: Date.now() });
      return ok();
    }
    if (body.mode === 'esgGovFill') {   // ⚖️ the governance code register drafted from the report's data (nothing saved until the user takes it)
      await kv.set('aiplan:' + id, { status: 'working', at: Date.now() });
      const E = await import('../lib/esg.mjs'), r = await E.govFill(String(body.esg || '').slice(0, 24), body.keys || null, `Admin (${session.u})`).catch((e) => ({ error: e.message }));
      await kv.set('aiplan:' + id, { esg: r.error ? null : r, error: r.error, status: r.error ? 'error' : 'done', at: Date.now() });
      if (!r.error) await A.audit(session.u, `ESG: AI drafted the ${r.code} register (${Object.keys(r.themes).length} themes, ${r.tokens} tokens)`).catch(() => {});
      return ok();
    }
    if (body.mode === 'esgPolicyAmend') {   // ✨ the policy amended with the review's ticked gaps, as a new draft version
      await kv.set('aiplan:' + id, { status: 'working', at: Date.now() });
      const E = await import('../lib/esg.mjs'), PL = await import('../lib/policies.mjs'), e = await E.get(String(body.esg || '').slice(0, 24));
      const r = !e ? { error: 'This reporting entity was not found' } : await PL.amend(e, E.factsOf(e), { pid: String(body.pid || ''), gaps: body.gaps, by: `Admin (${session.u})` }).catch((err) => ({ error: err.message }));
      await kv.set('aiplan:' + id, { esg: r.error ? null : { policy: { id: r.policy.id, version: r.policy.version, title: r.policy.title }, changes: r.changes }, error: r.error, status: r.error ? 'error' : 'done', at: Date.now() });
      if (!r.error) await A.audit(session.u, `ESG: AI amended the ${r.policy.title} from its review: v${r.policy.version} draft, ${r.changes.length} change(s)`).catch(() => {});
      return ok();
    }
    if (body.mode === 'esgPolicyReview') {   // 🔎 a policy (uploaded or Champ's) reviewed against good practice; the text is not changed
      await kv.set('aiplan:' + id, { status: 'working', at: Date.now() });
      const E = await import('../lib/esg.mjs'), PL = await import('../lib/policies.mjs'), C = await import('../lib/countries.mjs'), e = await E.get(String(body.esg || '').slice(0, 24));
      const r = !e ? { error: 'This reporting entity was not found' } : await PL.review(e, E.factsOf(e), { pid: String(body.pid || ''), iso: ((C.countryOf((e.org || {}).country) || [])[1]) || '', by: `Admin (${session.u})` }).catch((err) => ({ error: err.message }));
      await kv.set('aiplan:' + id, { esg: r.error ? null : r, error: r.error, status: r.error ? 'error' : 'done', at: Date.now() });
      if (!r.error) await A.audit(session.u, `ESG: AI reviewed the ${r.policy.title} v${r.policy.version}: ${r.review.score}/100 (${r.review.tokens} tokens)`).catch(() => {});
      return ok();
    }
    if (body.mode === 'esgPolicyWrite') {   // 📜 one governance policy written for the organisation (kept as a draft, versioned)
      await kv.set('aiplan:' + id, { status: 'working', at: Date.now() });
      const E = await import('../lib/esg.mjs'), PL = await import('../lib/policies.mjs'), C = await import('../lib/countries.mjs'), e = await E.get(String(body.esg || '').slice(0, 24));
      const r = !e ? { error: 'This reporting entity was not found' } : await PL.write(e, E.factsOf(e), { type: String(body.type || ''), lang: String(body.lang || 'en'), iso: ((C.countryOf((e.org || {}).country) || [])[1]) || '', by: `Admin (${session.u})` }).catch((err) => ({ error: err.message }));
      await kv.set('aiplan:' + id, { esg: r.error ? null : { policy: r.policy }, error: r.error, status: r.error ? 'error' : 'done', at: Date.now() });
      if (!r.error) await A.audit(session.u, `ESG: AI wrote the ${r.policy.title} v${r.policy.version} (${r.tokens} tokens)`).catch(() => {});
      return ok();
    }
    if (body.mode === 'esgLawMap') {   // ⚖ the legal register: laws for the countries outside Champ's library, and how each topic applies (marked for legal review)
      await kv.set('aiplan:' + id, { status: 'working', at: Date.now() });
      const E = await import('../lib/esg.mjs'), LR = await import('../lib/lawreg.mjs'), AI = await import('../lib/ai.mjs'), e = await E.get(String(body.esg || '').slice(0, 24));
      const r = !e ? { error: 'This reporting entity was not found' } : await LR.aiMap(e, E.factsOf(e), `Admin (${session.u})`, { llmJson: AI.llmJson, usage: AI.usage, checkLimit: AI.checkLimit, llmSetup: AI.llmSetup, kv }).catch((err) => ({ error: err.message }));
      await kv.set('aiplan:' + id, { esg: r.error ? null : { lawai: r.lawai }, error: r.error, status: r.error ? 'error' : 'done', at: Date.now() });
      if (!r.error) await A.audit(session.u, `ESG: AI mapped the legal register (${r.tokens} tokens)`).catch(() => {});
      return ok();
    }
    if (body.mode === 'esgPack') {   // 📦 the auditor's evidence pack: one ZIP of data, workings, audit trail, sign-off, reports and vault files
      await kv.set('aiplan:' + id, { status: 'working', at: Date.now() });
      const P = await import('../lib/assurance.mjs'), r = await P.build(String(body.eid || ''), `Admin (${session.u})`).catch((e) => ({ error: e.message }));
      await kv.set('aiplan:' + id, { esg: r.error ? null : r, error: r.error, status: r.error ? 'error' : 'done', at: Date.now() });
      return ok();
    }
    if (body.mode === 'evalRun') {   // 🧪 run the evals now (the owner only; about 2 to 6 minutes)
      if (!ctx.owner) return refuse('Only the super user can run the evals.');
      await kv.set('aiplan:' + id, { status: 'working', at: Date.now() });
      const V = await import('../lib/evals.mjs'), r = await V.runAll({ by: `Admin (${session.u})` }).catch((e) => ({ error: e.message }));
      await kv.set('aiplan:' + id, { esg: r.error ? null : { scores: r.scores, at: r.at }, error: r.error, status: r.error ? 'error' : 'done', at: Date.now() });
      return ok();
    }
    if (/^crm[A-Z]/.test(String(body.mode || ''))) {   // 🐶 CRM and Muffy (the owner only): find decision-makers, redraft, send after checking, read the inbox
      if (!ctx.owner) return refuse('Only the super user can use the CRM.');
      const t0crm = Date.now(); await kv.set('aiplan:' + id, { status: 'working', at: Date.now() });
      if (body.mode === 'crmTgtSize') { const T = await import('../lib/targets.mjs'), r = await T.sizeBatch(body.ids, { budgetMs: 12 * 60e3 }).catch((e) => ({ error: e.message }));   // 🎯 size the chosen listed companies
        await kv.set('aiplan:' + id, { esg: r.error ? null : r, error: r.error, status: r.error ? 'error' : 'done', at: Date.now() }); return ok(); }
      const C = await import('../lib/crm.mjs'), cid = String(body.cid || '').replace(/[^A-Z0-9]/g, '').slice(0, 24), who = `Admin (${session.u})`;
      const r = await (body.mode === 'crmFind' ? C.find({ by: who }) : body.mode === 'crmSync' ? C.sync() : body.mode === 'crmDraft' ? C.redraft(cid, body.f || {}) : body.mode === 'crmGap' ? C.gapFor(cid) : body.mode === 'crmSend' ? C.send(cid, body.f || {}, who) : body.mode === 'crmQueue' ? C.queue({ budgetMs: 13 * 60e3, now: true }) : body.mode === 'crmAddLi' ? C.addFromLinkedIn(String(body.url || '').slice(0, 300), who) : body.mode === 'crmRead' ? C.readFor(cid) : body.mode === 'crmEmail' ? C.lookupEmail(cid) : body.mode === 'crmMonid' ? C.monidTest() : Promise.resolve({ error: 'Unknown CRM job' })).catch((e) => ({ error: e.message }));
      await kv.set('aiplan:' + id, { esg: r.error ? null : r, error: r.error, status: r.error ? 'error' : 'done', at: Date.now() });
      if (body.mode === 'crmFind' && !r.error) await C.queue({ budgetMs: 13 * 60e3 - (Date.now() - t0crm) }).catch((e) => console.log('crm queue: ' + e.message));   // then their emails, while the page shows who was found
      if (!r.error && (body.mode === 'crmSend' || body.mode === 'crmFind')) await A.audit(session.u, body.mode === 'crmSend' ? 'CRM: outreach email sent to ' + ((r.contact || {}).name || 'a contact') : 'CRM: Muffy found ' + r.added + ' decision-makers').catch(() => {});
      return ok();
    }
    if (body.mode === 'esgClimRO') {   // ✨ climate risks and opportunities from the organisation's data (the person takes them or not)
      await kv.set('aiplan:' + id, { status: 'working', at: Date.now() });
      const E = await import('../lib/esg.mjs'), r = await E.climateRO(String(body.esg || '').slice(0, 24), `Admin (${session.u})`).catch((e) => ({ error: e.message }));
      await kv.set('aiplan:' + id, { esg: r.error ? null : r, error: r.error, status: r.error ? 'error' : 'done', at: Date.now() });
      if (!r.error) await A.audit(session.u, `ESG: AI wrote climate risks and opportunities (${r.tokens} tokens)`).catch(() => {});
      return ok();
    }
    if (body.mode === 'esgAchWrite') {   // ✨ the AI helps write one achievement's result and story (nothing saved until the user takes it)
      await kv.set('aiplan:' + id, { status: 'working', at: Date.now() });
      const E = await import('../lib/esg.mjs'), r = await E.achWrite(String(body.esg || '').slice(0, 24), body.ach, `Admin (${session.u})`).catch((e) => ({ error: e.message }));
      await kv.set('aiplan:' + id, { esg: r.error ? null : r, error: r.error, status: r.error ? 'error' : 'done', at: Date.now() });
      if (!r.error) await A.audit(session.u, `ESG: AI helped write an achievement (${r.tokens} tokens)`).catch(() => {});
      return ok();
    }
    if (body.mode === 'esgLessonsReport') {   // 📘 the lessons-learned report of an ESG report (4 pages and the video script)
      await kv.set('aiplan:' + id, { status: 'working', at: Date.now() });
      const E = await import('../lib/esg.mjs'), r = await E.lessonsReport(String(body.esg || '').slice(0, 24), `Admin (${session.u})`).catch((e) => ({ error: e.message }));
      await kv.set('aiplan:' + id, { esg: r.error ? null : r, error: r.error, status: r.error ? 'error' : 'done', at: Date.now() });
      if (!r.error) await A.audit(session.u, `ESG: AI wrote the lessons-learned report (${r.tokens} tokens)`).catch(() => {});
      return ok();
    }
    if (body.mode === 'esgAsk' || body.mode === 'esgSuggest') {   // ✨ ESG Ask AI: a question about the report or ESG, or suggestions for stakeholders, the RAID log or carbon pricing (nothing saved until the user picks)
      await kv.set('aiplan:' + id, { status: 'working', at: Date.now() });
      const E = await import('../lib/esg.mjs'), eid = String(body.esg || '').slice(0, 24);
      const r = body.mode === 'esgAsk' ? await E.ask(eid, body.q, body.hist, `Admin (${session.u})`, { tab: !!body.tab }).catch((e) => ({ error: e.message })) : await E.suggest(eid, String(body.what || ''), `Admin (${session.u})`).catch((e) => ({ error: e.message }));
      await kv.set('aiplan:' + id, { esg: r.error ? null : r, error: r.error, status: r.error ? 'error' : 'done', at: Date.now() });
      if (!r.error) await A.audit(session.u, body.mode === 'esgAsk' ? `ESG: asked AI (${r.tokens} tokens)` : `ESG: AI suggestions for ${body.what} (${r.tokens} tokens)`).catch(() => {});
      return ok();
    }
    if (body.mode === 'esgSentenceFix') {   // ✨ the review desk: one flagged sentence rewritten from the data
      await kv.set('aiplan:' + id, { status: 'working', at: Date.now() });
      const E = await import('../lib/esg.mjs'), r = await E.sentenceFix(String(body.esg || '').slice(0, 24), body.item || {}).catch((e) => ({ error: e.message }));
      await kv.set('aiplan:' + id, { esg: r.error ? null : r, error: r.error, status: r.error ? 'error' : 'done', at: Date.now() }); return ok();
    }
    if (body.mode === 'esgDoc' || body.mode === 'esgInsight') {   // 🌿 ESG: the Sustainability Statement or ESG Report narrative, or a pillar's recommendations (anyone signed in; not tied to a project)
      await kv.set('aiplan:' + id, { status: 'working', at: Date.now() });
      const E = await import('../lib/esg.mjs'), eid = String(body.esg || '').slice(0, 24);
      const r = body.mode === 'esgDoc' ? await E.writeDoc(eid, body.kind, String(body.lang || '').slice(0, 5), `Admin (${session.u})`).catch((e) => ({ error: e.message })) : await E.insight(eid, String(body.pillar || ''), `Admin (${session.u})`).catch((e) => ({ error: e.message }));
      await kv.set('aiplan:' + id, { esg: r.error ? null : r, error: r.error, status: r.error ? 'error' : 'done', at: Date.now() });
      if (!r.error) await A.audit(session.u, body.mode === 'esgDoc' ? `ESG: ${r.kind === 'report' ? 'ESG report' : 'sustainability statement'} narrative v${r.ver} written by AI (${r.tokens} tokens)` : `ESG: AI recommendations (${body.pillar})`);
      return ok();
    }
    if (ctx.scope && !(body.mode === 'docIngest' && !body.core && ctx.pgm) && !ctx.scope.includes(String(body.core || ''))) return refuse('This login can only work on the projects it was given.');   // a program or project manager reads a document for a NEW project (no code yet)   // v91: a sub-contractor: their own project only
    await kv.set('aiplan:' + id, { status: 'working', at: Date.now() });
    if (body.mode === 'docIngest') {   // 📄 read a project document (RAG) to fill in a new project
      const r = await DOCI.ingest({ sid: body.sid, lang: String(body.lang || '').slice(0, 5), who: session.u }, `Admin (${session.u})`);
      await kv.set('aiplan:' + id, { ingest: r.error ? null : r, error: r.error, status: r.error ? 'error' : 'done', at: Date.now() });
      if (!r.error) await A.audit(session.u, `AI read the project document "${String(r.doc.name).slice(0, 60)}" (${r.doc.used} of ${r.doc.chunks} chunks, ${r.tokens || 0} tokens)`);
      return ok();
    }
    if (body.mode === 'ceoBrief') {   // 🎙 Champ's CEO briefing: the CEO, the CFO, the super user, directors and managers
      if (ctx.scope || !(ctx.owner || ['CEO', 'CFO', 'PMO Director'].includes(ctx.role))) { await kv.set('aiplan:' + id, { status: 'error', error: 'The briefing is for the CEO.', at: Date.now() }); return ok(); }
      const CEO = await import('../lib/ceo.mjs'), { sydToday } = await import('../lib/ai.mjs');
      const r = await CEO.brief(sydToday(), ctx.name || session.u).catch((e) => ({ error: e.message }));
      await kv.set('aiplan:' + id, { brief: r.brief || null, error: r.error, status: r.error ? 'error' : 'done', at: Date.now() });
      if (!r.error) await A.audit(session.u, `Champ wrote the CEO briefing (${r.brief.verdict}, ${r.brief.tokens || 0} tokens)`);
      return ok();
    }
    if (body.mode === 'vaultRedact') {   // 🖍 the AI pass on the team's redacted copy of a file just put in the Finance vault
      const V = await import('../lib/vault.mjs'), r = await V.refine(String(body.core || '').slice(0, 40), String(body.file || '').slice(0, 24)).catch((e) => ({ error: e.message }));
      await kv.set('aiplan:' + id, { status: r.error ? 'error' : 'done', error: r.error, count: r.count || 0, at: Date.now() });
      return ok();
    }
    if (body.mode === 'ceoAsk') {   // 🧭 Ask Champ on the CEO view: the strategy adviser
      if (ctx.scope || !(ctx.owner || ['CEO', 'CFO', 'PMO Director'].includes(ctx.role))) { await kv.set('aiplan:' + id, { status: 'error', error: 'The strategy adviser is for the CEO.', at: Date.now() }); return ok(); }
      const CEO = await import('../lib/ceo.mjs'), { sydToday } = await import('../lib/ai.mjs');
      const r = await CEO.ask(sydToday(), String(body.q || '').slice(0, 600), body.history).catch((e) => ({ error: e.message }));
      await kv.set('aiplan:' + id, { answer: r.answer || null, error: r.error, status: r.error ? 'error' : 'done', at: Date.now() });
      return ok();
    }
    if (body.mode === 'swms') {   // v57: 🦺 write the SWMS from the project plan
      const r = await SWMS.generate({ core: body.core }, `Admin (${session.u})`);
      await kv.set('aiplan:' + id, { swms: r.swms ? true : false, error: r.error, tokens: r.tokens, cutOff: r.cutOff, status: r.error ? 'error' : 'done', at: Date.now() });
      if (!r.error) await A.audit(session.u, `AI wrote the SWMS for ${String(body.core || '').slice(0, 20)} (${r.tokens || 0} tokens)`);
      return ok();
    }
    if (body.mode === 'report') {   // v62: ✨ the wording of a report, for its audience
      const r = await REPORTS.write({ core: body.core, facts: body.facts }, `Admin (${session.u})`);
      await kv.set('aiplan:' + id, { words: r.error ? null : r, error: r.error, status: r.error ? 'error' : 'done', at: Date.now() });
      return ok();
    }
    if (body.mode === 'meet') {   // v60: 📞 what a meeting transcript means for the plan
      const r = await COMMS.analyse({ core: body.core, id: body.meeting, money: U.seesMoney(ctx) }, `Admin (${session.u})`);
      await kv.set('aiplan:' + id, { analysis: r.error ? null : r, error: r.error, status: r.error ? 'error' : 'done', at: Date.now() });
      if (!r.error) await A.audit(session.u, `AI analysed meeting "${String(r.meeting.title).slice(0, 60)}" on ${String(body.core || '').slice(0, 20)} (${r.tokens || 0} tokens)`);
      return ok();
    }
    if (body.mode === 'plandoc') {   // 📘 the narrative of the Project Management Plan (three parts at once, within the token budget)
      const r = await PLANDOC.write({ core: body.core, budgetFacts: body.budget, lang: String(body.lang || '').slice(0, 5) }, `Admin (${session.u})`);
      await kv.set('aiplan:' + id, { plandoc: r.error ? null : r, error: r.error, status: r.error ? 'error' : 'done', at: Date.now() });
      if (!r.error) await A.audit(session.u, `AI wrote the project management plan for ${String(body.core || '').slice(0, 20)} (${r.tokens || 0} tokens)`);
      return ok();
    }
    if (body.mode === 'raidFind') {   // 🧩 RAID items the AI finds in the project (the project manager picks which go in)
      const RD = await import('../lib/raid.mjs'), core = String(body.core || '').slice(0, 40), r = await RD.find(core, { money: U.seesMoney(ctx) });
      await kv.set('aiplan:' + id, { result: r.error ? null : { items: r.items }, error: r.error, status: r.error ? 'error' : 'done', at: Date.now() });
      if (!r.error) await A.audit(session.u, `AI suggested RAID items for ${core} (${r.tokens || 0} tokens)`);
      return ok();
    }
    if (body.mode === 'p5Fill') {   // 🌿 the P5 impact analysis: reasons and actions for the blank elements (nothing saved: the browser fills them in)
      await kv.set('aiplan:' + id, { status: 'working', at: Date.now() });
      const PE = await import('../lib/pesg.mjs'), core = String(body.core || '').slice(0, 40), lang = String(req.headers.get('x-champ-lang') || 'en').slice(0, 5);
      const r = await PE.p5Fill(core, body.esg, lang).catch((e) => ({ error: e.message }));
      await kv.set('aiplan:' + id, { result: r.error ? null : r, error: r.error, status: r.error ? 'error' : 'done', at: Date.now() });
      if (!r.error) await A.audit(session.u, `AI wrote P5 reasons and actions for ${core} (${Object.keys(r.fill || {}).length} elements, ${r.tokens || 0} tokens)`);
      return ok();
    }
    if (body.mode === 'lessonsSuggest' || body.mode === 'lessonsReport') {   // 📘 lessons from the project's history, or the 4-page report and the video script
      const L = await import('../lib/lessons.mjs'), core = String(body.core || '').slice(0, 40);
      const r = body.mode === 'lessonsSuggest' ? await L.suggest(core) : await L.report(core, `Admin (${session.u})`);
      await kv.set('aiplan:' + id, { result: r.error ? null : (r.lessons ? { lessons: r.lessons } : r.report), error: r.error, status: r.error ? 'error' : 'done', at: Date.now() });
      if (!r.error) await A.audit(session.u, `AI ${body.mode === 'lessonsSuggest' ? 'suggested lessons' : 'wrote the lessons-learned report'} for ${core} (${r.tokens || 0} tokens)`);
      return ok();
    }
    if (body.mode === 'docAnalyse' || body.mode === 'docReview') {   // 📁 one document, or the whole repository, against the plan
      const D = await import('../lib/dms.mjs'), core = String(body.core || '').slice(0, 40);
      const r = body.mode === 'docAnalyse' ? await D.analyse(core, String(body.docId || '').slice(0, 20), `Admin (${session.u})`) : await D.review(core, `Admin (${session.u})`);
      await kv.set('aiplan:' + id, { result: r.error ? null : (r.analysis || r.review), error: r.error, status: r.error ? 'error' : 'done', at: Date.now() });
      if (!r.error) await A.audit(session.u, `AI ${body.mode === 'docAnalyse' ? 'analysed a document' : 'reviewed the documents'} of ${core} (${r.tokens || 0} tokens)`);
      return ok();
    }
    if (body.mode === 'deps') {   // 🔗 the AI works out the dependencies (After #) of the plan, for the project manager to review
      const D = await import('../lib/deps.mjs'), r = await D.work({ core: String(body.core || '').slice(0, 40) }, `Admin (${session.u})`);
      await kv.set('aiplan:' + id, { deps: r.error ? null : r, error: r.error, status: r.error ? 'error' : 'done', at: Date.now() });
      if (!r.error) await A.audit(session.u, `AI worked out the dependencies of ${String(body.core || '').slice(0, 20)} (${r.tokens || 0} tokens)`);
      return ok();
    }
    if (body.mode === 'watchAll') {   // 🩺 "Run the watch now" (Programs or Summary)
      const W = await import('../lib/watch.mjs'), r = await W.sweep({ ai: true, lang: String(body.lang || 'en').slice(0, 5) });
      await kv.set('watch:run', { at: Date.now(), by: session.u, briefs: r.briefs, counts: r.counts, alerts: (r.alerts || []).length }).catch(() => {});
      await kv.set('aiplan:' + id, { board: { counts: r.counts, briefs: r.briefs }, status: 'done', at: Date.now() });
      return ok();
    }
    if (body.mode === 'watch') {   // 🩺 Champ's brief on a project (what is wrong, why, what it would do), kept until the numbers change
      const W = await import('../lib/watch.mjs'), { get: getPlan } = await import('../lib/plan.mjs'), pl = await getPlan(String(body.core || '').slice(0, 40));
      if (!pl) { await kv.set('aiplan:' + id, { error: 'Project not found', status: 'error', at: Date.now() }); return ok(); }
      const r = await W.brief(String(body.core), pl, { refresh: true, ai: true, name: pl.name || '', lang: String(body.lang || 'en').slice(0, 5) });
      await kv.set('aiplan:' + id, { watch: { rag: r.rag, word: r.word, reasons: r.reasons, n: r.n, brief: r.brief, at: r.at, name: pl.name || '' }, status: 'done', at: Date.now() });
      return ok();
    }
    if (body.mode === 'intel') {   // v52: 🧠 Project Intelligence question
      const r = await INTEL.ask({ core: body.core, question: body.question, history: body.history, money: U.seesMoney(ctx), edit: !!(ctx.owner || (ctx.mods || {}).projects === 'edit') }, `Admin (${session.u})`);
      await kv.set('aiplan:' + id, { intel: r, error: r.error, status: r.error ? 'error' : 'done', at: Date.now() });
      if (!r.error) await A.audit(session.u, `Project Intelligence question on ${String(body.core || '').slice(0, 20)} (${r.tokens || 0} tokens)`);
      return ok();
    }
    if (body.mode === 'cr') {   // v82: 🔁 the impact of a change request
      const r = await COMMS.assessChange({ core: body.core, title: body.title, text: body.text }, `Admin (${session.u})`);
      await kv.set('aiplan:' + id, { cr: r.error ? null : r, error: r.error, status: r.error ? 'error' : 'done', at: Date.now() });
      if (!r.error) await A.audit(session.u, `AI assessed a change request on ${String(body.core || '').slice(0, 20)} (${r.tokens || 0} tokens)`);
      return ok();
    }
    if (body.mode === 'bom') {   // v89: ✨ the AI drafts the Bill of Materials
      const r = await BOM.draft({ core: body.core, note: body.note, only: body.only }, `Admin (${session.u})`);
      await kv.set('aiplan:' + id, { bom: r.error ? null : r, error: r.error, status: r.error ? 'error' : 'done', at: Date.now() });
      if (!r.error) await A.audit(session.u, `AI drafted a BOM for ${String(body.core || '').slice(0, 20)}: ${r.lines.length} lines (${r.tokens || 0} tokens)`);
      return ok();
    }
    if (body.mode === 'cost') {   // v78: ✨ indicative costs (benchmarks) for tasks
      const r = await costEstimate({ core: body.core, ids: body.ids, note: body.note, target: body.target }, `Admin (${session.u})`);
      await kv.set('aiplan:' + id, { cost: r.error ? null : r, error: r.error, status: r.error ? 'error' : 'done', at: Date.now() });
      if (!r.error) await A.audit(session.u, `AI indicative costs for ${r.costs.length} tasks on ${String(body.core || '').slice(0, 20)} (${r.tokens || 0} tokens)`);
      return ok();
    }
    if (body.mode === 'charter') {   // v76: ✨ the charter's words (sections 2 to 6)
      const r = await charterEnhance({ core: body.core, fields: body.fields, mode: body.how, note: body.note, texts: body.texts }, `Admin (${session.u})`);
      await kv.set('aiplan:' + id, { charter: r.error ? null : r, error: r.error, status: r.error ? 'error' : 'done', at: Date.now() });
      if (!r.error) await A.audit(session.u, `AI ${r.mode === 'grammar' ? 'corrected' : r.mode === 'expand' ? 'expanded' : 'improved'} the charter (${Object.keys(r.fields).join(', ')}) on ${String(body.core || '').slice(0, 20)} (${r.tokens || 0} tokens)`);
      return ok();
    }
    if (body.mode === 'fit') {   // v38: fit an existing plan to its "Finish by" date
      const r = await fitPlanAi({ core: body.core, finishBy: body.finishBy }, `Admin (${session.u})`);
      await kv.set('aiplan:' + id, { fit: r, error: r.error, status: r.error ? 'error' : 'done', at: Date.now() });
      if (!r.error && !r.already) await A.audit(session.u, `AI suggested how to fit plan ${String(body.core || '').slice(0, 20)} to finish by ${r.finishBy} (${r.tokens || 0} tokens)`);
      return ok();
    }
    const r = await buildAiPlan({ core: body.core, describe: body.describe, scope: body.scope, type: body.type, start: body.start, finish: body.finish, emergency: !!body.emergency, weekends: !!body.weekends, lang: String(body.lang || '').slice(0, 5) }, `Admin (${session.u})`);
    await kv.set('aiplan:' + id, { ...r, status: r.error ? 'error' : 'done', at: Date.now() });
    if (!r.error) await A.audit(session.u, `AI built a plan draft for ${String(body.core || '').slice(0, 20)} (${r.tokens || 0} tokens)`);
  } catch (e) {
    console.error('AI plan failed:', e);
    if (id) { try { await kv.set('aiplan:' + id, { status: 'error', error: 'The AI plan could not be made: ' + e.message, at: Date.now() }); } catch {} }
  }
  return ok();   // never an error status: Netlify would retry a failed background function
}
